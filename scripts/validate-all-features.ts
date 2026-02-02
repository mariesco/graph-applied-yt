#!/usr/bin/env npx ts-node
/**
 * scripts/validate-all-features.ts
 *
 * Comprehensive validation script that tests all system features.
 * Run this before deploying or recording demos to ensure everything works.
 *
 * Usage:
 *   npx ts-node --project tsconfig.scripts.json scripts/validate-all-features.ts
 *   npm run validate:all
 *
 * Prerequisites:
 *   - Docker containers running (PostgreSQL + Ollama)
 *   - Next.js dev server running on port 3000
 *
 * Environment:
 *   OLLAMA_BASE_URL - Ollama server URL (default: http://localhost:11434)
 *   VALIDATION_MODEL - Model to test with (default: llama3.2:8b)
 *   NEXT_PUBLIC_APP_URL - App URL (default: http://localhost:3000)
 */

import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.local' });
config({ path: '.env' });

// ============ Types ============

interface TestResult {
  name: string;
  category: string;
  passed: boolean;
  duration: number;
  error?: string;
  details?: Record<string, unknown>;
}

interface ValidationReport {
  timestamp: Date;
  appUrl: string;
  ollamaUrl: string;
  model: string;
  categories: {
    name: string;
    passed: number;
    failed: number;
    tests: TestResult[];
  }[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    duration: number;
  };
}

// ============ Configuration ============

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const VALIDATION_MODEL = process.env.VALIDATION_MODEL || 'llama3.2:8b';

// ============ Test Utilities ============

async function runTest(
  name: string,
  category: string,
  testFn: () => Promise<Record<string, unknown> | void>
): Promise<TestResult> {
  const start = Date.now();
  try {
    const details = await testFn();
    return {
      name,
      category,
      passed: true,
      duration: Date.now() - start,
      details: details || undefined,
    };
  } catch (error) {
    return {
      name,
      category,
      passed: false,
      duration: Date.now() - start,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function printResult(result: TestResult): void {
  const status = result.passed ? '✅' : '❌';
  const duration = `(${result.duration}ms)`;

  console.log(`  ${status} ${result.name} ${duration}`);

  if (result.error) {
    console.log(`     Error: ${result.error}`);
  }

  if (result.details && Object.keys(result.details).length > 0) {
    for (const [key, value] of Object.entries(result.details)) {
      const displayValue =
        typeof value === 'object' ? JSON.stringify(value).substring(0, 50) : String(value);
      console.log(`     ${key}: ${displayValue}`);
    }
  }
}

function printReport(report: ValidationReport): void {
  console.log('\n' + '═'.repeat(70));
  console.log('  MEMORY AGENT COMPARISON SYSTEM - VALIDATION REPORT');
  console.log('═'.repeat(70));
  console.log(`  Timestamp:    ${report.timestamp.toISOString()}`);
  console.log(`  App URL:      ${report.appUrl}`);
  console.log(`  Ollama URL:   ${report.ollamaUrl}`);
  console.log(`  Model:        ${report.model}`);
  console.log('─'.repeat(70));

  for (const category of report.categories) {
    const categoryStatus = category.failed === 0 ? '✅' : '⚠️';
    console.log(
      `\n${categoryStatus} ${category.name} (${category.passed}/${category.passed + category.failed} passed)`
    );

    for (const test of category.tests) {
      printResult(test);
    }
  }

  console.log('\n' + '─'.repeat(70));
  const emoji = report.summary.failed === 0 ? '🎉' : '⚠️';
  console.log(
    `${emoji} SUMMARY: ${report.summary.passed}/${report.summary.total} tests passed ` +
      `(${report.summary.duration}ms total)`
  );

  if (report.summary.failed > 0) {
    console.log(`\n❌ ${report.summary.failed} test(s) failed. Please fix before proceeding.`);
  } else {
    console.log(
      '\n✨ All tests passed! System is ready for demos and recording.\n' +
        '   Run: npm run dev\n' +
        '   Open: http://localhost:3000/demo'
    );
  }

  console.log('═'.repeat(70) + '\n');
}

// ============ Infrastructure Tests ============

async function testAppHealth(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/health`);
  const data = (await response.json()) as {
    status: string;
    database: boolean;
    graphDatabase: boolean;
    ollama: boolean;
  };

  if (data.status === 'unhealthy') {
    throw new Error(`Health check failed: ${JSON.stringify(data)}`);
  }

  return {
    status: data.status,
    database: data.database,
    graphDatabase: data.graphDatabase,
    ollama: data.ollama,
  };
}

async function testOllamaConnectivity(): Promise<Record<string, unknown>> {
  const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);

  if (!response.ok) {
    throw new Error(`Ollama returned status ${response.status}`);
  }

  const data = (await response.json()) as { models?: Array<{ name: string }> };
  const models = data.models?.map((m) => m.name) || [];

  const baseName = VALIDATION_MODEL.split(':')[0];
  const hasModel = models.some((m) => m === VALIDATION_MODEL || m.startsWith(`${baseName}:`));

  if (!hasModel) {
    throw new Error(`Model "${VALIDATION_MODEL}" not available. Run: ollama pull ${VALIDATION_MODEL}`);
  }

  return { modelsAvailable: models.length, targetModel: VALIDATION_MODEL };
}

async function testDatabaseConnection(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/health`);
  const data = (await response.json()) as { database: boolean; graphDatabase: boolean };

  if (!data.database) {
    throw new Error('PostgreSQL connection failed');
  }

  if (!data.graphDatabase) {
    throw new Error('Apache AGE graph connection failed');
  }

  return { database: 'connected', graph: 'connected' };
}

// ============ Dataset Tests ============

async function testDatasetList(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/dataset`);
  const data = (await response.json()) as {
    success: boolean;
    data?: { datasets: Array<{ id: string }> };
  };

  if (!data.success || !data.data?.datasets) {
    throw new Error('Failed to list datasets');
  }

  const datasetIds = data.data.datasets.map((d) => d.id);
  const requiredDatasets = ['content-creator', 'startup-founder', 'student'];
  const missingDatasets = requiredDatasets.filter((id) => !datasetIds.includes(id));

  if (missingDatasets.length > 0) {
    throw new Error(`Missing datasets: ${missingDatasets.join(', ')}`);
  }

  return { datasetsFound: datasetIds.length, required: requiredDatasets };
}

async function testDatasetDetails(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/dataset/content-creator`);
  const data = (await response.json()) as {
    success: boolean;
    data?: {
      dataset: {
        id: string;
        name: string;
        totalMessages: number;
        days: Array<{ dayNumber: number }>;
      };
    };
  };

  if (!data.success || !data.data?.dataset) {
    throw new Error('Failed to get dataset details');
  }

  const dataset = data.data.dataset;

  if (dataset.days.length !== 7) {
    throw new Error(`Expected 7 days, got ${dataset.days.length}`);
  }

  if (dataset.totalMessages !== 35) {
    throw new Error(`Expected 35 messages, got ${dataset.totalMessages}`);
  }

  return {
    datasetId: dataset.id,
    name: dataset.name,
    days: dataset.days.length,
    messages: dataset.totalMessages,
  };
}

// ============ Session Tests ============

async function testSessionCreate(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Validation Test Session',
      agentType: 'with_kg',
      modelProvider: 'ollama',
      modelName: VALIDATION_MODEL,
      datasetId: 'content-creator',
    }),
  });

  const data = (await response.json()) as {
    success: boolean;
    data?: { session: { id: string } };
  };

  if (!data.success || !data.data?.session) {
    throw new Error('Failed to create session');
  }

  // Store session ID for cleanup
  (global as unknown as Record<string, string>).__testSessionId = data.data.session.id;

  return { sessionId: data.data.session.id };
}

async function testSessionList(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/session?limit=10`);
  const data = (await response.json()) as {
    success: boolean;
    data?: { sessions: Array<{ id: string }> };
  };

  if (!data.success) {
    throw new Error('Failed to list sessions');
  }

  return { sessionsFound: data.data?.sessions.length || 0 };
}

// ============ Graph Tests ============

async function testGraphStats(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/graph/stats`);
  const data = (await response.json()) as {
    success: boolean;
    data?: { totalNodes: number; totalRelations: number };
  };

  if (!data.success) {
    throw new Error('Failed to get graph stats');
  }

  return {
    nodes: data.data?.totalNodes || 0,
    relations: data.data?.totalRelations || 0,
  };
}

async function testGraphExtraction(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/graph/extract`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: 'I am a test user named ValidationBot and I work at TestCorp as a QA engineer.',
      insertIntoGraph: false,
    }),
  });

  const data = (await response.json()) as {
    success: boolean;
    data?: {
      extraction: { entities: Array<{ name: string; type: string }> };
    };
  };

  if (!data.success) {
    throw new Error('Failed to extract entities');
  }

  const entities = data.data?.extraction.entities || [];

  return {
    entitiesExtracted: entities.length,
    types: [...new Set(entities.map((e) => e.type))],
  };
}

async function testGraphContext(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/graph/context?format=text&depth=2`);
  const data = (await response.json()) as {
    success: boolean;
    data?: { context: string };
  };

  if (!data.success) {
    throw new Error('Failed to get graph context');
  }

  return {
    contextLength: data.data?.context?.length || 0,
  };
}

// ============ Chat Tests ============

async function testChatNoMemory(): Promise<Record<string, unknown>> {
  // First create a session for no-memory agent
  const sessionRes = await fetch(`${APP_URL}/api/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'No Memory Test',
      agentType: 'no_memory',
      modelProvider: 'ollama',
      modelName: VALIDATION_MODEL,
    }),
  });

  const sessionData = (await sessionRes.json()) as {
    success: boolean;
    data?: { session: { id: string } };
  };

  if (!sessionData.success || !sessionData.data?.session.id) {
    throw new Error('Failed to create no-memory session');
  }

  const response = await fetch(`${APP_URL}/api/chat/no-memory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: sessionData.data.session.id,
      message: 'Say "test passed" in exactly two words.',
    }),
  });

  const data = (await response.json()) as {
    success: boolean;
    data?: { message: { content: string }; tokensUsed: number; latencyMs: number };
  };

  if (!data.success || !data.data?.message) {
    throw new Error('No-memory chat failed');
  }

  return {
    responseLength: data.data.message.content.length,
    tokensUsed: data.data.tokensUsed,
    latencyMs: data.data.latencyMs,
  };
}

async function testChatWithKG(): Promise<Record<string, unknown>> {
  // First create a session for with-kg agent
  const sessionRes = await fetch(`${APP_URL}/api/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'With KG Test',
      agentType: 'with_kg',
      modelProvider: 'ollama',
      modelName: VALIDATION_MODEL,
    }),
  });

  const sessionData = (await sessionRes.json()) as {
    success: boolean;
    data?: { session: { id: string } };
  };

  if (!sessionData.success || !sessionData.data?.session.id) {
    throw new Error('Failed to create with-kg session');
  }

  const response = await fetch(`${APP_URL}/api/chat/with-kg`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: sessionData.data.session.id,
      message: 'Say "test passed" in exactly two words.',
    }),
  });

  const data = (await response.json()) as {
    success: boolean;
    data?: { message: { content: string }; tokensUsed: number; latencyMs: number };
  };

  if (!data.success || !data.data?.message) {
    throw new Error('With-KG chat failed');
  }

  return {
    responseLength: data.data.message.content.length,
    tokensUsed: data.data.tokensUsed,
    latencyMs: data.data.latencyMs,
  };
}

// ============ Evaluation Tests ============

async function testEvaluationQuestion(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/evaluation/question`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: "What is the user's name?",
      expectedAnswer: 'John',
      agentAnswer: 'The user is named John.',
      saveToDatabase: false,
    }),
  });

  const data = (await response.json()) as {
    success: boolean;
    data?: {
      evaluation: {
        precision: number;
        completeness: number;
        relevance: number;
        hallucination: number;
        isCorrect: boolean;
      };
    };
  };

  if (!data.success || !data.data?.evaluation) {
    throw new Error('Evaluation question API failed');
  }

  const eval_ = data.data.evaluation;

  return {
    precision: eval_.precision,
    completeness: eval_.completeness,
    isCorrect: eval_.isCorrect,
  };
}

// ============ Config Tests ============

async function testConfigGet(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/api/config`);
  const data = (await response.json()) as {
    success: boolean;
    data?: {
      aiProviders: {
        chat: { provider: string; model: string };
      };
    };
  };

  if (!data.success || !data.data?.aiProviders) {
    throw new Error('Config GET failed');
  }

  return {
    chatProvider: data.data.aiProviders.chat.provider,
    chatModel: data.data.aiProviders.chat.model,
  };
}

// ============ UI Pages Tests ============

async function testLandingPage(): Promise<Record<string, unknown>> {
  const response = await fetch(APP_URL);

  if (!response.ok) {
    throw new Error(`Landing page returned status ${response.status}`);
  }

  const html = await response.text();

  if (!html.includes('Memory Agent') && !html.includes('Knowledge Graph')) {
    throw new Error('Landing page missing expected content');
  }

  return { status: response.status, length: html.length };
}

async function testDemoPage(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/demo`);

  if (!response.ok) {
    throw new Error(`Demo page returned status ${response.status}`);
  }

  const html = await response.text();

  return { status: response.status, length: html.length };
}

async function testEvaluationPage(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/evaluation`);

  if (!response.ok) {
    throw new Error(`Evaluation page returned status ${response.status}`);
  }

  return { status: response.status };
}

async function testGraphPage(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/graph`);

  if (!response.ok) {
    throw new Error(`Graph page returned status ${response.status}`);
  }

  return { status: response.status };
}

async function testSettingsPage(): Promise<Record<string, unknown>> {
  const response = await fetch(`${APP_URL}/settings`);

  if (!response.ok) {
    throw new Error(`Settings page returned status ${response.status}`);
  }

  return { status: response.status };
}

// ============ Main ============

async function main(): Promise<void> {
  console.log('\n🔍 Starting Full System Validation...\n');
  console.log(`Configuration:`);
  console.log(`  APP_URL:          ${APP_URL}`);
  console.log(`  OLLAMA_BASE_URL:  ${OLLAMA_BASE_URL}`);
  console.log(`  VALIDATION_MODEL: ${VALIDATION_MODEL}`);
  console.log('');

  const startTime = Date.now();
  const categories: ValidationReport['categories'] = [];

  // ============ Infrastructure ============
  console.log('Testing Infrastructure...');
  const infraTests: TestResult[] = [];
  infraTests.push(await runTest('Ollama Connectivity', 'Infrastructure', testOllamaConnectivity));
  infraTests.push(await runTest('Database Connection', 'Infrastructure', testDatabaseConnection));
  infraTests.push(await runTest('App Health Check', 'Infrastructure', testAppHealth));

  categories.push({
    name: 'Infrastructure',
    passed: infraTests.filter((t) => t.passed).length,
    failed: infraTests.filter((t) => !t.passed).length,
    tests: infraTests,
  });

  // Only continue if infrastructure is healthy
  const infraHealthy = infraTests.every((t) => t.passed);
  if (!infraHealthy) {
    console.log('\n⚠️  Infrastructure tests failed. Please fix before continuing.\n');
  }

  // ============ Datasets ============
  console.log('Testing Datasets...');
  const datasetTests: TestResult[] = [];
  datasetTests.push(await runTest('Dataset List', 'Datasets', testDatasetList));
  datasetTests.push(await runTest('Dataset Details', 'Datasets', testDatasetDetails));

  categories.push({
    name: 'Datasets',
    passed: datasetTests.filter((t) => t.passed).length,
    failed: datasetTests.filter((t) => !t.passed).length,
    tests: datasetTests,
  });

  // ============ Sessions ============
  console.log('Testing Sessions...');
  const sessionTests: TestResult[] = [];
  sessionTests.push(await runTest('Session Create', 'Sessions', testSessionCreate));
  sessionTests.push(await runTest('Session List', 'Sessions', testSessionList));

  categories.push({
    name: 'Sessions',
    passed: sessionTests.filter((t) => t.passed).length,
    failed: sessionTests.filter((t) => !t.passed).length,
    tests: sessionTests,
  });

  // ============ Knowledge Graph ============
  console.log('Testing Knowledge Graph...');
  const graphTests: TestResult[] = [];
  graphTests.push(await runTest('Graph Stats', 'Knowledge Graph', testGraphStats));
  graphTests.push(await runTest('Entity Extraction', 'Knowledge Graph', testGraphExtraction));
  graphTests.push(await runTest('Graph Context', 'Knowledge Graph', testGraphContext));

  categories.push({
    name: 'Knowledge Graph',
    passed: graphTests.filter((t) => t.passed).length,
    failed: graphTests.filter((t) => !t.passed).length,
    tests: graphTests,
  });

  // ============ Chat APIs ============
  if (infraHealthy) {
    console.log('Testing Chat APIs (this may take a moment)...');
    const chatTests: TestResult[] = [];
    chatTests.push(await runTest('No-Memory Chat', 'Chat APIs', testChatNoMemory));
    chatTests.push(await runTest('With-KG Chat', 'Chat APIs', testChatWithKG));

    categories.push({
      name: 'Chat APIs',
      passed: chatTests.filter((t) => t.passed).length,
      failed: chatTests.filter((t) => !t.passed).length,
      tests: chatTests,
    });
  }

  // ============ Evaluation ============
  if (infraHealthy) {
    console.log('Testing Evaluation...');
    const evalTests: TestResult[] = [];
    evalTests.push(await runTest('Evaluation Question', 'Evaluation', testEvaluationQuestion));

    categories.push({
      name: 'Evaluation',
      passed: evalTests.filter((t) => t.passed).length,
      failed: evalTests.filter((t) => !t.passed).length,
      tests: evalTests,
    });
  }

  // ============ Configuration ============
  console.log('Testing Configuration...');
  const configTests: TestResult[] = [];
  configTests.push(await runTest('Config GET', 'Configuration', testConfigGet));

  categories.push({
    name: 'Configuration',
    passed: configTests.filter((t) => t.passed).length,
    failed: configTests.filter((t) => !t.passed).length,
    tests: configTests,
  });

  // ============ UI Pages ============
  console.log('Testing UI Pages...');
  const pageTests: TestResult[] = [];
  pageTests.push(await runTest('Landing Page', 'UI Pages', testLandingPage));
  pageTests.push(await runTest('Demo Page', 'UI Pages', testDemoPage));
  pageTests.push(await runTest('Evaluation Page', 'UI Pages', testEvaluationPage));
  pageTests.push(await runTest('Graph Page', 'UI Pages', testGraphPage));
  pageTests.push(await runTest('Settings Page', 'UI Pages', testSettingsPage));

  categories.push({
    name: 'UI Pages',
    passed: pageTests.filter((t) => t.passed).length,
    failed: pageTests.filter((t) => !t.passed).length,
    tests: pageTests,
  });

  // ============ Generate Report ============
  const allTests = categories.flatMap((c) => c.tests);

  const report: ValidationReport = {
    timestamp: new Date(),
    appUrl: APP_URL,
    ollamaUrl: OLLAMA_BASE_URL,
    model: VALIDATION_MODEL,
    categories,
    summary: {
      total: allTests.length,
      passed: allTests.filter((t) => t.passed).length,
      failed: allTests.filter((t) => !t.passed).length,
      duration: Date.now() - startTime,
    },
  };

  printReport(report);

  // Exit with error code if any tests failed
  if (report.summary.failed > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('\n❌ Validation script failed:', error);
  process.exit(1);
});
