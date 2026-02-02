'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Badge } from '@/components/ui';

export interface DayIndicatorProps extends HTMLAttributes<HTMLDivElement> {
  /** Current day number (1-indexed) */
  currentDay: number;
  /** Total number of days */
  totalDays: number;
  /** Label for the current day (e.g., "Monday", "Day 1") */
  dayLabel?: string;
  /** Show as a badge-style indicator */
  variant?: 'badge' | 'text' | 'card';
  /** Size of the indicator */
  size?: 'sm' | 'md' | 'lg';
  /** Whether to show the total days */
  showTotal?: boolean;
}

const sizeStyles = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

const cardPaddingStyles = {
  sm: 'px-2 py-1',
  md: 'px-3 py-2',
  lg: 'px-4 py-3',
};

export const DayIndicator = forwardRef<HTMLDivElement, DayIndicatorProps>(
  (
    {
      currentDay,
      totalDays,
      dayLabel,
      variant = 'text',
      size = 'md',
      showTotal = true,
      className = '',
      ...props
    },
    ref
  ) => {
    const dayText = showTotal ? `Day ${currentDay}/${totalDays}` : `Day ${currentDay}`;

    if (variant === 'badge') {
      return (
        <div ref={ref} className={`flex items-center gap-2 ${className}`} {...props}>
          <Badge variant="info" size={size}>
            {dayText}
          </Badge>
          {dayLabel && <span className={`text-gray-600 ${sizeStyles[size]}`}>{dayLabel}</span>}
        </div>
      );
    }

    if (variant === 'card') {
      return (
        <div
          ref={ref}
          className={`bg-white border border-gray-200 rounded-lg shadow-sm ${cardPaddingStyles[size]} ${className}`}
          {...props}
        >
          <div className="flex items-center gap-3">
            {/* Day number circle */}
            <div
              className={`flex items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold ${
                size === 'sm'
                  ? 'w-8 h-8 text-sm'
                  : size === 'md'
                    ? 'w-10 h-10 text-base'
                    : 'w-12 h-12 text-lg'
              }`}
            >
              {currentDay}
            </div>
            <div className="flex flex-col">
              {dayLabel && (
                <span className={`font-medium text-gray-900 ${sizeStyles[size]}`}>{dayLabel}</span>
              )}
              <span className={`text-gray-500 ${sizeStyles[size]}`}>
                {showTotal ? `of ${totalDays} days` : 'Current day'}
              </span>
            </div>
          </div>
        </div>
      );
    }

    // Default: text variant
    return (
      <div ref={ref} className={`flex items-center gap-2 ${sizeStyles[size]} ${className}`} {...props}>
        <span className="font-semibold text-gray-900">{dayText}</span>
        {dayLabel && (
          <>
            <span className="text-gray-400">-</span>
            <span className="text-gray-600">{dayLabel}</span>
          </>
        )}
      </div>
    );
  }
);

DayIndicator.displayName = 'DayIndicator';
