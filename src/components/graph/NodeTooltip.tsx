'use client';

import { forwardRef, useMemo, type HTMLAttributes } from 'react';
import { GraphNode, NODE_COLORS } from '@/lib/types';
import { Badge } from '@/components/ui';

export interface NodeTooltipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  node: GraphNode | null;
  position?: { x: number; y: number };
  visible?: boolean;
  showProperties?: boolean;
  maxProperties?: number;
  offset?: { x: number; y: number };
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
}

// Format property value for display
function formatPropertyValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '-';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'number') {
    return value.toLocaleString();
  }
  if (value instanceof Date) {
    return value.toLocaleDateString();
  }
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

// Get property label from key
function formatPropertyKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const NodeTooltip = forwardRef<HTMLDivElement, NodeTooltipProps>(
  (
    {
      node,
      position,
      visible = true,
      showProperties = true,
      maxProperties = 5,
      offset = { x: 10, y: 10 },
      placement = 'auto',
      className = '',
      style,
      ...props
    },
    ref
  ) => {
    // Filter out internal properties
    const displayProperties = useMemo(() => {
      if (!node || !showProperties) return [];

      const excludeKeys = ['id', 'type', 'name', 'x', 'y', 'vx', 'vy', 'fx', 'fy', 'index', 'color', 'val'];
      return Object.entries(node.properties)
        .filter(([key]) => !excludeKeys.includes(key))
        .slice(0, maxProperties);
    }, [node, showProperties, maxProperties]);

    // Don't render if not visible or no node
    if (!visible || !node) {
      return null;
    }

    // Calculate position styles
    const positionStyle: React.CSSProperties = position
      ? {
          position: 'fixed',
          left: position.x + offset.x,
          top: position.y + offset.y,
          zIndex: 50,
        }
      : {};

    // Adjust placement if specified
    if (position && placement !== 'auto') {
      switch (placement) {
        case 'top':
          positionStyle.top = position.y - offset.y;
          positionStyle.transform = 'translateY(-100%)';
          break;
        case 'bottom':
          positionStyle.top = position.y + offset.y;
          break;
        case 'left':
          positionStyle.left = position.x - offset.x;
          positionStyle.transform = 'translateX(-100%)';
          break;
        case 'right':
          positionStyle.left = position.x + offset.x;
          break;
      }
    }

    const nodeColor = NODE_COLORS[node.type] || '#6B7280';

    return (
      <div
        ref={ref}
        className={`
          bg-white/95 backdrop-blur-sm rounded-lg shadow-lg
          border border-gray-200 overflow-hidden
          min-w-[180px] max-w-[280px]
          animate-in fade-in duration-150
          ${className}
        `}
        style={{
          ...positionStyle,
          ...style,
        }}
        role="tooltip"
        {...props}
      >
        {/* Header with node name and type */}
        <div
          className="px-3 py-2 border-b border-gray-100"
          style={{ borderLeftWidth: 3, borderLeftColor: nodeColor }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: nodeColor }}
            />
            <span className="font-medium text-gray-900 text-sm truncate">
              {node.name}
            </span>
          </div>
          <Badge
            variant="default"
            size="sm"
            className="mt-1.5"
            style={{
              backgroundColor: `${nodeColor}15`,
              color: nodeColor,
              borderColor: `${nodeColor}30`,
            }}
          >
            {node.type}
          </Badge>
        </div>

        {/* Properties */}
        {displayProperties.length > 0 && (
          <div className="px-3 py-2 space-y-1.5">
            {displayProperties.map(([key, value]) => (
              <div key={key} className="text-xs">
                <span className="text-gray-500">{formatPropertyKey(key)}:</span>{' '}
                <span className="text-gray-700 font-medium">
                  {formatPropertyValue(value)}
                </span>
              </div>
            ))}
            {Object.keys(node.properties).length > maxProperties && (
              <div className="text-xs text-gray-400 italic">
                +{Object.keys(node.properties).length - maxProperties} more
              </div>
            )}
          </div>
        )}

        {/* Node ID (small, muted) */}
        <div className="px-3 py-1.5 bg-gray-50 border-t border-gray-100">
          <span className="text-[10px] text-gray-400 font-mono truncate block">
            ID: {node.id}
          </span>
        </div>
      </div>
    );
  }
);

NodeTooltip.displayName = 'NodeTooltip';

// Convenience hook for managing tooltip state
export interface UseNodeTooltipOptions {
  showDelay?: number;
  hideDelay?: number;
}

export function useNodeTooltip(options: UseNodeTooltipOptions = {}) {
  const { showDelay = 200, hideDelay = 100 } = options;

  // Track timeout IDs
  let showTimeoutId: NodeJS.Timeout | null = null;
  let hideTimeoutId: NodeJS.Timeout | null = null;

  return {
    showDelay,
    hideDelay,
    clearTimeouts: () => {
      if (showTimeoutId) clearTimeout(showTimeoutId);
      if (hideTimeoutId) clearTimeout(hideTimeoutId);
    },
    scheduleShow: (callback: () => void) => {
      if (hideTimeoutId) clearTimeout(hideTimeoutId);
      showTimeoutId = setTimeout(callback, showDelay);
    },
    scheduleHide: (callback: () => void) => {
      if (showTimeoutId) clearTimeout(showTimeoutId);
      hideTimeoutId = setTimeout(callback, hideDelay);
    },
  };
}
