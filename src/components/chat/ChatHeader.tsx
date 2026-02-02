'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Badge } from '@/components/ui';
import type { AgentType, AIProvider } from '@/lib/types';

export interface ChatHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  agentType: AgentType;
  modelProvider?: AIProvider;
  modelName?: string;
  tokensUsed?: number;
  isConnected?: boolean;
}

const agentTypeConfig: Record<AgentType, { label: string; variant: 'error' | 'success'; icon: string }> = {
  no_memory: {
    label: 'Sin Memoria',
    variant: 'error',
    icon: '❌',
  },
  with_kg: {
    label: 'Con Knowledge Graph',
    variant: 'success',
    icon: '✅',
  },
};

export const ChatHeader = forwardRef<HTMLDivElement, ChatHeaderProps>(
  (
    {
      title,
      agentType,
      modelProvider,
      modelName,
      tokensUsed,
      isConnected = true,
      className = '',
      ...props
    },
    ref
  ) => {
    const config = agentTypeConfig[agentType];

    return (
      <div
        ref={ref}
        className={`flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50 ${className}`}
        {...props}
      >
        <div className="flex items-center gap-3">
          <span className="text-lg">{config.icon}</span>
          <div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant={config.variant} size="sm">
                {config.label}
              </Badge>
              {modelProvider && modelName && (
                <span className="text-xs text-gray-500">
                  {modelProvider}: {modelName}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {tokensUsed !== undefined && (
            <div className="text-right">
              <span className="text-xs text-gray-500">Tokens</span>
              <p className="text-sm font-mono font-medium text-gray-700">
                {tokensUsed.toLocaleString()}
              </p>
            </div>
          )}
          <div
            className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}
            title={isConnected ? 'Connected' : 'Disconnected'}
          />
        </div>
      </div>
    );
  }
);

ChatHeader.displayName = 'ChatHeader';
