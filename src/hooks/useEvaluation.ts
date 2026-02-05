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
  deleteRun: (runId: string) => Promise<boolean>;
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
                totalQuestions: run.totalQuestions ?? 0,
                correctAnswers: 0,
                accuracyRate: run.noMemoryMetrics.accuracy / 100,
                averagePrecision: run.noMemoryMetrics.avgPrecision ?? 0,
                averageCompleteness: run.noMemoryMetrics.avgCompleteness ?? 0,
                averageRelevance: run.noMemoryMetrics.avgRelevance ?? 0,
                averageHallucination: run.noMemoryMetrics.avgHallucination ?? 0,
                hallucinationRate: (run.noMemoryMetrics.hallucinationRate ?? 0) / 100,
                responseQuality: ((run.noMemoryMetrics.avgPrecision ?? 0) +
                                  (run.noMemoryMetrics.avgCompleteness ?? 0) +
                                  (run.noMemoryMetrics.avgRelevance ?? 0)) / 3,
                totalTokensUsed: run.noMemoryMetrics.totalTokens ?? 0,
                averageLatencyMs: run.noMemoryMetrics.avgLatencyMs ?? 0,
                byCategory: {},
                byDifficulty: {},
              }
            : undefined,
          withKGMetrics: run.withKGMetrics
            ? {
                totalQuestions: run.totalQuestions ?? 0,
                correctAnswers: 0,
                accuracyRate: run.withKGMetrics.accuracy / 100,
                averagePrecision: run.withKGMetrics.avgPrecision ?? 0,
                averageCompleteness: run.withKGMetrics.avgCompleteness ?? 0,
                averageRelevance: run.withKGMetrics.avgRelevance ?? 0,
                averageHallucination: run.withKGMetrics.avgHallucination ?? 0,
                hallucinationRate: (run.withKGMetrics.hallucinationRate ?? 0) / 100,
                responseQuality: ((run.withKGMetrics.avgPrecision ?? 0) +
                                  (run.withKGMetrics.avgCompleteness ?? 0) +
                                  (run.withKGMetrics.avgRelevance ?? 0)) / 3,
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
            // Set individual results first, then calculate breakdowns
            const noMemResults: EvaluationResult[] = [];
            const kgResults: EvaluationResult[] = [];

            if (resultsData.data.results) {
              for (const result of resultsData.data.results) {
                const evalResult: EvaluationResult = {
                  id: result.id,
                  runId: result.runId ?? runId,
                  questionId: result.questionId,
                  question: result.question,
                  expectedAnswer: result.expectedAnswer,
                  agentAnswer: result.agentAnswer,
                  scores: {
                    precision: result.scores?.precision ?? 0,
                    completeness: result.scores?.completeness ?? 0,
                    relevance: result.scores?.relevance ?? 0,
                    hallucination: result.scores?.hallucination ?? 0,
                    total: result.scores?.total ?? 0,
                  },
                  isCorrect: result.isCorrect ?? false,
                  explanation: result.explanation ?? '',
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

            // Calculate category breakdowns from results
            const calculateBreakdowns = (results: EvaluationResult[]) => {
              const byCategory: Record<string, { total: number; correct: number; accuracy: number; avgScore: number }> = {};
              const byDifficulty: Record<string, { total: number; correct: number; accuracy: number; avgScore: number }> = {};

              for (const r of results) {
                // By category
                if (r.category) {
                  if (!byCategory[r.category]) {
                    byCategory[r.category] = { total: 0, correct: 0, accuracy: 0, avgScore: 0 };
                  }
                  byCategory[r.category].total++;
                  if (r.isCorrect) byCategory[r.category].correct++;
                  byCategory[r.category].avgScore += r.scores.total;
                }
                // By difficulty
                if (r.difficulty) {
                  if (!byDifficulty[r.difficulty]) {
                    byDifficulty[r.difficulty] = { total: 0, correct: 0, accuracy: 0, avgScore: 0 };
                  }
                  byDifficulty[r.difficulty].total++;
                  if (r.isCorrect) byDifficulty[r.difficulty].correct++;
                  byDifficulty[r.difficulty].avgScore += r.scores.total;
                }
              }

              // Calculate averages
              for (const cat of Object.values(byCategory)) {
                cat.accuracy = cat.total > 0 ? cat.correct / cat.total : 0;
                cat.avgScore = cat.total > 0 ? cat.avgScore / cat.total : 0;
              }
              for (const diff of Object.values(byDifficulty)) {
                diff.accuracy = diff.total > 0 ? diff.correct / diff.total : 0;
                diff.avgScore = diff.total > 0 ? diff.avgScore / diff.total : 0;
              }

              return { byCategory, byDifficulty };
            };

            const noMemBreakdowns = calculateBreakdowns(noMemResults);
            const kgBreakdowns = calculateBreakdowns(kgResults);

            // Calculate response quality from results
            const calcResponseQuality = (results: EvaluationResult[]) => {
              if (results.length === 0) return 0;
              const totalQuality = results.reduce((sum, r) =>
                sum + (r.scores.precision + r.scores.completeness + r.scores.relevance) / 3, 0);
              return totalQuality / results.length;
            };

            // Update metrics with breakdowns and response quality
            if (evaluationRun.noMemoryMetrics) {
              evaluationRun.noMemoryMetrics = {
                ...evaluationRun.noMemoryMetrics,
                totalQuestions: noMemResults.length,
                correctAnswers: noMemResults.filter(r => r.isCorrect).length,
                responseQuality: calcResponseQuality(noMemResults),
                byCategory: noMemBreakdowns.byCategory,
                byDifficulty: noMemBreakdowns.byDifficulty,
              };
            }

            if (evaluationRun.withKGMetrics) {
              evaluationRun.withKGMetrics = {
                ...evaluationRun.withKGMetrics,
                totalQuestions: kgResults.length,
                correctAnswers: kgResults.filter(r => r.isCorrect).length,
                responseQuality: calcResponseQuality(kgResults),
                byCategory: kgBreakdowns.byCategory,
                byDifficulty: kgBreakdowns.byDifficulty,
              };
            }

            setCurrentRun({ ...evaluationRun });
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

  /**
   * Delete an evaluation run
   */
  const deleteRun = useCallback(
    async (runId: string): Promise<boolean> => {
      try {
        const response = await fetch(`/api/evaluation/run?runId=${runId}`, {
          method: 'DELETE',
        });
        const data = await response.json();

        if (!mountedRef.current) return false;

        if (response.ok && data.success) {
          // Remove from runs list
          setRuns((prev) => prev.filter((r) => r.id !== runId));
          // Clear current run if it's the deleted one
          if (currentRun?.id === runId) {
            clearCurrentRun();
          }
          return true;
        } else {
          setError(data.error || 'Failed to delete run');
          return false;
        }
      } catch (err) {
        if (!mountedRef.current) return false;
        setError(err instanceof Error ? err.message : 'Failed to delete run');
        return false;
      }
    },
    [currentRun?.id, clearCurrentRun]
  );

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
    deleteRun,
    clearCurrentRun,
    clearError,
  };
}
