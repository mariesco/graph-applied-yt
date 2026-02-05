// src/lib/config/index.ts
// Re-export all configuration utilities

export {
  // Environment
  getEnv,
  validateEnv,
  clearEnvCache,
  type EnvConfig,
  // AI Configuration
  getChatConfig,
  getExtractionConfig,
  getEvalConfig,
  getAllConfigs,
  // Database Configuration
  getDatabaseConfig,
  getGraphName,
  type DatabaseConfig,
  // Feature Flags
  getFeatureFlags,
  type FeatureFlags,
  // Application Configuration
  getAppConfig,
  type AppConfig,
  // Debug Logging
  debugLog,
  // Validation Mode
  validationLog,
  getValidationConfig,
  isValidationMode,
  type DebugCategory,
} from './env';

// Runtime configuration (with overrides)
export {
  setRuntimeOverrides,
  getRuntimeOverrides,
  clearRuntimeOverrides,
  getRuntimeChatConfig,
  getRuntimeExtractionConfig,
  getRuntimeEvalConfig,
  getRuntimeAllConfigs,
  hasRuntimeOverrides,
} from './runtime';
