#!/usr/bin/env npx ts-node
/**
 * scripts/test-ollama.ts
 *
 * Validation script to verify Ollama connectivity and run system validation tests.
 * Tests all AI operations with local Ollama models before deployment.
 *
 * Usage:
 *   npx ts-node scripts/test-ollama.ts
 *   npm run test:ollama
 *
 * Environment:
 *   OLLAMA_BASE_URL - Ollama server URL (default: http://localhost:11434)
 *   VALIDATION_MODEL - Model to test with (default: llama3.2:8b)
 */

import { config } from 'dotenv';

// Load environment variables from .env.local first, then .env
config({ path: '.env.local' });
config({ path: '.env' });

// ============ Types ============

interface TestResult {
  name: string;
  passed: boolean;
  duration: number;
  error?: string;
  details?: Record<string, unknown>;
}

interface ValidationReport {
  timestamp: Date;
  ollamaUrl: string;
  model: string;
  tests: TestResult[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    duration: number;
  };
}

// ============ Configuration ============

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const VALIDATION_MODEL = process.env.VALIDATION_MODEL || 'llama3.2:8b';

// ============ Test Utilities ============

async function runTest(
  name: string,
  testFn: () => Promise<Record<string, unknown> | void>
): Promise<TestResult> {
  const start = Date.now();
  try {
    const details = await testFn();
    return {
      name,
      passed: true,
      duration: Date.now() - start,
      details: details || undefined,
    };
  } catch (error) {
    return {
      name,
      passed: false,
      duration: Date.now() - start,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function printResult(result: TestResult): void {
  const status = result.passed ? '✅' : '❌';
  const duration = `(${result.duration}ms)`;

  console.log(`${status} ${result.name} ${duration}`);

  if (result.error) {
    console.log(`   Error: ${result.error}`);
  }

  if (result.details) {
    for (const [key, value] of Object.entries(result.details)) {
      const displayValue = typeof value === 'object' ? JSON.stringify(value) : value;
      console.log(`   ${key}: ${displayValue}`);
    }
  }
}

function printReport(report: ValidationReport): void {
  console.log('\n' + '='.repeat(60));
  console.log('OLLAMA VALIDATION REPORT');
  console.log('='.repeat(60));
  console.log(`Timestamp: ${report.timestamp.toISOString()}`);
  console.log(`Ollama URL: ${report.ollamaUrl}`);
  console.log(`Model: ${report.model}`);
  console.log('-'.repeat(60));

  for (const test of report.tests) {
    printResult(test);
  }

  console.log('-'.repeat(60));
  console.log(
    `Summary: ${report.summary.passed}/${report.summary.total} tests passed ` +
      `(${report.summary.duration}ms total)`
  );

  if (report.summary.failed > 0) {
    console.log(`\n⚠️  ${report.summary.failed} test(s) failed`);
  } else {
    console.log('\n🎉 All tests passed! Ollama is ready for validation mode.');
  }

  console.log('='.repeat(60) + '\n');
}

// ============ Tests ============

/**
 * Test 1: Ollama Server Connectivity
 * Verifies that the Ollama server is running and accessible.
 */
async function testOllamaConnectivity(): Promise<Record<string, unknown>> {
  const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);

  if (!response.ok) {
    throw new Error(`Ollama server returned status ${response.status}`);
  }

  const data = (await response.json()) as { models?: Array<{ name: string }> };
  const models = data.models?.map((m) => m.name) || [];

  return { availableModels: models.length, models: models.slice(0, 5) };
}

/**
 * Test 2: Required Model Availability
 * Checks if the validation model is available.
 */
async function testModelAvailability(): Promise<Record<string, unknown>> {
  const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);

  if (!response.ok) {
    throw new Error('Failed to fetch models list');
  }

  const data = (await response.json()) as { models?: Array<{ name: string }> };
  const models = data.models?.map((m) => m.name) || [];

  const baseName = VALIDATION_MODEL.split(':')[0];
  const isAvailable = models.some((m) => m === VALIDATION_MODEL || m.startsWith(`${baseName}:`));

  if (!isAvailable) {
    throw new Error(
      `Model "${VALIDATION_MODEL}" is not available. ` +
        `Run: ollama pull ${VALIDATION_MODEL}`
    );
  }

  const exactMatch = models.find((m) => m === VALIDATION_MODEL || m.startsWith(`${baseName}:`));

  return { requestedModel: VALIDATION_MODEL, foundModel: exactMatch };
}

/**
 * Test 3: Basic Chat Completion
 * Tests that the model can generate a simple response.
 */
async function testChatCompletion(): Promise<Record<string, unknown>> {
  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: VALIDATION_MODEL,
      messages: [{ role: 'user', content: 'Say "Hello" in one word.' }],
      stream: false,
      options: {
        temperature: 0.1,
        num_predict: 10,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Chat API returned status ${response.status}`);
  }

  const data = (await response.json()) as {
    message?: { content: string };
    eval_count?: number;
    prompt_eval_count?: number;
  };

  if (!data.message?.content) {
    throw new Error('No response content received');
  }

  return {
    response: data.message.content.substring(0, 50),
    tokensGenerated: data.eval_count,
    tokensPrompt: data.prompt_eval_count,
  };
}

/**
 * Test 4: Entity Extraction Capability
 * Tests that the model can extract structured JSON from text.
 */
async function testEntityExtraction(): Promise<Record<string, unknown>> {
  const testMessage = 'My name is John and I work at Acme Corp as a software engineer.';

  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: VALIDATION_MODEL,
      messages: [
        {
          role: 'system',
          content:
            'Extract entities from user messages. Return JSON with "entities" array containing objects with "name" and "type" fields. Types: Person, Company, Role. Only return valid JSON, no explanation.',
        },
        { role: 'user', content: testMessage },
      ],
      stream: false,
      format: 'json',
      options: {
        temperature: 0.1,
        num_predict: 200,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Chat API returned status ${response.status}`);
  }

  const data = (await response.json()) as { message?: { content: string } };

  if (!data.message?.content) {
    throw new Error('No response content received');
  }

  // Try to parse JSON
  let parsed: { entities?: Array<{ name: string; type: string }> };
  try {
    // Handle possible markdown wrapping
    const content = data.message.content
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    parsed = JSON.parse(content) as { entities?: Array<{ name: string; type: string }> };
  } catch {
    throw new Error(`Failed to parse JSON response: ${data.message.content.substring(0, 100)}`);
  }

  const entities = parsed.entities || [];
  const hasJohn = entities.some(
    (e) => e.name?.toLowerCase().includes('john') && e.type?.toLowerCase() === 'person'
  );
  const hasAcme = entities.some(
    (e) => e.name?.toLowerCase().includes('acme') && e.type?.toLowerCase() === 'company'
  );

  if (!hasJohn || !hasAcme) {
    console.log('   Warning: Expected entities not found, but JSON parsing worked');
  }

  return {
    entitiesFound: entities.length,
    foundJohn: hasJohn,
    foundAcme: hasAcme,
  };
}

/**
 * Test 5: Evaluation/Scoring Capability
 * Tests that the model can evaluate and score a response.
 */
async function testEvaluationScoring(): Promise<Record<string, unknown>> {
  const testQuestion = "What is the user's name?";
  const testExpected = 'John';
  const testAnswer = 'The user is named John.';

  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: VALIDATION_MODEL,
      messages: [
        {
          role: 'system',
          content: `You are an answer evaluator. Given a question, expected answer, and agent answer, score the response.
Return JSON with: { "precision": 0-10, "isCorrect": true/false }
precision: How accurate is the answer (10 = perfect match, 0 = completely wrong)
isCorrect: Does the answer contain the key information?
Only return valid JSON, no explanation.`,
        },
        {
          role: 'user',
          content: `Question: ${testQuestion}
Expected Answer: ${testExpected}
Agent Answer: ${testAnswer}

Evaluate this response:`,
        },
      ],
      stream: false,
      format: 'json',
      options: {
        temperature: 0.1,
        num_predict: 100,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Chat API returned status ${response.status}`);
  }

  const data = (await response.json()) as { message?: { content: string } };

  if (!data.message?.content) {
    throw new Error('No response content received');
  }

  // Try to parse JSON
  let parsed: { precision?: number; isCorrect?: boolean };
  try {
    const content = data.message.content
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    parsed = JSON.parse(content) as { precision?: number; isCorrect?: boolean };
  } catch {
    throw new Error(`Failed to parse JSON response: ${data.message.content.substring(0, 100)}`);
  }

  if (typeof parsed.precision !== 'number') {
    throw new Error('Response missing "precision" field');
  }

  return {
    precision: parsed.precision,
    isCorrect: parsed.isCorrect,
  };
}

/**
 * Test 6: Streaming Response
 * Tests that the model can stream responses.
 */
async function testStreamingResponse(): Promise<Record<string, unknown>> {
  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: VALIDATION_MODEL,
      messages: [{ role: 'user', content: 'Count from 1 to 5.' }],
      stream: true,
      options: {
        temperature: 0.1,
        num_predict: 50,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Chat API returned status ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('No response body reader available');
  }

  const decoder = new TextDecoder();
  let tokenCount = 0;
  let fullResponse = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const text = decoder.decode(value);
    const lines = text.split('\n').filter((line) => line.trim());

    for (const line of lines) {
      try {
        const chunk = JSON.parse(line) as { message?: { content: string }; done?: boolean };
        if (chunk.message?.content) {
          tokenCount++;
          fullResponse += chunk.message.content;
        }
      } catch {
        // Ignore incomplete JSON
      }
    }
  }

  if (tokenCount === 0) {
    throw new Error('No tokens received in stream');
  }

  return {
    tokensStreamed: tokenCount,
    responseSample: fullResponse.substring(0, 50),
  };
}

// ============ Main ============

async function main(): Promise<void> {
  console.log('\n🔍 Starting Ollama Validation Tests...\n');
  console.log(`Configuration:`);
  console.log(`  OLLAMA_BASE_URL: ${OLLAMA_BASE_URL}`);
  console.log(`  VALIDATION_MODEL: ${VALIDATION_MODEL}`);
  console.log('');

  const tests: TestResult[] = [];
  const startTime = Date.now();

  // Run all tests
  console.log('Running tests...\n');

  tests.push(await runTest('Ollama Server Connectivity', testOllamaConnectivity));

  // Only continue if server is accessible
  if (tests[0].passed) {
    tests.push(await runTest('Required Model Availability', testModelAvailability));

    // Only continue if model is available
    if (tests[1].passed) {
      tests.push(await runTest('Basic Chat Completion', testChatCompletion));
      tests.push(await runTest('Entity Extraction Capability', testEntityExtraction));
      tests.push(await runTest('Evaluation/Scoring Capability', testEvaluationScoring));
      tests.push(await runTest('Streaming Response', testStreamingResponse));
    }
  }

  // Generate report
  const report: ValidationReport = {
    timestamp: new Date(),
    ollamaUrl: OLLAMA_BASE_URL,
    model: VALIDATION_MODEL,
    tests,
    summary: {
      total: tests.length,
      passed: tests.filter((t) => t.passed).length,
      failed: tests.filter((t) => !t.passed).length,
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
