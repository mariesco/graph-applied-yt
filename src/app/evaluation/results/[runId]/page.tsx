'use client';

// src/app/evaluation/results/[runId]/page.tsx
// Detailed results view for a specific evaluation run

import { useEffect, use } from 'react';
import Link from 'next/link';
import { useEvaluation } from '@/hooks';
import { EvaluationPanel, ExportDropdown } from '@/components/evaluation';
import { Button, Badge } from '@/components/ui';

interface PageProps {
  params: Promise<{ runId: string }>;
}

export default function EvaluationResultsPage({ params }: PageProps) {
  const { runId } = use(params);

  const { currentRun, noMemoryResults, withKGResults, graphStats, isLoading, error, fetchRun } = useEvaluation();

  // Fetch run data on mount
  useEffect(() => {
    if (runId) {
      fetchRun(runId, true);
    }
  }, [runId, fetchRun]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/evaluation" className="text-gray-500 hover:text-gray-700">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                {currentRun?.name || `Evaluation ${runId.slice(0, 8)}`}
              </h1>
              {currentRun && (
                <div className="flex items-center gap-2 mt-1">
                  <Badge
                    variant={
                      currentRun.status === 'completed'
                        ? 'success'
                        : currentRun.status === 'failed'
                          ? 'error'
                          : currentRun.status === 'running'
                            ? 'warning'
                            : 'default'
                    }
                    size="sm"
                  >
                    {currentRun.status}
                  </Badge>
                  <span className="text-sm text-gray-500">Dataset: {currentRun.datasetId}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {currentRun && <ExportDropdown runId={currentRun.id} />}
            <Button variant="outline" size="sm" onClick={() => fetchRun(runId, true)} disabled={isLoading}>
              <svg
                className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span className="ml-2">Refresh</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <EvaluationPanel
          run={currentRun}
          noMemoryResults={noMemoryResults}
          withKGResults={withKGResults}
          graphStats={graphStats}
          isLoading={isLoading}
          error={error}
          onRefresh={() => fetchRun(runId, true)}
        />
      </main>
    </div>
  );
}
