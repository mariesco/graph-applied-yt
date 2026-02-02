'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Button } from '@/components/ui';
import type { SimulationStatus } from '@/lib/types';

export interface SimulationControlsProps extends HTMLAttributes<HTMLDivElement> {
  /** Current simulation status */
  status: SimulationStatus;
  /** Current day number (1-indexed) */
  currentDay: number;
  /** Total number of days */
  totalDays: number;
  /** Current message index within day (0-indexed) */
  currentMessageIndex: number;
  /** Total messages for current day */
  totalMessagesInDay: number;
  /** Overall progress percentage (0-100) */
  progressPercent: number;
  /** Current playback speed multiplier */
  speed: number;
  /** Whether controls are disabled */
  disabled?: boolean;
  /** Callback when play is pressed */
  onPlay?: () => void;
  /** Callback when pause is pressed */
  onPause?: () => void;
  /** Callback when step forward is pressed */
  onStepForward?: () => void;
  /** Callback when step backward is pressed */
  onStepBackward?: () => void;
  /** Callback when reset is pressed */
  onReset?: () => void;
  /** Callback when skip to next day is pressed */
  onSkipDay?: () => void;
  /** Callback when speed changes */
  onSpeedChange?: (speed: number) => void;
  /** Compact mode for smaller displays */
  compact?: boolean;
}

// Control button icons as SVG
const PlayIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
    <path
      fillRule="evenodd"
      d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
      clipRule="evenodd"
    />
  </svg>
);

const PauseIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
    <path
      fillRule="evenodd"
      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z"
      clipRule="evenodd"
    />
  </svg>
);

const StepBackIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
    <path d="M8.445 14.832A1 1 0 0010 14v-2.798l5.445 3.63A1 1 0 0017 14V6a1 1 0 00-1.555-.832L10 8.798V6a1 1 0 00-1.555-.832l-6 4a1 1 0 000 1.664l6 4z" />
  </svg>
);

const StepForwardIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
    <path d="M4.555 5.168A1 1 0 003 6v8a1 1 0 001.555.832L10 11.202V14a1 1 0 001.555.832l6-4a1 1 0 000-1.664l-6-4A1 1 0 0010 6v2.798L4.555 5.168z" />
  </svg>
);

const ResetIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
    <path
      fillRule="evenodd"
      d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"
      clipRule="evenodd"
    />
  </svg>
);

const SkipDayIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
    <path d="M4.555 5.168A1 1 0 003 6v8a1 1 0 001.555.832L10 11.202V14a1 1 0 001.555.832l6-4a1 1 0 000-1.664l-6-4A1 1 0 0010 6v2.798L4.555 5.168z" />
    <path d="M17 6a1 1 0 011 1v6a1 1 0 11-2 0V7a1 1 0 011-1z" />
  </svg>
);

export const SimulationControls = forwardRef<HTMLDivElement, SimulationControlsProps>(
  (
    {
      status,
      currentDay,
      totalDays,
      currentMessageIndex,
      totalMessagesInDay,
      progressPercent,
      speed,
      disabled = false,
      onPlay,
      onPause,
      onStepForward,
      onStepBackward,
      onReset,
      onSkipDay,
      onSpeedChange,
      compact = false,
      className = '',
      ...props
    },
    ref
  ) => {
    const isPlaying = status === 'playing';
    const isCompleted = status === 'completed';
    const canStepBack = currentDay > 1 || currentMessageIndex > 0;
    const canStepForward = !isCompleted;
    const canSkipDay = currentDay < totalDays;

    const speedOptions = [0.5, 1, 1.5, 2, 3];

    const handlePlayPause = () => {
      if (isPlaying) {
        onPause?.();
      } else {
        onPlay?.();
      }
    };

    const buttonSize = compact ? 'sm' : 'md';

    return (
      <div
        ref={ref}
        className={`bg-white border-t border-gray-200 ${compact ? 'p-2' : 'p-4'} ${className}`}
        {...props}
      >
        {/* Progress info */}
        <div className={`flex items-center justify-between ${compact ? 'mb-2' : 'mb-3'}`}>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span className="font-medium">
              Day {currentDay}/{totalDays}
            </span>
            <span className="text-gray-400">|</span>
            <span>
              Message {currentMessageIndex + 1}/{totalMessagesInDay}
            </span>
          </div>
          <div className="text-sm text-gray-500">{Math.round(progressPercent)}% complete</div>
        </div>

        {/* Progress bar */}
        <div className={`w-full bg-gray-200 rounded-full h-2 ${compact ? 'mb-2' : 'mb-4'}`}>
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Control buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Reset */}
            <Button
              variant="outline"
              size={buttonSize}
              onClick={onReset}
              disabled={disabled || status === 'idle'}
              title="Reset simulation"
            >
              <ResetIcon />
              {!compact && <span className="ml-2">Reset</span>}
            </Button>

            {/* Step backward */}
            <Button
              variant="outline"
              size={buttonSize}
              onClick={onStepBackward}
              disabled={disabled || !canStepBack}
              title="Previous message"
            >
              <StepBackIcon />
            </Button>

            {/* Play/Pause */}
            <Button
              variant="primary"
              size={buttonSize}
              onClick={handlePlayPause}
              disabled={disabled || isCompleted}
              title={isPlaying ? 'Pause' : 'Play'}
              className="min-w-[100px]"
            >
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
              <span className="ml-2">{isPlaying ? 'Pause' : 'Play'}</span>
            </Button>

            {/* Step forward */}
            <Button
              variant="outline"
              size={buttonSize}
              onClick={onStepForward}
              disabled={disabled || !canStepForward}
              title="Next message"
            >
              <StepForwardIcon />
            </Button>

            {/* Skip to next day */}
            <Button
              variant="outline"
              size={buttonSize}
              onClick={onSkipDay}
              disabled={disabled || !canSkipDay}
              title="Skip to next day"
            >
              <SkipDayIcon />
              {!compact && <span className="ml-2">Skip Day</span>}
            </Button>
          </div>

          {/* Speed control */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Speed:</span>
            <div className="flex items-center gap-1">
              {speedOptions.map((s) => (
                <button
                  key={s}
                  onClick={() => onSpeedChange?.(s)}
                  disabled={disabled}
                  className={`px-2 py-1 text-sm rounded transition-colors ${
                    speed === s
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Status indicator */}
        {isCompleted && (
          <div className="mt-3 text-center text-sm text-green-600 font-medium">
            Simulation complete! Click Reset to start over.
          </div>
        )}
      </div>
    );
  }
);

SimulationControls.displayName = 'SimulationControls';
