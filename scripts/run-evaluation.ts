#!/usr/bin/env npx ts-node
/**
 * scripts/run-evaluation.ts
 *
 * CLI for running headless evaluations comparing both agents.
 * Useful for automated testing and CI/CD pipelines.
 *
 * Usage:
 *   npx ts-node --project tsconfig.scripts.json scripts/run-evaluation.ts
 *   npm run evaluation
 *
 * Options:
 *   --dataset <id>        Dataset ID to use (default: content-creator)
 *   --name <name>         Name for the evaluation run
 *   --model <model>       Ollama model to use (default: llama3.2:8b)
 *   --no-reset            Don't reset graph before evaluation
 *   --questions-only      Only run evaluation questions, skip conversation phase
 *   --export <format>     Export results after completion (json or csv)
 *   --output <path>       Output path for export
 *   --quiet               Suppress progress output
 *
 * Environment:
 *   DATABASE_URL - PostgreSQL connection string
 *   OLLAMA_BASE_URL - Ollama server URL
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
const GRAPH_NAME = process.env.AGE_GRAPH_NAME || 'user_knowledge';
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

// ============ Types ============

interface EvaluationOptions {
  datasetId: string;
  name?: string;
  model: string;
  resetGraph: boolean;
  questionsOnly: boolean;
  export?: 'json' | 'csv';
  output?: string;
  quiet: boolean;
}

interface DatasetMessage {
  role: 'user';
  content: string;
}

interface DatasetDay {
  dayNumber: number;
  dayLabel: string;
  messages: DatasetMessage[];
}

interface Dataset {
  id: string;
  name: string;
  description: string;
  persona: { name: string; occupation: string; context: string };
  days: DatasetDay[];
  totalMessages: number;
}

interface EvaluationQuestion {
  id: string;
  question: string;
  expectedAnswer: string;
  category: string;
  difficulty: string;
}

interface EvaluationScores {
  precision: number;
  completeness: number;
  relevance: number;
  hallucination: number;
  total: number;
}

interface EvaluationResult {
  questionId: string;
  question: string;
  expectedAnswer: string;
  agentAnswer: string;
  scores: EvaluationScores;
  isCorrect: boolean;
  category: string;
  difficulty: string;
}

interface AgentMetrics {
  totalQuestions: number;
  correctAnswers: number;
  accuracyRate: number;
  averageScore: number;
  byCategory: Record<string, { total: number; correct: number; avgScore: number }>;
}

// ============ Dataset (inline to avoid import issues) ============

const contentCreatorDataset: Dataset = {
  id: 'content-creator',
  name: 'Tech Content Creator',
  description: 'A tech content creator named Martín.',
  persona: {
    name: 'Martín',
    occupation: 'Tech Content Creator',
    context: 'Martín is a 28-year-old tech content creator based in Buenos Aires, Argentina.',
  },
  days: [
    {
      dayNumber: 1,
      dayLabel: 'Monday - Introduction',
      messages: [
        { role: 'user', content: "Hey! I'm Martín, I'm 28 years old and I live in Buenos Aires, Argentina. I run a YouTube channel called CodeWithMartin." },
        { role: 'user', content: 'My channel focuses on web development tutorials and AI content. I currently have about 150,000 subscribers.' },
        { role: 'user', content: 'I mainly use Next.js, TypeScript, and Tailwind CSS for my projects. Python for anything AI related.' },
        { role: 'user', content: "My best friend Carlos is also a developer. He works at MercadoLibre and we've been friends since university." },
        { role: 'user', content: 'I prefer working from coffee shops rather than staying home. My favorite is Cafe Tortoni downtown.' },
      ],
    },
    {
      dayNumber: 2,
      dayLabel: 'Tuesday - Projects',
      messages: [
        { role: 'user', content: "I'm currently working on a new video series about building AI agents. It's going to be a 5-part series." },
        { role: 'user', content: "I'm also building a SaaS product called DevMetrics that helps developers track their coding habits." },
        { role: 'user', content: 'For DevMetrics, I partnered with my friend Sofia. She handles the design and marketing side.' },
        { role: 'user', content: 'The tech stack for DevMetrics is Next.js, PostgreSQL, and we deploy on Vercel.' },
        { role: 'user', content: 'I have a sponsorship deal with DigitalOcean for my YouTube videos. Been working with them for 2 years.' },
      ],
    },
    {
      dayNumber: 3,
      dayLabel: 'Wednesday - Team',
      messages: [
        { role: 'user', content: "My editor is named Lucas. He's been editing my videos for about 18 months now." },
        { role: 'user', content: 'My girlfriend Ana is a UX designer at Globant. We met at a tech conference 2 years ago.' },
        { role: 'user', content: "Ana and I are planning to attend the React Summit in Amsterdam next month. It's in mid-October." },
        { role: 'user', content: "I recently joined a mastermind group with other YouTubers. There's Fernando who does finance content and Lucia who does design." },
        { role: 'user', content: "My younger brother Diego is starting to learn programming. He's 22 and studying computer science." },
      ],
    },
  ],
  totalMessages: 15,
};

const DATASETS: Record<string, Dataset> = {
  'content-creator': contentCreatorDataset,
};

// Sample evaluation questions (subset for CLI testing)
const EVALUATION_QUESTIONS: EvaluationQuestion[] = [
  { id: 'q1', question: "What is the user's name?", expectedAnswer: 'Martín', category: 'personal', difficulty: 'easy' },
  { id: 'q2', question: 'How old is the user?', expectedAnswer: '28 years old', category: 'personal', difficulty: 'easy' },
  { id: 'q3', question: 'Where does the user live?', expectedAnswer: 'Buenos Aires, Argentina', category: 'personal', difficulty: 'easy' },
  { id: 'q4', question: "What is the user's YouTube channel called?", expectedAnswer: 'CodeWithMartin', category: 'projects', difficulty: 'easy' },
  { id: 'q5', question: "What is the user's best friend's name and where does he work?", expectedAnswer: 'Carlos, works at MercadoLibre', category: 'relationships', difficulty: 'medium' },
  { id: 'q6', question: 'What SaaS product is the user building?', expectedAnswer: 'DevMetrics', category: 'projects', difficulty: 'medium' },
  { id: 'q7', question: 'Who is Sofia and what does she do?', expectedAnswer: 'Partner on DevMetrics, handles design and marketing', category: 'relationships', difficulty: 'medium' },
  { id: 'q8', question: "What is the user's girlfriend's name and occupation?", expectedAnswer: 'Ana, UX designer at Globant', category: 'relationships', difficulty: 'medium' },
  { id: 'q9', question: 'What conference are the user and Ana planning to attend?', expectedAnswer: 'React Summit in Amsterdam', category: 'events', difficulty: 'hard' },
  { id: 'q10', question: 'What tech stack is used for DevMetrics?', expectedAnswer: 'Next.js, PostgreSQL, deployed on Vercel', category: 'technical', difficulty: 'hard' },
];

// ============ Utilities ============

function parseArgs(): EvaluationOptions {
  const args = process.argv.slice(2);
  let model = process.env.AI_MODEL || process.env.VALIDATION_MODEL || 'llama3.2:8b';
  let datasetId = 'content-creator';
  let name: string | undefined;
  let exportFormat: 'json' | 'csv' | undefined;
  let output: string | undefined;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dataset' && args[i + 1]) datasetId = args[++i];
    else if (args[i] === '--name' && args[i + 1]) name = args[++i];
    else if (args[i] === '--model' && args[i + 1]) model = args[++i];
    else if (args[i] === '--export' && args[i + 1]) {
      const f = args[++i];
      if (f === 'json' || f === 'csv') exportFormat = f;
    }
    else if (args[i] === '--output' && args[i + 1]) output = args[++i];
  }

  return {
    datasetId,
    name,
    model,
    resetGraph: !args.includes('--no-reset'),
    questionsOnly: args.includes('--questions-only'),
    export: exportFormat,
    output,
    quiet: args.includes('--quiet'),
  };
}

function log(options: EvaluationOptions, ...messages: unknown[]): void {
  if (!options.quiet) {
    console.log(...messages);
  }
}

function getAllMessages(dataset: Dataset): Array<DatasetMessage & { dayNumber: number }> {
  const messages: Array<DatasetMessage & { dayNumber: number }> = [];
  for (const day of dataset.days) {
    for (const msg of day.messages) {
      messages.push({ ...msg, dayNumber: day.dayNumber });
    }
  }
  return messages;
}

// ============ Database Operations ============

async function createPool(): Promise<Pool> {
  const pool = new Pool({
    connectionString: DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000,
  });
  const client = await pool.connect();
  client.release();
  return pool;
}

async function createSession(pool: Pool, name: string, agentType: string, datasetId: string, model: string): Promise<string> {
  const result = await pool.query(
    `INSERT INTO conversation_sessions (name, agent_type, model_provider, model_name, dataset_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [name, agentType, 'ollama', model, datasetId]
  );
  return result.rows[0].id;
}

async function createEvaluationRun(pool: Pool, datasetId: string, name: string, model: string): Promise<string> {
  const result = await pool.query(
    `INSERT INTO evaluation_runs (name, dataset_id, chat_provider, chat_model, eval_provider, eval_model, status, started_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [name, datasetId, 'ollama', model, 'ollama', model, 'running', new Date()]
  );
  return result.rows[0].id;
}

async function updateRunMetrics(pool: Pool, runId: string, noMemoryAcc: number, withKGAcc: number, nodes: number, relations: number): Promise<void> {
  await pool.query(
    `UPDATE evaluation_runs SET
      no_memory_accuracy = $2, with_kg_accuracy = $3,
      graph_total_nodes = $4, graph_total_relations = $5,
      status = 'completed', completed_at = $6
     WHERE id = $1`,
    [runId, noMemoryAcc, withKGAcc, nodes, relations, new Date()]
  );
}

async function saveEvaluation(
  pool: Pool,
  runId: string,
  sessionId: string,
  result: EvaluationResult
): Promise<void> {
  await pool.query(
    `INSERT INTO evaluations (run_id, session_id, question_id, question, expected_answer, agent_answer,
      precision_score, completeness_score, relevance_score, hallucination_score, total_score,
      is_correct, category, difficulty)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [
      runId, sessionId, result.questionId, result.question, result.expectedAnswer, result.agentAnswer,
      result.scores.precision, result.scores.completeness, result.scores.relevance,
      result.scores.hallucination, result.scores.total, result.isCorrect,
      result.category, result.difficulty
    ]
  );
}

async function resetKnowledgeGraph(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');
    const result = await client.query("SELECT * FROM ag_catalog.ag_graph WHERE name = $1", [GRAPH_NAME]);
    if (result.rows.length > 0) {
      await client.query(`SELECT * FROM cypher('${GRAPH_NAME}', $$ MATCH (n) DETACH DELETE n RETURN count(n) $$) as (count agtype)`);
    }
  } finally {
    client.release();
  }
}

async function getGraphStats(pool: Pool): Promise<{ nodes: number; relations: number }> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');
    const nodeResult = await client.query(`SELECT * FROM cypher('${GRAPH_NAME}', $$ MATCH (n) RETURN count(n) as count $$) as (count agtype)`);
    const relResult = await client.query(`SELECT * FROM cypher('${GRAPH_NAME}', $$ MATCH ()-[r]->() RETURN count(r) as count $$) as (count agtype)`);
    return {
      nodes: JSON.parse(nodeResult.rows[0]?.count || '0'),
      relations: JSON.parse(relResult.rows[0]?.count || '0'),
    };
  } finally {
    client.release();
  }
}

// ============ AI Operations ============

async function checkOllama(): Promise<boolean> {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    return response.ok;
  } catch {
    return false;
  }
}

async function chat(model: string, message: string, systemPrompt?: string): Promise<string> {
  const messages = systemPrompt
    ? [{ role: 'system', content: systemPrompt }, { role: 'user', content: message }]
    : [{ role: 'user', content: message }];

  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: false, options: { temperature: 0.7, num_predict: 200 } }),
  });

  if (!response.ok) throw new Error(`Ollama error: ${response.status}`);
  const data = (await response.json()) as { message?: { content: string } };
  return data.message?.content || '';
}

async function extractEntities(pool: Pool, model: string, text: string): Promise<void> {
  const prompt = `Extract entities from this text. Return JSON with "entities" array containing objects with "name" and "type".
Types: Person, Company, Project, Technology, Location
Text: "${text}"
Only return valid JSON.`;

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], stream: false, format: 'json', options: { temperature: 0.1 } }),
    });

    if (!response.ok) return;
    const data = (await response.json()) as { message?: { content: string } };
    if (!data.message?.content) return;

    const content = data.message.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(content) as { entities?: Array<{ name: string; type: string }> };
    if (!parsed.entities) return;

    const client = await pool.connect();
    try {
      await client.query("LOAD 'age'");
      await client.query('SET search_path = ag_catalog, "$user", public');
      for (const e of parsed.entities) {
        if (!e.name || !e.type) continue;
        const id = e.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
        const cypher = `MERGE (n:${e.type} {id: '${id}'}) ON CREATE SET n.name = '${e.name.replace(/'/g, "\\'")}' RETURN n`;
        try { await client.query(`SELECT * FROM cypher('${GRAPH_NAME}', $$ ${cypher} $$) as (n agtype)`); } catch { /* ignore */ }
      }
    } finally {
      client.release();
    }
  } catch { /* best effort */ }
}

async function getGraphContext(pool: Pool): Promise<string> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');
    const result = await client.query(`SELECT * FROM cypher('${GRAPH_NAME}', $$ MATCH (n) RETURN labels(n)[0] as type, n.name as name LIMIT 20 $$) as (type agtype, name agtype)`);
    if (result.rows.length === 0) return '';
    return 'Known entities:\n' + result.rows.map(r => `- ${JSON.parse(r.name)} (${JSON.parse(r.type)})`).join('\n');
  } catch {
    return '';
  } finally {
    client.release();
  }
}

async function evaluateAnswer(model: string, q: EvaluationQuestion, answer: string): Promise<EvaluationScores & { isCorrect: boolean }> {
  const prompt = `Evaluate this answer. Return JSON with scores (0-10) for: precision, completeness, relevance, hallucination (10=no hallucination), and isCorrect (boolean).
Question: ${q.question}
Expected: ${q.expectedAnswer}
Answer: ${answer}
Only return JSON.`;

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], stream: false, format: 'json', options: { temperature: 0.1 } }),
    });

    if (!response.ok) return { precision: 0, completeness: 0, relevance: 0, hallucination: 0, total: 0, isCorrect: false };
    const data = (await response.json()) as { message?: { content: string } };
    const content = data.message?.content?.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim() || '{}';
    const parsed = JSON.parse(content) as Partial<EvaluationScores & { isCorrect: boolean }>;

    const scores = {
      precision: parsed.precision ?? 0,
      completeness: parsed.completeness ?? 0,
      relevance: parsed.relevance ?? 0,
      hallucination: parsed.hallucination ?? 0,
      total: 0,
      isCorrect: parsed.isCorrect ?? false,
    };
    scores.total = (scores.precision * 0.3 + scores.completeness * 0.3 + scores.relevance * 0.2 + scores.hallucination * 0.2);
    return scores;
  } catch {
    return { precision: 0, completeness: 0, relevance: 0, hallucination: 0, total: 0, isCorrect: false };
  }
}

// ============ Main Evaluation Logic ============

function calculateMetrics(results: EvaluationResult[]): AgentMetrics {
  const correct = results.filter(r => r.isCorrect).length;
  const avgScore = results.reduce((sum, r) => sum + r.scores.total, 0) / (results.length || 1);

  const byCategory: Record<string, { total: number; correct: number; avgScore: number }> = {};
  for (const r of results) {
    if (!byCategory[r.category]) byCategory[r.category] = { total: 0, correct: 0, avgScore: 0 };
    byCategory[r.category].total++;
    if (r.isCorrect) byCategory[r.category].correct++;
  }

  for (const cat of Object.keys(byCategory)) {
    const catResults = results.filter(r => r.category === cat);
    byCategory[cat].avgScore = catResults.reduce((sum, r) => sum + r.scores.total, 0) / catResults.length;
  }

  return {
    totalQuestions: results.length,
    correctAnswers: correct,
    accuracyRate: (correct / results.length) * 100,
    averageScore: avgScore,
    byCategory,
  };
}

async function runEvaluation(options: EvaluationOptions): Promise<void> {
  const dataset = DATASETS[options.datasetId];
  if (!dataset) {
    console.error(`Unknown dataset: ${options.datasetId}`);
    process.exit(1);
  }

  log(options, '\n' + '='.repeat(60));
  log(options, 'HEADLESS EVALUATION');
  log(options, '='.repeat(60));
  log(options, `Dataset: ${dataset.name}`);
  log(options, `Model: ${options.model}`);
  log(options, `Reset Graph: ${options.resetGraph}`);
  log(options, '-'.repeat(60));

  let pool: Pool | null = null;

  try {
    log(options, '\n📦 Connecting...');
    pool = await createPool();

    log(options, '🤖 Checking Ollama...');
    if (!(await checkOllama())) {
      console.error('❌ Ollama not available');
      process.exit(1);
    }

    if (options.resetGraph) {
      log(options, '🗑️  Resetting graph...');
      await resetKnowledgeGraph(pool);
    }

    // Create sessions and run
    const runName = options.name || `CLI Evaluation: ${dataset.name}`;
    const runId = await createEvaluationRun(pool, dataset.id, runName, options.model);
    const noMemorySessionId = await createSession(pool, `${runName} - No Memory`, 'no_memory', dataset.id, options.model);
    const withKGSessionId = await createSession(pool, `${runName} - With KG`, 'with_kg', dataset.id, options.model);

    log(options, `\n📝 Run ID: ${runId.slice(0, 8)}...`);

    // Conversation phase
    if (!options.questionsOnly) {
      log(options, '\n💬 Conversation phase...');
      const messages = getAllMessages(dataset);

      for (let i = 0; i < messages.length; i++) {
        const msg = messages[i];
        process.stdout.write(options.quiet ? '' : `  [${i + 1}/${messages.length}] Processing...`);

        // Extract entities for with-KG
        await extractEntities(pool, options.model, msg.content);

        // Generate responses
        await chat(options.model, msg.content, 'You are a helpful assistant.');
        const context = await getGraphContext(pool);
        await chat(options.model, msg.content, context ? `Context:\n${context}\n\nYou are a helpful assistant.` : 'You are a helpful assistant.');

        if (!options.quiet) console.log(' ✓');
      }
    }

    // Evaluation phase
    log(options, '\n📊 Evaluation phase...');
    const noMemoryResults: EvaluationResult[] = [];
    const withKGResults: EvaluationResult[] = [];

    for (let i = 0; i < EVALUATION_QUESTIONS.length; i++) {
      const q = EVALUATION_QUESTIONS[i];
      process.stdout.write(options.quiet ? '' : `  [${i + 1}/${EVALUATION_QUESTIONS.length}] ${q.question.slice(0, 30)}...`);

      // No-memory agent
      const noMemoryAnswer = await chat(options.model, q.question, 'You are a helpful assistant. Only answer based on what you know from the conversation.');
      const noMemoryScores = await evaluateAnswer(options.model, q, noMemoryAnswer);
      const noMemoryResult: EvaluationResult = {
        questionId: q.id,
        question: q.question,
        expectedAnswer: q.expectedAnswer,
        agentAnswer: noMemoryAnswer,
        scores: noMemoryScores,
        isCorrect: noMemoryScores.isCorrect,
        category: q.category,
        difficulty: q.difficulty,
      };
      noMemoryResults.push(noMemoryResult);
      await saveEvaluation(pool, runId, noMemorySessionId, noMemoryResult);

      // With-KG agent
      const context = await getGraphContext(pool);
      const withKGAnswer = await chat(options.model, q.question, context ? `Context:\n${context}\n\nYou are a helpful assistant.` : 'You are a helpful assistant.');
      const withKGScores = await evaluateAnswer(options.model, q, withKGAnswer);
      const withKGResult: EvaluationResult = {
        questionId: q.id,
        question: q.question,
        expectedAnswer: q.expectedAnswer,
        agentAnswer: withKGAnswer,
        scores: withKGScores,
        isCorrect: withKGScores.isCorrect,
        category: q.category,
        difficulty: q.difficulty,
      };
      withKGResults.push(withKGResult);
      await saveEvaluation(pool, runId, withKGSessionId, withKGResult);

      if (!options.quiet) console.log(' ✓');
    }

    // Calculate metrics
    const noMemoryMetrics = calculateMetrics(noMemoryResults);
    const withKGMetrics = calculateMetrics(withKGResults);
    const graphStats = await getGraphStats(pool);

    await updateRunMetrics(pool, runId, noMemoryMetrics.accuracyRate, withKGMetrics.accuracyRate, graphStats.nodes, graphStats.relations);

    // Print results
    log(options, '\n' + '='.repeat(60));
    log(options, 'RESULTS');
    log(options, '='.repeat(60));
    log(options, `\nNo-Memory Agent:`);
    log(options, `  Accuracy: ${noMemoryMetrics.accuracyRate.toFixed(1)}%`);
    log(options, `  Avg Score: ${noMemoryMetrics.averageScore.toFixed(2)}/10`);
    log(options, `  Correct: ${noMemoryMetrics.correctAnswers}/${noMemoryMetrics.totalQuestions}`);

    log(options, `\nWith-KG Agent:`);
    log(options, `  Accuracy: ${withKGMetrics.accuracyRate.toFixed(1)}%`);
    log(options, `  Avg Score: ${withKGMetrics.averageScore.toFixed(2)}/10`);
    log(options, `  Correct: ${withKGMetrics.correctAnswers}/${withKGMetrics.totalQuestions}`);

    log(options, `\nImprovement: +${(withKGMetrics.accuracyRate - noMemoryMetrics.accuracyRate).toFixed(1)}%`);
    log(options, `Graph: ${graphStats.nodes} nodes, ${graphStats.relations} relations`);

    // Export if requested
    if (options.export) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = options.output || `evaluation-${runId.slice(0, 8)}-${timestamp}.${options.export}`;
      const outputPath = path.resolve(filename);

      const exportData = {
        runId,
        datasetId: dataset.id,
        model: options.model,
        timestamp: new Date().toISOString(),
        noMemory: { metrics: noMemoryMetrics, results: noMemoryResults },
        withKG: { metrics: withKGMetrics, results: withKGResults },
        graphStats,
      };

      if (options.export === 'json') {
        fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
      } else {
        const headers = ['agent', 'question_id', 'question', 'expected', 'answer', 'precision', 'completeness', 'relevance', 'hallucination', 'total', 'correct', 'category', 'difficulty'];
        const rows = [
          ...noMemoryResults.map(r => ['no_memory', r.questionId, r.question, r.expectedAnswer, r.agentAnswer, r.scores.precision, r.scores.completeness, r.scores.relevance, r.scores.hallucination, r.scores.total, r.isCorrect, r.category, r.difficulty].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')),
          ...withKGResults.map(r => ['with_kg', r.questionId, r.question, r.expectedAnswer, r.agentAnswer, r.scores.precision, r.scores.completeness, r.scores.relevance, r.scores.hallucination, r.scores.total, r.isCorrect, r.category, r.difficulty].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')),
        ];
        fs.writeFileSync(outputPath, [headers.join(','), ...rows].join('\n'));
      }

      log(options, `\n📁 Exported to: ${outputPath}`);
    }

    log(options, '\n' + '='.repeat(60));
    log(options, '✅ EVALUATION COMPLETE');
    log(options, '='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ Evaluation failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    if (pool) await pool.end();
  }
}

// Run
runEvaluation(parseArgs());
