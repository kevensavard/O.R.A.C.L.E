'use strict';
require('dotenv').config();
const OpenAI = require('openai');
const { getHistoricalContext } = require('./historian');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// NOTE: PROMPTS.md was not found — this prompt was written from BACKEND.md/PREDICTIONS.md context.
// Replace with verbatim MINI_ASSESSMENT_PROMPT from PROMPTS.md if you have a separate source.
const MINI_ASSESSMENT_PROMPT = `You are an expert geopolitical and economic analyst working for a prediction intelligence system.

Your job: Assess whether a specific news event should update the confidence of a prediction.

You will receive:
1. A news event (title, summary, category, severity)
2. A prediction (title, category, current confidence %)
3. Historical context (Wikipedia, GDELT, ACLED data)

Return ONLY valid JSON. No markdown, no explanation.

Rules you MUST follow:
- Return relevant: false if the event is not directly related to the prediction
- Return delta: 0 when uncertain — do NOT guess
- Geographic proximity is required unless the event has clear global implications
- Routine government statements do NOT move predictions (only actions do)
- Social media posts only move predictions if from heads of state and highly specific
- "When in doubt, return delta: 0"
- Never return delta > 15 or delta < -15 (hard limit)
- Historical parallels must be cited from the provided context, not invented

Return this exact JSON structure:
{
  "relevant": boolean,
  "delta": number (positive = confidence rises, negative = falls, 0 = no change),
  "reasoning": "One sentence explaining why this event affects this prediction",
  "historical_parallel": "One sentence citing the historical precedent used, or null if none",
  "confidence_in_assessment": "high|medium|low"
}

If relevant is false, set delta to 0.
If confidence_in_assessment is low, set delta to 0.`;

// Hard delta caps by severity tier (enforced in CODE — AI cannot override)
const MAX_DELTA_BY_SEVERITY = {
  critical:    15,
  major:       10,
  significant:  6,
  moderate:     3,
  routine:      0,
};

// Category relevance map
const CATEGORY_MAP = {
  geopolitical: ['geopolitical', 'economic', 'social'],
  economic:     ['economic', 'geopolitical', 'tech'],
  climate:      ['climate', 'health'],
  social:       ['social', 'geopolitical', 'health'],
  health:       ['health', 'social', 'economic'],
  tech:         ['tech', 'economic', 'geopolitical'],
};

function isCategoryRelevant(eventCategory, predictionCategory) {
  return CATEGORY_MAP[predictionCategory]?.includes(eventCategory) ?? false;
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

// io reference — injected at startup
let _io = null;
function setIO(io) { _io = io; }

// supabase reference — injected at startup
let _supabase = null;
function setSupabase(sb) { _supabase = sb; }

async function getDailyDelta(predictionId) {
  if (!_supabase) return 0;
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await _supabase
    .from('prediction_daily_deltas')
    .select('total_delta')
    .eq('prediction_id', predictionId)
    .eq('date', today)
    .single();
  return data?.total_delta || 0;
}

async function accumulateDailyDelta(predictionId, delta) {
  if (!_supabase) return;
  const today = new Date().toISOString().slice(0, 10);

  // Try to fetch existing row and update, fallback to insert
  try {
    const { data: existing } = await _supabase
      .from('prediction_daily_deltas')
      .select('total_delta, update_count')
      .eq('prediction_id', predictionId)
      .eq('date', today)
      .single();

    if (existing) {
      await _supabase
        .from('prediction_daily_deltas')
        .update({
          total_delta:  existing.total_delta + delta,
          update_count: existing.update_count + 1,
        })
        .eq('prediction_id', predictionId)
        .eq('date', today);
    } else {
      await _supabase
        .from('prediction_daily_deltas')
        .insert({ prediction_id: predictionId, date: today, total_delta: delta, update_count: 1 });
    }
  } catch (err) {
    console.warn(`[predictor] accumulateDailyDelta failed: ${err.message}`);
  }
}

async function assessWithMini(event, prediction, historical) {
  const userContent = `EVENT:
Title: ${event.title}
Summary: ${event.summary}
Category: ${event.category}
Severity: ${event.severity} (${event.severity_tier})

PREDICTION:
Title: ${prediction.title}
Category: ${prediction.category}
Current confidence: ${prediction.confidence}%
Timeframe: ${prediction.timeframe}

HISTORICAL CONTEXT:
${historical.summary}
${historical.limitedPrecedent ? 'NOTE: Limited historical precedent (0-1 matches). Cap delta at 5%.' : ''}`;

  try {
    const response = await throttledCall(() =>
      openai.chat.completions.create({
        model: 'gpt-4o-mini', // replace with gpt-5.4-mini when available
        messages: [
          { role: 'system', content: MINI_ASSESSMENT_PROMPT },
          { role: 'user', content: userContent },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
        max_tokens: 250,
      })
    );

    const raw = response.choices[0]?.message?.content;
    if (!raw) return { relevant: false, delta: 0 };

    const parsed = JSON.parse(raw);

    // Enforce: low confidence → zero delta
    if (parsed.confidence_in_assessment === 'low') parsed.delta = 0;

    return {
      relevant: Boolean(parsed.relevant),
      delta: Number(parsed.delta) || 0,
      reasoning: parsed.reasoning || '',
      historical_parallel: parsed.historical_parallel || null,
    };
  } catch (err) {
    console.warn(`[predictor] assessWithMini failed: ${err.message}`);
    return { relevant: false, delta: 0 };
  }
}

async function applyUpdate(prediction, event, assessment, newConf, safeDelta) {
  if (!_supabase) return;

  const oldConf = prediction.confidence;
  const actualDelta = newConf - oldConf;

  // Update confidence history
  const historyEntry = { ts: Date.now(), confidence: newConf, delta: actualDelta, eventTitle: event.title };
  const history = Array.isArray(prediction.confidence_history) ? prediction.confidence_history : [];
  const newHistory = [...history, historyEntry].slice(-100); // keep last 100

  await _supabase.from('predictions').update({
    confidence: newConf,
    confidence_24h_delta: (prediction.confidence_24h_delta || 0) + actualDelta,
    confidence_history: newHistory,
    updated_at: new Date().toISOString(),
  }).eq('id', prediction.id);

  // Store citation
  await _supabase.from('citations').insert({
    prediction_id: prediction.id,
    event_id: event.id,
    source_url: event.source_url,
    historical_precedent: assessment.historical_parallel,
    historical_source: 'GDELT/Wikipedia',
    reasoning: assessment.reasoning,
    confidence_before: oldConf,
    confidence_after: newConf,
    delta: actualDelta,
    delta_capped: Math.abs(safeDelta) !== Math.abs(assessment.delta),
  });

  await accumulateDailyDelta(prediction.id, actualDelta);
}

async function updatePredictions(event, predictions) {
  const historical = await getHistoricalContext(event);
  let updatedCount = 0;

  for (const prediction of predictions) {
    // Stage 1: Category relevance filter (free, no AI call)
    if (!isCategoryRelevant(event.category, prediction.category)) continue;

    // Stage 2: Daily drift cap (25 pts)
    const dayDelta = await getDailyDelta(prediction.id);
    if (Math.abs(dayDelta) >= 25) {
      console.log(`[predictor] Daily cap reached for "${prediction.title}" — skipping`);
      continue;
    }

    // Stage 3: Mini assessment
    const assessment = await assessWithMini(event, prediction, historical);
    if (!assessment.relevant || assessment.delta === 0) continue;

    // Stage 4: HARD CAP in code (AI cannot exceed this)
    const maxDelta = MAX_DELTA_BY_SEVERITY[event.severity_tier] || 0;
    const cappedByHistorical = Math.ceil(maxDelta * historical.maxDelta);
    const effectiveMax = historical.limitedPrecedent ? Math.min(5, maxDelta) : maxDelta;

    const safeDelta = Math.min(Math.abs(assessment.delta), effectiveMax)
      * Math.sign(assessment.delta);

    if (safeDelta === 0) continue;

    // Stage 5: Boundary enforcement (3-97%)
    const newConf = Math.min(97, Math.max(3, prediction.confidence + safeDelta));
    const actualDelta = newConf - prediction.confidence;
    if (actualDelta === 0) continue;

    // Stage 6: Write to DB
    await applyUpdate(prediction, event, assessment, newConf, safeDelta);

    // Log every update during dev
    console.log(`[predictor] UPDATE: "${prediction.title}": ${prediction.confidence}% → ${newConf}% (${actualDelta > 0 ? '+' : ''}${actualDelta.toFixed(1)}) | TRIGGER: ${event.title}`);

    updatedCount++;

    // Stage 7: Broadcast via WebSocket
    if (_io) {
      _io.emit('prediction:updated', {
        predictionId: prediction.id,
        oldConfidence: prediction.confidence,
        newConfidence: newConf,
        delta: actualDelta,
        triggerEventTitle: event.title,
        reasoning: assessment.reasoning,
        historicalParallel: assessment.historical_parallel,
        timestamp: new Date().toISOString(),
      });
    }

    // Update in-memory object for subsequent iterations
    prediction.confidence = newConf;
    prediction.confidence_24h_delta = (prediction.confidence_24h_delta || 0) + actualDelta;
  }

  return updatedCount;
}

module.exports = {
  updatePredictions,
  setIO,
  setSupabase,
  MAX_DELTA_BY_SEVERITY,
  MINI_ASSESSMENT_PROMPT,
};
