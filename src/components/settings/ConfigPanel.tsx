'use client';

import { forwardRef, useState, useEffect, type HTMLAttributes } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from '@/components/ui';
import { ProviderSelector } from './ProviderSelector';
import { ModelSelector } from './ModelSelector';
import { OllamaStatus } from './OllamaStatus';
import type { AIProvider, ProviderConfig } from '@/lib/types';

export interface ConfigPanelProps extends HTMLAttributes<HTMLDivElement> {
  onSave?: (config: ConfigUpdate) => void;
  onReset?: () => void;
  showOllamaStatus?: boolean;
  readOnly?: boolean;
}

export interface ConfigUpdate {
  chatProvider?: AIProvider;
  chatModel?: string;
  extractionProvider?: AIProvider;
  extractionModel?: string;
  evalProvider?: AIProvider;
  evalModel?: string;
}

interface ConfigState extends ConfigUpdate {
  loaded: boolean;
  hasChanges: boolean;
  original: ConfigUpdate;
}

export const ConfigPanel = forwardRef<HTMLDivElement, ConfigPanelProps>(
  (
    {
      onSave,
      onReset,
      showOllamaStatus = true,
      readOnly = false,
      className = '',
      ...props
    },
    ref
  ) => {
    const [config, setConfig] = useState<ConfigState>({
      loaded: false,
      hasChanges: false,
      original: {},
    });
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [ollamaModels, setOllamaModels] = useState<string[]>([]);

    // Fetch current configuration
    const fetchConfig = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/config?includeOllama=true');
        if (!response.ok) {
          throw new Error('Failed to fetch configuration');
        }
        const data = await response.json();
        const providers: ProviderConfig = data.data?.aiProviders;

        if (providers) {
          const configValues: ConfigUpdate = {
            chatProvider: providers.chat.provider,
            chatModel: providers.chat.model,
            extractionProvider: providers.extraction.provider,
            extractionModel: providers.extraction.model,
            evalProvider: providers.evaluation.provider,
            evalModel: providers.evaluation.model,
          };

          setConfig({
            ...configValues,
            loaded: true,
            hasChanges: false,
            original: configValues,
          });
        }

        // Get Ollama models if available
        if (data.data?.ollamaStatus?.models) {
          setOllamaModels(data.data.ollamaStatus.models);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load configuration');
      } finally {
        setIsLoading(false);
      }
    };

    useEffect(() => {
      fetchConfig();
    }, []);

    // Handle configuration updates
    const updateConfig = (key: keyof ConfigUpdate, value: string) => {
      setConfig((prev) => {
        const updated = { ...prev, [key]: value };
        const hasChanges = Object.keys(prev.original).some(
          (k) => updated[k as keyof ConfigUpdate] !== prev.original[k as keyof ConfigUpdate]
        );
        return { ...updated, hasChanges };
      });
      setSuccessMessage(null);
    };

    // Save configuration
    const handleSave = async () => {
      setIsSaving(true);
      setError(null);
      setSuccessMessage(null);

      try {
        const updates: ConfigUpdate = {};
        if (config.chatProvider !== config.original.chatProvider) {
          updates.chatProvider = config.chatProvider;
        }
        if (config.chatModel !== config.original.chatModel) {
          updates.chatModel = config.chatModel;
        }
        if (config.extractionProvider !== config.original.extractionProvider) {
          updates.extractionProvider = config.extractionProvider;
        }
        if (config.extractionModel !== config.original.extractionModel) {
          updates.extractionModel = config.extractionModel;
        }
        if (config.evalProvider !== config.original.evalProvider) {
          updates.evalProvider = config.evalProvider;
        }
        if (config.evalModel !== config.original.evalModel) {
          updates.evalModel = config.evalModel;
        }

        const response = await fetch('/api/config', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });

        if (!response.ok) {
          throw new Error('Failed to save configuration');
        }

        const data = await response.json();
        const providers: ProviderConfig = data.data?.config;

        if (providers) {
          const configValues: ConfigUpdate = {
            chatProvider: providers.chat.provider,
            chatModel: providers.chat.model,
            extractionProvider: providers.extraction.provider,
            extractionModel: providers.extraction.model,
            evalProvider: providers.evaluation.provider,
            evalModel: providers.evaluation.model,
          };

          setConfig({
            ...configValues,
            loaded: true,
            hasChanges: false,
            original: configValues,
          });
        }

        setSuccessMessage('Configuration saved successfully');
        onSave?.(updates);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save configuration');
      } finally {
        setIsSaving(false);
      }
    };

    // Reset configuration to defaults
    const handleReset = async () => {
      setIsSaving(true);
      setError(null);
      setSuccessMessage(null);

      try {
        const response = await fetch('/api/config', { method: 'DELETE' });
        if (!response.ok) {
          throw new Error('Failed to reset configuration');
        }

        await fetchConfig();
        setSuccessMessage('Configuration reset to defaults');
        onReset?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to reset configuration');
      } finally {
        setIsSaving(false);
      }
    };

    // Revert unsaved changes
    const handleRevert = () => {
      setConfig((prev) => ({
        ...prev,
        ...prev.original,
        hasChanges: false,
      }));
      setSuccessMessage(null);
    };

    if (isLoading) {
      return (
        <div ref={ref} className={`space-y-4 ${className}`} {...props}>
          <Card>
            <CardContent className="py-8">
              <div className="flex items-center justify-center gap-3">
                <svg
                  className="animate-spin h-5 w-5 text-blue-500"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span className="text-gray-600 dark:text-gray-300">Loading configuration...</span>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div ref={ref} className={`space-y-6 ${className}`} {...props}>
        {/* Ollama Status */}
        {showOllamaStatus && (
          <OllamaStatus
            showModels
            onStatusChange={(_, models) => setOllamaModels(models)}
          />
        )}

        {/* Chat Model Configuration */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Chat Model</CardTitle>
              <Badge variant="info" size="sm">For conversation</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ProviderSelector
              value={config.chatProvider || 'ollama'}
              onChange={(provider) => {
                updateConfig('chatProvider', provider);
                // Reset model when provider changes
                const defaultModel = provider === 'ollama' ? 'llama3.2:8b' : '';
                updateConfig('chatModel', defaultModel);
              }}
              disabled={readOnly}
            />
            <ModelSelector
              provider={config.chatProvider || 'ollama'}
              value={config.chatModel || ''}
              onChange={(model) => updateConfig('chatModel', model)}
              ollamaModels={ollamaModels}
              allowCustom
              disabled={readOnly}
            />
          </CardContent>
        </Card>

        {/* Extraction Model Configuration */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Extraction Model</CardTitle>
              <Badge variant="info" size="sm">For entity extraction</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ProviderSelector
              value={config.extractionProvider || 'ollama'}
              onChange={(provider) => {
                updateConfig('extractionProvider', provider);
                const defaultModel = provider === 'ollama' ? 'llama3.2:8b' : '';
                updateConfig('extractionModel', defaultModel);
              }}
              disabled={readOnly}
            />
            <ModelSelector
              provider={config.extractionProvider || 'ollama'}
              value={config.extractionModel || ''}
              onChange={(model) => updateConfig('extractionModel', model)}
              ollamaModels={ollamaModels}
              allowCustom
              disabled={readOnly}
            />
          </CardContent>
        </Card>

        {/* Evaluation Model Configuration */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Evaluation Model</CardTitle>
              <Badge variant="info" size="sm">LLM-as-Judge</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ProviderSelector
              value={config.evalProvider || 'ollama'}
              onChange={(provider) => {
                updateConfig('evalProvider', provider);
                const defaultModel = provider === 'ollama' ? 'llama3.2:8b' : '';
                updateConfig('evalModel', defaultModel);
              }}
              disabled={readOnly}
            />
            <ModelSelector
              provider={config.evalProvider || 'ollama'}
              value={config.evalModel || ''}
              onChange={(model) => updateConfig('evalModel', model)}
              ollamaModels={ollamaModels}
              allowCustom
              disabled={readOnly}
            />
          </CardContent>
        </Card>

        {/* Error Message */}
        {error && (
          <div className="p-4 rounded-md bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300">
            <p className="font-medium">Error</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {successMessage && (
          <div className="p-4 rounded-md bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300">
            <p className="text-sm">{successMessage}</p>
          </div>
        )}

        {/* Action Buttons */}
        {!readOnly && (
          <div className="flex items-center justify-between gap-4 pt-2">
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={isSaving}
            >
              Reset to Defaults
            </Button>
            <div className="flex items-center gap-2">
              {config.hasChanges && (
                <Button
                  variant="ghost"
                  onClick={handleRevert}
                  disabled={isSaving}
                >
                  Revert Changes
                </Button>
              )}
              <Button
                variant="primary"
                onClick={handleSave}
                disabled={!config.hasChanges || isSaving}
                isLoading={isSaving}
              >
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

ConfigPanel.displayName = 'ConfigPanel';
