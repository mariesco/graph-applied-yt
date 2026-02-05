'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button, Card, CardContent, Badge } from '@/components/ui';
import { ConfigPanel, ModelPullProgress } from '@/components/settings';
import { useOllamaModels } from '@/hooks';
import type { HealthStatus } from '@/lib/types';

interface SystemHealth {
  status: HealthStatus;
  database: boolean;
  graphDatabase: boolean;
  ollama: boolean;
}

export default function SettingsPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [isLoadingHealth, setIsLoadingHealth] = useState(true);

  // Ollama models management
  const {
    models: ollamaModels,
    isAvailable: isOllamaAvailable,
    fetchModels: refreshOllamaModels,
  } = useOllamaModels({
    fetchOnMount: true,
    autoRefreshInterval: 30000,
  });

  // Fetch system health on mount
  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const response = await fetch('/api/health');
        if (response.ok) {
          const data = await response.json();
          setHealth(data.data);
        }
      } catch (error) {
        console.error('Failed to fetch health:', error);
      } finally {
        setIsLoadingHealth(false);
      }
    };

    fetchHealth();
  }, []);

  const getStatusVariant = (status: HealthStatus): 'success' | 'warning' | 'error' => {
    switch (status) {
      case 'healthy':
        return 'success';
      case 'degraded':
        return 'warning';
      case 'unhealthy':
        return 'error';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/" className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </Link>
              <div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Settings</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">Configure AI providers and models</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isLoadingHealth ? (
                <Badge variant="default" dot>Checking...</Badge>
              ) : health ? (
                <Badge variant={getStatusVariant(health.status)} dot>
                  System {health.status}
                </Badge>
              ) : (
                <Badge variant="error" dot>Error</Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Configuration Panel - Main Content */}
          <div className="lg:col-span-2">
            <ConfigPanel
              showOllamaStatus
              onSave={(updates) => {
                console.log('Configuration saved:', updates);
              }}
              onReset={() => {
                console.log('Configuration reset to defaults');
              }}
            />
          </div>

          {/* Sidebar - System Status */}
          <div className="space-y-4">
            {/* System Status Card */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-3">System Status</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Database</span>
                    {isLoadingHealth ? (
                      <Badge size="sm" variant="default">...</Badge>
                    ) : health?.database ? (
                      <Badge size="sm" variant="success" dot>Connected</Badge>
                    ) : (
                      <Badge size="sm" variant="error" dot>Disconnected</Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Knowledge Graph</span>
                    {isLoadingHealth ? (
                      <Badge size="sm" variant="default">...</Badge>
                    ) : health?.graphDatabase ? (
                      <Badge size="sm" variant="success" dot>Connected</Badge>
                    ) : (
                      <Badge size="sm" variant="error" dot>Disconnected</Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Ollama</span>
                    {isLoadingHealth ? (
                      <Badge size="sm" variant="default">...</Badge>
                    ) : health?.ollama ? (
                      <Badge size="sm" variant="success" dot>Running</Badge>
                    ) : (
                      <Badge size="sm" variant="warning" dot>Offline</Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Links */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-3">Quick Links</h3>
                <div className="space-y-2">
                  <Link href="/demo" className="block">
                    <Button variant="outline" size="sm" className="w-full justify-start">
                      <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Demo Page
                    </Button>
                  </Link>
                  <Link href="/evaluation" className="block">
                    <Button variant="outline" size="sm" className="w-full justify-start">
                      <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      Evaluation
                    </Button>
                  </Link>
                  <Link href="/graph" className="block">
                    <Button variant="outline" size="sm" className="w-full justify-start">
                      <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      Graph View
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Model Pull Card - Only show when Ollama is available */}
            {isOllamaAvailable && (
              <ModelPullProgress
                onPullComplete={(model) => {
                  console.log(`Model ${model} pulled successfully`);
                  refreshOllamaModels();
                }}
                onPullError={(model, error) => {
                  console.error(`Failed to pull ${model}:`, error);
                }}
              />
            )}

            {/* Available Models Card */}
            {isOllamaAvailable && ollamaModels.length > 0 && (
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-3">
                    Available Models ({ollamaModels.length})
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {ollamaModels.map((model) => (
                      <div
                        key={model.name}
                        className="flex items-center justify-between text-sm py-1 px-2 rounded bg-gray-50 dark:bg-gray-700"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-green-500" />
                          <code className="text-xs text-gray-800 dark:text-gray-200">{model.name}</code>
                        </div>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {formatBytes(model.size)}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Help Card */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-3">Help</h3>
                <div className="text-sm text-gray-600 dark:text-gray-300 space-y-2">
                  <p>
                    <strong className="text-gray-800 dark:text-gray-200">Chat Model:</strong> Used for conversations with both agents.
                  </p>
                  <p>
                    <strong className="text-gray-800 dark:text-gray-200">Extraction Model:</strong> Extracts entities and relationships from user messages.
                  </p>
                  <p>
                    <strong className="text-gray-800 dark:text-gray-200">Evaluation Model:</strong> Acts as the judge for evaluating agent responses.
                  </p>
                </div>
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-md">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    <strong>Tip:</strong> For best results, use a capable model for evaluation (like GPT-4 or Claude) even if using local models for chat.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
