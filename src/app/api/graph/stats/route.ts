// src/app/api/graph/stats/route.ts
// GET /api/graph/stats - Get Knowledge Graph statistics

import { NextResponse } from 'next/server';
import { getGraphStats } from '@/lib/graph';
import type { ApiResponse, GraphStats } from '@/lib/types';

/**
 * GET /api/graph/stats
 *
 * Retrieves statistics about the Knowledge Graph including
 * total counts and breakdowns by node/relation type.
 *
 * @example
 * ```typescript
 * const response = await fetch('/api/graph/stats');
 *
 * // Response:
 * // {
 * //   success: true,
 * //   data: {
 * //     totalNodes: 15,
 * //     totalRelations: 23,
 * //     nodesByType: {
 * //       Person: 3,
 * //       Project: 5,
 * //       Company: 2,
 * //       Technology: 5
 * //     },
 * //     relationsByType: {
 * //       WORKS_AT: 2,
 * //       OWNS: 4,
 * //       USES: 8,
 * //       KNOWS: 9
 * //     }
 * //   }
 * // }
 * ```
 */
export async function GET(): Promise<NextResponse<ApiResponse<GraphStats>>> {
  try {
    const stats = await getGraphStats();

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Failed to get graph stats:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve graph stats',
      },
      { status: 500 }
    );
  }
}
