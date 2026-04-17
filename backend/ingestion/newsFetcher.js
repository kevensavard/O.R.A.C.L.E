'use strict';
require('dotenv').config();
const axios = require('axios');
const RSSParser = require('rss-parser');

const parser = new RSSParser({ timeout: 10000 });

const RSS_FEEDS = [
  // Reuters moved their RSS — use alternative
  { url: 'https://feeds.reuters.com/reuters/topNews',         source: 'REUTERS' },
  { url: 'https://news.google.com/rss/search?q=world+news&hl=en-US&gl=US&ceid=US:en', source: 'GOOGLE_NEWS' },
  { url: 'http://feeds.bbci.co.uk/news/world/rss.xml',        source: 'BBC' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', source: 'NYT' },
  { url: 'https://www.aljazeera.com/xml/rss/all.xml',         source: 'ALJAZEERA' },
  { url: 'https://feeds.npr.org/1004/rss.xml',                source: 'NPR' },
  { url: 'https://www.theguardian.com/world/rss',             source: 'GUARDIAN' },
];

async function fetchRSS(feed) {
  try {
    const parsed = await parser.parseURL(feed.url);
    return parsed.items.map(item => ({
      source: feed.source,
      source_url: item.link || item.guid,
      title: item.title || '',
      raw_content: item.contentSnippet || item.content || item.summary || '',
      published_at: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
      type: 'rss',
    }));
  } catch (err) {
    console.warn(`[newsFetcher] RSS fetch failed ${feed.source}: ${err.message}`);
    return [];
  }
}

async function fetchNewsAPI() {
  // newsapi.org (key stored as NEWSAPI_KEY or THENEWSAPI_KEY)
  const key = process.env.NEWSAPI_KEY || process.env.THENEWSAPI_KEY;
  if (!key) return [];

  const queries = ['world politics', 'military conflict', 'economic crisis', 'natural disaster'];
  const results = [];

  for (const q of queries) {
    try {
      const resp = await axios.get('https://newsapi.org/v2/everything', {
        params: {
          q,
          language:   'en',
          sortBy:     'publishedAt',
          pageSize:   10,
          apiKey:     key,
        },
        timeout: 10000,
      });
      const articles = resp.data?.articles || [];
      for (const a of articles) {
        if (!a.url || a.url.includes('[Removed]')) continue;
        results.push({
          source:      (a.source?.name || 'NEWSAPI').toUpperCase(),
          source_url:  a.url,
          title:       a.title || '',
          raw_content: a.description || a.content || '',
          published_at: a.publishedAt || new Date().toISOString(),
          type: 'api',
        });
      }
    } catch (err) {
      console.warn(`[newsFetcher] NewsAPI "${q}" failed: ${err.message}`);
    }
    await sleep(300);
  }

  return results;
}

function dedup(articles) {
  const seen = new Set();
  return articles.filter(a => {
    if (!a.source_url) return false;
    const key = normalizeUrl(a.source_url);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeUrl(url) {
  try {
    const u = new URL(url);
    return u.hostname + u.pathname;
  } catch {
    return url;
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetch() {
  const [rssResults, apiResults] = await Promise.all([
    Promise.all(RSS_FEEDS.map(fetchRSS)).then(arrays => arrays.flat()),
    fetchNewsAPI(),
  ]);

  const all = dedup([...rssResults, ...apiResults]);
  console.log(`[newsFetcher] Fetched ${all.length} unique articles`);
  return all;
}

module.exports = { fetch };
