// src/lib/db/queries/messages.ts
// Query helpers for messages

import { eq, asc, and, sql } from 'drizzle-orm';
import { getDb } from '../client';
import { messages, type MessageRow, type NewMessage } from '../schema';

/**
 * Creates a new message.
 */
export async function createMessage(data: {
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensUsed?: number;
  latencyMs?: number;
  dayNumber?: number;
  messageIndex?: number;
}): Promise<MessageRow> {
  const db = getDb();

  const [message] = await db
    .insert(messages)
    .values({
      sessionId: data.sessionId,
      role: data.role,
      content: data.content,
      tokensUsed: data.tokensUsed ?? null,
      latencyMs: data.latencyMs ?? null,
      dayNumber: data.dayNumber ?? null,
      messageIndex: data.messageIndex ?? null,
    } satisfies NewMessage)
    .returning();

  return message;
}

/**
 * Gets all messages for a session.
 */
export async function getMessagesBySession(
  sessionId: string,
  options?: {
    dayNumber?: number;
    limit?: number;
  }
): Promise<MessageRow[]> {
  const db = getDb();

  const conditions = [eq(messages.sessionId, sessionId)];

  if (options?.dayNumber !== undefined) {
    conditions.push(eq(messages.dayNumber, options.dayNumber));
  }

  const result = await db
    .select()
    .from(messages)
    .where(and(...conditions))
    .orderBy(asc(messages.createdAt))
    .limit(options?.limit ?? 1000);

  return result;
}

/**
 * Gets the last N messages for a session.
 * Useful for building chat context.
 */
export async function getRecentMessages(
  sessionId: string,
  limit: number = 10
): Promise<MessageRow[]> {
  const db = getDb();

  // Get last N messages in reverse order, then reverse again for correct order
  const result = await db
    .select()
    .from(messages)
    .where(eq(messages.sessionId, sessionId))
    .orderBy(sql`${messages.createdAt} DESC`)
    .limit(limit);

  return result.reverse();
}

/**
 * Gets message count for a session.
 */
export async function getMessageCount(sessionId: string): Promise<number> {
  const db = getDb();

  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(messages)
    .where(eq(messages.sessionId, sessionId));

  return result[0]?.count ?? 0;
}

/**
 * Gets total tokens used in a session.
 */
export async function getSessionTokenUsage(sessionId: string): Promise<number> {
  const db = getDb();

  const result = await db
    .select({ total: sql<number>`COALESCE(SUM(${messages.tokensUsed}), 0)::int` })
    .from(messages)
    .where(eq(messages.sessionId, sessionId));

  return result[0]?.total ?? 0;
}

/**
 * Gets average latency for a session.
 */
export async function getSessionAverageLatency(sessionId: string): Promise<number | null> {
  const db = getDb();

  const result = await db
    .select({ avg: sql<number>`AVG(${messages.latencyMs})::int` })
    .from(messages)
    .where(
      and(
        eq(messages.sessionId, sessionId),
        sql`${messages.latencyMs} IS NOT NULL`
      )
    );

  return result[0]?.avg ?? null;
}

/**
 * Deletes all messages for a session.
 */
export async function deleteMessagesBySession(sessionId: string): Promise<number> {
  const db = getDb();

  const result = await db
    .delete(messages)
    .where(eq(messages.sessionId, sessionId))
    .returning({ id: messages.id });

  return result.length;
}
