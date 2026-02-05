// src/lib/config/runtime.ts
// Runtime configuration overrides that persist until server restart

import type { AIProvider, AIConfig, ProviderConfig } from '@/lib/types';
import { getChatConfig, getExtractionConfig, getEvalConfig } from './env';

/**
 * In-memory runtime config overrides.
 * These persist until server restart.
 */
interface RuntimeOverrides {
  chatProvider?: AIProvider;
  chatModel?: string;
  extractionProvider?: AIProvider;
  extractionModel?: string;
  evalProvider?: AIProvider;
  evalModel?: string;
}

let runtimeOverrides: RuntimeOverrides = {};

/**
 * Sets runtime configuration overrides.
 */
export function setRuntimeOverrides(overrides: Partial<RuntimeOverrides>): void {
  runtimeOverrides = { ...runtimeOverrides, ...overrides };
}

/**
 * Gets all current runtime overrides.
 */
export function getRuntimeOverrides(): RuntimeOverrides {
  return { ...runtimeOverrides };
}

/**
 * Clears all runtime overrides.
 */
export function clearRuntimeOverrides(): void {
  runtimeOverrides = {};
}

/**
 * Gets the chat config with runtime overrides applied.
 */
export function getRuntimeChatConfig(): AIConfig {
  const baseConfig = getChatConfig();

  return {
    ...baseConfig,
    provider: runtimeOverrides.chatProvider ?? baseConfig.provider,
    model: runtimeOverrides.chatModel ?? baseConfig.model,
  };
}

/**
 * Gets the extraction config with runtime overrides applied.
 */
export function getRuntimeExtractionConfig(): AIConfig {
  const baseConfig = getExtractionConfig();

  return {
    ...baseConfig,
    provider: runtimeOverrides.extractionProvider ?? baseConfig.provider,
    model: runtimeOverrides.extractionModel ?? baseConfig.model,
  };
}

/**
 * Gets the eval config with runtime overrides applied.
 */
export function getRuntimeEvalConfig(): AIConfig {
  const baseConfig = getEvalConfig();

  return {
    ...baseConfig,
    provider: runtimeOverrides.evalProvider ?? baseConfig.provider,
    model: runtimeOverrides.evalModel ?? baseConfig.model,
  };
}

/**
 * Gets all configs with runtime overrides applied.
 */
export function getRuntimeAllConfigs(): ProviderConfig {
  return {
    chat: getRuntimeChatConfig(),
    extraction: getRuntimeExtractionConfig(),
    evaluation: getRuntimeEvalConfig(),
  };
}

/**
 * Checks if there are any runtime overrides set.
 */
export function hasRuntimeOverrides(): boolean {
  return Object.keys(runtimeOverrides).length > 0;
}
