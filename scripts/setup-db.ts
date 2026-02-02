#!/usr/bin/env npx ts-node
/**
 * scripts/setup-db.ts
 *
 * Database initialization script for Memory Agent Comparison System.
 * Creates PostgreSQL tables and Apache AGE graph for the application.
 *
 * Usage:
 *   npx ts-node --project tsconfig.scripts.json scripts/setup-db.ts
 *   npm run db:setup
 *
 * Options:
 *   --reset   Drop and recreate all tables (WARNING: destroys data)
 *   --force   Skip confirmation prompts
 *
 * Environment:
 *   DATABASE_URL - PostgreSQL connection string
 *   AGE_GRAPH_NAME - Name of the Knowledge Graph (default: user_knowledge)
 */

import { config } from 'dotenv';
import { Pool } from 'pg';
import * as readline from 'readline';

// Load environment variables
config({ path: '.env.local' });
config({ path: '.env' });

// ============ Configuration ============

const DATABASE_URL =
  process.env.DATABASE_URL ||
  `postgresql://${process.env.POSTGRES_USER || 'postgres'}:${process.env.POSTGRES_PASSWORD || 'postgres'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5433'}/${process.env.POSTGRES_DB || 'memory_agents'}`;
const GRAPH_NAME = process.env.AGE_GRAPH_NAME || 'user_knowledge';

// ============ SQL Statements ============

const CREATE_EXTENSIONS = `
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS age;
`;

const CREATE_TABLES = `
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
`;

const CREATE_INDEXES = `
-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_day ON messages(day_number);
CREATE INDEX IF NOT EXISTS idx_evaluations_run ON evaluations(run_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_session ON evaluations(session_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_category ON evaluations(category);
CREATE INDEX IF NOT EXISTS idx_evaluation_runs_status ON evaluation_runs(status);
`;

const DROP_TABLES = `
-- Drop tables in reverse order (respecting foreign key constraints)
DROP TABLE IF EXISTS evaluations CASCADE;
DROP TABLE IF EXISTS evaluation_runs CASCADE;
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS conversation_sessions CASCADE;
`;

// ============ Utilities ============

function parseArgs(): { reset: boolean; force: boolean } {
  const args = process.argv.slice(2);
  return {
    reset: args.includes('--reset'),
    force: args.includes('--force'),
  };
}

async function confirm(message: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${message} (y/N): `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y');
    });
  });
}

// ============ Database Operations ============

async function createPool(): Promise<Pool> {
  const pool = new Pool({
    connectionString: DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000,
  });

  // Test connection
  try {
    const client = await pool.connect();
    client.release();
    return pool;
  } catch (error) {
    throw new Error(
      `Failed to connect to database: ${error instanceof Error ? error.message : 'unknown error'}`
    );
  }
}

async function setupExtensions(pool: Pool): Promise<void> {
  console.log('  Installing PostgreSQL extensions...');
  await pool.query(CREATE_EXTENSIONS);
  console.log('    ✓ uuid-ossp extension');
  console.log('    ✓ Apache AGE extension');
}

async function setupGraph(pool: Pool): Promise<void> {
  console.log(`  Setting up Knowledge Graph "${GRAPH_NAME}"...`);

  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');

    // Check if graph exists
    const result = await client.query("SELECT * FROM ag_catalog.ag_graph WHERE name = $1", [
      GRAPH_NAME,
    ]);

    if (result.rows.length === 0) {
      await client.query(`SELECT create_graph('${GRAPH_NAME}')`);
      console.log(`    ✓ Graph "${GRAPH_NAME}" created`);
    } else {
      console.log(`    ✓ Graph "${GRAPH_NAME}" already exists`);
    }
  } finally {
    client.release();
  }
}

async function resetGraph(pool: Pool): Promise<void> {
  console.log(`  Resetting Knowledge Graph "${GRAPH_NAME}"...`);

  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');

    // Check if graph exists
    const result = await client.query("SELECT * FROM ag_catalog.ag_graph WHERE name = $1", [
      GRAPH_NAME,
    ]);

    if (result.rows.length > 0) {
      await client.query(`SELECT drop_graph('${GRAPH_NAME}', true)`);
      console.log(`    ✓ Graph "${GRAPH_NAME}" dropped`);
    }

    // Recreate graph
    await client.query(`SELECT create_graph('${GRAPH_NAME}')`);
    console.log(`    ✓ Graph "${GRAPH_NAME}" recreated`);
  } finally {
    client.release();
  }
}

async function setupTables(pool: Pool): Promise<void> {
  console.log('  Creating database tables...');

  // Set search path to public for table creation
  await pool.query('SET search_path = public, ag_catalog, "$user"');

  await pool.query(CREATE_TABLES);
  console.log('    ✓ conversation_sessions table');
  console.log('    ✓ messages table');
  console.log('    ✓ evaluations table');
  console.log('    ✓ evaluation_runs table');
}

async function dropTables(pool: Pool): Promise<void> {
  console.log('  Dropping existing tables...');

  await pool.query('SET search_path = public, ag_catalog, "$user"');
  await pool.query(DROP_TABLES);

  console.log('    ✓ All tables dropped');
}

async function setupIndexes(pool: Pool): Promise<void> {
  console.log('  Creating indexes...');

  await pool.query('SET search_path = public, ag_catalog, "$user"');
  await pool.query(CREATE_INDEXES);

  console.log('    ✓ All indexes created');
}

async function verifySetup(pool: Pool): Promise<void> {
  console.log('  Verifying setup...');

  // Check tables
  const tableResult = await pool.query(`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN ('conversation_sessions', 'messages', 'evaluations', 'evaluation_runs')
  `);

  if (tableResult.rows.length !== 4) {
    throw new Error('Not all tables were created');
  }
  console.log(`    ✓ ${tableResult.rows.length} tables verified`);

  // Check graph
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');

    const graphResult = await client.query("SELECT * FROM ag_catalog.ag_graph WHERE name = $1", [
      GRAPH_NAME,
    ]);

    if (graphResult.rows.length === 0) {
      throw new Error(`Graph "${GRAPH_NAME}" not found`);
    }
    console.log(`    ✓ Graph "${GRAPH_NAME}" verified`);
  } finally {
    client.release();
  }
}

// ============ Main ============

async function main(): Promise<void> {
  const { reset, force } = parseArgs();

  console.log('\n' + '='.repeat(60));
  console.log('DATABASE SETUP');
  console.log('='.repeat(60));
  console.log(`Database URL: ${DATABASE_URL.replace(/:[^@]+@/, ':***@')}`);
  console.log(`Graph Name: ${GRAPH_NAME}`);
  console.log(`Reset Mode: ${reset ? 'YES' : 'NO'}`);
  console.log('-'.repeat(60));

  if (reset && !force) {
    const confirmed = await confirm(
      '\n⚠️  WARNING: Reset mode will DELETE ALL DATA. Continue?'
    );
    if (!confirmed) {
      console.log('Aborted.');
      process.exit(0);
    }
  }

  let pool: Pool | null = null;

  try {
    console.log('\n📦 Connecting to database...');
    pool = await createPool();
    console.log('  ✓ Connected successfully\n');

    console.log('🔧 Setting up database...');

    // Setup extensions first
    await setupExtensions(pool);

    if (reset) {
      // Drop and recreate everything
      await dropTables(pool);
      await resetGraph(pool);
    }

    // Create tables and indexes
    await setupTables(pool);
    await setupIndexes(pool);

    // Setup graph (only creates if doesn't exist)
    if (!reset) {
      await setupGraph(pool);
    }

    // Verify everything is working
    console.log('\n🔍 Verification...');
    await verifySetup(pool);

    console.log('\n' + '='.repeat(60));
    console.log('✅ DATABASE SETUP COMPLETE');
    console.log('='.repeat(60));
    console.log('\nNext steps:');
    console.log('  1. Run "npm run db:seed" to load sample data');
    console.log('  2. Run "npm run dev" to start the application');
    console.log('  3. Visit http://localhost:3000/demo to test the demo\n');
  } catch (error) {
    console.error('\n❌ Setup failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

main();
