'use client';

// src/app/evaluation/page.tsx
// Evaluation page with run controls, status, and metrics dashboard

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useEvaluation, type EvaluationConfig, type EvaluationRunSummary } from '@/hooks';
import { EvaluationPanel } from '@/components/evaluation';
import { Button, Card, CardHeader, CardTitle, CardContent, Badge, Select, Progress } from '@/components/ui';
import type { AIProvider, EvaluationQuestion, HealthStatus } from '@/lib/types';

// Dataset summary type
interface DatasetSummary {
  id: string;
  name: string;
  description: string;
  totalDays: number;
  totalMessages: number;
  persona: { name: string; occupation: string };
}

// Config state for the form
interface RunConfigState {
  datasetId: string;
  name: string;
  chatProvider: AIProvider;
  chatModel: string;
  evalProvider: AIProvider;
  evalModel: string;
}

const AI_PROVIDERS: AIProvider[] = ['ollama', 'openai', 'anthropic', 'google', 'groq', 'fireworks'];

const DEFAULT_MODELS: Record<AIProvider, string> = {
  ollama: 'llama3.2:3b',
  openai: 'gpt-4o',
  anthropic: 'claude-sonnet-4-20250514',
  google: 'gemini-2.5-flash',
  groq: 'llama-3.1-70b-versatile',
  fireworks: 'accounts/fireworks/models/llama-v3p1-70b-instruct',
};

export default function EvaluationPage() {
  // Datasets state
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [isDatasetsLoading, setIsDatasetsLoading] = useState(true);

  // System health state
  const [systemStatus, setSystemStatus] = useState<HealthStatus>('healthy');

  // Config form state
  const [config, setConfig] = useState<RunConfigState>({
    datasetId: '',
    name: '',
    chatProvider: 'ollama',
    chatModel: 'llama3.2:3b',
    evalProvider: 'google',
    evalModel: 'gemini-2.5-flash',
  });

  // Evaluation hook
  const {
    currentRun,
    noMemoryResults,
    withKGResults,
    graphStats,
    runs,
    isRunning,
    isLoading,
    isFetchingRuns,
    error,
    startRun,
    fetchRun,
    fetchRuns,
    deleteRun,
    clearCurrentRun,
    clearError,
  } = useEvaluation({
    fetchOnMount: true,
    onRunCompleted: () => {
      // Refresh the runs list when a run completes
      fetchRuns();
    },
  });

  // Fetch datasets on mount
  useEffect(() => {
    async function loadDatasets() {
      try {
        const response = await fetch('/api/dataset');
        const data = await response.json();
        if (data.success) {
          setDatasets(data.data.datasets);
          // Set first dataset as default if available
          if (data.data.datasets.length > 0 && !config.datasetId) {
            setConfig((prev) => ({ ...prev, datasetId: data.data.datasets[0].id }));
          }
        }
      } catch (err) {
        console.error('Failed to fetch datasets:', err);
      } finally {
        setIsDatasetsLoading(false);
      }
    }
    loadDatasets();
  }, []);

  // Check system health
  useEffect(() => {
    async function checkHealth() {
      try {
        const response = await fetch('/api/health');
        const data = await response.json();
        if (data.success) {
          setSystemStatus(data.data.status);
        }
      } catch {
        setSystemStatus('unhealthy');
      }
    }
    checkHealth();
  }, []);

  // Handle starting a new run
  const handleStartRun = useCallback(async () => {
    if (!config.datasetId) return;

    const evalConfig: EvaluationConfig = {
      chatProvider: config.chatProvider,
      chatModel: config.chatModel,
      evalProvider: config.evalProvider,
      evalModel: config.evalModel,
    };

    // Questions are auto-loaded by the runner from the dataset's question set
    // Pass empty array - runner will fetch questions for the selected dataset
    await startRun(config.datasetId, config.name || undefined, evalConfig);
  }, [config, startRun]);

  // Handle selecting a run from history
  const handleSelectRun = useCallback(
    async (runId: string) => {
      await fetchRun(runId, true);
    },
    [fetchRun]
  );

  // Update config when provider changes
  const handleProviderChange = useCallback((field: 'chatProvider' | 'evalProvider', value: AIProvider) => {
    setConfig((prev) => ({
      ...prev,
      [field]: value,
      [field === 'chatProvider' ? 'chatModel' : 'evalModel']: DEFAULT_MODELS[value],
    }));
  }, []);

  const selectedDataset = datasets.find((d) => d.id === config.datasetId);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Evaluation Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge
              variant={systemStatus === 'healthy' ? 'success' : systemStatus === 'degraded' ? 'warning' : 'error'}
              size="sm"
            >
              {systemStatus === 'healthy' ? 'System Ready' : systemStatus === 'degraded' ? 'Degraded' : 'Unhealthy'}
            </Badge>
            <Link href="/demo">
              <Button variant="outline" size="sm">
                Demo
              </Button>
            </Link>
            <Link href="/settings">
              <Button variant="ghost" size="sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Run Controls */}
          <div className="lg:col-span-1 space-y-6">
            {/* New Run Card */}
            <Card>
              <CardHeader>
                <CardTitle>Start New Evaluation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Dataset Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Dataset</label>
                  <Select
                    value={config.datasetId}
                    onChange={(e) => setConfig((prev) => ({ ...prev, datasetId: e.target.value }))}
                    options={datasets.map((d) => ({ value: d.id, label: d.name }))}
                    placeholder={isDatasetsLoading ? 'Loading...' : 'Select a dataset'}
                    disabled={isDatasetsLoading || isRunning}
                  />
                  {selectedDataset && (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {selectedDataset.totalDays} days, {selectedDataset.totalMessages} messages
                    </p>
                  )}
                </div>

                {/* Run Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Run Name (optional)</label>
                  <input
                    type="text"
                    value={config.name}
                    onChange={(e) => setConfig((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter a name for this run"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={isRunning}
                  />
                </div>

                {/* Chat Model Config */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Chat Provider</label>
                    <Select
                      value={config.chatProvider}
                      onChange={(e) => handleProviderChange('chatProvider', e.target.value as AIProvider)}
                      options={AI_PROVIDERS.map((p) => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }))}
                      disabled={isRunning}
                      size="sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Chat Model</label>
                    <input
                      type="text"
                      value={config.chatModel}
                      onChange={(e) => setConfig((prev) => ({ ...prev, chatModel: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      disabled={isRunning}
                    />
                  </div>
                </div>

                {/* Eval Model Config */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Eval Provider</label>
                    <Select
                      value={config.evalProvider}
                      onChange={(e) => handleProviderChange('evalProvider', e.target.value as AIProvider)}
                      options={AI_PROVIDERS.map((p) => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }))}
                      disabled={isRunning}
                      size="sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Eval Model</label>
                    <input
                      type="text"
                      value={config.evalModel}
                      onChange={(e) => setConfig((prev) => ({ ...prev, evalModel: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      disabled={isRunning}
                    />
                  </div>
                </div>

                {/* Start Button */}
                <Button
                  onClick={handleStartRun}
                  disabled={!config.datasetId || isRunning || systemStatus === 'unhealthy'}
                  isLoading={isRunning}
                  className="w-full"
                >
                  {isRunning ? 'Running Evaluation...' : 'Start Evaluation'}
                </Button>

                {/* Running Progress */}
                {isRunning && (
                  <div className="pt-2">
                    <Progress value={50} animated showLabel={false} size="sm" />
                    <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-1">Processing dataset messages...</p>
                  </div>
                )}

                {/* Error Display */}
                {error && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                    <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                    <button onClick={clearError} className="text-xs text-red-500 dark:text-red-400 underline mt-1">
                      Dismiss
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Run History Card */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Run History</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => fetchRuns()} disabled={isFetchingRuns}>
                    <svg
                      className={`w-4 h-4 ${isFetchingRuns ? 'animate-spin' : ''}`}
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
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {runs.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">No evaluation runs yet</p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {runs.map((run) => (
                      <RunHistoryItem
                        key={run.id}
                        run={run}
                        isSelected={currentRun?.id === run.id}
                        onClick={() => handleSelectRun(run.id)}
                        onDelete={() => deleteRun(run.id)}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Results Dashboard */}
          <div className="lg:col-span-2">
            {currentRun ? (
              <div className="space-y-4">
                {/* Clear button */}
                <div className="flex justify-end">
                  <Button variant="outline" size="sm" onClick={clearCurrentRun}>
                    Clear Results
                  </Button>
                </div>

                {/* Evaluation Panel */}
                <EvaluationPanel
                  run={currentRun}
                  noMemoryResults={noMemoryResults}
                  withKGResults={withKGResults}
                  graphStats={graphStats}
                  isLoading={isLoading}
                  error={error}
                  onRefresh={() => currentRun && fetchRun(currentRun.id, true)}
                />
              </div>
            ) : (
              <Card className="h-full min-h-[400px] flex items-center justify-center">
                <div className="text-center">
                  <svg
                    className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">No Evaluation Selected</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    Start a new evaluation run or select one from history to view results.
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

// Run history item component
function RunHistoryItem({
  run,
  isSelected,
  onClick,
  onDelete,
}: {
  run: EvaluationRunSummary;
  isSelected: boolean;
  onClick: () => void;
  onDelete: () => void;
}) {
  const statusColors: Record<string, 'default' | 'success' | 'warning' | 'error'> = {
    pending: 'default',
    running: 'warning',
    completed: 'success',
    failed: 'error',
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <div
      onClick={onClick}
      className={`w-full text-left p-3 rounded-md border transition-colors cursor-pointer ${
        isSelected
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate flex-1">
          {run.name || `Run ${run.id.slice(0, 8)}`}
        </span>
        <div className="flex items-center gap-2">
          <Badge variant={statusColors[run.status]} size="sm">
            {run.status}
          </Badge>
          <button
            onClick={handleDelete}
            className="p-1 text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400 transition-colors"
            title="Delete run"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>{run.datasetId}</span>
        <span>{formatDate(run.createdAt)}</span>
      </div>
    </div>
  );
}
