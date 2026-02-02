'use client';

import { forwardRef, type HTMLAttributes } from 'react';

export type TypingIndicatorSize = 'sm' | 'md' | 'lg';
export type TypingIndicatorVariant = 'default' | 'minimal' | 'pulse';

export interface TypingIndicatorProps extends HTMLAttributes<HTMLDivElement> {
  /** Label text to show alongside the indicator */
  label?: string;
  /** Show the label text */
  showLabel?: boolean;
  /** Size of the indicator dots */
  size?: TypingIndicatorSize;
  /** Visual variant of the indicator */
  variant?: TypingIndicatorVariant;
}

const sizeClasses: Record<TypingIndicatorSize, { dot: string; container: string }> = {
  sm: { dot: 'w-1.5 h-1.5', container: 'px-2 py-1.5 gap-0.5' },
  md: { dot: 'w-2 h-2', container: 'px-3 py-2 gap-1' },
  lg: { dot: 'w-2.5 h-2.5', container: 'px-4 py-2.5 gap-1.5' },
};

/**
 * TypingIndicator - Shows an animated indicator when the assistant is typing
 *
 * Variants:
 * - default: Classic bouncing dots animation
 * - minimal: Fading dots animation (less motion)
 * - pulse: Pulsing dots animation
 *
 * @example
 * ```tsx
 * <TypingIndicator />
 * <TypingIndicator label="Claude is thinking..." showLabel />
 * <TypingIndicator variant="pulse" size="lg" />
 * ```
 */
export const TypingIndicator = forwardRef<HTMLDivElement, TypingIndicatorProps>(
  (
    {
      label = 'Assistant is typing',
      showLabel = true,
      size = 'md',
      variant = 'default',
      className = '',
      ...props
    },
    ref
  ) => {
    const { dot: dotSize, container: containerSize } = sizeClasses[size];

    // Animation class based on variant
    const getAnimationClass = (delay: number): string => {
      switch (variant) {
        case 'minimal':
          return 'animate-pulse';
        case 'pulse':
          return 'animate-ping';
        case 'default':
        default:
          return 'animate-bounce';
      }
    };

    // Get animation style for staggered animation
    const getAnimationStyle = (index: number): React.CSSProperties => {
      const delays = [0, 150, 300];
      return {
        animationDelay: `${delays[index]}ms`,
        animationDuration: variant === 'pulse' ? '1s' : '1s',
      };
    };

    return (
      <div
        ref={ref}
        className={`flex items-center gap-2 px-4 py-2 ${className}`}
        role="status"
        aria-label={label}
        {...props}
      >
        <div
          className={`flex items-center bg-gray-100 dark:bg-gray-700 rounded-full ${containerSize}`}
        >
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={`${dotSize} bg-gray-400 dark:bg-gray-500 rounded-full ${getAnimationClass(index)}`}
              style={getAnimationStyle(index)}
              aria-hidden="true"
            />
          ))}
        </div>
        {showLabel && <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>}
      </div>
    );
  }
);

TypingIndicator.displayName = 'TypingIndicator';
