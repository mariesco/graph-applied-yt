// src/hooks/index.ts
// Export all custom hooks

export { useChat } from './useChat';
export type {
  UseChatOptions,
  UseChatState,
  UseChatActions,
  UseChatReturn,
} from './useChat';

export { useGraph } from './useGraph';
export type {
  UseGraphOptions,
  UseGraphState,
  UseGraphActions,
  UseGraphReturn,
} from './useGraph';

// Future hooks will be exported here:
// export { useSimulation } from './useSimulation';
// export { useEvaluation } from './useEvaluation';
// export { useConfig } from './useConfig';
// export { useKeyboardShortcuts } from './useKeyboardShortcuts';
