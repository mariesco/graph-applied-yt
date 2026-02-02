'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { ChatHeader } from './ChatHeader';
import { MessageList } from './MessageList';
import { InputBar } from './InputBar';
import { TypingIndicator } from './TypingIndicator';
import type { AgentType, AIProvider, Message } from '@/lib/types';

export interface ChatWindowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: string;
  agentType: AgentType;
  messages: Message[];
  modelProvider?: AIProvider;
  modelName?: string;
  tokensUsed?: number;
  isConnected?: boolean;
  isLoading?: boolean;
  isTyping?: boolean;
  /** Whether the LLM is actively streaming a response */
  isStreaming?: boolean;
  /** ID of the message currently being streamed */
  streamingMessageId?: string;
  /** Current streamed content (updates as tokens arrive) */
  streamingContent?: string;
  showMetadata?: boolean;
  autoScroll?: boolean;
  readOnly?: boolean;
  emptyMessage?: string;
  /** Label for the typing indicator */
  typingLabel?: string;
  onSendMessage?: (message: string) => void;
}

export const ChatWindow = forwardRef<HTMLDivElement, ChatWindowProps>(
  (
    {
      title,
      agentType,
      messages,
      modelProvider,
      modelName,
      tokensUsed,
      isConnected = true,
      isLoading = false,
      isTyping = false,
      isStreaming = false,
      streamingMessageId,
      streamingContent,
      showMetadata = false,
      autoScroll = true,
      readOnly = false,
      emptyMessage,
      typingLabel,
      onSendMessage,
      className = '',
      ...props
    },
    ref
  ) => {
    const handleSendMessage = (message: string) => {
      if (onSendMessage && !readOnly) {
        onSendMessage(message);
      }
    };

    // Show typing indicator when typing but NOT yet streaming
    // (once streaming starts, the StreamingMessage component shows the cursor)
    const showTypingIndicator = isTyping && !isStreaming;

    // Determine typing label based on agent type
    const indicatorLabel = typingLabel ?? (
      agentType === 'with_kg' ? 'Thinking with memory...' : 'Thinking...'
    );

    return (
      <div
        ref={ref}
        className={`flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden ${className}`}
        {...props}
      >
        <ChatHeader
          title={title}
          agentType={agentType}
          modelProvider={modelProvider}
          modelName={modelName}
          tokensUsed={tokensUsed}
          isConnected={isConnected}
        />

        <div className="flex-1 overflow-hidden">
          <MessageList
            messages={messages}
            showMetadata={showMetadata}
            autoScroll={autoScroll}
            emptyMessage={emptyMessage}
            streamingMessageId={streamingMessageId}
            streamingContent={streamingContent}
            className="h-full"
          />
        </div>

        {showTypingIndicator && (
          <TypingIndicator
            label={indicatorLabel}
            showLabel
            size="md"
            variant="default"
          />
        )}

        {!readOnly && onSendMessage && (
          <InputBar
            onSendMessage={handleSendMessage}
            disabled={!isConnected}
            isLoading={isLoading}
          />
        )}
      </div>
    );
  }
);

ChatWindow.displayName = 'ChatWindow';
