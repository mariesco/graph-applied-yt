'use client';

import { forwardRef, useState, type ButtonHTMLAttributes, type HTMLAttributes } from 'react';
import { useRecordingMode, type RecordingModeSettings } from '@/hooks/useRecordingMode';

export type RecordingToggleSize = 'sm' | 'md' | 'lg';

export interface RecordingModeToggleProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  size?: RecordingToggleSize;
  showLabel?: boolean;
  showIndicator?: boolean;
}

const sizeStyles: Record<RecordingToggleSize, { button: string; icon: string; label: string }> = {
  sm: { button: 'p-1.5', icon: 'w-4 h-4', label: 'text-xs' },
  md: { button: 'p-2', icon: 'w-5 h-5', label: 'text-sm' },
  lg: { button: 'p-2.5', icon: 'w-6 h-6', label: 'text-base' },
};

// Video camera icon for recording mode
function VideoIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
  );
}

// Recording indicator dot
function RecordingDot({ isActive, size }: { isActive: boolean; size: RecordingToggleSize }) {
  const dotSizes: Record<RecordingToggleSize, string> = {
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
  };

  return (
    <span
      className={`
        ${dotSizes[size]}
        rounded-full
        ${isActive ? 'bg-red-500 animate-pulse' : 'bg-gray-400'}
        transition-colors
      `}
    />
  );
}

// Simple toggle button that enables/disables recording mode
export const RecordingModeToggle = forwardRef<HTMLButtonElement, RecordingModeToggleProps>(
  ({ size = 'md', showLabel = false, showIndicator = true, className = '', ...props }, ref) => {
    const { isRecording, toggleRecording } = useRecordingMode();

    const baseStyles =
      'inline-flex items-center justify-center gap-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500';

    const colorStyles = isRecording
      ? 'bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700'
      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600';

    return (
      <button
        ref={ref}
        type="button"
        onClick={toggleRecording}
        className={`${baseStyles} ${colorStyles} ${sizeStyles[size].button} ${className}`}
        aria-label={isRecording ? 'Exit recording mode' : 'Enter recording mode'}
        aria-pressed={isRecording}
        title={isRecording ? 'Exit recording mode' : 'Enter recording mode'}
        {...props}
      >
        {showIndicator && <RecordingDot isActive={isRecording} size={size} />}
        <VideoIcon className={sizeStyles[size].icon} />
        {showLabel && (
          <span className={`${sizeStyles[size].label} font-medium`}>
            {isRecording ? 'Recording' : 'REC'}
          </span>
        )}
      </button>
    );
  }
);

RecordingModeToggle.displayName = 'RecordingModeToggle';

// Settings panel for recording mode customization
export interface RecordingSettingsPanelProps extends HTMLAttributes<HTMLDivElement> {
  compact?: boolean;
}

export const RecordingSettingsPanel = forwardRef<HTMLDivElement, RecordingSettingsPanelProps>(
  ({ compact = false, className = '', ...props }, ref) => {
    const { isRecording, settings, updateSettings, resetSettings, setIsRecording } = useRecordingMode();
    const [isExpanded, setIsExpanded] = useState(false);

    const settingLabels: Record<keyof RecordingModeSettings, { label: string; description: string }> = {
      largerFonts: {
        label: 'Larger Fonts',
        description: '1.25x font scale for better visibility',
      },
      highContrast: {
        label: 'High Contrast',
        description: 'Increased color contrast for clarity',
      },
      hideNonEssential: {
        label: 'Hide Non-Essential',
        description: 'Hide tooltips, badges, and secondary UI',
      },
      disableHoverEffects: {
        label: 'Disable Hover Effects',
        description: 'Prevent flickering from hover states',
      },
      cleanMode: {
        label: 'Clean Mode',
        description: 'Combines all optimizations for best results',
      },
    };

    if (compact) {
      return (
        <div ref={ref} className={`flex items-center gap-2 ${className}`} {...props}>
          <RecordingModeToggle size="sm" showLabel showIndicator />
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={`
          rounded-lg border
          bg-white dark:bg-gray-800
          border-gray-200 dark:border-gray-700
          ${className}
        `}
        {...props}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <RecordingDot isActive={isRecording} size="md" />
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Recording Mode
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Optimize UI for video capture
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsRecording(!isRecording)}
            className={`
              px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${isRecording
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-blue-600 text-white hover:bg-blue-700'
              }
            `}
          >
            {isRecording ? 'Stop Recording' : 'Start Recording'}
          </button>
        </div>

        {/* Settings */}
        <div className="p-4 space-y-3">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
          >
            <svg
              className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
            Settings
          </button>

          {isExpanded && (
            <div className="space-y-3 pt-2">
              {(Object.keys(settingLabels) as Array<keyof RecordingModeSettings>).map((key) => (
                <label
                  key={key}
                  className="flex items-start gap-3 cursor-pointer group"
                >
                  <input
                    type="checkbox"
                    checked={settings[key]}
                    onChange={(e) => updateSettings({ [key]: e.target.checked })}
                    className="
                      mt-0.5 w-4 h-4 rounded
                      border-gray-300 dark:border-gray-600
                      text-blue-600 focus:ring-blue-500
                      bg-white dark:bg-gray-700
                    "
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {settingLabels[key].label}
                    </span>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {settingLabels[key].description}
                    </p>
                  </div>
                </label>
              ))}

              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={resetSettings}
                  className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  Reset to defaults
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Active mode indicator */}
        {isRecording && (
          <div className="px-4 py-3 bg-red-50 dark:bg-red-900/20 border-t border-red-100 dark:border-red-800">
            <div className="flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              Recording mode active - UI optimized for video capture
            </div>
          </div>
        )}
      </div>
    );
  }
);

RecordingSettingsPanel.displayName = 'RecordingSettingsPanel';
