// src/app/api/chat/no-memory/stream/route.ts
// No-memory chat API endpoint with streaming support

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { streamText, type LanguageModel } from 'ai';
import { createAIModel, getChatConfig } from '@/lib/ai/provider';
import { NO_MEMORY_SYSTEM_PROMPT } from '@/lib/ai/chat';
import { createMessage } from '@/lib/db/queries/messages';
import { getSessionById, touchSession } from '@/lib/db/queries/sessions';
import type { ApiResponse } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Request body schema for the streaming no-memory chat endpoint.
 */
const StreamingChatRequestSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID format'),
  message: z.string().min(1, 'Message cannot be empty').max(10000, 'Message too long'),
  dayNumber: z.number().int().min(1).optional(),
  messageIndex: z.number().int().min(0).optional(),
});

export type StreamingChatRequest = z.infer<typeof StreamingChatRequestSchema>;

/**
 * POST /api/chat/no-memory/stream
 *
 * Sends a message to the no-memory agent and receives a streaming response.
 * The agent has no context from previous messages - each message is treated independently.
 *
 * Request body:
 * - sessionId: UUID of the conversation session
 * - message: The user's message text
 * - dayNumber: Optional day number for simulation tracking
 * - messageIndex: Optional message index within the day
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

    const { sessionId, message, dayNumber, messageIndex } = validation.data;

    debugLog('chat', `Streaming no-memory chat request for session ${sessionId}`);

    // Verify session exists and is for no_memory agent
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

    if (session.agentType !== 'no_memory') {
      return NextResponse.json(
        {
          success: false,
          error: 'Session is not a no-memory session',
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

    // Get AI config
    const aiConfig = getChatConfig();
    const model = createAIModel(aiConfig) as LanguageModel;
    const startTime = Date.now();

    // Start streaming response
    const result = streamText({
      model,
      system: NO_MEMORY_SYSTEM_PROMPT,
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
    console.error('Streaming no-memory chat error:', error);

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
