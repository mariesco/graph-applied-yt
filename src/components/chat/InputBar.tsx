'use client';

import { forwardRef, useState, type FormEvent, type KeyboardEvent, type HTMLAttributes } from 'react';
import { Button } from '@/components/ui';

export interface InputBarProps extends Omit<HTMLAttributes<HTMLFormElement>, 'onSubmit'> {
  onSendMessage: (message: string) => void;
  placeholder?: string;
  disabled?: boolean;
  isLoading?: boolean;
  maxLength?: number;
}

export const InputBar = forwardRef<HTMLFormElement, InputBarProps>(
  (
    {
      onSendMessage,
      placeholder = 'Escribe un mensaje...',
      disabled = false,
      isLoading = false,
      maxLength = 4000,
      className = '',
      ...props
    },
    ref
  ) => {
    const [message, setMessage] = useState('');

    const handleSubmit = (e: FormEvent) => {
      e.preventDefault();
      const trimmedMessage = message.trim();
      if (trimmedMessage && !disabled && !isLoading) {
        onSendMessage(trimmedMessage);
        setMessage('');
      }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(e as unknown as FormEvent);
      }
    };

    const isSubmitDisabled = disabled || isLoading || !message.trim();

    return (
      <form
        ref={ref}
        onSubmit={handleSubmit}
        className={`flex items-end gap-2 p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 ${className}`}
        {...props}
      >
        <div className="flex-1 relative">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled || isLoading}
            maxLength={maxLength}
            rows={1}
            className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg resize-none
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100
                       placeholder-gray-400 dark:placeholder-gray-500
                       focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                       disabled:bg-gray-50 dark:disabled:bg-gray-800 disabled:text-gray-400 dark:disabled:text-gray-500 disabled:cursor-not-allowed
                       min-h-[44px] max-h-[120px]"
            style={{
              height: 'auto',
              overflow: 'hidden',
            }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
            }}
          />
          {maxLength && message.length > maxLength * 0.8 && (
            <span className="absolute right-2 bottom-1 text-xs text-gray-400">
              {message.length}/{maxLength}
            </span>
          )}
        </div>
        <Button
          type="submit"
          disabled={isSubmitDisabled}
          isLoading={isLoading}
          size="md"
        >
          Enviar
        </Button>
      </form>
    );
  }
);

InputBar.displayName = 'InputBar';
