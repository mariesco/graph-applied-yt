'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Select, type SelectOption } from '@/components/ui';
import type { AIProvider } from '@/lib/types';

export interface ProviderSelectorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value: AIProvider;
  onChange: (provider: AIProvider) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showDescription?: boolean;
}

const PROVIDER_OPTIONS: SelectOption[] = [
  { value: 'ollama', label: 'Ollama (Local)' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'google', label: 'Google AI' },
  { value: 'groq', label: 'Groq' },
  { value: 'fireworks', label: 'Fireworks' },
];

const PROVIDER_DESCRIPTIONS: Record<AIProvider, string> = {
  ollama: 'Run models locally on your machine. Free, private, but requires Ollama installed.',
  openai: 'GPT-4, GPT-3.5 Turbo models. Requires API key.',
  anthropic: 'Claude models. Requires API key.',
  google: 'Gemini models. Requires API key.',
  groq: 'Fast inference with open models. Requires API key.',
  fireworks: 'Fireworks models. Requires API key.',
};

export const ProviderSelector = forwardRef<HTMLDivElement, ProviderSelectorProps>(
  (
    {
      value,
      onChange,
      label = 'AI Provider',
      description,
      disabled = false,
      size = 'md',
      showDescription = true,
      className = '',
      ...props
    },
    ref
  ) => {
    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      onChange(e.target.value as AIProvider);
    };

    return (
      <div ref={ref} className={`space-y-1 ${className}`} {...props}>
        {label && (
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">{label}</label>
        )}
        {description && (
          <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
        )}
        <Select
          options={PROVIDER_OPTIONS}
          value={value}
          onChange={handleChange}
          disabled={disabled}
          size={size}
        />
        {showDescription && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {PROVIDER_DESCRIPTIONS[value]}
          </p>
        )}
      </div>
    );
  }
);

ProviderSelector.displayName = 'ProviderSelector';
