// src/lib/ai/index.ts
// AI module exports

export {
  createAIModel,
  getChatConfig,
  getExtractionConfig,
  getEvalConfig,
  getAllConfigs,
  checkOllamaHealth,
  isOllamaModelAvailable,
  ensureOllamaModel,
  validateProviderConfig,
  clearProviderCache,
} from './provider';

export type { OllamaHealthResult } from './provider';

export {
  generateChatResponse,
  generateNoMemoryResponse,
  generateWithKGResponse,
  NO_MEMORY_SYSTEM_PROMPT,
  getWithKGSystemPrompt,
  formatMessageForAI,
} from './chat';

export type { ChatCompletionResult } from './chat';
