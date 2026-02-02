'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import type { Message as MessageType } from '@/lib/types';
import { StreamingMessage } from './StreamingMessage';

export interface MessageProps extends HTMLAttributes<HTMLDivElement> {
  message: MessageType;
  showMetadata?: boolean;
  /** Whether this message is currently streaming */
  isStreaming?: boolean;
  /** Current streaming content (overrides message.content while streaming) */
  streamingContent?: string;
}

const roleStyles: Record<MessageType['role'], { bg: string; align: string; text: string }> = {
  user: {
    bg: 'bg-blue-100 dark:bg-blue-900',
    align: 'ml-auto',
    text: 'text-blue-900 dark:text-blue-100',
  },
  assistant: {
    bg: 'bg-gray-100 dark:bg-gray-700',
    align: 'mr-auto',
    text: 'text-gray-900 dark:text-gray-100',
  },
  system: {
    bg: 'bg-yellow-50 dark:bg-yellow-900/50',
    align: 'mx-auto',
    text: 'text-yellow-800 dark:text-yellow-200',
  },
};

const roleLabels: Record<MessageType['role'], string> = {
  user: 'Tú',
  assistant: 'Asistente',
  system: 'Sistema',
};

export const Message = forwardRef<HTMLDivElement, MessageProps>(
  (
    {
      message,
      showMetadata = false,
      isStreaming = false,
      streamingContent,
      className = '',
      ...props
    },
    ref
  ) => {
    const styles = roleStyles[message.role];
    // Use streaming content if provided, otherwise use message content
    const displayContent = isStreaming && streamingContent !== undefined
      ? streamingContent
      : message.content;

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
                Day {message.dayNumber}
              </span>
            )}
            {isStreaming && (
              <span className="text-xs text-blue-500 animate-pulse">
                Streaming...
              </span>
            )}
          </div>
          {isStreaming ? (
            <StreamingMessage
              content={displayContent}
              isStreaming={isStreaming}
              showCursor
              className={`text-sm ${styles.text}`}
            />
          ) : (
            <p className={`text-sm whitespace-pre-wrap ${styles.text}`}>
              {displayContent}
            </p>
          )}
          {showMetadata && !isStreaming && (message.tokensUsed || message.latencyMs) && (
            <div className="flex items-center gap-3 mt-2 pt-2 border-t border-black/10 dark:border-white/10 recording-hide">
              {message.tokensUsed !== undefined && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {message.tokensUsed} tokens
                </span>
              )}
              {message.latencyMs !== undefined && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {message.latencyMs}ms
                </span>
              )}
            </div>
          )}
        </div>
        <time className="block mt-1 text-xs text-gray-400 dark:text-gray-500 px-1 recording-hide">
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
