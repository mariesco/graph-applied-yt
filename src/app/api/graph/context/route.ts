// src/app/api/graph/context/route.ts
// GET /api/graph/context - Get context from Knowledge Graph for agent prompts

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getContext, getContextAsText } from '@/lib/graph';
import type { ApiResponse, KnowledgeGraph } from '@/lib/types';

/**
 * Query parameter schema for context retrieval.
 */
const contextQuerySchema = z.object({
  /** The user node ID (default: 'user') */
  userId: z.string().optional().default('user'),
  /** Depth of graph traversal (default: 2, max: 5) */
  depth: z.coerce.number().min(1).max(5).optional().default(2),
  /** Response format: 'graph' for full nodes/relations, 'text' for LLM-ready string */
  format: z.enum(['graph', 'text']).optional().default('graph'),
});

export type ContextQuery = z.infer<typeof contextQuerySchema>;

/**
 * Response type for context endpoint.
 */
interface ContextResponse {
  /** The knowledge graph context (when format='graph') */
  graph?: KnowledgeGraph;
  /** Text representation of context (when format='text') */
  text?: string;
  /** The user ID used for context lookup */
  userId: string;
  /** The depth used for graph traversal */
  depth: number;
}

/**
 * GET /api/graph/context
 *
 * Retrieves the context around a user node from the Knowledge Graph.
 * Can return either a structured graph or text suitable for LLM prompts.
 *
 * @example
 * ```typescript
 * // Get graph context (default)
 * const response = await fetch('/api/graph/context?userId=user&depth=2');
 *
 * // Get text context for LLM prompts
 * const response = await fetch('/api/graph/context?format=text&depth=3');
 *
 * // Response (format=graph):
 * // {
 * //   success: true,
 * //   data: {
 * //     graph: { nodes: [...], relations: [...] },
 * //     userId: 'user',
 * //     depth: 2
 * //   }
 * // }
 *
 * // Response (format=text):
 * // {
 * //   success: true,
 * //   data: {
 * //     text: "Known information about the user:\n\nPersons:\n  - Martín...",
 * //     userId: 'user',
 * //     depth: 2
 * //   }
 * // }
 * ```
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<ContextResponse>>> {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const queryObject = {
      userId: searchParams.get('userId') ?? undefined,
      depth: searchParams.get('depth') ?? undefined,
      format: searchParams.get('format') ?? undefined,
    };

    const parseResult = contextQuerySchema.safeParse(queryObject);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: `Validation error: ${parseResult.error.issues.map((i) => i.message).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const { userId, depth, format } = parseResult.data;

    if (format === 'text') {
      // Return text representation for LLM prompts
      const text = await getContextAsText(userId, depth);

      return NextResponse.json({
        success: true,
        data: {
          text,
          userId,
          depth,
        },
      });
    } else {
      // Return graph structure
      const graph = await getContext(userId, depth);

      return NextResponse.json({
        success: true,
        data: {
          graph,
          userId,
          depth,
        },
      });
    }
  } catch (error) {
    console.error('Failed to get graph context:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve context',
      },
      { status: 500 }
    );
  }
}
