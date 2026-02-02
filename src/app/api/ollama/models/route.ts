// src/app/api/ollama/models/route.ts
// API endpoints for Ollama model management

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { ApiResponse } from '@/lib/types';
import { checkOllamaHealth, isOllamaModelAvailable } from '@/lib/ai';
import { debugLog } from '@/lib/config';

export const dynamic = 'force-dynamic';

// ============ Types ============

interface OllamaModel {
  name: string;
  size: number;
  digest: string;
  modifiedAt: string;
}

interface ModelsListResponse {
  models: OllamaModel[];
  available: boolean;
}

interface ModelCheckResponse {
  model: string;
  available: boolean;
  error?: string;
}

// ============ GET /api/ollama/models ============

/**
 * GET /api/ollama/models
 * Lists all available Ollama models with detailed info.
 */
export async function GET(): Promise<NextResponse<ApiResponse<ModelsListResponse>>> {
  debugLog('ollama', 'Listing Ollama models');

  try {
    const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    const response = await fetch(`${baseUrl}/api/tags`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          success: true,
          data: { models: [], available: false },
        },
        { status: 200 }
      );
    }

    const data = (await response.json()) as { models?: OllamaModel[] };
    const models = data.models || [];

    debugLog('ollama', `Found ${models.length} Ollama models`);

    return NextResponse.json({
      success: true,
      data: {
        models: models.map((m) => ({
          name: m.name,
          size: m.size,
          digest: m.digest,
          modifiedAt: m.modifiedAt,
        })),
        available: true,
      },
    });
  } catch (error) {
    debugLog('ollama', 'Error listing models', { error });
    return NextResponse.json(
      {
        success: true,
        data: { models: [], available: false },
      },
      { status: 200 }
    );
  }
}

// ============ POST /api/ollama/models ============

const pullModelSchema = z.object({
  model: z.string().min(1, 'Model name is required'),
});

/**
 * POST /api/ollama/models
 * Pulls a model from Ollama registry with streaming progress.
 *
 * Request: { model: string }
 * Response: Server-Sent Events stream with progress updates
 */
export async function POST(request: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON body' },
      { status: 400 }
    );
  }

  const validation = pullModelSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      { success: false, error: validation.error.issues[0]?.message || 'Invalid request' },
      { status: 400 }
    );
  }

  const { model } = validation.data;
  debugLog('ollama', `Pulling model: ${model}`);

  // Check if Ollama is available
  const health = await checkOllamaHealth();
  if (!health.available) {
    return NextResponse.json(
      { success: false, error: 'Ollama is not available. Please start Ollama first.' },
      { status: 503 }
    );
  }

  // Check if model already exists
  const alreadyAvailable = await isOllamaModelAvailable(model);
  if (alreadyAvailable) {
    return NextResponse.json({
      success: true,
      data: {
        model,
        status: 'already_available',
        message: `Model ${model} is already available`,
      },
    });
  }

  // Start the pull with streaming progress
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

  try {
    const pullResponse = await fetch(`${baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: model }),
    });

    if (!pullResponse.ok) {
      return NextResponse.json(
        { success: false, error: `Failed to pull model: ${pullResponse.status}` },
        { status: pullResponse.status }
      );
    }

    // Create a ReadableStream that transforms Ollama's progress
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        const reader = pullResponse.body?.getReader();
        if (!reader) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: 'No response body' })}\n\n`)
          );
          controller.close();
          return;
        }

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value);
            const lines = text.split('\n').filter((line) => line.trim());

            for (const line of lines) {
              try {
                const progress = JSON.parse(line) as {
                  status?: string;
                  completed?: number;
                  total?: number;
                  digest?: string;
                };

                // Transform to our progress format
                const progressEvent = {
                  status: progress.status || 'pulling',
                  completed: progress.completed,
                  total: progress.total,
                  percent: progress.total && progress.completed
                    ? Math.round((progress.completed / progress.total) * 100)
                    : undefined,
                  digest: progress.digest,
                  model,
                };

                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify(progressEvent)}\n\n`)
                );

                // Check for success
                if (progress.status === 'success') {
                  debugLog('ollama', `Model ${model} pulled successfully`);
                  controller.enqueue(
                    encoder.encode(`data: ${JSON.stringify({ status: 'complete', model })}\n\n`)
                  );
                }
              } catch {
                // Ignore parse errors for incomplete JSON
              }
            }
          }

          controller.close();
        } catch (error) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' })}\n\n`)
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    debugLog('ollama', 'Error pulling model', { error });
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to pull model',
      },
      { status: 500 }
    );
  }
}

// ============ DELETE /api/ollama/models ============

const deleteModelSchema = z.object({
  model: z.string().min(1, 'Model name is required'),
});

/**
 * DELETE /api/ollama/models
 * Deletes a model from Ollama.
 *
 * Request: { model: string }
 */
export async function DELETE(request: NextRequest): Promise<NextResponse<ApiResponse<{ deleted: boolean; model: string }>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON body' },
      { status: 400 }
    );
  }

  const validation = deleteModelSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      { success: false, error: validation.error.issues[0]?.message || 'Invalid request' },
      { status: 400 }
    );
  }

  const { model } = validation.data;
  debugLog('ollama', `Deleting model: ${model}`);

  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

  try {
    const response = await fetch(`${baseUrl}/api/delete`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: model }),
    });

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json(
          { success: false, error: `Model ${model} not found` },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { success: false, error: `Failed to delete model: ${response.status}` },
        { status: response.status }
      );
    }

    debugLog('ollama', `Model ${model} deleted successfully`);

    return NextResponse.json({
      success: true,
      data: { deleted: true, model },
    });
  } catch (error) {
    debugLog('ollama', 'Error deleting model', { error });
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete model',
      },
      { status: 500 }
    );
  }
}
