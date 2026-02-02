'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import type {
  Dataset,
  DatasetMessage,
  SimulationStatus,
  ConversationSession,
  Message,
  AIProvider,
  ApiResponse,
  ChatResponse,
} from '@/lib/types';

// ==================== Types ====================

export interface MessagePosition {
  dayNumber: number;
  messageIndex: number;
}

export interface SimulationProgress {
  currentMessage: number;
  totalMessages: number;
  percentage: number;
  currentDay: number;
  totalDays: number;
  messagesInCurrentDay: number;
  currentMessageInDay: number;
}

export interface UseSimulationOptions {
  /** Initial dataset to use */
  dataset?: Dataset | null;
  /** Initial speed multiplier */
  initialSpeed?: number;
  /** Default model provider */
  modelProvider?: AIProvider;
  /** Default model name */
  modelName?: string;
  /** Callback when message processing starts */
  onMessageStart?: (message: DatasetMessage, position: MessagePosition) => void;
  /** Callback when both agents have responded */
  onMessageComplete?: (
    noMemoryResponse: Message | null,
    withKGResponse: Message | null,
    position: MessagePosition
  ) => void;
  /** Callback when day changes */
  onDayChange?: (newDay: number, oldDay: number) => void;
  /** Callback when simulation completes */
  onSimulationComplete?: () => void;
  /** Callback on any error */
  onError?: (error: Error) => void;
  /** Auto-extract entities from user messages */
  autoExtractEntities?: boolean;
}

export interface UseSimulationState {
  /** Current simulation status */
  status: SimulationStatus;
  /** Current day number (1-indexed) */
  currentDay: number;
  /** Current message index within the day (0-indexed) */
  currentMessageIndex: number;
  /** Playback speed multiplier */
  speed: number;
  /** Whether a message is currently being processed */
  isProcessing: boolean;
  /** Session for no-memory agent */
  noMemorySession: ConversationSession | null;
  /** Session for with-KG agent */
  withKGSession: ConversationSession | null;
  /** Current error if any */
  error: Error | null;
  /** Progress information */
  progress: SimulationProgress;
  /** Currently loaded dataset */
  dataset: Dataset | null;
}

export interface UseSimulationActions {
  /** Start or resume playback */
  play: () => void;
  /** Pause playback */
  pause: () => void;
  /** Step forward one message */
  stepForward: () => Promise<void>;
  /** Step backward one message */
  stepBackward: () => void;
  /** Reset simulation to beginning */
  reset: () => Promise<void>;
  /** Skip to next day */
  skipDay: () => void;
  /** Skip to specific position */
  skipTo: (dayNumber: number, messageIndex: number) => void;
  /** Set playback speed */
  setSpeed: (speed: number) => void;
  /** Load a different dataset */
  loadDataset: (dataset: Dataset) => Promise<void>;
  /** Clear the current error */
  clearError: () => void;
  /** Get the current message data */
  getCurrentMessage: () => DatasetMessage | null;
  /** Get messages for current day */
  getCurrentDayMessages: () => DatasetMessage[];
}

export type UseSimulationReturn = UseSimulationState & UseSimulationActions;

// ==================== Constants ====================

const DEFAULT_SPEED = 1;
const MIN_INTERVAL_MS = 500;
const BASE_INTERVAL_MS = 3000;

const EMPTY_PROGRESS: SimulationProgress = {
  currentMessage: 0,
  totalMessages: 0,
  percentage: 0,
  currentDay: 1,
  totalDays: 0,
  messagesInCurrentDay: 0,
  currentMessageInDay: 0,
};

// ==================== Hook ====================

/**
 * useSimulation - Hook for orchestrating the demo simulation
 *
 * Handles:
 * - Playback control (play/pause/step/reset)
 * - Dataset navigation (day/message positioning)
 * - Speed control with interval management
 * - Session creation for both agents
 * - Message processing coordination
 * - Progress tracking
 *
 * @example
 * ```tsx
 * const {
 *   status,
 *   currentDay,
 *   progress,
 *   play,
 *   pause,
 *   stepForward,
 *   reset,
 *   loadDataset,
 * } = useSimulation({
 *   dataset: myDataset,
 *   onMessageComplete: (noMemory, withKG) => {
 *     console.log('Responses:', noMemory, withKG);
 *   },
 * });
 * ```
 */
export function useSimulation(options: UseSimulationOptions = {}): UseSimulationReturn {
  const {
    dataset: initialDataset = null,
    initialSpeed = DEFAULT_SPEED,
    modelProvider = 'ollama',
    modelName = 'llama3.2:8b',
    onMessageStart,
    onMessageComplete,
    onDayChange,
    onSimulationComplete,
    onError,
    autoExtractEntities = true,
  } = options;

  // State
  const [status, setStatus] = useState<SimulationStatus>('idle');
  const [currentDay, setCurrentDay] = useState(1);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [speed, setSpeedState] = useState(initialSpeed);
  const [isProcessing, setIsProcessing] = useState(false);
  const [noMemorySession, setNoMemorySession] = useState<ConversationSession | null>(null);
  const [withKGSession, setWithKGSession] = useState<ConversationSession | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [dataset, setDataset] = useState<Dataset | null>(initialDataset);

  // Refs
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);
  const processingRef = useRef(false);

  // ==================== Computed Values ====================

  const calculateProgress = useCallback((): SimulationProgress => {
    if (!dataset) return EMPTY_PROGRESS;

    const totalDays = dataset.days.length;
    const currentDayData = dataset.days.find((d) => d.dayNumber === currentDay);
    const messagesInCurrentDay = currentDayData?.messages.length ?? 0;

    // Calculate total messages and current position
    let totalMessages = 0;
    let currentMessage = 0;

    for (const day of dataset.days) {
      for (let i = 0; i < day.messages.length; i++) {
        totalMessages++;
        if (
          day.dayNumber < currentDay ||
          (day.dayNumber === currentDay && i < currentMessageIndex)
        ) {
          currentMessage++;
        }
      }
    }

    return {
      currentMessage,
      totalMessages,
      percentage: totalMessages > 0 ? Math.round((currentMessage / totalMessages) * 100) : 0,
      currentDay,
      totalDays,
      messagesInCurrentDay,
      currentMessageInDay: currentMessageIndex,
    };
  }, [dataset, currentDay, currentMessageIndex]);

  const progress = calculateProgress();

  // ==================== API Helpers ====================

  const createSession = useCallback(
    async (agentType: 'no_memory' | 'with_kg', datasetId: string): Promise<ConversationSession | null> => {
      try {
        const response = await fetch('/api/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `Simulation ${agentType} - ${datasetId}`,
            agentType,
            modelProvider,
            modelName,
            datasetId,
          }),
        });

        const result: ApiResponse<{ session: ConversationSession }> = await response.json();
        if (result.success && result.data?.session) {
          return result.data.session;
        }
        return null;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to create session');
        onError?.(error);
        return null;
      }
    },
    [modelProvider, modelName, onError]
  );

  const sendMessageToAgent = useCallback(
    async (
      sessionId: string,
      agentType: 'no_memory' | 'with_kg',
      message: string,
      dayNumber: number,
      messageIndex: number
    ): Promise<Message | null> => {
      try {
        const endpoint = agentType === 'no_memory' ? '/api/chat/no-memory' : '/api/chat/with-kg';
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            message,
            dayNumber,
            messageIndex,
          }),
        });

        const result: ApiResponse<ChatResponse> = await response.json();
        if (result.success && result.data?.message) {
          return result.data.message;
        }
        return null;
      } catch (err) {
        console.error(`Failed to send message to ${agentType}:`, err);
        return null;
      }
    },
    []
  );

  const extractEntities = useCallback(async (text: string): Promise<void> => {
    if (!autoExtractEntities) return;

    try {
      await fetch('/api/graph/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, insertIntoGraph: true }),
      });
    } catch (err) {
      console.error('Failed to extract entities:', err);
    }
  }, [autoExtractEntities]);

  const resetGraph = useCallback(async (): Promise<void> => {
    try {
      await fetch('/api/graph/reset', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: true }),
      });
    } catch (err) {
      console.error('Failed to reset graph:', err);
    }
  }, []);

  // ==================== Core Actions ====================

  const stopInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const processCurrentMessage = useCallback(async (): Promise<void> => {
    if (!dataset || !noMemorySession || !withKGSession) return;
    if (processingRef.current) return;

    const currentDayData = dataset.days.find((d) => d.dayNumber === currentDay);
    if (!currentDayData || currentMessageIndex >= currentDayData.messages.length) return;

    const messageData = currentDayData.messages[currentMessageIndex];
    const position: MessagePosition = { dayNumber: currentDay, messageIndex: currentMessageIndex };

    processingRef.current = true;
    setIsProcessing(true);

    try {
      // Notify start
      onMessageStart?.(messageData, position);

      // Create user message objects for local state update
      const userMessageBase: Omit<Message, 'id' | 'sessionId'> = {
        role: 'user',
        content: messageData.content,
        dayNumber: currentDay,
        messageIndex: currentMessageIndex,
        createdAt: new Date(),
      };

      // Add user messages to sessions
      setNoMemorySession((prev) =>
        prev
          ? {
              ...prev,
              messages: [
                ...prev.messages,
                { ...userMessageBase, id: crypto.randomUUID(), sessionId: prev.id },
              ],
            }
          : null
      );

      setWithKGSession((prev) =>
        prev
          ? {
              ...prev,
              messages: [
                ...prev.messages,
                { ...userMessageBase, id: crypto.randomUUID(), sessionId: prev.id },
              ],
            }
          : null
      );

      // Extract entities from user message
      await extractEntities(messageData.content);

      // Send to both agents in parallel
      const [noMemoryResponse, withKGResponse] = await Promise.all([
        sendMessageToAgent(noMemorySession.id, 'no_memory', messageData.content, currentDay, currentMessageIndex),
        sendMessageToAgent(withKGSession.id, 'with_kg', messageData.content, currentDay, currentMessageIndex),
      ]);

      if (!mountedRef.current) return;

      // Add assistant responses to sessions
      if (noMemoryResponse) {
        setNoMemorySession((prev) =>
          prev
            ? { ...prev, messages: [...prev.messages, noMemoryResponse] }
            : null
        );
      }

      if (withKGResponse) {
        setWithKGSession((prev) =>
          prev
            ? { ...prev, messages: [...prev.messages, withKGResponse] }
            : null
        );
      }

      // Notify completion
      onMessageComplete?.(noMemoryResponse, withKGResponse, position);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Message processing failed');
      setError(error);
      onError?.(error);
    } finally {
      processingRef.current = false;
      if (mountedRef.current) {
        setIsProcessing(false);
      }
    }
  }, [
    dataset,
    noMemorySession,
    withKGSession,
    currentDay,
    currentMessageIndex,
    extractEntities,
    sendMessageToAgent,
    onMessageStart,
    onMessageComplete,
    onError,
  ]);

  const advanceToNextMessage = useCallback(() => {
    if (!dataset) return false;

    const currentDayData = dataset.days.find((d) => d.dayNumber === currentDay);
    if (!currentDayData) return false;

    const currentDayIndex = dataset.days.findIndex((d) => d.dayNumber === currentDay);

    // Check if there are more messages in current day
    if (currentMessageIndex + 1 < currentDayData.messages.length) {
      setCurrentMessageIndex((prev) => prev + 1);
      return true;
    }

    // Move to next day
    if (currentDayIndex + 1 < dataset.days.length) {
      const nextDay = dataset.days[currentDayIndex + 1];
      const oldDay = currentDay;
      setCurrentDay(nextDay.dayNumber);
      setCurrentMessageIndex(0);
      onDayChange?.(nextDay.dayNumber, oldDay);
      return true;
    }

    // Simulation complete
    setStatus('completed');
    stopInterval();
    onSimulationComplete?.();
    return false;
  }, [dataset, currentDay, currentMessageIndex, stopInterval, onDayChange, onSimulationComplete]);

  const stepForward = useCallback(async (): Promise<void> => {
    if (!dataset || status === 'completed') return;
    if (processingRef.current) return;

    // If not playing, pause first
    setStatus('paused');
    stopInterval();

    // Process current message
    await processCurrentMessage();

    // Then advance
    advanceToNextMessage();
  }, [dataset, status, stopInterval, processCurrentMessage, advanceToNextMessage]);

  const stepBackward = useCallback(() => {
    if (!dataset) return;

    setStatus('paused');
    stopInterval();

    const currentDayData = dataset.days.find((d) => d.dayNumber === currentDay);
    if (!currentDayData) return;

    // Move back in current day
    if (currentMessageIndex > 0) {
      setCurrentMessageIndex((prev) => prev - 1);
      return;
    }

    // Move to previous day
    const currentDayIndex = dataset.days.findIndex((d) => d.dayNumber === currentDay);
    if (currentDayIndex > 0) {
      const prevDay = dataset.days[currentDayIndex - 1];
      const oldDay = currentDay;
      setCurrentDay(prevDay.dayNumber);
      setCurrentMessageIndex(prevDay.messages.length - 1);
      onDayChange?.(prevDay.dayNumber, oldDay);
    }
  }, [dataset, currentDay, currentMessageIndex, stopInterval, onDayChange]);

  const play = useCallback(() => {
    if (!dataset || status === 'completed') return;

    setStatus('playing');
    stopInterval();

    // Create interval for auto-advance
    const intervalMs = Math.max(MIN_INTERVAL_MS, BASE_INTERVAL_MS / speed);
    intervalRef.current = setInterval(async () => {
      if (!mountedRef.current || processingRef.current) return;

      // Process current message
      await processCurrentMessage();

      // Advance to next
      advanceToNextMessage();
    }, intervalMs);
  }, [dataset, status, speed, stopInterval, processCurrentMessage, advanceToNextMessage]);

  const pause = useCallback(() => {
    setStatus('paused');
    stopInterval();
  }, [stopInterval]);

  const reset = useCallback(async (): Promise<void> => {
    setStatus('idle');
    stopInterval();
    setCurrentDay(1);
    setCurrentMessageIndex(0);
    setError(null);

    if (!dataset) return;

    // Reset graph and create new sessions
    await resetGraph();

    const [newNoMemorySession, newWithKGSession] = await Promise.all([
      createSession('no_memory', dataset.id),
      createSession('with_kg', dataset.id),
    ]);

    if (mountedRef.current) {
      setNoMemorySession(newNoMemorySession);
      setWithKGSession(newWithKGSession);
    }
  }, [dataset, stopInterval, resetGraph, createSession]);

  const skipDay = useCallback(() => {
    if (!dataset) return;

    setStatus('paused');
    stopInterval();

    const currentDayIndex = dataset.days.findIndex((d) => d.dayNumber === currentDay);
    if (currentDayIndex + 1 < dataset.days.length) {
      const nextDay = dataset.days[currentDayIndex + 1];
      const oldDay = currentDay;
      setCurrentDay(nextDay.dayNumber);
      setCurrentMessageIndex(0);
      onDayChange?.(nextDay.dayNumber, oldDay);
    }
  }, [dataset, currentDay, stopInterval, onDayChange]);

  const skipTo = useCallback(
    (dayNumber: number, messageIndex: number) => {
      if (!dataset) return;

      const dayExists = dataset.days.some((d) => d.dayNumber === dayNumber);
      if (!dayExists) return;

      const dayData = dataset.days.find((d) => d.dayNumber === dayNumber);
      if (!dayData || messageIndex >= dayData.messages.length) return;

      setStatus('paused');
      stopInterval();

      const oldDay = currentDay;
      setCurrentDay(dayNumber);
      setCurrentMessageIndex(messageIndex);

      if (dayNumber !== oldDay) {
        onDayChange?.(dayNumber, oldDay);
      }
    },
    [dataset, currentDay, stopInterval, onDayChange]
  );

  const setSpeed = useCallback(
    (newSpeed: number) => {
      setSpeedState(newSpeed);

      // If playing, restart interval with new speed
      if (status === 'playing' && intervalRef.current) {
        stopInterval();

        const intervalMs = Math.max(MIN_INTERVAL_MS, BASE_INTERVAL_MS / newSpeed);
        intervalRef.current = setInterval(async () => {
          if (!mountedRef.current || processingRef.current) return;
          await processCurrentMessage();
          advanceToNextMessage();
        }, intervalMs);
      }
    },
    [status, stopInterval, processCurrentMessage, advanceToNextMessage]
  );

  const loadDataset = useCallback(
    async (newDataset: Dataset): Promise<void> => {
      setStatus('idle');
      stopInterval();
      setDataset(newDataset);
      setCurrentDay(1);
      setCurrentMessageIndex(0);
      setError(null);

      // Reset graph and create new sessions
      await resetGraph();

      const [newNoMemorySession, newWithKGSession] = await Promise.all([
        createSession('no_memory', newDataset.id),
        createSession('with_kg', newDataset.id),
      ]);

      if (mountedRef.current) {
        setNoMemorySession(newNoMemorySession);
        setWithKGSession(newWithKGSession);
      }
    },
    [stopInterval, resetGraph, createSession]
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const getCurrentMessage = useCallback((): DatasetMessage | null => {
    if (!dataset) return null;
    const dayData = dataset.days.find((d) => d.dayNumber === currentDay);
    if (!dayData) return null;
    return dayData.messages[currentMessageIndex] ?? null;
  }, [dataset, currentDay, currentMessageIndex]);

  const getCurrentDayMessages = useCallback((): DatasetMessage[] => {
    if (!dataset) return [];
    const dayData = dataset.days.find((d) => d.dayNumber === currentDay);
    return dayData?.messages ?? [];
  }, [dataset, currentDay]);

  // ==================== Effects ====================

  // Mount/unmount tracking
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopInterval();
    };
  }, [stopInterval]);

  // Initialize sessions when dataset changes
  useEffect(() => {
    if (!dataset) return;

    const initializeSessions = async () => {
      const [newNoMemorySession, newWithKGSession] = await Promise.all([
        createSession('no_memory', dataset.id),
        createSession('with_kg', dataset.id),
      ]);

      if (mountedRef.current) {
        setNoMemorySession(newNoMemorySession);
        setWithKGSession(newWithKGSession);
      }
    };

    initializeSessions();
  }, [dataset, createSession]);

  // ==================== Return ====================

  return {
    // State
    status,
    currentDay,
    currentMessageIndex,
    speed,
    isProcessing,
    noMemorySession,
    withKGSession,
    error,
    progress,
    dataset,

    // Actions
    play,
    pause,
    stepForward,
    stepBackward,
    reset,
    skipDay,
    skipTo,
    setSpeed,
    loadDataset,
    clearError,
    getCurrentMessage,
    getCurrentDayMessages,
  };
}

export default useSimulation;
