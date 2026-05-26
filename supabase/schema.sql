-- MindBridge — run in Supabase SQL Editor (Phase 1 + Auth)
-- https://supabase.com/dashboard/project/_/sql

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  model_used TEXT NOT NULL,
  entry_distress DOUBLE PRECISION,
  exit_distress DOUBLE PRECISION,
  relief_delta DOUBLE PRECISION,
  total_messages INT DEFAULT 0,
  turning_point_message INT,
  user_satisfaction INT,
  completed BOOLEAN DEFAULT FALSE
);

-- Backfill-safe migration: add columns if the table pre-dated auth.
ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS title TEXT;

-- Index for fast user session lookups
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

-- Chat logs table (observability)
CREATE TABLE IF NOT EXISTS chat_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
  message_index INT NOT NULL,
  user_message TEXT NOT NULL,
  bot_response TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('mirror', 'guide', 'tool')),
  model_used TEXT NOT NULL,
  latency_ms INT NOT NULL,
  distress_score DOUBLE PRECISION,
  sentiment_shift DOUBLE PRECISION,
  exercise_triggered TEXT,
  flagged BOOLEAN DEFAULT FALSE,
  flag_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Exercises table
CREATE TABLE IF NOT EXISTS exercise_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
  exercise_type TEXT NOT NULL,
  reps_completed INT,
  duration_seconds INT,
  before_rating INT,
  after_rating INT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User intake logs (structured self-report answers from chat UI)
CREATE TABLE IF NOT EXISTS user_intake_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
  mood TEXT,
  energy_level INT,
  sleep_hours DOUBLE PRECISION,
  stressors JSONB,
  preferred_support TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Row Level Security — users see only their own data.
-- Service role (used in API routes) bypasses RLS automatically.
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_intake_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_own_sessions" ON sessions;
CREATE POLICY "users_own_sessions" ON sessions
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "users_own_chat_logs" ON chat_logs;
CREATE POLICY "users_own_chat_logs" ON chat_logs
  FOR ALL USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid() OR user_id IS NULL)
  );

DROP POLICY IF EXISTS "users_own_exercise_logs" ON exercise_logs;
CREATE POLICY "users_own_exercise_logs" ON exercise_logs
  FOR ALL USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid() OR user_id IS NULL)
  );

DROP POLICY IF EXISTS "users_own_intake_logs" ON user_intake_logs;
CREATE POLICY "users_own_intake_logs" ON user_intake_logs
  FOR ALL USING (
    session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid() OR user_id IS NULL)
  );

-- Realtime (ignore errors if tables are already in the publication)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE chat_logs;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE user_intake_logs;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
