// src/lib/ai/chat.ts
// Chat functionality using Vercel AI SDK

import { generateText, type LanguageModel } from 'ai';
import { createAIModel } from './provider';
import type { AIConfig } from '@/lib/types';
import { debugLog, getRuntimeChatConfig } from '@/lib/config';

/**
 * System prompt for the no-memory agent.
 * This agent has no context about the user beyond the current message.
 */
export const NO_MEMORY_SYSTEM_PROMPT = `You are a helpful AI assistant. You answer questions based only on the current conversation.
You have no memory of previous conversations or any prior context about the user.
If the user asks about something you don't know or wasn't mentioned in this conversation, say that you don't have that information.
Be honest about your limitations - you cannot remember anything from past interactions.`;

/**
 * System prompt template for the with-KG agent.
 * This agent receives context from the knowledge graph.
 */
export function getWithKGSystemPrompt(context: string): string {
  return `You are a helpful AI assistant with access to a knowledge graph containing information about the user.

Use the following context about the user to provide personalized and accurate responses:

<user_context>
${context}
</user_context>

Guidelines:
- Use the context to provide relevant, personalized answers
- Reference specific facts from the context when applicable
- If the user asks about something not in the context, acknowledge that you don't have that information
- Be natural and conversational while using the available information
- Never make up information that isn't in the context`;
}

/**
 * Result from a chat completion.
 */
export interface ChatCompletionResult {
  content: string;
  tokensUsed: number;
  latencyMs: number;
}

/**
 * Generates a chat response using the specified AI model.
 *
 * @param messages - Array of messages for context (for no-memory, just the current message)
 * @param systemPrompt - System prompt to use
 * @param config - Optional AI configuration override
 * @returns The generated response with metrics
 */
export async function generateChatResponse(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  systemPrompt: string,
  config?: AIConfig
): Promise<ChatCompletionResult> {
  const startTime = Date.now();
  const aiConfig = config ?? getRuntimeChatConfig();

  debugLog('chat', `Generating response with ${aiConfig.provider}/${aiConfig.model}`);
  debugLog('chat', `Messages: ${messages.length}, System prompt length: ${systemPrompt.length}`);

  // Cast to LanguageModel for compatibility with different AI SDK versions
  const model = createAIModel(aiConfig) as LanguageModel;

  const result = await generateText({
    model,
    system: systemPrompt,
    messages: messages.map(m => ({
      role: m.role,
      content: m.content,
    })),
    temperature: aiConfig.temperature ?? 0.7,
    maxOutputTokens: aiConfig.maxTokens ?? 512, // Reduced from 1024 for faster responses
  });

  const latencyMs = Date.now() - startTime;
  const tokensUsed = result.usage?.totalTokens ?? 0;

  debugLog('chat', `Response generated in ${latencyMs}ms, tokens: ${tokensUsed}`);

  return {
    content: result.text,
    tokensUsed,
    latencyMs,
  };
}

/**
 * Generates a no-memory chat response.
 * Only uses the current message, no history context.
 *
 * @param userMessage - The user's message
 * @param config - Optional AI configuration override
 * @returns The generated response with metrics
 */
export async function generateNoMemoryResponse(
  userMessage: string,
  config?: AIConfig
): Promise<ChatCompletionResult> {
  return generateChatResponse(
    [{ role: 'user', content: userMessage }],
    NO_MEMORY_SYSTEM_PROMPT,
    config
  );
}

/**
 * Generates a with-KG chat response.
 * Uses the knowledge graph context to provide personalized answers.
 *
 * @param userMessage - The user's message
 * @param graphContext - Context from the knowledge graph
 * @param config - Optional AI configuration override
 * @returns The generated response with metrics
 */
export async function generateWithKGResponse(
  userMessage: string,
  graphContext: string,
  config?: AIConfig
): Promise<ChatCompletionResult> {
  const systemPrompt = getWithKGSystemPrompt(graphContext);

  return generateChatResponse(
    [{ role: 'user', content: userMessage }],
    systemPrompt,
    config
  );
}

/**
 * Converts a DB message row to the Message format for AI SDK.
 */
export function formatMessageForAI(message: {
  role: 'user' | 'assistant' | 'system';
  content: string;
}): { role: 'user' | 'assistant' | 'system'; content: string } {
  return {
    role: message.role,
    content: message.content,
  };
}
