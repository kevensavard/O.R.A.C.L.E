'use strict';
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

async function isDuplicate(url) {
  if (!url) return false;
  const { data } = await supabase
    .from('events')
    .select('id')
    .eq('source_url', url)
    .limit(1);
  return data && data.length > 0;
}

async function storeEvent(structured) {
  const { data, error } = await supabase
    .from('events')
    .insert(structured)
    .select()
    .single();

  if (error) {
    // Duplicate URL — not an error we care about
    if (error.code === '23505') return null;
    console.error('[supabase] storeEvent error:', error.message);
    return null;
  }
  return data;
}

async function getActivePredictions() {
  const { data, error } = await supabase
    .from('predictions')
    .select('*')
    .eq('status', 'active')
    .order('confidence', { ascending: false });

  if (error) {
    console.error('[supabase] getActivePredictions error:', error.message);
    return [];
  }
  return data || [];
}

async function getRecentEvents(limit = 50) {
  const { data } = await supabase
    .from('events')
    .select('*')
    .order('ingested_at', { ascending: false })
    .limit(limit);
  return data || [];
}

async function getBreakingEvents() {
  const { data } = await supabase
    .from('events')
    .select('*')
    .gt('severity', 0.7)
    .order('ingested_at', { ascending: false })
    .limit(20);
  return data || [];
}

async function getPredictionById(id) {
  const { data } = await supabase
    .from('predictions')
    .select('*, citations(*)')
    .eq('id', id)
    .single();
  return data;
}

async function getPredictionHistory(id) {
  const { data } = await supabase
    .from('predictions')
    .select('confidence_history')
    .eq('id', id)
    .single();
  return data?.confidence_history || [];
}

async function getGlobalStats() {
  const { data } = await supabase
    .from('global_stats')
    .select('*');
  return data || [];
}

async function getAccuracy() {
  const { data } = await supabase
    .from('accuracy_log')
    .select('accuracy_score')
    .order('resolved_at', { ascending: false })
    .limit(30);

  if (!data || data.length === 0) return null;
  const avg = data.reduce((s, r) => s + (r.accuracy_score || 0), 0) / data.length;
  return { score: avg, sampleSize: data.length };
}

async function resetDailyDeltas() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const date = yesterday.toISOString().slice(0, 10);

  await supabase
    .from('prediction_daily_deltas')
    .delete()
    .lte('date', date);

  // Reset 24h delta on predictions
  await supabase
    .from('predictions')
    .update({ confidence_24h_delta: 0 })
    .eq('status', 'active');

  console.log('[supabase] Daily deltas reset');
}

async function markEventProcessed(id) {
  await supabase.from('events').update({ processed: true }).eq('id', id);
}

module.exports = {
  supabase,
  isDuplicate,
  storeEvent,
  getActivePredictions,
  getRecentEvents,
  getBreakingEvents,
  getPredictionById,
  getPredictionHistory,
  getGlobalStats,
  getAccuracy,
  resetDailyDeltas,
  markEventProcessed,
};
