'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { ChatWindow } from '@/components/chat';
import { ProviderSelector, ModelSelector } from '@/components/settings';
import { Badge, Button } from '@/components/ui';
import type {
  Message,
  ConversationSession,
  KnowledgeGraph,
  GraphStats,
  GraphNode,
  HealthStatus,
  AIProvider,
} from '@/lib/types';

// Dynamically import GraphVisualization with SSR disabled
const GraphVisualization = dynamic(
  () => import('@/components/graph/GraphVisualization').then((mod) => mod.GraphVisualization),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg h-full w-full min-h-[200px]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Cargando grafo...</span>
        </div>
      </div>
    ),
  }
);

// ==================== Types ====================

interface ChatPageState {
  // Chat settings
  provider: AIProvider;
  model: string;
  useKnowledgeGraph: boolean;

  // Session
  session: ConversationSession | null;

  // Graph
  graph: KnowledgeGraph;
  graphStats: GraphStats;
  selectedNode: GraphNode | null;

  // UI
  isLoading: boolean;
  isInitialized: boolean;
  isTyping: boolean;
  isStreaming: boolean;
  streamingContent: string;
  systemStatus: HealthStatus;
  ollamaModels: string[];
  error: string | null;
}

const initialState: ChatPageState = {
  provider: 'ollama',
  model: 'llama3.2:3b',
  useKnowledgeGraph: true,
  session: null,
  graph: { nodes: [], relations: [] },
  graphStats: { totalNodes: 0, totalRelations: 0, nodesByType: {}, relationsByType: {} },
  selectedNode: null,
  isLoading: true,
  isInitialized: false,
  isTyping: false,
  isStreaming: false,
  streamingContent: '',
  systemStatus: 'healthy',
  ollamaModels: [],
  error: null,
};

// ==================== Component ====================

export default function ChatPage() {
  const [state, setState] = useState<ChatPageState>(initialState);

  // ==================== Data Fetching ====================

  const fetchHealthStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/health');
      const result = await response.json();
      return {
        status: result.status as HealthStatus,
        ollamaModels: result.ollamaModels || [],
      };
    } catch {
      return { status: 'unhealthy' as HealthStatus, ollamaModels: [] };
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
    async (agentType: 'no_memory' | 'with_kg', provider: AIProvider, model: string) => {
      try {
        const response = await fetch('/api/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `Chat ${agentType} - ${new Date().toISOString()}`,
            agentType,
            modelProvider: provider,
            modelName: model,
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

  // ==================== Chat Handlers ====================

  const extractEntities = useCallback(async (text: string) => {
    if (!state.useKnowledgeGraph) return;

    try {
      await fetch('/api/graph/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, insertIntoGraph: true }),
      });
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
  }, [state.useKnowledgeGraph, fetchGraph, fetchGraphStats]);

  const handleSendMessage = useCallback(
    async (content: string) => {
      if (!state.session || state.isTyping || state.isStreaming) return;

      const userMessage: Message = {
        id: crypto.randomUUID(),
        sessionId: state.session.id,
        role: 'user',
        content,
        createdAt: new Date(),
      };

      // Add user message to UI immediately and start streaming state
      setState((prev) => ({
        ...prev,
        session: prev.session
          ? {
              ...prev.session,
              messages: [...prev.session.messages, userMessage],
            }
          : null,
        isTyping: true,
        isStreaming: true,
        streamingContent: '',
      }));

      // Extract entities in parallel (don't block chat)
      extractEntities(content);

      try {
        // Use streaming endpoints for real-time response display
        const endpoint = state.useKnowledgeGraph
          ? '/api/chat/with-kg/stream'
          : '/api/chat/no-memory/stream';

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: state.session.id,
            message: content,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Error de conexión' }));
          throw new Error(errorData.error || `HTTP ${response.status}`);
        }

        // Handle streaming response
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No se pudo iniciar el streaming');
        }

        const decoder = new TextDecoder();
        let fullContent = '';

        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          fullContent += chunk;

          // Update streaming content in real-time
          setState((prev) => ({
            ...prev,
            streamingContent: fullContent,
          }));
        }

        // Streaming complete - add the full message to the session
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          sessionId: state.session.id,
          role: 'assistant',
          content: fullContent,
          createdAt: new Date(),
        };

        setState((prev) => ({
          ...prev,
          session: prev.session
            ? {
                ...prev.session,
                messages: [...prev.session.messages, assistantMessage],
              }
            : null,
          isTyping: false,
          isStreaming: false,
          streamingContent: '',
        }));

      } catch (error) {
        console.error('Failed to send message:', error);
        setState((prev) => ({
          ...prev,
          isTyping: false,
          isStreaming: false,
          streamingContent: '',
          error: error instanceof Error ? error.message : 'Error de conexión'
        }));
      }
    },
    [state.session, state.isTyping, state.isStreaming, state.useKnowledgeGraph, extractEntities]
  );

  // ==================== Settings Handlers ====================

  const handleProviderChange = useCallback(async (provider: AIProvider) => {
    setState((prev) => ({ ...prev, provider, isLoading: true }));

    // Get default model for provider
    const defaultModels: Record<AIProvider, string> = {
      ollama: 'llama3.2:3b',
      openai: 'gpt-4o-mini',
      anthropic: 'claude-3-5-sonnet-20241022',
      google: 'gemini-2.5-flash',
      groq: 'llama-3.1-8b-instant',
      fireworks: 'accounts/fireworks/models/llama-v3p1-8b-instruct',
    };
    const model = defaultModels[provider];

    // Create new session with new provider
    const agentType = state.useKnowledgeGraph ? 'with_kg' : 'no_memory';
    const session = await createSession(agentType, provider, model);

    setState((prev) => ({
      ...prev,
      provider,
      model,
      session,
      isLoading: false,
    }));
  }, [state.useKnowledgeGraph, createSession]);

  const handleModelChange = useCallback(async (model: string) => {
    setState((prev) => ({ ...prev, model, isLoading: true }));

    // Create new session with new model
    const agentType = state.useKnowledgeGraph ? 'with_kg' : 'no_memory';
    const session = await createSession(agentType, state.provider, model);

    setState((prev) => ({
      ...prev,
      model,
      session,
      isLoading: false,
    }));
  }, [state.useKnowledgeGraph, state.provider, createSession]);

  const handleKGToggle = useCallback(async () => {
    const newUseKG = !state.useKnowledgeGraph;
    setState((prev) => ({ ...prev, useKnowledgeGraph: newUseKG, isLoading: true }));

    // Create new session with appropriate agent type
    const agentType = newUseKG ? 'with_kg' : 'no_memory';
    const session = await createSession(agentType, state.provider, state.model);

    setState((prev) => ({
      ...prev,
      useKnowledgeGraph: newUseKG,
      session,
      isLoading: false,
    }));
  }, [state.useKnowledgeGraph, state.provider, state.model, createSession]);

  const handleClearChat = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));

    const agentType = state.useKnowledgeGraph ? 'with_kg' : 'no_memory';
    const session = await createSession(agentType, state.provider, state.model);

    setState((prev) => ({
      ...prev,
      session,
      isLoading: false,
    }));
  }, [state.useKnowledgeGraph, state.provider, state.model, createSession]);

  const handleResetGraph = useCallback(async () => {
    try {
      await fetch('/api/graph/reset', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: true }),
      });

      const [graph, graphStats] = await Promise.all([fetchGraph(), fetchGraphStats()]);
      setState((prev) => ({ ...prev, graph, graphStats }));
    } catch (error) {
      console.error('Failed to reset graph:', error);
    }
  }, [fetchGraph, fetchGraphStats]);

  const handleNodeSelect = useCallback((node: GraphNode | null) => {
    setState((prev) => ({ ...prev, selectedNode: node }));
  }, []);

  // ==================== Initialization ====================

  useEffect(() => {
    const initialize = async () => {
      const [healthData, config, graph, graphStats] = await Promise.all([
        fetchHealthStatus(),
        fetchConfig(),
        fetchGraph(),
        fetchGraphStats(),
      ]);

      const agentType = 'with_kg'; // Start with KG enabled
      const session = await createSession(agentType, config.provider, config.model);

      setState((prev) => ({
        ...prev,
        provider: config.provider,
        model: config.model,
        session,
        graph,
        graphStats,
        systemStatus: healthData.status,
        ollamaModels: healthData.ollamaModels,
        isLoading: false,
        isInitialized: true,
      }));
    };

    initialize();
  }, [fetchHealthStatus, fetchConfig, fetchGraph, fetchGraphStats, createSession]);

  // ==================== Render ====================

  const messages = state.session?.messages ?? [];
  const tokensUsed = messages.reduce((sum, m) => sum + (m.tokensUsed ?? 0), 0);

  if (!state.isInitialized) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-600 dark:text-gray-400">Cargando chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-100 dark:bg-gray-900 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Chat con Memoria</h1>
            <Badge
              variant={
                state.systemStatus === 'healthy'
                  ? 'success'
                  : state.systemStatus === 'degraded'
                    ? 'warning'
                    : 'error'
              }
              size="sm"
            >
              {state.systemStatus}
            </Badge>
          </div>

          {/* Settings */}
          <div className="flex items-center gap-4">
            {/* Provider Selector */}
            <div className="w-40">
              <ProviderSelector
                value={state.provider}
                onChange={handleProviderChange}
                label=""
                showDescription={false}
                size="sm"
                disabled={state.isLoading}
              />
            </div>

            {/* Model Selector */}
            <div className="w-48">
              <ModelSelector
                provider={state.provider}
                value={state.model}
                onChange={handleModelChange}
                label=""
                size="sm"
                disabled={state.isLoading}
                ollamaModels={state.ollamaModels}
                allowCustom
              />
            </div>

            {/* KG Toggle */}
            <button
              onClick={handleKGToggle}
              disabled={state.isLoading}
              className={`
                px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2
                ${state.useKnowledgeGraph
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-2 border-green-500'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 border-2 border-transparent'
                }
                ${state.isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-md'}
              `}
            >
              <span className={state.useKnowledgeGraph ? 'text-green-500' : 'text-gray-400'}>
                {state.useKnowledgeGraph ? '🧠' : '❌'}
              </span>
              Memoria KG
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-h-0 overflow-hidden flex">
        {/* Chat Panel */}
        <div className="flex-1 flex flex-col p-4">
          <div className="flex-1 min-h-0">
            <ChatWindow
              title={state.useKnowledgeGraph ? 'Chat con Knowledge Graph' : 'Chat sin Memoria'}
              agentType={state.useKnowledgeGraph ? 'with_kg' : 'no_memory'}
              messages={messages}
              modelProvider={state.provider}
              modelName={state.model}
              tokensUsed={tokensUsed}
              isConnected={state.systemStatus !== 'unhealthy'}
              isLoading={state.isLoading}
              isTyping={state.isTyping}
              isStreaming={state.isStreaming}
              streamingContent={state.streamingContent}
              showMetadata
              onSendMessage={handleSendMessage}
              emptyMessage={state.useKnowledgeGraph
                ? "Escribe algo para empezar. El agente recordará lo que le digas usando el Knowledge Graph."
                : "Escribe algo para empezar. Este agente NO tiene memoria entre mensajes."
              }
              typingLabel={state.useKnowledgeGraph ? 'Conectando con el modelo...' : 'Conectando...'}
            />
          </div>

          {/* Chat Actions */}
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearChat}
              disabled={state.isLoading || messages.length === 0}
            >
              Limpiar Chat
            </Button>
          </div>
        </div>

        {/* Graph Panel (only visible when KG is enabled) */}
        {state.useKnowledgeGraph && (
          <div className="w-[500px] border-l border-gray-200 dark:border-gray-700 flex flex-col p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Knowledge Graph</h2>
              <div className="flex items-center gap-2">
                <Badge variant="info" size="sm">
                  {state.graphStats.totalNodes} nodos
                </Badge>
                <Badge variant="info" size="sm">
                  {state.graphStats.totalRelations} relaciones
                </Badge>
              </div>
            </div>

            <div className="flex-1 min-h-0 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <GraphVisualization
                graph={state.graph}
                stats={state.graphStats}
                onNodeSelect={handleNodeSelect}
                selectedNode={state.selectedNode}
                isLoading={state.isLoading}
                className="h-full w-full"
              />
            </div>

            {/* Graph Actions */}
            <div className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetGraph}
                disabled={state.isLoading || state.graphStats.totalNodes === 0}
              >
                Reiniciar Grafo
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Info Banner */}
      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-6 py-3 flex-shrink-0">
        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
          <div className="flex items-center gap-4">
            {state.useKnowledgeGraph ? (
              <>
                <span className="flex items-center gap-2">
                  <span className="text-green-500">✓</span>
                  El agente extrae entidades y relaciones de tus mensajes
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-green-500">✓</span>
                  Usa el contexto del grafo para responder mejor
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-2">
                  <span className="text-red-500">✗</span>
                  Sin extracción de entidades
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-red-500">✗</span>
                  Sin contexto de memoria
                </span>
              </>
            )}
          </div>
          <div className="text-xs">
            Proba a contarle cosas sobre vos y luego preguntarle. {state.useKnowledgeGraph ? 'Con' : 'Sin'} memoria habilitada.
          </div>
        </div>
      </footer>
    </div>
  );
}
