// src/lib/config/env.ts
// Environment variable configuration with Zod validation

import { z } from 'zod';
import type { AIProvider, AIConfig, ProviderConfig } from '@/lib/types';

// ============ Zod Schemas ============

const aiProviderSchema = z.enum(['openai', 'anthropic', 'google', 'groq', 'ollama', 'fireworks']);

// Helper to create boolean schemas with defaults
// Since transforms happen after, defaults must match output type
const createBooleanSchema = (defaultValue: boolean) =>
  z
    .enum(['true', 'false', '1', '0', ''])
    .optional()
    .transform((val) => {
      if (val === undefined || val === '') return defaultValue;
      return val === 'true' || val === '1';
    });

const portSchema = z.coerce.number().min(1).max(65535);

// Main environment schema
const envSchema = z.object({
  // AI Provider Configuration
  AI_PROVIDER: aiProviderSchema.default('ollama'),
  AI_MODEL: z.string().default('llama3.2:3b'),

  // Ollama Configuration
  OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434'),
  OLLAMA_CHAT_MODEL: z.string().optional(),
  OLLAMA_EXTRACTION_MODEL: z.string().optional(),
  OLLAMA_EVAL_MODEL: z.string().optional(),

  // Cloud Provider API Keys
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GOOGLE_API_KEY: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  FIREWORKS_API_KEY: z.string().optional(),

  // Extraction Model
  EXTRACTION_PROVIDER: aiProviderSchema.optional(),
  EXTRACTION_MODEL: z.string().optional(),

  // Evaluation Model
  EVAL_PROVIDER: aiProviderSchema.optional(),
  EVAL_MODEL: z.string().optional(),

  // Database Configuration
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5433/memory_agents'),
  POSTGRES_USER: z.string().default('postgres'),
  POSTGRES_PASSWORD: z.string().default('postgres'),
  POSTGRES_DB: z.string().default('memory_agents'),
  POSTGRES_HOST: z.string().default('localhost'),
  POSTGRES_PORT: portSchema.default(5433),

  // Apache AGE Configuration
  AGE_GRAPH_NAME: z.string().default('user_knowledge'),

  // Application Settings
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  PORT: portSchema.default(3000),

  // Feature Flags
  ENABLE_STREAMING: createBooleanSchema(true),
  ENABLE_TOKEN_TRACKING: createBooleanSchema(true),
  ENABLE_LATENCY_TRACKING: createBooleanSchema(true),
  DEBUG_MODE: createBooleanSchema(false),
  DEBUG_EXTRACTION: createBooleanSchema(false),
  DEBUG_GRAPH_QUERIES: createBooleanSchema(false),

  // Validation Mode
  VALIDATION_MODE: createBooleanSchema(false),
  VALIDATION_PROVIDER: aiProviderSchema.optional(),
  VALIDATION_MODEL: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

// ============ Environment Validation ============

let cachedEnv: EnvConfig | null = null;

/**
 * Validates and returns the environment configuration.
 * Caches the result for subsequent calls.
 * @throws {Error} If required environment variables are missing or invalid
 */
export function getEnv(): EnvConfig {
  if (cachedEnv) {
    return cachedEnv;
  }

  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(`Environment validation failed:\n${errors}`);
  }

  cachedEnv = result.data;
  return cachedEnv;
}

/**
 * Validates environment and returns errors if any.
 * Does not throw, useful for health checks.
 */
export function validateEnv(): { valid: boolean; errors: string[] } {
  const result = envSchema.safeParse(process.env);

  if (result.success) {
    return { valid: true, errors: [] };
  }

  return {
    valid: false,
    errors: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
  };
}

/**
 * Clears the cached environment configuration.
 * Useful for testing.
 */
export function clearEnvCache(): void {
  cachedEnv = null;
}

// ============ AI Configuration Helpers ============

/**
 * Gets the API key for a specific provider
 */
function getApiKey(provider: AIProvider): string | undefined {
  const env = getEnv();

  switch (provider) {
    case 'openai':
      return env.OPENAI_API_KEY;
    case 'anthropic':
      return env.ANTHROPIC_API_KEY;
    case 'google':
      return env.GOOGLE_API_KEY;
    case 'groq':
      return env.GROQ_API_KEY;
    case 'fireworks':
      return env.FIREWORKS_API_KEY;
    case 'ollama':
      return undefined; // Ollama doesn't need an API key
  }
}

/**
 * Returns the chat model configuration.
 * In validation mode, forces Ollama.
 */
export function getChatConfig(): AIConfig {
  const env = getEnv();

  // In validation mode, force Ollama
  if (env.VALIDATION_MODE) {
    return {
      provider: 'ollama',
      model: env.VALIDATION_MODEL || env.OLLAMA_CHAT_MODEL || env.AI_MODEL,
      baseUrl: env.OLLAMA_BASE_URL,
    };
  }

  const provider = env.AI_PROVIDER;
  const model = env.AI_MODEL;

  return {
    provider,
    model,
    baseUrl: provider === 'ollama' ? env.OLLAMA_BASE_URL : undefined,
    apiKey: getApiKey(provider),
  };
}

/**
 * Returns the extraction model configuration.
 * Falls back to chat config if not specified.
 */
export function getExtractionConfig(): AIConfig {
  const env = getEnv();

  // In validation mode, force Ollama
  if (env.VALIDATION_MODE) {
    return {
      provider: 'ollama',
      model: env.VALIDATION_MODEL || env.OLLAMA_EXTRACTION_MODEL || env.AI_MODEL,
      baseUrl: env.OLLAMA_BASE_URL,
    };
  }

  const provider = env.EXTRACTION_PROVIDER || env.AI_PROVIDER;
  const model = env.EXTRACTION_MODEL || env.OLLAMA_EXTRACTION_MODEL || env.AI_MODEL;

  return {
    provider,
    model,
    baseUrl: provider === 'ollama' ? env.OLLAMA_BASE_URL : undefined,
    apiKey: getApiKey(provider),
  };
}

/**
 * Returns the evaluation model configuration.
 * Falls back to chat config if not specified.
 */
export function getEvalConfig(): AIConfig {
  const env = getEnv();

  // In validation mode, force Ollama
  if (env.VALIDATION_MODE) {
    return {
      provider: 'ollama',
      model: env.VALIDATION_MODEL || env.OLLAMA_EVAL_MODEL || env.AI_MODEL,
      baseUrl: env.OLLAMA_BASE_URL,
    };
  }

  const provider = env.EVAL_PROVIDER || env.AI_PROVIDER;
  const model = env.EVAL_MODEL || env.OLLAMA_EVAL_MODEL || env.AI_MODEL;

  return {
    provider,
    model,
    baseUrl: provider === 'ollama' ? env.OLLAMA_BASE_URL : undefined,
    apiKey: getApiKey(provider),
  };
}

/**
 * Returns all AI configurations at once.
 */
export function getAllConfigs(): ProviderConfig {
  return {
    chat: getChatConfig(),
    extraction: getExtractionConfig(),
    evaluation: getEvalConfig(),
  };
}

// ============ Database Configuration ============

export interface DatabaseConfig {
  url: string;
  user: string;
  password: string;
  database: string;
  host: string;
  port: number;
}

/**
 * Returns database connection configuration.
 */
export function getDatabaseConfig(): DatabaseConfig {
  const env = getEnv();

  return {
    url: env.DATABASE_URL,
    user: env.POSTGRES_USER,
    password: env.POSTGRES_PASSWORD,
    database: env.POSTGRES_DB,
    host: env.POSTGRES_HOST,
    port: env.POSTGRES_PORT,
  };
}

/**
 * Returns the Apache AGE graph name.
 */
export function getGraphName(): string {
  return getEnv().AGE_GRAPH_NAME;
}

// ============ Feature Flags ============

export interface FeatureFlags {
  enableStreaming: boolean;
  enableTokenTracking: boolean;
  enableLatencyTracking: boolean;
  debugMode: boolean;
  debugExtraction: boolean;
  debugGraphQueries: boolean;
  validationMode: boolean;
}

/**
 * Returns feature flag configuration.
 */
export function getFeatureFlags(): FeatureFlags {
  const env = getEnv();

  return {
    enableStreaming: env.ENABLE_STREAMING,
    enableTokenTracking: env.ENABLE_TOKEN_TRACKING,
    enableLatencyTracking: env.ENABLE_LATENCY_TRACKING,
    debugMode: env.DEBUG_MODE,
    debugExtraction: env.DEBUG_EXTRACTION,
    debugGraphQueries: env.DEBUG_GRAPH_QUERIES,
    validationMode: env.VALIDATION_MODE,
  };
}

// ============ Application Configuration ============

export interface AppConfig {
  nodeEnv: 'development' | 'production' | 'test';
  appUrl: string;
  port: number;
  isDevelopment: boolean;
  isProduction: boolean;
  isTest: boolean;
}

/**
 * Returns application configuration.
 */
export function getAppConfig(): AppConfig {
  const env = getEnv();
  const nodeEnv = env.NODE_ENV;

  return {
    nodeEnv,
    appUrl: env.NEXT_PUBLIC_APP_URL,
    port: env.PORT,
    isDevelopment: nodeEnv === 'development',
    isProduction: nodeEnv === 'production',
    isTest: nodeEnv === 'test',
  };
}

// ============ Debug Logging ============

export type DebugCategory = 'extraction' | 'graph' | 'general' | 'chat' | 'session' | 'dataset' | 'evaluation' | 'validation' | 'ollama';

/**
 * Logs a debug message if debug mode is enabled.
 * In validation mode, extra logging is always enabled.
 */
export function debugLog(category: DebugCategory, message: string, data?: unknown): void {
  const flags = getFeatureFlags();

  // In validation mode, enable extra logging for all categories
  const shouldLog =
    flags.debugMode ||
    flags.validationMode || // Validation mode enables extra logging
    (category === 'extraction' && flags.debugExtraction) ||
    (category === 'graph' && flags.debugGraphQueries);

  if (shouldLog) {
    const prefix = flags.validationMode
      ? `[VALIDATION:${category.toUpperCase()}]`
      : `[DEBUG:${category.toUpperCase()}]`;
    if (data !== undefined) {
      console.log(prefix, message, data);
    } else {
      console.log(prefix, message);
    }
  }
}

/**
 * Logs a validation mode-specific message.
 * Only logs when validation mode is enabled.
 */
export function validationLog(message: string, data?: unknown): void {
  const flags = getFeatureFlags();

  if (flags.validationMode) {
    const prefix = '[VALIDATION]';
    if (data !== undefined) {
      console.log(prefix, message, data);
    } else {
      console.log(prefix, message);
    }
  }
}

/**
 * Returns validation mode configuration.
 */
export function getValidationConfig(): {
  enabled: boolean;
  provider: AIProvider;
  model: string;
  baseUrl: string;
} {
  const env = getEnv();

  return {
    enabled: env.VALIDATION_MODE,
    provider: 'ollama', // Always Ollama in validation mode
    model: env.VALIDATION_MODEL || env.AI_MODEL,
    baseUrl: env.OLLAMA_BASE_URL,
  };
}

/**
 * Checks if validation mode is enabled.
 */
export function isValidationMode(): boolean {
  return getEnv().VALIDATION_MODE;
}
