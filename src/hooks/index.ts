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

export { useSimulation } from './useSimulation';
export type {
  UseSimulationOptions,
  UseSimulationState,
  UseSimulationActions,
  UseSimulationReturn,
  MessagePosition,
  SimulationProgress,
} from './useSimulation';

export { useKeyboardShortcuts, useSimulationKeyboardShortcuts, getKeyDisplayName } from './useKeyboardShortcuts';
export type {
  KeyboardShortcut,
  UseKeyboardShortcutsOptions,
  SimulationControls,
  UseKeyboardShortcutsReturn,
  UseSimulationKeyboardShortcutsOptions,
} from './useKeyboardShortcuts';

// Future hooks will be exported here:
// export { useEvaluation } from './useEvaluation';
// export { useConfig } from './useConfig';
