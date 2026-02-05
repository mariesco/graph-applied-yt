'use client';

import { forwardRef, useEffect, useRef, type HTMLAttributes } from 'react';
import { Message } from './Message';
import type { Message as MessageType } from '@/lib/types';

export interface MessageListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  messages: MessageType[];
  showMetadata?: boolean;
  autoScroll?: boolean;
  emptyMessage?: string;
  /** ID of the message currently being streamed */
  streamingMessageId?: string;
  /** Current streaming content */
  streamingContent?: string;
}

export const MessageList = forwardRef<HTMLDivElement, MessageListProps>(
  (
    {
      messages,
      showMetadata = false,
      autoScroll = true,
      emptyMessage = 'No messages yet',
      streamingMessageId,
      streamingContent,
      className = '',
      ...props
    },
    ref
  ) => {
    const bottomRef = useRef<HTMLDivElement>(null);

    // Scroll to bottom when messages change or streaming content updates
    useEffect(() => {
      if (autoScroll && bottomRef.current) {
        bottomRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, [messages, autoScroll, streamingContent]);

    if (messages.length === 0) {
      return (
        <div
          ref={ref}
          className={`flex items-center justify-center h-full text-gray-400 dark:text-gray-500 ${className}`}
          {...props}
        >
          <p className="text-sm">{emptyMessage}</p>
        </div>
      );
    }

    // Check if we have streaming content for a NEW message (no streamingMessageId)
    const isStreamingNewMessage = streamingContent && !streamingMessageId;

    return (
      <div
        ref={ref}
        className={`flex flex-col gap-3 p-4 overflow-y-auto ${className}`}
        {...props}
      >
        {messages.map((message) => {
          const isThisMessageStreaming = message.id === streamingMessageId;
          return (
            <Message
              key={message.id}
              message={message}
              showMetadata={showMetadata}
              isStreaming={isThisMessageStreaming}
              streamingContent={isThisMessageStreaming ? streamingContent : undefined}
            />
          );
        })}
        {/* Show streaming content as a temporary assistant message */}
        {isStreamingNewMessage && (
          <Message
            key="streaming-message"
            message={{
              id: 'streaming',
              sessionId: messages[0]?.sessionId ?? '',
              role: 'assistant',
              content: streamingContent,
              createdAt: new Date(),
            }}
            showMetadata={false}
            isStreaming={true}
            streamingContent={streamingContent}
          />
        )}
        <div ref={bottomRef} />
      </div>
    );
  }
);

MessageList.displayName = 'MessageList';
