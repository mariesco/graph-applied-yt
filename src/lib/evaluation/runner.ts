// src/lib/evaluation/runner.ts
// Evaluation runner for comparing both agents

import { generateNoMemoryResponse, generateWithKGResponse } from '@/lib/ai/chat';
import { getRuntimeChatConfig, getRuntimeEvalConfig } from '@/lib/config/runtime';
import { createSession } from '@/lib/db/queries/sessions';
import {
  createEvaluationRun,
  updateEvaluationRunStatus,
  updateEvaluationRunSessions,
  updateEvaluationRunMetrics,
  getEvaluationRunById,
} from '@/lib/db/queries/evaluations';
import { getContextAsText, getGraphStats, resetGraph } from '@/lib/graph/queries';
import { getAllDatasetMessages, getDatasetById } from '@/data/datasets';
import { getQuestionsForDataset } from '@/data/questions';
import { extractAndInsertEntities } from '@/lib/ai/extraction';
import { batchEvaluate, calculateAggregateMetrics, type JudgeResult } from './judge';
import { debugLog } from '@/lib/config';
import type {
  AIConfig,
  EvaluationQuestion,
  EvaluationMetrics,
  QuestionCategory,
  QuestionDifficulty,
  CategoryMetrics,
} from '@/lib/types';

/**
 * Options for running an evaluation.
 */
export interface EvaluationRunnerOptions {
  /** Dataset ID to use for conversation messages */
  datasetId: string;
  /** Optional name for the evaluation run */
  name?: string;
  /** AI configuration for chat models (overrides env config) */
  chatConfig?: AIConfig;
  /** AI configuration for evaluation/judge model (overrides env config) */
  evalConfig?: AIConfig;
  /** Whether to reset the graph before running */
  resetGraphBefore?: boolean;
  /** Questions to evaluate (if not provided, uses dataset questions) */
  questions?: EvaluationQuestion[];
  /** Callback for progress updates */
  onProgress?: (progress: EvaluationProgress) => void;
}

/**
 * Progress update during evaluation run.
 */
export interface EvaluationProgress {
  phase: 'setup' | 'conversation' | 'evaluation' | 'complete';
  currentStep: number;
  totalSteps: number;
  message: string;
  runId?: string;
}

/**
 * Result of an evaluation run.
 */
export interface EvaluationRunResult {
  runId: string;
  datasetId: string;
  noMemorySessionId: string;
  withKGSessionId: string;
  noMemoryResults: JudgeResult[];
  withKGResults: JudgeResult[];
  noMemoryMetrics: EvaluationMetrics;
  withKGMetrics: EvaluationMetrics;
  graphStats: {
    totalNodes: number;
    totalRelations: number;
  };
  startedAt: Date;
  completedAt: Date;
}

/**
 * Converts aggregate metrics to full EvaluationMetrics with category/difficulty breakdowns.
 */
function buildEvaluationMetrics(
  results: JudgeResult[],
  questions: EvaluationQuestion[]
): EvaluationMetrics {
  const aggregate = calculateAggregateMetrics(results);

  // Build category breakdown
  const byCategory: Partial<Record<QuestionCategory, CategoryMetrics>> = {};
  const byCategoryResults = new Map<QuestionCategory, JudgeResult[]>();

  for (let i = 0; i < results.length; i++) {
    const question = questions[i];
    if (!question) continue;

    const category = question.category;
    const existing = byCategoryResults.get(category) || [];
    existing.push(results[i]);
    byCategoryResults.set(category, existing);
  }

  for (const [category, categoryResults] of byCategoryResults) {
    const correct = categoryResults.filter((r) => r.isCorrect).length;
    const avgScore =
      categoryResults.reduce((sum, r) => sum + r.scores.total, 0) / categoryResults.length;
    byCategory[category] = {
      total: categoryResults.length,
      correct,
      accuracy: (correct / categoryResults.length) * 100,
      avgScore: Math.round(avgScore * 100) / 100,
    };
  }

  // Build difficulty breakdown
  const byDifficulty: Partial<Record<QuestionDifficulty, CategoryMetrics>> = {};
  const byDifficultyResults = new Map<QuestionDifficulty, JudgeResult[]>();

  for (let i = 0; i < results.length; i++) {
    const question = questions[i];
    if (!question) continue;

    const difficulty = question.difficulty;
    const existing = byDifficultyResults.get(difficulty) || [];
    existing.push(results[i]);
    byDifficultyResults.set(difficulty, existing);
  }

  for (const [difficulty, diffResults] of byDifficultyResults) {
    const correct = diffResults.filter((r) => r.isCorrect).length;
    const avgScore = diffResults.reduce((sum, r) => sum + r.scores.total, 0) / diffResults.length;
    byDifficulty[difficulty] = {
      total: diffResults.length,
      correct,
      accuracy: (correct / diffResults.length) * 100,
      avgScore: Math.round(avgScore * 100) / 100,
    };
  }

  return {
    ...aggregate,
    byCategory,
    byDifficulty,
  };
}

/**
 * Gets answers from both agents for evaluation questions.
 */
async function getAgentAnswers(
  questions: EvaluationQuestion[],
  withKGContext: boolean,
  chatConfig: AIConfig,
  onProgress?: (message: string, current: number, total: number) => void
): Promise<string[]> {
  const answers: string[] = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    onProgress?.(`Asking agent: ${q.question.slice(0, 50)}...`, i + 1, questions.length);

    try {
      let response;
      if (withKGContext) {
        // Get context from knowledge graph
        const context = await getContextAsText('user', 2);
        response = await generateWithKGResponse(q.question, context, chatConfig);
      } else {
        response = await generateNoMemoryResponse(q.question, chatConfig);
      }
      answers.push(response.content);
    } catch (error) {
      debugLog(
        'evaluation',
        `Error getting answer for question ${q.id}: ${error instanceof Error ? error.message : 'unknown'}`
      );
      answers.push("I'm sorry, I couldn't process that question.");
    }
  }

  return answers;
}

/**
 * Runs the conversation phase - sends all dataset messages through both agents.
 * For the with-KG agent, also extracts entities.
 */
async function runConversationPhase(
  datasetId: string,
  _noMemorySessionId: string,
  _withKGSessionId: string,
  chatConfig: AIConfig,
  onProgress?: (message: string, current: number, total: number) => void
): Promise<void> {
  const messages = getAllDatasetMessages(datasetId);

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    onProgress?.(
      `Day ${msg.dayNumber}: Processing message ${i + 1}/${messages.length}`,
      i + 1,
      messages.length
    );

    debugLog('evaluation', `Processing message ${i + 1}/${messages.length}: ${msg.content.slice(0, 50)}...`);

    // Send to both agents in parallel
    const [noMemoryResponse, withKGResponse] = await Promise.all([
      generateNoMemoryResponse(msg.content, chatConfig),
      (async () => {
        // For with-KG agent, first extract entities from user message
        // Use the same config as chat for extraction
        await extractAndInsertEntities(msg.content, chatConfig);
        const context = await getContextAsText('user', 2);
        return generateWithKGResponse(msg.content, context, chatConfig);
      })(),
    ]);

    debugLog('evaluation', `No-memory response: ${noMemoryResponse.content.slice(0, 100)}...`);
    debugLog('evaluation', `With-KG response: ${withKGResponse.content.slice(0, 100)}...`);
  }
}

/**
 * Runs a complete evaluation comparing both agents.
 *
 * Process:
 * 1. Setup: Create sessions, optionally reset graph
 * 2. Conversation: Run all dataset messages through both agents
 * 3. Evaluation: Ask evaluation questions and judge answers
 * 4. Metrics: Calculate and store results
 */
export async function runEvaluation(
  options: EvaluationRunnerOptions
): Promise<EvaluationRunResult> {
  const {
    datasetId,
    name,
    chatConfig = getRuntimeChatConfig(),
    evalConfig = getRuntimeEvalConfig(),
    resetGraphBefore = true,
    questions: providedQuestions = [],
    onProgress,
  } = options;

  const startedAt = new Date();

  // Validate dataset exists
  const dataset = getDatasetById(datasetId);
  if (!dataset) {
    throw new Error(`Dataset not found: ${datasetId}`);
  }

  // Load questions: use provided questions, or fetch from dataset questions
  const questions = providedQuestions.length > 0
    ? providedQuestions
    : getQuestionsForDataset(datasetId);

  debugLog('evaluation', `Loaded ${questions.length} questions for dataset ${datasetId}`);

  const hasQuestions = questions.length > 0;

  // Calculate total steps
  const messages = getAllDatasetMessages(datasetId);
  const totalConversationSteps = messages.length;
  const totalEvaluationSteps = hasQuestions ? questions.length * 2 : 0; // x2 for both agents
  const totalSteps = 3 + totalConversationSteps + totalEvaluationSteps; // 3 for setup steps

  let currentStep = 0;

  const progress = (phase: EvaluationProgress['phase'], message: string) => {
    currentStep++;
    onProgress?.({
      phase,
      currentStep,
      totalSteps,
      message,
    });
  };

  // ========== SETUP PHASE ==========
  progress('setup', 'Creating evaluation run...');

  // Create evaluation run record
  const run = await createEvaluationRun({
    name: name ?? `Evaluation: ${dataset.name}`,
    datasetId,
    chatProvider: chatConfig.provider,
    chatModel: chatConfig.model,
    evalProvider: evalConfig.provider,
    evalModel: evalConfig.model,
  });

  // Update to running status
  await updateEvaluationRunStatus(run.id, 'running');

  // Optionally reset graph
  if (resetGraphBefore) {
    progress('setup', 'Resetting knowledge graph...');
    await resetGraph();
  }

  // Create sessions for both agents
  progress('setup', 'Creating agent sessions...');
  const [noMemorySession, withKGSession] = await Promise.all([
    createSession({
      name: `${dataset.name} - No Memory (Run: ${run.id.slice(0, 8)})`,
      agentType: 'no_memory',
      modelProvider: chatConfig.provider,
      modelName: chatConfig.model,
      datasetId,
    }),
    createSession({
      name: `${dataset.name} - With KG (Run: ${run.id.slice(0, 8)})`,
      agentType: 'with_kg',
      modelProvider: chatConfig.provider,
      modelName: chatConfig.model,
      datasetId,
    }),
  ]);

  await updateEvaluationRunSessions(run.id, {
    noMemorySessionId: noMemorySession.id,
    withKgSessionId: withKGSession.id,
  });

  try {
    // ========== CONVERSATION PHASE ==========
    progress('conversation', 'Starting conversation phase...');
    await runConversationPhase(
      datasetId,
      noMemorySession.id,
      withKGSession.id,
      chatConfig,
      (message, current) => {
        onProgress?.({
          phase: 'conversation',
          currentStep: 3 + current,
          totalSteps,
          message,
          runId: run.id,
        });
      }
    );

    // ========== EVALUATION PHASE ==========
    let noMemoryResults: JudgeResult[] = [];
    let withKGResults: JudgeResult[] = [];

    if (hasQuestions) {
      progress('evaluation', 'Getting no-memory agent answers...');
      const noMemoryAnswers = await getAgentAnswers(questions, false, chatConfig, (msg, curr) => {
        onProgress?.({
          phase: 'evaluation',
          currentStep: 3 + totalConversationSteps + curr,
          totalSteps,
          message: `[No-Memory] ${msg}`,
          runId: run.id,
        });
      });

      progress('evaluation', 'Getting with-KG agent answers...');
      const withKGAnswers = await getAgentAnswers(questions, true, chatConfig, (msg, curr) => {
        onProgress?.({
          phase: 'evaluation',
          currentStep: 3 + totalConversationSteps + questions.length + curr,
          totalSteps,
          message: `[With-KG] ${msg}`,
          runId: run.id,
        });
      });

      // Evaluate no-memory answers
      progress('evaluation', 'Evaluating no-memory agent answers...');
      noMemoryResults = await batchEvaluate(
        questions.map((q, i) => ({
          question: q,
          agentAnswer: noMemoryAnswers[i],
        })),
        {
          config: evalConfig,
          runId: run.id,
          sessionId: noMemorySession.id,
          saveToDatabase: true,
        }
      );

      // Evaluate with-KG answers
      progress('evaluation', 'Evaluating with-KG agent answers...');
      withKGResults = await batchEvaluate(
        questions.map((q, i) => ({
          question: q,
          agentAnswer: withKGAnswers[i],
        })),
        {
          config: evalConfig,
          runId: run.id,
          sessionId: withKGSession.id,
          saveToDatabase: true,
        }
      );
    }

    // ========== METRICS PHASE ==========
    progress('complete', 'Calculating metrics...');

    // Get final graph stats
    const graphStats = await getGraphStats();

    // Calculate metrics
    const noMemoryMetrics = buildEvaluationMetrics(noMemoryResults, questions);
    const withKGMetrics = buildEvaluationMetrics(withKGResults, questions);

    // Update run with metrics
    await updateEvaluationRunMetrics(run.id, {
      noMemory: {
        accuracy: noMemoryMetrics.accuracyRate,
        avgPrecision: noMemoryMetrics.averagePrecision,
        avgCompleteness: noMemoryMetrics.averageCompleteness,
        avgRelevance: noMemoryMetrics.averageRelevance,
        avgHallucination: noMemoryMetrics.averageHallucination,
        hallucinationRate: noMemoryMetrics.hallucinationRate,
        totalTokens: noMemoryMetrics.totalTokensUsed,
        avgLatencyMs: noMemoryMetrics.averageLatencyMs,
      },
      withKg: {
        accuracy: withKGMetrics.accuracyRate,
        avgPrecision: withKGMetrics.averagePrecision,
        avgCompleteness: withKGMetrics.averageCompleteness,
        avgRelevance: withKGMetrics.averageRelevance,
        avgHallucination: withKGMetrics.averageHallucination,
        hallucinationRate: withKGMetrics.hallucinationRate,
        totalTokens: withKGMetrics.totalTokensUsed,
        avgLatencyMs: withKGMetrics.averageLatencyMs,
      },
      graphStats: {
        totalNodes: graphStats.totalNodes,
        totalRelations: graphStats.totalRelations,
      },
    });

    // Mark as completed
    await updateEvaluationRunStatus(run.id, 'completed');

    const completedAt = new Date();

    return {
      runId: run.id,
      datasetId,
      noMemorySessionId: noMemorySession.id,
      withKGSessionId: withKGSession.id,
      noMemoryResults,
      withKGResults,
      noMemoryMetrics,
      withKGMetrics,
      graphStats: {
        totalNodes: graphStats.totalNodes,
        totalRelations: graphStats.totalRelations,
      },
      startedAt,
      completedAt,
    };
  } catch (error) {
    // Mark run as failed
    await updateEvaluationRunStatus(run.id, 'failed');
    throw error;
  }
}

/**
 * Gets the status of an evaluation run.
 */
export async function getEvaluationRunStatus(runId: string): Promise<{
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt?: Date | null;
  completedAt?: Date | null;
} | null> {
  const run = await getEvaluationRunById(runId);
  if (!run) return null;

  return {
    status: run.status as 'pending' | 'running' | 'completed' | 'failed',
    startedAt: run.startedAt,
    completedAt: run.completedAt,
  };
}
