// src/app/api/dataset/[id]/route.ts
// Get specific dataset by ID

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDatasetById, getDatasetDay, getAllDatasetMessages, removeCustomDataset, isCustomDataset } from '@/data/datasets';
import type { ApiResponse, Dataset, DatasetDay, DatasetMessage } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Query params schema for getting dataset
 */
const GetDatasetQuerySchema = z.object({
  dayNumber: z.coerce.number().int().min(1).optional(),
  format: z.enum(['full', 'days', 'messages']).optional().default('full'),
});

export type GetDatasetQuery = z.infer<typeof GetDatasetQuerySchema>;

/**
 * Route context with params
 */
interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/dataset/[id]
 *
 * Gets a specific dataset by ID with optional filtering.
 *
 * Path params:
 * - id: Dataset ID (e.g., "content-creator")
 *
 * Query params:
 * - dayNumber: Get only specific day (optional)
 * - format: Response format - "full" (default), "days", or "messages"
 *
 * Response formats:
 * - full: Complete dataset with all days and messages
 * - days: Only day metadata without full messages
 * - messages: Flat list of all messages with day/index info
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<
  NextResponse<
    ApiResponse<
      | { dataset: Dataset }
      | { day: DatasetDay }
      | { messages: Array<DatasetMessage & { dayNumber: number; messageIndex: number }> }
    >
  >
> {
  try {
    const { id } = await context.params;

    debugLog('dataset', `Getting dataset: ${id}`);

    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const queryParams = {
      dayNumber: searchParams.get('dayNumber') ?? undefined,
      format: searchParams.get('format') ?? undefined,
    };

    const validation = GetDatasetQuerySchema.safeParse(queryParams);

    if (!validation.success) {
      const errorMessages = validation.error.issues.map((issue) => issue.message).join(', ');
      return NextResponse.json(
        {
          success: false,
          error: `Invalid query params: ${errorMessages}`,
        },
        { status: 400 }
      );
    }

    const { dayNumber, format } = validation.data;

    // Check if dataset exists
    const dataset = getDatasetById(id);

    if (!dataset) {
      return NextResponse.json(
        {
          success: false,
          error: `Dataset not found: ${id}`,
        },
        { status: 404 }
      );
    }

    // If specific day requested
    if (dayNumber !== undefined) {
      const day = getDatasetDay(id, dayNumber);

      if (!day) {
        return NextResponse.json(
          {
            success: false,
            error: `Day ${dayNumber} not found in dataset ${id}`,
          },
          { status: 404 }
        );
      }

      debugLog('dataset', `Returning day ${dayNumber} from ${id}`);

      return NextResponse.json({
        success: true,
        data: { day },
      });
    }

    // Return based on format
    if (format === 'messages') {
      const messages = getAllDatasetMessages(id);

      debugLog('dataset', `Returning ${messages.length} messages from ${id}`);

      return NextResponse.json({
        success: true,
        data: { messages },
      });
    }

    // Default: return full dataset
    debugLog('dataset', `Returning full dataset: ${id}`);

    return NextResponse.json({
      success: true,
      data: { dataset },
    });
  } catch (error) {
    console.error('Get dataset error:', error);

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

/**
 * DELETE /api/dataset/[id]
 *
 * Deletes a custom dataset. Built-in datasets cannot be deleted.
 */
export async function DELETE(
  _request: NextRequest,
  context: RouteContext
): Promise<NextResponse<ApiResponse<{ deleted: boolean }>>> {
  try {
    const { id } = await context.params;

    debugLog('dataset', `Deleting dataset: ${id}`);

    // Check if it's a custom dataset
    if (!isCustomDataset(id)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cannot delete built-in datasets',
        },
        { status: 403 }
      );
    }

    const success = removeCustomDataset(id);

    if (!success) {
      return NextResponse.json(
        {
          success: false,
          error: `Dataset not found: ${id}`,
        },
        { status: 404 }
      );
    }

    debugLog('dataset', `Dataset deleted: ${id}`);

    return NextResponse.json({
      success: true,
      data: { deleted: true },
    });
  } catch (error) {
    console.error('Delete dataset error:', error);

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
