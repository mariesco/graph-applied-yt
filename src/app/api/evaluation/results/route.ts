// src/app/api/evaluation/results/route.ts
// GET /api/evaluation/results - Get detailed evaluation results with breakdowns

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getEvaluationRunById,
  getEvaluationsByRun,
  getEvaluationStatsByCategory,
  getEvaluationStatsByDifficulty,
  getEvaluationDetailedStats,
} from '@/lib/db/queries/evaluations';
import type {
  ApiResponse,
  QuestionCategory,
  QuestionDifficulty,
  EvaluationScores,
} from '@/lib/types';

/**
 * Individual evaluation result in response.
 */
export interface EvaluationResultItem {
  id: string;
  runId: string;
  sessionId: string;
  questionId: string;
  question: string;
  expectedAnswer: string;
  agentAnswer: string;
  scores: EvaluationScores;
  isCorrect: boolean;
  explanation: string | null;
  category: QuestionCategory | null;
  difficulty: QuestionDifficulty | null;
  tokensUsed: number | null;
  latencyMs: number | null;
  createdAt: Date;
}

/**
 * Category breakdown statistics.
 */
export interface CategoryBreakdown {
  category: string;
  total: number;
  correct: number;
  accuracy: number;
  avgScore: number;
}

/**
 * Difficulty breakdown statistics.
 */
export interface DifficultyBreakdown {
  difficulty: string;
  total: number;
  correct: number;
  accuracy: number;
  avgScore: number;
}

/**
 * Aggregate metrics for an agent.
 */
export interface AgentMetrics {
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
}

/**
 * Full results response data.
 */
export interface EvaluationResultsResponse {
  runId: string;
  name: string | null;
  datasetId: string;
  status: string;
  config: {
    chatProvider: string | null;
    chatModel: string | null;
    evalProvider: string | null;
    evalModel: string | null;
  };
  sessions: {
    noMemory: string | null;
    withKG: string | null;
  };
  graphStats: {
    totalNodes: number | null;
    totalRelations: number | null;
  } | null;
  // Metrics from run table (aggregate)
  noMemoryMetrics: AgentMetrics | null;
  withKGMetrics: AgentMetrics | null;
  // Breakdowns by category and difficulty
  byCategory: CategoryBreakdown[];
  byDifficulty: DifficultyBreakdown[];
  // Optional: individual results (controlled by includeResults param)
  results?: EvaluationResultItem[];
  timing: {
    startedAt: Date | null;
    completedAt: Date | null;
    durationMs: number | null;
  };
}

// Query parameters schema
const querySchema = z.object({
  runId: z.string().uuid('Invalid run ID format'),
  sessionId: z.string().uuid().optional(),
  includeResults: z.coerce.boolean().default(false),
  category: z
    .enum([
      'personal',
      'relationships',
      'projects',
      'preferences',
      'context',
      'complex',
      'temporal',
      'technical',
    ] as const)
    .optional(),
  difficulty: z.enum(['easy', 'medium', 'hard'] as const).optional(),
});

export type GetResultsQuery = z.infer<typeof querySchema>;

/**
 * GET /api/evaluation/results
 *
 * Retrieves detailed evaluation results for a run with category and difficulty breakdowns.
 *
 * Query parameters:
 * - runId (required): The evaluation run ID
 * - sessionId (optional): Filter results by session (no_memory or with_kg)
 * - includeResults (optional): Include individual evaluation results (default: false)
 * - category (optional): Filter by category
 * - difficulty (optional): Filter by difficulty
 *
 * @example
 * ```typescript
 * // Get run summary with breakdowns
 * const response = await fetch('/api/evaluation/results?runId=abc-123');
 *
 * // Get full results including individual evaluations
 * const response = await fetch('/api/evaluation/results?runId=abc-123&includeResults=true');
 *
 * // Filter by category
 * const response = await fetch('/api/evaluation/results?runId=abc-123&category=personal');
 * ```
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<EvaluationResultsResponse>>> {
  try {
    const { searchParams } = new URL(request.url);

    // Parse and validate query parameters
    const parseResult = querySchema.safeParse({
      runId: searchParams.get('runId'),
      sessionId: searchParams.get('sessionId') ?? undefined,
      includeResults: searchParams.get('includeResults') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      difficulty: searchParams.get('difficulty') ?? undefined,
    });

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: `Validation error: ${parseResult.error.issues.map((i) => i.message).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const { runId, sessionId, includeResults, category, difficulty } = parseResult.data;

    // Get the run
    const run = await getEvaluationRunById(runId);
    if (!run) {
      return NextResponse.json(
        {
          success: false,
          error: `Evaluation run not found: ${runId}`,
        },
        { status: 404 }
      );
    }

    // Get category and difficulty breakdowns
    const [categoryStats, difficultyStats] = await Promise.all([
      getEvaluationStatsByCategory(runId),
      getEvaluationStatsByDifficulty(runId),
    ]);

    // Get detailed stats for both agents if sessions exist
    const [noMemoryStats, withKGStats] = await Promise.all([
      run.noMemorySessionId ? getEvaluationDetailedStats(runId) : null,
      run.withKgSessionId ? getEvaluationDetailedStats(runId) : null,
    ]);

    // Build category breakdown with accuracy
    const byCategory: CategoryBreakdown[] = categoryStats.map((stat) => ({
      category: stat.category,
      total: stat.total,
      correct: stat.correct,
      accuracy: stat.total > 0 ? (stat.correct / stat.total) * 100 : 0,
      avgScore: stat.avgScore,
    }));

    // Build difficulty breakdown with accuracy
    const byDifficulty: DifficultyBreakdown[] = difficultyStats.map((stat) => ({
      difficulty: stat.difficulty,
      total: stat.total,
      correct: stat.correct,
      accuracy: stat.total > 0 ? (stat.correct / stat.total) * 100 : 0,
      avgScore: stat.avgScore,
    }));

    // Build response
    const response: EvaluationResultsResponse = {
      runId: run.id,
      name: run.name,
      datasetId: run.datasetId,
      status: run.status,
      config: {
        chatProvider: run.chatProvider,
        chatModel: run.chatModel,
        evalProvider: run.evalProvider,
        evalModel: run.evalModel,
      },
      sessions: {
        noMemory: run.noMemorySessionId,
        withKG: run.withKgSessionId,
      },
      graphStats:
        run.graphTotalNodes !== null
          ? {
              totalNodes: run.graphTotalNodes,
              totalRelations: run.graphTotalRelations,
            }
          : null,
      noMemoryMetrics:
        run.noMemoryAccuracy !== null
          ? {
              total: noMemoryStats?.total || 0,
              correct: noMemoryStats?.correct || 0,
              accuracy: parseFloat(run.noMemoryAccuracy),
              avgPrecision: run.noMemoryAvgPrecision
                ? parseFloat(run.noMemoryAvgPrecision)
                : 0,
              avgCompleteness: run.noMemoryAvgCompleteness
                ? parseFloat(run.noMemoryAvgCompleteness)
                : 0,
              avgRelevance: run.noMemoryAvgRelevance
                ? parseFloat(run.noMemoryAvgRelevance)
                : 0,
              avgHallucination: run.noMemoryAvgHallucination
                ? parseFloat(run.noMemoryAvgHallucination)
                : 0,
              avgTotalScore: noMemoryStats?.avgTotalScore || 0,
              totalTokens: run.noMemoryTotalTokens || 0,
              avgLatencyMs: run.noMemoryAvgLatencyMs || 0,
            }
          : null,
      withKGMetrics:
        run.withKgAccuracy !== null
          ? {
              total: withKGStats?.total || 0,
              correct: withKGStats?.correct || 0,
              accuracy: parseFloat(run.withKgAccuracy),
              avgPrecision: run.withKgAvgPrecision
                ? parseFloat(run.withKgAvgPrecision)
                : 0,
              avgCompleteness: run.withKgAvgCompleteness
                ? parseFloat(run.withKgAvgCompleteness)
                : 0,
              avgRelevance: run.withKgAvgRelevance
                ? parseFloat(run.withKgAvgRelevance)
                : 0,
              avgHallucination: run.withKgAvgHallucination
                ? parseFloat(run.withKgAvgHallucination)
                : 0,
              avgTotalScore: withKGStats?.avgTotalScore || 0,
              totalTokens: run.withKgTotalTokens || 0,
              avgLatencyMs: run.withKgAvgLatencyMs || 0,
            }
          : null,
      byCategory,
      byDifficulty,
      timing: {
        startedAt: run.startedAt,
        completedAt: run.completedAt,
        durationMs:
          run.startedAt && run.completedAt
            ? new Date(run.completedAt).getTime() - new Date(run.startedAt).getTime()
            : null,
      },
    };

    // Include individual results if requested
    if (includeResults) {
      let evaluations = await getEvaluationsByRun(runId);

      // Filter by session if provided
      if (sessionId) {
        evaluations = evaluations.filter((e) => e.sessionId === sessionId);
      }

      // Filter by category if provided
      if (category) {
        evaluations = evaluations.filter((e) => e.category === category);
      }

      // Filter by difficulty if provided
      if (difficulty) {
        evaluations = evaluations.filter((e) => e.difficulty === difficulty);
      }

      response.results = evaluations.map((e) => ({
        id: e.id,
        runId: e.runId,
        sessionId: e.sessionId,
        questionId: e.questionId,
        question: e.question,
        expectedAnswer: e.expectedAnswer,
        agentAnswer: e.agentAnswer,
        scores: {
          precision: e.precisionScore ? parseFloat(e.precisionScore) : 0,
          completeness: e.completenessScore ? parseFloat(e.completenessScore) : 0,
          relevance: e.relevanceScore ? parseFloat(e.relevanceScore) : 0,
          hallucination: e.hallucinationScore ? parseFloat(e.hallucinationScore) : 0,
          total: e.totalScore ? parseFloat(e.totalScore) : 0,
        },
        isCorrect: e.isCorrect ?? false,
        explanation: e.judgeExplanation,
        category: e.category as QuestionCategory | null,
        difficulty: e.difficulty as QuestionDifficulty | null,
        tokensUsed: e.tokensUsed,
        latencyMs: e.latencyMs,
        createdAt: e.createdAt,
      }));
    }

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error('Error getting evaluation results:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get evaluation results',
      },
      { status: 500 }
    );
  }
}
