// src/lib/db/schema.ts
// Drizzle ORM schema for Memory Agent Comparison System
// Matches PRD Section 5.1 PostgreSQL Tables

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  decimal,
  index,
} from 'drizzle-orm/pg-core';

// ============ Conversation Sessions ============

export const conversationSessions = pgTable('conversation_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  agentType: varchar('agent_type', { length: 20 }).notNull(),
  modelProvider: varchar('model_provider', { length: 50 }).notNull(),
  modelName: varchar('model_name', { length: 100 }).notNull(),
  datasetId: varchar('dataset_id', { length: 100 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type ConversationSessionRow = typeof conversationSessions.$inferSelect;
export type NewConversationSession = typeof conversationSessions.$inferInsert;

// ============ Messages ============

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => conversationSessions.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 20 }).notNull(),
    content: text('content').notNull(),
    tokensUsed: integer('tokens_used'),
    latencyMs: integer('latency_ms'),
    dayNumber: integer('day_number'),
    messageIndex: integer('message_index'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_messages_session').on(table.sessionId),
    index('idx_messages_day').on(table.dayNumber),
  ]
);

export type MessageRow = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

// ============ Evaluations ============

export const evaluations = pgTable(
  'evaluations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    runId: uuid('run_id').notNull(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => conversationSessions.id, { onDelete: 'cascade' }),
    questionId: varchar('question_id', { length: 100 }).notNull(),
    question: text('question').notNull(),
    expectedAnswer: text('expected_answer').notNull(),
    agentAnswer: text('agent_answer').notNull(),

    // Scores from LLM-as-judge (0-10)
    precisionScore: decimal('precision_score', { precision: 4, scale: 2 }),
    completenessScore: decimal('completeness_score', { precision: 4, scale: 2 }),
    relevanceScore: decimal('relevance_score', { precision: 4, scale: 2 }),
    hallucinationScore: decimal('hallucination_score', { precision: 4, scale: 2 }),
    totalScore: decimal('total_score', { precision: 4, scale: 2 }),

    isCorrect: boolean('is_correct'),
    judgeExplanation: text('judge_explanation'),
    category: varchar('category', { length: 50 }),
    difficulty: varchar('difficulty', { length: 20 }),
    tokensUsed: integer('tokens_used'),
    latencyMs: integer('latency_ms'),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_evaluations_run').on(table.runId),
    index('idx_evaluations_session').on(table.sessionId),
    index('idx_evaluations_category').on(table.category),
  ]
);

export type EvaluationRow = typeof evaluations.$inferSelect;
export type NewEvaluation = typeof evaluations.$inferInsert;

// ============ Evaluation Runs ============

export const evaluationRuns = pgTable(
  'evaluation_runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }),
    datasetId: varchar('dataset_id', { length: 100 }).notNull(),

    noMemorySessionId: uuid('no_memory_session_id').references(() => conversationSessions.id),
    withKgSessionId: uuid('with_kg_session_id').references(() => conversationSessions.id),

    // Config used
    chatProvider: varchar('chat_provider', { length: 50 }),
    chatModel: varchar('chat_model', { length: 100 }),
    evalProvider: varchar('eval_provider', { length: 50 }),
    evalModel: varchar('eval_model', { length: 100 }),

    // Metrics without memory
    noMemoryAccuracy: decimal('no_memory_accuracy', { precision: 5, scale: 2 }),
    noMemoryAvgPrecision: decimal('no_memory_avg_precision', { precision: 4, scale: 2 }),
    noMemoryAvgCompleteness: decimal('no_memory_avg_completeness', { precision: 4, scale: 2 }),
    noMemoryAvgRelevance: decimal('no_memory_avg_relevance', { precision: 4, scale: 2 }),
    noMemoryAvgHallucination: decimal('no_memory_avg_hallucination', { precision: 4, scale: 2 }),
    noMemoryHallucinationRate: decimal('no_memory_hallucination_rate', { precision: 5, scale: 2 }),
    noMemoryTotalTokens: integer('no_memory_total_tokens'),
    noMemoryAvgLatencyMs: integer('no_memory_avg_latency_ms'),

    // Metrics with KG
    withKgAccuracy: decimal('with_kg_accuracy', { precision: 5, scale: 2 }),
    withKgAvgPrecision: decimal('with_kg_avg_precision', { precision: 4, scale: 2 }),
    withKgAvgCompleteness: decimal('with_kg_avg_completeness', { precision: 4, scale: 2 }),
    withKgAvgRelevance: decimal('with_kg_avg_relevance', { precision: 4, scale: 2 }),
    withKgAvgHallucination: decimal('with_kg_avg_hallucination', { precision: 4, scale: 2 }),
    withKgHallucinationRate: decimal('with_kg_hallucination_rate', { precision: 5, scale: 2 }),
    withKgTotalTokens: integer('with_kg_total_tokens'),
    withKgAvgLatencyMs: integer('with_kg_avg_latency_ms'),

    // Graph stats at the end
    graphTotalNodes: integer('graph_total_nodes'),
    graphTotalRelations: integer('graph_total_relations'),

    status: varchar('status', { length: 20 }).default('pending').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_evaluation_runs_status').on(table.status)]
);

export type EvaluationRunRow = typeof evaluationRuns.$inferSelect;
export type NewEvaluationRun = typeof evaluationRuns.$inferInsert;
