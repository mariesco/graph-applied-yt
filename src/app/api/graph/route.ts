// src/app/api/graph/route.ts
// GET /api/graph - Get the full Knowledge Graph for visualization

import { NextResponse } from 'next/server';
import { getFullGraph } from '@/lib/graph';
import type { ApiResponse, KnowledgeGraph } from '@/lib/types';

/**
 * GET /api/graph
 *
 * Retrieves the complete Knowledge Graph with all nodes and relations.
 * This endpoint is primarily used for graph visualization.
 *
 * @example
 * ```typescript
 * const response = await fetch('/api/graph');
 *
 * // Response:
 * // {
 * //   success: true,
 * //   data: {
 * //     nodes: [
 * //       { id: 'user', type: 'Person', name: 'Martín', properties: {...} },
 * //       { id: 'proj_channel', type: 'Project', name: 'CodeWithMartin', ... }
 * //     ],
 * //     relations: [
 * //       { id: '1', source: 'user', target: 'proj_channel', type: 'OWNS', ... }
 * //     ]
 * //   }
 * // }
 * ```
 */
export async function GET(): Promise<NextResponse<ApiResponse<KnowledgeGraph>>> {
  try {
    const graph = await getFullGraph();

    return NextResponse.json({
      success: true,
      data: graph,
    });
  } catch (error) {
    console.error('Failed to get full graph:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve graph',
      },
      { status: 500 }
    );
  }
}
