-- Initialize PostgreSQL with Apache AGE extension
-- This script runs automatically on first database creation

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS age;

-- Load AGE and set search path
LOAD 'age';
SET search_path = ag_catalog, "$user", public;

-- Create the Knowledge Graph for user memory
SELECT create_graph('user_knowledge');

-- Reset search path to public for table creation
SET search_path = public, ag_catalog, "$user";

-- Create tables for conversation tracking (per PRD specification)

-- Table: conversation_sessions
CREATE TABLE IF NOT EXISTS conversation_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  agent_type VARCHAR(20) NOT NULL CHECK (agent_type IN ('no_memory', 'with_kg')),
  model_provider VARCHAR(50) NOT NULL,
  model_name VARCHAR(100) NOT NULL,
  dataset_id VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES conversation_sessions(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  tokens_used INTEGER,
  latency_ms INTEGER,
  day_number INTEGER,
  message_index INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: evaluations
CREATE TABLE IF NOT EXISTS evaluations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_id UUID NOT NULL,
  session_id UUID NOT NULL REFERENCES conversation_sessions(id) ON DELETE CASCADE,
  question_id VARCHAR(100) NOT NULL,
  question TEXT NOT NULL,
  expected_answer TEXT NOT NULL,
  agent_answer TEXT NOT NULL,

  -- Scores from LLM-as-judge (0-10)
  precision_score DECIMAL(4,2),
  completeness_score DECIMAL(4,2),
  relevance_score DECIMAL(4,2),
  hallucination_score DECIMAL(4,2),
  total_score DECIMAL(4,2),

  is_correct BOOLEAN,
  judge_explanation TEXT,
  category VARCHAR(50),
  difficulty VARCHAR(20),
  tokens_used INTEGER,
  latency_ms INTEGER,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: evaluation_runs
CREATE TABLE IF NOT EXISTS evaluation_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255),
  dataset_id VARCHAR(100) NOT NULL,

  no_memory_session_id UUID REFERENCES conversation_sessions(id),
  with_kg_session_id UUID REFERENCES conversation_sessions(id),

  -- Configuration used
  chat_provider VARCHAR(50),
  chat_model VARCHAR(100),
  eval_provider VARCHAR(50),
  eval_model VARCHAR(100),

  -- No-memory agent metrics
  no_memory_accuracy DECIMAL(5,2),
  no_memory_avg_precision DECIMAL(4,2),
  no_memory_avg_completeness DECIMAL(4,2),
  no_memory_avg_relevance DECIMAL(4,2),
  no_memory_avg_hallucination DECIMAL(4,2),
  no_memory_hallucination_rate DECIMAL(5,2),
  no_memory_total_tokens INTEGER,
  no_memory_avg_latency_ms INTEGER,

  -- With-KG agent metrics
  with_kg_accuracy DECIMAL(5,2),
  with_kg_avg_precision DECIMAL(4,2),
  with_kg_avg_completeness DECIMAL(4,2),
  with_kg_avg_relevance DECIMAL(4,2),
  with_kg_avg_hallucination DECIMAL(4,2),
  with_kg_hallucination_rate DECIMAL(5,2),
  with_kg_total_tokens INTEGER,
  with_kg_avg_latency_ms INTEGER,

  -- Graph statistics at completion
  graph_total_nodes INTEGER,
  graph_total_relations INTEGER,

  status VARCHAR(20) DEFAULT 'pending',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_day ON messages(day_number);
CREATE INDEX IF NOT EXISTS idx_evaluations_run ON evaluations(run_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_session ON evaluations(session_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_category ON evaluations(category);
CREATE INDEX IF NOT EXISTS idx_evaluation_runs_status ON evaluation_runs(status);

-- Verify setup by logging
DO $$
BEGIN
  RAISE NOTICE 'Apache AGE extension loaded successfully';
  RAISE NOTICE 'Graph "user_knowledge" created';
  RAISE NOTICE 'All tables and indexes created';
END $$;
