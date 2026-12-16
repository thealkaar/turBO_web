-- Alkaar Personal Life OS — PostgreSQL + pgvector Schema
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Alok',
  space_name TEXT NOT NULL DEFAULT 'Alkaar',
  tagline TEXT NOT NULL DEFAULT 'Your private digital universe.',
  passcode_hash TEXT,
  vault_pin_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS space_name TEXT NOT NULL DEFAULT 'Alkaar',
  ADD COLUMN IF NOT EXISTS tagline TEXT NOT NULL DEFAULT 'Your private digital universe.';

-- Unified Life Entries Table
-- Powers: Journal, My Words (Shayaris/Poems/Quotes/Unsent Letters),
-- Knowledge Vault, Life & Memories, Goals, Entertainment, Global Search,
-- Life Timeline, On This Day, and RAG Embeddings.
CREATE TABLE IF NOT EXISTS entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module TEXT NOT NULL CHECK (module IN (
    'journal', 'words', 'goals', 'entertainment', 'vault', 'memories', 'reflection'
  )),
  subtype TEXT NOT NULL DEFAULT 'note',
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  mood TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  encrypted_payload JSONB,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  embedding vector(1536),
  search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(body, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(subtype, '')), 'C')
  ) STORED
);

CREATE INDEX IF NOT EXISTS idx_entries_module ON entries(module);
CREATE INDEX IF NOT EXISTS idx_entries_occurred_at ON entries(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_entries_search ON entries USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_entries_tags ON entries USING GIN(tags);

-- Daily Tasks
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  due_date DATE,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Habits & Routines
CREATE TABLE IF NOT EXISTS habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  routine TEXT NOT NULL DEFAULT 'anytime' CHECK (routine IN ('morning', 'night', 'anytime')),
  target_days_per_week INT NOT NULL DEFAULT 7,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(habit_id, log_date)
);
