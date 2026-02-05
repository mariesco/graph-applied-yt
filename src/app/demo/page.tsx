'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { SplitView, SimulationControls, DatasetSelector } from '@/components/demo';
import { ChatWindow } from '@/components/chat';
import { Badge, RecordingModeToggle } from '@/components/ui';
import { useRecordingMode } from '@/hooks/useRecordingMode';
import type {
  Dataset,
  Message,
  ConversationSession,
  KnowledgeGraph,
  GraphStats,
  GraphNode,
  SimulationStatus,
  HealthStatus,
  AIProvider,
} from '@/lib/types';

// Dynamically import GraphVisualization with SSR disabled
// react-force-graph-2d requires browser APIs (window, canvas)
const GraphVisualization = dynamic(
  () => import('@/components/graph/GraphVisualization').then((mod) => mod.GraphVisualization),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center bg-gray-50 rounded-lg h-full w-full min-h-[200px]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-600">Loading graph...</span>
        </div>
      </div>
    ),
  }
);

// ==================== Types ====================

interface DemoPageState {
  // Data
  datasets: Dataset[];
  selectedDatasetId: string;
  noMemorySession: ConversationSession | null;
  withKGSession: ConversationSession | null;
  graph: KnowledgeGraph;
  graphStats: GraphStats;
  selectedNode: GraphNode | null;

  // Simulation
  simulationStatus: SimulationStatus;
  currentDay: number;
  currentMessageIndex: number;
  speed: number;

  // UI
  isLoading: boolean;
  isInitialized: boolean;
  systemStatus: HealthStatus;
  error: string | null;

  // Message processing
  isProcessingMessage: boolean;
  noMemoryTyping: boolean;
  withKGTyping: boolean;

  // AI Config (from settings)
  chatProvider: AIProvider;
  chatModel: string;
}

const initialState: DemoPageState = {
  datasets: [],
  selectedDatasetId: '',
  noMemorySession: null,
  withKGSession: null,
  graph: { nodes: [], relations: [] },
  graphStats: { totalNodes: 0, totalRelations: 0, nodesByType: {}, relationsByType: {} },
  selectedNode: null,
  simulationStatus: 'idle',
  currentDay: 1,
  currentMessageIndex: 0,
  speed: 1,
  isLoading: true,
  isInitialized: false,
  systemStatus: 'healthy',
  error: null,
  isProcessingMessage: false,
  noMemoryTyping: false,
  withKGTyping: false,
  chatProvider: 'ollama',
  chatModel: 'llama3.2:3b',
};

// ==================== Component ====================

export default function DemoPage() {
  const [state, setState] = useState<DemoPageState>(initialState);
  const simulationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isProcessingRef = useRef(false);
  const advanceSimulationRef = useRef<(() => void) | null>(null);
  const { isRecording, settings } = useRecordingMode();

  // Computed values
  const currentDataset = state.datasets.find((d) => d.id === state.selectedDatasetId);
  const currentDay = currentDataset?.days.find((d) => d.dayNumber === state.currentDay);
  const totalDays = currentDataset?.days.length ?? 0;
  const totalMessagesInDay = currentDay?.messages.length ?? 0;

  // Calculate progress
  const calculateProgress = useCallback(() => {
    if (!currentDataset) return 0;
    let totalMessages = 0;
    let messagesCompleted = 0;

    for (const day of currentDataset.days) {
      for (let i = 0; i < day.messages.length; i++) {
        totalMessages++;
        if (
          day.dayNumber < state.currentDay ||
          (day.dayNumber === state.currentDay && i < state.currentMessageIndex)
        ) {
          messagesCompleted++;
        }
      }
    }

    return totalMessages > 0 ? Math.round((messagesCompleted / totalMessages) * 100) : 0;
  }, [currentDataset, state.currentDay, state.currentMessageIndex]);

  // ==================== Data Fetching ====================

  const fetchDatasets = useCallback(async () => {
    try {
      const response = await fetch('/api/dataset');
      const result = await response.json();
      if (result.success && result.data?.datasets) {
        // Convert to full Dataset format for DatasetSelector
        const datasetsPromises = result.data.datasets.map(
          async (d: { id: string; name: string }) => {
            const fullResponse = await fetch(`/api/dataset/${d.id}`);
            const fullResult = await fullResponse.json();
            return fullResult.data?.dataset || null;
          }
        );
        const fullDatasets = (await Promise.all(datasetsPromises)).filter(
          (d: Dataset | null): d is Dataset => d !== null
        );
        return fullDatasets;
      }
    } catch (error) {
      console.error('Failed to fetch datasets:', error);
    }
    return [];
  }, []);

  const fetchHealthStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/health');
      const result = await response.json();
      return result.status as HealthStatus;
    } catch {
      return 'unhealthy' as HealthStatus;
    }
  }, []);

  const fetchConfig = useCallback(async () => {
    try {
      const response = await fetch('/api/config');
      const result = await response.json();
      if (result.success && result.data?.aiProviders?.chat) {
        return {
          provider: result.data.aiProviders.chat.provider as AIProvider,
          model: result.data.aiProviders.chat.model as string,
        };
      }
    } catch (error) {
      console.error('Failed to fetch config:', error);
    }
    return { provider: 'ollama' as AIProvider, model: 'llama3.2:3b' };
  }, []);

  const fetchGraph = useCallback(async () => {
    try {
      const response = await fetch('/api/graph');
      const result = await response.json();
      if (result.success && result.data) {
        return result.data as KnowledgeGraph;
      }
    } catch (error) {
      console.error('Failed to fetch graph:', error);
    }
    return { nodes: [], relations: [] } as KnowledgeGraph;
  }, []);

  const fetchGraphStats = useCallback(async () => {
    try {
      const response = await fetch('/api/graph/stats');
      const result = await response.json();
      if (result.success && result.data) {
        return result.data as GraphStats;
      }
    } catch (error) {
      console.error('Failed to fetch graph stats:', error);
    }
    return { totalNodes: 0, totalRelations: 0, nodesByType: {}, relationsByType: {} } as GraphStats;
  }, []);

  const createSession = useCallback(
    async (agentType: 'no_memory' | 'with_kg', datasetId: string) => {
      try {
        const response = await fetch('/api/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `Demo ${agentType} - ${datasetId}`,
            agentType,
            modelProvider: 'ollama' as AIProvider,
            modelName: 'llama3.2:3b',
            datasetId,
          }),
        });
        const result = await response.json();
        if (result.success && result.data?.session) {
          return result.data.session as ConversationSession;
        }
      } catch (error) {
        console.error(`Failed to create ${agentType} session:`, error);
      }
      return null;
    },
    []
  );

  // ==================== Simulation Control ====================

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
        const result = await response.json();
        if (result.success && result.data?.message) {
          return result.data.message as Message;
        }
      } catch (error) {
        console.error(`Failed to send message to ${agentType}:`, error);
      }
      return null;
    },
    []
  );

  const extractEntities = useCallback(async (text: string) => {
    try {
      const response = await fetch('/api/graph/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, insertIntoGraph: true }),
      });
      await response.json();
      // After extraction, refresh the graph
      const [newGraph, newStats] = await Promise.all([fetchGraph(), fetchGraphStats()]);
      setState((prev) => ({
        ...prev,
        graph: newGraph,
        graphStats: newStats,
      }));
    } catch (error) {
      console.error('Failed to extract entities:', error);
    }
  }, [fetchGraph, fetchGraphStats]);

  const processCurrentMessage = useCallback(async () => {
    // Use ref for synchronous check to prevent race conditions
    if (isProcessingRef.current) return;
    if (!currentDay || state.isProcessingMessage) return;
    if (state.currentMessageIndex >= currentDay.messages.length) return;

    const messageData = currentDay.messages[state.currentMessageIndex];
    if (!messageData || !state.noMemorySession || !state.withKGSession) return;

    // Set ref immediately before async operations
    isProcessingRef.current = true;

    setState((prev) => ({
      ...prev,
      isProcessingMessage: true,
      noMemoryTyping: true,
      withKGTyping: true,
    }));

    // Create user messages for both sessions
    const userMessage: Message = {
      id: crypto.randomUUID(),
      sessionId: '',
      role: 'user',
      content: messageData.content,
      dayNumber: state.currentDay,
      messageIndex: state.currentMessageIndex,
      createdAt: new Date(),
    };

    // Add user messages to UI immediately
    setState((prev) => ({
      ...prev,
      noMemorySession: prev.noMemorySession
        ? {
            ...prev.noMemorySession,
            messages: [...prev.noMemorySession.messages, { ...userMessage, sessionId: prev.noMemorySession.id }],
          }
        : null,
      withKGSession: prev.withKGSession
        ? {
            ...prev.withKGSession,
            messages: [...prev.withKGSession.messages, { ...userMessage, sessionId: prev.withKGSession.id }],
          }
        : null,
    }));

    // Run extraction in parallel with chat (don't block chat on extraction)
    // The with-KG agent will use context from prior extractions
    const extractionPromise = extractEntities(messageData.content).catch((err) => {
      console.error('Entity extraction failed:', err);
    });

    // Send to both agents in parallel (don't wait for extraction)
    const [noMemoryResponse, withKGResponse] = await Promise.all([
      sendMessageToAgent(
        state.noMemorySession.id,
        'no_memory',
        messageData.content,
        state.currentDay,
        state.currentMessageIndex
      ),
      sendMessageToAgent(
        state.withKGSession.id,
        'with_kg',
        messageData.content,
        state.currentDay,
        state.currentMessageIndex
      ),
    ]);

    // Wait for extraction to complete in background (for next message's KG context)
    await extractionPromise;

    // Update state with responses, reset processing flag, and advance to next message
    isProcessingRef.current = false;
    setState((prev) => ({
      ...prev,
      noMemorySession:
        prev.noMemorySession && noMemoryResponse
          ? {
              ...prev.noMemorySession,
              messages: [...prev.noMemorySession.messages, noMemoryResponse],
            }
          : prev.noMemorySession,
      withKGSession:
        prev.withKGSession && withKGResponse
          ? {
              ...prev.withKGSession,
              messages: [...prev.withKGSession.messages, withKGResponse],
            }
          : prev.withKGSession,
      isProcessingMessage: false,
      noMemoryTyping: false,
      withKGTyping: false,
      // Advance to next message after processing
      currentMessageIndex: prev.currentMessageIndex + 1,
    }));
  }, [
    currentDay,
    state.isProcessingMessage,
    state.currentMessageIndex,
    state.noMemorySession,
    state.withKGSession,
    state.currentDay,
    extractEntities,
    sendMessageToAgent,
  ]);

  const advanceSimulation = useCallback(() => {
    if (!currentDataset || state.isProcessingMessage || isProcessingRef.current) return;

    const currentDayData = currentDataset.days.find((d) => d.dayNumber === state.currentDay);
    if (!currentDayData) return;

    // If there are more messages in current day, process the current one
    if (state.currentMessageIndex < currentDayData.messages.length) {
      processCurrentMessage();
      return;
    }

    // Current day is complete, move to next day
    const currentDayIndex = currentDataset.days.findIndex(
      (d) => d.dayNumber === state.currentDay
    );
    if (currentDayIndex + 1 < currentDataset.days.length) {
      const nextDay = currentDataset.days[currentDayIndex + 1];
      setState((prev) => ({
        ...prev,
        currentDay: nextDay.dayNumber,
        currentMessageIndex: 0,
      }));
    } else {
      // Simulation complete
      setState((prev) => ({ ...prev, simulationStatus: 'completed' }));
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
        simulationIntervalRef.current = null;
      }
    }
  }, [currentDataset, state.isProcessingMessage, state.currentDay, state.currentMessageIndex, processCurrentMessage]);

  // Keep ref updated with latest advanceSimulation
  useEffect(() => {
    advanceSimulationRef.current = advanceSimulation;
  }, [advanceSimulation]);

  // ==================== Control Handlers ====================

  const handlePlay = useCallback(() => {
    if (state.simulationStatus === 'completed') return;

    setState((prev) => ({ ...prev, simulationStatus: 'playing' }));

    // Start interval for auto-advance
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
    }

    const intervalMs = Math.max(500, 3000 / state.speed);
    simulationIntervalRef.current = setInterval(() => {
      // Use ref to always get the latest advanceSimulation function
      advanceSimulationRef.current?.();
    }, intervalMs);
  }, [state.simulationStatus, state.speed]);

  const handlePause = useCallback(() => {
    setState((prev) => ({ ...prev, simulationStatus: 'paused' }));
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
  }, []);

  const handleStepForward = useCallback(() => {
    if (state.simulationStatus === 'completed') return;
    setState((prev) => ({ ...prev, simulationStatus: 'paused' }));
    advanceSimulation();
  }, [state.simulationStatus, advanceSimulation]);

  const handleStepBackward = useCallback(() => {
    if (!currentDataset) return;

    setState((prev) => {
      if (prev.currentMessageIndex > 0) {
        return { ...prev, currentMessageIndex: prev.currentMessageIndex - 1, simulationStatus: 'paused' };
      }
      // Move to previous day
      const currentDayIndex = currentDataset.days.findIndex((d) => d.dayNumber === prev.currentDay);
      if (currentDayIndex > 0) {
        const prevDay = currentDataset.days[currentDayIndex - 1];
        return {
          ...prev,
          currentDay: prevDay.dayNumber,
          currentMessageIndex: prevDay.messages.length - 1,
          simulationStatus: 'paused',
        };
      }
      return { ...prev, simulationStatus: 'paused' };
    });
  }, [currentDataset]);

  const handleReset = useCallback(async () => {
    // Stop any running simulation
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }

    // Reset processing ref
    isProcessingRef.current = false;

    setState((prev) => ({
      ...prev,
      isLoading: true,
      simulationStatus: 'idle',
      currentDay: 1,
      currentMessageIndex: 0,
    }));

    // Reset graph
    try {
      await fetch('/api/graph/reset', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: true }),
      });
    } catch (error) {
      console.error('Failed to reset graph:', error);
    }

    // Create new sessions
    if (state.selectedDatasetId) {
      const [noMemorySession, withKGSession, graph, graphStats] = await Promise.all([
        createSession('no_memory', state.selectedDatasetId),
        createSession('with_kg', state.selectedDatasetId),
        fetchGraph(),
        fetchGraphStats(),
      ]);

      setState((prev) => ({
        ...prev,
        noMemorySession,
        withKGSession,
        graph,
        graphStats,
        isLoading: false,
      }));
    } else {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [state.selectedDatasetId, createSession, fetchGraph, fetchGraphStats]);

  const handleSkipDay = useCallback(() => {
    if (!currentDataset) return;

    const currentDayIndex = currentDataset.days.findIndex(
      (d) => d.dayNumber === state.currentDay
    );
    if (currentDayIndex + 1 < currentDataset.days.length) {
      const nextDay = currentDataset.days[currentDayIndex + 1];
      setState((prev) => ({
        ...prev,
        currentDay: nextDay.dayNumber,
        currentMessageIndex: 0,
        simulationStatus: 'paused',
      }));
    }
  }, [currentDataset, state.currentDay]);

  const handleSpeedChange = useCallback(
    (newSpeed: number) => {
      setState((prev) => ({ ...prev, speed: newSpeed }));

      // If playing, restart the interval with new speed
      if (state.simulationStatus === 'playing' && simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
        const intervalMs = Math.max(500, 3000 / newSpeed);
        simulationIntervalRef.current = setInterval(() => {
          advanceSimulationRef.current?.();
        }, intervalMs);
      }
    },
    [state.simulationStatus]
  );

  const handleDatasetChange = useCallback(
    async (datasetId: string) => {
      if (datasetId === state.selectedDatasetId) return;

      setState((prev) => ({
        ...prev,
        selectedDatasetId: datasetId,
        isLoading: true,
        simulationStatus: 'idle',
        currentDay: 1,
        currentMessageIndex: 0,
        noMemorySession: null,
        withKGSession: null,
      }));

      // NOTE: We do NOT reset the graph when changing datasets.
      // The knowledge graph persists across datasets - use the Reset button to clear it.
      // This allows users to switch back to a previous dataset without losing graph data.

      const [noMemorySession, withKGSession, graph, graphStats] = await Promise.all([
        createSession('no_memory', datasetId),
        createSession('with_kg', datasetId),
        fetchGraph(),
        fetchGraphStats(),
      ]);

      setState((prev) => ({
        ...prev,
        noMemorySession,
        withKGSession,
        graph,
        graphStats,
        isLoading: false,
      }));
    },
    [state.selectedDatasetId, createSession, fetchGraph, fetchGraphStats]
  );

  const handleNodeSelect = useCallback((node: GraphNode | null) => {
    setState((prev) => ({ ...prev, selectedNode: node }));
  }, []);

  // ==================== Initialization ====================

  useEffect(() => {
    const initialize = async () => {
      const [datasets, healthStatus, graph, graphStats, config] = await Promise.all([
        fetchDatasets(),
        fetchHealthStatus(),
        fetchGraph(),
        fetchGraphStats(),
        fetchConfig(),
      ]);

      if (datasets.length > 0) {
        const firstDatasetId = datasets[0].id;
        const [noMemorySession, withKGSession] = await Promise.all([
          createSession('no_memory', firstDatasetId),
          createSession('with_kg', firstDatasetId),
        ]);

        setState((prev) => ({
          ...prev,
          datasets,
          selectedDatasetId: firstDatasetId,
          noMemorySession,
          withKGSession,
          graph,
          graphStats,
          systemStatus: healthStatus,
          chatProvider: config.provider,
          chatModel: config.model,
          isLoading: false,
          isInitialized: true,
        }));
      } else {
        setState((prev) => ({
          ...prev,
          datasets: [],
          systemStatus: healthStatus,
          chatProvider: config.provider,
          chatModel: config.model,
          isLoading: false,
          isInitialized: true,
          error: 'No datasets available',
        }));
      }
    };

    initialize();
  }, [fetchDatasets, fetchHealthStatus, fetchGraph, fetchGraphStats, fetchConfig, createSession]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    };
  }, []);

  // ==================== Render ====================

  const noMemoryMessages = state.noMemorySession?.messages ?? [];
  const withKGMessages = state.withKGSession?.messages ?? [];

  // Calculate tokens
  const noMemoryTokens = noMemoryMessages.reduce((sum, m) => sum + (m.tokensUsed ?? 0), 0);
  const withKGTokens = withKGMessages.reduce((sum, m) => sum + (m.tokensUsed ?? 0), 0);

  if (!state.isInitialized) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-600 dark:text-gray-400">Loading demo...</p>
        </div>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 max-w-md text-center">
          <div className="text-red-500 text-5xl mb-4">!</div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Error</h2>
          <p className="text-gray-600 dark:text-gray-400">{state.error}</p>
        </div>
      </div>
    );
  }

  // Recording mode classes
  const recordingClasses = isRecording
    ? `${settings.largerFonts ? 'recording-larger-fonts' : ''} ${settings.highContrast ? 'recording-high-contrast' : ''} ${settings.hideNonEssential ? 'recording-hide-nonessential' : ''} ${settings.disableHoverEffects ? 'recording-no-hover' : ''}`
    : '';

  return (
    <div className={`h-screen bg-gray-100 dark:bg-gray-900 flex flex-col overflow-hidden ${recordingClasses}`}>
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Memory Agent Comparison</h1>
            <Badge
              variant={
                state.systemStatus === 'healthy'
                  ? 'success'
                  : state.systemStatus === 'degraded'
                    ? 'warning'
                    : 'error'
              }
              size="sm"
              className={isRecording && settings.hideNonEssential ? 'recording-hide' : ''}
            >
              {state.systemStatus}
            </Badge>
          </div>
          <div className="flex items-center gap-4">
            <RecordingModeToggle size="sm" showLabel />
            <div className="w-64">
              {state.datasets.length > 0 && (
                <DatasetSelector
                  datasets={state.datasets}
                  selectedDatasetId={state.selectedDatasetId}
                  onChange={handleDatasetChange}
                  isLoading={state.isLoading}
                  showDetails={false}
                  size="sm"
                />
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-h-0 overflow-hidden">
        <SplitView
          leftTitle="Without Memory"
          centerTitle="With Knowledge Graph"
          rightTitle="Knowledge Graph"
          initialLeftWidth={33}
          initialRightWidth={34}
          leftPanel={
            <ChatWindow
              title="No Memory Agent"
              agentType="no_memory"
              messages={noMemoryMessages}
              modelProvider={state.chatProvider}
              modelName={state.chatModel}
              tokensUsed={noMemoryTokens}
              isConnected={state.systemStatus !== 'unhealthy'}
              isLoading={state.isProcessingMessage}
              isTyping={state.noMemoryTyping}
              showMetadata
              readOnly
              emptyMessage="Start the simulation to see responses"
            />
          }
          centerPanel={
            <ChatWindow
              title="Knowledge Graph Agent"
              agentType="with_kg"
              messages={withKGMessages}
              modelProvider={state.chatProvider}
              modelName={state.chatModel}
              tokensUsed={withKGTokens}
              isConnected={state.systemStatus !== 'unhealthy'}
              isLoading={state.isProcessingMessage}
              isTyping={state.withKGTyping}
              showMetadata
              readOnly
              emptyMessage="Start the simulation to see responses"
            />
          }
          rightPanel={
            <div className="h-full w-full">
              <GraphVisualization
                graph={state.graph}
                stats={state.graphStats}
                onNodeSelect={handleNodeSelect}
                selectedNode={state.selectedNode}
                isLoading={state.isLoading}
                className="h-full w-full"
              />
            </div>
          }
          className="h-full"
        />
      </main>

      {/* Simulation Controls */}
      <SimulationControls
        status={state.simulationStatus}
        currentDay={state.currentDay}
        totalDays={totalDays}
        currentMessageIndex={state.currentMessageIndex}
        totalMessagesInDay={totalMessagesInDay}
        progressPercent={calculateProgress()}
        speed={state.speed}
        disabled={state.isLoading || state.isProcessingMessage}
        onPlay={handlePlay}
        onPause={handlePause}
        onStepForward={handleStepForward}
        onStepBackward={handleStepBackward}
        onReset={handleReset}
        onSkipDay={handleSkipDay}
        onSpeedChange={handleSpeedChange}
      />
    </div>
  );
}
