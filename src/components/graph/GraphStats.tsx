'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { GraphStats as GraphStatsType, NodeType, NODE_COLORS } from '@/lib/types';

export interface GraphStatsProps extends HTMLAttributes<HTMLDivElement> {
  stats: GraphStatsType;
  compact?: boolean;
  showBreakdown?: boolean;
}

export const GraphStats = forwardRef<HTMLDivElement, GraphStatsProps>(
  ({ stats, compact = false, showBreakdown = false, className = '', ...props }, ref) => {
    if (compact) {
      return (
        <div
          ref={ref}
          className={`
            inline-flex items-center gap-2 px-3 py-1.5
            bg-white/90 backdrop-blur-sm rounded-lg shadow-sm
            border border-gray-200 text-sm
            ${className}
          `}
          {...props}
        >
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="4" />
            </svg>
            <span className="font-medium text-gray-700">{stats.totalNodes}</span>
            <span className="text-gray-500">nodes</span>
          </div>
          <div className="w-px h-4 bg-gray-300" />
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="font-medium text-gray-700">{stats.totalRelations}</span>
            <span className="text-gray-500">links</span>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={`
          bg-white rounded-lg shadow-sm border border-gray-200 p-4
          ${className}
        `}
        {...props}
      >
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Graph Statistics</h3>

        {/* Summary */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-blue-50 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.totalNodes}</div>
            <div className="text-xs text-blue-700">Nodes</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-gray-600">{stats.totalRelations}</div>
            <div className="text-xs text-gray-700">Relations</div>
          </div>
        </div>

        {/* Breakdown by type */}
        {showBreakdown && stats.nodesByType && Object.keys(stats.nodesByType).length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
              By Type
            </h4>
            <div className="space-y-1.5">
              {(Object.entries(stats.nodesByType) as [NodeType, number][])
                .sort(([, a], [, b]) => b - a)
                .map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: NODE_COLORS[type] }}
                      />
                      <span className="text-gray-700">{type}</span>
                    </div>
                    <span className="font-medium text-gray-900">{count}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

GraphStats.displayName = 'GraphStats';
