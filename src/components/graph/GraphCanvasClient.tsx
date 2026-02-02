'use client';

import dynamic from 'next/dynamic';
import { forwardRef, type ComponentProps } from 'react';
import type { GraphCanvasProps, GraphCanvasRef } from './GraphCanvas';

// Dynamically import GraphCanvas with SSR disabled to avoid window reference errors
const GraphCanvasDynamic = dynamic(
  () => import('./GraphCanvas').then((mod) => mod.GraphCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center bg-gray-50 rounded-lg h-full w-full min-h-[200px]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-600">Loading graph...</span>
        </div>
      </div>
    ),
  }
);

// This is a client-only wrapper that handles the dynamic import
// Forward ref is tricky with dynamic imports, so we use a render prop pattern
export const GraphCanvasClient = forwardRef<GraphCanvasRef, GraphCanvasProps>(
  (props, ref) => {
    // Note: ref forwarding doesn't work directly with next/dynamic
    // The ref will be available once the component loads
    return <GraphCanvasDynamic {...props} ref={ref as ComponentProps<typeof GraphCanvasDynamic>['ref']} />;
  }
);

GraphCanvasClient.displayName = 'GraphCanvasClient';
