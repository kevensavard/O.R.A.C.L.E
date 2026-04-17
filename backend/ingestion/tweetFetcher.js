'use strict';
const RSSParser = require('rss-parser');

const parser = new RSSParser({ timeout: 8000 });

// Nitter instances in priority order
const NITTER_INSTANCES = [
  'https://nitter.privacydev.net',
  'https://nitter.poast.org',
  'https://nitter.net',
];

const ACCOUNTS = [
  { handle: 'realDonaldTrump', label: 'TRUMP' },
  { handle: 'POTUS',           label: 'POTUS' },
  { handle: 'elonmusk',        label: 'MUSK' },
  { handle: 'SecDef',          label: 'SECDEF' },
];

async function fetchAccountRSS(handle, label) {
  for (const instance of NITTER_INSTANCES) {
    try {
      const url = `${instance}/${handle}/rss`;
      const parsed = await parser.parseURL(url);
      return parsed.items.slice(0, 10).map(item => ({
        source: `NITTER_${label}`,
        source_url: item.link || item.guid,
        title: `${label}: ${(item.title || '').slice(0, 200)}`,
        raw_content: item.contentSnippet || item.content || '',
        published_at: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
        type: 'tweet',
        entities: { account: handle },
      }));
    } catch (err) {
      // try next instance
    }
  }
  console.warn(`[tweetFetcher] All Nitter instances failed for @${handle}`);
  return [];
}

async function fetch() {
  const results = await Promise.all(
    ACCOUNTS.map(({ handle, label }) => fetchAccountRSS(handle, label))
  );
  const all = results.flat();
  console.log(`[tweetFetcher] Fetched ${all.length} tweet-articles`);
  return all;
}

module.exports = { fetch };
