'use strict';
require('dotenv').config();
const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// NOTE: PROMPTS.md was not found in your spec files — this prompt was written
// from the context in BACKEND.md/PREDICTIONS.md. Replace with verbatim content
// from PROMPTS.md if you have a separate source for NANO_EXTRACTION_PROMPT.
const NANO_EXTRACTION_PROMPT = `You are an intelligence analyst extracting structured data from news articles.

Extract the following information and return ONLY valid JSON. No markdown, no explanation.

Required fields:
- title: string (cleaned headline, max 120 chars)
- summary: string (1-2 sentence factual summary, max 200 chars)
- category: string (one of: geopolitical, economic, climate, social, health, tech)
- entities: object with arrays: actors (people/orgs), locations (countries/regions), topics (key subjects)
- severity: float 0.0-1.0 (0=routine/noise, 0.3=moderate, 0.5=significant, 0.7=major, 0.9=world-changing)
- severity_tier: string (one of: routine, moderate, significant, major, critical)
- is_breaking: boolean (true only for unambiguously breaking news — active conflict, crash, natural disaster, major policy action)
- published_at: ISO8601 string or null

Severity calibration:
- routine (0.0-0.3): opinion pieces, minor statements, background briefings
- moderate (0.3-0.5): significant policy announcements, election results, economic data
- significant (0.5-0.7): major diplomatic incidents, significant military movements, market crashes
- major (0.7-0.9): active conflicts, major natural disasters, major political crises
- critical (0.9-1.0): nuclear threats, world wars, mass casualty events, global financial collapse

When uncertain about severity, err LOW. Better to underestimate than overestimate.

Return exactly this JSON structure:
{
  "title": "...",
  "summary": "...",
  "category": "...",
  "entities": {"actors": [], "locations": [], "topics": []},
  "severity": 0.0,
  "severity_tier": "routine",
  "is_breaking": false,
  "published_at": null
}`;

const SEVERITY_TIERS = {
  routine:     [0.0,  0.3],
  moderate:    [0.3,  0.5],
  significant: [0.5,  0.7],
  major:       [0.7,  0.9],
  critical:    [0.9,  1.01],
};

function getSeverityTier(score) {
  for (const [tier, [min, max]] of Object.entries(SEVERITY_TIERS)) {
    if (score >= min && score < max) return tier;
  }
  return 'routine';
}

// 500ms minimum between OpenAI calls
let lastCallTime = 0;
async function throttledCall(fn) {
  const now = Date.now();
  const wait = Math.max(0, 500 - (now - lastCallTime));
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastCallTime = Date.now();
  return fn();
}

async function extractWithNano(article) {
  const content = `TITLE: ${article.title}\n\nCONTENT: ${(article.raw_content || '').slice(0, 1000)}\n\nSOURCE: ${article.source}\nPUBLISHED: ${article.published_at || 'unknown'}`;

  try {
    const response = await throttledCall(() =>
      openai.chat.completions.create({
        model: 'gpt-4o-mini', // Use gpt-4o-mini as fallback; replace with gpt-5.4-nano when available
        messages: [
          { role: 'system', content: NANO_EXTRACTION_PROMPT },
          { role: 'user', content },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
        max_tokens: 400,
      })
    );

    const raw = response.choices[0]?.message?.content;
    if (!raw) return null;

    const parsed = JSON.parse(raw);

    // Enforce tier consistency
    parsed.severity_tier = getSeverityTier(parsed.severity || 0);

    // Merge with original article metadata
    return {
      source: article.source,
      source_url: article.source_url,
      title: parsed.title || article.title,
      summary: parsed.summary || '',
      category: parsed.category || 'geopolitical',
      entities: parsed.entities || { actors: [], locations: [], topics: [] },
      severity: Math.min(1.0, Math.max(0.0, parsed.severity || 0)),
      severity_tier: parsed.severity_tier,
      is_breaking: Boolean(parsed.is_breaking),
      raw_content: article.raw_content || '',
      published_at: parsed.published_at || article.published_at || new Date().toISOString(),
    };
  } catch (err) {
    console.warn(`[summarizer] extractWithNano failed for "${article.title}": ${err.message}`);
    return null;
  }
}

module.exports = { extractWithNano, NANO_EXTRACTION_PROMPT };
