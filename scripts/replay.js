#!/usr/bin/env node
'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const axios = require('axios');
const {
  isDuplicate,
  storeEvent,
  getActivePredictions,
  supabase,
} = require('../backend/db/supabase');
const { extractWithNano } = require('../backend/processing/summarizer');
const { updatePredictions } = require('../backend/processing/predictor');

// Parse CLI args
const args = process.argv.slice(2);
function getArg(name) {
  const i = args.indexOf(`--${name}`);
  return i !== -1 ? args[i + 1] : null;
}

const startDate  = getArg('start') || '2023-03-08';
const endDate    = getArg('end')   || '2023-03-11';
const speedMult  = parseFloat(getArg('speed') || '1');
const BASE_DELAY = Math.round(3000 / speedMult);

// Hardcoded SVB collapse scenario articles (fallback if Currents API fails)
const SVB_ARTICLES = [
  {
    source: 'WSJ',
    source_url: 'https://www.wsj.com/articles/svb-raises-concern-2023-03-08-a',
    title: 'Silicon Valley Bank Raises $2.25 Billion to Shore Up Balance Sheet',
    raw_content: 'SVB Financial Group, parent of Silicon Valley Bank, announced plans to raise $2.25 billion to shore up its finances after suffering losses on its bond portfolio. The bank sold $21 billion in securities at a $1.8 billion loss.',
    published_at: '2023-03-08T18:00:00Z',
  },
  {
    source: 'REUTERS',
    source_url: 'https://reuters.com/svb-stock-collapse-2023-03-09',
    title: 'SVB Financial shares plunge 60% as bank rushes to raise capital',
    raw_content: 'SVB Financial Group shares collapsed more than 60% Thursday as the startup-focused lender scrambled to raise capital, fueling fears of a broader bank run. Peter Thiel\'s Founders Fund advised companies to withdraw deposits.',
    published_at: '2023-03-09T09:00:00Z',
  },
  {
    source: 'BLOOMBERG',
    source_url: 'https://bloomberg.com/svb-depositors-fleeing-2023-03-09',
    title: 'SVB Depositors Try to Pull $42 Billion in Single Day',
    raw_content: 'Depositors attempted to withdraw $42 billion from Silicon Valley Bank in a single day, California regulators said, as the bank failure became one of the largest since the 2008 financial crisis.',
    published_at: '2023-03-09T22:00:00Z',
  },
  {
    source: 'AP',
    source_url: 'https://apnews.com/svb-fdic-seizure-2023-03-10',
    title: 'Regulators shut Silicon Valley Bank in biggest US bank failure since 2008',
    raw_content: 'Federal regulators shut down Silicon Valley Bank on Friday in the second-largest bank failure in US history, after a run on deposits left the tech-focused lender insolvent. The FDIC was appointed as receiver.',
    published_at: '2023-03-10T14:00:00Z',
  },
  {
    source: 'NYT',
    source_url: 'https://nytimes.com/svb-contagion-fears-2023-03-10',
    title: 'SVB Collapse Triggers Fears of Bank Contagion, Signature Bank Under Pressure',
    raw_content: 'The sudden collapse of Silicon Valley Bank sent shockwaves through the banking sector Friday, with Signature Bank shares also halted. Investors worried about exposure to unrealized bond losses at regional banks nationwide.',
    published_at: '2023-03-10T18:00:00Z',
  },
  {
    source: 'FT',
    source_url: 'https://ft.com/svb-contagion-monday-2023-03-13',
    title: 'US government steps in to protect all SVB deposits amid fears of banking crisis',
    raw_content: 'The US government said it would protect all deposits at Silicon Valley Bank and Signature Bank, which was also shut down over the weekend, as authorities scrambled to prevent a broader financial crisis.',
    published_at: '2023-03-13T06:00:00Z',
  },
];

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function fetchFromCurrentsAPI(start, end) {
  const key = process.env.CURRENTS_API_KEY;
  if (!key) return null;

  try {
    const resp = await axios.get('https://api.currentsapi.services/v1/search', {
      params: {
        apiKey:    key,
        start_date: start,
        end_date:   end,
        language:  'en',
        keywords:  'bank failure SVB silicon valley',
      },
      timeout: 15000,
    });
    return resp.data?.news || null;
  } catch (err) {
    console.warn(`[replay] Currents API failed: ${err.message} — using hardcoded articles`);
    return null;
  }
}

function formatArticle(a) {
  return {
    source:      a.source_name || a.source || 'UNKNOWN',
    source_url:  a.url || a.source_url,
    title:       a.title || '',
    raw_content: a.description || a.content || a.raw_content || '',
    published_at: a.published || a.published_at || new Date().toISOString(),
  };
}

async function runReplay() {
  console.log('\n=================================================');
  console.log('  ORACLE REPLAY MODE');
  console.log(`  Period: ${startDate} → ${endDate}`);
  console.log(`  Speed:  ${speedMult}x (${BASE_DELAY}ms between batches)`);
  console.log('=================================================\n');

  // Try Currents API, fall back to hardcoded
  let rawArticles = await fetchFromCurrentsAPI(startDate, endDate);
  if (!rawArticles || rawArticles.length === 0) {
    console.log('[replay] Using SVB hardcoded article set\n');
    rawArticles = SVB_ARTICLES;
  } else {
    console.log(`[replay] Loaded ${rawArticles.length} articles from Currents API\n`);
  }

  const articles = rawArticles
    .map(formatArticle)
    .filter(a => a.title && a.source_url)
    .sort((a, b) => new Date(a.published_at) - new Date(b.published_at));

  console.log(`[replay] Processing ${articles.length} articles in chronological order\n`);

  const predictions = await getActivePredictions();
  if (predictions.length === 0) {
    console.error('[replay] No active predictions found. Ensure database is seeded.');
    process.exit(1);
  }

  console.log(`[replay] Tracking ${predictions.length} active predictions\n`);
  predictions.forEach(p => {
    console.log(`  [${p.confidence}%] ${p.title}`);
  });
  console.log('');

  const initialConf = {};
  predictions.forEach(p => { initialConf[p.id] = p.confidence; });

  // Override updatePredictions to log changes
  const { setSupabase } = require('../backend/processing/predictor');
  setSupabase(supabase);

  let articleNum = 0;

  for (const article of articles) {
    articleNum++;
    console.log(`\n[${articleNum}/${articles.length}] Processing: ${article.title}`);
    console.log(`  Published: ${article.published_at}`);

    // Skip duplicates
    if (await isDuplicate(article.source_url)) {
      console.log('  → Duplicate, skipped');
      continue;
    }

    // Extract with Nano
    const structured = await extractWithNano(article);
    if (!structured) {
      console.log('  → Extraction failed, skipped');
      continue;
    }

    if (structured.severity < 0.3) {
      console.log(`  → Severity ${structured.severity.toFixed(2)} too low, skipped`);
      continue;
    }

    console.log(`  → Category: ${structured.category}, Severity: ${structured.severity.toFixed(2)} (${structured.severity_tier})`);

    // Store event
    const event = await storeEvent(structured);
    if (!event) {
      console.log('  → Store failed (duplicate?)');
      continue;
    }

    // Run predictions update
    const currentPreds = await getActivePredictions();

    // Intercept and log changes
    const before = {};
    currentPreds.forEach(p => { before[p.id] = p.confidence; });

    await updatePredictions(event, currentPreds);

    const after = await getActivePredictions();
    after.forEach(p => {
      const oldConf = before[p.id];
      if (oldConf !== undefined && p.confidence !== oldConf) {
        const delta = p.confidence - oldConf;
        const sign  = delta > 0 ? '+' : '';
        console.log(`\n  *** CONFIDENCE CHANGE ***`);
        console.log(`  [${p.title}]`);
        console.log(`  ${oldConf}% → ${p.confidence}% (${sign}${delta.toFixed(1)})`);
        console.log(`  TRIGGER: ${event.title}`);
        console.log(`  (Total change from start: ${p.confidence - initialConf[p.id] > 0 ? '+' : ''}${(p.confidence - initialConf[p.id]).toFixed(1)}%)`);
      }
    });

    await sleep(BASE_DELAY);
  }

  // Final summary
  console.log('\n=================================================');
  console.log('  REPLAY COMPLETE — FINAL CONFIDENCE CHANGES');
  console.log('=================================================\n');

  const finalPreds = await getActivePredictions();
  finalPreds.forEach(p => {
    const start = initialConf[p.id];
    if (start === undefined) return;
    const delta = p.confidence - start;
    const sign  = delta > 0 ? '+' : '';
    console.log(`  ${p.confidence}% (${sign}${delta.toFixed(1)}) — ${p.title}`);
  });

  console.log('\nReplay finished.\n');
  process.exit(0);
}

runReplay().catch(err => {
  console.error('[replay] Fatal error:', err);
  process.exit(1);
});
