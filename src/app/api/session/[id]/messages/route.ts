// src/app/api/session/[id]/messages/route.ts
// Get messages for a session with filtering options

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionById } from '@/lib/db/queries/sessions';
import {
  getMessagesBySession,
  getRecentMessages,
  getMessageCount,
  getSessionTokenUsage,
  getSessionAverageLatency,
} from '@/lib/db/queries/messages';
import type { ApiResponse, Message } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Path params schema for session ID.
 */
const SessionIdSchema = z.object({
  id: z.string().uuid('Invalid session ID format'),
});

/**
 * Query params schema for listing messages.
 */
const ListMessagesSchema = z.object({
  dayNumber: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
  recent: z.coerce.boolean().optional().default(false),
  includeStats: z.coerce.boolean().optional().default(false),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

interface MessageStats {
  totalMessages: number;
  totalTokens: number;
  averageLatencyMs: number | null;
}

interface MessagesResponse {
  messages: Message[];
  stats?: MessageStats;
}

/**
 * GET /api/session/[id]/messages
 *
 * Retrieves messages for a session with optional filtering.
 *
 * Query params:
 * - dayNumber: Filter by specific day number
 * - limit: Maximum number of messages to return
 * - recent: If true, get most recent messages (useful for chat context)
 * - includeStats: If true, include message statistics
 *
 * Response:
 * - messages: Array of message objects
 * - stats: Optional message statistics (if includeStats=true)
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse<ApiResponse<MessagesResponse>>> {
  try {
    const params = await context.params;
    const paramsValidation = SessionIdSchema.safeParse(params);

    if (!paramsValidation.success) {
      const errorMessages = paramsValidation.error.issues.map((issue) => issue.message).join(', ');
      return NextResponse.json(
        {
          success: false,
          error: `Invalid request: ${errorMessages}`,
        },
        { status: 400 }
      );
    }

    const { id } = paramsValidation.data;

    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const queryParams = {
      dayNumber: searchParams.get('dayNumber') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      recent: searchParams.get('recent') ?? undefined,
      includeStats: searchParams.get('includeStats') ?? undefined,
    };

    const queryValidation = ListMessagesSchema.safeParse(queryParams);

    if (!queryValidation.success) {
      const errorMessages = queryValidation.error.issues.map((issue) => issue.message).join(', ');
      return NextResponse.json(
        {
          success: false,
          error: `Invalid query params: ${errorMessages}`,
        },
        { status: 400 }
      );
    }

    const { dayNumber, limit, recent, includeStats } = queryValidation.data;

    debugLog(
      'session',
      `Getting messages for session ${id}: ${JSON.stringify({ dayNumber, limit, recent, includeStats })}`
    );

    // Verify session exists
    const sessionRow = await getSessionById(id);

    if (!sessionRow) {
      return NextResponse.json(
        {
          success: false,
          error: 'Session not found',
        },
        { status: 404 }
      );
    }

    // Get messages based on query params
    let messageRows;
    if (recent && limit) {
      messageRows = await getRecentMessages(id, limit);
    } else {
      messageRows = await getMessagesBySession(id, { dayNumber, limit });
    }

    // Convert messages to API format
    const messages: Message[] = messageRows.map((row) => ({
      id: row.id,
      sessionId: row.sessionId,
      role: row.role as 'user' | 'assistant' | 'system',
      content: row.content,
      tokensUsed: row.tokensUsed ?? undefined,
      latencyMs: row.latencyMs ?? undefined,
      dayNumber: row.dayNumber ?? undefined,
      messageIndex: row.messageIndex ?? undefined,
      createdAt: row.createdAt,
    }));

    // Build response
    const response: MessagesResponse = { messages };

    // Include stats if requested
    if (includeStats) {
      const [totalMessages, totalTokens, averageLatencyMs] = await Promise.all([
        getMessageCount(id),
        getSessionTokenUsage(id),
        getSessionAverageLatency(id),
      ]);

      response.stats = {
        totalMessages,
        totalTokens,
        averageLatencyMs,
      };
    }

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error('Get messages error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}
