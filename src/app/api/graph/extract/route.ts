// src/app/api/graph/extract/route.ts
// POST /api/graph/extract - Extract entities from text and insert into graph

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { extractAndInsertEntities, extractEntities } from '@/lib/ai/extraction';
import type { ApiResponse, ExtractionResponse } from '@/lib/types';

/**
 * Request body schema for entity extraction.
 */
const extractRequestSchema = z.object({
  /** The text/message to extract entities from */
  text: z.string().min(1, 'Text is required'),
  /** Whether to insert extracted entities into the graph (default: true) */
  insertIntoGraph: z.boolean().default(true),
});

export type ExtractRequest = z.infer<typeof extractRequestSchema>;

/**
 * POST /api/graph/extract
 *
 * Extracts entities and relationships from the provided text using LLM,
 * and optionally inserts them into the Knowledge Graph.
 *
 * @example
 * ```typescript
 * const response = await fetch('/api/graph/extract', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     text: 'I work at Acme Corp as a software engineer',
 *     insertIntoGraph: true
 *   })
 * });
 *
 * // Response:
 * // {
 * //   success: true,
 * //   data: {
 * //     extraction: {
 * //       entities: [
 * //         { id: 'user', type: 'Person', name: 'User', ... },
 * //         { id: 'comp_acme_corp', type: 'Company', name: 'Acme Corp', ... }
 * //       ],
 * //       relationships: [
 * //         { from: 'user', to: 'comp_acme_corp', type: 'WORKS_AT', ... }
 * //       ]
 * //     },
 * //     graphUpdated: true,
 * //     newNodes: 2,
 * //     newRelations: 1
 * //   }
 * // }
 * ```
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<ExtractionResponse>>> {
  try {
    // Parse and validate request body
    const body = await request.json();
    const parseResult = extractRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: `Validation error: ${parseResult.error.issues.map((i) => i.message).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const { text, insertIntoGraph } = parseResult.data;

    if (insertIntoGraph) {
      // Extract and insert into graph
      const result = await extractAndInsertEntities(text);

      return NextResponse.json({
        success: true,
        data: {
          extraction: result.extraction,
          graphUpdated: result.graphUpdated,
          newNodes: result.newNodes,
          newRelations: result.newRelations,
        },
      });
    } else {
      // Extract only, don't insert
      const extraction = await extractEntities(text);

      return NextResponse.json({
        success: true,
        data: {
          extraction,
          graphUpdated: false,
          newNodes: 0,
          newRelations: 0,
        },
      });
    }
  } catch (error) {
    console.error('Extraction error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to extract entities',
      },
      { status: 500 }
    );
  }
}
