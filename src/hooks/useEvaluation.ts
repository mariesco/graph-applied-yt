'use client';

// src/hooks/useEvaluation.ts
// Hook for managing evaluation runs and results

import { useState, useCallback, useRef, useEffect } from 'react';
import type {
  AIProvider,
  EvaluationRun,
  EvaluationResult,
  EvaluationMetrics,
  GraphStats,
  EvaluationQuestion,
} from '@/lib/types';

export interface EvaluationConfig {
  chatProvider?: AIProvider;
  chatModel?: string;
  evalProvider?: AIProvider;
  evalModel?: string;
}

export interface EvaluationRunSummary {
  id: string;
  name: string | null;
  datasetId: string;
  status: EvaluationRun['status'];
  startedAt?: Date | string;
  completedAt?: Date | string;
  createdAt: Date | string;
}

export interface UseEvaluationOptions {
  onRunStarted?: (runId: string) => void;
  onRunCompleted?: (run: EvaluationRun) => void;
  onRunFailed?: (error: string) => void;
  fetchOnMount?: boolean;
}

export interface UseEvaluationState {
  // Current run state
  currentRun: EvaluationRun | null;
  noMemoryResults: EvaluationResult[];
  withKGResults: EvaluationResult[];
  graphStats: GraphStats | null;

  // Run history
  runs: EvaluationRunSummary[];

  // Loading states
  isRunning: boolean;
  isLoading: boolean;
  isFetchingRuns: boolean;

  // Error state
  error: string | null;
}

export interface UseEvaluationActions {
  startRun: (
    datasetId: string,
    name?: string,
    config?: EvaluationConfig,
    questions?: EvaluationQuestion[]
  ) => Promise<string | null>;
  fetchRun: (runId: string, includeResults?: boolean) => Promise<void>;
  fetchRuns: (options?: { datasetId?: string; status?: EvaluationRun['status']; limit?: number }) => Promise<void>;
  clearCurrentRun: () => void;
  clearError: () => void;
}

export type UseEvaluationReturn = UseEvaluationState & UseEvaluationActions;

const EMPTY_RESULTS: EvaluationResult[] = [];

export function useEvaluation(options: UseEvaluationOptions = {}): UseEvaluationReturn {
  const { onRunStarted, onRunCompleted, onRunFailed, fetchOnMount = false } = options;

  // State
  const [currentRun, setCurrentRun] = useState<EvaluationRun | null>(null);
  const [noMemoryResults, setNoMemoryResults] = useState<EvaluationResult[]>(EMPTY_RESULTS);
  const [withKGResults, setWithKGResults] = useState<EvaluationResult[]>(EMPTY_RESULTS);
  const [graphStats, setGraphStats] = useState<GraphStats | null>(null);
  const [runs, setRuns] = useState<EvaluationRunSummary[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingRuns, setIsFetchingRuns] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs
  const mountedRef = useRef(true);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Fetch runs on mount if requested
  useEffect(() => {
    if (fetchOnMount) {
      fetchRuns();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchOnMount]);

  /**
   * Start a new evaluation run
   */
  const startRun = useCallback(
    async (
      datasetId: string,
      name?: string,
      config?: EvaluationConfig,
      questions?: EvaluationQuestion[]
    ): Promise<string | null> => {
      setIsRunning(true);
      setError(null);

      try {
        const response = await fetch('/api/evaluation/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            datasetId,
            name,
            chatProvider: config?.chatProvider,
            chatModel: config?.chatModel,
            evalProvider: config?.evalProvider,
            evalModel: config?.evalModel,
            questions: questions ?? [],
          }),
        });

        const data = await response.json();

        if (!mountedRef.current) return null;

        if (!response.ok || !data.success) {
          const errorMsg = data.error || 'Failed to start evaluation';
          setError(errorMsg);
          onRunFailed?.(errorMsg);
          return null;
        }

        const runId = data.data.runId;
        onRunStarted?.(runId);

        // Fetch the full run details
        await fetchRun(runId, true);

        return runId;
      } catch (err) {
        if (!mountedRef.current) return null;

        const errorMsg = err instanceof Error ? err.message : 'Failed to start evaluation';
        setError(errorMsg);
        onRunFailed?.(errorMsg);
        return null;
      } finally {
        if (mountedRef.current) {
          setIsRunning(false);
        }
      }
    },
    [onRunStarted, onRunFailed]
  );

  /**
   * Fetch a specific evaluation run
   */
  const fetchRun = useCallback(
    async (runId: string, includeResults = false): Promise<void> => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch run details
        const runResponse = await fetch(`/api/evaluation/run?runId=${runId}`);
        const runData = await runResponse.json();

        if (!mountedRef.current) return;

        if (!runResponse.ok || !runData.success) {
          setError(runData.error || 'Failed to fetch run');
          return;
        }

        const run = runData.data.run;

        // Convert to EvaluationRun type
        const evaluationRun: EvaluationRun = {
          id: run.id,
          name: run.name || `Evaluation ${run.id.slice(0, 8)}`,
          datasetId: run.datasetId,
          config: {
            chatProvider: run.config.chatProvider,
            chatModel: run.config.chatModel,
            evalProvider: run.config.evalProvider,
            evalModel: run.config.evalModel,
          },
          noMemorySessionId: run.sessions?.noMemory,
          withKGSessionId: run.sessions?.withKG,
          noMemoryMetrics: run.noMemoryMetrics
            ? {
                totalQuestions: 0, // Will be populated from results
                correctAnswers: 0,
                accuracyRate: run.noMemoryMetrics.accuracy / 100,
                averagePrecision: run.noMemoryMetrics.avgPrecision ?? 0,
                averageCompleteness: run.noMemoryMetrics.avgCompleteness ?? 0,
                averageRelevance: run.noMemoryMetrics.avgRelevance ?? 0,
                averageHallucination: run.noMemoryMetrics.avgHallucination ?? 0,
                hallucinationRate: run.noMemoryMetrics.hallucinationRate ?? 0,
                totalTokensUsed: run.noMemoryMetrics.totalTokens ?? 0,
                averageLatencyMs: run.noMemoryMetrics.avgLatencyMs ?? 0,
                byCategory: {},
                byDifficulty: {},
              }
            : undefined,
          withKGMetrics: run.withKGMetrics
            ? {
                totalQuestions: 0,
                correctAnswers: 0,
                accuracyRate: run.withKGMetrics.accuracy / 100,
                averagePrecision: run.withKGMetrics.avgPrecision ?? 0,
                averageCompleteness: run.withKGMetrics.avgCompleteness ?? 0,
                averageRelevance: run.withKGMetrics.avgRelevance ?? 0,
                averageHallucination: run.withKGMetrics.avgHallucination ?? 0,
                hallucinationRate: run.withKGMetrics.hallucinationRate ?? 0,
                totalTokensUsed: run.withKGMetrics.totalTokens ?? 0,
                averageLatencyMs: run.withKGMetrics.avgLatencyMs ?? 0,
                byCategory: {},
                byDifficulty: {},
              }
            : undefined,
          graphStats: run.graphStats
            ? {
                totalNodes: run.graphStats.totalNodes,
                totalRelations: run.graphStats.totalRelations,
                nodesByType: {},
                relationsByType: {},
              }
            : undefined,
          status: run.status,
          startedAt: run.startedAt ? new Date(run.startedAt) : undefined,
          completedAt: run.completedAt ? new Date(run.completedAt) : undefined,
          createdAt: new Date(run.createdAt),
        };

        setCurrentRun(evaluationRun);

        if (run.graphStats) {
          setGraphStats({
            totalNodes: run.graphStats.totalNodes,
            totalRelations: run.graphStats.totalRelations,
            nodesByType: {},
            relationsByType: {},
          });
        }

        // Optionally fetch detailed results
        if (includeResults && run.status === 'completed') {
          const resultsResponse = await fetch(
            `/api/evaluation/results?runId=${runId}&includeResults=true`
          );
          const resultsData = await resultsResponse.json();

          if (mountedRef.current && resultsResponse.ok && resultsData.success) {
            // Update metrics with detailed category/difficulty breakdowns
            if (resultsData.data.noMemoryMetrics && evaluationRun.noMemoryMetrics) {
              evaluationRun.noMemoryMetrics = {
                ...evaluationRun.noMemoryMetrics,
                totalQuestions: resultsData.data.noMemoryMetrics.totalQuestions,
                correctAnswers: resultsData.data.noMemoryMetrics.correctAnswers,
                byCategory: resultsData.data.byCategory?.noMemory ?? {},
                byDifficulty: resultsData.data.byDifficulty?.noMemory ?? {},
              };
            }

            if (resultsData.data.withKGMetrics && evaluationRun.withKGMetrics) {
              evaluationRun.withKGMetrics = {
                ...evaluationRun.withKGMetrics,
                totalQuestions: resultsData.data.withKGMetrics.totalQuestions,
                correctAnswers: resultsData.data.withKGMetrics.correctAnswers,
                byCategory: resultsData.data.byCategory?.withKG ?? {},
                byDifficulty: resultsData.data.byDifficulty?.withKG ?? {},
              };
            }

            setCurrentRun({ ...evaluationRun });

            // Set individual results
            if (resultsData.data.results) {
              const noMemResults: EvaluationResult[] = [];
              const kgResults: EvaluationResult[] = [];

              for (const result of resultsData.data.results) {
                const evalResult: EvaluationResult = {
                  id: result.id,
                  runId: result.runId,
                  questionId: result.questionId,
                  question: result.question,
                  expectedAnswer: result.expectedAnswer,
                  agentAnswer: result.agentAnswer,
                  scores: {
                    precision: result.precisionScore ?? 0,
                    completeness: result.completenessScore ?? 0,
                    relevance: result.relevanceScore ?? 0,
                    hallucination: result.hallucinationScore ?? 0,
                    total: result.totalScore ?? 0,
                  },
                  isCorrect: result.isCorrect ?? false,
                  explanation: result.judgeExplanation ?? '',
                  category: result.category,
                  difficulty: result.difficulty,
                  tokensUsed: result.tokensUsed ?? 0,
                  latencyMs: result.latencyMs ?? 0,
                };

                if (result.sessionId === run.sessions?.noMemory) {
                  noMemResults.push(evalResult);
                } else if (result.sessionId === run.sessions?.withKG) {
                  kgResults.push(evalResult);
                }
              }

              setNoMemoryResults(noMemResults);
              setWithKGResults(kgResults);
            }
          }
        }

        if (run.status === 'completed') {
          onRunCompleted?.(evaluationRun);
        }
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err instanceof Error ? err.message : 'Failed to fetch run');
      } finally {
        if (mountedRef.current) {
          setIsLoading(false);
        }
      }
    },
    [onRunCompleted]
  );

  /**
   * Fetch list of evaluation runs
   */
  const fetchRuns = useCallback(
    async (options?: { datasetId?: string; status?: EvaluationRun['status']; limit?: number }): Promise<void> => {
      setIsFetchingRuns(true);

      try {
        const params = new URLSearchParams();
        if (options?.datasetId) params.set('datasetId', options.datasetId);
        if (options?.status) params.set('status', options.status);
        if (options?.limit) params.set('limit', options.limit.toString());

        const response = await fetch(`/api/evaluation/run?${params.toString()}`);
        const data = await response.json();

        if (!mountedRef.current) return;

        if (response.ok && data.success) {
          setRuns(data.data.runs);
        } else {
          setError(data.error || 'Failed to fetch runs');
        }
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err instanceof Error ? err.message : 'Failed to fetch runs');
      } finally {
        if (mountedRef.current) {
          setIsFetchingRuns(false);
        }
      }
    },
    []
  );

  /**
   * Clear current run
   */
  const clearCurrentRun = useCallback(() => {
    setCurrentRun(null);
    setNoMemoryResults(EMPTY_RESULTS);
    setWithKGResults(EMPTY_RESULTS);
    setGraphStats(null);
  }, []);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // State
    currentRun,
    noMemoryResults,
    withKGResults,
    graphStats,
    runs,
    isRunning,
    isLoading,
    isFetchingRuns,
    error,

    // Actions
    startRun,
    fetchRun,
    fetchRuns,
    clearCurrentRun,
    clearError,
  };
}
