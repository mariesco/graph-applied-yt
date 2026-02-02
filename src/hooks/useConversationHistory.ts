'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import type { ConversationSession, AgentType, ApiResponse } from '@/lib/types';

// ==================== Types ====================

export interface UseConversationHistoryOptions {
  /** Filter by agent type */
  agentType?: AgentType;
  /** Filter by dataset ID */
  datasetId?: string;
  /** Maximum number of sessions to fetch */
  limit?: number;
  /** Auto-fetch on mount */
  fetchOnMount?: boolean;
  /** Auto-refresh interval in ms (0 = disabled) */
  autoRefreshInterval?: number;
  /** Callback when a session is loaded */
  onSessionLoaded?: (session: ConversationSession) => void;
  /** Callback when a session is deleted */
  onSessionDeleted?: (sessionId: string) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

export interface UseConversationHistoryState {
  /** List of sessions */
  sessions: ConversationSession[];
  /** Currently selected session */
  selectedSession: ConversationSession | null;
  /** Whether sessions are being loaded */
  isLoading: boolean;
  /** Whether data is being refreshed */
  isRefreshing: boolean;
  /** Whether a session is being loaded */
  isLoadingSession: boolean;
  /** Current error if any */
  error: Error | null;
  /** Last fetch timestamp */
  lastFetchedAt: Date | null;
}

export interface UseConversationHistoryActions {
  /** Fetch list of sessions */
  fetchSessions: () => Promise<void>;
  /** Refresh sessions silently */
  refreshSessions: () => Promise<void>;
  /** Select and load a session by ID */
  selectSession: (sessionId: string) => Promise<ConversationSession | null>;
  /** Load full session details */
  loadSession: (sessionId: string) => Promise<ConversationSession | null>;
  /** Delete a session */
  deleteSession: (sessionId: string) => Promise<boolean>;
  /** Clear selected session */
  clearSelectedSession: () => void;
  /** Clear error */
  clearError: () => void;
}

export type UseConversationHistoryReturn = UseConversationHistoryState & UseConversationHistoryActions;

// ==================== Hook ====================

/**
 * useConversationHistory - Hook for managing conversation history
 *
 * Handles:
 * - Fetching list of sessions from the API
 * - Loading individual session details
 * - Session deletion
 * - Auto-refresh functionality
 *
 * @example
 * ```tsx
 * const {
 *   sessions,
 *   selectedSession,
 *   isLoading,
 *   selectSession,
 *   deleteSession,
 * } = useConversationHistory({
 *   agentType: 'with_kg',
 *   fetchOnMount: true,
 * });
 * ```
 */
export function useConversationHistory(
  options: UseConversationHistoryOptions = {}
): UseConversationHistoryReturn {
  const {
    agentType,
    datasetId,
    limit = 50,
    fetchOnMount = true,
    autoRefreshInterval = 0,
    onSessionLoaded,
    onSessionDeleted,
    onError,
  } = options;

  // State
  const [sessions, setSessions] = useState<ConversationSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ConversationSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);

  // Refs
  const mountedRef = useRef(true);

  /**
   * Fetch sessions from API
   */
  const fetchSessions = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (agentType) params.set('agentType', agentType);
      if (datasetId) params.set('datasetId', datasetId);
      params.set('limit', String(limit));

      const response = await fetch(`/api/session?${params.toString()}`);
      const result: ApiResponse<{ sessions: ConversationSession[] }> = await response.json();

      if (!mountedRef.current) return;

      if (result.success && result.data?.sessions) {
        setSessions(result.data.sessions);
        setLastFetchedAt(new Date());
      } else {
        throw new Error(result.error ?? 'Failed to fetch sessions');
      }
    } catch (err) {
      if (!mountedRef.current) return;
      const error = err instanceof Error ? err : new Error('Failed to fetch sessions');
      setError(error);
      onError?.(error);
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [agentType, datasetId, limit, onError]);

  /**
   * Refresh sessions silently (no loading indicator)
   */
  const refreshSessions = useCallback(async () => {
    setIsRefreshing(true);

    try {
      const params = new URLSearchParams();
      if (agentType) params.set('agentType', agentType);
      if (datasetId) params.set('datasetId', datasetId);
      params.set('limit', String(limit));

      const response = await fetch(`/api/session?${params.toString()}`);
      const result: ApiResponse<{ sessions: ConversationSession[] }> = await response.json();

      if (!mountedRef.current) return;

      if (result.success && result.data?.sessions) {
        setSessions(result.data.sessions);
        setLastFetchedAt(new Date());
      }
    } catch {
      // Silently ignore errors during refresh
    } finally {
      if (mountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [agentType, datasetId, limit]);

  /**
   * Load full session details by ID
   */
  const loadSession = useCallback(async (sessionId: string): Promise<ConversationSession | null> => {
    setIsLoadingSession(true);

    try {
      const response = await fetch(`/api/session/${sessionId}`);
      const result: ApiResponse<{ session: ConversationSession }> = await response.json();

      if (!mountedRef.current) return null;

      if (result.success && result.data?.session) {
        const session = result.data.session;
        onSessionLoaded?.(session);
        return session;
      } else {
        throw new Error(result.error ?? 'Failed to load session');
      }
    } catch (err) {
      if (!mountedRef.current) return null;
      const error = err instanceof Error ? err : new Error('Failed to load session');
      setError(error);
      onError?.(error);
      return null;
    } finally {
      if (mountedRef.current) {
        setIsLoadingSession(false);
      }
    }
  }, [onSessionLoaded, onError]);

  /**
   * Select a session (load and set as selected)
   */
  const selectSession = useCallback(async (sessionId: string): Promise<ConversationSession | null> => {
    const session = await loadSession(sessionId);
    if (session && mountedRef.current) {
      setSelectedSession(session);
    }
    return session;
  }, [loadSession]);

  /**
   * Delete a session
   */
  const deleteSession = useCallback(async (sessionId: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/session/${sessionId}`, {
        method: 'DELETE',
      });
      const result: ApiResponse<{ deleted: boolean }> = await response.json();

      if (!mountedRef.current) return false;

      if (result.success && result.data?.deleted) {
        // Remove from local state
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));

        // Clear selected if it was the deleted one
        if (selectedSession?.id === sessionId) {
          setSelectedSession(null);
        }

        onSessionDeleted?.(sessionId);
        return true;
      } else {
        throw new Error(result.error ?? 'Failed to delete session');
      }
    } catch (err) {
      if (!mountedRef.current) return false;
      const error = err instanceof Error ? err : new Error('Failed to delete session');
      setError(error);
      onError?.(error);
      return false;
    }
  }, [selectedSession?.id, onSessionDeleted, onError]);

  /**
   * Clear selected session
   */
  const clearSelectedSession = useCallback(() => {
    setSelectedSession(null);
  }, []);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Fetch on mount
  useEffect(() => {
    mountedRef.current = true;
    if (fetchOnMount) {
      fetchSessions();
    }
    return () => {
      mountedRef.current = false;
    };
  }, [fetchOnMount, fetchSessions]);

  // Auto-refresh
  useEffect(() => {
    if (autoRefreshInterval <= 0) return;

    const interval = setInterval(() => {
      refreshSessions();
    }, autoRefreshInterval);

    return () => clearInterval(interval);
  }, [autoRefreshInterval, refreshSessions]);

  return {
    // State
    sessions,
    selectedSession,
    isLoading,
    isRefreshing,
    isLoadingSession,
    error,
    lastFetchedAt,

    // Actions
    fetchSessions,
    refreshSessions,
    selectSession,
    loadSession,
    deleteSession,
    clearSelectedSession,
    clearError,
  };
}

export default useConversationHistory;
