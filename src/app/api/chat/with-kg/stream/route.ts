// src/app/api/chat/with-kg/stream/route.ts
// With-KG chat API endpoint with streaming support

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { streamText, type LanguageModel } from 'ai';
import { createAIModel, getChatConfig } from '@/lib/ai/provider';
import { getWithKGSystemPrompt } from '@/lib/ai/chat';
import { createMessage } from '@/lib/db/queries/messages';
import { getSessionById, touchSession } from '@/lib/db/queries/sessions';
import { getContextAsText } from '@/lib/graph/queries';
import type { ApiResponse } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Request body schema for the streaming with-KG chat endpoint.
 */
const StreamingChatRequestSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID format'),
  message: z.string().min(1, 'Message cannot be empty').max(10000, 'Message too long'),
  dayNumber: z.number().int().min(1).optional(),
  messageIndex: z.number().int().min(0).optional(),
  // Optional user ID for graph context lookup (defaults to 'user')
  userId: z.string().optional(),
  // Optional depth for context traversal (defaults to 2)
  contextDepth: z.number().int().min(1).max(5).optional(),
});

export type StreamingChatRequest = z.infer<typeof StreamingChatRequestSchema>;

/**
 * POST /api/chat/with-kg/stream
 *
 * Sends a message to the with-KG agent and receives a streaming response.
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
 * - Server-Sent Events stream with text deltas
 * - Final event includes usage statistics
 */
export async function POST(request: NextRequest): Promise<Response> {
  try {
    // Parse and validate request body
    const body = await request.json();
    const validation = StreamingChatRequestSchema.safeParse(body);

    if (!validation.success) {
      const errorMessages = validation.error.issues.map((issue) => issue.message).join(', ');
      return NextResponse.json(
        {
          success: false,
          error: `Invalid request: ${errorMessages}`,
        } as ApiResponse<never>,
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

    debugLog('chat', `Streaming with-KG chat request for session ${sessionId}`);

    // Verify session exists and is for with_kg agent
    const session = await getSessionById(sessionId);

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error: 'Session not found',
        } as ApiResponse<never>,
        { status: 404 }
      );
    }

    if (session.agentType !== 'with_kg') {
      return NextResponse.json(
        {
          success: false,
          error: 'Session is not a with-KG session',
        } as ApiResponse<never>,
        { status: 400 }
      );
    }

    // Store the user message first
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

    // Get system prompt with graph context
    const systemPrompt = getWithKGSystemPrompt(graphContext);

    // Get AI config
    const aiConfig = getChatConfig();
    const model = createAIModel(aiConfig) as LanguageModel;
    const startTime = Date.now();

    // Start streaming response
    const result = streamText({
      model,
      system: systemPrompt,
      messages: [{ role: 'user', content: message }],
      temperature: aiConfig.temperature ?? 0.7,
      maxOutputTokens: aiConfig.maxTokens ?? 1024,
      async onFinish({ text, usage }) {
        // Store the assistant message after streaming completes
        const latencyMs = Date.now() - startTime;
        const tokensUsed = usage?.totalTokens ?? 0;

        try {
          const assistantMessageRow = await createMessage({
            sessionId,
            role: 'assistant',
            content: text,
            tokensUsed,
            latencyMs,
            dayNumber,
            messageIndex: messageIndex !== undefined ? messageIndex + 1 : undefined,
          });

          debugLog('chat', `Stored assistant message: ${assistantMessageRow.id}, tokens: ${tokensUsed}, latency: ${latencyMs}ms`);

          // Update session timestamp
          await touchSession(sessionId);
        } catch (error) {
          console.error('Error storing assistant message:', error);
        }
      },
    });

    // Return the streaming response
    return result.toTextStreamResponse({
      headers: {
        'X-Accel-Buffering': 'no', // Disable nginx buffering
      },
    });
  } catch (error) {
    console.error('Streaming with-KG chat error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
      } as ApiResponse<never>,
      { status: 500 }
    );
  }
}
