'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import type { Message as MessageType } from '@/lib/types';

export interface MessageProps extends HTMLAttributes<HTMLDivElement> {
  message: MessageType;
  showMetadata?: boolean;
}

const roleStyles: Record<MessageType['role'], { bg: string; align: string; text: string }> = {
  user: {
    bg: 'bg-blue-100',
    align: 'ml-auto',
    text: 'text-blue-900',
  },
  assistant: {
    bg: 'bg-gray-100',
    align: 'mr-auto',
    text: 'text-gray-900',
  },
  system: {
    bg: 'bg-yellow-50',
    align: 'mx-auto',
    text: 'text-yellow-800',
  },
};

const roleLabels: Record<MessageType['role'], string> = {
  user: 'Tú',
  assistant: 'Asistente',
  system: 'Sistema',
};

export const Message = forwardRef<HTMLDivElement, MessageProps>(
  ({ message, showMetadata = false, className = '', ...props }, ref) => {
    const styles = roleStyles[message.role];

    return (
      <div
        ref={ref}
        className={`max-w-[85%] ${styles.align} ${className}`}
        {...props}
      >
        <div className={`rounded-lg px-4 py-3 ${styles.bg}`}>
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-medium ${styles.text} opacity-70`}>
              {roleLabels[message.role]}
            </span>
            {message.dayNumber !== undefined && (
              <span className="text-xs text-gray-400">
                Día {message.dayNumber}
              </span>
            )}
          </div>
          <p className={`text-sm whitespace-pre-wrap ${styles.text}`}>
            {message.content}
          </p>
          {showMetadata && (message.tokensUsed || message.latencyMs) && (
            <div className="flex items-center gap-3 mt-2 pt-2 border-t border-black/10">
              {message.tokensUsed !== undefined && (
                <span className="text-xs text-gray-500">
                  {message.tokensUsed} tokens
                </span>
              )}
              {message.latencyMs !== undefined && (
                <span className="text-xs text-gray-500">
                  {message.latencyMs}ms
                </span>
              )}
            </div>
          )}
        </div>
        <time className="block mt-1 text-xs text-gray-400 px-1">
          {formatTime(message.createdAt)}
        </time>
      </div>
    );
  }
);

Message.displayName = 'Message';

function formatTime(date: Date): string {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
