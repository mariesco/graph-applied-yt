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

export {
  extractEntities,
  extractAndInsertEntities,
  batchExtractAndInsert,
  parseExtractionResponse,
} from './extraction';

export type { ExtractionInsertResult } from './extraction';

export {
  EXTRACTION_SYSTEM_PROMPT,
  getExtractionUserPrompt,
  VALID_NODE_TYPES,
  VALID_RELATION_TYPES,
  validateNodeType,
  validateRelationType,
  generateEntityId,
} from './prompts/extraction';

export type { ExtractionLLMResponse } from './prompts/extraction';

export {
  generateStreamingChatResponse,
  streamNoMemoryResponse,
  streamWithKGResponse,
  createStreamingResponse,
  parseStreamedTokens,
  collectStreamedText,
} from './streaming';

export type { StreamingChatOptions, StreamingChatResult } from './streaming';

export {
  JUDGE_SYSTEM_PROMPT,
  getJudgeUserPrompt,
  validateScore,
  validateJudgeResponse,
  calculateTotalScore,
  isAnswerCorrect,
  CORRECT_THRESHOLD,
} from './prompts/judge';

export type { JudgeLLMResponse } from './prompts/judge';
