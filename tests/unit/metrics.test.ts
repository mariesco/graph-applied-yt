// tests/unit/metrics.test.ts
// Unit tests for metrics calculation functions

import { describe, it, expect } from 'vitest';
import { calculateAggregateMetrics, type JudgeResult } from '@/lib/evaluation/judge';
import {
  validateScore,
  validateJudgeResponse,
  calculateTotalScore,
  isAnswerCorrect,
  CORRECT_THRESHOLD,
} from '@/lib/ai/prompts/judge';

describe('validateScore', () => {
  it('returns valid score within range', () => {
    expect(validateScore(5)).toBe(5);
    expect(validateScore(0)).toBe(0);
    expect(validateScore(10)).toBe(10);
  });

  it('clamps values below 0 to 0', () => {
    expect(validateScore(-1)).toBe(0);
    expect(validateScore(-100)).toBe(0);
  });

  it('clamps values above 10 to 10', () => {
    expect(validateScore(11)).toBe(10);
    expect(validateScore(100)).toBe(10);
  });

  it('handles non-numeric values', () => {
    expect(validateScore('invalid')).toBe(0);
    expect(validateScore(null)).toBe(0);
    expect(validateScore(undefined)).toBe(0);
    expect(validateScore({})).toBe(0);
  });

  it('converts string numbers to numbers', () => {
    expect(validateScore('7')).toBe(7);
    expect(validateScore('3.5')).toBe(3.5);
  });

  it('handles decimal values correctly', () => {
    expect(validateScore(7.5)).toBe(7.5);
    expect(validateScore(9.99)).toBe(9.99);
  });
});

describe('validateJudgeResponse', () => {
  it('validates a complete valid response', () => {
    const validResponse = {
      scores: {
        precision: 8,
        completeness: 7,
        relevance: 9,
        hallucination: 10,
      },
      isCorrect: true,
      explanation: 'Good answer with accurate information',
    };

    const result = validateJudgeResponse(validResponse);
    expect(result).not.toBeNull();
    expect(result?.scores.precision).toBe(8);
    expect(result?.scores.completeness).toBe(7);
    expect(result?.scores.relevance).toBe(9);
    expect(result?.scores.hallucination).toBe(10);
    expect(result?.isCorrect).toBe(true);
    expect(result?.explanation).toBe('Good answer with accurate information');
  });

  it('returns null for null input', () => {
    expect(validateJudgeResponse(null)).toBeNull();
  });

  it('returns null for non-object input', () => {
    expect(validateJudgeResponse('string')).toBeNull();
    expect(validateJudgeResponse(123)).toBeNull();
    expect(validateJudgeResponse(undefined)).toBeNull();
  });

  it('returns null when scores object is missing', () => {
    const invalidResponse = {
      isCorrect: true,
      explanation: 'Missing scores',
    };
    expect(validateJudgeResponse(invalidResponse)).toBeNull();
  });

  it('returns null when scores is not an object', () => {
    const invalidResponse = {
      scores: 'not an object',
      isCorrect: true,
      explanation: 'Invalid scores type',
    };
    expect(validateJudgeResponse(invalidResponse)).toBeNull();
  });

  it('normalizes out-of-range scores', () => {
    const response = {
      scores: {
        precision: 15, // Out of range
        completeness: -5, // Out of range
        relevance: 5,
        hallucination: 8,
      },
      isCorrect: true,
      explanation: 'Test',
    };

    const result = validateJudgeResponse(response);
    expect(result?.scores.precision).toBe(10); // Clamped to 10
    expect(result?.scores.completeness).toBe(0); // Clamped to 0
    expect(result?.scores.relevance).toBe(5);
    expect(result?.scores.hallucination).toBe(8);
  });

  it('handles missing explanation gracefully', () => {
    const response = {
      scores: {
        precision: 8,
        completeness: 7,
        relevance: 9,
        hallucination: 10,
      },
      isCorrect: true,
    };

    const result = validateJudgeResponse(response);
    expect(result?.explanation).toBe('');
  });

  it('converts non-string explanation to empty string', () => {
    const response = {
      scores: {
        precision: 8,
        completeness: 7,
        relevance: 9,
        hallucination: 10,
      },
      isCorrect: true,
      explanation: { nested: 'object' },
    };

    const result = validateJudgeResponse(response);
    expect(result?.explanation).toBe('');
  });
});

describe('calculateTotalScore', () => {
  it('calculates weighted average correctly', () => {
    const scores = {
      precision: 10, // 30% = 3.0
      completeness: 10, // 30% = 3.0
      relevance: 10, // 20% = 2.0
      hallucination: 10, // 20% = 2.0
    };
    // Total = 10.0
    expect(calculateTotalScore(scores)).toBe(10);
  });

  it('handles all zeros', () => {
    const scores = {
      precision: 0,
      completeness: 0,
      relevance: 0,
      hallucination: 0,
    };
    expect(calculateTotalScore(scores)).toBe(0);
  });

  it('applies weights correctly', () => {
    // Only precision (30%) is 10
    const scores1 = {
      precision: 10,
      completeness: 0,
      relevance: 0,
      hallucination: 0,
    };
    expect(calculateTotalScore(scores1)).toBe(3); // 10 * 0.3 = 3

    // Only relevance (20%) is 10
    const scores2 = {
      precision: 0,
      completeness: 0,
      relevance: 10,
      hallucination: 0,
    };
    expect(calculateTotalScore(scores2)).toBe(2); // 10 * 0.2 = 2
  });

  it('rounds to 2 decimal places', () => {
    const scores = {
      precision: 7,
      completeness: 8,
      relevance: 6,
      hallucination: 9,
    };
    // 7*0.3 + 8*0.3 + 6*0.2 + 9*0.2 = 2.1 + 2.4 + 1.2 + 1.8 = 7.5
    expect(calculateTotalScore(scores)).toBe(7.5);
  });

  it('handles decimal inputs', () => {
    const scores = {
      precision: 7.5,
      completeness: 8.5,
      relevance: 6.5,
      hallucination: 9.5,
    };
    // 7.5*0.3 + 8.5*0.3 + 6.5*0.2 + 9.5*0.2 = 2.25 + 2.55 + 1.30 + 1.90 = 8.0
    expect(calculateTotalScore(scores)).toBe(8);
  });
});

describe('isAnswerCorrect', () => {
  it('returns true when score is above threshold', () => {
    expect(isAnswerCorrect(CORRECT_THRESHOLD + 1)).toBe(true);
    expect(isAnswerCorrect(8)).toBe(true);
    expect(isAnswerCorrect(10)).toBe(true);
  });

  it('returns true when score equals threshold', () => {
    expect(isAnswerCorrect(CORRECT_THRESHOLD)).toBe(true);
  });

  it('returns false when score is below threshold', () => {
    expect(isAnswerCorrect(CORRECT_THRESHOLD - 0.1)).toBe(false);
    expect(isAnswerCorrect(5)).toBe(false);
    expect(isAnswerCorrect(0)).toBe(false);
  });

  it('prefers LLM judgment when score is in threshold range (5-7)', () => {
    // Score = 5.5 (in range 5-7), LLM says true
    expect(isAnswerCorrect(5.5, true)).toBe(true);
    // Score = 5.5 (in range 5-7), LLM says false
    expect(isAnswerCorrect(5.5, false)).toBe(false);
    // Score = 6.5 (in range 5-7), LLM says false
    expect(isAnswerCorrect(6.5, false)).toBe(false);
  });

  it('ignores LLM judgment when score is outside threshold range', () => {
    // Score = 8 (above range), LLM says false - should still be true
    expect(isAnswerCorrect(8, false)).toBe(true);
    // Score = 4 (below range), LLM says true - should still be false
    expect(isAnswerCorrect(4, true)).toBe(false);
  });

  it('uses score-based judgment when LLM judgment is undefined', () => {
    expect(isAnswerCorrect(7)).toBe(true);
    expect(isAnswerCorrect(5)).toBe(false);
    expect(isAnswerCorrect(6, undefined)).toBe(true);
    expect(isAnswerCorrect(5.5, undefined)).toBe(false);
  });
});

describe('calculateAggregateMetrics', () => {
  const createMockResult = (
    overrides: Partial<JudgeResult> = {}
  ): JudgeResult => ({
    questionId: 'q1',
    question: 'Test question?',
    expectedAnswer: 'Expected',
    agentAnswer: 'Agent answer',
    scores: {
      precision: 8,
      completeness: 7,
      relevance: 9,
      hallucination: 10,
      total: 8.3,
    },
    isCorrect: true,
    explanation: 'Good answer',
    tokensUsed: 100,
    latencyMs: 500,
    ...overrides,
  });

  it('returns zeros for empty results array', () => {
    const metrics = calculateAggregateMetrics([]);

    expect(metrics.totalQuestions).toBe(0);
    expect(metrics.correctAnswers).toBe(0);
    expect(metrics.accuracyRate).toBe(0);
    expect(metrics.averagePrecision).toBe(0);
    expect(metrics.averageCompleteness).toBe(0);
    expect(metrics.averageRelevance).toBe(0);
    expect(metrics.averageHallucination).toBe(0);
    expect(metrics.hallucinationRate).toBe(0);
    expect(metrics.totalTokensUsed).toBe(0);
    expect(metrics.averageLatencyMs).toBe(0);
  });

  it('calculates metrics correctly for single result', () => {
    const result = createMockResult({
      scores: {
        precision: 8,
        completeness: 7,
        relevance: 9,
        hallucination: 10,
        total: 8.3,
      },
      isCorrect: true,
      tokensUsed: 100,
      latencyMs: 500,
    });

    const metrics = calculateAggregateMetrics([result]);

    expect(metrics.totalQuestions).toBe(1);
    expect(metrics.correctAnswers).toBe(1);
    expect(metrics.accuracyRate).toBe(100);
    expect(metrics.averagePrecision).toBe(8);
    expect(metrics.averageCompleteness).toBe(7);
    expect(metrics.averageRelevance).toBe(9);
    expect(metrics.averageHallucination).toBe(10);
    expect(metrics.hallucinationRate).toBe(0); // 10 >= 6, so not hallucinating
    expect(metrics.totalTokensUsed).toBe(100);
    expect(metrics.averageLatencyMs).toBe(500);
  });

  it('calculates metrics correctly for multiple results', () => {
    const results = [
      createMockResult({
        scores: { precision: 8, completeness: 6, relevance: 7, hallucination: 9, total: 7.3 },
        isCorrect: true,
        tokensUsed: 100,
        latencyMs: 400,
      }),
      createMockResult({
        scores: { precision: 6, completeness: 8, relevance: 5, hallucination: 7, total: 6.6 },
        isCorrect: true,
        tokensUsed: 150,
        latencyMs: 600,
      }),
      createMockResult({
        scores: { precision: 4, completeness: 4, relevance: 3, hallucination: 4, total: 3.8 },
        isCorrect: false,
        tokensUsed: 80,
        latencyMs: 300,
      }),
    ];

    const metrics = calculateAggregateMetrics(results);

    expect(metrics.totalQuestions).toBe(3);
    expect(metrics.correctAnswers).toBe(2);
    expect(metrics.accuracyRate).toBeCloseTo(66.67, 1);
    expect(metrics.averagePrecision).toBe(6); // (8+6+4)/3 = 6
    expect(metrics.averageCompleteness).toBe(6); // (6+8+4)/3 = 6
    expect(metrics.averageRelevance).toBe(5); // (7+5+3)/3 = 5
    expect(metrics.averageHallucination).toBeCloseTo(6.67, 1); // (9+7+4)/3 = 6.67
    expect(metrics.hallucinationRate).toBeCloseTo(33.33, 1); // 1 out of 3 has hallucination < 6
    expect(metrics.totalTokensUsed).toBe(330);
    expect(metrics.averageLatencyMs).toBeCloseTo(433, 0);
  });

  it('counts hallucinating responses correctly', () => {
    const results = [
      createMockResult({ scores: { precision: 8, completeness: 8, relevance: 8, hallucination: 10, total: 8.4 } }), // Not hallucinating
      createMockResult({ scores: { precision: 8, completeness: 8, relevance: 8, hallucination: 6, total: 7.6 } }), // Not hallucinating (exactly at threshold)
      createMockResult({ scores: { precision: 8, completeness: 8, relevance: 8, hallucination: 5, total: 7.4 } }), // Hallucinating
      createMockResult({ scores: { precision: 8, completeness: 8, relevance: 8, hallucination: 3, total: 6.8 } }), // Hallucinating
    ];

    const metrics = calculateAggregateMetrics(results);
    expect(metrics.hallucinationRate).toBe(50); // 2 out of 4
  });

  it('calculates accuracy rate correctly with all correct', () => {
    const results = [
      createMockResult({ isCorrect: true }),
      createMockResult({ isCorrect: true }),
      createMockResult({ isCorrect: true }),
    ];

    const metrics = calculateAggregateMetrics(results);
    expect(metrics.accuracyRate).toBe(100);
  });

  it('calculates accuracy rate correctly with all incorrect', () => {
    const results = [
      createMockResult({ isCorrect: false }),
      createMockResult({ isCorrect: false }),
      createMockResult({ isCorrect: false }),
    ];

    const metrics = calculateAggregateMetrics(results);
    expect(metrics.correctAnswers).toBe(0);
    expect(metrics.accuracyRate).toBe(0);
  });

  it('rounds averages to 2 decimal places', () => {
    const results = [
      createMockResult({ scores: { precision: 7, completeness: 7, relevance: 7, hallucination: 7, total: 7 } }),
      createMockResult({ scores: { precision: 8, completeness: 8, relevance: 8, hallucination: 8, total: 8 } }),
      createMockResult({ scores: { precision: 9, completeness: 9, relevance: 9, hallucination: 9, total: 9 } }),
    ];

    const metrics = calculateAggregateMetrics(results);
    expect(metrics.averagePrecision).toBe(8); // (7+8+9)/3 = 8.0
    expect(metrics.averageCompleteness).toBe(8);
    expect(metrics.averageRelevance).toBe(8);
    expect(metrics.averageHallucination).toBe(8);
  });
});

describe('CORRECT_THRESHOLD constant', () => {
  it('is set to 6.0', () => {
    expect(CORRECT_THRESHOLD).toBe(6.0);
  });
});
