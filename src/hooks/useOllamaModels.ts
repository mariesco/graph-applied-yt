'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// ============ Types ============

export interface OllamaModel {
  name: string;
  size: number;
  digest: string;
  modifiedAt: string;
}

export interface OllamaModelsState {
  models: OllamaModel[];
  isAvailable: boolean;
  isLoading: boolean;
  error: string | null;
  lastCheckedAt: Date | null;
}

export interface UseOllamaModelsOptions {
  /** Fetch models on mount (default: true) */
  fetchOnMount?: boolean;
  /** Auto-refresh interval in ms (0 = disabled, default: 0) */
  autoRefreshInterval?: number;
  /** Callback when models list changes */
  onModelsChanged?: (models: OllamaModel[]) => void;
  /** Callback when Ollama availability changes */
  onAvailabilityChanged?: (available: boolean) => void;
}

export interface UseOllamaModelsReturn extends OllamaModelsState {
  /** Fetch models from Ollama */
  fetchModels: () => Promise<void>;
  /** Check if a specific model is available */
  isModelAvailable: (modelName: string) => boolean;
  /** Get formatted model size */
  getModelSize: (modelName: string) => string | undefined;
  /** Clear error state */
  clearError: () => void;
}

// ============ Helper Functions ============

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

// ============ Hook ============

/**
 * Hook for managing Ollama models state.
 * Provides model listing, availability checks, and auto-refresh.
 *
 * @example
 * ```tsx
 * const {
 *   models,
 *   isAvailable,
 *   isLoading,
 *   fetchModels,
 *   isModelAvailable,
 * } = useOllamaModels({ autoRefreshInterval: 30000 });
 *
 * if (isModelAvailable('llama3.2:8b')) {
 *   console.log('Model ready!');
 * }
 * ```
 */
export function useOllamaModels(options: UseOllamaModelsOptions = {}): UseOllamaModelsReturn {
  const {
    fetchOnMount = true,
    autoRefreshInterval = 0,
    onModelsChanged,
    onAvailabilityChanged,
  } = options;

  const [state, setState] = useState<OllamaModelsState>({
    models: [],
    isAvailable: false,
    isLoading: false,
    error: null,
    lastCheckedAt: null,
  });

  // Track if component is mounted to avoid state updates after unmount
  const mountedRef = useRef(true);

  // Store previous values for change detection
  const prevModelsRef = useRef<string[]>([]);
  const prevAvailableRef = useRef<boolean | null>(null);

  const fetchModels = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await fetch('/api/ollama/models');
      const data = await response.json();

      if (!mountedRef.current) return;

      if (data.success && data.data) {
        const models = data.data.models || [];
        const isAvailable = data.data.available ?? false;

        setState({
          models,
          isAvailable,
          isLoading: false,
          error: null,
          lastCheckedAt: new Date(),
        });

        // Check for model list changes
        const currentModelNames = models.map((m: OllamaModel) => m.name).sort();
        const prevModelNames = prevModelsRef.current.sort();
        if (JSON.stringify(currentModelNames) !== JSON.stringify(prevModelNames)) {
          prevModelsRef.current = currentModelNames;
          onModelsChanged?.(models);
        }

        // Check for availability changes
        if (prevAvailableRef.current !== null && prevAvailableRef.current !== isAvailable) {
          onAvailabilityChanged?.(isAvailable);
        }
        prevAvailableRef.current = isAvailable;
      } else {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isAvailable: false,
          error: data.error || 'Failed to fetch models',
          lastCheckedAt: new Date(),
        }));
      }
    } catch (err) {
      if (!mountedRef.current) return;

      setState((prev) => ({
        ...prev,
        isLoading: false,
        isAvailable: false,
        error: err instanceof Error ? err.message : 'Failed to connect to Ollama',
        lastCheckedAt: new Date(),
      }));
    }
  }, [onModelsChanged, onAvailabilityChanged]);

  const isModelAvailable = useCallback(
    (modelName: string): boolean => {
      if (!state.isAvailable) return false;

      // Match exact name or base name with any tag
      const baseName = modelName.split(':')[0];
      return state.models.some(
        (m) => m.name === modelName || m.name.startsWith(`${baseName}:`)
      );
    },
    [state.models, state.isAvailable]
  );

  const getModelSize = useCallback(
    (modelName: string): string | undefined => {
      const model = state.models.find((m) => m.name === modelName);
      if (model) {
        return formatBytes(model.size);
      }
      return undefined;
    },
    [state.models]
  );

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  // Fetch on mount
  useEffect(() => {
    if (fetchOnMount) {
      fetchModels();
    }
  }, [fetchOnMount, fetchModels]);

  // Auto-refresh
  useEffect(() => {
    if (autoRefreshInterval <= 0) return;

    const interval = setInterval(fetchModels, autoRefreshInterval);
    return () => clearInterval(interval);
  }, [autoRefreshInterval, fetchModels]);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return {
    ...state,
    fetchModels,
    isModelAvailable,
    getModelSize,
    clearError,
  };
}

export default useOllamaModels;
