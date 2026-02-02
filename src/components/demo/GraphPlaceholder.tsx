'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Badge } from '@/components/ui';
import { NODE_COLORS, type GraphStats, type NodeType } from '@/lib/types';

export interface GraphPlaceholderProps extends HTMLAttributes<HTMLDivElement> {
  stats?: GraphStats;
  isLoading?: boolean;
  error?: string | null;
}

const NODE_TYPE_LABELS: Record<NodeType, string> = {
  Person: 'Persons',
  Project: 'Projects',
  Company: 'Companies',
  Technology: 'Technologies',
  Location: 'Locations',
  Preference: 'Preferences',
  Event: 'Events',
  Topic: 'Topics',
};

export const GraphPlaceholder = forwardRef<HTMLDivElement, GraphPlaceholderProps>(
  ({ stats, isLoading = false, error = null, className = '', ...props }, ref) => {
    const hasData = stats && (stats.totalNodes > 0 || stats.totalRelations > 0);

    return (
      <div
        ref={ref}
        className={`
          flex flex-col h-full
          bg-gray-50 rounded-lg border border-gray-200
          ${className}
        `}
        {...props}
      >
        {/* Header with Stats */}
        <div className="px-4 py-3 border-b border-gray-200 bg-white rounded-t-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              📊 Knowledge Graph
            </h3>
            {stats && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>{stats.totalNodes} nodes</span>
                <span>•</span>
                <span>{stats.totalRelations} relations</span>
              </div>
            )}
          </div>
        </div>

        {/* Graph Area */}
        <div className="flex-1 flex items-center justify-center p-4">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
              <p className="text-sm text-gray-500">Loading graph...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="text-3xl">⚠️</div>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          ) : hasData ? (
            <div className="flex flex-col items-center gap-4 w-full">
              {/* Visual placeholder for graph */}
              <div className="relative w-48 h-48">
                {/* Center node */}
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full flex items-center justify-center text-white text-xs font-medium shadow-lg"
                  style={{ backgroundColor: NODE_COLORS.Person }}
                >
                  User
                </div>
                {/* Orbiting nodes */}
                {Object.entries(stats.nodesByType || {})
                  .filter(([, count]) => count && count > 0)
                  .slice(0, 6)
                  .map(([type, count], index, arr) => {
                    const angle = (index / arr.length) * 2 * Math.PI - Math.PI / 2;
                    const radius = 70;
                    const x = Math.cos(angle) * radius;
                    const y = Math.sin(angle) * radius;
                    const nodeType = type as NodeType;

                    return (
                      <div
                        key={type}
                        className="absolute w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-medium shadow-md transition-all duration-500"
                        style={{
                          backgroundColor: NODE_COLORS[nodeType],
                          left: `calc(50% + ${x}px - 20px)`,
                          top: `calc(50% + ${y}px - 20px)`,
                        }}
                      >
                        {count}
                      </div>
                    );
                  })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                {Object.entries(stats.nodesByType || {})
                  .filter(([, count]) => count && count > 0)
                  .map(([type, count]) => (
                    <Badge
                      key={type}
                      variant="default"
                      size="sm"
                      className="text-xs"
                      style={{
                        backgroundColor: `${NODE_COLORS[type as NodeType]}20`,
                        color: NODE_COLORS[type as NodeType],
                        borderColor: NODE_COLORS[type as NodeType],
                      }}
                    >
                      {NODE_TYPE_LABELS[type as NodeType]}: {count}
                    </Badge>
                  ))}
              </div>

              <p className="text-xs text-gray-400 mt-2">
                Full graph visualization coming soon
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="text-4xl opacity-50">🕸️</div>
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Knowledge Graph Empty
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Start the simulation to build the graph
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {hasData && (
          <div className="px-4 py-2 border-t border-gray-200 bg-white rounded-b-lg">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Real-time updates</span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                Active
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }
);

GraphPlaceholder.displayName = 'GraphPlaceholder';
