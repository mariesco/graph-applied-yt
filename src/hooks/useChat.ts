'use client';

import { useState, useCallback, useRef } from 'react';
import type { Message, AgentType, ConversationSession, AIProvider, ApiResponse, ChatResponse } from '@/lib/types';

// ==================== Types ====================

export interface UseChatOptions {
  /** Initial session to use (if resuming) */
  initialSession?: ConversationSession | null;
  /** Agent type for this chat instance */
  agentType: AgentType;
  /** Model provider to use */
  modelProvider?: AIProvider;
  /** Model name to use */
  modelName?: string;
  /** Callback when a message is sent */
  onMessageSent?: (message: Message) => void;
  /** Callback when a response is received */
  onResponseReceived?: (message: Message) => void;
  /** Callback when streaming text is received (token by token) */
  onStreamingText?: (text: string, delta: string) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
  /** User ID for KG context (only for with_kg agent) */
  userId?: string;
  /** Context depth for KG queries (only for with_kg agent) */
  contextDepth?: number;
  /** Enable streaming mode for responses */
  enableStreaming?: boolean;
}

export interface UseChatState {
  /** Current messages in the chat */
  messages: Message[];
  /** Whether a message is currently being sent/processed */
  isLoading: boolean;
  /** Whether the LLM is generating a response (typing indicator) */
  isTyping: boolean;
  /** Whether the LLM is currently streaming a response */
  isStreaming: boolean;
  /** Current streaming text (updated as tokens arrive) */
  streamingText: string;
  /** Current error if any */
  error: Error | null;
  /** Current session */
  session: ConversationSession | null;
  /** Total tokens used in this session */
  totalTokens: number;
  /** Average latency in ms */
  averageLatency: number;
  /** Number of messages sent */
  messageCount: number;
}

export interface UseChatActions {
  /** Send a message to the chat */
  sendMessage: (content: string, dayNumber?: number, messageIndex?: number) => Promise<Message | null>;
  /** Send a message with streaming response */
  sendMessageStreaming: (content: string, dayNumber?: number, messageIndex?: number) => Promise<Message | null>;
  /** Add a message directly to the chat (for local display) */
  addMessage: (message: Message) => void;
  /** Clear all messages */
  clearMessages: () => void;
  /** Reset the chat state */
  reset: () => void;
  /** Set the session */
  setSession: (session: ConversationSession | null) => void;
  /** Create a new session */
  createSession: (name: string, datasetId?: string) => Promise<ConversationSession | null>;
  /** Clear error */
  clearError: () => void;
  /** Cancel current streaming response */
  cancelStreaming: () => void;
}

export type UseChatReturn = UseChatState & UseChatActions;

// ==================== Hook ====================

/**
 * useChat - Hook for managing chat state and API interactions
 *
 * Handles:
 * - Message state management
 * - Sending messages to the appropriate chat API endpoint
 * - Loading and error states
 * - Token and latency tracking
 * - Session management
 *
 * @example
 * ```tsx
 * const { messages, isLoading, sendMessage, totalTokens } = useChat({
 *   agentType: 'with_kg',
 *   modelProvider: 'ollama',
 *   modelName: 'llama3.2:8b',
 * });
 *
 * // Send a message
 * await sendMessage('Hello, how are you?');
 * ```
 */
export function useChat(options: UseChatOptions): UseChatReturn {
  const {
    initialSession = null,
    agentType,
    modelProvider = 'ollama',
    modelName = 'llama3.2:8b',
    onMessageSent,
    onResponseReceived,
    onStreamingText,
    onError,
    userId = 'user',
    contextDepth = 2,
    enableStreaming = false,
  } = options;

  // State
  const [messages, setMessages] = useState<Message[]>(initialSession?.messages ?? []);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [error, setError] = useState<Error | null>(null);
  const [session, setSession] = useState<ConversationSession | null>(initialSession);

  // Refs for tracking metrics and abort control
  const latenciesRef = useRef<number[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Computed values
  const totalTokens = messages.reduce((sum, m) => sum + (m.tokensUsed ?? 0), 0);
  const averageLatency =
    latenciesRef.current.length > 0
      ? Math.round(latenciesRef.current.reduce((a, b) => a + b, 0) / latenciesRef.current.length)
      : 0;
  const messageCount = messages.filter((m) => m.role === 'user').length;

  // ==================== Actions ====================

  /**
   * Create a new session
   */
  const createSession = useCallback(
    async (name: string, datasetId?: string): Promise<ConversationSession | null> => {
      try {
        const response = await fetch('/api/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            agentType,
            modelProvider,
            modelName,
            datasetId,
          }),
        });

        const result: ApiResponse<{ session: ConversationSession }> = await response.json();

        if (result.success && result.data?.session) {
          const newSession = result.data.session;
          setSession(newSession);
          setMessages(newSession.messages ?? []);
          return newSession;
        }

        return null;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to create session');
        setError(error);
        onError?.(error);
        return null;
      }
    },
    [agentType, modelProvider, modelName, onError]
  );

  /**
   * Send a message to the chat API
   */
  const sendMessage = useCallback(
    async (
      content: string,
      dayNumber?: number,
      messageIndex?: number
    ): Promise<Message | null> => {
      if (!session) {
        const error = new Error('No session available. Create a session first.');
        setError(error);
        onError?.(error);
        return null;
      }

      if (!content.trim()) {
        return null;
      }

      setIsLoading(true);
      setIsTyping(true);
      setError(null);

      // Create optimistic user message for immediate display
      const userMessage: Message = {
        id: crypto.randomUUID(),
        sessionId: session.id,
        role: 'user',
        content: content.trim(),
        dayNumber,
        messageIndex,
        createdAt: new Date(),
      };

      // Add user message immediately
      setMessages((prev) => [...prev, userMessage]);
      onMessageSent?.(userMessage);

      try {
        // Determine endpoint based on agent type
        const endpoint =
          agentType === 'no_memory' ? '/api/chat/no-memory' : '/api/chat/with-kg';

        // Build request body
        const body: Record<string, unknown> = {
          sessionId: session.id,
          message: content.trim(),
        };

        if (dayNumber !== undefined) {
          body.dayNumber = dayNumber;
        }
        if (messageIndex !== undefined) {
          body.messageIndex = messageIndex;
        }

        // Add KG-specific options
        if (agentType === 'with_kg') {
          body.userId = userId;
          body.contextDepth = contextDepth;
        }

        const startTime = performance.now();

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        const result: ApiResponse<ChatResponse> = await response.json();

        const latency = Math.round(performance.now() - startTime);
        latenciesRef.current.push(latency);

        if (result.success && result.data?.message) {
          const assistantMessage = result.data.message;

          // Add assistant message
          setMessages((prev) => [...prev, assistantMessage]);
          onResponseReceived?.(assistantMessage);

          return assistantMessage;
        } else {
          throw new Error(result.error ?? 'Failed to send message');
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to send message');
        setError(error);
        onError?.(error);

        // Remove the optimistic user message on error
        setMessages((prev) => prev.filter((m) => m.id !== userMessage.id));

        return null;
      } finally {
        setIsLoading(false);
        setIsTyping(false);
      }
    },
    [session, agentType, userId, contextDepth, onMessageSent, onResponseReceived, onError]
  );

  /**
   * Add a message directly (for external/manual additions)
   */
  const addMessage = useCallback((message: Message) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  /**
   * Clear all messages
   */
  const clearMessages = useCallback(() => {
    setMessages([]);
    latenciesRef.current = [];
  }, []);

  /**
   * Reset the entire chat state
   */
  const reset = useCallback(() => {
    // Cancel any ongoing streaming
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setMessages([]);
    setIsLoading(false);
    setIsTyping(false);
    setIsStreaming(false);
    setStreamingText('');
    setError(null);
    setSession(null);
    latenciesRef.current = [];
  }, []);

  /**
   * Cancel current streaming response
   */
  const cancelStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
      setIsTyping(false);
      setIsLoading(false);
    }
  }, []);

  /**
   * Send a message with streaming response
   */
  const sendMessageStreaming = useCallback(
    async (
      content: string,
      dayNumber?: number,
      messageIndex?: number
    ): Promise<Message | null> => {
      if (!session) {
        const error = new Error('No session available. Create a session first.');
        setError(error);
        onError?.(error);
        return null;
      }

      if (!content.trim()) {
        return null;
      }

      // Cancel any existing streaming
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      setIsLoading(true);
      setIsTyping(true);
      setIsStreaming(true);
      setStreamingText('');
      setError(null);

      // Create optimistic user message for immediate display
      const userMessage: Message = {
        id: crypto.randomUUID(),
        sessionId: session.id,
        role: 'user',
        content: content.trim(),
        dayNumber,
        messageIndex,
        createdAt: new Date(),
      };

      // Add user message immediately
      setMessages((prev) => [...prev, userMessage]);
      onMessageSent?.(userMessage);

      try {
        // Determine streaming endpoint based on agent type
        const endpoint =
          agentType === 'no_memory' ? '/api/chat/no-memory/stream' : '/api/chat/with-kg/stream';

        // Build request body
        const body: Record<string, unknown> = {
          sessionId: session.id,
          message: content.trim(),
        };

        if (dayNumber !== undefined) {
          body.dayNumber = dayNumber;
        }
        if (messageIndex !== undefined) {
          body.messageIndex = messageIndex;
        }

        // Add KG-specific options
        if (agentType === 'with_kg') {
          body.userId = userId;
          body.contextDepth = contextDepth;
        }

        const startTime = performance.now();

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        if (!response.body) {
          throw new Error('No response body');
        }

        // Read streaming response
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulatedText = '';

        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          const chunk = decoder.decode(value, { stream: true });
          accumulatedText += chunk;

          // Update streaming text state
          setStreamingText(accumulatedText);

          // Call streaming callback
          onStreamingText?.(accumulatedText, chunk);
        }

        const latency = Math.round(performance.now() - startTime);
        latenciesRef.current.push(latency);

        // Create final assistant message
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          sessionId: session.id,
          role: 'assistant',
          content: accumulatedText,
          latencyMs: latency,
          dayNumber,
          messageIndex,
          createdAt: new Date(),
        };

        // Add assistant message
        setMessages((prev) => [...prev, assistantMessage]);
        onResponseReceived?.(assistantMessage);

        return assistantMessage;
      } catch (err) {
        // Ignore abort errors
        if (err instanceof Error && err.name === 'AbortError') {
          return null;
        }

        const error = err instanceof Error ? err : new Error('Failed to send message');
        setError(error);
        onError?.(error);

        // Remove the optimistic user message on error
        setMessages((prev) => prev.filter((m) => m.id !== userMessage.id));

        return null;
      } finally {
        setIsLoading(false);
        setIsTyping(false);
        setIsStreaming(false);
        setStreamingText('');
        abortControllerRef.current = null;
      }
    },
    [session, agentType, userId, contextDepth, onMessageSent, onResponseReceived, onStreamingText, onError]
  );

  /**
   * Clear current error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Set session externally
   */
  const setSessionExternal = useCallback((newSession: ConversationSession | null) => {
    setSession(newSession);
    if (newSession) {
      setMessages(newSession.messages ?? []);
    } else {
      setMessages([]);
    }
  }, []);

  // Return state and actions
  return {
    // State
    messages,
    isLoading,
    isTyping,
    isStreaming,
    streamingText,
    error,
    session,
    totalTokens,
    averageLatency,
    messageCount,

    // Actions
    sendMessage,
    sendMessageStreaming,
    addMessage,
    clearMessages,
    reset,
    setSession: setSessionExternal,
    createSession,
    clearError,
    cancelStreaming,
  };
}

export default useChat;
