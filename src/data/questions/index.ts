// src/data/questions/index.ts
// Evaluation questions registry and utility functions

import type { EvaluationQuestion, QuestionCategory, QuestionDifficulty } from '@/lib/types';
import { contentCreatorQuestions } from './content-creator';
import { startupFounderQuestions } from './startup-founder';
import { studentQuestions } from './student';

// Registry of questions by dataset ID
export const questionsByDataset: Record<string, EvaluationQuestion[]> = {
  'content-creator': contentCreatorQuestions,
  'startup-founder': startupFounderQuestions,
  'student': studentQuestions,
};

// List of dataset IDs that have questions
export const datasetIdsWithQuestions = Object.keys(questionsByDataset);

/**
 * Get all questions for a specific dataset
 */
export function getQuestionsForDataset(datasetId: string): EvaluationQuestion[] {
  return questionsByDataset[datasetId] ?? [];
}

/**
 * Get a specific question by dataset and question ID
 */
export function getQuestionById(
  datasetId: string,
  questionId: string
): EvaluationQuestion | null {
  const questions = questionsByDataset[datasetId];
  if (!questions) return null;
  return questions.find((q) => q.id === questionId) ?? null;
}

/**
 * Get questions filtered by category
 */
export function getQuestionsByCategory(
  datasetId: string,
  category: QuestionCategory
): EvaluationQuestion[] {
  const questions = questionsByDataset[datasetId];
  if (!questions) return [];
  return questions.filter((q) => q.category === category);
}

/**
 * Get questions filtered by difficulty
 */
export function getQuestionsByDifficulty(
  datasetId: string,
  difficulty: QuestionDifficulty
): EvaluationQuestion[] {
  const questions = questionsByDataset[datasetId];
  if (!questions) return [];
  return questions.filter((q) => q.difficulty === difficulty);
}

/**
 * Get questions that require inference
 */
export function getInferenceQuestions(datasetId: string): EvaluationQuestion[] {
  const questions = questionsByDataset[datasetId];
  if (!questions) return [];
  return questions.filter((q) => q.requiresInference);
}

/**
 * Get statistics about questions for a dataset
 */
export function getQuestionStats(datasetId: string): {
  total: number;
  byCategory: Record<QuestionCategory, number>;
  byDifficulty: Record<QuestionDifficulty, number>;
  requiresInference: number;
} {
  const questions = questionsByDataset[datasetId];
  if (!questions) {
    return {
      total: 0,
      byCategory: {
        personal: 0,
        relationships: 0,
        projects: 0,
        preferences: 0,
        context: 0,
        complex: 0,
        temporal: 0,
        technical: 0,
      },
      byDifficulty: { easy: 0, medium: 0, hard: 0 },
      requiresInference: 0,
    };
  }

  const byCategory: Record<QuestionCategory, number> = {
    personal: 0,
    relationships: 0,
    projects: 0,
    preferences: 0,
    context: 0,
    complex: 0,
    temporal: 0,
    technical: 0,
  };

  const byDifficulty: Record<QuestionDifficulty, number> = {
    easy: 0,
    medium: 0,
    hard: 0,
  };

  let requiresInference = 0;

  for (const q of questions) {
    byCategory[q.category]++;
    byDifficulty[q.difficulty]++;
    if (q.requiresInference) requiresInference++;
  }

  return {
    total: questions.length,
    byCategory,
    byDifficulty,
    requiresInference,
  };
}

/**
 * Shuffle questions for randomized evaluation order
 */
export function shuffleQuestions(questions: EvaluationQuestion[]): EvaluationQuestion[] {
  const shuffled = [...questions];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Get a random subset of questions
 */
export function getRandomQuestions(
  datasetId: string,
  count: number
): EvaluationQuestion[] {
  const questions = questionsByDataset[datasetId];
  if (!questions || count >= questions.length) {
    return questions ? [...questions] : [];
  }
  return shuffleQuestions(questions).slice(0, count);
}

/**
 * Get questions for all datasets combined (useful for testing)
 */
export function getAllQuestions(): Array<EvaluationQuestion & { datasetId: string }> {
  const allQuestions: Array<EvaluationQuestion & { datasetId: string }> = [];

  for (const [datasetId, questions] of Object.entries(questionsByDataset)) {
    for (const question of questions) {
      allQuestions.push({ ...question, datasetId });
    }
  }

  return allQuestions;
}

// Re-export individual question sets
export { contentCreatorQuestions } from './content-creator';
export { startupFounderQuestions } from './startup-founder';
export { studentQuestions } from './student';
