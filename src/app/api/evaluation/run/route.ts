// src/app/api/evaluation/run/route.ts
// POST: Start a new evaluation run

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { runEvaluation } from '@/lib/evaluation';
import { getEvaluationRunById, getEvaluationRuns } from '@/lib/db/queries/evaluations';
import { getDatasetById } from '@/data/datasets';
import type { AIProvider, EvaluationQuestion } from '@/lib/types';

// Zod schema for POST request body
const runEvaluationSchema = z.object({
  datasetId: z.string().min(1, 'Dataset ID is required'),
  name: z.string().optional(),
  chatProvider: z
    .enum(['openai', 'anthropic', 'google', 'groq', 'ollama', 'fireworks'] as const)
    .optional(),
  chatModel: z.string().optional(),
  evalProvider: z
    .enum(['openai', 'anthropic', 'google', 'groq', 'ollama', 'fireworks'] as const)
    .optional(),
  evalModel: z.string().optional(),
  resetGraph: z.boolean().default(true),
  questions: z
    .array(
      z.object({
        id: z.string(),
        question: z.string(),
        expectedAnswer: z.string(),
        category: z.enum([
          'personal',
          'relationships',
          'projects',
          'preferences',
          'context',
          'complex',
          'temporal',
          'technical',
        ] as const),
        difficulty: z.enum(['easy', 'medium', 'hard'] as const),
        requiresInference: z.boolean(),
      })
    )
    .optional()
    .default([]),
});

export type RunEvaluationRequest = z.infer<typeof runEvaluationSchema>;

/**
 * POST /api/evaluation/run
 *
 * Starts a new evaluation run that compares both agents.
 * This is a long-running operation that:
 * 1. Creates sessions for both agents
 * 2. Runs all dataset messages through both agents
 * 3. Evaluates responses to evaluation questions
 * 4. Calculates and stores metrics
 */
export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const result = runEvaluationSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request body',
          details: result.error.issues,
        },
        { status: 400 }
      );
    }

    const {
      datasetId,
      name,
      chatProvider,
      chatModel,
      evalProvider,
      evalModel,
      resetGraph,
      questions,
    } = result.data;

    // Validate dataset exists
    const dataset = getDatasetById(datasetId);
    if (!dataset) {
      return NextResponse.json(
        {
          success: false,
          error: `Dataset not found: ${datasetId}`,
        },
        { status: 404 }
      );
    }

    // Build config overrides if provided
    const chatConfig =
      chatProvider && chatModel
        ? {
            provider: chatProvider as AIProvider,
            model: chatModel,
          }
        : undefined;

    const evalConfig =
      evalProvider && evalModel
        ? {
            provider: evalProvider as AIProvider,
            model: evalModel,
          }
        : undefined;

    // Run the evaluation
    const evaluationResult = await runEvaluation({
      datasetId,
      name,
      chatConfig,
      evalConfig,
      resetGraphBefore: resetGraph,
      questions: questions as EvaluationQuestion[],
    });

    return NextResponse.json({
      success: true,
      data: {
        runId: evaluationResult.runId,
        datasetId: evaluationResult.datasetId,
        noMemorySessionId: evaluationResult.noMemorySessionId,
        withKGSessionId: evaluationResult.withKGSessionId,
        noMemoryMetrics: evaluationResult.noMemoryMetrics,
        withKGMetrics: evaluationResult.withKGMetrics,
        graphStats: evaluationResult.graphStats,
        startedAt: evaluationResult.startedAt,
        completedAt: evaluationResult.completedAt,
        comparison: {
          accuracyDiff:
            evaluationResult.withKGMetrics.accuracyRate -
            evaluationResult.noMemoryMetrics.accuracyRate,
          hallucinationDiff:
            evaluationResult.noMemoryMetrics.hallucinationRate -
            evaluationResult.withKGMetrics.hallucinationRate,
          kgBetter:
            evaluationResult.withKGMetrics.accuracyRate >
            evaluationResult.noMemoryMetrics.accuracyRate,
        },
      },
    });
  } catch (error) {
    console.error('Error running evaluation:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// Zod schema for GET query params
const getRunsQuerySchema = z.object({
  runId: z.string().uuid().optional(),
  datasetId: z.string().optional(),
  status: z.enum(['pending', 'running', 'completed', 'failed']).optional(),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

/**
 * GET /api/evaluation/run
 *
 * Gets evaluation runs or a specific run by ID.
 * Query params:
 * - runId: Get a specific run
 * - datasetId: Filter by dataset
 * - status: Filter by status
 * - limit: Max results (default 20)
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const query = getRunsQuerySchema.safeParse({
      runId: searchParams.get('runId') ?? undefined,
      datasetId: searchParams.get('datasetId') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    });

    if (!query.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid query parameters',
          details: query.error.issues,
        },
        { status: 400 }
      );
    }

    const { runId, datasetId, status, limit } = query.data;

    // Get specific run
    if (runId) {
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

      // Get total questions count from results
      const { getEvaluationsByRun } = await import('@/lib/db/queries/evaluations');
      const evaluations = await getEvaluationsByRun(runId);
      // Count unique questions (divide by 2 since both agents answer each question)
      const totalQuestions = evaluations.length > 0
        ? Math.ceil(evaluations.length / 2)
        : 0;

      return NextResponse.json({
        success: true,
        data: {
          run: {
            id: run.id,
            name: run.name,
            datasetId: run.datasetId,
            totalQuestions,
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
            noMemoryMetrics:
              run.noMemoryAccuracy !== null
                ? {
                    accuracy: parseFloat(run.noMemoryAccuracy),
                    avgPrecision: run.noMemoryAvgPrecision
                      ? parseFloat(run.noMemoryAvgPrecision)
                      : null,
                    avgCompleteness: run.noMemoryAvgCompleteness
                      ? parseFloat(run.noMemoryAvgCompleteness)
                      : null,
                    avgRelevance: run.noMemoryAvgRelevance
                      ? parseFloat(run.noMemoryAvgRelevance)
                      : null,
                    avgHallucination: run.noMemoryAvgHallucination
                      ? parseFloat(run.noMemoryAvgHallucination)
                      : null,
                    hallucinationRate: run.noMemoryHallucinationRate
                      ? parseFloat(run.noMemoryHallucinationRate)
                      : null,
                    totalTokens: run.noMemoryTotalTokens,
                    avgLatencyMs: run.noMemoryAvgLatencyMs,
                  }
                : null,
            withKGMetrics:
              run.withKgAccuracy !== null
                ? {
                    accuracy: parseFloat(run.withKgAccuracy),
                    avgPrecision: run.withKgAvgPrecision
                      ? parseFloat(run.withKgAvgPrecision)
                      : null,
                    avgCompleteness: run.withKgAvgCompleteness
                      ? parseFloat(run.withKgAvgCompleteness)
                      : null,
                    avgRelevance: run.withKgAvgRelevance
                      ? parseFloat(run.withKgAvgRelevance)
                      : null,
                    avgHallucination: run.withKgAvgHallucination
                      ? parseFloat(run.withKgAvgHallucination)
                      : null,
                    hallucinationRate: run.withKgHallucinationRate
                      ? parseFloat(run.withKgHallucinationRate)
                      : null,
                    totalTokens: run.withKgTotalTokens,
                    avgLatencyMs: run.withKgAvgLatencyMs,
                  }
                : null,
            graphStats:
              run.graphTotalNodes !== null
                ? {
                    totalNodes: run.graphTotalNodes,
                    totalRelations: run.graphTotalRelations,
                  }
                : null,
            status: run.status,
            startedAt: run.startedAt,
            completedAt: run.completedAt,
            createdAt: run.createdAt,
          },
        },
      });
    }

    // Get list of runs
    const runs = await getEvaluationRuns({
      datasetId,
      status: status as 'pending' | 'running' | 'completed' | 'failed' | undefined,
      limit,
    });

    return NextResponse.json({
      success: true,
      data: {
        runs: runs.map((run) => ({
          id: run.id,
          name: run.name,
          datasetId: run.datasetId,
          status: run.status,
          startedAt: run.startedAt,
          completedAt: run.completedAt,
          createdAt: run.createdAt,
        })),
        count: runs.length,
      },
    });
  } catch (error) {
    console.error('Error getting evaluation runs:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/evaluation/run
 *
 * Deletes an evaluation run by ID.
 * Query params:
 * - runId: The ID of the run to delete (required)
 */
export async function DELETE(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const runId = searchParams.get('runId');

    if (!runId) {
      return NextResponse.json(
        {
          success: false,
          error: 'runId query parameter is required',
        },
        { status: 400 }
      );
    }

    const { deleteEvaluationRun } = await import('@/lib/db/queries/evaluations');
    const deleted = await deleteEvaluationRun(runId);

    if (!deleted) {
      return NextResponse.json(
        {
          success: false,
          error: `Evaluation run not found: ${runId}`,
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { deleted: true, runId },
    });
  } catch (error) {
    console.error('Error deleting evaluation run:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}
