'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { GraphNode, NODE_COLORS } from '@/lib/types';

export interface NodeDetailsProps extends HTMLAttributes<HTMLDivElement> {
  node: GraphNode;
  isSelected?: boolean;
  onClose?: () => void;
  showProperties?: boolean;
}

export const NodeDetails = forwardRef<HTMLDivElement, NodeDetailsProps>(
  ({ node, isSelected = false, onClose, showProperties = true, className = '', ...props }, ref) => {
    const color = NODE_COLORS[node.type];

    // Format property value for display
    const formatValue = (value: unknown): string => {
      if (value === null || value === undefined) return 'N/A';
      if (typeof value === 'boolean') return value ? 'Yes' : 'No';
      if (typeof value === 'object') return JSON.stringify(value);
      return String(value);
    };

    // Filter out internal properties
    const displayProperties = Object.entries(node.properties || {}).filter(
      ([key]) => !['id', 'name', 'type', 'x', 'y', 'vx', 'vy', 'index'].includes(key)
    );

    return (
      <div
        ref={ref}
        className={`
          bg-white rounded-lg shadow-lg border border-gray-200
          overflow-hidden
          ${isSelected ? 'ring-2' : ''}
          ${className}
        `}
        style={isSelected ? { '--tw-ring-color': color } as React.CSSProperties : undefined}
        {...props}
      >
        {/* Header */}
        <div
          className="px-4 py-3 flex items-center justify-between"
          style={{ backgroundColor: `${color}15` }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-4 h-4 rounded-full shadow-sm"
              style={{ backgroundColor: color }}
            />
            <span className="font-semibold text-gray-900">{node.name}</span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              title="Close"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Content */}
        <div className="px-4 py-3">
          {/* Type badge */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs text-gray-500 uppercase tracking-wide">Type</span>
            <span
              className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium text-white"
              style={{ backgroundColor: color }}
            >
              {node.type}
            </span>
          </div>

          {/* ID */}
          <div className="mb-3">
            <span className="text-xs text-gray-500 uppercase tracking-wide block">ID</span>
            <code className="text-xs text-gray-700 bg-gray-100 px-1.5 py-0.5 rounded font-mono">
              {node.id}
            </code>
          </div>

          {/* Properties */}
          {showProperties && displayProperties.length > 0 && (
            <div>
              <span className="text-xs text-gray-500 uppercase tracking-wide block mb-2">
                Properties
              </span>
              <div className="space-y-1.5">
                {displayProperties.map(([key, value]) => (
                  <div key={key} className="flex items-start justify-between text-sm gap-2">
                    <span className="text-gray-600 capitalize">{key.replace(/_/g, ' ')}</span>
                    <span className="text-gray-900 font-medium text-right truncate max-w-[150px]" title={formatValue(value)}>
                      {formatValue(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty state for properties */}
          {showProperties && displayProperties.length === 0 && (
            <div className="text-xs text-gray-400 italic">No additional properties</div>
          )}
        </div>

        {/* Footer hint */}
        {isSelected && (
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
            <span className="text-xs text-gray-500">
              Click background to deselect
            </span>
          </div>
        )}
      </div>
    );
  }
);

NodeDetails.displayName = 'NodeDetails';
