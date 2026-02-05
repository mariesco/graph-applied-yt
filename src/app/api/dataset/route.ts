// src/app/api/dataset/route.ts
// Dataset listing and creation API endpoint

import { NextRequest, NextResponse } from 'next/server';
import { getAllDatasets, addCustomDataset } from '@/data/datasets';
import type { ApiResponse, Dataset } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Dataset summary for listing
 */
export interface DatasetSummary {
  id: string;
  name: string;
  description: string;
  totalDays: number;
  totalMessages: number;
  persona: {
    name: string;
    occupation: string;
  };
}

/**
 * GET /api/dataset
 *
 * Lists all available datasets with summary information.
 *
 * Response:
 * - datasets: Array of dataset summaries
 */
export async function GET(): Promise<NextResponse<ApiResponse<{ datasets: DatasetSummary[] }>>> {
  try {
    debugLog('dataset', 'Listing all datasets');

    const datasets = getAllDatasets();

    debugLog('dataset', `Found ${datasets.length} datasets`);

    return NextResponse.json({
      success: true,
      data: { datasets },
    });
  } catch (error) {
    console.error('List datasets error:', error);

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
 * POST /api/dataset
 *
 * Creates a new custom dataset.
 */
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<{ dataset: Dataset }>>> {
  try {
    const body = await request.json();

    debugLog('dataset', `Creating custom dataset: ${body.id}`);

    // Validate required fields
    if (!body.id || !body.name || !body.persona || !body.days) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: id, name, persona, days',
        },
        { status: 400 }
      );
    }

    const dataset: Dataset = {
      id: body.id,
      name: body.name,
      description: body.description || '',
      persona: body.persona,
      days: body.days,
      totalMessages: body.totalMessages || body.days.reduce((sum: number, d: { messages: unknown[] }) => sum + d.messages.length, 0),
    };

    const success = addCustomDataset(dataset);

    if (!success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Dataset ID already exists or cannot be overwritten',
        },
        { status: 409 }
      );
    }

    debugLog('dataset', `Custom dataset created: ${dataset.id}`);

    return NextResponse.json({
      success: true,
      data: { dataset },
    });
  } catch (error) {
    console.error('Create dataset error:', error);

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
