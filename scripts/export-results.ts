#!/usr/bin/env npx ts-node
/**
 * scripts/export-results.ts
 *
 * Export evaluation results to JSON or CSV files.
 * Supports exporting individual runs or all results.
 *
 * Usage:
 *   npx ts-node --project tsconfig.scripts.json scripts/export-results.ts
 *   npm run export
 *
 * Options:
 *   --run-id <id>       Export specific evaluation run
 *   --format <format>   Output format: json, csv (default: json)
 *   --output <path>     Output file path (default: auto-generated)
 *   --all               Export all evaluation runs
 *   --summary           Export summary only (no individual results)
 *
 * Environment:
 *   DATABASE_URL - PostgreSQL connection string
 */

import { config } from 'dotenv';
import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables
config({ path: '.env.local' });
config({ path: '.env' });

// ============ Configuration ============

const DATABASE_URL =
  process.env.DATABASE_URL ||
  `postgresql://${process.env.POSTGRES_USER || 'postgres'}:${process.env.POSTGRES_PASSWORD || 'postgres'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5433'}/${process.env.POSTGRES_DB || 'memory_agents'}`;

// ============ Types ============

interface ExportOptions {
  runId?: string;
  format: 'json' | 'csv';
  output?: string;
  exportAll: boolean;
  summaryOnly: boolean;
}

interface EvaluationRun {
  id: string;
  name: string | null;
  dataset_id: string;
  status: string;
  chat_provider: string | null;
  chat_model: string | null;
  eval_provider: string | null;
  eval_model: string | null;
  no_memory_accuracy: string | null;
  with_kg_accuracy: string | null;
  graph_total_nodes: number | null;
  graph_total_relations: number | null;
  started_at: Date | null;
  completed_at: Date | null;
  created_at: Date;
}

interface EvaluationResult {
  id: string;
  run_id: string;
  question_id: string;
  question: string;
  expected_answer: string;
  agent_answer: string;
  precision_score: string | null;
  completeness_score: string | null;
  relevance_score: string | null;
  hallucination_score: string | null;
  total_score: string | null;
  is_correct: boolean | null;
  judge_explanation: string | null;
  category: string | null;
  difficulty: string | null;
  session_id: string;
}

interface SessionInfo {
  id: string;
  agent_type: string;
}

// ============ Utilities ============

function parseArgs(): ExportOptions {
  const args = process.argv.slice(2);

  let format: 'json' | 'csv' = 'json';
  let runId: string | undefined;
  let output: string | undefined;

  // Parse options
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--run-id' && args[i + 1]) {
      runId = args[++i];
    } else if (args[i] === '--format' && args[i + 1]) {
      const f = args[++i];
      if (f === 'json' || f === 'csv') {
        format = f;
      }
    } else if (args[i] === '--output' && args[i + 1]) {
      output = args[++i];
    }
  }

  return {
    runId,
    format,
    output,
    exportAll: args.includes('--all'),
    summaryOnly: args.includes('--summary'),
  };
}

function escapeCSV(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDate(date: Date | null): string {
  if (!date) return '';
  return date.toISOString();
}

// ============ Database Operations ============

async function createPool(): Promise<Pool> {
  const pool = new Pool({
    connectionString: DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000,
  });

  try {
    const client = await pool.connect();
    client.release();
    return pool;
  } catch (error) {
    throw new Error(
      `Failed to connect to database: ${error instanceof Error ? error.message : 'unknown'}`
    );
  }
}

async function getEvaluationRuns(pool: Pool, runId?: string): Promise<EvaluationRun[]> {
  let query = 'SELECT * FROM evaluation_runs';
  const params: string[] = [];

  if (runId) {
    query += ' WHERE id = $1';
    params.push(runId);
  }

  query += ' ORDER BY created_at DESC';

  const result = await pool.query(query, params);
  return result.rows;
}

async function getEvaluationResults(pool: Pool, runId: string): Promise<EvaluationResult[]> {
  const result = await pool.query(
    'SELECT * FROM evaluations WHERE run_id = $1 ORDER BY created_at',
    [runId]
  );
  return result.rows;
}

async function getSessionInfo(pool: Pool, sessionId: string): Promise<SessionInfo | null> {
  const result = await pool.query(
    'SELECT id, agent_type FROM conversation_sessions WHERE id = $1',
    [sessionId]
  );
  return result.rows[0] || null;
}

// ============ Export Functions ============

function generateRunSummary(run: EvaluationRun): Record<string, unknown> {
  return {
    id: run.id,
    name: run.name,
    datasetId: run.dataset_id,
    status: run.status,
    config: {
      chatProvider: run.chat_provider,
      chatModel: run.chat_model,
      evalProvider: run.eval_provider,
      evalModel: run.eval_model,
    },
    metrics: {
      noMemoryAccuracy: run.no_memory_accuracy ? parseFloat(run.no_memory_accuracy) : null,
      withKGAccuracy: run.with_kg_accuracy ? parseFloat(run.with_kg_accuracy) : null,
      accuracyImprovement:
        run.no_memory_accuracy && run.with_kg_accuracy
          ? parseFloat(run.with_kg_accuracy) - parseFloat(run.no_memory_accuracy)
          : null,
    },
    graphStats: {
      totalNodes: run.graph_total_nodes,
      totalRelations: run.graph_total_relations,
    },
    timing: {
      startedAt: formatDate(run.started_at),
      completedAt: formatDate(run.completed_at),
      createdAt: formatDate(run.created_at),
    },
  };
}

async function exportToJSON(
  pool: Pool,
  runs: EvaluationRun[],
  options: ExportOptions
): Promise<string> {
  const output: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    totalRuns: runs.length,
    runs: [],
  };

  const runData: Array<Record<string, unknown>> = [];

  for (const run of runs) {
    const runEntry: Record<string, unknown> = {
      ...generateRunSummary(run),
    };

    if (!options.summaryOnly) {
      const results = await getEvaluationResults(pool, run.id);

      // Group results by agent type
      const noMemoryResults: EvaluationResult[] = [];
      const withKGResults: EvaluationResult[] = [];

      for (const result of results) {
        const session = await getSessionInfo(pool, result.session_id);
        if (session?.agent_type === 'no_memory') {
          noMemoryResults.push(result);
        } else if (session?.agent_type === 'with_kg') {
          withKGResults.push(result);
        }
      }

      runEntry.results = {
        noMemory: noMemoryResults.map((r) => ({
          questionId: r.question_id,
          question: r.question,
          expectedAnswer: r.expected_answer,
          agentAnswer: r.agent_answer,
          scores: {
            precision: r.precision_score ? parseFloat(r.precision_score) : null,
            completeness: r.completeness_score ? parseFloat(r.completeness_score) : null,
            relevance: r.relevance_score ? parseFloat(r.relevance_score) : null,
            hallucination: r.hallucination_score ? parseFloat(r.hallucination_score) : null,
            total: r.total_score ? parseFloat(r.total_score) : null,
          },
          isCorrect: r.is_correct,
          explanation: r.judge_explanation,
          category: r.category,
          difficulty: r.difficulty,
        })),
        withKG: withKGResults.map((r) => ({
          questionId: r.question_id,
          question: r.question,
          expectedAnswer: r.expected_answer,
          agentAnswer: r.agent_answer,
          scores: {
            precision: r.precision_score ? parseFloat(r.precision_score) : null,
            completeness: r.completeness_score ? parseFloat(r.completeness_score) : null,
            relevance: r.relevance_score ? parseFloat(r.relevance_score) : null,
            hallucination: r.hallucination_score ? parseFloat(r.hallucination_score) : null,
            total: r.total_score ? parseFloat(r.total_score) : null,
          },
          isCorrect: r.is_correct,
          explanation: r.judge_explanation,
          category: r.category,
          difficulty: r.difficulty,
        })),
      };
    }

    runData.push(runEntry);
  }

  output.runs = runData;
  return JSON.stringify(output, null, 2);
}

async function exportToCSV(
  pool: Pool,
  runs: EvaluationRun[],
  options: ExportOptions
): Promise<string> {
  if (options.summaryOnly) {
    // Export runs summary only
    const headers = [
      'id',
      'name',
      'dataset_id',
      'status',
      'chat_provider',
      'chat_model',
      'no_memory_accuracy',
      'with_kg_accuracy',
      'accuracy_improvement',
      'graph_nodes',
      'graph_relations',
      'started_at',
      'completed_at',
    ];

    const rows = runs.map((run) => [
      escapeCSV(run.id),
      escapeCSV(run.name),
      escapeCSV(run.dataset_id),
      escapeCSV(run.status),
      escapeCSV(run.chat_provider),
      escapeCSV(run.chat_model),
      escapeCSV(run.no_memory_accuracy),
      escapeCSV(run.with_kg_accuracy),
      escapeCSV(
        run.no_memory_accuracy && run.with_kg_accuracy
          ? (parseFloat(run.with_kg_accuracy) - parseFloat(run.no_memory_accuracy)).toFixed(2)
          : ''
      ),
      escapeCSV(run.graph_total_nodes),
      escapeCSV(run.graph_total_relations),
      escapeCSV(formatDate(run.started_at)),
      escapeCSV(formatDate(run.completed_at)),
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  // Export detailed results
  const headers = [
    'run_id',
    'run_name',
    'dataset_id',
    'agent_type',
    'question_id',
    'question',
    'expected_answer',
    'agent_answer',
    'precision',
    'completeness',
    'relevance',
    'hallucination',
    'total_score',
    'is_correct',
    'category',
    'difficulty',
    'explanation',
  ];

  const rows: string[][] = [];

  for (const run of runs) {
    const results = await getEvaluationResults(pool, run.id);

    for (const result of results) {
      const session = await getSessionInfo(pool, result.session_id);

      rows.push([
        escapeCSV(run.id),
        escapeCSV(run.name),
        escapeCSV(run.dataset_id),
        escapeCSV(session?.agent_type),
        escapeCSV(result.question_id),
        escapeCSV(result.question),
        escapeCSV(result.expected_answer),
        escapeCSV(result.agent_answer),
        escapeCSV(result.precision_score),
        escapeCSV(result.completeness_score),
        escapeCSV(result.relevance_score),
        escapeCSV(result.hallucination_score),
        escapeCSV(result.total_score),
        escapeCSV(result.is_correct),
        escapeCSV(result.category),
        escapeCSV(result.difficulty),
        escapeCSV(result.judge_explanation),
      ]);
    }
  }

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

// ============ Main ============

async function main(): Promise<void> {
  const options = parseArgs();

  console.log('\n' + '='.repeat(60));
  console.log('EXPORT EVALUATION RESULTS');
  console.log('='.repeat(60));
  console.log(`Format: ${options.format.toUpperCase()}`);
  console.log(`Run ID: ${options.runId || 'ALL'}`);
  console.log(`Summary Only: ${options.summaryOnly ? 'YES' : 'NO'}`);
  console.log('-'.repeat(60));

  let pool: Pool | null = null;

  try {
    // Connect to database
    console.log('\n📦 Connecting to database...');
    pool = await createPool();
    console.log('  ✓ Connected\n');

    // Get evaluation runs
    console.log('📊 Fetching evaluation runs...');
    const runs = await getEvaluationRuns(pool, options.runId);

    if (runs.length === 0) {
      console.log('  ⚠️  No evaluation runs found');
      if (options.runId) {
        console.log(`  Make sure run ID "${options.runId}" exists`);
      }
      process.exit(0);
    }

    console.log(`  ✓ Found ${runs.length} evaluation run(s)\n`);

    // Generate output
    console.log('📝 Generating export...');
    let content: string;

    if (options.format === 'json') {
      content = await exportToJSON(pool, runs, options);
    } else {
      content = await exportToCSV(pool, runs, options);
    }

    // Determine output path
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const defaultFilename = options.runId
      ? `evaluation-${options.runId.slice(0, 8)}-${timestamp}.${options.format}`
      : `evaluations-all-${timestamp}.${options.format}`;

    const outputPath = options.output || path.join(process.cwd(), 'exports', defaultFilename);

    // Ensure exports directory exists
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Write file
    fs.writeFileSync(outputPath, content, 'utf-8');
    console.log(`  ✓ Export complete\n`);

    console.log('='.repeat(60));
    console.log('✅ EXPORT SUCCESSFUL');
    console.log('='.repeat(60));
    console.log(`\nOutput: ${outputPath}`);
    console.log(`Size: ${(content.length / 1024).toFixed(2)} KB`);
    console.log(`Runs exported: ${runs.length}\n`);
  } catch (error) {
    console.error('\n❌ Export failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

main();
