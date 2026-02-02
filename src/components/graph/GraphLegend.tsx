'use client';

import { forwardRef, useState, type HTMLAttributes } from 'react';
import { NodeType, NODE_COLORS } from '@/lib/types';

export interface GraphLegendProps extends HTMLAttributes<HTMLDivElement> {
  nodeTypes?: NodeType[];
  showAll?: boolean;
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

const ALL_NODE_TYPES: NodeType[] = [
  'Person',
  'Project',
  'Company',
  'Technology',
  'Location',
  'Preference',
  'Event',
  'Topic',
];

export const GraphLegend = forwardRef<HTMLDivElement, GraphLegendProps>(
  (
    {
      nodeTypes,
      showAll = false,
      collapsible = true,
      defaultExpanded = false,
      className = '',
      ...props
    },
    ref
  ) => {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded);

    // Determine which node types to show
    const typesToShow = showAll ? ALL_NODE_TYPES : nodeTypes || ALL_NODE_TYPES;

    // If collapsible and collapsed, show compact view
    if (collapsible && !isExpanded) {
      return (
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          onClick={() => setIsExpanded(true)}
          className={`
            inline-flex items-center gap-2 px-3 py-1.5
            bg-white/90 backdrop-blur-sm rounded-lg shadow-sm
            border border-gray-200 text-sm
            hover:bg-white transition-colors
            ${className}
          `}
          title="Show legend"
        >
          <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
          <span className="text-gray-600">Legend</span>
        </button>
      );
    }

    return (
      <div
        ref={ref}
        className={`
          bg-white/95 backdrop-blur-sm rounded-lg shadow-sm
          border border-gray-200 overflow-hidden
          ${className}
        `}
        {...props}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
          <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
            Legend
          </span>
          {collapsible && (
            <button
              onClick={() => setIsExpanded(false)}
              className="p-1 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              title="Collapse legend"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Node types */}
        <div className="p-2 grid grid-cols-2 gap-x-4 gap-y-1">
          {typesToShow.map((type) => (
            <div key={type} className="flex items-center gap-2 py-0.5">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: NODE_COLORS[type] }}
              />
              <span className="text-xs text-gray-700">{type}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
);

GraphLegend.displayName = 'GraphLegend';
