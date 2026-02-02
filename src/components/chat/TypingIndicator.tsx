'use client';

import { forwardRef, type HTMLAttributes } from 'react';

export interface TypingIndicatorProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
}

export const TypingIndicator = forwardRef<HTMLDivElement, TypingIndicatorProps>(
  ({ label = 'Asistente está escribiendo', className = '', ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`flex items-center gap-2 px-4 py-2 ${className}`}
        {...props}
      >
        <div className="flex items-center gap-1 bg-gray-100 rounded-full px-3 py-2">
          <span
            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
            style={{ animationDelay: '0ms' }}
          />
          <span
            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
            style={{ animationDelay: '150ms' }}
          />
          <span
            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
            style={{ animationDelay: '300ms' }}
          />
        </div>
        <span className="text-xs text-gray-500">{label}</span>
      </div>
    );
  }
);

TypingIndicator.displayName = 'TypingIndicator';
