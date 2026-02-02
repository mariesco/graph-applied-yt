// src/lib/evaluation/judge.ts
// LLM-as-Judge evaluation system

import { generateText, type LanguageModel } from 'ai';
import { createAIModel, getEvalConfig } from '@/lib/ai/provider';
import {
  JUDGE_SYSTEM_PROMPT,
  getJudgeUserPrompt,
  validateJudgeResponse,
  calculateTotalScore,
  isAnswerCorrect,
  type JudgeLLMResponse,
} from '@/lib/ai/prompts/judge';
import { createEvaluation } from '@/lib/db/queries/evaluations';
import type {
  AIConfig,
  EvaluationQuestion,
  EvaluationScores,
  QuestionCategory,
  QuestionDifficulty,
} from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Result from evaluating a single question.
 */
export interface JudgeResult {
  questionId: string;
  question: string;
  expectedAnswer: string;
  agentAnswer: string;
  scores: EvaluationScores;
  isCorrect: boolean;
  explanation: string;
  tokensUsed: number;
  latencyMs: number;
}

/**
 * Options for the judge evaluation.
 */
export interface JudgeOptions {
  config?: AIConfig;
  runId?: string;
  sessionId?: string;
  category?: QuestionCategory;
  difficulty?: QuestionDifficulty;
  saveToDatabase?: boolean;
}

/**
 * Parses JSON from LLM response, handling markdown code blocks.
 */
function parseJudgeJSON(text: string): unknown {
  // Remove markdown code blocks if present
  let cleaned = text.trim();

  // Handle ```json or ``` blocks
  const jsonBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonBlockMatch) {
    cleaned = jsonBlockMatch[1].trim();
  }

  // Remove any leading/trailing whitespace or newlines
  cleaned = cleaned.trim();

  // Try to find JSON object boundaries
  const startIndex = cleaned.indexOf('{');
  const endIndex = cleaned.lastIndexOf('}');
  if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
    cleaned = cleaned.slice(startIndex, endIndex + 1);
  }

  return JSON.parse(cleaned);
}

/**
 * Evaluates an agent's answer using LLM-as-Judge.
 *
 * @param question - The question that was asked
 * @param expectedAnswer - The expected correct answer
 * @param agentAnswer - The agent's actual answer
 * @param options - Evaluation options
 * @returns The evaluation result with scores
 */
export async function evaluateAnswer(
  question: string,
  expectedAnswer: string,
  agentAnswer: string,
  options: JudgeOptions = {}
): Promise<JudgeResult> {
  const startTime = Date.now();
  const aiConfig = options.config ?? getEvalConfig();

  debugLog(
    'evaluation',
    `Evaluating answer with ${aiConfig.provider}/${aiConfig.model}`
  );

  // Cast to LanguageModel for compatibility
  const model = createAIModel(aiConfig) as LanguageModel;

  // Generate evaluation
  const result = await generateText({
    model,
    system: JUDGE_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: getJudgeUserPrompt(question, expectedAnswer, agentAnswer),
      },
    ],
    temperature: 0.1, // Low temperature for consistent evaluation
    maxOutputTokens: 500, // Judge responses should be concise
  });

  const latencyMs = Date.now() - startTime;
  const tokensUsed = result.usage?.totalTokens ?? 0;

  debugLog('evaluation', `Judge response in ${latencyMs}ms, tokens: ${tokensUsed}`);

  // Parse and validate the response
  let judgeResponse: JudgeLLMResponse | null = null;

  try {
    const parsed = parseJudgeJSON(result.text);
    judgeResponse = validateJudgeResponse(parsed);
  } catch (error) {
    debugLog(
      'evaluation',
      `Failed to parse judge response: ${error instanceof Error ? error.message : 'unknown error'}`
    );
    debugLog('evaluation', `Raw response: ${result.text.slice(0, 500)}`);
  }

  // Build scores from response or use defaults
  const scores: EvaluationScores = judgeResponse
    ? {
        precision: judgeResponse.scores.precision,
        completeness: judgeResponse.scores.completeness,
        relevance: judgeResponse.scores.relevance,
        hallucination: judgeResponse.scores.hallucination,
        total: calculateTotalScore(judgeResponse.scores),
      }
    : {
        precision: 0,
        completeness: 0,
        relevance: 0,
        hallucination: 0,
        total: 0,
      };

  const isCorrectResult = isAnswerCorrect(scores.total, judgeResponse?.isCorrect);
  const explanation =
    judgeResponse?.explanation ??
    'Failed to parse judge response - evaluation may be unreliable';

  const judgeResult: JudgeResult = {
    questionId: options.runId ? `${options.runId}_q` : 'unknown',
    question,
    expectedAnswer,
    agentAnswer,
    scores,
    isCorrect: isCorrectResult,
    explanation,
    tokensUsed,
    latencyMs,
  };

  // Optionally save to database
  if (options.saveToDatabase && options.runId && options.sessionId) {
    await createEvaluation({
      runId: options.runId,
      sessionId: options.sessionId,
      questionId: judgeResult.questionId,
      question,
      expectedAnswer,
      agentAnswer,
      scores: {
        precision: scores.precision,
        completeness: scores.completeness,
        relevance: scores.relevance,
        hallucination: scores.hallucination,
        total: scores.total,
      },
      isCorrect: isCorrectResult,
      judgeExplanation: explanation,
      category: options.category,
      difficulty: options.difficulty,
      tokensUsed,
      latencyMs,
    });
    debugLog('evaluation', `Saved evaluation result to database`);
  }

  return judgeResult;
}

/**
 * Evaluates a question from the EvaluationQuestion type.
 *
 * @param evalQuestion - The evaluation question definition
 * @param agentAnswer - The agent's actual answer
 * @param options - Evaluation options
 * @returns The evaluation result with scores
 */
export async function evaluateQuestion(
  evalQuestion: EvaluationQuestion,
  agentAnswer: string,
  options: JudgeOptions = {}
): Promise<JudgeResult> {
  const result = await evaluateAnswer(
    evalQuestion.question,
    evalQuestion.expectedAnswer,
    agentAnswer,
    {
      ...options,
      category: evalQuestion.category,
      difficulty: evalQuestion.difficulty,
    }
  );

  // Override the questionId with the actual question ID
  result.questionId = evalQuestion.id;

  return result;
}

/**
 * Batch evaluates multiple questions.
 *
 * @param questions - Array of questions with their agent answers
 * @param options - Evaluation options
 * @returns Array of evaluation results
 */
export async function batchEvaluate(
  questions: Array<{
    question: EvaluationQuestion;
    agentAnswer: string;
  }>,
  options: JudgeOptions = {}
): Promise<JudgeResult[]> {
  const results: JudgeResult[] = [];

  for (let i = 0; i < questions.length; i++) {
    const { question, agentAnswer } = questions[i];
    debugLog('evaluation', `Evaluating question ${i + 1}/${questions.length}: ${question.id}`);

    try {
      const result = await evaluateQuestion(question, agentAnswer, options);
      results.push(result);
    } catch (error) {
      debugLog(
        'evaluation',
        `Error evaluating question ${question.id}: ${error instanceof Error ? error.message : 'unknown'}`
      );

      // Add a failed result
      results.push({
        questionId: question.id,
        question: question.question,
        expectedAnswer: question.expectedAnswer,
        agentAnswer,
        scores: {
          precision: 0,
          completeness: 0,
          relevance: 0,
          hallucination: 0,
          total: 0,
        },
        isCorrect: false,
        explanation: `Evaluation failed: ${error instanceof Error ? error.message : 'unknown error'}`,
        tokensUsed: 0,
        latencyMs: 0,
      });
    }
  }

  return results;
}

/**
 * Calculates aggregate metrics from evaluation results.
 */
export function calculateAggregateMetrics(results: JudgeResult[]): {
  totalQuestions: number;
  correctAnswers: number;
  accuracyRate: number;
  averagePrecision: number;
  averageCompleteness: number;
  averageRelevance: number;
  averageHallucination: number;
  hallucinationRate: number;
  totalTokensUsed: number;
  averageLatencyMs: number;
} {
  if (results.length === 0) {
    return {
      totalQuestions: 0,
      correctAnswers: 0,
      accuracyRate: 0,
      averagePrecision: 0,
      averageCompleteness: 0,
      averageRelevance: 0,
      averageHallucination: 0,
      hallucinationRate: 0,
      totalTokensUsed: 0,
      averageLatencyMs: 0,
    };
  }

  const correctAnswers = results.filter((r) => r.isCorrect).length;
  const totalTokens = results.reduce((sum, r) => sum + r.tokensUsed, 0);
  const totalLatency = results.reduce((sum, r) => sum + r.latencyMs, 0);

  // Calculate averages
  const avgPrecision = results.reduce((sum, r) => sum + r.scores.precision, 0) / results.length;
  const avgCompleteness =
    results.reduce((sum, r) => sum + r.scores.completeness, 0) / results.length;
  const avgRelevance = results.reduce((sum, r) => sum + r.scores.relevance, 0) / results.length;
  const avgHallucination =
    results.reduce((sum, r) => sum + r.scores.hallucination, 0) / results.length;

  // Hallucination rate: percentage of responses with significant hallucination (score < 6)
  const hallucinatingResponses = results.filter((r) => r.scores.hallucination < 6).length;

  return {
    totalQuestions: results.length,
    correctAnswers,
    accuracyRate: (correctAnswers / results.length) * 100,
    averagePrecision: Math.round(avgPrecision * 100) / 100,
    averageCompleteness: Math.round(avgCompleteness * 100) / 100,
    averageRelevance: Math.round(avgRelevance * 100) / 100,
    averageHallucination: Math.round(avgHallucination * 100) / 100,
    hallucinationRate: (hallucinatingResponses / results.length) * 100,
    totalTokensUsed: totalTokens,
    averageLatencyMs: Math.round(totalLatency / results.length),
  };
}
