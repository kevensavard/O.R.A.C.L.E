'use strict';
const axios = require('axios');
const RSSParser = require('rss-parser');

const parser = new RSSParser({ timeout: 10000 });

const WHO_FEEDS = [
  { url: 'https://www.who.int/rss-feeds/news-english.xml',  source: 'WHO' },
  // Disease outbreak alerts — URL changed in 2024
  { url: 'https://www.who.int/feeds/entity/csr/don/en/rss.xml', source: 'WHO_ALERTS' },
  { url: 'https://www.paho.org/en/rss.xml',                 source: 'PAHO' },
];

async function fetchEarthquakes() {
  const results = [];

  const feeds = [
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson',
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_week.geojson',
  ];

  for (const url of feeds) {
    try {
      const resp = await axios.get(url, { timeout: 10000 });
      const features = resp.data?.features || [];
      for (const f of features) {
        const p = f.properties;
        const mag = p.mag || 0;
        results.push({
          source: 'USGS',
          source_url: p.url,
          title: `Earthquake M${mag.toFixed(1)} — ${p.place}`,
          raw_content: `Magnitude ${mag} earthquake near ${p.place}. Depth: ${f.geometry?.coordinates?.[2] || 'unknown'}km. Status: ${p.status}.`,
          published_at: p.time ? new Date(p.time).toISOString() : new Date().toISOString(),
          type: 'environmental',
          entities: { magnitude: mag, place: p.place },
        });
      }
    } catch (err) {
      console.warn(`[environmentalFetcher] USGS fetch failed: ${err.message}`);
    }
  }

  // Dedup by url
  const seen = new Set();
  return results.filter(r => {
    if (!r.source_url || seen.has(r.source_url)) return false;
    seen.add(r.source_url);
    return true;
  });
}

async function fetchExtremeWeather() {
  try {
    // Open-Meteo: check for extreme conditions at key lat/lng points
    // We query a broad set of hotspot locations for dangerous weather
    const locations = [
      { lat: 25,  lng: -90,  label: 'Gulf of Mexico' },
      { lat: 15,  lng: -60,  label: 'Caribbean' },
      { lat: 29,  lng: 42,   label: 'Middle East' },
      { lat: 35,  lng: 105,  label: 'China' },
    ];

    const results = [];

    for (const loc of locations) {
      const resp = await axios.get('https://api.open-meteo.com/v1/forecast', {
        params: {
          latitude: loc.lat,
          longitude: loc.lng,
          daily: 'weathercode,windspeed_10m_max,precipitation_sum',
          forecast_days: 3,
          timezone: 'UTC',
        },
        timeout: 8000,
      });

      const daily = resp.data?.daily;
      if (!daily) continue;

      const maxWind = Math.max(...(daily.windspeed_10m_max || [0]));
      const maxPrecip = Math.max(...(daily.precipitation_sum || [0]));

      // Only report if extreme
      if (maxWind > 80 || maxPrecip > 100) {
        results.push({
          source: 'OPEN_METEO',
          source_url: `https://api.open-meteo.com/${loc.label}/${Date.now()}`,
          title: `Extreme Weather Alert — ${loc.label} (Wind: ${maxWind}km/h, Rain: ${maxPrecip}mm)`,
          raw_content: `Extreme weather detected near ${loc.label}. Max wind speed: ${maxWind}km/h. Max precipitation: ${maxPrecip}mm over 3 days.`,
          published_at: new Date().toISOString(),
          type: 'environmental',
          entities: { location: loc.label, maxWind, maxPrecip },
        });
      }
    }

    return results;
  } catch (err) {
    console.warn(`[environmentalFetcher] Open-Meteo failed: ${err.message}`);
    return [];
  }
}

async function fetchWHO() {
  const results = [];
  for (const feed of WHO_FEEDS) {
    try {
      const parsed = await parser.parseURL(feed.url);
      for (const item of parsed.items.slice(0, 5)) {
        results.push({
          source: feed.source,
          source_url: item.link || item.guid,
          title: item.title || '',
          raw_content: item.contentSnippet || item.content || '',
          published_at: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
          type: 'health',
        });
      }
    } catch (err) {
      console.warn(`[environmentalFetcher] WHO ${feed.source} failed: ${err.message}`);
    }
  }
  return results;
}

async function fetch() {
  const [earthquakes, weather, who] = await Promise.all([
    fetchEarthquakes(),
    fetchExtremeWeather(),
    fetchWHO(),
  ]);

  const all = [...earthquakes, ...weather, ...who];
  console.log(`[environmentalFetcher] Fetched ${all.length} environmental events`);
  return all;
}

module.exports = { fetch };
