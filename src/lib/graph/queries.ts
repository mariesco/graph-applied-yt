// src/lib/graph/queries.ts
// Query functions for Knowledge Graph retrieval and statistics

import { executeCypher } from './client';
import { debugLog } from '@/lib/config';
import type {
  NodeType,
  RelationType,
  GraphNode,
  GraphRelation,
  KnowledgeGraph,
  GraphStats,
} from '@/lib/types';

// ============ Type Definitions for AGE Results ============

interface AGENodeResult {
  id: number;
  label: string;
  properties: Record<string, unknown>;
}

interface AGERelationResult {
  id: number;
  label: string;
  start_id: number;
  end_id: number;
  properties: Record<string, unknown>;
}

// ============ Full Graph Queries ============

/**
 * Gets the complete Knowledge Graph with all nodes and relations.
 * Used for visualization.
 *
 * @returns Complete graph with all nodes and relations
 */
export async function getFullGraph(): Promise<KnowledgeGraph> {
  debugLog('graph', 'Fetching full graph');

  // Get all nodes with their labels and properties explicitly
  // AGE stores properties inside the vertex structure, but we need to extract them properly
  const nodeQuery = `
    MATCH (n)
    RETURN n.id as node_id, n.name as node_name, labels(n) as labels, properties(n) as props
  `;
  const nodeResults = await executeCypher<{
    node_id: string;
    node_name: string;
    labels: string[];
    props: Record<string, unknown>;
  }>(nodeQuery, 'node_id agtype, node_name agtype, labels agtype, props agtype');

  // Get all relations with explicit source/target IDs
  const relQuery = `
    MATCH (a)-[r]->(b)
    RETURN id(r) as rel_id, type(r) as rel_type, a.id as source_id, b.id as target_id, properties(r) as props
  `;
  const relResults = await executeCypher<{
    rel_id: number;
    rel_type: string;
    source_id: string;
    target_id: string;
    props: Record<string, unknown>;
  }>(relQuery, 'rel_id agtype, rel_type agtype, source_id agtype, target_id agtype, props agtype');

  // Parse nodes - use explicitly extracted properties
  const nodes: GraphNode[] = nodeResults.map((row) => {
    const nodeType = (row.labels?.[0] || 'Person') as NodeType;
    const nodeId = String(row.node_id || '');
    const nodeName = String(row.node_name || nodeId);
    const props = row.props || {};

    return {
      id: nodeId,
      type: nodeType,
      name: nodeName,
      properties: { ...props },
      createdAt: props.created_at ? new Date(String(props.created_at)) : undefined,
    };
  });

  // Parse relations
  const relations: GraphRelation[] = relResults.map((row) => {
    const props = row.props || {};
    return {
      id: String(row.rel_id),
      source: String(row.source_id),
      target: String(row.target_id),
      type: row.rel_type as RelationType,
      properties: { ...props },
      createdAt: props.created_at ? new Date(String(props.created_at)) : undefined,
    };
  });

  debugLog('graph', 'Full graph fetched', {
    nodeCount: nodes.length,
    relationCount: relations.length,
  });

  return { nodes, relations };
}

/**
 * Gets all nodes of a specific type.
 */
export async function getNodesByType(type: NodeType): Promise<GraphNode[]> {
  const cypher = `MATCH (n:${type}) RETURN n`;
  const results = await executeCypher<{ n: AGENodeResult }>(cypher, 'n agtype');

  return results.map((row) => parseAGENode(row.n, type));
}

/**
 * Gets all nodes connected to a specific node (1 hop).
 */
export async function getConnectedNodes(nodeId: string): Promise<GraphNode[]> {
  const cypher = `
    MATCH (a {id: '${escapeString(nodeId)}'})-[r]-(b)
    RETURN DISTINCT b, labels(b) as labels
  `;

  const results = await executeCypher<{
    b: AGENodeResult;
    labels: string[];
  }>(cypher, 'b agtype, labels agtype');

  return results.map((row) => {
    const nodeType = (row.labels?.[0] || 'Person') as NodeType;
    return parseAGENode(row.b, nodeType);
  });
}

// ============ Context Queries (for Agent Prompts) ============

/**
 * Gets the context around a user node for use in LLM prompts.
 * Fetches nodes up to a specified depth from the user.
 *
 * @param userId - The user node ID (default: 'user')
 * @param depth - How many hops to traverse (default: 2)
 * @returns Subgraph centered on the user
 */
export async function getContext(
  userId: string = 'user',
  depth: number = 2
): Promise<KnowledgeGraph> {
  debugLog('graph', 'Fetching context', { userId, depth });

  // Get nodes within N hops of the user, explicitly extracting properties
  const nodeQuery = `
    MATCH (u:Person {id: '${escapeString(userId)}'})-[*1..${depth}]-(related)
    RETURN DISTINCT related.id as node_id, related.name as node_name, labels(related) as labels, properties(related) as props
    UNION
    MATCH (u:Person {id: '${escapeString(userId)}'})
    RETURN u.id as node_id, u.name as node_name, labels(u) as labels, properties(u) as props
  `;

  const nodeResults = await executeCypher<{
    node_id: string;
    node_name: string;
    labels: string[];
    props: Record<string, unknown>;
  }>(nodeQuery, 'node_id agtype, node_name agtype, labels agtype, props agtype');

  // Build set of node IDs in context
  const nodeIds = new Set(
    nodeResults.map((row) => String(row.node_id))
  );

  // Get relations between nodes in context
  const relQuery = `
    MATCH (u:Person {id: '${escapeString(userId)}'})-[*1..${depth}]-(a)
    MATCH (a)-[r]->(b)
    WHERE a.id IN [${[...nodeIds].map((id) => `'${escapeString(String(id))}'`).join(', ')}]
      AND b.id IN [${[...nodeIds].map((id) => `'${escapeString(String(id))}'`).join(', ')}]
    RETURN DISTINCT r, type(r) as rel_type, a.id as source_id, b.id as target_id
  `;

  // Only run relation query if we have nodes
  let relResults: Array<{
    r: AGERelationResult;
    rel_type: string;
    source_id: string;
    target_id: string;
  }> = [];

  if (nodeIds.size > 0) {
    try {
      relResults = await executeCypher<{
        r: AGERelationResult;
        rel_type: string;
        source_id: string;
        target_id: string;
      }>(relQuery, 'r agtype, rel_type agtype, source_id agtype, target_id agtype');
    } catch (error) {
      // If the complex relation query fails, try a simpler approach
      debugLog('graph', 'Complex relation query failed, using fallback', error);
      relResults = [];
    }
  }

  // Parse results - use explicitly extracted properties like getFullGraph
  const nodes: GraphNode[] = nodeResults.map((row) => {
    const nodeType = (row.labels?.[0] || 'Person') as NodeType;
    const nodeId = String(row.node_id || '');
    const nodeName = String(row.node_name || nodeId);
    const props = row.props || {};

    return {
      id: nodeId,
      type: nodeType,
      name: nodeName,
      properties: { ...props },
      createdAt: props.created_at ? new Date(String(props.created_at)) : undefined,
    };
  });

  const relations: GraphRelation[] = relResults.map((row) =>
    parseAGERelation(
      row.r,
      String(row.source_id),
      String(row.target_id),
      row.rel_type as RelationType
    )
  );

  debugLog('graph', 'Context fetched', {
    nodeCount: nodes.length,
    relationCount: relations.length,
  });

  return { nodes, relations };
}

/**
 * Generates a text representation of the user's context for LLM prompts.
 * This is what gets injected into the with-KG agent's system prompt.
 */
export async function getContextAsText(
  userId: string = 'user',
  depth: number = 2
): Promise<string> {
  const context = await getContext(userId, depth);

  if (context.nodes.length === 0) {
    return 'No context available yet.';
  }

  const lines: string[] = ['Known information about the user:'];

  // Group nodes by type
  const nodesByType = new Map<NodeType, GraphNode[]>();
  for (const node of context.nodes) {
    const existing = nodesByType.get(node.type) || [];
    existing.push(node);
    nodesByType.set(node.type, existing);
  }

  // Format each node type
  for (const [type, nodes] of nodesByType) {
    lines.push(`\n${type}s:`);
    for (const node of nodes) {
      const propsStr = formatNodeProperties(node);
      lines.push(`  - ${node.name}${propsStr ? ` (${propsStr})` : ''}`);
    }
  }

  // Format relationships
  if (context.relations.length > 0) {
    lines.push('\nRelationships:');

    // Create a map of node IDs to names for display
    const nodeNames = new Map(context.nodes.map((n) => [n.id, n.name]));

    for (const rel of context.relations) {
      const sourceName = nodeNames.get(rel.source) || rel.source;
      const targetName = nodeNames.get(rel.target) || rel.target;
      const relLabel = formatRelationType(rel.type);
      lines.push(`  - ${sourceName} ${relLabel} ${targetName}`);
    }
  }

  return lines.join('\n');
}

// ============ Statistics Queries ============

/**
 * Gets statistics about the Knowledge Graph.
 */
export async function getGraphStats(): Promise<GraphStats> {
  debugLog('graph', 'Fetching graph stats');

  // Get total node count and breakdown by type
  const nodeStatsQuery = `
    MATCH (n)
    RETURN labels(n)[0] as node_type, count(n) as count
  `;

  const nodeStats = await executeCypher<{
    node_type: string;
    count: number;
  }>(nodeStatsQuery, 'node_type agtype, count agtype');

  // Get total relation count and breakdown by type
  const relStatsQuery = `
    MATCH ()-[r]->()
    RETURN type(r) as rel_type, count(r) as count
  `;

  const relStats = await executeCypher<{
    rel_type: string;
    count: number;
  }>(relStatsQuery, 'rel_type agtype, count agtype');

  // Build stats object
  let totalNodes = 0;
  const nodesByType: Partial<Record<NodeType, number>> = {};
  for (const row of nodeStats) {
    const count = Number(row.count) || 0;
    totalNodes += count;
    if (row.node_type) {
      nodesByType[row.node_type as NodeType] = count;
    }
  }

  let totalRelations = 0;
  const relationsByType: Partial<Record<RelationType, number>> = {};
  for (const row of relStats) {
    const count = Number(row.count) || 0;
    totalRelations += count;
    if (row.rel_type) {
      relationsByType[row.rel_type as RelationType] = count;
    }
  }

  const stats: GraphStats = {
    totalNodes,
    totalRelations,
    nodesByType,
    relationsByType,
  };

  debugLog('graph', 'Graph stats', stats);

  return stats;
}

// ============ Reset/Clear Operations ============

/**
 * Clears all nodes and relations from the Knowledge Graph.
 * Use with caution!
 */
export async function resetGraph(): Promise<void> {
  debugLog('graph', 'Resetting graph - deleting all nodes and relations');

  const cypher = 'MATCH (n) DETACH DELETE n RETURN count(n) as deleted';

  const results = await executeCypher<{ deleted: number }>(cypher, 'deleted agtype');

  debugLog('graph', 'Graph reset complete', { deletedNodes: results[0]?.deleted || 0 });
}

/**
 * Deletes all nodes of a specific type.
 */
export async function clearNodesByType(type: NodeType): Promise<number> {
  const cypher = `
    MATCH (n:${type})
    DETACH DELETE n
    RETURN count(n) as deleted
  `;

  const results = await executeCypher<{ deleted: number }>(cypher, 'deleted agtype');
  const deleted = results[0]?.deleted || 0;

  debugLog('graph', 'Cleared nodes by type', { type, deleted });

  return deleted;
}

// ============ Search Queries ============

/**
 * Searches nodes by name (case-insensitive contains).
 */
export async function searchNodes(
  searchTerm: string,
  nodeType?: NodeType
): Promise<GraphNode[]> {
  const typeFilter = nodeType ? `:${nodeType}` : '';
  const cypher = `
    MATCH (n${typeFilter})
    WHERE toLower(n.name) CONTAINS toLower('${escapeString(searchTerm)}')
    RETURN n, labels(n) as labels
    LIMIT 50
  `;

  const results = await executeCypher<{
    n: AGENodeResult;
    labels: string[];
  }>(cypher, 'n agtype, labels agtype');

  return results.map((row) => {
    const type = (row.labels?.[0] || nodeType || 'Person') as NodeType;
    return parseAGENode(row.n, type);
  });
}

// ============ Helper Functions ============

/**
 * Escapes a string for use in Cypher queries.
 */
function escapeString(str: string): string {
  return str.replace(/'/g, "\\'").replace(/\\/g, '\\\\');
}

/**
 * Parses an AGE node result into a GraphNode.
 */
function parseAGENode(ageNode: AGENodeResult, type: NodeType): GraphNode {
  const props = ageNode.properties || {};

  return {
    id: String(props.id || ageNode.id),
    type,
    name: String(props.name || ''),
    properties: { ...props },
    createdAt: props.created_at ? new Date(String(props.created_at)) : undefined,
  };
}

/**
 * Parses an AGE relation result into a GraphRelation.
 */
function parseAGERelation(
  ageRelation: AGERelationResult,
  sourceId: string,
  targetId: string,
  type: RelationType
): GraphRelation {
  const props = ageRelation.properties || {};

  return {
    id: String(ageRelation.id),
    source: sourceId,
    target: targetId,
    type,
    properties: { ...props },
    createdAt: props.created_at ? new Date(String(props.created_at)) : undefined,
  };
}

/**
 * Formats node properties for display (excluding id, name, created_at).
 */
function formatNodeProperties(node: GraphNode): string {
  const excluded = ['id', 'name', 'created_at'];
  const props = Object.entries(node.properties)
    .filter(([key]) => !excluded.includes(key))
    .map(([key, value]) => `${key}: ${value}`)
    .slice(0, 3); // Limit to 3 properties

  return props.join(', ');
}

/**
 * Formats a relation type for human-readable display.
 */
function formatRelationType(type: RelationType): string {
  // Convert SNAKE_CASE to readable format
  return type.toLowerCase().replace(/_/g, ' ');
}
