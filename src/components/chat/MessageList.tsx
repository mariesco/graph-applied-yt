'use client';

import { forwardRef, useEffect, useRef, type HTMLAttributes } from 'react';
import { Message } from './Message';
import type { Message as MessageType } from '@/lib/types';

export interface MessageListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  messages: MessageType[];
  showMetadata?: boolean;
  autoScroll?: boolean;
  emptyMessage?: string;
}

export const MessageList = forwardRef<HTMLDivElement, MessageListProps>(
  (
    {
      messages,
      showMetadata = false,
      autoScroll = true,
      emptyMessage = 'No hay mensajes aún',
      className = '',
      ...props
    },
    ref
  ) => {
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (autoScroll && bottomRef.current) {
        bottomRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, [messages, autoScroll]);

    if (messages.length === 0) {
      return (
        <div
          ref={ref}
          className={`flex items-center justify-center h-full text-gray-400 ${className}`}
          {...props}
        >
          <p className="text-sm">{emptyMessage}</p>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={`flex flex-col gap-3 p-4 overflow-y-auto ${className}`}
        {...props}
      >
        {messages.map((message) => (
          <Message
            key={message.id}
            message={message}
            showMetadata={showMetadata}
          />
        ))}
        <div ref={bottomRef} />
      </div>
    );
  }
);

MessageList.displayName = 'MessageList';
