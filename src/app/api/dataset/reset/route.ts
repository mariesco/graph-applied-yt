// src/app/api/dataset/reset/route.ts
// Reset dataset state (sessions and optionally graph)

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDatasetById } from '@/data/datasets';
import { deleteSessionsByDataset } from '@/lib/db/queries/sessions';
import { resetGraph } from '@/lib/graph';
import type { ApiResponse } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Request body schema for reset
 */
const ResetDatasetSchema = z.object({
  datasetId: z.string().min(1, 'Dataset ID is required'),
  confirm: z.boolean().refine((val) => val === true, {
    message: 'Confirm must be true to proceed with reset',
  }),
  resetGraph: z.boolean().optional().default(false),
});

export type ResetDatasetRequest = z.infer<typeof ResetDatasetSchema>;

/**
 * POST /api/dataset/reset
 *
 * Resets the state for a specific dataset.
 * This deletes all sessions associated with the dataset.
 * Optionally also resets the Knowledge Graph.
 *
 * Request body:
 * - datasetId: The dataset ID to reset (required)
 * - confirm: Must be true to proceed (required)
 * - resetGraph: Whether to also clear the Knowledge Graph (optional, default: false)
 *
 * Response:
 * - sessionsDeleted: Number of sessions deleted
 * - graphReset: Whether the graph was also reset
 */
export async function POST(
  request: NextRequest
): Promise<
  NextResponse<ApiResponse<{ sessionsDeleted: number; graphReset: boolean; datasetId: string }>>
> {
  try {
    const body = await request.json();
    const validation = ResetDatasetSchema.safeParse(body);

    if (!validation.success) {
      const errorMessages = validation.error.issues.map((issue) => issue.message).join(', ');
      return NextResponse.json(
        {
          success: false,
          error: `Invalid request: ${errorMessages}`,
        },
        { status: 400 }
      );
    }

    const { datasetId, resetGraph: shouldResetGraph } = validation.data;

    // Verify dataset exists
    const dataset = getDatasetById(datasetId);
    if (!dataset) {
      return NextResponse.json(
        {
          success: false,
          error: `Dataset not found: ${datasetId}`,
        },
        { status: 404 }
      );
    }

    debugLog('dataset', `Resetting dataset: ${datasetId}`, { resetGraph: shouldResetGraph });

    // Delete all sessions for this dataset
    const sessionsDeleted = await deleteSessionsByDataset(datasetId);
    debugLog('dataset', `Deleted ${sessionsDeleted} sessions for dataset ${datasetId}`);

    // Optionally reset the Knowledge Graph
    let graphReset = false;
    if (shouldResetGraph) {
      await resetGraph();
      graphReset = true;
      debugLog('dataset', 'Knowledge Graph reset');
    }

    return NextResponse.json({
      success: true,
      data: {
        sessionsDeleted,
        graphReset,
        datasetId,
      },
    });
  } catch (error) {
    console.error('Reset dataset error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}
