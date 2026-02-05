'use client';

import { forwardRef, useState, useRef, type HTMLAttributes } from 'react';
import { Badge, Button, Progress } from '@/components/ui';

export interface ModelPullProgressProps extends HTMLAttributes<HTMLDivElement> {
  onPullComplete?: (model: string) => void;
  onPullError?: (model: string, error: string) => void;
}

interface PullProgress {
  status: string;
  completed?: number;
  total?: number;
  percent?: number;
  digest?: string;
  model: string;
  error?: string;
}

type PullState = 'idle' | 'pulling' | 'complete' | 'error';

export const ModelPullProgress = forwardRef<HTMLDivElement, ModelPullProgressProps>(
  ({ onPullComplete, onPullError, className = '', ...props }, ref) => {
    const [modelName, setModelName] = useState('');
    const [pullState, setPullState] = useState<PullState>('idle');
    const [progress, setProgress] = useState<PullProgress | null>(null);
    const [error, setError] = useState<string | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    const formatBytes = (bytes: number): string => {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
    };

    const handlePull = async () => {
      if (!modelName.trim()) return;

      setPullState('pulling');
      setProgress(null);
      setError(null);

      // Create abort controller for cancellation
      abortControllerRef.current = new AbortController();

      try {
        const response = await fetch('/api/ollama/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: modelName.trim() }),
          signal: abortControllerRef.current.signal,
        });

        // Check if model is already available
        if (response.headers.get('Content-Type')?.includes('application/json')) {
          const data = await response.json();
          if (data.data?.status === 'already_available') {
            setPullState('complete');
            setProgress({ status: 'complete', model: modelName, percent: 100 });
            onPullComplete?.(modelName);
            return;
          }
          if (!data.success) {
            throw new Error(data.error || 'Failed to pull model');
          }
        }

        // Handle streaming progress
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No response stream');
        }

        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value);
          const lines = text.split('\n').filter((line) => line.startsWith('data: '));

          for (const line of lines) {
            const jsonStr = line.slice(6); // Remove 'data: '
            try {
              const progressData = JSON.parse(jsonStr) as PullProgress;

              if (progressData.error) {
                throw new Error(progressData.error);
              }

              setProgress(progressData);

              if (progressData.status === 'complete') {
                setPullState('complete');
                onPullComplete?.(modelName);
              }
            } catch (parseError) {
              if (parseError instanceof SyntaxError) {
                // Ignore incomplete JSON
              } else {
                throw parseError;
              }
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          setPullState('idle');
          setProgress(null);
          return;
        }

        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        setPullState('error');
        setError(errorMsg);
        onPullError?.(modelName, errorMsg);
      } finally {
        abortControllerRef.current = null;
      }
    };

    const handleCancel = () => {
      abortControllerRef.current?.abort();
      setPullState('idle');
      setProgress(null);
    };

    const handleReset = () => {
      setPullState('idle');
      setProgress(null);
      setError(null);
      setModelName('');
    };

    return (
      <div
        ref={ref}
        className={`rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 ${className}`}
        {...props}
      >
        <div className="flex items-center gap-2 mb-3">
          <svg
            className="w-5 h-5 text-gray-600 dark:text-gray-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          <h3 className="font-medium text-gray-900 dark:text-gray-100">Pull Model</h3>
        </div>

        {pullState === 'idle' && (
          <>
            <div className="flex gap-2">
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="e.g., llama3.2:8b"
                className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handlePull();
                }}
              />
              <Button onClick={handlePull} disabled={!modelName.trim()}>
                Pull
              </Button>
            </div>
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Enter a model name from the{' '}
              <a
                href="https://ollama.ai/library"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                Ollama library
              </a>
            </p>
          </>
        )}

        {pullState === 'pulling' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg
                  className="w-4 h-4 text-blue-500 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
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
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Pulling {modelName}
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleCancel}>
                Cancel
              </Button>
            </div>

            {progress && (
              <>
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
                  <span>{progress.status}</span>
                  {progress.completed && progress.total && (
                    <span>
                      {formatBytes(progress.completed)} / {formatBytes(progress.total)}
                    </span>
                  )}
                </div>
                <Progress
                  value={progress.percent || 0}
                  max={100}
                  variant="default"
                  showLabel
                  animated
                />
              </>
            )}

            {!progress && (
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Starting download...
              </div>
            )}
          </div>
        )}

        {pullState === 'complete' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <svg
                className="w-5 h-5 text-green-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span className="text-sm font-medium text-green-700 dark:text-green-400">
                Model pulled successfully!
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="success">{modelName}</Badge>
              <span className="text-xs text-gray-500 dark:text-gray-400">is now available</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleReset}>
              Pull Another Model
            </Button>
          </div>
        )}

        {pullState === 'error' && (
          <div className="space-y-3">
            <div className="p-3 rounded-md bg-red-50 dark:bg-red-900/30">
              <div className="flex items-start gap-2">
                <svg
                  className="w-5 h-5 text-red-500 flex-shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium text-red-700 dark:text-red-400">
                    Failed to pull {modelName}
                  </p>
                  <p className="text-xs text-red-600 dark:text-red-300 mt-1">{error}</p>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePull}>
                Retry
              </Button>
              <Button variant="ghost" size="sm" onClick={handleReset}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

ModelPullProgress.displayName = 'ModelPullProgress';
