// src/app/api/graph/reset/route.ts
// DELETE /api/graph/reset - Clear the Knowledge Graph

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resetGraph, clearNodesByType, getGraphStats } from '@/lib/graph';
import type { ApiResponse, NodeType } from '@/lib/types';

/**
 * Request body schema for selective reset.
 */
const resetRequestSchema = z.object({
  /** Optional: clear only nodes of this type (if omitted, clears all) */
  nodeType: z
    .enum([
      'Person',
      'Project',
      'Company',
      'Technology',
      'Location',
      'Preference',
      'Event',
      'Topic',
    ])
    .optional(),
  /** Confirmation required to prevent accidental deletion */
  confirm: z.boolean(),
});

export type ResetRequest = z.infer<typeof resetRequestSchema>;

/**
 * Response type for reset endpoint.
 */
interface ResetResponse {
  /** Whether the reset was performed */
  reset: boolean;
  /** Type of reset performed */
  type: 'full' | 'partial';
  /** Node type that was cleared (for partial reset) */
  nodeType?: NodeType;
  /** Number of nodes deleted (for partial reset) */
  deletedNodes?: number;
  /** Message describing the action taken */
  message: string;
}

/**
 * DELETE /api/graph/reset
 *
 * Clears the Knowledge Graph. Can clear all nodes/relations or
 * selectively clear only nodes of a specific type.
 *
 * Requires `confirm: true` in the request body to prevent
 * accidental deletion.
 *
 * @example
 * ```typescript
 * // Clear entire graph
 * const response = await fetch('/api/graph/reset', {
 *   method: 'DELETE',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({ confirm: true })
 * });
 *
 * // Clear only Technology nodes
 * const response = await fetch('/api/graph/reset', {
 *   method: 'DELETE',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({ confirm: true, nodeType: 'Technology' })
 * });
 *
 * // Response:
 * // {
 * //   success: true,
 * //   data: {
 * //     reset: true,
 * //     type: 'full',
 * //     message: 'Knowledge Graph has been completely cleared'
 * //   }
 * // }
 * ```
 */
export async function DELETE(
  request: NextRequest
): Promise<NextResponse<ApiResponse<ResetResponse>>> {
  try {
    // Parse and validate request body
    const body = await request.json();
    const parseResult = resetRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: `Validation error: ${parseResult.error.issues.map((i) => i.message).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const { nodeType, confirm } = parseResult.data;

    // Require confirmation
    if (!confirm) {
      return NextResponse.json(
        {
          success: false,
          error: 'Confirmation required: set confirm=true to proceed with reset',
        },
        { status: 400 }
      );
    }

    if (nodeType) {
      // Partial reset: clear only nodes of specified type
      const deletedNodes = await clearNodesByType(nodeType);

      return NextResponse.json({
        success: true,
        data: {
          reset: true,
          type: 'partial',
          nodeType,
          deletedNodes,
          message: `Cleared ${deletedNodes} ${nodeType} node(s) from the Knowledge Graph`,
        },
      });
    } else {
      // Full reset: clear everything
      // Get stats before reset for logging
      const statsBefore = await getGraphStats();

      await resetGraph();

      return NextResponse.json({
        success: true,
        data: {
          reset: true,
          type: 'full',
          message: `Knowledge Graph has been completely cleared (was: ${statsBefore.totalNodes} nodes, ${statsBefore.totalRelations} relations)`,
        },
      });
    }
  } catch (error) {
    console.error('Failed to reset graph:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to reset graph',
      },
      { status: 500 }
    );
  }
}
