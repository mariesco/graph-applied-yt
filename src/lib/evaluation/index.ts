// src/lib/evaluation/index.ts
// Evaluation module exports

export {
  evaluateAnswer,
  evaluateQuestion,
  batchEvaluate,
  calculateAggregateMetrics,
} from './judge';

export type { JudgeResult, JudgeOptions } from './judge';
