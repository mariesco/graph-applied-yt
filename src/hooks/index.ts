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

export { useEvaluation } from './useEvaluation';
export type {
  UseEvaluationOptions,
  UseEvaluationState,
  UseEvaluationActions,
  UseEvaluationReturn,
  EvaluationConfig,
  EvaluationRunSummary,
} from './useEvaluation';

export { useOllamaModels } from './useOllamaModels';
export type {
  OllamaModel,
  OllamaModelsState,
  UseOllamaModelsOptions,
  UseOllamaModelsReturn,
} from './useOllamaModels';

export { ThemeProvider, useTheme, useResolvedTheme, useThemeToggle } from './useTheme';
export type {
  Theme,
  ResolvedTheme,
  ThemeProviderProps,
} from './useTheme';

export { useConversationHistory } from './useConversationHistory';
export type {
  UseConversationHistoryOptions,
  UseConversationHistoryState,
  UseConversationHistoryActions,
  UseConversationHistoryReturn,
} from './useConversationHistory';

export {
  RecordingModeProvider,
  useRecordingMode,
  useIsRecording,
  useRecordingSettings,
  useRecordingToggle,
  getRecordingModeClasses,
} from './useRecordingMode';
export type {
  RecordingModeSettings,
  RecordingModeProviderProps,
} from './useRecordingMode';

// Future hooks will be exported here:
// export { useConfig } from './useConfig';
