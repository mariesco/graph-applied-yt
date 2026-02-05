'use client';

import { forwardRef, useState, useEffect, useCallback, useRef, type HTMLAttributes } from 'react';
import { Badge, Button } from '@/components/ui';

export interface OllamaStatusProps extends HTMLAttributes<HTMLDivElement> {
  showModels?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
  compact?: boolean;
  onStatusChange?: (available: boolean, models: string[]) => void;
}

interface OllamaHealth {
  available: boolean;
  models: string[];
  error?: string;
}

export const OllamaStatus = forwardRef<HTMLDivElement, OllamaStatusProps>(
  (
    {
      showModels = true,
      autoRefresh = false,
      refreshInterval = 30000,
      compact = false,
      onStatusChange,
      className = '',
      ...props
    },
    ref
  ) => {
    const [status, setStatus] = useState<OllamaHealth | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);

    // Use ref to avoid infinite loop with callback dependency
    const onStatusChangeRef = useRef(onStatusChange);
    onStatusChangeRef.current = onStatusChange;

    const checkOllamaStatus = useCallback(async () => {
      setIsLoading(true);
      try {
        const response = await fetch('/api/health');
        if (!response.ok) {
          throw new Error('Health check failed');
        }
        const data = await response.json();

        const health: OllamaHealth = {
          available: data.data?.ollama ?? false,
          models: data.data?.ollamaModels ?? [],
        };

        setStatus(health);
        onStatusChangeRef.current?.(health.available, health.models);
      } catch (error) {
        const health: OllamaHealth = {
          available: false,
          models: [],
          error: error instanceof Error ? error.message : 'Unknown error',
        };
        setStatus(health);
        onStatusChangeRef.current?.(false, []);
      } finally {
        setIsLoading(false);
      }
    }, []);

    useEffect(() => {
      checkOllamaStatus();

      if (autoRefresh && refreshInterval > 0) {
        const interval = setInterval(checkOllamaStatus, refreshInterval);
        return () => clearInterval(interval);
      }
    }, [autoRefresh, refreshInterval, checkOllamaStatus]);

    // Compact mode: just show status badge
    if (compact) {
      return (
        <div ref={ref} className={`inline-flex items-center gap-2 ${className}`} {...props}>
          {isLoading ? (
            <Badge variant="default" dot>Checking Ollama...</Badge>
          ) : status?.available ? (
            <Badge variant="success" dot>Ollama Running</Badge>
          ) : (
            <Badge variant="error" dot>Ollama Offline</Badge>
          )}
        </div>
      );
    }

    // Full mode: show detailed status with models
    return (
      <div ref={ref} className={`rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 ${className}`} {...props}>
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Ollama Icon */}
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-gray-600 dark:text-gray-300"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
              </div>
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">Ollama Status</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Local model inference</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isLoading ? (
                <Badge variant="default" dot>Checking...</Badge>
              ) : status?.available ? (
                <Badge variant="success" dot>Running</Badge>
              ) : (
                <Badge variant="error" dot>Offline</Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={checkOllamaStatus}
                disabled={isLoading}
                title="Refresh status"
              >
                <svg
                  className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </Button>
            </div>
          </div>

          {/* Error message */}
          {status?.error && !status.available && (
            <div className="mt-3 p-3 rounded-md bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
              <p className="font-medium">Connection Error</p>
              <p className="text-xs mt-1">{status.error}</p>
              <p className="text-xs mt-2">
                Make sure Ollama is running: <code className="bg-red-100 dark:bg-red-800 px-1 rounded">ollama serve</code>
              </p>
            </div>
          )}

          {/* Available models */}
          {showModels && status?.available && status.models.length > 0 && (
            <div className="mt-3">
              <button
                className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                <svg
                  className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                {status.models.length} model{status.models.length !== 1 ? 's' : ''} available
              </button>

              {isExpanded && (
                <div className="mt-2 pl-5 space-y-1">
                  {status.models.map((model) => (
                    <div key={model} className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                      <code className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-gray-800 dark:text-gray-200">{model}</code>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* No models warning */}
          {status?.available && status.models.length === 0 && (
            <div className="mt-3 p-3 rounded-md bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-sm">
              <p className="font-medium">No Models Found</p>
              <p className="text-xs mt-1">
                Pull a model: <code className="bg-yellow-100 dark:bg-yellow-800 px-1 rounded">ollama pull llama3.2:8b</code>
              </p>
            </div>
          )}

          {/* Offline help */}
          {!status?.available && !status?.error && !isLoading && (
            <div className="mt-3 p-3 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm">
              <p className="font-medium">Ollama Not Running</p>
              <p className="text-xs mt-1">
                Start Ollama: <code className="bg-gray-200 dark:bg-gray-600 px-1 rounded">ollama serve</code>
              </p>
              <p className="text-xs mt-1">
                Or install from: <a href="https://ollama.ai" className="text-blue-600 dark:text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer">ollama.ai</a>
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }
);

OllamaStatus.displayName = 'OllamaStatus';
