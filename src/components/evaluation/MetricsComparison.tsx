'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@/components/ui';
import type { EvaluationMetrics } from '@/lib/types';

export interface MetricsComparisonProps extends HTMLAttributes<HTMLDivElement> {
  noMemoryMetrics: EvaluationMetrics | null;
  withKGMetrics: EvaluationMetrics | null;
  showDifference?: boolean;
  compact?: boolean;
}

interface MetricRowProps {
  label: string;
  noMemoryValue: number;
  withKGValue: number;
  format: 'percentage' | 'score' | 'number' | 'ms';
  higherIsBetter?: boolean;
  showDifference: boolean;
}

const formatValue = (value: number, format: MetricRowProps['format']): string => {
  switch (format) {
    case 'percentage':
      return `${(value * 100).toFixed(1)}%`;
    case 'score':
      return value.toFixed(2);
    case 'ms':
      return `${Math.round(value)}ms`;
    case 'number':
    default:
      return value.toLocaleString();
  }
};

const MetricRow = ({
  label,
  noMemoryValue,
  withKGValue,
  format,
  higherIsBetter = true,
  showDifference,
}: MetricRowProps) => {
  const diff = withKGValue - noMemoryValue;
  const isKGBetter = higherIsBetter ? diff > 0 : diff < 0;
  const diffPercent = noMemoryValue !== 0 ? ((diff / noMemoryValue) * 100).toFixed(1) : 'N/A';

  return (
    <div className="flex items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
      <span className="flex-1 text-sm text-gray-600 dark:text-gray-400">{label}</span>
      <div className="flex items-center gap-4">
        <span className="w-20 text-sm text-right text-red-600 dark:text-red-400 font-medium">
          {formatValue(noMemoryValue, format)}
        </span>
        <span className="w-20 text-sm text-right text-green-600 dark:text-green-400 font-medium">
          {formatValue(withKGValue, format)}
        </span>
        {showDifference && (
          <span
            className={`w-16 text-xs text-right ${
              isKGBetter ? 'text-green-600 dark:text-green-400' : diff === 0 ? 'text-gray-400 dark:text-gray-500' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {diff > 0 ? '+' : ''}
            {diffPercent !== 'N/A' ? `${diffPercent}%` : '-'}
          </span>
        )}
      </div>
    </div>
  );
};

const EmptyState = () => (
  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
    <svg
      className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
      />
    </svg>
    <p className="text-sm">No evaluation data available</p>
    <p className="text-xs mt-1 text-gray-400 dark:text-gray-500">Run an evaluation to see comparison metrics</p>
  </div>
);

export const MetricsComparison = forwardRef<HTMLDivElement, MetricsComparisonProps>(
  ({ noMemoryMetrics, withKGMetrics, showDifference = true, compact = false, className = '', ...props }, ref) => {
    const hasData = noMemoryMetrics && withKGMetrics;

    if (!hasData) {
      return (
        <Card ref={ref} className={className} {...props}>
          <EmptyState />
        </Card>
      );
    }

    const metrics = [
      {
        label: 'Memory Recall Rate',
        noMemory: noMemoryMetrics.accuracyRate,
        withKG: withKGMetrics.accuracyRate,
        format: 'percentage' as const,
        higherIsBetter: true,
      },
      {
        label: 'Response Quality',
        noMemory: noMemoryMetrics.responseQuality / 10, // Convert 0-10 to 0-1 for percentage display
        withKG: withKGMetrics.responseQuality / 10,
        format: 'percentage' as const,
        higherIsBetter: true,
      },
      {
        label: 'Precision',
        noMemory: noMemoryMetrics.averagePrecision,
        withKG: withKGMetrics.averagePrecision,
        format: 'score' as const,
        higherIsBetter: true,
      },
      {
        label: 'Completeness',
        noMemory: noMemoryMetrics.averageCompleteness,
        withKG: withKGMetrics.averageCompleteness,
        format: 'score' as const,
        higherIsBetter: true,
      },
      {
        label: 'Relevance',
        noMemory: noMemoryMetrics.averageRelevance,
        withKG: withKGMetrics.averageRelevance,
        format: 'score' as const,
        higherIsBetter: true,
      },
      {
        label: 'Hallucination Score',
        noMemory: noMemoryMetrics.averageHallucination,
        withKG: withKGMetrics.averageHallucination,
        format: 'score' as const,
        higherIsBetter: true, // Higher = less hallucination
      },
      {
        label: 'Hallucination Rate',
        noMemory: noMemoryMetrics.hallucinationRate,
        withKG: withKGMetrics.hallucinationRate,
        format: 'percentage' as const,
        higherIsBetter: false, // Lower is better
      },
      {
        label: 'Avg Latency',
        noMemory: noMemoryMetrics.averageLatencyMs,
        withKG: withKGMetrics.averageLatencyMs,
        format: 'ms' as const,
        higherIsBetter: false, // Lower is better
      },
      {
        label: 'Total Tokens',
        noMemory: noMemoryMetrics.totalTokensUsed,
        withKG: withKGMetrics.totalTokensUsed,
        format: 'number' as const,
        higherIsBetter: false, // Lower is better
      },
    ];

    if (compact) {
      return (
        <Card ref={ref} className={className} {...props}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Badge variant="error" size="sm">
                No Memory
              </Badge>
              <span className="text-sm text-gray-500 dark:text-gray-400">vs</span>
              <Badge variant="success" size="sm">
                With KG
              </Badge>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {(noMemoryMetrics.accuracyRate * 100).toFixed(0)}%
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Accuracy</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {(withKGMetrics.accuracyRate * 100).toFixed(0)}%
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Accuracy</div>
            </div>
          </div>
        </Card>
      );
    }

    return (
      <Card ref={ref} padding="none" className={className} {...props}>
        <CardHeader className="px-4 pt-4">
          <div className="flex items-center justify-between">
            <CardTitle>Metrics Comparison</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="error" size="sm">
                No Memory
              </Badge>
              <span className="text-gray-400 dark:text-gray-500">vs</span>
              <Badge variant="success" size="sm">
                With KG
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          {/* Header row */}
          <div className="flex items-center py-2 border-b-2 border-gray-200 dark:border-gray-600 mb-2">
            <span className="flex-1 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Metric</span>
            <div className="flex items-center gap-4">
              <span className="w-20 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase text-right">No Memory</span>
              <span className="w-20 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase text-right">With KG</span>
              {showDifference && (
                <span className="w-16 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase text-right">Diff</span>
              )}
            </div>
          </div>
          {/* Data rows */}
          {metrics.map((metric) => (
            <MetricRow
              key={metric.label}
              label={metric.label}
              noMemoryValue={metric.noMemory}
              withKGValue={metric.withKG}
              format={metric.format}
              higherIsBetter={metric.higherIsBetter}
              showDifference={showDifference}
            />
          ))}
        </CardContent>
      </Card>
    );
  }
);

MetricsComparison.displayName = 'MetricsComparison';
