// tests/integration/graph-operations.test.ts
// Integration tests for Apache AGE graph database operations

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import {
  testGraphConnection,
  ensureGraphExists,
  executeCypher,
  getGraphInfo,
} from '@/lib/graph/client';
import {
  createNode,
  getNode,
  getNodeById,
  updateNode,
  deleteNode,
  nodeExists,
  upsertNode,
  createRelation,
  createRelationByIds,
  getRelations,
  relationExists,
  deleteRelation,
  upsertRelation,
} from '@/lib/graph/operations';
import {
  getFullGraph,
  getContext,
  getContextAsText,
  getGraphStats,
  resetGraph,
  clearNodesByType,
  searchNodes,
} from '@/lib/graph/queries';
import type { NodeType, RelationType } from '@/lib/types';

/**
 * Integration tests for graph operations.
 *
 * These tests require a running PostgreSQL instance with Apache AGE extension.
 *
 * To run these tests:
 * 1. Start the database: `docker compose up -d postgres`
 * 2. Run: `npm test -- tests/integration/graph-operations.test.ts`
 *
 * The tests use a separate test prefix to avoid conflicts with production data.
 */

// Test prefixes for isolation
const TEST_PREFIX = 'test_integration_';
let graphAvailable = false;

// Helper to create unique test IDs
function testId(name: string): string {
  return `${TEST_PREFIX}${name}_${Date.now()}`;
}

describe('Graph Operations Integration', () => {
  // Check graph availability before running tests
  beforeAll(async () => {
    try {
      graphAvailable = await testGraphConnection();
      if (graphAvailable) {
        // Ensure graph exists
        await ensureGraphExists();
      }
    } catch (error) {
      console.log('Graph database not available:', error);
      graphAvailable = false;
    }
  });

  // Clean up test nodes after all tests
  afterAll(async () => {
    if (!graphAvailable) return;

    try {
      // Delete all test nodes
      await executeCypher(
        `MATCH (n) WHERE n.id STARTS WITH '${TEST_PREFIX}' DETACH DELETE n RETURN count(n) as deleted`,
        'deleted agtype'
      );
    } catch (error) {
      console.log('Cleanup failed:', error);
    }
  });

  describe('Connection', () => {
    it('should test graph connection', async () => {
      const result = await testGraphConnection();
      expect(typeof result).toBe('boolean');
    });

    it('should ensure graph exists', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const result = await ensureGraphExists();
      expect(result).toBe(true);
    });

    it('should get graph info', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const info = await getGraphInfo();
      expect(info).toHaveProperty('graphName');
      expect(info).toHaveProperty('exists');
      expect(typeof info.exists).toBe('boolean');
    });
  });

  describe('Node Operations', () => {
    it('should create a node', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const nodeId = testId('person');
      const node = await createNode('Person', nodeId, 'Test Person', {
        age: 30,
        occupation: 'Developer',
      });

      expect(node).toBeDefined();
      expect(node.id).toBe(nodeId);
      expect(node.type).toBe('Person');
      expect(node.name).toBe('Test Person');
      expect(node.properties.age).toBe(30);
      expect(node.properties.occupation).toBe('Developer');
    });

    it('should get a node by type and id', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const nodeId = testId('get_person');
      await createNode('Person', nodeId, 'Get Test');

      const retrieved = await getNode('Person', nodeId);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe(nodeId);
      expect(retrieved?.name).toBe('Get Test');
    });

    it('should get a node by id only', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const nodeId = testId('getbyid_person');
      await createNode('Person', nodeId, 'Get By ID Test');

      const retrieved = await getNodeById(nodeId);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe(nodeId);
    });

    it('should return null for non-existent node', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const retrieved = await getNode('Person', 'non_existent_node_12345');
      expect(retrieved).toBeNull();
    });

    it('should update a node', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const nodeId = testId('update_person');
      await createNode('Person', nodeId, 'Update Test', { status: 'initial' });

      const updated = await updateNode('Person', nodeId, { status: 'updated', newProp: 'value' });
      expect(updated).not.toBeNull();
      expect(updated?.properties.status).toBe('updated');
      expect(updated?.properties.newProp).toBe('value');
    });

    it('should check if node exists', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const nodeId = testId('exists_person');
      await createNode('Person', nodeId, 'Exists Test');

      const exists = await nodeExists('Person', nodeId);
      expect(exists).toBe(true);

      const notExists = await nodeExists('Person', 'non_existent_12345');
      expect(notExists).toBe(false);
    });

    it('should delete a node', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const nodeId = testId('delete_person');
      await createNode('Person', nodeId, 'Delete Test');

      const deleted = await deleteNode('Person', nodeId);
      expect(deleted).toBe(true);

      const exists = await nodeExists('Person', nodeId);
      expect(exists).toBe(false);
    });

    it('should upsert a node (create if not exists)', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const nodeId = testId('upsert_new');
      const { node, isNew } = await upsertNode('Person', nodeId, 'Upsert New', { role: 'test' });

      expect(isNew).toBe(true);
      expect(node.id).toBe(nodeId);
      expect(node.name).toBe('Upsert New');
    });

    it('should upsert a node (update if exists)', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const nodeId = testId('upsert_existing');
      await createNode('Person', nodeId, 'Original', { version: 1 });

      const { node, isNew } = await upsertNode('Person', nodeId, 'Updated', { version: 2 });

      expect(isNew).toBe(false);
      expect(node.id).toBe(nodeId);
      expect(node.properties.version).toBe(2);
    });

    it('should create nodes of different types', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const types: NodeType[] = ['Person', 'Project', 'Company', 'Technology', 'Location'];

      for (const type of types) {
        const nodeId = testId(`${type.toLowerCase()}_type`);
        const node = await createNode(type, nodeId, `Test ${type}`);

        expect(node.type).toBe(type);
        expect(node.id).toBe(nodeId);
      }
    });
  });

  describe('Relation Operations', () => {
    let sourceId: string;
    let targetId: string;

    beforeEach(async () => {
      if (!graphAvailable) return;

      // Create test nodes for relations
      sourceId = testId('rel_source');
      targetId = testId('rel_target');
      await createNode('Person', sourceId, 'Relation Source');
      await createNode('Project', targetId, 'Relation Target');
    });

    it('should create a relation between nodes', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const relation = await createRelation(
        'Person',
        sourceId,
        'Project',
        targetId,
        'OWNS',
        { role: 'creator' }
      );

      expect(relation).toBeDefined();
      expect(relation.source).toBe(sourceId);
      expect(relation.target).toBe(targetId);
      expect(relation.type).toBe('OWNS');
      expect(relation.properties.role).toBe('creator');
    });

    it('should create relation by IDs only', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const relation = await createRelationByIds(
        sourceId,
        targetId,
        'MANAGES',
        { since: '2024' }
      );

      expect(relation).toBeDefined();
      expect(relation.source).toBe(sourceId);
      expect(relation.target).toBe(targetId);
      expect(relation.type).toBe('MANAGES');
    });

    it('should get relations between nodes', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      await createRelationByIds(sourceId, targetId, 'WORKS_WITH');

      const relations = await getRelations(sourceId, targetId, 'WORKS_WITH');
      expect(relations.length).toBeGreaterThan(0);
      expect(relations[0].type).toBe('WORKS_WITH');
    });

    it('should check if relation exists', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      await createRelationByIds(sourceId, targetId, 'KNOWS');

      const exists = await relationExists(sourceId, targetId, 'KNOWS');
      expect(exists).toBe(true);

      const notExists = await relationExists(sourceId, targetId, 'PREFERS');
      expect(notExists).toBe(false);
    });

    it('should delete a relation', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      await createRelationByIds(sourceId, targetId, 'USES');

      const deleted = await deleteRelation(sourceId, targetId, 'USES');
      expect(deleted).toBe(true);

      const exists = await relationExists(sourceId, targetId, 'USES');
      expect(exists).toBe(false);
    });

    it('should upsert a relation', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      // First upsert - should create
      const { relation: rel1, isNew: isNew1 } = await upsertRelation(
        'Person',
        sourceId,
        'Project',
        targetId,
        'INTERESTED_IN'
      );

      expect(isNew1).toBe(true);
      expect(rel1.type).toBe('INTERESTED_IN');

      // Second upsert - should return existing
      const { relation: rel2, isNew: isNew2 } = await upsertRelation(
        'Person',
        sourceId,
        'Project',
        targetId,
        'INTERESTED_IN'
      );

      expect(isNew2).toBe(false);
      expect(rel2.type).toBe('INTERESTED_IN');
    });

    it('should throw when creating relation with non-existent nodes', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      await expect(
        createRelationByIds('non_existent_1', 'non_existent_2', 'KNOWS')
      ).rejects.toThrow();
    });
  });

  describe('Query Operations', () => {
    let userId: string;
    let projectId: string;

    beforeAll(async () => {
      if (!graphAvailable) return;

      // Create a test user and related entities
      userId = testId('query_user');
      projectId = testId('query_project');

      await createNode('Person', userId, 'Query User', { occupation: 'Engineer' });
      await createNode('Project', projectId, 'Query Project');
      await createRelationByIds(userId, projectId, 'OWNS');
    });

    it('should get full graph', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const graph = await getFullGraph();

      expect(graph).toHaveProperty('nodes');
      expect(graph).toHaveProperty('relations');
      expect(Array.isArray(graph.nodes)).toBe(true);
      expect(Array.isArray(graph.relations)).toBe(true);
    });

    it('should get graph stats', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const stats = await getGraphStats();

      expect(stats).toHaveProperty('totalNodes');
      expect(stats).toHaveProperty('totalRelations');
      expect(stats).toHaveProperty('nodesByType');
      expect(stats).toHaveProperty('relationsByType');
      expect(typeof stats.totalNodes).toBe('number');
      expect(typeof stats.totalRelations).toBe('number');
    });

    it('should get context around a node', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const context = await getContext(userId, 2);

      expect(context).toHaveProperty('nodes');
      expect(context).toHaveProperty('relations');
      expect(context.nodes.length).toBeGreaterThan(0);
    });

    it('should get context as text', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const textContext = await getContextAsText(userId, 2);

      expect(typeof textContext).toBe('string');
      // The text should contain information about the user
      if (textContext.length > 0) {
        expect(textContext).toContain('Person');
      }
    });

    it('should search nodes by name', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      const results = await searchNodes('Query User');

      expect(Array.isArray(results)).toBe(true);
      // Should find the test user
      const found = results.find((n) => n.id === userId);
      expect(found).toBeDefined();
    });
  });

  describe('Graph Reset', () => {
    it('should clear nodes by type', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      // Create test nodes to be reset
      const resetId = testId('reset_node');
      await createNode('Topic', resetId, 'Reset Test');

      // Verify node exists
      let exists = await nodeExists('Topic', resetId);
      expect(exists).toBe(true);

      // Clear only Topic nodes (to avoid deleting other test nodes)
      await clearNodesByType('Topic');

      // Verify node is deleted
      exists = await nodeExists('Topic', resetId);
      expect(exists).toBe(false);
    });

    it('should reset entire graph', async () => {
      if (!graphAvailable) {
        console.log('Skipping: Graph not available');
        return;
      }

      // Note: This test could delete other test nodes,
      // so we only verify the function doesn't throw
      // In a production environment, this would be run in isolation

      // Create a test node
      const resetId = testId('full_reset_node');
      await createNode('Event', resetId, 'Full Reset Test');

      // Reset graph - should not throw
      await expect(resetGraph()).resolves.not.toThrow();

      // After reset, the node should be gone
      const exists = await nodeExists('Event', resetId);
      expect(exists).toBe(false);
    });
  });
});
