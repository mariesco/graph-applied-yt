'use client';

import { forwardRef, useEffect, useRef, type HTMLAttributes } from 'react';

export interface StreamingMessageProps extends HTMLAttributes<HTMLDivElement> {
  /** The text content to display (updates as streaming progresses) */
  content: string;
  /** Whether the message is still streaming */
  isStreaming?: boolean;
  /** Whether to show a cursor at the end while streaming */
  showCursor?: boolean;
  /** Cursor blink speed in ms */
  cursorBlinkSpeed?: number;
  /** Callback when streaming display is complete (content fully rendered) */
  onDisplayComplete?: () => void;
}

/**
 * StreamingMessage - Displays text with streaming support
 *
 * This component handles displaying text that arrives token-by-token from
 * a streaming LLM response. It shows a blinking cursor while streaming
 * and handles smooth scrolling as content grows.
 *
 * @example
 * ```tsx
 * // In a streaming chat context:
 * const [streamedText, setStreamedText] = useState('');
 *
 * // Update streamedText as tokens arrive
 * <StreamingMessage
 *   content={streamedText}
 *   isStreaming={isLoading}
 *   showCursor
 * />
 * ```
 */
export const StreamingMessage = forwardRef<HTMLDivElement, StreamingMessageProps>(
  (
    {
      content,
      isStreaming = false,
      showCursor = true,
      cursorBlinkSpeed = 530,
      onDisplayComplete,
      className = '',
      ...props
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const prevContentLengthRef = useRef(0);

    // Scroll into view when content updates
    useEffect(() => {
      if (content.length > prevContentLengthRef.current && containerRef.current) {
        // Only scroll if content is growing (streaming)
        containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
      prevContentLengthRef.current = content.length;
    }, [content]);

    // Notify when streaming completes
    useEffect(() => {
      if (!isStreaming && content.length > 0 && onDisplayComplete) {
        onDisplayComplete();
      }
    }, [isStreaming, content.length, onDisplayComplete]);

    // Combine refs if external ref is provided
    const setRefs = (element: HTMLDivElement | null) => {
      containerRef.current = element;
      if (typeof ref === 'function') {
        ref(element);
      } else if (ref) {
        ref.current = element;
      }
    };

    return (
      <div
        ref={setRefs}
        className={`relative ${className}`}
        {...props}
      >
        {/* Text content */}
        <span className="whitespace-pre-wrap break-words">{content}</span>

        {/* Blinking cursor */}
        {isStreaming && showCursor && (
          <span
            className="inline-block w-0.5 h-4 bg-gray-600 ml-0.5 align-middle"
            style={{
              animation: `blink ${cursorBlinkSpeed}ms step-end infinite`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Cursor animation keyframes */}
        {isStreaming && showCursor && (
          <style jsx>{`
            @keyframes blink {
              0%, 100% { opacity: 1; }
              50% { opacity: 0; }
            }
          `}</style>
        )}
      </div>
    );
  }
);

StreamingMessage.displayName = 'StreamingMessage';
