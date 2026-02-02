'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import type {
  KnowledgeGraph,
  GraphStats,
  GraphNode,
  ApiResponse,
  NodeType,
} from '@/lib/types';

// ==================== Types ====================

export interface UseGraphOptions {
  /** Whether to fetch graph on mount */
  fetchOnMount?: boolean;
  /** Auto-refresh interval in milliseconds (0 = disabled) */
  autoRefreshInterval?: number;
  /** Callback when graph is updated */
  onGraphUpdated?: (graph: KnowledgeGraph) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

export interface UseGraphState {
  /** Current graph data (nodes and relations) */
  graph: KnowledgeGraph;
  /** Graph statistics */
  stats: GraphStats;
  /** Whether the graph is loading */
  isLoading: boolean;
  /** Whether a refresh is in progress */
  isRefreshing: boolean;
  /** Current error if any */
  error: Error | null;
  /** Last fetch timestamp */
  lastFetchedAt: Date | null;
  /** Selected node (for UI interaction) */
  selectedNode: GraphNode | null;
}

export interface UseGraphActions {
  /** Fetch the full graph from the API */
  fetchGraph: () => Promise<KnowledgeGraph | null>;
  /** Refresh graph data (alias for fetchGraph with refresh indicator) */
  refreshGraph: () => Promise<KnowledgeGraph | null>;
  /** Fetch only the graph stats */
  fetchStats: () => Promise<GraphStats | null>;
  /** Reset/clear the graph (requires confirmation) */
  resetGraph: (nodeType?: NodeType) => Promise<boolean>;
  /** Set selected node */
  setSelectedNode: (node: GraphNode | null) => void;
  /** Clear error */
  clearError: () => void;
}

export type UseGraphReturn = UseGraphState & UseGraphActions;

// ==================== Initial Values ====================

const EMPTY_GRAPH: KnowledgeGraph = {
  nodes: [],
  relations: [],
};

const EMPTY_STATS: GraphStats = {
  totalNodes: 0,
  totalRelations: 0,
  nodesByType: {},
  relationsByType: {},
};

// ==================== Hook ====================

/**
 * useGraph - Hook for managing Knowledge Graph state and API interactions
 *
 * Handles:
 * - Fetching full graph data for visualization
 * - Fetching graph statistics
 * - Resetting/clearing the graph
 * - Auto-refresh functionality
 * - Selected node state management
 *
 * @example
 * ```tsx
 * const {
 *   graph,
 *   stats,
 *   isLoading,
 *   fetchGraph,
 *   resetGraph,
 *   selectedNode,
 *   setSelectedNode,
 * } = useGraph({
 *   fetchOnMount: true,
 *   autoRefreshInterval: 5000,
 * });
 *
 * // Refresh the graph
 * await refreshGraph();
 *
 * // Reset the graph
 * await resetGraph();
 * ```
 */
export function useGraph(options: UseGraphOptions = {}): UseGraphReturn {
  const {
    fetchOnMount = false,
    autoRefreshInterval = 0,
    onGraphUpdated,
    onError,
  } = options;

  // State
  const [graph, setGraph] = useState<KnowledgeGraph>(EMPTY_GRAPH);
  const [stats, setStats] = useState<GraphStats>(EMPTY_STATS);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  // Refs for cleanup
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);

  // ==================== Actions ====================

  /**
   * Fetch the full graph from the API
   */
  const fetchGraph = useCallback(async (): Promise<KnowledgeGraph | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/graph');
      const result: ApiResponse<KnowledgeGraph> = await response.json();

      if (!mountedRef.current) return null;

      if (result.success && result.data) {
        setGraph(result.data);
        setLastFetchedAt(new Date());
        onGraphUpdated?.(result.data);

        // Also fetch stats
        const statsResponse = await fetch('/api/graph/stats');
        const statsResult: ApiResponse<GraphStats> = await statsResponse.json();

        if (mountedRef.current && statsResult.success && statsResult.data) {
          setStats(statsResult.data);
        }

        return result.data;
      } else {
        throw new Error(result.error ?? 'Failed to fetch graph');
      }
    } catch (err) {
      if (!mountedRef.current) return null;

      const error = err instanceof Error ? err : new Error('Failed to fetch graph');
      setError(error);
      onError?.(error);
      return null;
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [onGraphUpdated, onError]);

  /**
   * Refresh the graph (same as fetch but shows refreshing indicator)
   */
  const refreshGraph = useCallback(async (): Promise<KnowledgeGraph | null> => {
    setIsRefreshing(true);
    try {
      return await fetchGraph();
    } finally {
      if (mountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [fetchGraph]);

  /**
   * Fetch only graph stats
   */
  const fetchStats = useCallback(async (): Promise<GraphStats | null> => {
    try {
      const response = await fetch('/api/graph/stats');
      const result: ApiResponse<GraphStats> = await response.json();

      if (!mountedRef.current) return null;

      if (result.success && result.data) {
        setStats(result.data);
        return result.data;
      } else {
        throw new Error(result.error ?? 'Failed to fetch stats');
      }
    } catch (err) {
      if (!mountedRef.current) return null;

      const error = err instanceof Error ? err : new Error('Failed to fetch stats');
      setError(error);
      onError?.(error);
      return null;
    }
  }, [onError]);

  /**
   * Reset/clear the graph
   */
  const resetGraph = useCallback(
    async (nodeType?: NodeType): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/graph/reset', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            confirm: true,
            nodeType,
          }),
        });

        const result: ApiResponse<{ reset: boolean; message: string }> =
          await response.json();

        if (!mountedRef.current) return false;

        if (result.success && result.data?.reset) {
          // Clear local state
          if (nodeType) {
            // Partial reset: filter out nodes of the specified type
            setGraph((prev) => ({
              nodes: prev.nodes.filter((n) => n.type !== nodeType),
              relations: prev.relations.filter(
                (r) =>
                  !prev.nodes.some(
                    (n) => n.type === nodeType && (n.id === r.source || n.id === r.target)
                  )
              ),
            }));
          } else {
            // Full reset: clear everything
            setGraph(EMPTY_GRAPH);
            setStats(EMPTY_STATS);
          }

          // Clear selected node if it was deleted
          if (selectedNode && (!nodeType || selectedNode.type === nodeType)) {
            setSelectedNode(null);
          }

          // Refresh stats after reset
          await fetchStats();

          return true;
        } else {
          throw new Error(result.error ?? 'Failed to reset graph');
        }
      } catch (err) {
        if (!mountedRef.current) return false;

        const error = err instanceof Error ? err : new Error('Failed to reset graph');
        setError(error);
        onError?.(error);
        return false;
      } finally {
        if (mountedRef.current) {
          setIsLoading(false);
        }
      }
    },
    [selectedNode, fetchStats, onError]
  );

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // ==================== Effects ====================

  // Mount/unmount tracking
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Fetch on mount
  useEffect(() => {
    if (fetchOnMount) {
      fetchGraph();
    }
  }, [fetchOnMount, fetchGraph]);

  // Auto-refresh interval
  useEffect(() => {
    if (autoRefreshInterval > 0) {
      refreshIntervalRef.current = setInterval(() => {
        if (mountedRef.current) {
          refreshGraph();
        }
      }, autoRefreshInterval);
    }

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
  }, [autoRefreshInterval, refreshGraph]);

  // ==================== Return ====================

  return {
    // State
    graph,
    stats,
    isLoading,
    isRefreshing,
    error,
    lastFetchedAt,
    selectedNode,

    // Actions
    fetchGraph,
    refreshGraph,
    fetchStats,
    resetGraph,
    setSelectedNode,
    clearError,
  };
}

export default useGraph;
