'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';

export interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: string;
  showValue?: boolean;
  size?: 'sm' | 'md' | 'lg';
  valueFormatter?: (value: number) => string;
}

const sizeStyles: Record<string, string> = {
  sm: 'h-1',
  md: 'h-2',
  lg: 'h-3',
};

const thumbSizeStyles: Record<string, string> = {
  sm: '[&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3',
  md: '[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4',
  lg: '[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5',
};

export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  (
    {
      label,
      showValue = false,
      size = 'md',
      valueFormatter = (v) => String(v),
      className = '',
      value,
      ...props
    },
    ref
  ) => {
    const baseStyles = `w-full bg-gray-200 rounded-lg appearance-none cursor-pointer
      [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full
      [&::-webkit-slider-thumb]:bg-blue-600 [&::-webkit-slider-thumb]:cursor-pointer
      [&::-webkit-slider-thumb]:hover:bg-blue-700 [&::-webkit-slider-thumb]:transition-colors
      [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-blue-600
      [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer
      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
      disabled:opacity-50 disabled:cursor-not-allowed`;

    return (
      <div className={`flex flex-col gap-2 ${className}`}>
        {(label || showValue) && (
          <div className="flex justify-between items-center">
            {label && <span className="text-sm font-medium text-gray-700">{label}</span>}
            {showValue && (
              <span className="text-sm text-gray-500">
                {valueFormatter(Number(value ?? props.defaultValue ?? 0))}
              </span>
            )}
          </div>
        )}
        <input
          ref={ref}
          type="range"
          value={value}
          className={`${baseStyles} ${sizeStyles[size]} ${thumbSizeStyles[size]}`}
          {...props}
        />
      </div>
    );
  }
);

Slider.displayName = 'Slider';
