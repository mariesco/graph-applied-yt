'use client';

import { useRef, useCallback, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import ForceGraph2D, { ForceGraphMethods, NodeObject, LinkObject } from 'react-force-graph-2d';
import { GraphNode, KnowledgeGraph, NodeType, NODE_COLORS } from '@/lib/types';

// Types for react-force-graph
interface GraphNodeObject extends NodeObject {
  id: string;
  name: string;
  type: NodeType;
  properties: Record<string, unknown>;
  color: string;
  val: number;
}

interface GraphLinkObject extends LinkObject {
  id: string;
  source: string | GraphNodeObject;
  target: string | GraphNodeObject;
  type: string;
  properties: Record<string, unknown>;
  color: string;
}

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
}

export interface GraphCanvasRef {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  centerGraph: () => void;
  focusOnNode: (nodeId: string) => void;
}

// Convert domain types to force-graph format
function convertToGraphData(graph: KnowledgeGraph): {
  nodes: GraphNodeObject[];
  links: GraphLinkObject[];
} {
  const nodes: GraphNodeObject[] = graph.nodes.map((node) => ({
    id: node.id,
    name: node.name,
    type: node.type,
    properties: node.properties,
    color: NODE_COLORS[node.type] || '#6B7280',
    val: getNodeValue(node.type),
    x: node.x,
    y: node.y,
  }));

  const nodeIds = new Set(nodes.map((n) => n.id));

  const links: GraphLinkObject[] = graph.relations
    .filter((rel) => nodeIds.has(rel.source) && nodeIds.has(rel.target))
    .map((rel) => ({
      id: rel.id,
      source: rel.source,
      target: rel.target,
      type: rel.type,
      properties: rel.properties,
      color: '#9CA3AF',
    }));

  return { nodes, links };
}

// Different node sizes based on type importance
function getNodeValue(type: NodeType): number {
  switch (type) {
    case 'Person':
      return 8;
    case 'Project':
      return 6;
    case 'Company':
      return 6;
    case 'Technology':
      return 4;
    case 'Location':
      return 4;
    case 'Event':
      return 5;
    case 'Preference':
      return 3;
    case 'Topic':
      return 4;
    default:
      return 4;
  }
}

export const GraphCanvas = forwardRef<GraphCanvasRef, GraphCanvasProps>(
  (
    {
      graph,
      width,
      height,
      onNodeClick,
      onNodeHover,
      onBackgroundClick,
      selectedNodeId,
      highlightedNodeIds,
      showLabels = true,
      showLinkLabels = false,
      nodeSize = 1,
      linkWidth = 1,
      enableZoom = true,
      enablePan = true,
      cooldownTicks = 100,
      warmupTicks = 50,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const fgRef = useRef<ForceGraphMethods | undefined>(undefined);

    // Track auto-detected dimensions (only used when width/height not provided)
    const [autoDetectedSize, setAutoDetectedSize] = useState({ width: 600, height: 400 });

    // Final dimensions: use props if provided, otherwise auto-detected
    const dimensions = {
      width: width ?? autoDetectedSize.width,
      height: height ?? autoDetectedSize.height,
    };

    // Listen for resize events to auto-detect dimensions (only when not using fixed dimensions)
    useEffect(() => {
      // Skip if fixed dimensions are provided
      if (width !== undefined && height !== undefined) {
        return;
      }

      const updateDimensions = () => {
        if (containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          const newWidth = rect.width || 600;
          const newHeight = rect.height || 400;
          setAutoDetectedSize((prev) => {
            if (prev.width === newWidth && prev.height === newHeight) return prev;
            return { width: newWidth, height: newHeight };
          });
        }
      };

      // Defer initial measurement to next frame
      const rafId = requestAnimationFrame(updateDimensions);
      window.addEventListener('resize', updateDimensions);
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', updateDimensions);
      };
    }, [width, height]);

    // Convert graph data
    const graphData = convertToGraphData(graph);

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        if (fgRef.current) {
          const currentZoom = fgRef.current.zoom();
          fgRef.current.zoom(currentZoom * 1.5, 400);
        }
      },
      zoomOut: () => {
        if (fgRef.current) {
          const currentZoom = fgRef.current.zoom();
          fgRef.current.zoom(currentZoom / 1.5, 400);
        }
      },
      resetZoom: () => {
        if (fgRef.current) {
          fgRef.current.zoomToFit(400, 50);
        }
      },
      centerGraph: () => {
        if (fgRef.current) {
          fgRef.current.centerAt(0, 0, 400);
          fgRef.current.zoomToFit(400, 50);
        }
      },
      focusOnNode: (nodeId: string) => {
        if (fgRef.current) {
          const node = graphData.nodes.find((n) => n.id === nodeId);
          if (node && typeof node.x === 'number' && typeof node.y === 'number') {
            fgRef.current.centerAt(node.x, node.y, 400);
            fgRef.current.zoom(2, 400);
          }
        }
      },
    }));

    // Node click handler
    const handleNodeClick = useCallback(
      (node: NodeObject) => {
        if (onNodeClick) {
          const graphNode = graph.nodes.find((n) => n.id === node.id);
          if (graphNode) {
            onNodeClick(graphNode);
          }
        }
      },
      [onNodeClick, graph.nodes]
    );

    // Node hover handler
    const handleNodeHover = useCallback(
      (node: NodeObject | null) => {
        if (onNodeHover) {
          if (node) {
            const graphNode = graph.nodes.find((n) => n.id === node.id);
            onNodeHover(graphNode || null);
          } else {
            onNodeHover(null);
          }
        }
      },
      [onNodeHover, graph.nodes]
    );

    // Background click handler
    const handleBackgroundClick = useCallback(() => {
      if (onBackgroundClick) {
        onBackgroundClick();
      }
    }, [onBackgroundClick]);

    // Custom node drawing function
    const nodeCanvasObject = useCallback(
      (node: NodeObject, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const graphNode = node as GraphNodeObject;
        const isSelected = selectedNodeId === graphNode.id;
        const isHighlighted = highlightedNodeIds?.has(graphNode.id);
        const x = node.x || 0;
        const y = node.y || 0;
        const baseRadius = Math.sqrt(graphNode.val || 4) * 2 * nodeSize;
        const radius = isSelected ? baseRadius * 1.3 : baseRadius;

        // Draw glow for selected/highlighted nodes
        if (isSelected || isHighlighted) {
          ctx.beginPath();
          ctx.arc(x, y, radius + 4, 0, 2 * Math.PI);
          ctx.fillStyle = isSelected
            ? `${graphNode.color}40`
            : `${graphNode.color}20`;
          ctx.fill();
        }

        // Draw node circle
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fillStyle = graphNode.color;
        ctx.fill();

        // Draw border
        ctx.strokeStyle = isSelected ? '#1F2937' : '#FFFFFF';
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.stroke();

        // Draw label if enabled and zoom is sufficient
        if (showLabels && globalScale > 0.5) {
          const label = graphNode.name;
          const fontSize = Math.max(10 / globalScale, 8);
          ctx.font = `${fontSize}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Background for text
          const textWidth = ctx.measureText(label).width;
          const padding = 2;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.fillRect(
            x - textWidth / 2 - padding,
            y + radius + 4,
            textWidth + padding * 2,
            fontSize + padding
          );

          // Text
          ctx.fillStyle = '#374151';
          ctx.fillText(label, x, y + radius + 4 + fontSize / 2 + padding / 2);
        }
      },
      [selectedNodeId, highlightedNodeIds, showLabels, nodeSize]
    );

    // Custom link drawing function
    const linkCanvasObject = useCallback(
      (link: LinkObject, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const graphLink = link as GraphLinkObject;
        const source = link.source as GraphNodeObject;
        const target = link.target as GraphNodeObject;

        if (!source.x || !source.y || !target.x || !target.y) return;

        // Draw line
        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(target.x, target.y);
        ctx.strokeStyle = graphLink.color;
        ctx.lineWidth = linkWidth;
        ctx.stroke();

        // Draw arrow
        const arrowLength = 6;
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const angle = Math.atan2(dy, dx);
        const targetRadius = Math.sqrt((target.val || 4)) * 2 * nodeSize;
        const endX = target.x - Math.cos(angle) * (targetRadius + 2);
        const endY = target.y - Math.sin(angle) * (targetRadius + 2);

        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX - arrowLength * Math.cos(angle - Math.PI / 6),
          endY - arrowLength * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
          endX - arrowLength * Math.cos(angle + Math.PI / 6),
          endY - arrowLength * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();
        ctx.fillStyle = graphLink.color;
        ctx.fill();

        // Draw link label if enabled
        if (showLinkLabels && globalScale > 0.8) {
          const midX = (source.x + target.x) / 2;
          const midY = (source.y + target.y) / 2;
          const label = graphLink.type.replace(/_/g, ' ');
          const fontSize = Math.max(8 / globalScale, 6);

          ctx.font = `${fontSize}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Background
          const textWidth = ctx.measureText(label).width;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillRect(
            midX - textWidth / 2 - 2,
            midY - fontSize / 2 - 1,
            textWidth + 4,
            fontSize + 2
          );

          // Text
          ctx.fillStyle = '#6B7280';
          ctx.fillText(label, midX, midY);
        }
      },
      [showLinkLabels, linkWidth, nodeSize]
    );

    // Don't render anything if no nodes
    if (graph.nodes.length === 0) {
      return (
        <div
          ref={containerRef}
          className="flex items-center justify-center bg-gray-50 rounded-lg"
          style={{ width: dimensions.width, height: dimensions.height }}
        >
          <div className="text-center text-gray-500">
            <svg
              className="w-12 h-12 mx-auto mb-2 text-gray-400"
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
            <p className="text-sm">No graph data</p>
            <p className="text-xs text-gray-400 mt-1">Start a conversation to build the knowledge graph</p>
          </div>
        </div>
      );
    }

    return (
      <div ref={containerRef} className="relative w-full h-full">
        <ForceGraph2D
          ref={fgRef}
          graphData={graphData}
          width={dimensions.width}
          height={dimensions.height}
          nodeCanvasObject={nodeCanvasObject}
          nodePointerAreaPaint={(node, color, ctx) => {
            const graphNode = node as GraphNodeObject;
            const radius = Math.sqrt(graphNode.val || 4) * 2 * nodeSize + 4;
            ctx.beginPath();
            ctx.arc(node.x || 0, node.y || 0, radius, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
          }}
          linkCanvasObject={linkCanvasObject}
          linkDirectionalArrowLength={0} // We draw our own arrows
          onNodeClick={handleNodeClick}
          onNodeHover={handleNodeHover}
          onBackgroundClick={handleBackgroundClick}
          enableZoomInteraction={enableZoom}
          enablePanInteraction={enablePan}
          cooldownTicks={cooldownTicks}
          warmupTicks={warmupTicks}
          d3AlphaDecay={0.02}
          d3VelocityDecay={0.3}
          backgroundColor="transparent"
        />
      </div>
    );
  }
);

GraphCanvas.displayName = 'GraphCanvas';
