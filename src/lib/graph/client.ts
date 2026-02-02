// src/lib/graph/client.ts
// Apache AGE graph client for Knowledge Graph operations

import { getPool } from '@/lib/db/client';
import { getGraphName, debugLog } from '@/lib/config';

/**
 * Result type for AGE Cypher queries.
 * AGE returns results as agtype JSON strings that need parsing.
 */
export interface AGEQueryResult {
  [key: string]: string; // AGE returns agtype as JSON strings
}

/**
 * Executes a Cypher query using Apache AGE.
 * This handles the AGE-specific setup (LOAD, SET search_path) and result parsing.
 *
 * @param cypher - The Cypher query to execute
 * @param returnColumns - Column definitions for the RETURN clause (e.g., "n agtype, r agtype")
 * @returns Parsed results from the query
 */
export async function executeCypher<T = unknown>(
  cypher: string,
  returnColumns: string
): Promise<T[]> {
  const pool = getPool();
  const graphName = getGraphName();

  // AGE requires loading the extension and setting the search path for each session
  // We wrap this in a transaction to ensure consistent state
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Load AGE extension and set search path
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');

    // Build the full query with AGE's cypher() function
    const fullQuery = `SELECT * FROM cypher('${graphName}', $$ ${cypher} $$) as (${returnColumns})`;

    debugLog('graph', 'Executing Cypher query', { cypher, graphName });

    const result = await client.query(fullQuery);

    await client.query('COMMIT');

    // Parse AGE results - they come as JSON strings (agtype)
    const parsedResults = result.rows.map((row) => {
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
      return parsed as T;
    });

    debugLog('graph', 'Cypher query result', { rowCount: parsedResults.length });

    return parsedResults;
  } catch (error) {
    await client.query('ROLLBACK');
    debugLog('graph', 'Cypher query failed', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Executes a Cypher query that doesn't return results (CREATE, DELETE without RETURN).
 * Still uses AGE's cypher() function but with a dummy return.
 */
export async function executeCypherMutation(cypher: string): Promise<void> {
  const pool = getPool();
  const graphName = getGraphName();

  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');

    // For mutations that don't return anything, we add a dummy return
    // AGE requires a RETURN clause or use of ag_catalog functions
    const fullQuery = `SELECT * FROM cypher('${graphName}', $$ ${cypher} $$) as (result agtype)`;

    debugLog('graph', 'Executing Cypher mutation', { cypher, graphName });

    await client.query(fullQuery);
    await client.query('COMMIT');

    debugLog('graph', 'Cypher mutation completed');
  } catch (error) {
    await client.query('ROLLBACK');
    debugLog('graph', 'Cypher mutation failed', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Tests the graph database connection and AGE extension.
 * Returns true if AGE is working correctly.
 */
export async function testGraphConnection(): Promise<boolean> {
  try {
    const pool = getPool();
    const client = await pool.connect();

    try {
      await client.query("LOAD 'age'");
      await client.query('SET search_path = ag_catalog, "$user", public');

      // Test that the graph exists
      const graphName = getGraphName();
      const result = await client.query(
        "SELECT * FROM ag_catalog.ag_graph WHERE name = $1",
        [graphName]
      );

      const graphExists = result.rows.length > 0;
      debugLog('graph', 'Graph connection test', { graphName, exists: graphExists });

      return graphExists;
    } finally {
      client.release();
    }
  } catch (error) {
    debugLog('graph', 'Graph connection test failed', error);
    return false;
  }
}

/**
 * Creates the graph if it doesn't exist.
 * This is idempotent and safe to call multiple times.
 */
export async function ensureGraphExists(): Promise<boolean> {
  try {
    const pool = getPool();
    const client = await pool.connect();

    try {
      await client.query("LOAD 'age'");
      await client.query('SET search_path = ag_catalog, "$user", public');

      const graphName = getGraphName();

      // Check if graph exists
      const result = await client.query(
        "SELECT * FROM ag_catalog.ag_graph WHERE name = $1",
        [graphName]
      );

      if (result.rows.length === 0) {
        // Create the graph
        await client.query(`SELECT create_graph('${graphName}')`);
        debugLog('graph', 'Graph created', { graphName });
      } else {
        debugLog('graph', 'Graph already exists', { graphName });
      }

      return true;
    } finally {
      client.release();
    }
  } catch (error) {
    debugLog('graph', 'Failed to ensure graph exists', error);
    return false;
  }
}

/**
 * Gets statistics about the current graph.
 * Returns node count, relation count, and available labels.
 */
export async function getGraphInfo(): Promise<{
  graphName: string;
  exists: boolean;
  nodeCount?: number;
  relationCount?: number;
}> {
  const graphName = getGraphName();

  try {
    const exists = await testGraphConnection();

    if (!exists) {
      return { graphName, exists: false };
    }

    // Get node count
    const nodeResult = await executeCypher<{ count: number }>(
      'MATCH (n) RETURN count(n) as count',
      'count agtype'
    );

    // Get relation count
    const relResult = await executeCypher<{ count: number }>(
      'MATCH ()-[r]->() RETURN count(r) as count',
      'count agtype'
    );

    return {
      graphName,
      exists: true,
      nodeCount: nodeResult[0]?.count ?? 0,
      relationCount: relResult[0]?.count ?? 0,
    };
  } catch (error) {
    debugLog('graph', 'Failed to get graph info', error);
    return { graphName, exists: false };
  }
}
