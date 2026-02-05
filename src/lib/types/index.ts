// src/lib/types/index.ts
// Domain types for Memory Agent Comparison System

// ============ AI Provider Types ============

export type AIProvider = 'openai' | 'anthropic' | 'google' | 'groq' | 'ollama' | 'fireworks';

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

export type AgentType = 'no_memory' | 'with_kg';

export interface ConversationSession {
  id: string;
  name: string;
  agentType: AgentType;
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
  nodesByType: Partial<Record<NodeType, number>>;
  relationsByType: Partial<Record<RelationType, number>>;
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
  /** Response quality score (0-10): average of precision, completeness, relevance */
  responseQuality: number;
  totalTokensUsed: number;
  averageLatencyMs: number;
  byCategory: Partial<Record<QuestionCategory, CategoryMetrics>>;
  byDifficulty: Partial<Record<QuestionDifficulty, CategoryMetrics>>;
}

export type EvaluationRunStatus = 'pending' | 'running' | 'completed' | 'failed';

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
  noMemorySessionId?: string;
  withKGSessionId?: string;
  noMemoryMetrics?: EvaluationMetrics;
  withKGMetrics?: EvaluationMetrics;
  graphStats?: GraphStats;
  status: EvaluationRunStatus;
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

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';

export interface HealthCheckResponse {
  status: HealthStatus;
  database: boolean;
  graphDatabase: boolean;
  ollama: boolean;
  ollamaModels?: string[];
  timestamp: Date;
}

// ============ Database Entity Types ============
// These types correspond to the database schema

export interface DBConversationSession {
  id: string;
  name: string;
  agentType: AgentType;
  modelProvider: string;
  modelName: string;
  datasetId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DBMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensUsed: number | null;
  latencyMs: number | null;
  dayNumber: number | null;
  messageIndex: number | null;
  createdAt: Date;
}

export interface DBEvaluation {
  id: string;
  runId: string;
  sessionId: string;
  questionId: string;
  question: string;
  expectedAnswer: string;
  agentAnswer: string;
  precisionScore: number | null;
  completenessScore: number | null;
  relevanceScore: number | null;
  hallucinationScore: number | null;
  totalScore: number | null;
  isCorrect: boolean | null;
  judgeExplanation: string | null;
  category: string | null;
  difficulty: string | null;
  tokensUsed: number | null;
  latencyMs: number | null;
  createdAt: Date;
}

export interface DBEvaluationRun {
  id: string;
  name: string | null;
  datasetId: string;
  noMemorySessionId: string | null;
  withKgSessionId: string | null;
  chatProvider: string | null;
  chatModel: string | null;
  evalProvider: string | null;
  evalModel: string | null;
  noMemoryAccuracy: number | null;
  noMemoryAvgPrecision: number | null;
  noMemoryAvgCompleteness: number | null;
  noMemoryAvgRelevance: number | null;
  noMemoryAvgHallucination: number | null;
  noMemoryHallucinationRate: number | null;
  noMemoryTotalTokens: number | null;
  noMemoryAvgLatencyMs: number | null;
  withKgAccuracy: number | null;
  withKgAvgPrecision: number | null;
  withKgAvgCompleteness: number | null;
  withKgAvgRelevance: number | null;
  withKgAvgHallucination: number | null;
  withKgHallucinationRate: number | null;
  withKgTotalTokens: number | null;
  withKgAvgLatencyMs: number | null;
  graphTotalNodes: number | null;
  graphTotalRelations: number | null;
  status: string;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}

// ============ Node Color Constants ============

export const NODE_COLORS: Record<NodeType, string> = {
  Person: '#3B82F6', // Blue
  Project: '#22C55E', // Green
  Company: '#A855F7', // Purple
  Technology: '#F97316', // Orange
  Location: '#EF4444', // Red
  Preference: '#EC4899', // Pink
  Event: '#14B8A6', // Teal
  Topic: '#F59E0B', // Amber
};
