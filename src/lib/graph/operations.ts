// src/lib/graph/operations.ts
// CRUD operations for Knowledge Graph nodes and relations

import { executeCypher } from './client';
import { debugLog } from '@/lib/config';
import type { NodeType, RelationType, GraphNode, GraphRelation } from '@/lib/types';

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

// ============ Node Operations ============

/**
 * Creates a new node in the Knowledge Graph.
 *
 * @param type - The type/label of the node (e.g., 'Person', 'Project')
 * @param id - Unique identifier for the node
 * @param name - Display name for the node
 * @param properties - Additional properties for the node
 * @returns The created node
 */
export async function createNode(
  type: NodeType,
  id: string,
  name: string,
  properties: Record<string, unknown> = {}
): Promise<GraphNode> {
  // Build properties object with required fields
  const allProperties = {
    id,
    name,
    ...properties,
    created_at: new Date().toISOString(),
  };

  // Convert properties to Cypher map format
  const propsString = objectToCypherMap(allProperties);

  const cypher = `CREATE (n:${type} ${propsString}) RETURN n`;

  debugLog('graph', 'Creating node', { type, id, name });

  const results = await executeCypher<{ n: AGENodeResult }>(cypher, 'n agtype');

  if (results.length === 0) {
    throw new Error(`Failed to create node: ${type}:${id}`);
  }

  return parseAGENode(results[0].n, type);
}

/**
 * Gets a node by its ID and type.
 *
 * @param type - The type/label of the node
 * @param id - The node's unique identifier
 * @returns The node if found, null otherwise
 */
export async function getNode(type: NodeType, id: string): Promise<GraphNode | null> {
  const cypher = `MATCH (n:${type} {id: '${escapeString(id)}'}) RETURN n`;

  const results = await executeCypher<{ n: AGENodeResult }>(cypher, 'n agtype');

  if (results.length === 0) {
    return null;
  }

  return parseAGENode(results[0].n, type);
}

/**
 * Gets a node by ID only (without specifying type).
 * Searches all node types.
 */
export async function getNodeById(id: string): Promise<GraphNode | null> {
  const cypher = `MATCH (n {id: '${escapeString(id)}'}) RETURN n, labels(n) as labels`;

  const results = await executeCypher<{ n: AGENodeResult; labels: string[] }>(
    cypher,
    'n agtype, labels agtype'
  );

  if (results.length === 0) {
    return null;
  }

  const nodeType = (results[0].labels?.[0] || 'Person') as NodeType;
  return parseAGENode(results[0].n, nodeType);
}

/**
 * Updates a node's properties.
 *
 * @param type - The type/label of the node
 * @param id - The node's unique identifier
 * @param properties - Properties to update/add
 * @returns The updated node
 */
export async function updateNode(
  type: NodeType,
  id: string,
  properties: Record<string, unknown>
): Promise<GraphNode | null> {
  // Build SET clauses
  const setStatements = Object.entries(properties)
    .map(([key, value]) => `n.${key} = ${valueToCypher(value)}`)
    .join(', ');

  const cypher = `
    MATCH (n:${type} {id: '${escapeString(id)}'})
    SET ${setStatements}
    RETURN n
  `;

  debugLog('graph', 'Updating node', { type, id, properties });

  const results = await executeCypher<{ n: AGENodeResult }>(cypher, 'n agtype');

  if (results.length === 0) {
    return null;
  }

  return parseAGENode(results[0].n, type);
}

/**
 * Deletes a node and all its relationships.
 *
 * @param type - The type/label of the node
 * @param id - The node's unique identifier
 * @returns True if node was deleted, false if not found
 */
export async function deleteNode(type: NodeType, id: string): Promise<boolean> {
  const cypher = `
    MATCH (n:${type} {id: '${escapeString(id)}'})
    DETACH DELETE n
    RETURN count(n) as deleted
  `;

  debugLog('graph', 'Deleting node', { type, id });

  const results = await executeCypher<{ deleted: number }>(cypher, 'deleted agtype');

  return (results[0]?.deleted ?? 0) > 0;
}

/**
 * Checks if a node exists.
 */
export async function nodeExists(type: NodeType, id: string): Promise<boolean> {
  const cypher = `MATCH (n:${type} {id: '${escapeString(id)}'}) RETURN count(n) as count`;
  const results = await executeCypher<{ count: number }>(cypher, 'count agtype');
  return (results[0]?.count ?? 0) > 0;
}

/**
 * Creates a node if it doesn't exist, or returns the existing one.
 * This is idempotent and safe for concurrent calls.
 */
export async function upsertNode(
  type: NodeType,
  id: string,
  name: string,
  properties: Record<string, unknown> = {}
): Promise<{ node: GraphNode; isNew: boolean }> {
  // Check if node exists
  const existing = await getNode(type, id);

  if (existing) {
    // Update with new properties if any
    if (Object.keys(properties).length > 0) {
      const updated = await updateNode(type, id, properties);
      return { node: updated || existing, isNew: false };
    }
    return { node: existing, isNew: false };
  }

  // Create new node
  const node = await createNode(type, id, name, properties);
  return { node, isNew: true };
}

// ============ Relation Operations ============

/**
 * Creates a relation between two nodes.
 *
 * @param sourceType - Source node type
 * @param sourceId - Source node ID
 * @param targetType - Target node type
 * @param targetId - Target node ID
 * @param relationType - Type of the relationship
 * @param properties - Additional properties for the relation
 * @returns The created relation
 */
export async function createRelation(
  sourceType: NodeType,
  sourceId: string,
  targetType: NodeType,
  targetId: string,
  relationType: RelationType,
  properties: Record<string, unknown> = {}
): Promise<GraphRelation> {
  const allProperties = {
    ...properties,
    created_at: new Date().toISOString(),
  };

  const propsString = Object.keys(allProperties).length > 0
    ? objectToCypherMap(allProperties)
    : '';

  const cypher = `
    MATCH (a:${sourceType} {id: '${escapeString(sourceId)}'}),
          (b:${targetType} {id: '${escapeString(targetId)}'})
    CREATE (a)-[r:${relationType} ${propsString}]->(b)
    RETURN r, id(a) as source_id, id(b) as target_id
  `;

  debugLog('graph', 'Creating relation', { sourceId, targetId, relationType });

  const results = await executeCypher<{
    r: AGERelationResult;
    source_id: number;
    target_id: number;
  }>(cypher, 'r agtype, source_id agtype, target_id agtype');

  if (results.length === 0) {
    throw new Error(
      `Failed to create relation: ${sourceType}:${sourceId} -[${relationType}]-> ${targetType}:${targetId}`
    );
  }

  return parseAGERelation(results[0].r, sourceId, targetId, relationType);
}

/**
 * Creates a relation using node IDs only (without specifying types).
 * Useful when you don't know the node types but have the IDs.
 */
export async function createRelationByIds(
  sourceId: string,
  targetId: string,
  relationType: RelationType,
  properties: Record<string, unknown> = {}
): Promise<GraphRelation> {
  const allProperties = {
    ...properties,
    created_at: new Date().toISOString(),
  };

  const propsString = Object.keys(allProperties).length > 0
    ? objectToCypherMap(allProperties)
    : '';

  const cypher = `
    MATCH (a {id: '${escapeString(sourceId)}'}),
          (b {id: '${escapeString(targetId)}'})
    CREATE (a)-[r:${relationType} ${propsString}]->(b)
    RETURN r
  `;

  debugLog('graph', 'Creating relation by IDs', { sourceId, targetId, relationType });

  const results = await executeCypher<{ r: AGERelationResult }>(cypher, 'r agtype');

  if (results.length === 0) {
    throw new Error(
      `Failed to create relation: ${sourceId} -[${relationType}]-> ${targetId}`
    );
  }

  return parseAGERelation(results[0].r, sourceId, targetId, relationType);
}

/**
 * Gets all relations of a specific type between two nodes.
 */
export async function getRelations(
  sourceId: string,
  targetId: string,
  relationType?: RelationType
): Promise<GraphRelation[]> {
  const relationMatch = relationType ? `:${relationType}` : '';
  const cypher = `
    MATCH (a {id: '${escapeString(sourceId)}'})-[r${relationMatch}]->(b {id: '${escapeString(targetId)}'})
    RETURN r, type(r) as rel_type
  `;

  const results = await executeCypher<{ r: AGERelationResult; rel_type: string }>(
    cypher,
    'r agtype, rel_type agtype'
  );

  return results.map((row) =>
    parseAGERelation(row.r, sourceId, targetId, row.rel_type as RelationType)
  );
}

/**
 * Checks if a relation exists between two nodes.
 */
export async function relationExists(
  sourceId: string,
  targetId: string,
  relationType: RelationType
): Promise<boolean> {
  const cypher = `
    MATCH (a {id: '${escapeString(sourceId)}'})-[r:${relationType}]->(b {id: '${escapeString(targetId)}'})
    RETURN count(r) as count
  `;

  const results = await executeCypher<{ count: number }>(cypher, 'count agtype');
  return (results[0]?.count ?? 0) > 0;
}

/**
 * Deletes a relation between two nodes.
 */
export async function deleteRelation(
  sourceId: string,
  targetId: string,
  relationType: RelationType
): Promise<boolean> {
  const cypher = `
    MATCH (a {id: '${escapeString(sourceId)}'})-[r:${relationType}]->(b {id: '${escapeString(targetId)}'})
    DELETE r
    RETURN count(r) as deleted
  `;

  debugLog('graph', 'Deleting relation', { sourceId, targetId, relationType });

  const results = await executeCypher<{ deleted: number }>(cypher, 'deleted agtype');
  return (results[0]?.deleted ?? 0) > 0;
}

/**
 * Creates a relation if it doesn't exist.
 * This is idempotent.
 */
export async function upsertRelation(
  sourceType: NodeType,
  sourceId: string,
  targetType: NodeType,
  targetId: string,
  relationType: RelationType,
  properties: Record<string, unknown> = {}
): Promise<{ relation: GraphRelation; isNew: boolean }> {
  const exists = await relationExists(sourceId, targetId, relationType);

  if (exists) {
    const relations = await getRelations(sourceId, targetId, relationType);
    return { relation: relations[0], isNew: false };
  }

  const relation = await createRelation(
    sourceType,
    sourceId,
    targetType,
    targetId,
    relationType,
    properties
  );

  return { relation, isNew: true };
}

// ============ Helper Functions ============

/**
 * Escapes a string for use in Cypher queries.
 */
function escapeString(str: string): string {
  return str.replace(/'/g, "\\'").replace(/\\/g, '\\\\');
}

/**
 * Converts a JavaScript value to a Cypher literal.
 */
function valueToCypher(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'string') {
    return `'${escapeString(value)}'`;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value instanceof Date) {
    return `'${value.toISOString()}'`;
  }
  if (Array.isArray(value)) {
    return `[${value.map(valueToCypher).join(', ')}]`;
  }
  // Object - convert to map
  return objectToCypherMap(value as Record<string, unknown>);
}

/**
 * Converts a JavaScript object to a Cypher map literal.
 */
function objectToCypherMap(obj: Record<string, unknown>): string {
  const entries = Object.entries(obj)
    .map(([key, value]) => `${key}: ${valueToCypher(value)}`)
    .join(', ');
  return `{${entries}}`;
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
