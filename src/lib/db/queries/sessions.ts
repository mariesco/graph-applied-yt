// src/lib/db/queries/sessions.ts
// Query helpers for conversation sessions

import { eq, desc } from 'drizzle-orm';
import { getDb } from '../client';
import { conversationSessions, type ConversationSessionRow, type NewConversationSession } from '../schema';
import type { AgentType, AIProvider } from '@/lib/types';

/**
 * Creates a new conversation session.
 */
export async function createSession(data: {
  name: string;
  agentType: AgentType;
  modelProvider: AIProvider;
  modelName: string;
  datasetId?: string;
}): Promise<ConversationSessionRow> {
  const db = getDb();

  const [session] = await db
    .insert(conversationSessions)
    .values({
      name: data.name,
      agentType: data.agentType,
      modelProvider: data.modelProvider,
      modelName: data.modelName,
      datasetId: data.datasetId ?? null,
    } satisfies NewConversationSession)
    .returning();

  return session;
}

/**
 * Gets a session by ID.
 */
export async function getSessionById(id: string): Promise<ConversationSessionRow | null> {
  const db = getDb();

  const [session] = await db
    .select()
    .from(conversationSessions)
    .where(eq(conversationSessions.id, id))
    .limit(1);

  return session ?? null;
}

/**
 * Gets all sessions, optionally filtered by agent type.
 */
export async function getSessions(options?: {
  agentType?: AgentType;
  datasetId?: string;
  limit?: number;
}): Promise<ConversationSessionRow[]> {
  const db = getDb();

  let query = db.select().from(conversationSessions);

  if (options?.agentType) {
    query = query.where(eq(conversationSessions.agentType, options.agentType)) as typeof query;
  }

  if (options?.datasetId) {
    query = query.where(eq(conversationSessions.datasetId, options.datasetId)) as typeof query;
  }

  const sessions = await query
    .orderBy(desc(conversationSessions.createdAt))
    .limit(options?.limit ?? 100);

  return sessions;
}

/**
 * Updates a session's updatedAt timestamp.
 */
export async function touchSession(id: string): Promise<void> {
  const db = getDb();

  await db
    .update(conversationSessions)
    .set({ updatedAt: new Date() })
    .where(eq(conversationSessions.id, id));
}

/**
 * Deletes a session and all its messages (via CASCADE).
 */
export async function deleteSession(id: string): Promise<boolean> {
  const db = getDb();

  const result = await db
    .delete(conversationSessions)
    .where(eq(conversationSessions.id, id))
    .returning({ id: conversationSessions.id });

  return result.length > 0;
}

/**
 * Deletes all sessions for a given dataset.
 */
export async function deleteSessionsByDataset(datasetId: string): Promise<number> {
  const db = getDb();

  const result = await db
    .delete(conversationSessions)
    .where(eq(conversationSessions.datasetId, datasetId))
    .returning({ id: conversationSessions.id });

  return result.length;
}
