'use client';

import { forwardRef, useState, type ButtonHTMLAttributes, type HTMLAttributes } from 'react';
import { Button } from '@/components/ui';

export type ExportFormat = 'json' | 'csv';

export interface ExportButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  runId: string;
  format?: ExportFormat;
  includeRawData?: boolean;
  sessionId?: string;
  label?: string;
  onExportStart?: () => void;
  onExportComplete?: (success: boolean) => void;
  onExportError?: (error: Error) => void;
}

const DownloadIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
    />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

export const ExportButton = forwardRef<HTMLButtonElement, ExportButtonProps>(
  (
    {
      runId,
      format = 'json',
      includeRawData = false,
      sessionId,
      label,
      onExportStart,
      onExportComplete,
      onExportError,
      className = '',
      disabled,
      ...props
    },
    ref
  ) => {
    const [isExporting, setIsExporting] = useState(false);

    const handleExport = async () => {
      if (isExporting || !runId) return;

      setIsExporting(true);
      onExportStart?.();

      try {
        // Build query params
        const params = new URLSearchParams({
          runId,
          format,
          includeRawData: String(includeRawData),
        });

        if (sessionId) {
          params.set('sessionId', sessionId);
        }

        const response = await fetch(`/api/evaluation/export?${params.toString()}`);

        if (!response.ok) {
          const error = await response.json().catch(() => ({ error: 'Export failed' }));
          throw new Error(error.error || 'Failed to export evaluation results');
        }

        // Get the filename from Content-Disposition header or generate one
        const disposition = response.headers.get('Content-Disposition');
        let filename = `evaluation_${runId}.${format}`;
        if (disposition) {
          const match = disposition.match(/filename="?([^";\n]+)"?/);
          if (match) {
            filename = match[1];
          }
        }

        // Create blob and download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        onExportComplete?.(true);
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown export error');
        onExportError?.(error);
        onExportComplete?.(false);
        console.error('Export error:', error);
      } finally {
        setIsExporting(false);
      }
    };

    const buttonLabel = label || `Export ${format.toUpperCase()}`;

    return (
      <Button
        ref={ref}
        variant="outline"
        size="sm"
        onClick={handleExport}
        disabled={disabled || isExporting || !runId}
        className={className}
        {...props}
      >
        {isExporting ? <LoadingSpinner /> : <DownloadIcon />}
        <span className="ml-2">{isExporting ? 'Exporting...' : buttonLabel}</span>
      </Button>
    );
  }
);

ExportButton.displayName = 'ExportButton';

// Convenience component for export dropdown with multiple format options
export interface ExportDropdownProps extends HTMLAttributes<HTMLDivElement> {
  runId: string;
  formats?: ExportFormat[];
  includeRawData?: boolean;
  sessionId?: string;
  onExportStart?: () => void;
  onExportComplete?: (success: boolean) => void;
  onExportError?: (error: Error) => void;
}

export const ExportDropdown = forwardRef<HTMLDivElement, ExportDropdownProps>(
  ({ runId, formats = ['json', 'csv'], includeRawData, sessionId, onExportStart, onExportComplete, onExportError, className = '', ...props }, ref) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
      <div ref={ref} className={`relative inline-block ${className}`} {...props}>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          disabled={!runId}
        >
          <DownloadIcon />
          <span className="ml-2">Export</span>
          <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </Button>

        {isOpen && (
          <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
            {/* Dropdown menu */}
            <div className="absolute right-0 mt-1 w-40 bg-white rounded-md shadow-lg border border-gray-200 z-20">
              {formats.map((format) => (
                <button
                  key={format}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 first:rounded-t-md last:rounded-b-md"
                  onClick={() => {
                    setIsOpen(false);
                    // Trigger export
                    const exportBtn = document.createElement('div');
                    const handleClick = async () => {
                      onExportStart?.();
                      try {
                        const params = new URLSearchParams({
                          runId,
                          format,
                          includeRawData: String(includeRawData ?? false),
                        });
                        if (sessionId) params.set('sessionId', sessionId);

                        const response = await fetch(`/api/evaluation/export?${params.toString()}`);
                        if (!response.ok) throw new Error('Export failed');

                        const blob = await response.blob();
                        const url = window.URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = `evaluation_${runId}.${format}`;
                        link.click();
                        window.URL.revokeObjectURL(url);
                        onExportComplete?.(true);
                      } catch (err) {
                        onExportError?.(err instanceof Error ? err : new Error('Export failed'));
                        onExportComplete?.(false);
                      }
                    };
                    handleClick();
                    exportBtn.remove();
                  }}
                >
                  Export as {format.toUpperCase()}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }
);

ExportDropdown.displayName = 'ExportDropdown';
