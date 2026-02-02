// src/app/api/dataset/upload/route.ts
// Custom dataset upload API endpoint

import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { ApiResponse, Dataset } from '@/lib/types';
import { debugLog } from '@/lib/config';
import { addCustomDataset, removeCustomDataset, getCustomDatasets } from '@/data/datasets';

/**
 * Zod schema for DatasetMessage
 */
const datasetMessageSchema = z.object({
  role: z.literal('user'),
  content: z.string().min(1, 'Message content cannot be empty'),
  metadata: z
    .object({
      expectedEntities: z.array(z.string()).optional(),
      expectedRelations: z.array(z.string()).optional(),
    })
    .optional(),
});

/**
 * Zod schema for DatasetDay
 */
const datasetDaySchema = z.object({
  dayNumber: z.number().int().min(1, 'Day number must be at least 1'),
  dayLabel: z.string().min(1, 'Day label is required'),
  messages: z.array(datasetMessageSchema).min(1, 'Each day must have at least one message'),
});

/**
 * Zod schema for DatasetPersona
 */
const datasetPersonaSchema = z.object({
  name: z.string().min(1, 'Persona name is required'),
  occupation: z.string().min(1, 'Persona occupation is required'),
  context: z.string().min(1, 'Persona context is required'),
});

/**
 * Zod schema for the complete Dataset
 */
const datasetUploadSchema = z.object({
  id: z
    .string()
    .min(1, 'Dataset ID is required')
    .max(50, 'Dataset ID must be 50 characters or less')
    .regex(/^[a-z0-9-]+$/, 'Dataset ID must contain only lowercase letters, numbers, and hyphens'),
  name: z.string().min(1, 'Dataset name is required').max(100, 'Dataset name must be 100 characters or less'),
  description: z
    .string()
    .min(1, 'Dataset description is required')
    .max(500, 'Dataset description must be 500 characters or less'),
  persona: datasetPersonaSchema,
  days: z.array(datasetDaySchema).min(1, 'Dataset must have at least one day'),
});

/**
 * Calculate total messages in a dataset
 */
function calculateTotalMessages(days: Dataset['days']): number {
  return days.reduce((total, day) => total + day.messages.length, 0);
}

/**
 * Validate day numbers are sequential and unique
 */
function validateDaySequence(days: Dataset['days']): { valid: boolean; error?: string } {
  const dayNumbers = days.map((d) => d.dayNumber).sort((a, b) => a - b);

  // Check for duplicates
  const uniqueDays = new Set(dayNumbers);
  if (uniqueDays.size !== dayNumbers.length) {
    return { valid: false, error: 'Day numbers must be unique' };
  }

  // Check sequence starts at 1
  if (dayNumbers[0] !== 1) {
    return { valid: false, error: 'Day numbers must start at 1' };
  }

  // Check for gaps
  for (let i = 1; i < dayNumbers.length; i++) {
    if (dayNumbers[i] !== dayNumbers[i - 1] + 1) {
      return { valid: false, error: `Gap in day sequence: missing day ${dayNumbers[i - 1] + 1}` };
    }
  }

  return { valid: true };
}

// Reserved dataset IDs that cannot be overwritten
const RESERVED_IDS = ['content-creator', 'startup-founder', 'student'];

/**
 * POST /api/dataset/upload
 *
 * Uploads a custom dataset in JSON format.
 *
 * Request body: Dataset JSON
 *
 * Response:
 * - dataset: The uploaded dataset summary
 */
export async function POST(request: Request): Promise<NextResponse<ApiResponse<{ dataset: Dataset }>>> {
  try {
    let body: unknown;

    // Parse JSON body
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid JSON format',
        },
        { status: 400 }
      );
    }

    debugLog('dataset', 'Validating uploaded dataset');

    // Validate against schema
    const validationResult = datasetUploadSchema.safeParse(body);

    if (!validationResult.success) {
      const errors = validationResult.error.issues.map(
        (issue) => `${issue.path.join('.')}: ${issue.message}`
      );

      return NextResponse.json(
        {
          success: false,
          error: `Validation failed: ${errors.join('; ')}`,
        },
        { status: 400 }
      );
    }

    const uploadedData = validationResult.data;

    // Check if ID is reserved
    if (RESERVED_IDS.includes(uploadedData.id)) {
      return NextResponse.json(
        {
          success: false,
          error: `Dataset ID '${uploadedData.id}' is reserved. Please choose a different ID.`,
        },
        { status: 400 }
      );
    }

    // Validate day sequence
    const sequenceValidation = validateDaySequence(uploadedData.days);
    if (!sequenceValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: sequenceValidation.error,
        },
        { status: 400 }
      );
    }

    // Calculate total messages
    const totalMessages = calculateTotalMessages(uploadedData.days);

    // Create the complete dataset object
    const dataset: Dataset = {
      id: uploadedData.id,
      name: uploadedData.name,
      description: uploadedData.description,
      persona: uploadedData.persona,
      days: uploadedData.days,
      totalMessages,
    };

    // Add to custom datasets registry
    addCustomDataset(dataset);

    debugLog('dataset', `Uploaded custom dataset: ${dataset.id} with ${totalMessages} messages`);

    return NextResponse.json({
      success: true,
      data: { dataset },
    });
  } catch (error) {
    console.error('Upload dataset error:', error);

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
 * GET /api/dataset/upload
 *
 * Lists all custom (uploaded) datasets.
 *
 * Response:
 * - datasets: Array of custom dataset summaries
 */
export async function GET(): Promise<NextResponse<ApiResponse<{ datasets: Dataset[] }>>> {
  try {
    const customDatasets = getCustomDatasets();

    debugLog('dataset', `Found ${customDatasets.length} custom datasets`);

    return NextResponse.json({
      success: true,
      data: { datasets: customDatasets },
    });
  } catch (error) {
    console.error('List custom datasets error:', error);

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
 * DELETE /api/dataset/upload
 *
 * Removes a custom dataset by ID.
 *
 * Request body: { datasetId: string }
 *
 * Response:
 * - deleted: boolean
 * - datasetId: string
 */
export async function DELETE(
  request: Request
): Promise<NextResponse<ApiResponse<{ deleted: boolean; datasetId: string }>>> {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid JSON format',
        },
        { status: 400 }
      );
    }

    const schema = z.object({
      datasetId: z.string().min(1, 'Dataset ID is required'),
    });

    const validationResult = schema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request: datasetId is required',
        },
        { status: 400 }
      );
    }

    const { datasetId } = validationResult.data;

    // Check if ID is reserved (built-in datasets cannot be deleted)
    if (RESERVED_IDS.includes(datasetId)) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot delete built-in dataset '${datasetId}'`,
        },
        { status: 400 }
      );
    }

    const deleted = removeCustomDataset(datasetId);

    if (!deleted) {
      return NextResponse.json(
        {
          success: false,
          error: `Custom dataset '${datasetId}' not found`,
        },
        { status: 404 }
      );
    }

    debugLog('dataset', `Deleted custom dataset: ${datasetId}`);

    return NextResponse.json({
      success: true,
      data: { deleted: true, datasetId },
    });
  } catch (error) {
    console.error('Delete custom dataset error:', error);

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
