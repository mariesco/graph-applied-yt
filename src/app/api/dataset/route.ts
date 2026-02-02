// src/app/api/dataset/route.ts
// Dataset listing API endpoint

import { NextResponse } from 'next/server';
import { getAllDatasets } from '@/data/datasets';
import type { ApiResponse } from '@/lib/types';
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
