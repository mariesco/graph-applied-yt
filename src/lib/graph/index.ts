// src/lib/graph/index.ts
// Apache AGE Knowledge Graph client and operations

// Client exports - core graph database functions
export {
  executeCypher,
  executeCypherMutation,
  testGraphConnection,
  ensureGraphExists,
  getGraphInfo,
} from './client';

// Operation exports - CRUD for nodes and relations
export {
  // Node operations
  createNode,
  getNode,
  getNodeById,
  updateNode,
  deleteNode,
  nodeExists,
  upsertNode,
  // Relation operations
  createRelation,
  createRelationByIds,
  getRelations,
  relationExists,
  deleteRelation,
  upsertRelation,
} from './operations';

// Query exports - graph retrieval and statistics
export {
  // Full graph queries
  getFullGraph,
  getNodesByType,
  getConnectedNodes,
  // Context queries (for agent prompts)
  getContext,
  getContextAsText,
  // Statistics
  getGraphStats,
  // Reset/clear
  resetGraph,
  clearNodesByType,
  // Search
  searchNodes,
} from './queries';
