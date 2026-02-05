'use client';

import { forwardRef, useState, type HTMLAttributes } from 'react';
import { Badge } from '@/components/ui';
import type { Dataset } from '@/lib/types';

export interface DatasetSelectorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  datasets: Dataset[];
  selectedDatasetId: string;
  onChange: (datasetId: string) => void;
  onReset?: () => Promise<void>;
  isLoading?: boolean;
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const sizeStyles = {
  sm: {
    select: 'px-3 py-1.5 text-sm',
    details: 'text-xs',
    container: 'gap-2',
  },
  md: {
    select: 'px-4 py-2 text-base',
    details: 'text-sm',
    container: 'gap-3',
  },
  lg: {
    select: 'px-4 py-3 text-lg',
    details: 'text-base',
    container: 'gap-4',
  },
};

export const DatasetSelector = forwardRef<HTMLDivElement, DatasetSelectorProps>(
  (
    {
      datasets,
      selectedDatasetId,
      onChange,
      onReset,
      isLoading = false,
      showDetails = true,
      size = 'md',
      className = '',
      ...props
    },
    ref
  ) => {
    const [isResetting, setIsResetting] = useState(false);
    const styles = sizeStyles[size];

    const selectedDataset = datasets.find((d) => d.id === selectedDatasetId);

    const handleChange = async (newDatasetId: string) => {
      if (newDatasetId === selectedDatasetId) return;

      if (onReset) {
        setIsResetting(true);
        try {
          await onReset();
        } finally {
          setIsResetting(false);
        }
      }
      onChange(newDatasetId);
    };

    const disabled = isLoading || isResetting;

    return (
      <div ref={ref} className={`flex flex-col ${styles.container} ${className}`} {...props}>
        {/* Dataset Dropdown */}
        <div className="relative">
          <select
            value={selectedDatasetId}
            onChange={(e) => handleChange(e.target.value)}
            disabled={disabled}
            className={`
              block w-full rounded-lg border bg-blue-900
              border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500
              transition-colors focus:outline-none focus:ring-offset-0
              appearance-none cursor-pointer
              disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500
              pr-10 ${styles.select}
            `}
            aria-label="Select dataset"
          >
            {datasets.map((dataset) => (
              <option key={dataset.id} value={dataset.id}>
                {dataset.name}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            {disabled ? (
              <LoadingSpinner className="h-4 w-4 text-gray-400" />
            ) : (
              <ChevronDownIcon className="h-5 w-5 text-gray-400" />
            )}
          </div>
        </div>

        {/* Dataset Details */}
        {showDetails && selectedDataset && (
          <div className={`${styles.details} text-gray-600`}>
            {/* Description */}
            <p className="mb-2">{selectedDataset.description}</p>

            {/* Stats */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge size="sm" variant="info">
                {selectedDataset.days.length} days
              </Badge>
              <Badge size="sm" variant="default">
                {selectedDataset.totalMessages} messages
              </Badge>
              {selectedDataset.persona && (
                <Badge size="sm" variant="success">
                  {selectedDataset.persona.name} - {selectedDataset.persona.occupation}
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Loading Indicator for Reset */}
        {isResetting && (
          <div className={`flex items-center gap-2 ${styles.details} text-blue-600`}>
            <LoadingSpinner className="h-3 w-3" />
            <span>Resetting state...</span>
          </div>
        )}
      </div>
    );
  }
);

DatasetSelector.displayName = 'DatasetSelector';

// Helper Icons
function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function LoadingSpinner({ className }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}
