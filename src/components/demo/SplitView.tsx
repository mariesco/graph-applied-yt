'use client';

import {
  forwardRef,
  useState,
  useRef,
  useCallback,
  useEffect,
  type HTMLAttributes,
  type ReactNode,
  type MouseEvent as ReactMouseEvent,
} from 'react';

export interface SplitViewProps extends HTMLAttributes<HTMLDivElement> {
  leftPanel: ReactNode;
  centerPanel: ReactNode;
  rightPanel: ReactNode;
  leftTitle?: string;
  centerTitle?: string;
  rightTitle?: string;
  initialLeftWidth?: number;
  initialRightWidth?: number;
  minPanelWidth?: number;
  resizable?: boolean;
  showDividers?: boolean;
}

interface DividerProps {
  position: 'left' | 'right';
  onMouseDown: (e: ReactMouseEvent) => void;
  visible: boolean;
}

const Divider = ({ position, onMouseDown, visible }: DividerProps) => {
  if (!visible) return null;

  return (
    <div
      className={`
        w-1 bg-gray-200 dark:bg-gray-700 hover:bg-blue-400 cursor-col-resize
        transition-colors duration-150 flex-shrink-0
        relative group
      `}
      onMouseDown={onMouseDown}
      data-divider={position}
    >
      <div
        className="
          absolute inset-y-0 -left-1 -right-1
          group-hover:bg-blue-400/20
        "
      />
    </div>
  );
};

export const SplitView = forwardRef<HTMLDivElement, SplitViewProps>(
  (
    {
      leftPanel,
      centerPanel,
      rightPanel,
      leftTitle,
      centerTitle,
      rightTitle,
      initialLeftWidth = 30,
      initialRightWidth = 30,
      minPanelWidth = 15,
      resizable = true,
      showDividers = true,
      className = '',
      ...props
    },
    ref
  ) => {
    const [leftWidth, setLeftWidth] = useState(initialLeftWidth);
    const [rightWidth, setRightWidth] = useState(initialRightWidth);
    const [isDragging, setIsDragging] = useState<'left' | 'right' | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const centerWidth = 100 - leftWidth - rightWidth;

    const handleMouseDown = useCallback(
      (divider: 'left' | 'right') => (e: ReactMouseEvent) => {
        if (!resizable) return;
        e.preventDefault();
        setIsDragging(divider);
      },
      [resizable]
    );

    const handleMouseMove = useCallback(
      (e: globalThis.MouseEvent) => {
        if (!isDragging || !containerRef.current) return;

        const containerRect = containerRef.current.getBoundingClientRect();
        const containerWidth = containerRect.width;
        const mouseX = e.clientX - containerRect.left;
        const percentage = (mouseX / containerWidth) * 100;

        if (isDragging === 'left') {
          const newLeftWidth = Math.max(
            minPanelWidth,
            Math.min(percentage, 100 - rightWidth - minPanelWidth)
          );
          setLeftWidth(newLeftWidth);
        } else if (isDragging === 'right') {
          const newRightWidth = Math.max(
            minPanelWidth,
            Math.min(100 - percentage, 100 - leftWidth - minPanelWidth)
          );
          setRightWidth(newRightWidth);
        }
      },
      [isDragging, leftWidth, rightWidth, minPanelWidth]
    );

    const handleMouseUp = useCallback(() => {
      setIsDragging(null);
    }, []);

    useEffect(() => {
      if (isDragging) {
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
      }

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }, [isDragging, handleMouseMove, handleMouseUp]);

    return (
      <div
        ref={(node) => {
          containerRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        className={`flex h-full w-full overflow-hidden ${className}`}
        {...props}
      >
        {/* Left Panel */}
        <div
          className="flex flex-col h-full overflow-hidden"
          style={{ width: `${leftWidth}%` }}
        >
          {leftTitle && (
            <div className="px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              {leftTitle}
            </div>
          )}
          <div className="flex-1 overflow-hidden min-h-0">{leftPanel}</div>
        </div>

        <Divider
          position="left"
          onMouseDown={handleMouseDown('left')}
          visible={showDividers && resizable}
        />

        {/* Center Panel */}
        <div
          className="flex flex-col h-full overflow-hidden"
          style={{ width: `${centerWidth}%` }}
        >
          {centerTitle && (
            <div className="px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              {centerTitle}
            </div>
          )}
          <div className="flex-1 overflow-hidden min-h-0">{centerPanel}</div>
        </div>

        <Divider
          position="right"
          onMouseDown={handleMouseDown('right')}
          visible={showDividers && resizable}
        />

        {/* Right Panel */}
        <div
          className="flex flex-col h-full overflow-hidden"
          style={{ width: `${rightWidth}%` }}
        >
          {rightTitle && (
            <div className="px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              {rightTitle}
            </div>
          )}
          <div className="flex-1 overflow-hidden min-h-0">{rightPanel}</div>
        </div>
      </div>
    );
  }
);

SplitView.displayName = 'SplitView';
