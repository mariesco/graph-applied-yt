// src/app/api/chat/no-memory/route.ts
// No-memory chat API endpoint - chat without history context

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateNoMemoryResponse } from '@/lib/ai/chat';
import { createMessage } from '@/lib/db/queries/messages';
import { getSessionById, touchSession } from '@/lib/db/queries/sessions';
import type { ApiResponse, ChatResponse, Message } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Request body schema for the no-memory chat endpoint.
 */
const ChatRequestSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID format'),
  message: z.string().min(1, 'Message cannot be empty').max(10000, 'Message too long'),
  dayNumber: z.number().int().min(1).optional(),
  messageIndex: z.number().int().min(0).optional(),
});

type ChatRequest = z.infer<typeof ChatRequestSchema>;

/**
 * POST /api/chat/no-memory
 *
 * Sends a message to the no-memory agent and receives a response.
 * The agent has no context from previous messages - each message is treated independently.
 *
 * Request body:
 * - sessionId: UUID of the conversation session
 * - message: The user's message text
 * - dayNumber: Optional day number for simulation tracking
 * - messageIndex: Optional message index within the day
 *
 * Response:
 * - message: The assistant's response message
 * - tokensUsed: Number of tokens used for this completion
 * - latencyMs: Time taken to generate the response in milliseconds
 */
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<ChatResponse>>> {
  try {
    // Parse and validate request body
    const body = await request.json();
    const validation = ChatRequestSchema.safeParse(body);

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

    const { sessionId, message, dayNumber, messageIndex } = validation.data;

    debugLog('chat', `No-memory chat request for session ${sessionId}`);

    // Verify session exists and is for no_memory agent
    const session = await getSessionById(sessionId);

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error: 'Session not found',
        },
        { status: 404 }
      );
    }

    if (session.agentType !== 'no_memory') {
      return NextResponse.json(
        {
          success: false,
          error: 'Session is not a no-memory session',
        },
        { status: 400 }
      );
    }

    // Store the user message
    const userMessageRow = await createMessage({
      sessionId,
      role: 'user',
      content: message,
      dayNumber,
      messageIndex,
    });

    debugLog('chat', `Stored user message: ${userMessageRow.id}`);

    // Generate response from AI (no context, just the current message)
    const response = await generateNoMemoryResponse(message);

    // Store the assistant message
    const assistantMessageRow = await createMessage({
      sessionId,
      role: 'assistant',
      content: response.content,
      tokensUsed: response.tokensUsed,
      latencyMs: response.latencyMs,
      dayNumber,
      messageIndex: messageIndex !== undefined ? messageIndex + 1 : undefined,
    });

    debugLog('chat', `Stored assistant message: ${assistantMessageRow.id}`);

    // Update session timestamp
    await touchSession(sessionId);

    // Convert to API response format
    const responseMessage: Message = {
      id: assistantMessageRow.id,
      sessionId: assistantMessageRow.sessionId,
      role: assistantMessageRow.role as 'assistant',
      content: assistantMessageRow.content,
      tokensUsed: assistantMessageRow.tokensUsed ?? undefined,
      latencyMs: assistantMessageRow.latencyMs ?? undefined,
      dayNumber: assistantMessageRow.dayNumber ?? undefined,
      messageIndex: assistantMessageRow.messageIndex ?? undefined,
      createdAt: assistantMessageRow.createdAt,
    };

    return NextResponse.json({
      success: true,
      data: {
        message: responseMessage,
        tokensUsed: response.tokensUsed,
        latencyMs: response.latencyMs,
      },
    });
  } catch (error) {
    console.error('No-memory chat error:', error);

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
