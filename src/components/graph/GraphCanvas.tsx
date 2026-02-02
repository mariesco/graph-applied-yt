'use client';

import { useRef, useCallback, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import ForceGraph2D, { ForceGraphMethods, NodeObject, LinkObject } from 'react-force-graph-2d';
import { GraphNode, KnowledgeGraph, NodeType, NODE_COLORS } from '@/lib/types';

// Animation constants
const ANIMATION_DURATION_MS = 800; // Duration for appear/update animations
const PULSE_DURATION_MS = 1500; // Duration for pulse effect
const ANIMATION_FPS = 60;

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

// Animation state for nodes and links
interface AnimationState {
  newNodeIds: Set<string>;
  updatedNodeIds: Set<string>;
  newLinkIds: Set<string>;
  animationStartTime: number;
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
  enableAnimations?: boolean; // Enable/disable node and link animations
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
      enableAnimations = true,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const fgRef = useRef<ForceGraphMethods | undefined>(undefined);

    // Track auto-detected dimensions (only used when width/height not provided)
    const [autoDetectedSize, setAutoDetectedSize] = useState({ width: 600, height: 400 });

    // Animation state
    const [animationState, setAnimationState] = useState<AnimationState>({
      newNodeIds: new Set(),
      updatedNodeIds: new Set(),
      newLinkIds: new Set(),
      animationStartTime: 0,
    });
    const [animationProgress, setAnimationProgress] = useState(1); // 0 to 1
    const prevNodeIdsRef = useRef<Set<string>>(new Set());
    const prevLinkIdsRef = useRef<Set<string>>(new Set());
    const animationFrameRef = useRef<number | null>(null);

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

    // Track new and updated nodes/links for animations
    useEffect(() => {
      if (!enableAnimations) return;

      const currentNodeIds = new Set(graph.nodes.map((n) => n.id));
      const currentLinkIds = new Set(graph.relations.map((r) => r.id));
      const prevNodeIds = prevNodeIdsRef.current;
      const prevLinkIds = prevLinkIdsRef.current;

      // Find new nodes (in current but not in previous)
      const newNodeIds = new Set<string>();
      currentNodeIds.forEach((id) => {
        if (!prevNodeIds.has(id)) {
          newNodeIds.add(id);
        }
      });

      // Find new links (in current but not in previous)
      const newLinkIds = new Set<string>();
      currentLinkIds.forEach((id) => {
        if (!prevLinkIds.has(id)) {
          newLinkIds.add(id);
        }
      });

      // Only trigger animation if there are new nodes or links
      if (newNodeIds.size > 0 || newLinkIds.size > 0) {
        const startTime = performance.now();
        setAnimationState({
          newNodeIds,
          updatedNodeIds: new Set(), // Could track updates separately if needed
          newLinkIds,
          animationStartTime: startTime,
        });
        setAnimationProgress(0);

        // Start animation loop
        const animate = (currentTime: number) => {
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / ANIMATION_DURATION_MS, 1);
          setAnimationProgress(progress);

          if (progress < 1) {
            animationFrameRef.current = requestAnimationFrame(animate);
          } else {
            // Animation complete, clear animation state
            setAnimationState({
              newNodeIds: new Set(),
              updatedNodeIds: new Set(),
              newLinkIds: new Set(),
              animationStartTime: 0,
            });
          }
        };

        animationFrameRef.current = requestAnimationFrame(animate);
      }

      // Update previous IDs for next comparison
      prevNodeIdsRef.current = currentNodeIds;
      prevLinkIdsRef.current = currentLinkIds;

      return () => {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
      };
    }, [graph.nodes, graph.relations, enableAnimations]);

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

    // Easing function for smooth animations (ease-out cubic)
    const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

    // Custom node drawing function
    const nodeCanvasObject = useCallback(
      (node: NodeObject, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const graphNode = node as GraphNodeObject;
        const isSelected = selectedNodeId === graphNode.id;
        const isHighlighted = highlightedNodeIds?.has(graphNode.id);
        const isNew = animationState.newNodeIds.has(graphNode.id);
        const isUpdated = animationState.updatedNodeIds.has(graphNode.id);
        const x = node.x || 0;
        const y = node.y || 0;
        const baseRadius = Math.sqrt(graphNode.val || 4) * 2 * nodeSize;

        // Calculate animation effects
        let scaleMultiplier = 1;
        let opacity = 1;
        let pulseRadius = 0;

        if (enableAnimations && isNew && animationProgress < 1) {
          // Appear animation: scale up from 0 and fade in
          const easedProgress = easeOutCubic(animationProgress);
          scaleMultiplier = easedProgress;
          opacity = easedProgress;
          // Add expanding ring effect for new nodes
          pulseRadius = baseRadius * (1 + (1 - animationProgress) * 2);
        } else if (enableAnimations && isUpdated && animationProgress < 1) {
          // Pulse animation for updated nodes
          const pulsePhase = Math.sin(animationProgress * Math.PI * 2);
          scaleMultiplier = 1 + pulsePhase * 0.15;
          pulseRadius = baseRadius * (1.5 + pulsePhase * 0.5);
        }

        const radius = (isSelected ? baseRadius * 1.3 : baseRadius) * scaleMultiplier;

        // Draw expanding pulse ring for new/updated nodes
        if (pulseRadius > 0 && animationProgress < 1) {
          ctx.beginPath();
          ctx.arc(x, y, pulseRadius, 0, 2 * Math.PI);
          const ringOpacity = Math.max(0, (1 - animationProgress) * 0.4);
          ctx.strokeStyle = `${graphNode.color}`;
          ctx.lineWidth = 2;
          ctx.globalAlpha = ringOpacity;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Draw glow for selected/highlighted nodes
        if (isSelected || isHighlighted) {
          ctx.beginPath();
          ctx.arc(x, y, radius + 4, 0, 2 * Math.PI);
          ctx.fillStyle = isSelected
            ? `${graphNode.color}40`
            : `${graphNode.color}20`;
          ctx.globalAlpha = opacity;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Draw node circle
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fillStyle = graphNode.color;
        ctx.globalAlpha = opacity;
        ctx.fill();
        ctx.globalAlpha = 1;

        // Draw border
        ctx.strokeStyle = isSelected ? '#1F2937' : '#FFFFFF';
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.globalAlpha = opacity;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Draw label if enabled and zoom is sufficient
        if (showLabels && globalScale > 0.5 && opacity > 0.3) {
          const label = graphNode.name;
          const fontSize = Math.max(10 / globalScale, 8);
          ctx.font = `${fontSize}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Background for text
          const textWidth = ctx.measureText(label).width;
          const padding = 2;
          ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * opacity})`;
          ctx.fillRect(
            x - textWidth / 2 - padding,
            y + radius + 4,
            textWidth + padding * 2,
            fontSize + padding
          );

          // Text
          ctx.fillStyle = `rgba(55, 65, 81, ${opacity})`;
          ctx.fillText(label, x, y + radius + 4 + fontSize / 2 + padding / 2);
        }
      },
      [selectedNodeId, highlightedNodeIds, showLabels, nodeSize, animationState, animationProgress, enableAnimations]
    );

    // Custom link drawing function
    const linkCanvasObject = useCallback(
      (link: LinkObject, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const graphLink = link as GraphLinkObject;
        const source = link.source as GraphNodeObject;
        const target = link.target as GraphNodeObject;

        if (!source.x || !source.y || !target.x || !target.y) return;

        // Check if this is a new link
        const isNew = animationState.newLinkIds.has(graphLink.id);
        let linkOpacity = 1;
        let drawProgress = 1;

        if (enableAnimations && isNew && animationProgress < 1) {
          // Animate link drawing from source to target
          const easedProgress = easeOutCubic(animationProgress);
          linkOpacity = easedProgress;
          drawProgress = easedProgress;
        }

        // Calculate the actual end point based on animation progress
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const currentEndX = source.x + dx * drawProgress;
        const currentEndY = source.y + dy * drawProgress;

        // Draw line
        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(currentEndX, currentEndY);
        ctx.strokeStyle = graphLink.color;
        ctx.lineWidth = linkWidth;
        ctx.globalAlpha = linkOpacity;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Only draw arrow when animation is mostly complete
        if (drawProgress > 0.8) {
          const arrowOpacity = (drawProgress - 0.8) / 0.2; // Fade in during last 20%
          const arrowLength = 6;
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
          ctx.globalAlpha = linkOpacity * arrowOpacity;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Draw link label if enabled
        if (showLinkLabels && globalScale > 0.8 && linkOpacity > 0.5) {
          const midX = (source.x + target.x) / 2;
          const midY = (source.y + target.y) / 2;
          const label = graphLink.type.replace(/_/g, ' ');
          const fontSize = Math.max(8 / globalScale, 6);

          ctx.font = `${fontSize}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Background
          const textWidth = ctx.measureText(label).width;
          ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * linkOpacity})`;
          ctx.fillRect(
            midX - textWidth / 2 - 2,
            midY - fontSize / 2 - 1,
            textWidth + 4,
            fontSize + 2
          );

          // Text
          ctx.fillStyle = `rgba(107, 114, 128, ${linkOpacity})`;
          ctx.fillText(label, midX, midY);
        }
      },
      [showLinkLabels, linkWidth, nodeSize, animationState, animationProgress, enableAnimations, easeOutCubic]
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
