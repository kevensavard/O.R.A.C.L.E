-- ORACLE Database Schema
-- Run this in Supabase SQL Editor

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL,
  source_url TEXT UNIQUE,
  title TEXT NOT NULL,
  summary TEXT,
  category TEXT,
  entities JSONB,
  severity FLOAT,
  severity_tier TEXT,           -- critical/major/significant/moderate/routine
  is_breaking BOOLEAN DEFAULT false,
  raw_content TEXT,
  published_at TIMESTAMPTZ,
  ingested_at TIMESTAMPTZ DEFAULT NOW(),
  processed BOOLEAN DEFAULT false,
  embedding VECTOR(1536)
);

CREATE TABLE predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  confidence FLOAT NOT NULL,
  confidence_24h_delta FLOAT DEFAULT 0,
  confidence_history JSONB DEFAULT '[]',
  timeframe TEXT,
  timeframe_end DATE,
  status TEXT DEFAULT 'active',     -- active/resolved_true/resolved_false/expired
  resolution_date TIMESTAMPTZ,
  resolution_notes TEXT,
  key_signals JSONB,
  locations TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- The anti-hallucination evidence trail
CREATE TABLE citations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prediction_id UUID REFERENCES predictions(id),
  event_id UUID REFERENCES events(id),
  source_url TEXT NOT NULL,
  historical_precedent TEXT,
  historical_source TEXT,           -- "ACLED" / "Wikipedia" / "GDELT"
  reasoning TEXT NOT NULL,
  confidence_before FLOAT NOT NULL,
  confidence_after FLOAT NOT NULL,
  delta FLOAT NOT NULL,
  delta_capped BOOLEAN DEFAULT false,
  cited_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily drift cap tracker
CREATE TABLE prediction_daily_deltas (
  prediction_id UUID REFERENCES predictions(id),
  date DATE DEFAULT CURRENT_DATE,
  total_delta FLOAT DEFAULT 0,
  update_count INT DEFAULT 0,
  PRIMARY KEY (prediction_id, date)
);

CREATE TABLE global_stats (
  stat_key TEXT PRIMARY KEY,
  value FLOAT,
  label TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE accuracy_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prediction_id UUID REFERENCES predictions(id),
  final_confidence FLOAT,
  resolved_correctly BOOLEAN,
  accuracy_score FLOAT,
  resolved_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX events_ingested_at ON events(ingested_at DESC);
CREATE INDEX events_severity ON events(severity DESC);
CREATE INDEX events_unprocessed ON events(processed) WHERE processed = false;
CREATE INDEX citations_prediction_id ON citations(prediction_id);

-- Seed global stats
INSERT INTO global_stats (stat_key, value, label) VALUES
('world_tension',   74, 'WORLD TENSION'),
('economic_stress', 61, 'ECONOMIC STRESS'),
('climate_index',   43, 'CLIMATE INDEX'),
('social_unrest',   68, 'SOCIAL UNREST');

-- Seed predictions (10 initial)
INSERT INTO predictions (title, category, confidence, timeframe, status, locations, key_signals) VALUES
('US Military Action Against Iran', 'geopolitical', 34, 'within 6 months', 'active',
 '{"UNITED STATES","IRAN","MIDDLE EAST","WORLDWIDE"}',
 '["US carrier deployments","Trump Iran statements","Iranian nuclear enrichment","Israeli strikes"]'),

('Major US Bank Failure (>$50B assets)', 'economic', 14, 'within 12 months', 'active',
 '{"UNITED STATES","WORLDWIDE"}',
 '["Bank earnings misses","CRE exposure news","deposit outflow reports","Fed stress tests"]'),

('Category 4+ Hurricane Direct Hit on Major US City', 'climate', 31, 'within 5 months', 'active',
 '{"UNITED STATES"}',
 '["Atlantic water temperature","early season formation","NOAA seasonal outlook"]'),

('China Military Blockade or Strike on Taiwan', 'geopolitical', 22, 'within 12 months', 'active',
 '{"CHINA","TAIWAN","ASIA","WORLDWIDE"}',
 '["PLA exercises near Taiwan","Xi reunification speeches","US arms sales to Taiwan"]'),

('Global Recession (2 consecutive negative GDP quarters)', 'economic', 41, 'within 12 months', 'active',
 '{"WORLDWIDE","UNITED STATES","EUROPE"}',
 '["Fed rate decisions","unemployment claims","PMI readings","consumer confidence"]'),

('US-Russia Direct Military Incident', 'geopolitical', 17, 'within 9 months', 'active',
 '{"RUSSIA","EUROPE","WORLDWIDE"}',
 '["Russian strikes near NATO borders","NATO troop movements","Baltic incidents"]'),

('Israeli Ground Invasion of Lebanon', 'geopolitical', 26, 'within 4 months', 'active',
 '{"ISRAEL","MIDDLE EAST"}',
 '["Hezbollah rocket attacks","IDF mobilization","US diplomatic statements"]'),

('Oil Price Shock (Brent Crude > $130)', 'economic', 19, 'within 6 months', 'active',
 '{"MIDDLE EAST","WORLDWIDE"}',
 '["Middle East escalation","OPEC+ cuts","Russian export bans","tanker attacks"]'),

('Major Earthquake (>7.5) in Populated Region', 'climate', 44, 'within 3 months', 'active',
 '{"WORLDWIDE"}',
 '["Seismic cluster activity","foreshock sequences","historical fault stress"]'),

('North Korea ICBM Test or Nuclear Detonation', 'geopolitical', 29, 'within 6 months', 'active',
 '{"NORTH KOREA","ASIA","WORLDWIDE"}',
 '["Kim Jong-Un statements","military exercises","satellite imagery of test sites"]');
