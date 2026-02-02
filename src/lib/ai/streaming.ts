// src/lib/ai/streaming.ts
// Streaming helpers for Server-Sent Events chat responses

import { streamText, type LanguageModel } from 'ai';
import { createAIModel, getChatConfig } from './provider';
import { NO_MEMORY_SYSTEM_PROMPT, getWithKGSystemPrompt } from './chat';
import type { AIConfig } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Configuration options for streaming chat.
 */
export interface StreamingChatOptions {
  /** AI configuration override */
  config?: AIConfig;
  /** Callback when streaming starts */
  onStart?: () => void;
  /** Callback when streaming completes with final text and usage */
  onComplete?: (result: { text: string; tokensUsed: number }) => void;
  /** Callback for each text delta */
  onTextDelta?: (delta: string) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

/**
 * Result from initiating a streaming chat.
 */
export interface StreamingChatResult {
  /** The readable stream for SSE */
  stream: ReadableStream<Uint8Array>;
  /** Promise that resolves when streaming completes with final metrics */
  completion: Promise<{ text: string; tokensUsed: number; latencyMs: number }>;
}

/**
 * Generates a streaming chat response.
 *
 * @param messages - Array of messages for context
 * @param systemPrompt - System prompt to use
 * @param options - Streaming options including callbacks
 * @returns Object with stream and completion promise
 */
export async function generateStreamingChatResponse(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  systemPrompt: string,
  options: StreamingChatOptions = {}
): Promise<StreamingChatResult> {
  const startTime = Date.now();
  const aiConfig = options.config ?? getChatConfig();

  debugLog('chat', `Starting streaming response with ${aiConfig.provider}/${aiConfig.model}`);

  // Cast to LanguageModel for compatibility
  const model = createAIModel(aiConfig) as LanguageModel;

  const result = streamText({
    model,
    system: systemPrompt,
    messages: messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
    temperature: aiConfig.temperature ?? 0.7,
    maxOutputTokens: aiConfig.maxTokens ?? 1024,
    onChunk: ({ chunk }) => {
      if (chunk.type === 'text-delta' && options.onTextDelta) {
        options.onTextDelta(chunk.text);
      }
    },
  });

  if (options.onStart) {
    options.onStart();
  }

  // Create completion promise that resolves when streaming is done
  const completion = (async () => {
    try {
      // Wait for the stream to complete and get the full response
      const finalResult = await result;
      const text = await finalResult.text;
      const usage = await finalResult.usage;
      const tokensUsed = usage?.totalTokens ?? 0;
      const latencyMs = Date.now() - startTime;

      debugLog('chat', `Streaming completed in ${latencyMs}ms, tokens: ${tokensUsed}`);

      if (options.onComplete) {
        options.onComplete({ text, tokensUsed });
      }

      return { text, tokensUsed, latencyMs };
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      if (options.onError) {
        options.onError(err);
      }
      throw err;
    }
  })();

  // Get the stream from the result - use toTextStreamResponse for AI SDK v6
  const streamResult = await result;
  const response = streamResult.toTextStreamResponse();
  const stream = response.body!;

  return { stream, completion };
}

/**
 * Generates a streaming no-memory chat response.
 *
 * @param userMessage - The user's message
 * @param options - Streaming options
 * @returns Object with stream and completion promise
 */
export async function streamNoMemoryResponse(
  userMessage: string,
  options: StreamingChatOptions = {}
): Promise<StreamingChatResult> {
  return generateStreamingChatResponse(
    [{ role: 'user', content: userMessage }],
    NO_MEMORY_SYSTEM_PROMPT,
    options
  );
}

/**
 * Generates a streaming with-KG chat response.
 *
 * @param userMessage - The user's message
 * @param graphContext - Context from the knowledge graph
 * @param options - Streaming options
 * @returns Object with stream and completion promise
 */
export async function streamWithKGResponse(
  userMessage: string,
  graphContext: string,
  options: StreamingChatOptions = {}
): Promise<StreamingChatResult> {
  const systemPrompt = getWithKGSystemPrompt(graphContext);

  return generateStreamingChatResponse(
    [{ role: 'user', content: userMessage }],
    systemPrompt,
    options
  );
}

/**
 * Creates a Response object for streaming.
 * Used to return SSE streams from Next.js API routes.
 *
 * @param stream - The readable stream from streaming chat
 * @returns A Response object suitable for SSE
 */
export function createStreamingResponse(stream: ReadableStream<Uint8Array>): Response {
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable nginx buffering
    },
  });
}


/**
 * Parses streamed tokens from a ReadableStream.
 * Yields each text chunk as it arrives.
 *
 * @param stream - The readable stream to parse
 * @yields Each text chunk from the stream
 */
export async function* parseStreamedTokens(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      const text = decoder.decode(value, { stream: true });

      // Parse SSE format: data: {...}\n\n
      const lines = text.split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            return;
          }
          try {
            const parsed = JSON.parse(data);
            // Handle AI SDK's streaming format
            if (parsed.type === 'text-delta' && parsed.text) {
              yield parsed.text;
            } else if (typeof parsed === 'string') {
              yield parsed;
            }
          } catch {
            // Not JSON, might be raw text
            if (data.trim()) {
              yield data;
            }
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Collects all tokens from a stream into a single string.
 * Useful for getting the complete response after streaming.
 *
 * @param stream - The readable stream to collect
 * @returns The complete text from all tokens
 */
export async function collectStreamedText(stream: ReadableStream<Uint8Array>): Promise<string> {
  let result = '';

  for await (const token of parseStreamedTokens(stream)) {
    result += token;
  }

  return result;
}
