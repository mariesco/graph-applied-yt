// src/lib/ai/provider.ts
// AI Provider Factory with multi-provider support

import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { createFireworks } from '@ai-sdk/fireworks';
// Note: Using OpenAI-compatible API for Ollama instead of ollama-ai-provider
// due to compatibility issues with AI SDK v6
import type { AIConfig, AIProvider, ProviderConfig } from '@/lib/types';
import {
  getChatConfig as getConfigChatConfig,
  getExtractionConfig as getConfigExtractionConfig,
  getEvalConfig as getConfigEvalConfig,
  getEnv,
} from '@/lib/config';

// ============ Provider Instances ============

// Lazy-loaded provider instances to avoid initialization errors when API keys aren't set
let openaiInstance: ReturnType<typeof createOpenAI> | null = null;
let anthropicInstance: ReturnType<typeof createAnthropic> | null = null;
let googleInstance: ReturnType<typeof createGoogleGenerativeAI> | null = null;
let groqInstance: ReturnType<typeof createGroq> | null = null;
let fireworksInstance: ReturnType<typeof createFireworks> | null = null;

function getOpenAIProvider() {
  if (!openaiInstance) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required for OpenAI provider');
    }
    openaiInstance = createOpenAI({ apiKey });
  }
  return openaiInstance;
}

function getAnthropicProvider() {
  if (!anthropicInstance) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY is required for Anthropic provider');
    }
    anthropicInstance = createAnthropic({ apiKey });
  }
  return anthropicInstance;
}

function getGoogleProvider() {
  if (!googleInstance) {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error('GOOGLE_API_KEY is required for Google provider');
    }
    googleInstance = createGoogleGenerativeAI({ apiKey });
  }
  return googleInstance;
}

function getGroqProvider() {
  if (!groqInstance) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('GROQ_API_KEY is required for Groq provider');
    }
    groqInstance = createGroq({ apiKey });
  }
  return groqInstance;
}

function getFireworksProvider() {
  if (!fireworksInstance) {
    const apiKey = process.env.FIREWORKS_API_KEY;
    if (!apiKey) {
      throw new Error('FIREWORKS_API_KEY is required for Fireworks provider');
    }
    fireworksInstance = createFireworks({ apiKey });
  }
  return fireworksInstance;
}

// ============ Model Factory ============

/**
 * Creates an AI model instance based on the provided configuration.
 * Supports OpenAI, Anthropic, Google, Groq, and Ollama providers.
 *
 * @param config - The AI configuration specifying provider, model, and optional settings
 * @returns A model instance compatible with Vercel AI SDK
 * @throws {Error} If provider is unsupported or required API key is missing
 *
 * @example
 * ```typescript
 * const model = createAIModel({
 *   provider: 'ollama',
 *   model: 'llama3.2:8b',
 *   baseUrl: 'http://localhost:11434'
 * });
 * ```
 */
export function createAIModel(config: AIConfig) {
  const { provider, model, baseUrl } = config;

  switch (provider) {
    case 'openai': {
      const openai = getOpenAIProvider();
      return openai(model);
    }

    case 'anthropic': {
      const anthropic = getAnthropicProvider();
      return anthropic(model);
    }

    case 'google': {
      const google = getGoogleProvider();
      return google(model);
    }

    case 'groq': {
      const groq = getGroqProvider();
      return groq(model);
    }

    case 'fireworks': {
      const fireworks = getFireworksProvider();
      return fireworks(model);
    }

    case 'ollama': {
      // Use OpenAI-compatible API with Ollama's base URL
      // Ollama supports OpenAI API format at /v1 endpoint
      const ollamaBaseUrl = baseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
      const ollamaProvider = createOpenAI({
        baseURL: `${ollamaBaseUrl}/v1`,
        apiKey: 'ollama', // Ollama doesn't require an API key but the SDK requires a non-empty string
      });
      return ollamaProvider(model);
    }

    default: {
      // TypeScript exhaustive check
      const _exhaustiveCheck: never = provider;
      throw new Error(`Unsupported AI provider: ${_exhaustiveCheck}`);
    }
  }
}

// ============ Configuration Helpers ============

/**
 * Gets the chat model configuration.
 * Re-exports from config module for convenience.
 */
export function getChatConfig(): AIConfig {
  return getConfigChatConfig();
}

/**
 * Gets the extraction model configuration.
 * Re-exports from config module for convenience.
 */
export function getExtractionConfig(): AIConfig {
  return getConfigExtractionConfig();
}

/**
 * Gets the evaluation model configuration.
 * Re-exports from config module for convenience.
 */
export function getEvalConfig(): AIConfig {
  return getConfigEvalConfig();
}

/**
 * Gets all AI configurations at once.
 */
export function getAllConfigs(): ProviderConfig {
  return {
    chat: getChatConfig(),
    extraction: getExtractionConfig(),
    evaluation: getEvalConfig(),
  };
}

// ============ Ollama Health Check ============

export interface OllamaHealthResult {
  available: boolean;
  models: string[];
  error?: string;
}

/**
 * Checks if Ollama is available and returns available models.
 *
 * @returns Object containing availability status and list of available models
 *
 * @example
 * ```typescript
 * const health = await checkOllamaHealth();
 * if (health.available) {
 *   console.log('Available models:', health.models);
 * } else {
 *   console.error('Ollama error:', health.error);
 * }
 * ```
 */
export async function checkOllamaHealth(): Promise<OllamaHealthResult> {
  try {
    const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    const response = await fetch(`${baseUrl}/api/tags`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      return {
        available: false,
        models: [],
        error: `Ollama responded with status ${response.status}`,
      };
    }

    const data = (await response.json()) as { models?: Array<{ name: string }> };
    const models = data.models?.map((m) => m.name) || [];

    return { available: true, models };
  } catch (error) {
    return {
      available: false,
      models: [],
      error: error instanceof Error ? error.message : 'Unknown error connecting to Ollama',
    };
  }
}

/**
 * Checks if a specific model is available in Ollama.
 *
 * @param modelName - The model name to check (e.g., 'llama3.2:8b')
 * @returns True if model is available
 */
export async function isOllamaModelAvailable(modelName: string): Promise<boolean> {
  const health = await checkOllamaHealth();
  if (!health.available) return false;

  // Model names in Ollama can be with or without tag
  // e.g., 'llama3.2' matches 'llama3.2:latest' or 'llama3.2:8b'
  const baseName = modelName.split(':')[0];
  return health.models.some((m) => m === modelName || m.startsWith(`${baseName}:`));
}

/**
 * Ensures a model is available in Ollama, pulling it if necessary.
 *
 * @param modelName - The model name to ensure (e.g., 'llama3.2:8b')
 * @returns True if model is now available
 *
 * @example
 * ```typescript
 * const ready = await ensureOllamaModel('llama3.2:8b');
 * if (!ready) {
 *   console.error('Failed to pull model');
 * }
 * ```
 */
export async function ensureOllamaModel(modelName: string): Promise<boolean> {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

  try {
    // Check if model exists
    if (await isOllamaModelAvailable(modelName)) {
      return true;
    }

    // Pull the model
    console.log(`Pulling Ollama model: ${modelName}...`);

    const response = await fetch(`${baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: modelName }),
    });

    if (!response.ok) {
      console.error(`Failed to pull model: ${response.status}`);
      return false;
    }

    // The pull endpoint streams progress, we need to consume it
    const reader = response.body?.getReader();
    if (reader) {
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // Parse progress updates (newline-delimited JSON)
        const text = decoder.decode(value);
        const lines = text.split('\n').filter((line) => line.trim());

        for (const line of lines) {
          try {
            const progress = JSON.parse(line) as { status?: string; completed?: number; total?: number };
            if (progress.status === 'success') {
              console.log(`Model ${modelName} pulled successfully`);
              return true;
            }
            // Log progress occasionally
            if (progress.total && progress.completed) {
              const percent = Math.round((progress.completed / progress.total) * 100);
              if (percent % 25 === 0) {
                console.log(`Pulling ${modelName}: ${percent}%`);
              }
            }
          } catch {
            // Ignore parse errors for incomplete JSON
          }
        }
      }
    }

    // Verify the model is now available
    return await isOllamaModelAvailable(modelName);
  } catch (error) {
    console.error('Error ensuring Ollama model:', error);
    return false;
  }
}

// ============ Provider Validation ============

/**
 * Validates that all required API keys are available for the configured providers.
 *
 * @returns Object containing validation results
 */
export function validateProviderConfig(): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const env = getEnv();
  const chatConfig = getChatConfig();
  const extractionConfig = getExtractionConfig();
  const evalConfig = getEvalConfig();

  // Check each configured provider
  const configuredProviders = new Set<AIProvider>([
    chatConfig.provider,
    extractionConfig.provider,
    evalConfig.provider,
  ]);

  for (const provider of configuredProviders) {
    switch (provider) {
      case 'openai':
        if (!env.OPENAI_API_KEY) {
          errors.push('OPENAI_API_KEY is required when using OpenAI provider');
        }
        break;
      case 'anthropic':
        if (!env.ANTHROPIC_API_KEY) {
          errors.push('ANTHROPIC_API_KEY is required when using Anthropic provider');
        }
        break;
      case 'google':
        if (!env.GOOGLE_API_KEY) {
          errors.push('GOOGLE_API_KEY is required when using Google provider');
        }
        break;
      case 'groq':
        if (!env.GROQ_API_KEY) {
          errors.push('GROQ_API_KEY is required when using Groq provider');
        }
        break;
      case 'ollama':
        // No API key needed, but warn if URL isn't set
        if (!env.OLLAMA_BASE_URL) {
          warnings.push('OLLAMA_BASE_URL not set, using default http://localhost:11434');
        }
        break;
      case 'fireworks':
        if (!env.FIREWORKS_API_KEY) {
          errors.push('FIREWORKS_API_KEY is required when using Fireworks provider');
        }
        break;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============ Clear Provider Cache ============

/**
 * Clears cached provider instances.
 * Useful for testing or when API keys change.
 */
export function clearProviderCache(): void {
  openaiInstance = null;
  anthropicInstance = null;
  googleInstance = null;
  groqInstance = null;
}
