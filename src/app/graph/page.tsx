'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Button, Badge, Card, Dialog } from '@/components/ui';
import { GraphStats, NodeDetails } from '@/components/graph';
import { DatasetSelector } from '@/components/demo';
import { useGraph } from '@/hooks';
import type { GraphNode, NodeType, Dataset } from '@/lib/types';
import { NODE_COLORS } from '@/lib/types';

// Dynamically import GraphVisualization with SSR disabled
// react-force-graph-2d requires browser APIs (window, canvas)
const GraphVisualization = dynamic(
  () => import('@/components/graph/GraphVisualization').then((mod) => mod.GraphVisualization),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center bg-gray-900 h-full w-full">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-gray-400">Loading graph visualization...</span>
        </div>
      </div>
    ),
  }
);

// ==================== Icons ====================

function ArrowLeftIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
    </svg>
  );
}

function RefreshIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  );
}

function TrashIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );
}

function ExpandIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
    </svg>
  );
}

function FilterIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
    </svg>
  );
}

function InfoIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

// ==================== Components ====================

interface NodeTypeFilterProps {
  nodeTypes: NodeType[];
  enabledTypes: Set<NodeType>;
  onToggle: (type: NodeType) => void;
  onEnableAll: () => void;
  onDisableAll: () => void;
}

function NodeTypeFilter({ nodeTypes, enabledTypes, onToggle, onEnableAll, onDisableAll }: NodeTypeFilterProps) {
  return (
    <div className="bg-gray-800 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-200">Filter by Type</h3>
        <div className="flex gap-1">
          <button
            onClick={onEnableAll}
            className="text-xs text-blue-400 hover:text-blue-300 px-2 py-1"
          >
            All
          </button>
          <button
            onClick={onDisableAll}
            className="text-xs text-gray-400 hover:text-gray-300 px-2 py-1"
          >
            None
          </button>
        </div>
      </div>
      <div className="space-y-2">
        {nodeTypes.map((type) => {
          const isEnabled = enabledTypes.has(type);
          const color = NODE_COLORS[type] || '#6B7280';

          return (
            <label
              key={type}
              className="flex items-center gap-2 cursor-pointer group"
            >
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={() => onToggle(type)}
                className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500 focus:ring-offset-gray-800"
              />
              <span
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: color }}
              />
              <span className={`text-sm ${isEnabled ? 'text-gray-200' : 'text-gray-500'}`}>
                {type}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

// ==================== Main Page ====================

export default function GraphPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [enabledNodeTypes, setEnabledNodeTypes] = useState<Set<NodeType>>(new Set());
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [isDatasetsLoading, setIsDatasetsLoading] = useState(true);

  const {
    graph,
    stats,
    isLoading,
    isRefreshing,
    error,
    lastFetchedAt,
    fetchGraph,
    refreshGraph,
    resetGraph,
    clearError,
  } = useGraph({
    fetchOnMount: true,
    autoRefreshInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch datasets on mount
  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const response = await fetch('/api/dataset');
        const result = await response.json();
        if (result.success && result.data?.datasets) {
          // Fetch full dataset details
          const datasetsPromises = result.data.datasets.map(
            async (d: { id: string; name: string }) => {
              const fullResponse = await fetch(`/api/dataset/${d.id}`);
              const fullResult = await fullResponse.json();
              return fullResult.data?.dataset || null;
            }
          );
          const fullDatasets = (await Promise.all(datasetsPromises)).filter(
            (d: Dataset | null): d is Dataset => d !== null
          );
          setDatasets(fullDatasets);
          if (fullDatasets.length > 0) {
            setSelectedDatasetId(fullDatasets[0].id);
          }
        }
      } catch (error) {
        console.error('Failed to fetch datasets:', error);
      } finally {
        setIsDatasetsLoading(false);
      }
    };

    fetchDatasets();
  }, []);

  // Handle dataset change - just informational, shows context
  const handleDatasetChange = useCallback((datasetId: string) => {
    setSelectedDatasetId(datasetId);
    // Note: The graph shows accumulated data from all sessions.
    // Changing dataset here is just for context/reference.
  }, []);

  // Initialize enabled node types when graph loads
  useEffect(() => {
    if (graph.nodes.length > 0 && enabledNodeTypes.size === 0) {
      const types = new Set<NodeType>(graph.nodes.map((n) => n.type));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional one-time initialization
      setEnabledNodeTypes(types);
    }
  }, [graph.nodes, enabledNodeTypes.size]);

  // Update dimensions on resize
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: rect.height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Handle fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Toggle fullscreen
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  // Toggle node type filter
  const toggleNodeType = useCallback((type: NodeType) => {
    setEnabledNodeTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }, []);

  // Enable all node types
  const enableAllNodeTypes = useCallback(() => {
    const types = new Set<NodeType>(graph.nodes.map((n) => n.type));
    setEnabledNodeTypes(types);
  }, [graph.nodes]);

  // Disable all node types
  const disableAllNodeTypes = useCallback(() => {
    setEnabledNodeTypes(new Set());
  }, []);

  // Handle graph reset
  const handleReset = useCallback(async () => {
    setShowResetDialog(false);
    const success = await resetGraph();
    if (success) {
      setSelectedNode(null);
      setEnabledNodeTypes(new Set());
    }
  }, [resetGraph]);

  // Filter graph based on enabled node types
  const filteredGraph = {
    nodes: graph.nodes.filter((n) => enabledNodeTypes.has(n.type)),
    relations: graph.relations.filter(
      (r) =>
        graph.nodes.some((n) => n.id === r.source && enabledNodeTypes.has(n.type)) &&
        graph.nodes.some((n) => n.id === r.target && enabledNodeTypes.has(n.type))
    ),
  };

  // Get all node types in the graph
  const allNodeTypes = Array.from(new Set(graph.nodes.map((n) => n.type))).sort();

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-gray-900 flex flex-col"
    >
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between z-20">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeftIcon className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-white">Knowledge Graph</h1>
            <p className="text-xs text-gray-400">
              {stats.totalNodes} nodes, {stats.totalRelations} relations
              {stats.totalNodes > 0 && ' • Accumulated from all sessions'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Dataset selector with info */}
          {datasets.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="w-48">
                <DatasetSelector
                  datasets={datasets}
                  selectedDatasetId={selectedDatasetId}
                  onChange={handleDatasetChange}
                  isLoading={isDatasetsLoading}
                  showDetails={false}
                  size="sm"
                />
              </div>
              <div className="group relative">
                <InfoIcon className="w-4 h-4 text-gray-500 cursor-help" />
                <div className="absolute right-0 top-6 w-64 p-2 bg-gray-700 rounded-lg text-xs text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg">
                  The graph shows data from all sessions. Select a dataset to work with in the Demo page, then view results here.
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
          {/* Last updated indicator */}
          {lastFetchedAt && (
            <span className="text-xs text-gray-500 hidden sm:inline">
              Updated {lastFetchedAt.toLocaleTimeString()}
            </span>
          )}

          {/* Filter toggle */}
          <Button
            variant={showFilters ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="text-gray-300"
          >
            <FilterIcon className="w-4 h-4" />
            <span className="hidden sm:inline ml-1">Filters</span>
          </Button>

          {/* Refresh button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refreshGraph()}
            disabled={isRefreshing}
            className="text-gray-300"
          >
            <RefreshIcon className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>

          {/* Reset button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowResetDialog(true)}
            disabled={graph.nodes.length === 0}
            className="text-gray-300 hover:text-red-400"
          >
            <TrashIcon className="w-4 h-4" />
          </Button>

          {/* Fullscreen toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleFullscreen}
            className="text-gray-300"
          >
            <ExpandIcon className="w-4 h-4" />
          </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar - Filters */}
        {showFilters && allNodeTypes.length > 0 && (
          <aside className="w-64 bg-gray-850 border-r border-gray-700 p-4 overflow-y-auto">
            <NodeTypeFilter
              nodeTypes={allNodeTypes}
              enabledTypes={enabledNodeTypes}
              onToggle={toggleNodeType}
              onEnableAll={enableAllNodeTypes}
              onDisableAll={disableAllNodeTypes}
            />

            {/* Stats card */}
            <div className="mt-4">
              <GraphStats stats={stats} />
            </div>
          </aside>
        )}

        {/* Graph visualization */}
        <main className="flex-1 relative">
          {isLoading && graph.nodes.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
              <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-gray-400">Loading graph data...</span>
              </div>
            </div>
          ) : graph.nodes.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
              <Card variant="bordered" className="max-w-md p-6 bg-gray-800 border-gray-700">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 mx-auto bg-gray-700 rounded-full flex items-center justify-center">
                    <InfoIcon className="w-8 h-8 text-gray-500" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">No Data Yet</h2>
                  <p className="text-gray-400 text-sm">
                    The Knowledge Graph is empty. Start a conversation in the Demo to build the graph.
                  </p>
                  <Link href="/demo">
                    <Button variant="primary" size="md">
                      Go to Demo
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>
          ) : (
            <>
              <GraphVisualization
                graph={filteredGraph}
                stats={stats}
                width={dimensions.width - (showFilters ? 256 : 0)}
                height={dimensions.height - 60} // Account for header
                selectedNode={selectedNode}
                onNodeSelect={setSelectedNode}
                showControls={true}
                showStats={!showFilters}
                showLegend={true}
                showNodeDetails={false} // We'll show it in the sidebar
                controlsPosition="top-right"
                isLoading={isRefreshing}
                className="h-full"
              />

              {/* Selected node panel */}
              {selectedNode && (
                <div className="absolute bottom-4 right-4 z-10 w-80">
                  <NodeDetails
                    node={selectedNode}
                    isSelected={true}
                    onClose={() => setSelectedNode(null)}
                  />
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Error message */}
      {error && (
        <div className="fixed bottom-4 left-4 right-4 z-30 max-w-md mx-auto">
          <Card variant="bordered" className="bg-red-900/90 border-red-700 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-medium text-red-200">Error</h4>
                <p className="text-sm text-red-300 mt-1">{error.message}</p>
              </div>
              <button
                onClick={clearError}
                className="text-red-400 hover:text-red-300"
              >
                &times;
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* Reset confirmation dialog */}
      <Dialog
        isOpen={showResetDialog}
        onClose={() => setShowResetDialog(false)}
        title="Reset Knowledge Graph"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to reset the Knowledge Graph? This will permanently delete all nodes and relationships.
          </p>
          <p className="text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 p-3 rounded-lg">
            This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowResetDialog(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleReset}>
              Reset Graph
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
