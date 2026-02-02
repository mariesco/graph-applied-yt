'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Select } from '@/components/ui';
import type { Dataset, HealthStatus } from '@/lib/types';

export interface DemoHeaderProps extends HTMLAttributes<HTMLDivElement> {
  datasets: Pick<Dataset, 'id' | 'name' | 'description'>[];
  selectedDatasetId: string;
  onDatasetChange: (datasetId: string) => void;
  systemStatus?: HealthStatus;
  onSettingsClick?: () => void;
  isLoading?: boolean;
}

const statusColors: Record<HealthStatus, string> = {
  healthy: 'bg-green-500',
  degraded: 'bg-yellow-500',
  unhealthy: 'bg-red-500',
};

const statusLabels: Record<HealthStatus, string> = {
  healthy: 'Connected',
  degraded: 'Degraded',
  unhealthy: 'Disconnected',
};

export const DemoHeader = forwardRef<HTMLDivElement, DemoHeaderProps>(
  (
    {
      datasets,
      selectedDatasetId,
      onDatasetChange,
      systemStatus = 'healthy',
      onSettingsClick,
      isLoading = false,
      className = '',
      ...props
    },
    ref
  ) => {
    const datasetOptions = datasets.map((d) => ({
      value: d.id,
      label: d.name,
    }));

    return (
      <header
        ref={ref}
        className={`
          flex items-center justify-between
          px-4 py-3 bg-white border-b border-gray-200
          ${className}
        `}
        {...props}
      >
        {/* Left: Logo and Title */}
        <div className="flex items-center gap-3">
          <div className="text-2xl">🧠</div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              Memory Agent Comparison
            </h1>
            <p className="text-xs text-gray-500">
              Comparing agents with and without Knowledge Graph memory
            </p>
          </div>
        </div>

        {/* Center: Dataset Selector */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label
              htmlFor="dataset-selector"
              className="text-sm font-medium text-gray-600"
            >
              Dataset:
            </label>
            <Select
              id="dataset-selector"
              options={datasetOptions}
              value={selectedDatasetId}
              onChange={(e) => onDatasetChange(e.target.value)}
              disabled={isLoading}
              className="w-48"
            />
          </div>
        </div>

        {/* Right: Status and Settings */}
        <div className="flex items-center gap-4">
          {/* System Status */}
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${statusColors[systemStatus]}`}
            />
            <span className="text-sm text-gray-600">
              {statusLabels[systemStatus]}
            </span>
          </div>

          {/* Settings Button */}
          {onSettingsClick && (
            <button
              onClick={onSettingsClick}
              className="
                p-2 text-gray-500 hover:text-gray-700
                hover:bg-gray-100 rounded-lg
                transition-colors
              "
              aria-label="Settings"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </button>
          )}
        </div>
      </header>
    );
  }
);

DemoHeader.displayName = 'DemoHeader';
