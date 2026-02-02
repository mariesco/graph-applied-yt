'use client';

import { forwardRef, type HTMLAttributes } from 'react';

export interface TokenCounterProps extends HTMLAttributes<HTMLDivElement> {
  tokensUsed: number;
  maxTokens?: number;
  showLabel?: boolean;
  variant?: 'default' | 'compact';
}

export const TokenCounter = forwardRef<HTMLDivElement, TokenCounterProps>(
  (
    {
      tokensUsed,
      maxTokens,
      showLabel = true,
      variant = 'default',
      className = '',
      ...props
    },
    ref
  ) => {
    const percentage = maxTokens ? Math.min((tokensUsed / maxTokens) * 100, 100) : null;

    // Color based on usage
    const getProgressColor = () => {
      if (!percentage) return 'bg-blue-500';
      if (percentage >= 90) return 'bg-red-500';
      if (percentage >= 70) return 'bg-yellow-500';
      return 'bg-blue-500';
    };

    if (variant === 'compact') {
      return (
        <div
          ref={ref}
          className={`inline-flex items-center gap-1 text-xs font-mono ${className}`}
          {...props}
        >
          <span className="text-gray-400">🎯</span>
          <span className="text-gray-700">{tokensUsed.toLocaleString()}</span>
          {maxTokens && (
            <span className="text-gray-400">/ {maxTokens.toLocaleString()}</span>
          )}
        </div>
      );
    }

    return (
      <div ref={ref} className={`${className}`} {...props}>
        {showLabel && (
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500">Tokens Usados</span>
            <span className="text-sm font-mono font-medium text-gray-700">
              {tokensUsed.toLocaleString()}
              {maxTokens && (
                <span className="text-gray-400 text-xs ml-1">
                  / {maxTokens.toLocaleString()}
                </span>
              )}
            </span>
          </div>
        )}
        {maxTokens && (
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full ${getProgressColor()} transition-all duration-300`}
              style={{ width: `${percentage}%` }}
            />
          </div>
        )}
      </div>
    );
  }
);

TokenCounter.displayName = 'TokenCounter';
