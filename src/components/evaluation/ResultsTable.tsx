'use client';

import { forwardRef, useState, type HTMLAttributes } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Dialog,
  Button,
} from '@/components/ui';
import type { EvaluationResult, QuestionCategory, QuestionDifficulty } from '@/lib/types';

export interface ResultsTableProps extends Omit<HTMLAttributes<HTMLDivElement>, 'results'> {
  results: EvaluationResult[];
  title?: string;
  showAgent?: 'no_memory' | 'with_kg' | 'both';
  maxRows?: number;
}

const DIFFICULTY_COLORS: Record<QuestionDifficulty, string> = {
  easy: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  hard: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const formatScore = (score: number): string => score.toFixed(1);

const QuestionDetail = ({
  result,
  isOpen,
  onClose,
}: {
  result: EvaluationResult | null;
  isOpen: boolean;
  onClose: () => void;
}) => {
  if (!result) return null;

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Question Details" size="lg">
      <div className="space-y-4">
        {/* Question Info */}
        <div>
          <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Question</h4>
          <p className="text-sm text-gray-900 dark:text-gray-100">{result.question}</p>
        </div>

        {/* Expected Answer */}
        <div>
          <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Expected Answer</h4>
          <p className="text-sm text-gray-900 dark:text-gray-100 bg-green-50 dark:bg-green-900/20 p-2 rounded">{result.expectedAnswer}</p>
        </div>

        {/* Agent Answer */}
        <div>
          <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Agent Answer</h4>
          <p
            className={`text-sm text-gray-900 dark:text-gray-100 p-2 rounded ${result.isCorrect ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}
          >
            {result.agentAnswer}
          </p>
        </div>

        {/* Scores */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Precision', value: result.scores.precision },
            { label: 'Completeness', value: result.scores.completeness },
            { label: 'Relevance', value: result.scores.relevance },
            { label: 'Hallucination', value: result.scores.hallucination },
            { label: 'Total', value: result.scores.total, highlight: true },
          ].map(({ label, value, highlight }) => (
            <div key={label} className={`text-center p-2 rounded ${highlight ? 'bg-blue-50 dark:bg-blue-900/20' : 'bg-gray-50 dark:bg-gray-800'}`}>
              <div className={`text-lg font-bold ${highlight ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'}`}>
                {formatScore(value)}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
            </div>
          ))}
        </div>

        {/* Judge Explanation */}
        <div>
          <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Judge Explanation</h4>
          <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-2 rounded">{result.explanation}</p>
        </div>

        {/* Metadata */}
        <div className="flex items-center gap-4 pt-2 border-t border-gray-200 dark:border-gray-700">
          <Badge size="sm">{result.category}</Badge>
          <Badge size="sm" className={DIFFICULTY_COLORS[result.difficulty]}>
            {result.difficulty}
          </Badge>
          <span className="text-xs text-gray-500 dark:text-gray-400">{result.tokensUsed} tokens</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{result.latencyMs}ms</span>
        </div>
      </div>
    </Dialog>
  );
};

export const ResultsTable = forwardRef<HTMLDivElement, ResultsTableProps>(
  ({ results, title = 'Evaluation Results', maxRows, className = '', ...props }, ref) => {
    const [selectedResult, setSelectedResult] = useState<EvaluationResult | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    const displayResults = maxRows ? results.slice(0, maxRows) : results;
    const hasMore = maxRows && results.length > maxRows;

    const handleRowClick = (result: EvaluationResult) => {
      setSelectedResult(result);
      setIsDetailOpen(true);
    };

    if (results.length === 0) {
      return (
        <Card ref={ref} className={className} {...props}>
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <p className="text-sm">No evaluation results available</p>
          </div>
        </Card>
      );
    }

    return (
      <>
        <Card ref={ref} padding="none" className={className} {...props}>
          <CardHeader className="px-4 pt-4">
            <div className="flex items-center justify-between">
              <CardTitle>{title}</CardTitle>
              <span className="text-sm text-gray-500 dark:text-gray-400">{results.length} results</span>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table striped hoverable>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">#</TableHead>
                  <TableHead>Question</TableHead>
                  <TableHead className="w-24">Category</TableHead>
                  <TableHead className="w-20">Difficulty</TableHead>
                  <TableHead className="w-16 text-center">Score</TableHead>
                  <TableHead className="w-20 text-center">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayResults.map((result, index) => (
                  <TableRow
                    key={result.id}
                    className="cursor-pointer"
                    onClick={() => handleRowClick(result)}
                  >
                    <TableCell className="text-gray-500 dark:text-gray-400">{index + 1}</TableCell>
                    <TableCell>
                      <span className="line-clamp-1 text-gray-900 dark:text-gray-100" title={result.question}>
                        {result.question}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge size="sm" variant="default">
                        {result.category}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${DIFFICULTY_COLORS[result.difficulty]}`}>
                        {result.difficulty}
                      </span>
                    </TableCell>
                    <TableCell className="text-center font-medium">
                      {formatScore(result.scores.total)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={result.isCorrect ? 'success' : 'error'} size="sm">
                        {result.isCorrect ? 'Correct' : 'Incorrect'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {hasMore && (
              <div className="text-center py-3 border-t border-gray-200 dark:border-gray-700">
                <Button variant="ghost" size="sm">
                  Show all {results.length} results
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <QuestionDetail
          result={selectedResult}
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
        />
      </>
    );
  }
);

ResultsTable.displayName = 'ResultsTable';
