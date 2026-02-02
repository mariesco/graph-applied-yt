// src/app/api/session/route.ts
// Session management API endpoints - create and list sessions

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSession, getSessions } from '@/lib/db/queries/sessions';
import type { ApiResponse, AgentType, AIProvider, ConversationSession } from '@/lib/types';
import { debugLog } from '@/lib/config';

/**
 * Request body schema for creating a session.
 */
const CreateSessionSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
  agentType: z.enum(['no_memory', 'with_kg'], {
    message: 'Agent type must be "no_memory" or "with_kg"',
  }),
  modelProvider: z.enum(['openai', 'anthropic', 'google', 'groq', 'ollama'], {
    message: 'Provider must be one of: openai, anthropic, google, groq, ollama',
  }),
  modelName: z.string().min(1, 'Model name is required').max(100, 'Model name too long'),
  datasetId: z.string().max(100).optional(),
});

export type CreateSessionRequest = z.infer<typeof CreateSessionSchema>;

/**
 * Query params schema for listing sessions.
 */
const ListSessionsSchema = z.object({
  agentType: z
    .enum(['no_memory', 'with_kg'])
    .optional()
    .catch(undefined),
  datasetId: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(1000).optional().default(100),
});

/**
 * POST /api/session
 *
 * Creates a new conversation session.
 *
 * Request body:
 * - name: Display name for the session
 * - agentType: "no_memory" or "with_kg"
 * - modelProvider: AI provider to use
 * - modelName: Model name to use
 * - datasetId: Optional dataset ID for tracking
 *
 * Response:
 * - session: The created session object
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<{ session: ConversationSession }>>> {
  try {
    const body = await request.json();
    const validation = CreateSessionSchema.safeParse(body);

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

    const { name, agentType, modelProvider, modelName, datasetId } = validation.data;

    debugLog('session', `Creating session: ${name} (${agentType})`);

    const sessionRow = await createSession({
      name,
      agentType: agentType as AgentType,
      modelProvider: modelProvider as AIProvider,
      modelName,
      datasetId,
    });

    debugLog('session', `Created session: ${sessionRow.id}`);

    // Convert to API response format
    const session: ConversationSession = {
      id: sessionRow.id,
      name: sessionRow.name,
      agentType: sessionRow.agentType as AgentType,
      modelProvider: sessionRow.modelProvider as AIProvider,
      modelName: sessionRow.modelName,
      datasetId: sessionRow.datasetId ?? undefined,
      messages: [], // New sessions have no messages
      createdAt: sessionRow.createdAt,
      updatedAt: sessionRow.updatedAt,
    };

    return NextResponse.json(
      {
        success: true,
        data: { session },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create session error:', error);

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
 * GET /api/session
 *
 * Lists conversation sessions with optional filtering.
 *
 * Query params:
 * - agentType: Filter by agent type ("no_memory" or "with_kg")
 * - datasetId: Filter by dataset ID
 * - limit: Maximum number of sessions to return (default: 100)
 *
 * Response:
 * - sessions: Array of session objects
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<{ sessions: ConversationSession[] }>>> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const queryParams = {
      agentType: searchParams.get('agentType') ?? undefined,
      datasetId: searchParams.get('datasetId') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    };

    const validation = ListSessionsSchema.safeParse(queryParams);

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

    const { agentType, datasetId, limit } = validation.data;

    debugLog('session', `Listing sessions with filters: ${JSON.stringify({ agentType, datasetId, limit })}`);

    const sessionRows = await getSessions({
      agentType: agentType as AgentType | undefined,
      datasetId,
      limit,
    });

    // Convert to API response format
    const sessions: ConversationSession[] = sessionRows.map((row) => ({
      id: row.id,
      name: row.name,
      agentType: row.agentType as AgentType,
      modelProvider: row.modelProvider as AIProvider,
      modelName: row.modelName,
      datasetId: row.datasetId ?? undefined,
      messages: [], // Messages not included in list view
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      data: { sessions },
    });
  } catch (error) {
    console.error('List sessions error:', error);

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
