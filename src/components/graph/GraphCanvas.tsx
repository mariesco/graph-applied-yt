'use client';

import { useRef, useCallback, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { GraphCanvas as ReagraphCanvas, lightTheme, darkTheme } from 'reagraph';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ReagraphRef = any;
import { GraphNode, KnowledgeGraph, NodeType, NODE_COLORS } from '@/lib/types';

export interface GraphCanvasProps {
  graph: KnowledgeGraph;
  width?: number;
  height?: number;
  onNodeClick?: (node: GraphNode) => void;
  onNodeHover?: (node: GraphNode | null) => void;
  onBackgroundClick?: () => void;
  selectedNodeId?: string | null;
  highlightedNodeIds?: Set<string>;
  showLabels?: boolean;
  showLinkLabels?: boolean;
  nodeSize?: number;
  linkWidth?: number;
  enableZoom?: boolean;
  enablePan?: boolean;
  cooldownTicks?: number;
  warmupTicks?: number;
  enableAnimations?: boolean;
}

export interface GraphCanvasRef {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  centerGraph: () => void;
  focusOnNode: (nodeId: string) => void;
}

// Node type to color mapping
const getNodeColor = (type: NodeType): string => {
  return NODE_COLORS[type] || '#6B7280';
};

// Different node sizes based on type importance
const getNodeSize = (type: NodeType): number => {
  switch (type) {
    case 'Person':
      return 30;
    case 'Project':
      return 28;
    case 'Company':
      return 28;
    case 'Technology':
      return 24;
    case 'Location':
      return 24;
    case 'Event':
      return 26;
    case 'Preference':
      return 22;
    case 'Topic':
      return 24;
    default:
      return 22;
  }
};

// Convert domain types to reagraph format
function convertToReagraphData(graph: KnowledgeGraph, showLinkLabels: boolean) {
  const nodes = graph.nodes.map((node) => {
    const color = getNodeColor(node.type);
    return {
      id: node.id,
      label: node.name,
      fill: color,
      size: getNodeSize(node.type),
      data: {
        type: node.type,
        color,
      },
    };
  });

  const nodeIds = new Set(nodes.map((n) => n.id));

  const edges = graph.relations
    .filter((rel) => nodeIds.has(rel.source) && nodeIds.has(rel.target))
    .map((rel) => ({
      id: rel.id,
      source: rel.source,
      target: rel.target,
      // Only include label if showLinkLabels is true
      ...(showLinkLabels ? { label: rel.type.replace(/_/g, ' ') } : {}),
      size: 2,
    }));

  return { nodes, edges };
}

export const GraphCanvas = forwardRef<GraphCanvasRef, GraphCanvasProps>(
  (
    {
      graph,
      width,
      height,
      onNodeClick,
      selectedNodeId,
      highlightedNodeIds,
      showLabels = true,
      showLinkLabels = false,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const graphRef = useRef<ReagraphRef | null>(null);
    const [dimensions, setDimensions] = useState({ width: 400, height: 300 });

    // Update dimensions with debounce for stability
    useEffect(() => {
      let timeoutId: NodeJS.Timeout | null = null;

      const updateDimensions = () => {
        if (containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          const newWidth = width ?? Math.max(rect.width, 400);
          const newHeight = height ?? Math.max(rect.height, 300);
          if (newWidth > 0 && newHeight > 0) {
            setDimensions({ width: newWidth, height: newHeight });
          }
        }
      };

      // Initial update with slight delay to ensure DOM is ready
      timeoutId = setTimeout(updateDimensions, 100);

      const resizeObserver = new ResizeObserver(() => {
        // Debounce resize updates
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(updateDimensions, 50);
      });

      if (containerRef.current) {
        resizeObserver.observe(containerRef.current);
      }

      return () => {
        if (timeoutId) clearTimeout(timeoutId);
        resizeObserver.disconnect();
      };
    }, [width, height]);

    // Convert graph data
    const { nodes, edges } = convertToReagraphData(graph, showLinkLabels);

    // Build selections array for reagraph
    const selections = selectedNodeId ? [selectedNodeId] : [];
    const actives = highlightedNodeIds ? Array.from(highlightedNodeIds) : [];

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        graphRef.current?.zoomIn?.();
      },
      zoomOut: () => {
        graphRef.current?.zoomOut?.();
      },
      resetZoom: () => {
        graphRef.current?.fitNodesInView?.();
      },
      centerGraph: () => {
        graphRef.current?.centerGraph?.();
      },
      focusOnNode: (nodeId: string) => {
        graphRef.current?.fitNodesInView?.([nodeId]);
      },
    }));

    // Node click handler
    const handleNodeClick = useCallback(
      (node: { id: string }) => {
        if (onNodeClick) {
          const graphNode = graph.nodes.find((n) => n.id === node.id);
          if (graphNode) {
            onNodeClick(graphNode);
          }
        }
      },
      [onNodeClick, graph.nodes]
    );

    // Don't render anything if no nodes
    if (graph.nodes.length === 0) {
      return (
        <div
          ref={containerRef}
          className="flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg w-full h-full min-h-[200px]"
        >
          <div className="text-center text-gray-500 dark:text-gray-400">
            <svg
              className="w-12 h-12 mx-auto mb-2 text-gray-400 dark:text-gray-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              />
            </svg>
            <p className="text-sm font-medium">No graph data</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Start a conversation to build the knowledge graph
            </p>
          </div>
        </div>
      );
    }

    // Detect dark mode
    const isDarkMode = typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches;

    // Use built-in themes from reagraph
    const theme = isDarkMode ? darkTheme : lightTheme;

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full min-h-[300px]"
        style={{
          width: width ?? '100%',
          height: height ?? '100%',
          minWidth: 300,
          minHeight: 300,
        }}
      >
        {dimensions.width > 0 && dimensions.height > 0 && (
          <ReagraphCanvas
            ref={graphRef}
            nodes={nodes}
            edges={edges}
            selections={selections}
            actives={actives}
            theme={theme}
            labelType={showLabels ? 'all' : 'none'}
            edgeLabelPosition="above"
            layoutType="forceDirected2d"
            sizingType="attribute"
            sizingAttribute="size"
            draggable
            animated
            onNodeClick={(node) => handleNodeClick(node)}
            cameraMode="pan"
          />
        )}
      </div>
    );
  }
);

GraphCanvas.displayName = 'GraphCanvas';
