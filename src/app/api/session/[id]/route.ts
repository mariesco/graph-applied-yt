// src/app/api/session/[id]/route.ts
// Get and delete individual session

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionById, deleteSession } from '@/lib/db/queries/sessions';
import { getMessagesBySession } from '@/lib/db/queries/messages';
import type { ApiResponse, AgentType, AIProvider, ConversationSession, Message } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Path params schema for session ID.
 */
const SessionIdSchema = z.object({
  id: z.string().uuid('Invalid session ID format'),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * GET /api/session/[id]
 *
 * Retrieves a session by ID including all its messages.
 *
 * Response:
 * - session: The session object with messages populated
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse<ApiResponse<{ session: ConversationSession }>>> {
  try {
    const params = await context.params;
    const validation = SessionIdSchema.safeParse(params);

    if (!validation.success) {
      const errorMessages = validation.error.issues.map((issue) => issue.message).join(', ');
      return NextResponse.json(
        {
          success: false,
          error: `Invalid request: ${errorMessages}`,
        },
        { status: 400 }
      );
    }

    const { id } = validation.data;

    debugLog('session', `Getting session: ${id}`);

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

    // Get all messages for this session
    const messageRows = await getMessagesBySession(id);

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

    // Convert to API response format
    const session: ConversationSession = {
      id: sessionRow.id,
      name: sessionRow.name,
      agentType: sessionRow.agentType as AgentType,
      modelProvider: sessionRow.modelProvider as AIProvider,
      modelName: sessionRow.modelName,
      datasetId: sessionRow.datasetId ?? undefined,
      messages,
      createdAt: sessionRow.createdAt,
      updatedAt: sessionRow.updatedAt,
    };

    return NextResponse.json({
      success: true,
      data: { session },
    });
  } catch (error) {
    console.error('Get session error:', error);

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

/**
 * DELETE /api/session/[id]
 *
 * Deletes a session and all its messages.
 *
 * Response:
 * - deleted: boolean indicating if the session was deleted
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse<ApiResponse<{ deleted: boolean }>>> {
  try {
    const params = await context.params;
    const validation = SessionIdSchema.safeParse(params);

    if (!validation.success) {
      const errorMessages = validation.error.issues.map((issue) => issue.message).join(', ');
      return NextResponse.json(
        {
          success: false,
          error: `Invalid request: ${errorMessages}`,
        },
        { status: 400 }
      );
    }

    const { id } = validation.data;

    debugLog('session', `Deleting session: ${id}`);

    // Check if session exists first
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

    // Delete session (messages cascade deleted by DB)
    const deleted = await deleteSession(id);

    debugLog('session', `Session deleted: ${id}, success: ${deleted}`);

    return NextResponse.json({
      success: true,
      data: { deleted },
    });
  } catch (error) {
    console.error('Delete session error:', error);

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
