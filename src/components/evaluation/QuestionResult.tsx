'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Card, Badge } from '@/components/ui';
import type { EvaluationResult, QuestionDifficulty } from '@/lib/types';

export interface QuestionResultProps extends HTMLAttributes<HTMLDivElement> {
  result: EvaluationResult;
  showDetails?: boolean;
  compact?: boolean;
}

const DIFFICULTY_COLORS: Record<QuestionDifficulty, string> = {
  easy: 'bg-green-100 text-green-800',
  medium: 'bg-yellow-100 text-yellow-800',
  hard: 'bg-red-100 text-red-800',
};

const ScoreBar = ({ score, label, maxScore = 10 }: { score: number; label: string; maxScore?: number }) => {
  const percent = (score / maxScore) * 100;
  const getColor = (pct: number) => {
    if (pct >= 70) return 'bg-green-500';
    if (pct >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 w-20">{label}</span>
      <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${getColor(percent)}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-xs font-medium text-gray-600 w-8 text-right">{score.toFixed(1)}</span>
    </div>
  );
};

export const QuestionResult = forwardRef<HTMLDivElement, QuestionResultProps>(
  ({ result, showDetails = true, compact = false, className = '', ...props }, ref) => {
    if (compact) {
      return (
        <Card ref={ref} className={`${className}`} {...props}>
          <div className="flex items-start gap-3">
            <Badge variant={result.isCorrect ? 'success' : 'error'} size="sm">
              {result.isCorrect ? '✓' : '✗'}
            </Badge>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-900 line-clamp-1">{result.question}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge size="sm" variant="default">
                  {result.category}
                </Badge>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${DIFFICULTY_COLORS[result.difficulty]}`}>
                  {result.difficulty}
                </span>
                <span className="text-xs text-gray-500">Score: {result.scores.total.toFixed(1)}</span>
              </div>
            </div>
          </div>
        </Card>
      );
    }

    return (
      <Card ref={ref} padding="none" className={className} {...props}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm font-medium text-gray-900">{result.question}</p>
            <Badge variant={result.isCorrect ? 'success' : 'error'} size="sm">
              {result.isCorrect ? 'Correct' : 'Incorrect'}
            </Badge>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Badge size="sm" variant="default">
              {result.category}
            </Badge>
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${DIFFICULTY_COLORS[result.difficulty]}`}>
              {result.difficulty}
            </span>
          </div>
        </div>

        {/* Answers */}
        {showDetails && (
          <div className="p-4 space-y-3">
            <div>
              <div className="text-xs font-medium text-gray-500 mb-1">Expected Answer</div>
              <p className="text-sm text-gray-700 bg-green-50 p-2 rounded">{result.expectedAnswer}</p>
            </div>
            <div>
              <div className="text-xs font-medium text-gray-500 mb-1">Agent Answer</div>
              <p className={`text-sm text-gray-700 p-2 rounded ${result.isCorrect ? 'bg-green-50' : 'bg-red-50'}`}>
                {result.agentAnswer}
              </p>
            </div>
          </div>
        )}

        {/* Scores */}
        <div className="p-4 bg-gray-50 space-y-2">
          <ScoreBar score={result.scores.precision} label="Precision" />
          <ScoreBar score={result.scores.completeness} label="Completeness" />
          <ScoreBar score={result.scores.relevance} label="Relevance" />
          <ScoreBar score={result.scores.hallucination} label="Hallucination" />
          <div className="pt-2 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Total Score</span>
              <span className="text-lg font-bold text-blue-600">{result.scores.total.toFixed(1)}/10</span>
            </div>
          </div>
        </div>

        {/* Explanation */}
        {showDetails && result.explanation && (
          <div className="p-4 border-t border-gray-200">
            <div className="text-xs font-medium text-gray-500 mb-1">Judge Explanation</div>
            <p className="text-sm text-gray-600">{result.explanation}</p>
          </div>
        )}

        {/* Metadata */}
        <div className="px-4 py-2 border-t border-gray-200 flex items-center gap-4 text-xs text-gray-500">
          <span>{result.tokensUsed} tokens</span>
          <span>{result.latencyMs}ms latency</span>
        </div>
      </Card>
    );
  }
);

QuestionResult.displayName = 'QuestionResult';
