'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Card } from '@/components/ui';

export interface MetricCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: number;
  maxValue?: number;
  format?: 'percentage' | 'score' | 'number' | 'ms';
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: number;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'success' | 'warning' | 'error';
}

const formatValue = (value: number, format: MetricCardProps['format'], maxValue?: number): string => {
  switch (format) {
    case 'percentage':
      return `${(value * 100).toFixed(1)}%`;
    case 'score':
      return maxValue ? `${value.toFixed(1)}/${maxValue}` : value.toFixed(1);
    case 'ms':
      return `${Math.round(value)}ms`;
    case 'number':
    default:
      return value.toLocaleString();
  }
};

const getColorByVariant = (variant: MetricCardProps['variant'], value: number, maxValue?: number) => {
  if (variant && variant !== 'default') {
    const colors = {
      success: 'text-green-600',
      warning: 'text-yellow-600',
      error: 'text-red-600',
    };
    return colors[variant];
  }

  // Auto-determine based on value percentage
  const percent = maxValue ? (value / maxValue) * 100 : value * 100;
  if (percent >= 70) return 'text-green-600';
  if (percent >= 50) return 'text-yellow-600';
  return 'text-red-600';
};

const sizeStyles = {
  sm: { value: 'text-xl', label: 'text-xs' },
  md: { value: 'text-3xl', label: 'text-sm' },
  lg: { value: 'text-4xl', label: 'text-base' },
};

const TrendIcon = ({ trend }: { trend: 'up' | 'down' | 'neutral' }) => {
  if (trend === 'up') {
    return (
      <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
      </svg>
    );
  }
  if (trend === 'down') {
    return (
      <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
    </svg>
  );
};

export const MetricCard = forwardRef<HTMLDivElement, MetricCardProps>(
  (
    {
      label,
      value,
      maxValue,
      format = 'score',
      trend,
      trendValue,
      size = 'md',
      variant = 'default',
      className = '',
      ...props
    },
    ref
  ) => {
    const colorClass = getColorByVariant(variant, value, maxValue);

    return (
      <Card ref={ref} className={`text-center ${className}`} {...props}>
        <div className={`font-bold ${sizeStyles[size].value} ${colorClass}`}>
          {formatValue(value, format, maxValue)}
        </div>
        <div className={`text-gray-500 ${sizeStyles[size].label} mt-1`}>{label}</div>
        {trend && (
          <div className="flex items-center justify-center gap-1 mt-2">
            <TrendIcon trend={trend} />
            {trendValue !== undefined && (
              <span
                className={`text-xs ${
                  trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-500'
                }`}
              >
                {trendValue > 0 ? '+' : ''}
                {formatValue(trendValue, format)}
              </span>
            )}
          </div>
        )}
      </Card>
    );
  }
);

MetricCard.displayName = 'MetricCard';
