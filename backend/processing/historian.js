'use strict';
require('dotenv').config();
const axios = require('axios');

// GDELT cache — avoid hammering (1hr TTL)
const gdeltCache = new Map();
const GDELT_CACHE_TTL = 4 * 60 * 60 * 1000; // 4 hours — GDELT rate limits aggressively

// --- Wikipedia ---
async function searchWikipedia(query) {
  try {
    const resp = await axios.get('https://en.wikipedia.org/w/api.php', {
      params: {
        action: 'query',
        list: 'search',
        srsearch: query,
        srlimit: 3,
        format: 'json',
      },
      headers: {
        'User-Agent': 'OraclePredictionEngine/1.0 (https://github.com/oracle; oracle@localhost)',
      },
      timeout: 8000,
    });

    const results = resp.data?.query?.search || [];
    if (results.length === 0) return null;

    const top = results[0];
    return {
      title: top.title,
      snippet: top.snippet?.replace(/<[^>]+>/g, '') || '',
      pageid: top.pageid,
      url: `https://en.wikipedia.org/?curid=${top.pageid}`,
    };
  } catch (err) {
    console.warn(`[historian] Wikipedia search failed: ${err.message}`);
    return null;
  }
}

// --- GDELT ---
async function searchGDELT(query) {
  const cacheKey = query.toLowerCase().trim();
  const cached = gdeltCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < GDELT_CACHE_TTL) {
    return cached.data;
  }

  try {
    // Small delay before each GDELT call to avoid 429s
    await new Promise(r => setTimeout(r, 1000));

    const resp = await axios.get('https://api.gdeltproject.org/api/v2/doc/doc', {
      params: {
        query: query,
        mode: 'artlist',
        maxrecords: 5,
        format: 'json',
      },
      timeout: 12000,
    });

    const articles = resp.data?.articles || [];
    const result = {
      count: articles.length,
      topArticles: articles.slice(0, 3).map(a => ({
        title: a.title,
        url: a.url,
        seendate: a.seendate,
        sourcecountry: a.sourcecountry,
      })),
    };

    gdeltCache.set(cacheKey, { ts: Date.now(), data: result });
    return result;
  } catch (err) {
    // GDELT can 429 — exponential backoff handled by caller
    console.warn(`[historian] GDELT failed for "${query}": ${err.message}`);
    return { count: 0, topArticles: [] };
  }
}

// --- ACLED ---
let acledAvailable = false;
let acledTokenChecked = false;

async function checkACLED() {
  if (acledTokenChecked) return acledAvailable;
  acledTokenChecked = true;

  const key = process.env.ACLED_API_KEY;
  const email = process.env.ACLED_EMAIL;

  if (!key || !email) {
    console.warn('[historian] ACLED credentials missing — falling back to Wikipedia+GDELT');
    acledAvailable = false;
    return false;
  }

  try {
    const resp = await axios.get('https://api.acleddata.com/acled/read', {
      params: {
        key,
        email,
        limit: 1,
        fields: 'event_id_cnty',
      },
      timeout: 10000,
    });
    acledAvailable = resp.status === 200;
    if (acledAvailable) {
      console.log('[historian] ACLED connection verified');
    }
  } catch (err) {
    console.warn(`[historian] ACLED connection failed: ${err.message} — falling back to Wikipedia+GDELT`);
    acledAvailable = false;
  }

  return acledAvailable;
}

async function searchACLED(query, country = null) {
  if (!acledAvailable) return null;

  const key = process.env.ACLED_API_KEY;
  const email = process.env.ACLED_EMAIL;

  try {
    const params = {
      key,
      email,
      limit: 10,
      event_type: 'Battles|Explosions/Remote violence|Violence against civilians',
      fields: 'event_date|event_type|actor1|actor2|country|location|fatalities|notes',
    };
    if (country) params.country = country;

    const resp = await axios.get('https://api.acleddata.com/acled/read', {
      params,
      timeout: 12000,
    });

    const data = resp.data?.data || [];
    if (data.length === 0) return null;

    const totalFatalities = data.reduce((sum, e) => sum + (parseInt(e.fatalities) || 0), 0);
    const countries = [...new Set(data.map(e => e.country))];

    return {
      eventCount: data.length,
      totalFatalities,
      countries,
      recentEvents: data.slice(0, 3).map(e => ({
        date: e.event_date,
        type: e.event_type,
        actors: [e.actor1, e.actor2].filter(Boolean),
        location: `${e.location}, ${e.country}`,
        fatalities: e.fatalities,
        notes: (e.notes || '').slice(0, 100),
      })),
      source: 'ACLED',
    };
  } catch (err) {
    console.warn(`[historian] ACLED query failed: ${err.message}`);
    return null;
  }
}

// --- Main interface ---

// maxDelta from historical context:
// >5 GDELT matches → full max delta
// 2-5 matches → moderate
// 0-1 matches → cap at 5%
function computeMaxHistoricalDelta(gdeltCount) {
  if (gdeltCount >= 5) return 1.0;    // full multiplier
  if (gdeltCount >= 2) return 0.7;    // 70% of cap
  return 0.33;                         // cap equivalent to 5%
}

async function getHistoricalContext(event) {
  const query = `${event.title} ${(event.entities?.topics || []).slice(0, 3).join(' ')}`;

  const [wikipedia, gdelt, acled] = await Promise.all([
    searchWikipedia(query),
    searchGDELT(query),
    acledAvailable ? searchACLED(query, event.entities?.locations?.[0]) : Promise.resolve(null),
  ]);

  const gdeltCount = gdelt?.count || 0;
  const maxDelta = computeMaxHistoricalDelta(gdeltCount);

  const limitedPrecedent = gdeltCount <= 1;

  return {
    wikipedia,
    acled,
    gdelt,
    maxDelta,
    limitedPrecedent,
    summary: buildHistorySummary(wikipedia, acled, gdelt),
  };
}

function buildHistorySummary(wikipedia, acled, gdelt) {
  const parts = [];

  if (wikipedia) {
    parts.push(`Wikipedia: ${wikipedia.title} — ${wikipedia.snippet.slice(0, 150)}`);
  }

  if (acled && acled.eventCount > 0) {
    parts.push(`ACLED: ${acled.eventCount} conflict events found, ${acled.totalFatalities} total fatalities in ${acled.countries.join(', ')}`);
  }

  if (gdelt && gdelt.count > 0) {
    parts.push(`GDELT: ${gdelt.count} historical articles match this pattern`);
  }

  if (parts.length === 0) return 'No historical precedent found.';
  return parts.join('\n');
}

// Initialize ACLED at startup
checkACLED().catch(() => {});

module.exports = {
  getHistoricalContext,
  searchWikipedia,
  searchGDELT,
  searchACLED,
  checkACLED,
};
