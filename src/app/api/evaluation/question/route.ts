// src/app/api/evaluation/question/route.ts
// POST /api/evaluation/question - Evaluate a single question using LLM-as-Judge

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { evaluateAnswer, type JudgeResult } from '@/lib/evaluation/judge';
import type { ApiResponse, QuestionCategory, QuestionDifficulty } from '@/lib/types';

/**
 * Valid question categories.
 */
const validCategories: QuestionCategory[] = [
  'personal',
  'relationships',
  'projects',
  'preferences',
  'context',
  'complex',
  'temporal',
  'technical',
];

/**
 * Valid question difficulties.
 */
const validDifficulties: QuestionDifficulty[] = ['easy', 'medium', 'hard'];

/**
 * Request body schema for evaluating a question.
 */
const evaluateQuestionSchema = z.object({
  /** The question that was asked */
  question: z.string().min(1, 'Question is required'),
  /** The expected correct answer */
  expectedAnswer: z.string().min(1, 'Expected answer is required'),
  /** The agent's actual answer */
  agentAnswer: z.string().min(1, 'Agent answer is required'),
  /** Optional: evaluation run ID for persistence */
  runId: z.string().uuid().optional(),
  /** Optional: session ID for persistence */
  sessionId: z.string().uuid().optional(),
  /** Optional: question category for metrics */
  category: z.enum(validCategories as [QuestionCategory, ...QuestionCategory[]]).optional(),
  /** Optional: question difficulty for metrics */
  difficulty: z.enum(validDifficulties as [QuestionDifficulty, ...QuestionDifficulty[]]).optional(),
  /** Optional: whether to save results to database (requires runId and sessionId) */
  saveToDatabase: z.boolean().default(false),
});

export type EvaluateQuestionRequest = z.infer<typeof evaluateQuestionSchema>;

/**
 * Response data for question evaluation.
 */
export interface EvaluateQuestionResponse {
  evaluation: JudgeResult;
}

/**
 * POST /api/evaluation/question
 *
 * Evaluates an agent's answer against the expected answer using LLM-as-Judge.
 * Returns scores for precision, completeness, relevance, and hallucination.
 *
 * @example
 * ```typescript
 * const response = await fetch('/api/evaluation/question', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     question: 'What is the user\'s name?',
 *     expectedAnswer: 'The user\'s name is Martín',
 *     agentAnswer: 'I don\'t have information about the user\'s name',
 *     category: 'personal',
 *     difficulty: 'easy'
 *   })
 * });
 *
 * // Response:
 * // {
 * //   success: true,
 * //   data: {
 * //     evaluation: {
 * //       questionId: 'unknown',
 * //       question: 'What is the user\'s name?',
 * //       expectedAnswer: 'The user\'s name is Martín',
 * //       agentAnswer: 'I don\'t have information...',
 * //       scores: {
 * //         precision: 0,
 * //         completeness: 0,
 * //         relevance: 7,
 * //         hallucination: 10,
 * //         total: 3.4
 * //       },
 * //       isCorrect: false,
 * //       explanation: 'The agent correctly stated it doesn\'t have the information...',
 * //       tokensUsed: 150,
 * //       latencyMs: 800
 * //     }
 * //   }
 * // }
 * ```
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<EvaluateQuestionResponse>>> {
  try {
    // Parse and validate request body
    const body = await request.json();
    const parseResult = evaluateQuestionSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: `Validation error: ${parseResult.error.issues.map((i) => i.message).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const {
      question,
      expectedAnswer,
      agentAnswer,
      runId,
      sessionId,
      category,
      difficulty,
      saveToDatabase,
    } = parseResult.data;

    // Validate that runId and sessionId are provided if saveToDatabase is true
    if (saveToDatabase && (!runId || !sessionId)) {
      return NextResponse.json(
        {
          success: false,
          error: 'runId and sessionId are required when saveToDatabase is true',
        },
        { status: 400 }
      );
    }

    // Run the evaluation
    const evaluation = await evaluateAnswer(question, expectedAnswer, agentAnswer, {
      runId,
      sessionId,
      category,
      difficulty,
      saveToDatabase,
    });

    return NextResponse.json({
      success: true,
      data: {
        evaluation,
      },
    });
  } catch (error) {
    console.error('Evaluation error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to evaluate question',
      },
      { status: 500 }
    );
  }
}
