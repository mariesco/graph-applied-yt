'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Slider } from '@/components/ui';

export interface SpeedControlProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Current speed multiplier */
  value: number;
  /** Minimum speed */
  min?: number;
  /** Maximum speed */
  max?: number;
  /** Step increment */
  step?: number;
  /** Preset speed options to show as buttons */
  presets?: number[];
  /** Whether to show the slider */
  showSlider?: boolean;
  /** Whether to show preset buttons */
  showPresets?: boolean;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Disabled state */
  disabled?: boolean;
  /** Callback when speed changes */
  onChange?: (speed: number) => void;
}

const sizeStyles = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

const buttonSizeStyles = {
  sm: 'px-1.5 py-0.5 text-xs',
  md: 'px-2 py-1 text-sm',
  lg: 'px-3 py-1.5 text-base',
};

export const SpeedControl = forwardRef<HTMLDivElement, SpeedControlProps>(
  (
    {
      value,
      min = 0.25,
      max = 4,
      step = 0.25,
      presets = [0.5, 1, 1.5, 2, 3],
      showSlider = true,
      showPresets = true,
      size = 'md',
      disabled = false,
      onChange,
      className = '',
      ...props
    },
    ref
  ) => {
    const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseFloat(e.target.value);
      onChange?.(newValue);
    };

    const handlePresetClick = (presetValue: number) => {
      onChange?.(presetValue);
    };

    const formatSpeed = (speed: number) => `${speed}x`;

    return (
      <div ref={ref} className={`flex items-center gap-3 ${className}`} {...props}>
        <span className={`text-gray-600 font-medium whitespace-nowrap ${sizeStyles[size]}`}>
          Speed:
        </span>

        {showSlider && (
          <div className="flex-1 min-w-[100px] max-w-[200px]">
            <Slider
              value={value}
              min={min}
              max={max}
              step={step}
              onChange={handleSliderChange}
              disabled={disabled}
              showValue
              valueFormatter={formatSpeed}
              size={size}
            />
          </div>
        )}

        {showPresets && (
          <div className="flex items-center gap-1">
            {presets.map((preset) => (
              <button
                key={preset}
                onClick={() => handlePresetClick(preset)}
                disabled={disabled}
                className={`rounded transition-colors ${buttonSizeStyles[size]} ${
                  value === preset
                    ? 'bg-blue-600 text-white font-medium'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {formatSpeed(preset)}
              </button>
            ))}
          </div>
        )}

        {!showSlider && !showPresets && (
          <span className={`font-semibold text-blue-600 ${sizeStyles[size]}`}>
            {formatSpeed(value)}
          </span>
        )}
      </div>
    );
  }
);

SpeedControl.displayName = 'SpeedControl';
