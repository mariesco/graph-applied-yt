'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Badge, Tabs, TabList, TabTrigger, TabContent, Button } from '@/components/ui';
import { MetricsComparison } from './MetricsComparison';
import { ComparisonChart } from './ComparisonChart';
import { CategoryBreakdown } from './CategoryBreakdown';
import { ResultsTable } from './ResultsTable';
import { ExportButton, ExportDropdown } from './ExportButton';
import type { EvaluationRun, EvaluationResult, GraphStats } from '@/lib/types';

export interface EvaluationPanelProps extends HTMLAttributes<HTMLDivElement> {
  run: EvaluationRun | null;
  noMemoryResults?: EvaluationResult[];
  withKGResults?: EvaluationResult[];
  graphStats?: GraphStats | null;
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

// Status badge variants
const STATUS_VARIANTS: Record<EvaluationRun['status'], 'default' | 'success' | 'warning' | 'error' | 'info'> = {
  pending: 'default',
  running: 'warning',
  completed: 'success',
  failed: 'error',
};

const LoadingState = () => (
  <div className="flex flex-col items-center justify-center py-12">
    <svg className="w-12 h-12 animate-spin text-blue-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
    <p className="text-gray-600">Loading evaluation data...</p>
  </div>
);

const ErrorState = ({ error, onRetry }: { error: string; onRetry?: () => void }) => (
  <div className="flex flex-col items-center justify-center py-12">
    <svg className="w-12 h-12 text-red-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    </svg>
    <p className="text-red-600 font-medium mb-2">Error Loading Data</p>
    <p className="text-gray-500 text-sm mb-4">{error}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try Again
      </Button>
    )}
  </div>
);

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-12">
    <svg className="w-12 h-12 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
      />
    </svg>
    <p className="text-gray-500 font-medium mb-1">No Evaluation Data</p>
    <p className="text-gray-400 text-sm">Run an evaluation to see results here</p>
  </div>
);

const formatDate = (date: Date | string | undefined): string => {
  if (!date) return 'N/A';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString();
};

const formatDuration = (start?: Date | string, end?: Date | string): string => {
  if (!start || !end) return 'N/A';
  const startDate = typeof start === 'string' ? new Date(start) : start;
  const endDate = typeof end === 'string' ? new Date(end) : end;
  const durationMs = endDate.getTime() - startDate.getTime();
  const seconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
};

const RunSummary = ({ run, graphStats }: { run: EvaluationRun; graphStats?: GraphStats | null }) => (
  <Card className="mb-4">
    <div className="flex items-start justify-between">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">{run.name || `Evaluation Run`}</h2>
        <p className="text-sm text-gray-500 mt-1">Dataset: {run.datasetId}</p>
      </div>
      <Badge variant={STATUS_VARIANTS[run.status]} size="sm">
        {run.status.charAt(0).toUpperCase() + run.status.slice(1)}
      </Badge>
    </div>

    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-200">
      <div>
        <div className="text-xs text-gray-500">Chat Model</div>
        <div className="text-sm font-medium">{run.config.chatModel}</div>
        <div className="text-xs text-gray-400">{run.config.chatProvider}</div>
      </div>
      <div>
        <div className="text-xs text-gray-500">Eval Model</div>
        <div className="text-sm font-medium">{run.config.evalModel}</div>
        <div className="text-xs text-gray-400">{run.config.evalProvider}</div>
      </div>
      <div>
        <div className="text-xs text-gray-500">Started</div>
        <div className="text-sm font-medium">{formatDate(run.startedAt)}</div>
        <div className="text-xs text-gray-400">
          Duration: {formatDuration(run.startedAt, run.completedAt)}
        </div>
      </div>
      {graphStats && (
        <div>
          <div className="text-xs text-gray-500">Knowledge Graph</div>
          <div className="text-sm font-medium">{graphStats.totalNodes} nodes</div>
          <div className="text-xs text-gray-400">{graphStats.totalRelations} relations</div>
        </div>
      )}
    </div>
  </Card>
);

export const EvaluationPanel = forwardRef<HTMLDivElement, EvaluationPanelProps>(
  (
    {
      run,
      noMemoryResults = [],
      withKGResults = [],
      graphStats,
      isLoading = false,
      error = null,
      onRefresh,
      className = '',
      ...props
    },
    ref
  ) => {
    if (isLoading) {
      return (
        <Card ref={ref} className={className} {...props}>
          <LoadingState />
        </Card>
      );
    }

    if (error) {
      return (
        <Card ref={ref} className={className} {...props}>
          <ErrorState error={error} onRetry={onRefresh} />
        </Card>
      );
    }

    if (!run) {
      return (
        <Card ref={ref} className={className} {...props}>
          <EmptyState />
        </Card>
      );
    }

    const noMemoryMetrics = run.noMemoryMetrics ?? null;
    const withKGMetrics = run.withKGMetrics ?? null;

    return (
      <div ref={ref} className={`space-y-4 ${className}`} {...props}>
        {/* Run Summary */}
        <RunSummary run={run} graphStats={graphStats ?? run.graphStats} />

        {/* Export Actions */}
        <div className="flex items-center justify-end gap-2">
          <ExportButton runId={run.id} format="json" />
          <ExportButton runId={run.id} format="csv" />
        </div>

        {/* Tabs for different views */}
        <Tabs defaultValue="overview">
          <TabList>
            <TabTrigger value="overview">Overview</TabTrigger>
            <TabTrigger value="charts">Charts</TabTrigger>
            <TabTrigger value="breakdown">Breakdown</TabTrigger>
            <TabTrigger value="results">Results</TabTrigger>
          </TabList>

          <TabContent value="overview">
            <div className="space-y-4 mt-4">
              {/* Key Metrics Highlight */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="text-center">
                  <div className="text-3xl font-bold text-red-600">
                    {noMemoryMetrics ? `${(noMemoryMetrics.accuracyRate * 100).toFixed(0)}%` : '-'}
                  </div>
                  <div className="text-sm text-gray-500">No Memory Accuracy</div>
                </Card>
                <Card className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {withKGMetrics ? `${(withKGMetrics.accuracyRate * 100).toFixed(0)}%` : '-'}
                  </div>
                  <div className="text-sm text-gray-500">With KG Accuracy</div>
                </Card>
                <Card className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {noMemoryMetrics && withKGMetrics
                      ? `+${((withKGMetrics.accuracyRate - noMemoryMetrics.accuracyRate) * 100).toFixed(0)}%`
                      : '-'}
                  </div>
                  <div className="text-sm text-gray-500">Improvement</div>
                </Card>
                <Card className="text-center">
                  <div className="text-3xl font-bold text-gray-700">
                    {noMemoryMetrics?.totalQuestions ?? '-'}
                  </div>
                  <div className="text-sm text-gray-500">Total Questions</div>
                </Card>
              </div>

              {/* Metrics Comparison Table */}
              <MetricsComparison
                noMemoryMetrics={noMemoryMetrics}
                withKGMetrics={withKGMetrics}
                showDifference={true}
              />
            </div>
          </TabContent>

          <TabContent value="charts">
            <div className="mt-4">
              <ComparisonChart
                noMemoryMetrics={noMemoryMetrics}
                withKGMetrics={withKGMetrics}
                type="grouped"
                showLegend={true}
              />
            </div>
          </TabContent>

          <TabContent value="breakdown">
            <div className="mt-4">
              <CategoryBreakdown
                noMemoryMetrics={noMemoryMetrics}
                withKGMetrics={withKGMetrics}
                view="both"
              />
            </div>
          </TabContent>

          <TabContent value="results">
            <div className="space-y-4 mt-4">
              {/* No Memory Results */}
              {noMemoryResults.length > 0 && (
                <ResultsTable
                  results={noMemoryResults}
                  title="No Memory Agent Results"
                  maxRows={20}
                />
              )}

              {/* With KG Results */}
              {withKGResults.length > 0 && (
                <ResultsTable
                  results={withKGResults}
                  title="With KG Agent Results"
                  maxRows={20}
                />
              )}

              {noMemoryResults.length === 0 && withKGResults.length === 0 && (
                <Card>
                  <div className="text-center py-8 text-gray-500">
                    <p className="text-sm">No individual results available</p>
                    <p className="text-xs mt-1">Run with includeResults to see detailed results</p>
                  </div>
                </Card>
              )}
            </div>
          </TabContent>
        </Tabs>
      </div>
    );
  }
);

EvaluationPanel.displayName = 'EvaluationPanel';
