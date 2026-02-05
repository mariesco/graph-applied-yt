'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@/components/ui';
import type { EvaluationMetrics, QuestionCategory, QuestionDifficulty } from '@/lib/types';

export interface ComparisonChartProps extends HTMLAttributes<HTMLDivElement> {
  noMemoryMetrics: EvaluationMetrics | null;
  withKGMetrics: EvaluationMetrics | null;
  type?: 'bar' | 'grouped';
  showLegend?: boolean;
}

interface BarData {
  label: string;
  noMemory: number;
  withKG: number;
  maxValue: number;
}

const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  personal: 'Personal',
  relationships: 'Relationships',
  projects: 'Projects',
  preferences: 'Preferences',
  context: 'Context',
  complex: 'Complex',
  temporal: 'Temporal',
  technical: 'Technical',
};

const DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

const GroupedBar = ({
  label,
  noMemory,
  withKG,
  maxValue,
}: BarData) => {
  const noMemoryPercent = (noMemory / maxValue) * 100;
  const withKGPercent = (withKG / maxValue) * 100;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{label}</span>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-red-600 dark:text-red-400">{(noMemory * 100).toFixed(0)}%</span>
          <span className="text-gray-400 dark:text-gray-500">/</span>
          <span className="text-green-600 dark:text-green-400">{(withKG * 100).toFixed(0)}%</span>
        </div>
      </div>
      <div className="flex gap-1">
        {/* No Memory bar */}
        <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
          <div
            className="h-full bg-red-500 rounded-full transition-all duration-500"
            style={{ width: `${noMemoryPercent}%` }}
          />
        </div>
        {/* With KG bar */}
        <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{ width: `${withKGPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};

const VerticalGroupedBars = ({ data }: { data: BarData[] }) => {
  const maxValue = Math.max(...data.flatMap((d) => [d.noMemory, d.withKG]), 0.01);
  const heightPx = 160;

  return (
    <div className="flex items-end justify-around gap-2" style={{ height: heightPx }}>
      {data.map((item) => {
        const noMemoryHeight = (item.noMemory / maxValue) * 100;
        const withKGHeight = (item.withKG / maxValue) * 100;

        return (
          <div key={item.label} className="flex flex-col items-center gap-1 flex-1 h-full">
            <div className="flex-1 flex items-end justify-center gap-1 w-full">
              <div
                className="w-5 bg-red-500 rounded-t transition-all duration-500"
                style={{ height: `${noMemoryHeight}%`, minHeight: item.noMemory > 0 ? 4 : 0 }}
                title={`No Memory: ${(item.noMemory * 100).toFixed(1)}%`}
              />
              <div
                className="w-5 bg-green-500 rounded-t transition-all duration-500"
                style={{ height: `${withKGHeight}%`, minHeight: item.withKG > 0 ? 4 : 0 }}
                title={`With KG: ${(item.withKG * 100).toFixed(1)}%`}
              />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400 text-center truncate max-w-full" title={item.label}>
              {item.label.slice(0, 3)}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const Legend = () => (
  <div className="flex items-center justify-center gap-4 mt-4">
    <div className="flex items-center gap-1">
      <div className="w-3 h-3 rounded bg-red-500" />
      <span className="text-xs text-gray-600 dark:text-gray-400">No Memory</span>
    </div>
    <div className="flex items-center gap-1">
      <div className="w-3 h-3 rounded bg-green-500" />
      <span className="text-xs text-gray-600 dark:text-gray-400">With KG</span>
    </div>
  </div>
);

export const ComparisonChart = forwardRef<HTMLDivElement, ComparisonChartProps>(
  ({ noMemoryMetrics, withKGMetrics, type = 'grouped', showLegend = true, className = '', ...props }, ref) => {
    const hasData = noMemoryMetrics && withKGMetrics;

    if (!hasData) {
      return (
        <Card ref={ref} className={className} {...props}>
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <p className="text-sm">No data available</p>
          </div>
        </Card>
      );
    }

    // Get category data
    const categoryData: BarData[] = Object.entries(CATEGORY_LABELS)
      .map(([key, label]) => {
        const category = key as QuestionCategory;
        return {
          label,
          noMemory: noMemoryMetrics.byCategory[category]?.accuracy ?? 0,
          withKG: withKGMetrics.byCategory[category]?.accuracy ?? 0,
          maxValue: 1,
        };
      })
      .filter((d) => d.noMemory > 0 || d.withKG > 0);

    // Get difficulty data
    const difficultyData: BarData[] = Object.entries(DIFFICULTY_LABELS).map(([key, label]) => {
      const difficulty = key as QuestionDifficulty;
      return {
        label,
        noMemory: noMemoryMetrics.byDifficulty[difficulty]?.accuracy ?? 0,
        withKG: withKGMetrics.byDifficulty[difficulty]?.accuracy ?? 0,
        maxValue: 1,
      };
    });

    // Core metrics data
    const coreMetrics: BarData[] = [
      {
        label: 'Memory',
        noMemory: noMemoryMetrics.accuracyRate,
        withKG: withKGMetrics.accuracyRate,
        maxValue: 1,
      },
      {
        label: 'Quality',
        noMemory: noMemoryMetrics.responseQuality / 10,
        withKG: withKGMetrics.responseQuality / 10,
        maxValue: 1,
      },
      {
        label: 'Precision',
        noMemory: noMemoryMetrics.averagePrecision / 10,
        withKG: withKGMetrics.averagePrecision / 10,
        maxValue: 1,
      },
      {
        label: 'Complete',
        noMemory: noMemoryMetrics.averageCompleteness / 10,
        withKG: withKGMetrics.averageCompleteness / 10,
        maxValue: 1,
      },
      {
        label: 'Relevance',
        noMemory: noMemoryMetrics.averageRelevance / 10,
        withKG: withKGMetrics.averageRelevance / 10,
        maxValue: 1,
      },
    ];

    if (type === 'bar') {
      return (
        <Card ref={ref} padding="none" className={className} {...props}>
          <CardHeader className="px-4 pt-4">
            <CardTitle>Performance Comparison</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            {coreMetrics.map((metric) => (
              <GroupedBar key={metric.label} {...metric} />
            ))}
            {showLegend && <Legend />}
          </CardContent>
        </Card>
      );
    }

    // Grouped type - show multiple chart sections
    return (
      <div ref={ref} className={`space-y-4 ${className}`} {...props}>
        {/* Core Metrics Chart */}
        <Card padding="none">
          <CardHeader className="px-4 pt-4">
            <div className="flex items-center justify-between">
              <CardTitle>Core Metrics</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="error" size="sm">No Memory</Badge>
                <Badge variant="success" size="sm">With KG</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <VerticalGroupedBars data={coreMetrics} />
          </CardContent>
        </Card>

        {/* By Category Chart */}
        {categoryData.length > 0 && (
          <Card padding="none">
            <CardHeader className="px-4 pt-4">
              <CardTitle>Accuracy by Category</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-3">
              {categoryData.map((data) => (
                <GroupedBar key={data.label} {...data} />
              ))}
            </CardContent>
          </Card>
        )}

        {/* By Difficulty Chart */}
        <Card padding="none">
          <CardHeader className="px-4 pt-4">
            <CardTitle>Accuracy by Difficulty</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <VerticalGroupedBars data={difficultyData} />
            {showLegend && <Legend />}
          </CardContent>
        </Card>
      </div>
    );
  }
);

ComparisonChart.displayName = 'ComparisonChart';
