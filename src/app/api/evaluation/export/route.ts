// src/app/api/evaluation/export/route.ts
// GET /api/evaluation/export - Export evaluation results in CSV or JSON format

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getEvaluationRunById,
  getEvaluationsByRun,
  getEvaluationStatsByCategory,
  getEvaluationStatsByDifficulty,
} from '@/lib/db/queries/evaluations';

// Query parameters schema
const querySchema = z.object({
  runId: z.string().uuid('Invalid run ID format'),
  format: z.enum(['json', 'csv']).default('json'),
  sessionId: z.string().uuid().optional(),
  includeRawData: z.coerce.boolean().default(true),
});

export type ExportQuery = z.infer<typeof querySchema>;

/**
 * Escapes a value for CSV output.
 */
function escapeCSV(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }

  const str = String(value);

  // If the value contains comma, quote, or newline, wrap in quotes and escape internal quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Converts evaluations to CSV format.
 */
function toCSV(
  runInfo: {
    id: string;
    name: string | null;
    datasetId: string;
    status: string;
  },
  evaluations: Array<{
    id: string;
    sessionId: string;
    questionId: string;
    question: string;
    expectedAnswer: string;
    agentAnswer: string;
    precisionScore: string | null;
    completenessScore: string | null;
    relevanceScore: string | null;
    hallucinationScore: string | null;
    totalScore: string | null;
    isCorrect: boolean | null;
    judgeExplanation: string | null;
    category: string | null;
    difficulty: string | null;
    tokensUsed: number | null;
    latencyMs: number | null;
    createdAt: Date;
  }>
): string {
  // Header row
  const headers = [
    'run_id',
    'run_name',
    'dataset_id',
    'evaluation_id',
    'session_id',
    'question_id',
    'category',
    'difficulty',
    'question',
    'expected_answer',
    'agent_answer',
    'precision_score',
    'completeness_score',
    'relevance_score',
    'hallucination_score',
    'total_score',
    'is_correct',
    'judge_explanation',
    'tokens_used',
    'latency_ms',
    'created_at',
  ];

  // Data rows
  const rows = evaluations.map((e) =>
    [
      escapeCSV(runInfo.id),
      escapeCSV(runInfo.name),
      escapeCSV(runInfo.datasetId),
      escapeCSV(e.id),
      escapeCSV(e.sessionId),
      escapeCSV(e.questionId),
      escapeCSV(e.category),
      escapeCSV(e.difficulty),
      escapeCSV(e.question),
      escapeCSV(e.expectedAnswer),
      escapeCSV(e.agentAnswer),
      escapeCSV(e.precisionScore),
      escapeCSV(e.completenessScore),
      escapeCSV(e.relevanceScore),
      escapeCSV(e.hallucinationScore),
      escapeCSV(e.totalScore),
      escapeCSV(e.isCorrect),
      escapeCSV(e.judgeExplanation),
      escapeCSV(e.tokensUsed),
      escapeCSV(e.latencyMs),
      escapeCSV(e.createdAt.toISOString()),
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

/**
 * GET /api/evaluation/export
 *
 * Exports evaluation results in JSON or CSV format for external analysis.
 *
 * Query parameters:
 * - runId (required): The evaluation run ID
 * - format (optional): 'json' or 'csv' (default: 'json')
 * - sessionId (optional): Filter results by session
 * - includeRawData (optional): Include individual evaluation results (default: true)
 *
 * @example
 * ```typescript
 * // Export as JSON
 * const response = await fetch('/api/evaluation/export?runId=abc-123&format=json');
 *
 * // Export as CSV
 * const response = await fetch('/api/evaluation/export?runId=abc-123&format=csv');
 * ```
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);

    // Parse and validate query parameters
    const parseResult = querySchema.safeParse({
      runId: searchParams.get('runId'),
      format: searchParams.get('format') ?? undefined,
      sessionId: searchParams.get('sessionId') ?? undefined,
      includeRawData: searchParams.get('includeRawData') ?? undefined,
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

    const { runId, format, sessionId, includeRawData } = parseResult.data;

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

    // Get evaluations and breakdowns
    const [evaluations, categoryStats, difficultyStats] = await Promise.all([
      getEvaluationsByRun(runId),
      getEvaluationStatsByCategory(runId),
      getEvaluationStatsByDifficulty(runId),
    ]);

    // Filter by session if provided
    const filteredEvaluations = sessionId
      ? evaluations.filter((e) => e.sessionId === sessionId)
      : evaluations;

    // Generate filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `evaluation-${runId.slice(0, 8)}-${timestamp}.${format}`;

    if (format === 'csv') {
      // Export as CSV
      const csv = toCSV(
        {
          id: run.id,
          name: run.name,
          datasetId: run.datasetId,
          status: run.status,
        },
        filteredEvaluations
      );

      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    // Export as JSON
    const exportData = {
      exportedAt: new Date().toISOString(),
      run: {
        id: run.id,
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
        metrics: {
          noMemory:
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
          withKG:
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
        },
        graphStats:
          run.graphTotalNodes !== null
            ? {
                totalNodes: run.graphTotalNodes,
                totalRelations: run.graphTotalRelations,
              }
            : null,
        timing: {
          startedAt: run.startedAt,
          completedAt: run.completedAt,
          durationMs:
            run.startedAt && run.completedAt
              ? new Date(run.completedAt).getTime() - new Date(run.startedAt).getTime()
              : null,
        },
      },
      summary: {
        totalEvaluations: filteredEvaluations.length,
        byCategory: categoryStats.map((stat) => ({
          category: stat.category,
          total: stat.total,
          correct: stat.correct,
          accuracy: stat.total > 0 ? (stat.correct / stat.total) * 100 : 0,
          avgScore: stat.avgScore,
        })),
        byDifficulty: difficultyStats.map((stat) => ({
          difficulty: stat.difficulty,
          total: stat.total,
          correct: stat.correct,
          accuracy: stat.total > 0 ? (stat.correct / stat.total) * 100 : 0,
          avgScore: stat.avgScore,
        })),
      },
      evaluations: includeRawData
        ? filteredEvaluations.map((e) => ({
            id: e.id,
            sessionId: e.sessionId,
            questionId: e.questionId,
            question: e.question,
            expectedAnswer: e.expectedAnswer,
            agentAnswer: e.agentAnswer,
            scores: {
              precision: e.precisionScore ? parseFloat(e.precisionScore) : null,
              completeness: e.completenessScore ? parseFloat(e.completenessScore) : null,
              relevance: e.relevanceScore ? parseFloat(e.relevanceScore) : null,
              hallucination: e.hallucinationScore ? parseFloat(e.hallucinationScore) : null,
              total: e.totalScore ? parseFloat(e.totalScore) : null,
            },
            isCorrect: e.isCorrect,
            judgeExplanation: e.judgeExplanation,
            category: e.category,
            difficulty: e.difficulty,
            tokensUsed: e.tokensUsed,
            latencyMs: e.latencyMs,
            createdAt: e.createdAt.toISOString(),
          }))
        : undefined,
    };

    return new Response(JSON.stringify(exportData, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error exporting evaluation results:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to export evaluation results',
      },
      { status: 500 }
    );
  }
}
