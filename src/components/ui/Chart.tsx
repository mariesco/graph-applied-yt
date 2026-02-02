'use client';

import { forwardRef, type HTMLAttributes } from 'react';

// Simple bar chart component for the metrics dashboard
// For more complex charts, consider using recharts or chart.js

export interface BarChartData {
  label: string;
  value: number;
  color?: string;
}

export interface BarChartProps extends HTMLAttributes<HTMLDivElement> {
  data: BarChartData[];
  maxValue?: number;
  height?: number;
  showValues?: boolean;
  valueFormatter?: (value: number) => string;
  orientation?: 'horizontal' | 'vertical';
}

const defaultColors = [
  'bg-blue-500',
  'bg-green-500',
  'bg-yellow-500',
  'bg-red-500',
  'bg-purple-500',
  'bg-pink-500',
  'bg-indigo-500',
  'bg-cyan-500',
];

export const BarChart = forwardRef<HTMLDivElement, BarChartProps>(
  (
    {
      data,
      maxValue,
      height = 200,
      showValues = true,
      valueFormatter = (v) => String(v),
      orientation = 'vertical',
      className = '',
      ...props
    },
    ref
  ) => {
    const max = maxValue ?? Math.max(...data.map((d) => d.value), 1);

    if (orientation === 'horizontal') {
      return (
        <div ref={ref} className={`flex flex-col gap-3 ${className}`} {...props}>
          {data.map((item, index) => (
            <div key={item.label} className="flex items-center gap-3">
              <span className="text-sm text-gray-600 w-24 truncate">{item.label}</span>
              <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${item.color || defaultColors[index % defaultColors.length]}`}
                  style={{ width: `${(item.value / max) * 100}%` }}
                />
              </div>
              {showValues && (
                <span className="text-sm font-medium text-gray-700 w-12 text-right">
                  {valueFormatter(item.value)}
                </span>
              )}
            </div>
          ))}
        </div>
      );
    }

    // Vertical orientation
    return (
      <div
        ref={ref}
        className={`flex items-end justify-around gap-2 ${className}`}
        style={{ height }}
        {...props}
      >
        {data.map((item, index) => {
          const barHeight = (item.value / max) * 100;
          return (
            <div
              key={item.label}
              className="flex flex-col items-center gap-1 flex-1"
            >
              {showValues && (
                <span className="text-xs font-medium text-gray-600">
                  {valueFormatter(item.value)}
                </span>
              )}
              <div
                className={`w-full max-w-12 rounded-t transition-all duration-500 ${item.color || defaultColors[index % defaultColors.length]}`}
                style={{ height: `${barHeight}%`, minHeight: item.value > 0 ? 4 : 0 }}
              />
              <span className="text-xs text-gray-500 truncate max-w-full text-center">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    );
  }
);

BarChart.displayName = 'BarChart';

// Simple comparison chart for A vs B scenarios
export interface ComparisonChartProps extends HTMLAttributes<HTMLDivElement> {
  labelA: string;
  labelB: string;
  valueA: number;
  valueB: number;
  colorA?: string;
  colorB?: string;
  valueFormatter?: (value: number) => string;
  metric: string;
}

export const ComparisonChart = forwardRef<HTMLDivElement, ComparisonChartProps>(
  (
    {
      labelA,
      labelB,
      valueA,
      valueB,
      colorA = 'bg-red-500',
      colorB = 'bg-green-500',
      valueFormatter = (v) => String(v),
      metric,
      className = '',
      ...props
    },
    ref
  ) => {
    const max = Math.max(valueA, valueB, 1);
    const percentA = (valueA / max) * 100;
    const percentB = (valueB / max) * 100;

    return (
      <div ref={ref} className={`p-4 bg-white rounded-lg border border-gray-200 ${className}`} {...props}>
        <h4 className="text-sm font-medium text-gray-700 mb-4">{metric}</h4>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 w-32 truncate">{labelA}</span>
            <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 flex items-center justify-end pr-2 ${colorA}`}
                style={{ width: `${percentA}%`, minWidth: valueA > 0 ? 40 : 0 }}
              >
                <span className="text-xs font-medium text-white">{valueFormatter(valueA)}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 w-32 truncate">{labelB}</span>
            <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 flex items-center justify-end pr-2 ${colorB}`}
                style={{ width: `${percentB}%`, minWidth: valueB > 0 ? 40 : 0 }}
              >
                <span className="text-xs font-medium text-white">{valueFormatter(valueB)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

ComparisonChart.displayName = 'ComparisonChart';

// Score display component for evaluation metrics
export interface ScoreDisplayProps extends HTMLAttributes<HTMLDivElement> {
  score: number;
  maxScore?: number;
  label: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ScoreDisplay = forwardRef<HTMLDivElement, ScoreDisplayProps>(
  ({ score, maxScore = 10, label, size = 'md', className = '', ...props }, ref) => {
    const percentage = (score / maxScore) * 100;

    const getColor = (pct: number) => {
      if (pct >= 80) return 'text-green-600';
      if (pct >= 60) return 'text-yellow-600';
      if (pct >= 40) return 'text-orange-600';
      return 'text-red-600';
    };

    const sizeStyles = {
      sm: { text: 'text-2xl', label: 'text-xs' },
      md: { text: 'text-4xl', label: 'text-sm' },
      lg: { text: 'text-6xl', label: 'text-base' },
    };

    return (
      <div ref={ref} className={`text-center ${className}`} {...props}>
        <div className={`font-bold ${sizeStyles[size].text} ${getColor(percentage)}`}>
          {score.toFixed(1)}
          <span className="text-gray-400 text-lg">/{maxScore}</span>
        </div>
        <div className={`text-gray-500 ${sizeStyles[size].label} mt-1`}>{label}</div>
      </div>
    );
  }
);

ScoreDisplay.displayName = 'ScoreDisplay';
