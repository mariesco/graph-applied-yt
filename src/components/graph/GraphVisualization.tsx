'use client';

import { useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import dynamic from 'next/dynamic';
import type { GraphCanvasRef } from './GraphCanvas';
import { GraphControls } from './GraphControls';
import { GraphStats } from './GraphStats';
import { NodeDetails } from './NodeDetails';
import { GraphLegend } from './GraphLegend';
import { GraphNode, KnowledgeGraph, GraphStats as GraphStatsType, NodeType } from '@/lib/types';

// Dynamically import GraphCanvas with SSR disabled to avoid window reference errors
// react-force-graph-2d requires browser APIs (window, canvas) that don't exist during SSR
const GraphCanvas = dynamic(
  () => import('./GraphCanvas').then((mod) => mod.GraphCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg h-full w-full min-h-[200px]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Loading graph...</span>
        </div>
      </div>
    ),
  }
);

export interface GraphVisualizationProps {
  graph: KnowledgeGraph;
  stats?: GraphStatsType;
  width?: number;
  height?: number;
  onNodeSelect?: (node: GraphNode | null) => void;
  selectedNode?: GraphNode | null;
  showControls?: boolean;
  showStats?: boolean;
  showLegend?: boolean;
  showNodeDetails?: boolean;
  controlsPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  isLoading?: boolean;
  className?: string;
}

export interface GraphVisualizationRef {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  centerGraph: () => void;
  focusOnNode: (nodeId: string) => void;
}

export const GraphVisualization = forwardRef<GraphVisualizationRef, GraphVisualizationProps>(
  (
    {
      graph,
      stats,
      width,
      height,
      onNodeSelect,
      selectedNode,
      showControls = true,
      showStats = true,
      showLegend = true,
      showNodeDetails = true,
      controlsPosition = 'top-right',
      isLoading = false,
      className = '',
    },
    ref
  ) => {
    const canvasRef = useRef<GraphCanvasRef>(null);
    const [showLabels, setShowLabels] = useState(true);
    const [showLinkLabels, setShowLinkLabels] = useState(false);
    const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
    const [internalSelectedNode, setInternalSelectedNode] = useState<GraphNode | null>(null);

    // Use external selected node if provided, otherwise use internal state
    const currentSelectedNode = selectedNode !== undefined ? selectedNode : internalSelectedNode;

    // Handle node click
    const handleNodeClick = useCallback(
      (node: GraphNode) => {
        if (onNodeSelect) {
          onNodeSelect(node);
        } else {
          setInternalSelectedNode((prev) => (prev?.id === node.id ? null : node));
        }
      },
      [onNodeSelect]
    );

    // Handle background click (deselect)
    const handleBackgroundClick = useCallback(() => {
      if (onNodeSelect) {
        onNodeSelect(null);
      } else {
        setInternalSelectedNode(null);
      }
    }, [onNodeSelect]);

    // Handle node hover
    const handleNodeHover = useCallback((node: GraphNode | null) => {
      setHoveredNode(node);
    }, []);

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      zoomIn: () => canvasRef.current?.zoomIn(),
      zoomOut: () => canvasRef.current?.zoomOut(),
      resetZoom: () => canvasRef.current?.resetZoom(),
      centerGraph: () => canvasRef.current?.centerGraph(),
      focusOnNode: (nodeId: string) => canvasRef.current?.focusOnNode(nodeId),
    }));

    // Get controls position classes
    const controlsPositionClasses: Record<string, string> = {
      'top-left': 'top-3 left-3',
      'top-right': 'top-3 right-3',
      'bottom-left': 'bottom-3 left-3',
      'bottom-right': 'bottom-3 right-3',
    };

    // Calculate computed stats if not provided
    const computedStats: GraphStatsType = stats || {
      totalNodes: graph.nodes.length,
      totalRelations: graph.relations.length,
      nodesByType: graph.nodes.reduce(
        (acc, node) => {
          acc[node.type] = (acc[node.type] || 0) + 1;
          return acc;
        },
        {} as Partial<Record<NodeType, number>>
      ),
      relationsByType: {},
    };

    // Get highlighted node IDs (connected to selected node)
    const highlightedNodeIds = new Set<string>();
    if (currentSelectedNode) {
      highlightedNodeIds.add(currentSelectedNode.id);
      graph.relations.forEach((rel) => {
        if (rel.source === currentSelectedNode.id) {
          highlightedNodeIds.add(rel.target);
        }
        if (rel.target === currentSelectedNode.id) {
          highlightedNodeIds.add(rel.source);
        }
      });
    }

    return (
      <div className={`relative bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden ${className}`}>
        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-white/70 dark:bg-gray-900/70 z-20 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Loading graph...</span>
            </div>
          </div>
        )}

        {/* Graph Canvas */}
        <GraphCanvas
          ref={canvasRef}
          graph={graph}
          width={width}
          height={height}
          onNodeClick={handleNodeClick}
          onNodeHover={handleNodeHover}
          onBackgroundClick={handleBackgroundClick}
          selectedNodeId={currentSelectedNode?.id}
          highlightedNodeIds={highlightedNodeIds}
          showLabels={showLabels}
          showLinkLabels={showLinkLabels}
        />

        {/* Controls */}
        {showControls && (
          <div className={`absolute ${controlsPositionClasses[controlsPosition]} z-10`}>
            <GraphControls
              onZoomIn={() => canvasRef.current?.zoomIn()}
              onZoomOut={() => canvasRef.current?.zoomOut()}
              onResetZoom={() => canvasRef.current?.resetZoom()}
              onCenter={() => canvasRef.current?.centerGraph()}
              showLabels={showLabels}
              onToggleLabels={() => setShowLabels((prev) => !prev)}
              showLinkLabels={showLinkLabels}
              onToggleLinkLabels={() => setShowLinkLabels((prev) => !prev)}
            />
          </div>
        )}

        {/* Stats badge */}
        {showStats && (
          <div className="absolute top-3 left-3 z-10">
            <GraphStats stats={computedStats} compact />
          </div>
        )}

        {/* Legend */}
        {showLegend && graph.nodes.length > 0 && (
          <div className="absolute bottom-3 left-3 z-10">
            <GraphLegend nodeTypes={Object.keys(computedStats.nodesByType || {}) as NodeType[]} />
          </div>
        )}

        {/* Node details panel */}
        {showNodeDetails && (currentSelectedNode || hoveredNode) && (
          <div className="absolute bottom-3 right-3 z-10 max-w-xs">
            <NodeDetails
              node={currentSelectedNode || hoveredNode!}
              isSelected={!!currentSelectedNode}
              onClose={() => {
                if (currentSelectedNode) {
                  handleBackgroundClick();
                }
              }}
            />
          </div>
        )}
      </div>
    );
  }
);

GraphVisualization.displayName = 'GraphVisualization';
