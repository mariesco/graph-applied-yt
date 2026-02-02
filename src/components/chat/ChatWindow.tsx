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
  showMetadata?: boolean;
  autoScroll?: boolean;
  readOnly?: boolean;
  emptyMessage?: string;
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
      showMetadata = false,
      autoScroll = true,
      readOnly = false,
      emptyMessage,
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

    return (
      <div
        ref={ref}
        className={`flex flex-col h-full bg-white rounded-lg border border-gray-200 overflow-hidden ${className}`}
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
            className="h-full"
          />
        </div>

        {isTyping && <TypingIndicator />}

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
