# Memory Agent Comparison System - Product Requirements Document

**Version:** 1.0  
**Date:** 2025-02-02  
**Status:** Draft  
**Author:** [Tu Nombre]

---

## 1. Executive Summary

Sistema de demostración y evaluación que compara un agente de IA sin memoria persistente versus un agente que utiliza Knowledge Graph (KG) para mantener información del usuario a través del tiempo.

**Problema que resuelve:** Los LLMs no tienen memoria persistente por defecto, lo que limita su utilidad en aplicaciones que requieren contexto histórico del usuario. Este proyecto demuestra visualmente la diferencia y proporciona métricas cuantificables.

**Beneficiarios:**
- Creadores de contenido tech que quieren entender y explicar el concepto
- Desarrolladores que quieren implementar memoria en sus agentes
- Audiencia del video de YouTube que aprenderá sobre Knowledge Graphs

**Propósito principal:** Crear material visual y demostrativo para un video de YouTube titulado "Cómo hacer que tu agente no se olvide nada".

---

## 2. Goals & Success Metrics

### Goals
- Demostrar claramente la diferencia entre un agente sin memoria vs uno con Knowledge Graph
- Proveer métricas cuantificables que muestren la superioridad del enfoque con KG
- Crear una UI visualmente atractiva que muestre el grafo creciendo en tiempo real
- Soportar múltiples providers de LLM (cloud y local con Ollama)
- Validar todas las features usando modelos locales de Ollama y Claude Code Chrome extension
- Generar material de calidad para el video de YouTube

### Success Metrics (Future)
- **Precisión de respuestas:** El agente con KG debe superar el 90% de precisión vs <30% del agente sin memoria
- **Tasa de alucinación:** El agente con KG debe tener <10% de alucinaciones vs >40% sin memoria
- **Eficiencia de tokens:** El agente con KG debe usar menos tokens por query al no necesitar repetir contexto
- **Visualización:** El grafo debe renderizar fluidamente con animaciones suaves (60fps)
- **Compatibilidad:** Debe funcionar con al menos 3 providers cloud + Ollama local
- **Validación:** Todos los features deben ser testeados con Ollama local antes de release

---

## 3. User Personas

1. **Creador de Contenido (Usuario Principal)** - Persona que graba el video de YouTube. Necesita una demo visualmente impactante, controles intuitivos para la simulación, y métricas claras para mostrar en pantalla.

2. **Desarrollador Curioso (Usuario Secundario)** - Persona que ve el video y quiere clonar el repo para experimentar. Necesita código claro, documentación, y configuración flexible para probar con diferentes modelos (incluyendo locales con Ollama).

3. **Evaluador Técnico (Usuario Secundario)** - Persona que quiere validar las afirmaciones del video. Necesita poder reproducir los experimentos y ver los datos crudos de evaluación.

---

## 4. Feature Scope

### 4.1 MVP (Phase 1) - Core Demo System

**Priority: HIGHEST**

Sistema funcional que permite demostrar la diferencia entre ambos agentes con visualización en tiempo real.

| Feature | Description | Priority |
|---------|-------------|----------|
| Split-View Chat Interface | Dos ventanas de chat lado a lado (sin memoria vs con KG) que reciben los mismos mensajes | P0 |
| Knowledge Graph Storage | Almacenamiento de entidades y relaciones en PostgreSQL con Apache AGE | P0 |
| Entity Extraction | Extracción automática de entidades y relaciones de los mensajes del usuario | P0 |
| Graph Visualization | Visualización en tiempo real del KG con animaciones al agregar nodos/relaciones | P0 |
| Dataset Loader | Carga de conversaciones pre-definidas simulando múltiples días | P0 |
| Simulation Controls | Controles play/pause/step/reset para la demo | P0 |
| Multi-Provider Support | Soporte para OpenAI, Anthropic, Google, Groq y Ollama (local) | P0 |
| Environment Configuration | Todas las configuraciones de modelos via variables de entorno | P0 |

### 4.2 Phase 2 - Evaluation System

**Priority: HIGH**

| Feature | Description | Priority |
|---------|-------------|----------|
| Evaluation Runner | Sistema que ejecuta las preguntas de evaluación en ambos agentes | P1 |
| LLM-as-Judge | Evaluación automatizada de respuestas usando otro LLM | P1 |
| Metrics Dashboard | Panel con métricas comparativas y gráficos | P1 |
| Results Export | Exportar resultados en JSON/CSV para análisis | P1 |
| Category Breakdown | Métricas desglosadas por categoría y dificultad | P1 |
| Ollama Validation Mode | Modo especial para validar features con modelos locales | P1 |

### 4.3 Phase 3 - Polish & Extras

**Priority: MEDIUM**

| Feature | Description | Priority |
|---------|-------------|----------|
| Graph Filters | Filtrar nodos por tipo en la visualización | P2 |
| Conversation History | Ver historial completo de conversaciones pasadas | P2 |
| Custom Dataset Upload | Permitir cargar datasets personalizados | P2 |
| Speed Controls | Control de velocidad de la simulación | P2 |
| Dark/Light Mode | Tema oscuro para mejor visualización en video | P2 |
| Recording Mode | Modo optimizado para grabación de pantalla | P2 |
| E2E Tests with Claude Code | Tests automatizados usando Claude Code Chrome extension | P2 |

---

## 5. Data Model

### 5.1 PostgreSQL Tables (Standard)

```sql
-- Habilitar extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS age;
LOAD 'age';
SET search_path = ag_catalog, "$user", public;

-- Tabla de sesiones de conversación
CREATE TABLE conversation_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  agent_type VARCHAR(20) NOT NULL CHECK (agent_type IN ('no_memory', 'with_kg')),
  model_provider VARCHAR(50) NOT NULL,
  model_name VARCHAR(100) NOT NULL,
  dataset_id VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de mensajes
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES conversation_sessions(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  tokens_used INTEGER,
  latency_ms INTEGER,
  day_number INTEGER,
  message_index INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de evaluaciones individuales
CREATE TABLE evaluations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_id UUID NOT NULL,
  session_id UUID NOT NULL REFERENCES conversation_sessions(id) ON DELETE CASCADE,
  question_id VARCHAR(100) NOT NULL,
  question TEXT NOT NULL,
  expected_answer TEXT NOT NULL,
  agent_answer TEXT NOT NULL,
  
  -- Scores del LLM-as-judge (0-10)
  precision_score DECIMAL(4,2),
  completeness_score DECIMAL(4,2),
  relevance_score DECIMAL(4,2),
  hallucination_score DECIMAL(4,2),
  total_score DECIMAL(4,2),
  
  is_correct BOOLEAN,
  judge_explanation TEXT,
  category VARCHAR(50),
  difficulty VARCHAR(20),
  tokens_used INTEGER,
  latency_ms INTEGER,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de runs de evaluación completos
CREATE TABLE evaluation_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255),
  dataset_id VARCHAR(100) NOT NULL,
  
  no_memory_session_id UUID REFERENCES conversation_sessions(id),
  with_kg_session_id UUID REFERENCES conversation_sessions(id),
  
  -- Config usada
  chat_provider VARCHAR(50),
  chat_model VARCHAR(100),
  eval_provider VARCHAR(50),
  eval_model VARCHAR(100),
  
  -- Métricas sin memoria
  no_memory_accuracy DECIMAL(5,2),
  no_memory_avg_precision DECIMAL(4,2),
  no_memory_avg_completeness DECIMAL(4,2),
  no_memory_avg_relevance DECIMAL(4,2),
  no_memory_avg_hallucination DECIMAL(4,2),
  no_memory_hallucination_rate DECIMAL(5,2),
  no_memory_total_tokens INTEGER,
  no_memory_avg_latency_ms INTEGER,
  
  -- Métricas con KG
  with_kg_accuracy DECIMAL(5,2),
  with_kg_avg_precision DECIMAL(4,2),
  with_kg_avg_completeness DECIMAL(4,2),
  with_kg_avg_relevance DECIMAL(4,2),
  with_kg_avg_hallucination DECIMAL(4,2),
  with_kg_hallucination_rate DECIMAL(5,2),
  with_kg_total_tokens INTEGER,
  with_kg_avg_latency_ms INTEGER,
  
  -- Graph stats al final
  graph_total_nodes INTEGER,
  graph_total_relations INTEGER,
  
  status VARCHAR(20) DEFAULT 'pending',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_messages_session ON messages(session_id);
CREATE INDEX idx_messages_day ON messages(day_number);
CREATE INDEX idx_evaluations_run ON evaluations(run_id);
CREATE INDEX idx_evaluations_session ON evaluations(session_id);
CREATE INDEX idx_evaluations_category ON evaluations(category);
CREATE INDEX idx_evaluation_runs_status ON evaluation_runs(status);
```

### 5.2 Apache AGE Graph Schema

```sql
-- Crear el grafo para el Knowledge Graph
SELECT create_graph('user_knowledge');

-- Crear nodos de ejemplo (las labels se crean automáticamente)

-- Crear una persona (el usuario principal)
SELECT * FROM cypher('user_knowledge', $$
  CREATE (p:Person {
    id: 'user',
    name: 'Martín',
    age: 28,
    occupation: 'Content Creator',
    created_at: localdatetime()
  })
  RETURN p
$$) as (p agtype);

-- Crear un proyecto
SELECT * FROM cypher('user_knowledge', $$
  CREATE (p:Project {
    id: 'proj_channel',
    name: 'CodeWithMartin',
    type: 'YouTube Channel',
    subscribers: 150000,
    created_at: localdatetime()
  })
  RETURN p
$$) as (p agtype);

-- Crear una relación
SELECT * FROM cypher('user_knowledge', $$
  MATCH (u:Person {id: 'user'}), (p:Project {id: 'proj_channel'})
  CREATE (u)-[r:OWNS {since: '2022', role: 'creator'}]->(p)
  RETURN r
$$) as (r agtype);

-- Query para obtener contexto del usuario (2 niveles de profundidad)
SELECT * FROM cypher('user_knowledge', $$
  MATCH (u:Person {id: 'user'})-[r*1..2]-(related)
  RETURN u, r, related
$$) as (u agtype, r agtype, related agtype);

-- Query para obtener todo el grafo (para visualización)
SELECT * FROM cypher('user_knowledge', $$
  MATCH (n)
  OPTIONAL MATCH (n)-[r]->(m)
  RETURN n, r, m
$$) as (n agtype, r agtype, m agtype);

-- Query para estadísticas por tipo de nodo
SELECT * FROM cypher('user_knowledge', $$
  MATCH (n)
  RETURN labels(n)[0] as node_type, count(n) as count
$$) as (node_type agtype, count agtype);

-- Query para estadísticas por tipo de relación
SELECT * FROM cypher('user_knowledge', $$
  MATCH ()-[r]->()
  RETURN type(r) as relation_type, count(r) as count
$$) as (relation_type agtype, count agtype);

-- Limpiar el grafo (para reset)
SELECT * FROM cypher('user_knowledge', $$
  MATCH (n)
  DETACH DELETE n
$$) as (result agtype);
```

### 5.3 TypeScript Types

```typescript
// src/lib/types/index.ts

// ============ AI Provider Types ============

export type AIProvider = 'openai' | 'anthropic' | 'google' | 'groq' | 'ollama';

export interface AIConfig {
  provider: AIProvider;
  model: string;
  baseUrl?: string;
  apiKey?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface ProviderConfig {
  chat: AIConfig;
  extraction: AIConfig;
  evaluation: AIConfig;
}

// ============ Message & Session Types ============

export interface Message {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensUsed?: number;
  latencyMs?: number;
  dayNumber?: number;
  messageIndex?: number;
  createdAt: Date;
}

export interface ConversationSession {
  id: string;
  name: string;
  agentType: 'no_memory' | 'with_kg';
  modelProvider: AIProvider;
  modelName: string;
  datasetId?: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

// ============ Knowledge Graph Types ============

export type NodeType = 
  | 'Person' 
  | 'Project' 
  | 'Company' 
  | 'Technology' 
  | 'Location' 
  | 'Preference' 
  | 'Event' 
  | 'Topic';

export type RelationType = 
  | 'KNOWS'
  | 'WORKS_WITH' 
  | 'WORKS_AT' 
  | 'OWNS' 
  | 'USES' 
  | 'LOCATED_IN' 
  | 'PREFERS' 
  | 'MANAGES' 
  | 'PARTICIPATES_IN'
  | 'INTERESTED_IN'
  | 'SCHEDULED_FOR'
  | 'CONNECTED_THROUGH'
  | 'CONTAINS';

export interface GraphNode {
  id: string;
  type: NodeType;
  name: string;
  properties: Record<string, unknown>;
  x?: number;
  y?: number;
  createdAt?: Date;
}

export interface GraphRelation {
  id: string;
  source: string;
  target: string;
  type: RelationType;
  properties: Record<string, unknown>;
  createdAt?: Date;
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  relations: GraphRelation[];
}

export interface GraphStats {
  totalNodes: number;
  totalRelations: number;
  nodesByType: Record<NodeType, number>;
  relationsByType: Record<RelationType, number>;
}

// ============ Extraction Types ============

export interface ExtractedEntity {
  id: string;
  type: NodeType;
  name: string;
  properties: Record<string, unknown>;
  isNew: boolean;
}

export interface ExtractedRelation {
  from: string;
  to: string;
  type: RelationType;
  properties: Record<string, unknown>;
  isNew: boolean;
}

export interface ExtractionResult {
  entities: ExtractedEntity[];
  relationships: ExtractedRelation[];
  raw?: string;
}

// ============ Dataset Types ============

export interface DatasetMessage {
  role: 'user';
  content: string;
  metadata?: {
    expectedEntities?: string[];
    expectedRelations?: string[];
  };
}

export interface DatasetDay {
  dayNumber: number;
  dayLabel: string;
  messages: DatasetMessage[];
}

export interface DatasetPersona {
  name: string;
  occupation: string;
  context: string;
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  persona: DatasetPersona;
  days: DatasetDay[];
  totalMessages: number;
}

// ============ Evaluation Types ============

export type QuestionCategory = 
  | 'personal' 
  | 'relationships' 
  | 'projects' 
  | 'preferences' 
  | 'context' 
  | 'complex' 
  | 'temporal' 
  | 'technical';

export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export interface EvaluationQuestion {
  id: string;
  question: string;
  expectedAnswer: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  requiresInference: boolean;
}

export interface EvaluationScores {
  precision: number;
  completeness: number;
  relevance: number;
  hallucination: number;
  total: number;
}

export interface EvaluationResult {
  id: string;
  runId: string;
  questionId: string;
  question: string;
  expectedAnswer: string;
  agentAnswer: string;
  scores: EvaluationScores;
  isCorrect: boolean;
  explanation: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  tokensUsed: number;
  latencyMs: number;
}

export interface CategoryMetrics {
  total: number;
  correct: number;
  accuracy: number;
  avgScore: number;
}

export interface EvaluationMetrics {
  totalQuestions: number;
  correctAnswers: number;
  accuracyRate: number;
  averagePrecision: number;
  averageCompleteness: number;
  averageRelevance: number;
  averageHallucination: number;
  hallucinationRate: number;
  totalTokensUsed: number;
  averageLatencyMs: number;
  byCategory: Record<QuestionCategory, CategoryMetrics>;
  byDifficulty: Record<QuestionDifficulty, CategoryMetrics>;
}

export interface EvaluationRun {
  id: string;
  name: string;
  datasetId: string;
  config: {
    chatProvider: AIProvider;
    chatModel: string;
    evalProvider: AIProvider;
    evalModel: string;
  };
  noMemoryMetrics: EvaluationMetrics;
  withKGMetrics: EvaluationMetrics;
  graphStats: GraphStats;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
}

// ============ UI State Types ============

export type SimulationStatus = 'idle' | 'playing' | 'paused' | 'completed';

export interface SimulationState {
  status: SimulationStatus;
  currentDay: number;
  currentMessageIndex: number;
  totalDays: number;
  totalMessages: number;
  speed: number;
  autoPlay: boolean;
}

export interface DemoState {
  datasetId: string;
  noMemorySession: ConversationSession | null;
  withKGSession: ConversationSession | null;
  graph: KnowledgeGraph;
  graphStats: GraphStats;
  simulation: SimulationState;
  selectedNode: GraphNode | null;
  isLoading: boolean;
  error: string | null;
}

// ============ API Response Types ============

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ChatResponse {
  message: Message;
  tokensUsed: number;
  latencyMs: number;
}

export interface ExtractionResponse {
  extraction: ExtractionResult;
  graphUpdated: boolean;
  newNodes: number;
  newRelations: number;
}

export interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  database: boolean;
  graphDatabase: boolean;
  ollama: boolean;
  ollamaModels?: string[];
  timestamp: Date;
}
```

---

## 6. Technical Architecture

### 6.1 Environment Variables

```env
# ============================================
# AI PROVIDER CONFIGURATION
# ============================================

# Primary chat provider (used for both agents)
AI_PROVIDER=ollama                     # openai | anthropic | google | groq | ollama
AI_MODEL=llama3.2:8b                   # Modelo específico del provider

# Ollama Configuration (for local models)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_CHAT_MODEL=llama3.2:8b          # Modelo para chat
OLLAMA_EXTRACTION_MODEL=llama3.2:8b    # Modelo para extracción
OLLAMA_EVAL_MODEL=llama3.2:8b          # Modelo para evaluación

# Cloud Provider API Keys (optional, for comparison)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...
GROQ_API_KEY=gsk_...

# ============================================
# EXTRACTION MODEL (entity extraction)
# ============================================
EXTRACTION_PROVIDER=ollama             # Puede ser diferente al de chat
EXTRACTION_MODEL=llama3.2:8b

# ============================================
# EVALUATION MODEL (LLM-as-judge)
# ============================================
EVAL_PROVIDER=ollama                   # Recomendado usar modelo potente
EVAL_MODEL=llama3.2:8b                 # Para producción: claude-sonnet-4-20250514

# ============================================
# DATABASE CONFIGURATION
# ============================================
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/memory_agents
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=memory_agents
POSTGRES_HOST=localhost
POSTGRES_PORT=5432

# Apache AGE Configuration
AGE_GRAPH_NAME=user_knowledge

# ============================================
# APPLICATION SETTINGS
# ============================================
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
PORT=3000

# ============================================
# FEATURE FLAGS
# ============================================
ENABLE_STREAMING=true
ENABLE_TOKEN_TRACKING=true
ENABLE_LATENCY_TRACKING=true
DEBUG_MODE=true
DEBUG_EXTRACTION=true                  # Log extracted entities
DEBUG_GRAPH_QUERIES=true               # Log Cypher queries

# ============================================
# VALIDATION MODE (for testing with Ollama)
# ============================================
VALIDATION_MODE=true                   # Enables extra logging and checks
VALIDATION_PROVIDER=ollama             # Force all operations through Ollama
VALIDATION_MODEL=llama3.2:8b
```

### 6.2 AI Provider Factory

```typescript
// src/lib/ai/provider.ts

import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { ollama } from 'ollama-ai-provider';
import { createGroq } from '@ai-sdk/groq';
import type { AIConfig, AIProvider, ProviderConfig } from '@/lib/types';

export function createAIModel(config: AIConfig) {
  const { provider, model, baseUrl } = config;

  switch (provider) {
    case 'openai':
      const openai = createOpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
      return openai(model);

    case 'anthropic':
      const anthropic = createAnthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
      });
      return anthropic(model);

    case 'google':
      const google = createGoogleGenerativeAI({
        apiKey: process.env.GOOGLE_API_KEY,
      });
      return google(model);

    case 'groq':
      const groq = createGroq({
        apiKey: process.env.GROQ_API_KEY,
      });
      return groq(model);

    case 'ollama':
      return ollama(model, {
        baseURL: baseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
      });

    default:
      throw new Error(`Unsupported AI provider: ${provider}`);
  }
}

export function getChatConfig(): AIConfig {
  // In validation mode, force Ollama
  if (process.env.VALIDATION_MODE === 'true') {
    return {
      provider: 'ollama',
      model: process.env.VALIDATION_MODEL || 'llama3.2:8b',
      baseUrl: process.env.OLLAMA_BASE_URL,
    };
  }

  return {
    provider: (process.env.AI_PROVIDER as AIProvider) || 'ollama',
    model: process.env.AI_MODEL || 'llama3.2:8b',
    baseUrl: process.env.OLLAMA_BASE_URL,
  };
}

export function getExtractionConfig(): AIConfig {
  if (process.env.VALIDATION_MODE === 'true') {
    return {
      provider: 'ollama',
      model: process.env.VALIDATION_MODEL || 'llama3.2:8b',
      baseUrl: process.env.OLLAMA_BASE_URL,
    };
  }

  return {
    provider: (process.env.EXTRACTION_PROVIDER as AIProvider) || 'ollama',
    model: process.env.EXTRACTION_MODEL || process.env.OLLAMA_EXTRACTION_MODEL || 'llama3.2:8b',
    baseUrl: process.env.OLLAMA_BASE_URL,
  };
}

export function getEvalConfig(): AIConfig {
  if (process.env.VALIDATION_MODE === 'true') {
    return {
      provider: 'ollama',
      model: process.env.VALIDATION_MODEL || 'llama3.2:8b',
      baseUrl: process.env.OLLAMA_BASE_URL,
    };
  }

  return {
    provider: (process.env.EVAL_PROVIDER as AIProvider) || 'ollama',
    model: process.env.EVAL_MODEL || process.env.OLLAMA_EVAL_MODEL || 'llama3.2:8b',
    baseUrl: process.env.OLLAMA_BASE_URL,
  };
}

export function getAllConfigs(): ProviderConfig {
  return {
    chat: getChatConfig(),
    extraction: getExtractionConfig(),
    evaluation: getEvalConfig(),
  };
}

// Helper to check if Ollama is available
export async function checkOllamaHealth(): Promise<{
  available: boolean;
  models: string[];
  error?: string;
}> {
  try {
    const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    const response = await fetch(`${baseUrl}/api/tags`);
    
    if (!response.ok) {
      return { available: false, models: [], error: 'Ollama not responding' };
    }
    
    const data = await response.json();
    const models = data.models?.map((m: { name: string }) => m.name) || [];
    
    return { available: true, models };
  } catch (error) {
    return { 
      available: false, 
      models: [], 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

// Helper to pull a model if not available
export async function ensureOllamaModel(modelName: string): Promise<boolean> {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  
  try {
    // Check if model exists
    const health = await checkOllamaHealth();
    if (health.models.some(m => m.startsWith(modelName.split(':')[0]))) {
      return true;
    }
    
    // Pull the model
    console.log(`Pulling Ollama model: ${modelName}...`);
    const response = await fetch(`${baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: modelName }),
    });
    
    return response.ok;
  } catch {
    return false;
  }
}
```

### 6.3 File Structure

```
/
├── src/
│   ├── app/
│   │   ├── page.tsx                        # Landing con info del proyecto
│   │   ├── layout.tsx                      # Root layout
│   │   ├── globals.css
│   │   │
│   │   ├── demo/
│   │   │   ├── page.tsx                    # Demo principal split-view
│   │   │   ├── layout.tsx
│   │   │   └── loading.tsx
│   │   │
│   │   ├── evaluation/
│   │   │   ├── page.tsx                    # Panel de evaluación
│   │   │   ├── results/
│   │   │   │   └── [runId]/page.tsx        # Resultados específicos
│   │   │   └── loading.tsx
│   │   │
│   │   ├── graph/
│   │   │   └── page.tsx                    # Vista full-screen del grafo
│   │   │
│   │   ├── settings/
│   │   │   └── page.tsx                    # Configuración de modelos
│   │   │
│   │   └── api/
│   │       ├── chat/
│   │       │   ├── no-memory/route.ts
│   │       │   └── with-kg/route.ts
│   │       ├── graph/
│   │       │   ├── route.ts                # GET grafo completo
│   │       │   ├── extract/route.ts        # POST extraer entidades
│   │       │   ├── query/route.ts          # POST query Cypher
│   │       │   ├── context/route.ts        # GET contexto para prompt
│   │       │   ├── reset/route.ts          # DELETE limpiar
│   │       │   └── stats/route.ts          # GET estadísticas
│   │       ├── evaluation/
│   │       │   ├── run/route.ts            # POST iniciar evaluación
│   │       │   ├── question/route.ts       # POST evaluar pregunta
│   │       │   ├── results/route.ts        # GET resultados
│   │       │   └── export/route.ts         # GET exportar CSV/JSON
│   │       ├── dataset/
│   │       │   ├── route.ts                # GET datasets disponibles
│   │       │   ├── [id]/route.ts           # GET dataset específico
│   │       │   └── reset/route.ts          # POST resetear estado
│   │       ├── session/
│   │       │   ├── route.ts                # POST crear sesión
│   │       │   └── [id]/
│   │       │       ├── route.ts            # GET sesión
│   │       │       └── messages/route.ts   # GET mensajes
│   │       ├── config/
│   │       │   └── route.ts                # GET/PUT configuración
│   │       └── health/
│   │           └── route.ts                # GET health check
│   │
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── provider.ts                 # Factory de providers
│   │   │   ├── chat.ts                     # Lógica de chat
│   │   │   ├── extraction.ts               # Extracción de entidades
│   │   │   ├── streaming.ts                # Helpers streaming
│   │   │   └── prompts/
│   │   │       ├── no-memory.ts
│   │   │       ├── with-kg.ts
│   │   │       ├── extraction.ts
│   │   │       └── judge.ts
│   │   │
│   │   ├── db/
│   │   │   ├── client.ts                   # Cliente PostgreSQL
│   │   │   ├── schema.ts                   # Drizzle schema
│   │   │   ├── queries/
│   │   │   │   ├── sessions.ts
│   │   │   │   ├── messages.ts
│   │   │   │   └── evaluations.ts
│   │   │   └── migrations/
│   │   │
│   │   ├── graph/
│   │   │   ├── client.ts                   # Cliente Apache AGE
│   │   │   ├── operations.ts               # CRUD nodos/relaciones
│   │   │   ├── queries.ts                  # Queries Cypher
│   │   │   ├── context.ts                  # Generar contexto para prompts
│   │   │   └── visualization.ts            # Formatear para vis
│   │   │
│   │   ├── evaluation/
│   │   │   ├── judge.ts                    # LLM-as-judge
│   │   │   ├── metrics.ts                  # Cálculo de métricas
│   │   │   ├── runner.ts                   # Ejecutor
│   │   │   └── export.ts                   # Exportar resultados
│   │   │
│   │   ├── types/
│   │   │   └── index.ts                    # Todos los tipos
│   │   │
│   │   └── utils/
│   │       ├── tokens.ts
│   │       └── timing.ts
│   │
│   ├── components/
│   │   ├── chat/
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── ChatHeader.tsx
│   │   │   ├── MessageList.tsx
│   │   │   ├── Message.tsx
│   │   │   ├── InputBar.tsx
│   │   │   ├── TypingIndicator.tsx
│   │   │   └── TokenCounter.tsx
│   │   │
│   │   ├── graph/
│   │   │   ├── GraphVisualization.tsx
│   │   │   ├── GraphCanvas.tsx
│   │   │   ├── NodeDetails.tsx
│   │   │   ├── GraphStats.tsx
│   │   │   ├── GraphLegend.tsx
│   │   │   ├── GraphControls.tsx
│   │   │   └── NodeTooltip.tsx
│   │   │
│   │   ├── evaluation/
│   │   │   ├── EvaluationPanel.tsx
│   │   │   ├── MetricsComparison.tsx
│   │   │   ├── MetricCard.tsx
│   │   │   ├── ComparisonChart.tsx
│   │   │   ├── ResultsTable.tsx
│   │   │   ├── QuestionResult.tsx
│   │   │   ├── CategoryBreakdown.tsx
│   │   │   └── ExportButton.tsx
│   │   │
│   │   ├── demo/
│   │   │   ├── SplitView.tsx
│   │   │   ├── DemoHeader.tsx
│   │   │   ├── SimulationControls.tsx
│   │   │   ├── DayIndicator.tsx
│   │   │   ├── ProgressBar.tsx
│   │   │   ├── SpeedControl.tsx
│   │   │   └── DatasetSelector.tsx
│   │   │
│   │   ├── settings/
│   │   │   ├── ProviderSelector.tsx
│   │   │   ├── ModelSelector.tsx
│   │   │   ├── OllamaStatus.tsx
│   │   │   └── ConfigPanel.tsx
│   │   │
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── Card.tsx
│   │       ├── Badge.tsx
│   │       ├── Tabs.tsx
│   │       ├── Select.tsx
│   │       ├── Slider.tsx
│   │       ├── Progress.tsx
│   │       ├── Tooltip.tsx
│   │       ├── Dialog.tsx
│   │       ├── Table.tsx
│   │       └── Chart.tsx
│   │
│   ├── data/
│   │   ├── datasets/
│   │   │   ├── index.ts
│   │   │   ├── content-creator.ts
│   │   │   ├── startup-founder.ts
│   │   │   └── student.ts
│   │   │
│   │   └── questions/
│   │       ├── index.ts
│   │       ├── content-creator.ts
│   │       ├── startup-founder.ts
│   │       └── student.ts
│   │
│   └── hooks/
│       ├── useChat.ts
│       ├── useGraph.ts
│       ├── useGraphVisualization.ts
│       ├── useEvaluation.ts
│       ├── useSimulation.ts
│       ├── useConfig.ts
│       └── useKeyboardShortcuts.ts
│
├── scripts/
│   ├── setup-db.ts                         # Inicializar PostgreSQL + AGE
│   ├── seed-dataset.ts                     # Cargar dataset inicial
│   ├── run-evaluation.ts                   # Script CLI evaluación
│   ├── test-ollama.ts                      # Verificar Ollama
│   ├── export-results.ts                   # Exportar resultados
│   └── validate-all-features.ts            # Validar con Ollama + Claude Code
│
├── docker/
│   ├── docker-compose.yml                  # PostgreSQL con AGE
│   ├── docker-compose.ollama.yml           # Ollama
│   ├── Dockerfile.postgres-age             # PostgreSQL + AGE custom
│   └── init/
│       └── 01-init-age.sql                 # Script init AGE
│
├── tests/
│   ├── e2e/
│   │   ├── demo.spec.ts
│   │   ├── evaluation.spec.ts
│   │   └── graph.spec.ts
│   ├── integration/
│   │   ├── ollama.test.ts
│   │   ├── graph-operations.test.ts
│   │   └── extraction.test.ts
│   └── unit/
│       ├── metrics.test.ts
│       └── prompts.test.ts
│
├── .env.example
├── .env.local
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── drizzle.config.ts
├── next.config.js
├── playwright.config.ts
└── README.md
```

---

## 7. User Interface

### 7.1 Access Points

| URL | Description |
|-----|-------------|
| `/` | Landing page con overview del proyecto |
| `/demo` | Demo principal con split-view |
| `/evaluation` | Panel de evaluación y métricas |
| `/graph` | Vista full-screen del Knowledge Graph |
| `/settings` | Configuración de providers y modelos |

### 7.2 Main Demo Page (Split View)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  🧠 Memory Agent Comparison          [Dataset: Content Creator ▼]  [⚙️ Settings] │
├─────────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────────┐  │
│  │ ❌ SIN MEMORIA      │  │ ✅ CON KNOWLEDGE    │  │ 📊 KNOWLEDGE GRAPH      │  │
│  │ Model: llama3.2     │  │    GRAPH            │  │    [Interactive Graph]  │  │
│  │ Tokens: 1,234       │  │ Model: llama3.2     │  │                         │  │
│  │                     │  │ Tokens: 856         │  │  Nodes: 15              │  │
│  │ [Chat Messages]     │  │                     │  │  Relations: 23          │  │
│  │                     │  │ [Chat Messages]     │  │                         │  │
│  └─────────────────────┘  └─────────────────────┘  └─────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────────┤
│  Day 3/7  │  Message 12/35  │  ████████░░  34%                                  │
│  [⏮️ Reset] [⏪ Prev] [▶️ Play] [⏩ Next] [⏭️ Skip Day]    Speed: [1x ▼]         │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 8. Datasets (Incluidos en el proyecto)

El proyecto incluye 3 datasets completos:

1. **content-creator.ts** - Creador de contenido tech (Martín, 7 días, 35 mensajes)
2. **startup-founder.ts** - Founder de startup SaaS (Carolina, 7 días, 35 mensajes)  
3. **student.ts** - Estudiante de CS (Tomás, 7 días, 35 mensajes)

Cada dataset incluye información sobre: personas, proyectos, empresas, tecnologías, preferencias, eventos y relaciones complejas.

---

## 9. Evaluation Questions

40 preguntas por dataset, categorizadas en:
- **Personal** (8): Información básica del usuario
- **Relationships** (10): Personas y conexiones
- **Projects** (8): Proyectos y trabajo
- **Technical** (6): Stack tecnológico
- **Preferences** (4): Gustos y preferencias
- **Temporal** (4): Fechas y deadlines
- **Complex** (5): Requieren inferencia

---

## 10. Implementation Phases

### Phase 1: MVP (5 días)
- [ ] Setup Next.js + PostgreSQL + Apache AGE
- [ ] AI provider factory con Ollama
- [ ] APIs básicas (chat, graph, extraction)
- [ ] UI split-view
- [ ] Visualización de grafo

### Phase 2: Evaluation (3 días)
- [ ] LLM-as-judge
- [ ] Evaluation runner
- [ ] Panel de métricas
- [ ] Export resultados

### Phase 3: Polish (2 días)
- [ ] Animaciones
- [ ] Dark mode
- [ ] Validación con Ollama
- [ ] Documentación

---

## 11. Validation Requirements

### Obligatorio antes de release:
1. ✅ Todos los features funcionan con Ollama local
2. ✅ Tests E2E pasan con Playwright
3. ✅ Script de validación completo ejecutado
4. ✅ Demo grabable sin errores por 10 minutos
5. ✅ Métricas muestran diferencia clara entre agentes

---

## 12. Docker Setup

```yaml
# docker-compose.yml
services:
  postgres:
    build: ./docker/Dockerfile.postgres-age
    ports: ["5432:5432"]
    environment:
      POSTGRES_DB: memory_agents
      
  ollama:
    image: ollama/ollama:latest
    ports: ["11434:11434"]
    volumes: [ollama_data:/root/.ollama]
```

---

## 13. Open Questions

1. ¿Modelo Ollama default: llama3.2:8b o qwen2.5:7b?
2. ¿Agregar comparación con RAG además de KG?
3. ¿Persistir sesiones entre recargas?

---

## Appendix: Node Colors

```typescript
const NODE_COLORS = {
  Person: '#3B82F6',      // Blue
  Project: '#22C55E',     // Green
  Company: '#A855F7',     // Purple
  Technology: '#F97316',  // Orange
  Location: '#EF4444',    // Red
  Preference: '#EC4899',  // Pink
  Event: '#14B8A6',       // Teal
  Topic: '#F59E0B',       // Amber
};
```
