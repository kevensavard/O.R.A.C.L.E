'use strict';
const cron = require('node-cron');

const newsFetcher = require('./ingestion/newsFetcher');
const tweetFetcher = require('./ingestion/tweetFetcher');
const environmentalFetcher = require('./ingestion/environmentalFetcher');
const { extractWithNano } = require('./processing/summarizer');
const { updatePredictions } = require('./processing/predictor');
const {
  isDuplicate,
  storeEvent,
  getActivePredictions,
  getGlobalStats,
  resetDailyDeltas,
  markEventProcessed,
  supabase,
} = require('./db/supabase');

let _io = null;
const BATCH_SIZE = 5; // max concurrent AI calls

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function ingestArticle(article, predictions, io) {
  try {
    if (await isDuplicate(article.source_url)) return;

    const structured = await extractWithNano(article);
    if (!structured) return;

    // Skip routine events
    if (structured.severity < 0.3) return;

    const event = await storeEvent(structured);
    if (!event) return; // duplicate on race condition

    // Emit to frontend
    if (io) io.emit('event:new', event);

    // Breaking alert
    if (event.severity >= 0.85 && io) {
      io.emit('breaking:alert', event);
    }

    // Update predictions
    if (predictions.length > 0) {
      await updatePredictions(event, predictions);
    }

    await markEventProcessed(event.id);
  } catch (err) {
    console.warn(`[scheduler] ingestArticle failed: ${err.message}`);
  }
}

async function processBatch(articles, predictions, io) {
  // Process in batches of BATCH_SIZE to limit concurrent AI calls
  for (let i = 0; i < articles.length; i += BATCH_SIZE) {
    const batch = articles.slice(i, i + BATCH_SIZE);
    await Promise.all(batch.map(a => ingestArticle(a, predictions, io)));
    if (i + BATCH_SIZE < articles.length) await sleep(500);
  }
}

async function ingestTier1(io) {
  console.log('[scheduler] Tier 1 ingestion starting...');
  try {
    const [articles, tweets] = await Promise.all([
      newsFetcher.fetch().catch(() => []),
      tweetFetcher.fetch().catch(() => []),
    ]);
    const all = [...articles, ...tweets];
    const predictions = await getActivePredictions();
    await processBatch(all, predictions, io);
    console.log(`[scheduler] Tier 1 complete — processed ${all.length} articles`);
  } catch (err) {
    console.error('[scheduler] Tier 1 error:', err.message);
  }
}

async function ingestEnvironmental(io) {
  console.log('[scheduler] Environmental ingestion starting...');
  try {
    const events = await environmentalFetcher.fetch().catch(() => []);
    const predictions = await getActivePredictions();
    await processBatch(events, predictions, io);
    console.log(`[scheduler] Environmental complete — processed ${events.length} events`);
  } catch (err) {
    console.error('[scheduler] Environmental error:', err.message);
  }
}

async function ingestTier2(io) {
  console.log('[scheduler] Tier 2 ingestion starting...');
  try {
    // Tier 2 uses the same news fetcher but runs less frequently
    const articles = await newsFetcher.fetch().catch(() => []);
    const predictions = await getActivePredictions();
    await processBatch(articles, predictions, io);
    console.log(`[scheduler] Tier 2 complete — processed ${articles.length} articles`);
  } catch (err) {
    console.error('[scheduler] Tier 2 error:', err.message);
  }
}

async function updateGlobalStats(io) {
  try {
    const predictions = await getActivePredictions();
    if (predictions.length === 0) return;

    const geo  = predictions.filter(p => p.category === 'geopolitical');
    const eco  = predictions.filter(p => p.category === 'economic');
    const clim = predictions.filter(p => p.category === 'climate');
    const soc  = predictions.filter(p => p.category === 'social');

    const avg = arr => arr.length > 0 ? arr.reduce((s, p) => s + p.confidence, 0) / arr.length : 0;

    const stats = [
      { stat_key: 'world_tension',   value: Math.round(avg(geo)),  label: 'WORLD TENSION' },
      { stat_key: 'economic_stress', value: Math.round(avg(eco)),  label: 'ECONOMIC STRESS' },
      { stat_key: 'climate_index',   value: Math.round(avg(clim)), label: 'CLIMATE INDEX' },
      { stat_key: 'social_unrest',   value: Math.round(avg(soc)),  label: 'SOCIAL UNREST' },
    ];

    for (const stat of stats) {
      await supabase.from('global_stats').upsert({
        ...stat,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'stat_key' });
    }

    if (io) io.emit('stats:updated', stats);
    console.log('[scheduler] Global stats updated');
  } catch (err) {
    console.error('[scheduler] updateGlobalStats error:', err.message);
  }
}

async function checkResolutions() {
  try {
    const { data: predictions } = await supabase
      .from('predictions')
      .select('id, title, timeframe_end, status')
      .eq('status', 'active')
      .not('timeframe_end', 'is', null);

    if (!predictions) return;
    const now = new Date();

    for (const p of predictions) {
      if (new Date(p.timeframe_end) < now) {
        await supabase.from('predictions').update({
          status: 'expired',
          resolution_date: now.toISOString(),
          resolution_notes: 'Timeframe expired without resolution',
        }).eq('id', p.id);
        console.log(`[scheduler] Prediction expired: "${p.title}"`);
      }
    }
  } catch (err) {
    console.error('[scheduler] checkResolutions error:', err.message);
  }
}

function startScheduler(io) {
  _io = io;

  // Every 2 min: Tier 1 (tweets + breaking news)
  cron.schedule('*/2 * * * *', () => ingestTier1(io));

  // Every 5 min: environmental (seismic + weather)
  cron.schedule('*/5 * * * *', () => ingestEnvironmental(io));

  // Every 15 min: Tier 2 (general news)
  cron.schedule('*/15 * * * *', () => ingestTier2(io));

  // Every 30 min: global stats
  cron.schedule('*/30 * * * *', () => updateGlobalStats(io));

  // Midnight UTC: reset daily deltas
  cron.schedule('0 0 * * *', () => resetDailyDeltas());

  // Hourly: check prediction resolutions
  cron.schedule('0 * * * *', () => checkResolutions());

  console.log('[scheduler] All cron jobs scheduled');

  // Run initial ingestion immediately
  setTimeout(() => {
    ingestTier1(io);
    ingestEnvironmental(io);
    updateGlobalStats(io);
  }, 2000);
}

module.exports = { startScheduler, ingestTier1, ingestEnvironmental, ingestTier2, processBatch };
