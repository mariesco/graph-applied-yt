'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Select, type SelectOption } from '@/components/ui';
import type { AIProvider } from '@/lib/types';

export interface ModelSelectorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  provider: AIProvider;
  value: string;
  onChange: (model: string) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  ollamaModels?: string[];
  allowCustom?: boolean;
}

// Default models for each provider
const PROVIDER_MODELS: Record<AIProvider, SelectOption[]> = {
  ollama: [
    { value: 'llama3.2:3b', label: 'Llama 3.2 3B' },
    { value: 'llama3.2:8b', label: 'Llama 3.2 8B' },
    { value: 'llama3.1:8b', label: 'Llama 3.1 8B' },
    { value: 'qwen2.5:7b', label: 'Qwen 2.5 7B' },
    { value: 'mistral:7b', label: 'Mistral 7B' },
    { value: 'gemma2:9b', label: 'Gemma 2 9B' },
    { value: 'phi3:3.8b', label: 'Phi-3 3.8B' },
  ],
  openai: [
    { value: 'gpt-4o', label: 'GPT-4o' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
    { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
  ],
  anthropic: [
    { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
    { value: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
    { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
  ],
  google: [
    { value: 'gemini-3-pro-preview', label: 'Gemini 3 Pro' },
    { value: 'gemini-3-flash-preview', label: 'Gemini 3 Flash' },
    { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
  ],
  groq: [
    { value: 'llama-3.1-70b-versatile', label: 'Llama 3.1 70B Versatile' },
    { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant' },
    { value: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
    { value: 'gemma2-9b-it', label: 'Gemma 2 9B IT' },
  ],
  fireworks: [
    { value: 'accounts/fireworks/models/glm-4p7', label: 'GLM-4.7' },
    { value: 'accounts/fireworks/models/qwen3-vl-235b-a22b-thinking', label: 'Qwen3 VL 235B A22B Thinking' },
    { value : 'accounts/fireworks/models/kimi-k2p5', label: 'Kimi K2.5' },
  ],
};

export const ModelSelector = forwardRef<HTMLDivElement, ModelSelectorProps>(
  (
    {
      provider,
      value,
      onChange,
      label = 'Model',
      description,
      disabled = false,
      size = 'md',
      ollamaModels,
      allowCustom = false,
      className = '',
      ...props
    },
    ref
  ) => {
    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      onChange(e.target.value);
    };

    // Get available models based on provider
    let modelOptions: SelectOption[];

    if (provider === 'ollama' && ollamaModels && ollamaModels.length > 0) {
      // Use actual Ollama models if available
      modelOptions = ollamaModels.map((model) => ({
        value: model,
        label: model,
      }));
    } else {
      modelOptions = PROVIDER_MODELS[provider] || [];
    }

    // Check if current value exists in options
    const valueExists = modelOptions.some((opt) => opt.value === value);

    // If custom models are allowed and value doesn't exist, add it as custom
    if (allowCustom && value && !valueExists) {
      modelOptions = [
        { value, label: `${value} (custom)` },
        ...modelOptions,
      ];
    }

    return (
      <div ref={ref} className={`space-y-1 ${className}`} {...props}>
        {label && (
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">{label}</label>
        )}
        {description && (
          <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
        )}
        <Select
          options={modelOptions}
          value={value}
          onChange={handleChange}
          disabled={disabled || modelOptions.length === 0}
          size={size}
          placeholder={modelOptions.length === 0 ? 'No models available' : undefined}
        />
        {provider === 'ollama' && ollamaModels && ollamaModels.length === 0 && (
          <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
            No Ollama models found. Pull models using: ollama pull llama3.2:3b
          </p>
        )}
      </div>
    );
  }
);

ModelSelector.displayName = 'ModelSelector';
