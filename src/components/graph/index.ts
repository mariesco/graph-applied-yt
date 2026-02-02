// Graph visualization components
// These components provide interactive knowledge graph visualization

// NOTE: GraphCanvas uses react-force-graph-2d which requires browser APIs (window, canvas).
// It must be dynamically imported with ssr: false to avoid SSR errors.
// Usage: dynamic(() => import('@/components/graph/GraphCanvas').then(m => m.GraphCanvas), { ssr: false })
export type { GraphCanvasProps, GraphCanvasRef } from './GraphCanvas';

// NOTE: GraphVisualization also requires dynamic import due to internal GraphCanvas dependency.
// Usage: dynamic(() => import('@/components/graph/GraphVisualization').then(m => m.GraphVisualization), { ssr: false })
export type { GraphVisualizationProps, GraphVisualizationRef } from './GraphVisualization';

// These components are safe for SSR
export { GraphControls } from './GraphControls';
export type { GraphControlsProps } from './GraphControls';

export { GraphStats } from './GraphStats';
export type { GraphStatsProps } from './GraphStats';

export { NodeDetails } from './NodeDetails';
export type { NodeDetailsProps } from './NodeDetails';

export { GraphLegend } from './GraphLegend';
export type { GraphLegendProps } from './GraphLegend';

export { NodeTooltip, useNodeTooltip } from './NodeTooltip';
export type { NodeTooltipProps, UseNodeTooltipOptions } from './NodeTooltip';
