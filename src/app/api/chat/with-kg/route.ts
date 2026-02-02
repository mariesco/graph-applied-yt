// src/app/api/chat/with-kg/route.ts
// With-KG chat API endpoint - chat with Knowledge Graph context

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateWithKGResponse } from '@/lib/ai/chat';
import { createMessage } from '@/lib/db/queries/messages';
import { getSessionById, touchSession } from '@/lib/db/queries/sessions';
import { getContextAsText } from '@/lib/graph/queries';
import type { ApiResponse, ChatResponse, Message } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Request body schema for the with-KG chat endpoint.
 */
const ChatRequestSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID format'),
  message: z.string().min(1, 'Message cannot be empty').max(10000, 'Message too long'),
  dayNumber: z.number().int().min(1).optional(),
  messageIndex: z.number().int().min(0).optional(),
  // Optional user ID for graph context lookup (defaults to 'user')
  userId: z.string().optional(),
  // Optional depth for context traversal (defaults to 2)
  contextDepth: z.number().int().min(1).max(5).optional(),
});

// Type exported for external use if needed
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

/**
 * POST /api/chat/with-kg
 *
 * Sends a message to the with-KG agent and receives a response.
 * The agent has access to the Knowledge Graph context about the user.
 *
 * Request body:
 * - sessionId: UUID of the conversation session
 * - message: The user's message text
 * - dayNumber: Optional day number for simulation tracking
 * - messageIndex: Optional message index within the day
 * - userId: Optional user node ID for context (default: 'user')
 * - contextDepth: Optional graph traversal depth (default: 2, max: 5)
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

    const {
      sessionId,
      message,
      dayNumber,
      messageIndex,
      userId = 'user',
      contextDepth = 2,
    } = validation.data;

    debugLog('chat', `With-KG chat request for session ${sessionId}`);

    // Verify session exists and is for with_kg agent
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

    if (session.agentType !== 'with_kg') {
      return NextResponse.json(
        {
          success: false,
          error: 'Session is not a with-KG session',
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

    // Fetch Knowledge Graph context for the user
    const graphContext = await getContextAsText(userId, contextDepth);

    debugLog('chat', `Graph context fetched (${graphContext.length} chars)`);

    // Generate response from AI with graph context
    const response = await generateWithKGResponse(message, graphContext);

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
    console.error('With-KG chat error:', error);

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
