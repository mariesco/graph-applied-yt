'use client';

import { forwardRef, type HTMLAttributes } from 'react';

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  /** Current day number (1-indexed) */
  currentDay: number;
  /** Total number of days */
  totalDays: number;
  /** Current message index within the simulation (0-indexed) */
  currentMessageIndex: number;
  /** Total messages in the entire simulation */
  totalMessages: number;
  /** Whether to show the label above the bar */
  showLabel?: boolean;
  /** Whether to show day markers */
  showDayMarkers?: boolean;
  /** Size of the progress bar */
  size?: 'sm' | 'md' | 'lg';
  /** Messages per day (for day markers) */
  messagesPerDay?: number[];
}

const sizeStyles = {
  sm: 'h-1',
  md: 'h-2',
  lg: 'h-3',
};

export const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(
  (
    {
      currentDay,
      totalDays,
      currentMessageIndex,
      totalMessages,
      showLabel = true,
      showDayMarkers = false,
      size = 'md',
      messagesPerDay = [],
      className = '',
      ...props
    },
    ref
  ) => {
    // Calculate overall progress percentage
    const progressPercent =
      totalMessages > 0 ? Math.min(Math.max((currentMessageIndex / totalMessages) * 100, 0), 100) : 0;

    // Calculate day marker positions if showing markers
    const dayMarkerPositions: number[] = [];
    if (showDayMarkers && messagesPerDay.length > 0) {
      let cumulativeMessages = 0;
      for (let i = 0; i < messagesPerDay.length - 1; i++) {
        cumulativeMessages += messagesPerDay[i];
        dayMarkerPositions.push((cumulativeMessages / totalMessages) * 100);
      }
    }

    return (
      <div ref={ref} className={`w-full ${className}`} {...props}>
        {showLabel && (
          <div className="flex justify-between items-center mb-1 text-sm">
            <span className="text-gray-600">
              Day {currentDay}/{totalDays}
            </span>
            <span className="text-gray-500">
              {Math.round(progressPercent)}% ({currentMessageIndex}/{totalMessages} messages)
            </span>
          </div>
        )}

        <div className="relative">
          {/* Background track */}
          <div className={`w-full bg-gray-200 rounded-full overflow-hidden ${sizeStyles[size]}`}>
            {/* Progress fill */}
            <div
              className={`${sizeStyles[size]} bg-blue-600 rounded-full transition-all duration-300 ease-out`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Day markers */}
          {showDayMarkers && dayMarkerPositions.length > 0 && (
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
              {dayMarkerPositions.map((position, index) => (
                <div
                  key={index}
                  className="absolute top-0 w-0.5 h-full bg-gray-400 opacity-50"
                  style={{ left: `${position}%` }}
                  title={`Day ${index + 2}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Day labels below markers */}
        {showDayMarkers && dayMarkerPositions.length > 0 && (
          <div className="relative mt-1 text-xs text-gray-400">
            <span className="absolute left-0">1</span>
            {dayMarkerPositions.map((position, index) => (
              <span
                key={index}
                className="absolute -translate-x-1/2"
                style={{ left: `${position}%` }}
              >
                {index + 2}
              </span>
            ))}
            <span className="absolute right-0">{totalDays}</span>
          </div>
        )}
      </div>
    );
  }
);

ProgressBar.displayName = 'ProgressBar';
