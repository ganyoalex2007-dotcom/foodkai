-- FOODKAI AI — PostgreSQL Schema (Étape A)
-- Horodatage strict pour éviter toute fuite de données futures (data leakage)

CREATE TABLE IF NOT EXISTS model_versions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  model_type TEXT NOT NULL, -- 'poisson' | 'lightgbm' | 'hybrid' | 'llm'
  metrics JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  sport TEXT NOT NULL,
  competition TEXT NOT NULL,
  home_team TEXT NOT NULL,
  away_team TEXT NOT NULL,
  kickoff_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'SCHEDULED', -- 'SCHEDULED' | 'LIVE' | 'FINISHED' | 'CANCELLED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stats_snapshots (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  published_at TIMESTAMPTZ,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reliability TEXT NOT NULL DEFAULT 'MEDIUM', -- 'HIGH' | 'MEDIUM' | 'LOW'
  is_contradictory BOOLEAN NOT NULL DEFAULT FALSE,
  payload JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stats_event_fetched ON stats_snapshots(event_id, fetched_at);

CREATE TABLE IF NOT EXISTS odds_snapshots (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  bookmaker TEXT NOT NULL,
  market TEXT NOT NULL,
  selection TEXT NOT NULL,
  odds NUMERIC(8, 3) NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_odds_event_fetched ON odds_snapshots(event_id, fetched_at);

CREATE TABLE IF NOT EXISTS predictions (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  model_version_id TEXT NOT NULL REFERENCES model_versions(id),
  market TEXT NOT NULL,
  selection TEXT NOT NULL,
  estimated_prob NUMERIC(6, 4) NOT NULL,
  implied_prob NUMERIC(6, 4) NOT NULL,
  bookmaker_odds NUMERIC(8, 3) NOT NULL,
  expected_value NUMERIC(7, 4) NOT NULL,
  decision TEXT NOT NULL, -- 'PARI RETENU' | 'AUCUN PARI RECOMMANDÉ'
  prediction_locked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actual_outcome TEXT DEFAULT 'PENDING' -- 'PENDING' | 'WON' | 'LOST' | 'VOID'
);

CREATE INDEX IF NOT EXISTS idx_predictions_event ON predictions(event_id);
