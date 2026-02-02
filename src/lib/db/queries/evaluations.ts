// src/lib/db/queries/evaluations.ts
// Query helpers for evaluations and evaluation runs

import { eq, and, sql, desc } from 'drizzle-orm';
import { getDb } from '../client';
import {
  evaluations,
  evaluationRuns,
  type EvaluationRow,
  type NewEvaluation,
  type EvaluationRunRow,
  type NewEvaluationRun,
} from '../schema';
import type { AIProvider, EvaluationRunStatus } from '@/lib/types';

// ============ Evaluation Results ============

/**
 * Creates a new evaluation result.
 */
export async function createEvaluation(data: {
  runId: string;
  sessionId: string;
  questionId: string;
  question: string;
  expectedAnswer: string;
  agentAnswer: string;
  scores?: {
    precision?: number;
    completeness?: number;
    relevance?: number;
    hallucination?: number;
    total?: number;
  };
  isCorrect?: boolean;
  judgeExplanation?: string;
  category?: string;
  difficulty?: string;
  tokensUsed?: number;
  latencyMs?: number;
}): Promise<EvaluationRow> {
  const db = getDb();

  const [evaluation] = await db
    .insert(evaluations)
    .values({
      runId: data.runId,
      sessionId: data.sessionId,
      questionId: data.questionId,
      question: data.question,
      expectedAnswer: data.expectedAnswer,
      agentAnswer: data.agentAnswer,
      precisionScore: data.scores?.precision?.toString() ?? null,
      completenessScore: data.scores?.completeness?.toString() ?? null,
      relevanceScore: data.scores?.relevance?.toString() ?? null,
      hallucinationScore: data.scores?.hallucination?.toString() ?? null,
      totalScore: data.scores?.total?.toString() ?? null,
      isCorrect: data.isCorrect ?? null,
      judgeExplanation: data.judgeExplanation ?? null,
      category: data.category ?? null,
      difficulty: data.difficulty ?? null,
      tokensUsed: data.tokensUsed ?? null,
      latencyMs: data.latencyMs ?? null,
    } satisfies NewEvaluation)
    .returning();

  return evaluation;
}

/**
 * Gets all evaluations for a run.
 */
export async function getEvaluationsByRun(runId: string): Promise<EvaluationRow[]> {
  const db = getDb();

  return db
    .select()
    .from(evaluations)
    .where(eq(evaluations.runId, runId))
    .orderBy(evaluations.createdAt);
}

/**
 * Gets evaluations for a session.
 */
export async function getEvaluationsBySession(sessionId: string): Promise<EvaluationRow[]> {
  const db = getDb();

  return db
    .select()
    .from(evaluations)
    .where(eq(evaluations.sessionId, sessionId))
    .orderBy(evaluations.createdAt);
}

/**
 * Gets evaluation statistics for a run grouped by category.
 */
export async function getEvaluationStatsByCategory(runId: string): Promise<
  Array<{
    category: string;
    total: number;
    correct: number;
    avgScore: number;
  }>
> {
  const db = getDb();

  const result = await db
    .select({
      category: evaluations.category,
      total: sql<number>`count(*)::int`,
      correct: sql<number>`sum(case when ${evaluations.isCorrect} then 1 else 0 end)::int`,
      avgScore: sql<number>`avg(${evaluations.totalScore}::numeric)`,
    })
    .from(evaluations)
    .where(
      and(
        eq(evaluations.runId, runId),
        sql`${evaluations.category} IS NOT NULL`
      )
    )
    .groupBy(evaluations.category);

  return result.map((r) => ({
    category: r.category ?? 'unknown',
    total: r.total,
    correct: r.correct,
    avgScore: Number(r.avgScore) || 0,
  }));
}

// ============ Evaluation Runs ============

/**
 * Creates a new evaluation run.
 */
export async function createEvaluationRun(data: {
  name?: string;
  datasetId: string;
  chatProvider?: AIProvider;
  chatModel?: string;
  evalProvider?: AIProvider;
  evalModel?: string;
}): Promise<EvaluationRunRow> {
  const db = getDb();

  const [run] = await db
    .insert(evaluationRuns)
    .values({
      name: data.name ?? null,
      datasetId: data.datasetId,
      chatProvider: data.chatProvider ?? null,
      chatModel: data.chatModel ?? null,
      evalProvider: data.evalProvider ?? null,
      evalModel: data.evalModel ?? null,
      status: 'pending',
    } satisfies NewEvaluationRun)
    .returning();

  return run;
}

/**
 * Gets an evaluation run by ID.
 */
export async function getEvaluationRunById(id: string): Promise<EvaluationRunRow | null> {
  const db = getDb();

  const [run] = await db
    .select()
    .from(evaluationRuns)
    .where(eq(evaluationRuns.id, id))
    .limit(1);

  return run ?? null;
}

/**
 * Gets all evaluation runs.
 */
export async function getEvaluationRuns(options?: {
  status?: EvaluationRunStatus;
  datasetId?: string;
  limit?: number;
}): Promise<EvaluationRunRow[]> {
  const db = getDb();

  const conditions = [];

  if (options?.status) {
    conditions.push(eq(evaluationRuns.status, options.status));
  }

  if (options?.datasetId) {
    conditions.push(eq(evaluationRuns.datasetId, options.datasetId));
  }

  let query = db.select().from(evaluationRuns);

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as typeof query;
  }

  return query
    .orderBy(desc(evaluationRuns.createdAt))
    .limit(options?.limit ?? 100);
}

/**
 * Updates evaluation run status.
 */
export async function updateEvaluationRunStatus(
  id: string,
  status: EvaluationRunStatus
): Promise<void> {
  const db = getDb();

  const updates: Partial<EvaluationRunRow> = { status };

  if (status === 'running') {
    updates.startedAt = new Date();
  } else if (status === 'completed' || status === 'failed') {
    updates.completedAt = new Date();
  }

  await db
    .update(evaluationRuns)
    .set(updates)
    .where(eq(evaluationRuns.id, id));
}

/**
 * Updates evaluation run with session IDs.
 */
export async function updateEvaluationRunSessions(
  id: string,
  data: {
    noMemorySessionId?: string;
    withKgSessionId?: string;
  }
): Promise<void> {
  const db = getDb();

  await db
    .update(evaluationRuns)
    .set({
      noMemorySessionId: data.noMemorySessionId,
      withKgSessionId: data.withKgSessionId,
    })
    .where(eq(evaluationRuns.id, id));
}

/**
 * Updates evaluation run metrics.
 */
export async function updateEvaluationRunMetrics(
  id: string,
  metrics: {
    noMemory?: {
      accuracy?: number;
      avgPrecision?: number;
      avgCompleteness?: number;
      avgRelevance?: number;
      avgHallucination?: number;
      hallucinationRate?: number;
      totalTokens?: number;
      avgLatencyMs?: number;
    };
    withKg?: {
      accuracy?: number;
      avgPrecision?: number;
      avgCompleteness?: number;
      avgRelevance?: number;
      avgHallucination?: number;
      hallucinationRate?: number;
      totalTokens?: number;
      avgLatencyMs?: number;
    };
    graphStats?: {
      totalNodes?: number;
      totalRelations?: number;
    };
  }
): Promise<void> {
  const db = getDb();

  const updates: Record<string, unknown> = {};

  if (metrics.noMemory) {
    if (metrics.noMemory.accuracy !== undefined)
      updates.noMemoryAccuracy = metrics.noMemory.accuracy.toString();
    if (metrics.noMemory.avgPrecision !== undefined)
      updates.noMemoryAvgPrecision = metrics.noMemory.avgPrecision.toString();
    if (metrics.noMemory.avgCompleteness !== undefined)
      updates.noMemoryAvgCompleteness = metrics.noMemory.avgCompleteness.toString();
    if (metrics.noMemory.avgRelevance !== undefined)
      updates.noMemoryAvgRelevance = metrics.noMemory.avgRelevance.toString();
    if (metrics.noMemory.avgHallucination !== undefined)
      updates.noMemoryAvgHallucination = metrics.noMemory.avgHallucination.toString();
    if (metrics.noMemory.hallucinationRate !== undefined)
      updates.noMemoryHallucinationRate = metrics.noMemory.hallucinationRate.toString();
    if (metrics.noMemory.totalTokens !== undefined)
      updates.noMemoryTotalTokens = metrics.noMemory.totalTokens;
    if (metrics.noMemory.avgLatencyMs !== undefined)
      updates.noMemoryAvgLatencyMs = metrics.noMemory.avgLatencyMs;
  }

  if (metrics.withKg) {
    if (metrics.withKg.accuracy !== undefined)
      updates.withKgAccuracy = metrics.withKg.accuracy.toString();
    if (metrics.withKg.avgPrecision !== undefined)
      updates.withKgAvgPrecision = metrics.withKg.avgPrecision.toString();
    if (metrics.withKg.avgCompleteness !== undefined)
      updates.withKgAvgCompleteness = metrics.withKg.avgCompleteness.toString();
    if (metrics.withKg.avgRelevance !== undefined)
      updates.withKgAvgRelevance = metrics.withKg.avgRelevance.toString();
    if (metrics.withKg.avgHallucination !== undefined)
      updates.withKgAvgHallucination = metrics.withKg.avgHallucination.toString();
    if (metrics.withKg.hallucinationRate !== undefined)
      updates.withKgHallucinationRate = metrics.withKg.hallucinationRate.toString();
    if (metrics.withKg.totalTokens !== undefined)
      updates.withKgTotalTokens = metrics.withKg.totalTokens;
    if (metrics.withKg.avgLatencyMs !== undefined)
      updates.withKgAvgLatencyMs = metrics.withKg.avgLatencyMs;
  }

  if (metrics.graphStats) {
    if (metrics.graphStats.totalNodes !== undefined)
      updates.graphTotalNodes = metrics.graphStats.totalNodes;
    if (metrics.graphStats.totalRelations !== undefined)
      updates.graphTotalRelations = metrics.graphStats.totalRelations;
  }

  if (Object.keys(updates).length > 0) {
    await db.update(evaluationRuns).set(updates).where(eq(evaluationRuns.id, id));
  }
}

/**
 * Gets evaluation statistics for a run grouped by difficulty.
 */
export async function getEvaluationStatsByDifficulty(runId: string): Promise<
  Array<{
    difficulty: string;
    total: number;
    correct: number;
    avgScore: number;
  }>
> {
  const db = getDb();

  const result = await db
    .select({
      difficulty: evaluations.difficulty,
      total: sql<number>`count(*)::int`,
      correct: sql<number>`sum(case when ${evaluations.isCorrect} then 1 else 0 end)::int`,
      avgScore: sql<number>`avg(${evaluations.totalScore}::numeric)`,
    })
    .from(evaluations)
    .where(
      and(
        eq(evaluations.runId, runId),
        sql`${evaluations.difficulty} IS NOT NULL`
      )
    )
    .groupBy(evaluations.difficulty);

  return result.map((r) => ({
    difficulty: r.difficulty ?? 'unknown',
    total: r.total,
    correct: r.correct,
    avgScore: Number(r.avgScore) || 0,
  }));
}

/**
 * Gets detailed evaluation statistics for a run.
 */
export async function getEvaluationDetailedStats(runId: string): Promise<{
  total: number;
  correct: number;
  accuracy: number;
  avgPrecision: number;
  avgCompleteness: number;
  avgRelevance: number;
  avgHallucination: number;
  avgTotalScore: number;
  totalTokens: number;
  avgLatencyMs: number;
}> {
  const db = getDb();

  const [result] = await db
    .select({
      total: sql<number>`count(*)::int`,
      correct: sql<number>`sum(case when ${evaluations.isCorrect} then 1 else 0 end)::int`,
      avgPrecision: sql<number>`avg(${evaluations.precisionScore}::numeric)`,
      avgCompleteness: sql<number>`avg(${evaluations.completenessScore}::numeric)`,
      avgRelevance: sql<number>`avg(${evaluations.relevanceScore}::numeric)`,
      avgHallucination: sql<number>`avg(${evaluations.hallucinationScore}::numeric)`,
      avgTotalScore: sql<number>`avg(${evaluations.totalScore}::numeric)`,
      totalTokens: sql<number>`coalesce(sum(${evaluations.tokensUsed}), 0)::int`,
      avgLatencyMs: sql<number>`coalesce(avg(${evaluations.latencyMs}), 0)::int`,
    })
    .from(evaluations)
    .where(eq(evaluations.runId, runId));

  const total = result?.total || 0;
  const correct = result?.correct || 0;

  return {
    total,
    correct,
    accuracy: total > 0 ? (correct / total) * 100 : 0,
    avgPrecision: Number(result?.avgPrecision) || 0,
    avgCompleteness: Number(result?.avgCompleteness) || 0,
    avgRelevance: Number(result?.avgRelevance) || 0,
    avgHallucination: Number(result?.avgHallucination) || 0,
    avgTotalScore: Number(result?.avgTotalScore) || 0,
    totalTokens: result?.totalTokens || 0,
    avgLatencyMs: result?.avgLatencyMs || 0,
  };
}

/**
 * Deletes an evaluation run and all its evaluations.
 */
export async function deleteEvaluationRun(id: string): Promise<boolean> {
  const db = getDb();

  // First delete all evaluations for this run
  await db.delete(evaluations).where(eq(evaluations.runId, id));

  // Then delete the run
  const result = await db
    .delete(evaluationRuns)
    .where(eq(evaluationRuns.id, id))
    .returning({ id: evaluationRuns.id });

  return result.length > 0;
}
