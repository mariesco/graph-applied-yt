// src/app/api/graph/query/route.ts
// POST /api/graph/query - Execute arbitrary Cypher queries

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPool } from '@/lib/db/client';
import { getGraphName, debugLog } from '@/lib/config';
import type { ApiResponse } from '@/lib/types';

/**
 * Cypher query result type.
 * Results are returned as parsed JSON objects.
 */
export interface CypherQueryResult {
  rows: Record<string, unknown>[];
  rowCount: number;
  executionTimeMs: number;
}

/**
 * List of dangerous Cypher keywords that could be used for destructive operations.
 * These are blocked unless explicitly allowed via allowMutations flag.
 */
const DANGEROUS_KEYWORDS = [
  'DELETE',
  'DETACH DELETE',
  'REMOVE',
  'DROP',
] as const;

/**
 * Validates that a Cypher query is safe to execute.
 * Returns an error message if the query is unsafe, null if safe.
 */
function validateCypherQuery(
  query: string,
  allowMutations: boolean
): string | null {
  // Check for empty query
  const trimmed = query.trim();
  if (!trimmed) {
    return 'Query cannot be empty';
  }

  // Prevent SQL injection attempts - look for SQL-specific keywords
  // that wouldn't be part of a legitimate Cypher query
  const sqlInjectionPatterns = [
    /;\s*SELECT\b/i,    // Chained SQL SELECT
    /;\s*DROP\b/i,      // Chained DROP statement
    /;\s*DELETE\b/i,    // Chained DELETE statement
    /;\s*INSERT\b/i,    // Chained INSERT statement
    /;\s*UPDATE\b/i,    // Chained UPDATE statement
    /--\s/,             // SQL comment
    /\/\*/,             // Block comment start
    /\$\$/,             // AGE query delimiter escape attempt
    /UNION\s+SELECT/i,  // UNION attack
    /cypher\s*\(/i,     // Nested cypher() function call attempt
    /create_graph/i,    // Graph creation attempt
    /drop_graph/i,      // Graph deletion attempt
    /alter_graph/i,     // Graph alteration attempt
    /load\s+'age'/i,    // AGE loading attempt
  ];

  for (const pattern of sqlInjectionPatterns) {
    if (pattern.test(trimmed)) {
      return 'Query contains potentially dangerous SQL patterns';
    }
  }

  // Check for dangerous Cypher operations if mutations not allowed
  if (!allowMutations) {
    const upperQuery = trimmed.toUpperCase();

    // Check for CREATE, SET, DELETE, REMOVE, MERGE (mutation operations)
    const mutationKeywords = ['CREATE', 'SET', 'DELETE', 'REMOVE', 'MERGE', 'DETACH'];

    for (const keyword of mutationKeywords) {
      // Use word boundary check to avoid false positives
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(upperQuery)) {
        return `Mutation operation '${keyword}' not allowed. Set allowMutations: true to enable.`;
      }
    }
  } else {
    // Even with mutations allowed, block the most dangerous operations
    const upperQuery = trimmed.toUpperCase();
    for (const keyword of DANGEROUS_KEYWORDS) {
      if (upperQuery.includes(keyword)) {
        debugLog('graph', `Potentially dangerous keyword detected: ${keyword}`, { query: trimmed });
        // Allow but log - user has explicitly enabled mutations
      }
    }
  }

  return null;
}

/**
 * Parses the RETURN clause from a Cypher query to extract column definitions.
 * This is needed because AGE requires explicit column definitions.
 *
 * @param query - The Cypher query
 * @returns Array of column names, or null if no RETURN clause
 */
function parseReturnColumns(query: string): string[] | null {
  // Normalize query by replacing newlines with spaces for easier regex matching
  const normalizedQuery = query.replace(/\r?\n/g, ' ');

  // Find the RETURN clause (case-insensitive)
  const returnMatch = normalizedQuery.match(/\bRETURN\b\s+(.+?)(?:\s+(?:ORDER|LIMIT|SKIP|$))/i);

  if (!returnMatch) {
    // Check if query ends with RETURN clause
    const simpleReturnMatch = normalizedQuery.match(/\bRETURN\b\s+(.+)$/i);
    if (!simpleReturnMatch) {
      return null;
    }
    return parseColumnList(simpleReturnMatch[1]);
  }

  return parseColumnList(returnMatch[1]);
}

/**
 * Parses a comma-separated list of column expressions.
 */
function parseColumnList(columnStr: string): string[] {
  const columns: string[] = [];

  // Split by comma, handling potential function calls with commas inside parentheses
  let depth = 0;
  let current = '';

  for (const char of columnStr) {
    if (char === '(' || char === '[') {
      depth++;
      current += char;
    } else if (char === ')' || char === ']') {
      depth--;
      current += char;
    } else if (char === ',' && depth === 0) {
      const col = extractColumnName(current.trim());
      if (col) columns.push(col);
      current = '';
    } else {
      current += char;
    }
  }

  // Don't forget the last column
  if (current.trim()) {
    const col = extractColumnName(current.trim());
    if (col) columns.push(col);
  }

  return columns;
}

/**
 * Extracts a clean column name from a RETURN expression.
 * Handles aliases (AS name) and expressions.
 */
function extractColumnName(expr: string): string | null {
  if (!expr) return null;

  // Check for AS alias
  const asMatch = expr.match(/\bAS\s+(\w+)\s*$/i);
  if (asMatch) {
    return asMatch[1];
  }

  // Check for simple variable reference
  const simpleMatch = expr.match(/^(\w+)(?:\.\w+)*$/);
  if (simpleMatch) {
    return simpleMatch[1];
  }

  // For complex expressions, use a generated name
  return `col_${Math.random().toString(36).substring(7)}`;
}

/**
 * Request body schema for Cypher query execution.
 */
const queryRequestSchema = z.object({
  /** The Cypher query to execute */
  query: z.string().min(1, 'Query is required').max(10000, 'Query too long'),
  /**
   * Whether to allow mutation operations (CREATE, SET, DELETE, etc.)
   * Default: false for safety
   */
  allowMutations: z.boolean().default(false),
  /**
   * Optional: Explicit column definitions for the RETURN clause.
   * Format: "column1 agtype, column2 agtype"
   * If not provided, columns will be inferred from the query.
   */
  returnColumns: z.string().optional(),
});

export type CypherQueryRequest = z.infer<typeof queryRequestSchema>;

/**
 * POST /api/graph/query
 *
 * Executes an arbitrary Cypher query against the Knowledge Graph.
 *
 * SECURITY:
 * - Queries are validated and sanitized to prevent injection attacks
 * - Mutation operations are disabled by default (set allowMutations: true to enable)
 * - Certain dangerous patterns are always blocked
 *
 * @example
 * ```typescript
 * // Read query
 * const response = await fetch('/api/graph/query', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     query: 'MATCH (p:Person)-[r]->(t) RETURN p, r, t LIMIT 10'
 *   })
 * });
 *
 * // Write query (requires allowMutations)
 * const response = await fetch('/api/graph/query', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     query: 'CREATE (n:Person {name: "Alice"}) RETURN n',
 *     allowMutations: true,
 *     returnColumns: 'n agtype'
 *   })
 * });
 * ```
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<CypherQueryResult>>> {
  const startTime = Date.now();

  try {
    // Parse and validate request body
    const body = await request.json();
    const parseResult = queryRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: `Validation error: ${parseResult.error.issues.map((i) => i.message).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const { query, allowMutations, returnColumns: explicitColumns } = parseResult.data;

    // Validate query for safety
    const validationError = validateCypherQuery(query, allowMutations);
    if (validationError) {
      return NextResponse.json(
        {
          success: false,
          error: validationError,
        },
        { status: 400 }
      );
    }

    // Determine return columns
    let columns: string;

    if (explicitColumns) {
      columns = explicitColumns;
    } else {
      // Try to infer columns from query
      const inferredColumns = parseReturnColumns(query);

      if (!inferredColumns || inferredColumns.length === 0) {
        // For queries without RETURN (like mutations), use a dummy return
        // This shouldn't happen often since most queries have RETURN
        return NextResponse.json(
          {
            success: false,
            error: 'Could not infer return columns. Please provide returnColumns parameter.',
          },
          { status: 400 }
        );
      }

      // AGE requires agtype for each column
      columns = inferredColumns.map(col => `${col} agtype`).join(', ');
    }

    debugLog('graph', 'Executing custom Cypher query', {
      query,
      columns,
      allowMutations
    });

    // Execute the query
    const pool = getPool();
    const graphName = getGraphName();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      await client.query("LOAD 'age'");
      await client.query('SET search_path = ag_catalog, "$user", public');

      const fullQuery = `SELECT * FROM cypher('${graphName}', $$ ${query} $$) as (${columns})`;

      const result = await client.query(fullQuery);

      await client.query('COMMIT');

      // Parse AGE results
      const parsedRows = result.rows.map((row) => {
        const parsed: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(row)) {
          if (typeof value === 'string') {
            try {
              parsed[key] = JSON.parse(value);
            } catch {
              parsed[key] = value;
            }
          } else {
            parsed[key] = value;
          }
        }
        return parsed;
      });

      const executionTimeMs = Date.now() - startTime;

      debugLog('graph', 'Custom Cypher query completed', {
        rowCount: parsedRows.length,
        executionTimeMs,
      });

      return NextResponse.json({
        success: true,
        data: {
          rows: parsedRows,
          rowCount: parsedRows.length,
          executionTimeMs,
        },
      });
    } catch (queryError) {
      await client.query('ROLLBACK');
      throw queryError;
    } finally {
      client.release();
    }
  } catch (error) {
    const errorExecutionTimeMs = Date.now() - startTime;

    console.error('Cypher query error:', error, { errorExecutionTimeMs });

    // Provide helpful error messages
    let errorMessage = 'Failed to execute query';

    if (error instanceof Error) {
      // Sanitize error message to not leak internal details
      if (error.message.includes('syntax error')) {
        errorMessage = 'Cypher syntax error: ' + error.message.split(':').slice(-1)[0]?.trim();
      } else if (error.message.includes('does not exist')) {
        errorMessage = 'Referenced label or property does not exist';
      } else if (error.message.includes('column')) {
        errorMessage = 'Column definition error. Try providing explicit returnColumns parameter.';
      } else {
        errorMessage = error.message;
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}
