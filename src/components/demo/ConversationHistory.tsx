'use client';

import { forwardRef, useState, useEffect, useCallback, type HTMLAttributes } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { ConversationSession, AgentType, ApiResponse } from '@/lib/types';

// ==================== Types ====================

export interface ConversationHistoryProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** Filter by agent type */
  agentType?: AgentType;
  /** Filter by dataset ID */
  datasetId?: string;
  /** Currently selected session ID */
  selectedSessionId?: string;
  /** Callback when a session is selected */
  onSelect?: (session: ConversationSession) => void;
  /** Callback when resuming a session */
  onResume?: (session: ConversationSession) => void;
  /** Callback when deleting a session */
  onDelete?: (sessionId: string) => void;
  /** Maximum number of sessions to show */
  limit?: number;
  /** Show delete button for each session */
  showDelete?: boolean;
  /** Show resume button for each session */
  showResume?: boolean;
  /** Auto-refresh interval in ms (0 = disabled) */
  autoRefreshInterval?: number;
  /** Compact mode for smaller displays */
  compact?: boolean;
}

interface SessionWithMessages extends ConversationSession {
  messagePreview?: string;
}

// ==================== Helper Functions ====================

/**
 * Format a date relative to now (e.g., "2 hours ago", "Yesterday")
 */
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Format absolute timestamp
 */
function formatTimestamp(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Truncate text to a maximum length
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

// ==================== Icons ====================

const HistoryIcon = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

const TrashIcon = () => (
  <svg
    className="w-4 h-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
    />
  </svg>
);

const PlayIcon = () => (
  <svg
    className="w-4 h-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

const RefreshIcon = ({ className = '' }: { className?: string }) => (
  <svg
    className={`w-4 h-4 ${className}`}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
);

const MessageIcon = () => (
  <svg
    className="w-4 h-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
    />
  </svg>
);

// ==================== Session Item Component ====================

interface SessionItemProps {
  session: SessionWithMessages;
  isSelected: boolean;
  onClick: () => void;
  onResume?: () => void;
  onDelete?: () => void;
  showResume?: boolean;
  showDelete?: boolean;
  compact?: boolean;
}

const SessionItem = ({
  session,
  isSelected,
  onClick,
  onResume,
  onDelete,
  showResume = true,
  showDelete = true,
  compact = false,
}: SessionItemProps) => {
  const agentBadgeVariant = session.agentType === 'with_kg' ? 'success' : 'default';
  const agentLabel = session.agentType === 'with_kg' ? 'With KG' : 'No Memory';
  const createdAt = new Date(session.createdAt);
  const messageCount = session.messages?.length ?? 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={`
        group p-3 rounded-lg border cursor-pointer transition-all
        ${isSelected
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-400'
          : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600'
        }
        ${compact ? 'py-2' : ''}
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant={agentBadgeVariant} size="sm">
              {agentLabel}
            </Badge>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {formatRelativeTime(createdAt)}
            </span>
          </div>

          <h4 className={`font-medium text-gray-900 dark:text-gray-100 truncate ${compact ? 'text-sm' : ''}`}>
            {session.name}
          </h4>

          {!compact && (
            <>
              <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  <MessageIcon />
                  {messageCount} messages
                </span>
                <span>{session.modelName}</span>
              </div>

              {session.messagePreview && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                  {truncateText(session.messagePreview, 100)}
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {showResume && onResume && (
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onResume();
              }}
              title="Resume conversation"
            >
              <PlayIcon />
            </Button>
          )}
          {showDelete && onDelete && (
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="Delete session"
              className="text-red-600 hover:text-red-700 dark:text-red-400"
            >
              <TrashIcon />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== Main Component ====================

export const ConversationHistory = forwardRef<HTMLDivElement, ConversationHistoryProps>(
  (
    {
      agentType,
      datasetId,
      selectedSessionId,
      onSelect,
      onResume,
      onDelete,
      limit = 50,
      showDelete = true,
      showResume = true,
      autoRefreshInterval = 0,
      compact = false,
      className = '',
      ...props
    },
    ref
  ) => {
    const [sessions, setSessions] = useState<SessionWithMessages[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

    /**
     * Fetch sessions from API
     */
    const fetchSessions = useCallback(async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);

      try {
        const params = new URLSearchParams();
        if (agentType) params.set('agentType', agentType);
        if (datasetId) params.set('datasetId', datasetId);
        params.set('limit', String(limit));

        const response = await fetch(`/api/session?${params.toString()}`);
        const result: ApiResponse<{ sessions: ConversationSession[] }> = await response.json();

        if (result.success && result.data?.sessions) {
          // Convert to SessionWithMessages with message preview
          const sessionsWithPreviews: SessionWithMessages[] = result.data.sessions.map((s) => ({
            ...s,
            messagePreview: undefined, // Will be populated when expanded
          }));
          setSessions(sessionsWithPreviews);
        } else {
          throw new Error(result.error ?? 'Failed to fetch sessions');
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to load history';
        setError(errorMsg);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }, [agentType, datasetId, limit]);

    /**
     * Fetch full session details with messages
     */
    const fetchSessionDetails = useCallback(async (sessionId: string): Promise<SessionWithMessages | null> => {
      try {
        const response = await fetch(`/api/session/${sessionId}`);
        const result: ApiResponse<{ session: ConversationSession }> = await response.json();

        if (result.success && result.data?.session) {
          const session = result.data.session;
          // Get last user message as preview
          const lastUserMessage = session.messages
            .filter((m) => m.role === 'user')
            .pop();

          return {
            ...session,
            messagePreview: lastUserMessage?.content,
          };
        }
        return null;
      } catch {
        return null;
      }
    }, []);

    /**
     * Handle session selection
     */
    const handleSelect = useCallback(async (session: SessionWithMessages) => {
      // Fetch full details if not already loaded
      if (!session.messages || session.messages.length === 0) {
        const fullSession = await fetchSessionDetails(session.id);
        if (fullSession) {
          setSessions((prev) =>
            prev.map((s) => (s.id === session.id ? fullSession : s))
          );
          onSelect?.(fullSession);
          setExpandedSessionId(session.id);
          return;
        }
      }

      onSelect?.(session);
      setExpandedSessionId(session.id);
    }, [fetchSessionDetails, onSelect]);

    /**
     * Handle resume
     */
    const handleResume = useCallback(async (session: SessionWithMessages) => {
      // Fetch full details first
      const fullSession = await fetchSessionDetails(session.id);
      if (fullSession) {
        onResume?.(fullSession);
      } else {
        onResume?.(session);
      }
    }, [fetchSessionDetails, onResume]);

    /**
     * Handle delete
     */
    const handleDelete = useCallback(async (sessionId: string) => {
      try {
        const response = await fetch(`/api/session/${sessionId}`, {
          method: 'DELETE',
        });
        const result: ApiResponse<{ deleted: boolean }> = await response.json();

        if (result.success && result.data?.deleted) {
          setSessions((prev) => prev.filter((s) => s.id !== sessionId));
          onDelete?.(sessionId);
        }
      } catch (err) {
        console.error('Failed to delete session:', err);
      }
    }, [onDelete]);

    // Initial fetch
    useEffect(() => {
      fetchSessions();
    }, [fetchSessions]);

    // Auto-refresh
    useEffect(() => {
      if (autoRefreshInterval <= 0) return;

      const interval = setInterval(() => {
        fetchSessions(true);
      }, autoRefreshInterval);

      return () => clearInterval(interval);
    }, [autoRefreshInterval, fetchSessions]);

    // Render loading state
    if (isLoading) {
      return (
        <Card ref={ref} className={className} {...props}>
          <CardContent>
            <div className="flex items-center justify-center py-8">
              <RefreshIcon className="animate-spin text-gray-400" />
              <span className="ml-2 text-gray-500">Loading history...</span>
            </div>
          </CardContent>
        </Card>
      );
    }

    // Render error state
    if (error) {
      return (
        <Card ref={ref} className={className} {...props}>
          <CardContent>
            <div className="text-center py-8">
              <p className="text-red-600 dark:text-red-400">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchSessions()}
                className="mt-2"
              >
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    }

    // Render empty state
    if (sessions.length === 0) {
      return (
        <Card ref={ref} className={className} {...props}>
          <CardContent>
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <HistoryIcon />
              <p className="mt-2">No conversation history yet</p>
              <p className="text-sm">Start a new conversation to see it here</p>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card ref={ref} className={className} {...props}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <HistoryIcon />
              Conversation History
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchSessions(true)}
              disabled={isRefreshing}
              title="Refresh"
            >
              <RefreshIcon className={isRefreshing ? 'animate-spin' : ''} />
            </Button>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {sessions.length} session{sessions.length !== 1 ? 's' : ''}
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
            {sessions.map((session) => (
              <SessionItem
                key={session.id}
                session={session}
                isSelected={selectedSessionId === session.id || expandedSessionId === session.id}
                onClick={() => handleSelect(session)}
                onResume={showResume ? () => handleResume(session) : undefined}
                onDelete={showDelete ? () => handleDelete(session.id) : undefined}
                showResume={showResume}
                showDelete={showDelete}
                compact={compact}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
);

ConversationHistory.displayName = 'ConversationHistory';

// ==================== Session Viewer Component ====================

export interface SessionViewerProps extends HTMLAttributes<HTMLDivElement> {
  /** Session to display */
  session: ConversationSession | null;
  /** Callback to close the viewer */
  onClose?: () => void;
  /** Callback to resume the session */
  onResume?: (session: ConversationSession) => void;
}

export const SessionViewer = forwardRef<HTMLDivElement, SessionViewerProps>(
  ({ session, onClose, onResume, className = '', ...props }, ref) => {
    if (!session) {
      return (
        <Card ref={ref} className={className} {...props}>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              Select a session to view its messages
            </div>
          </CardContent>
        </Card>
      );
    }

    const agentBadgeVariant = session.agentType === 'with_kg' ? 'success' : 'default';
    const agentLabel = session.agentType === 'with_kg' ? 'With Knowledge Graph' : 'No Memory';

    return (
      <Card ref={ref} className={className} {...props}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{session.name}</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={agentBadgeVariant} size="sm">
                  {agentLabel}
                </Badge>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {session.modelProvider}/{session.modelName}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onResume && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onResume(session)}
                >
                  <PlayIcon />
                  <span className="ml-1">Resume</span>
                </Button>
              )}
              {onClose && (
                <Button variant="ghost" size="sm" onClick={onClose}>
                  ✕
                </Button>
              )}
            </div>
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Created: {formatTimestamp(new Date(session.createdAt))}
            {session.datasetId && (
              <span className="ml-3">Dataset: {session.datasetId}</span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {session.messages.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No messages in this session</p>
            ) : (
              session.messages.map((message) => (
                <div
                  key={message.id}
                  className={`p-3 rounded-lg ${
                    message.role === 'user'
                      ? 'bg-blue-50 dark:bg-blue-900/20 ml-8'
                      : message.role === 'assistant'
                      ? 'bg-gray-50 dark:bg-gray-800 mr-8'
                      : 'bg-yellow-50 dark:bg-yellow-900/20 text-sm italic'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-300 capitalize">
                      {message.role}
                    </span>
                    <span className="text-xs text-gray-400">
                      {message.dayNumber !== undefined && `Day ${message.dayNumber}`}
                      {message.tokensUsed && ` • ${message.tokensUsed} tokens`}
                    </span>
                  </div>
                  <p className="text-gray-900 dark:text-gray-100 whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    );
  }
);

SessionViewer.displayName = 'SessionViewer';

export default ConversationHistory;
