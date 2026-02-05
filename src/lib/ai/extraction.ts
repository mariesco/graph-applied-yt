// src/lib/ai/extraction.ts
// Entity and relation extraction from user messages using LLM

import { generateObject, type LanguageModel } from 'ai';
import { z } from 'zod';
import { createAIModel } from './provider';
import {
  EXTRACTION_SYSTEM_PROMPT,
  validateNodeType,
  validateRelationType,
  generateEntityId,
  type ExtractionLLMResponse,
} from './prompts/extraction';
import { upsertNode, upsertRelation, nodeExists } from '@/lib/graph/operations';
import type {
  AIConfig,
  ExtractionResult,
  ExtractedEntity,
  ExtractedRelation,
  NodeType,
} from '@/lib/types';
import { debugLog, getRuntimeExtractionConfig } from '@/lib/config';

// Zod schema for structured extraction output
const nodeTypeEnum = z.enum([
  'Person',
  'Project',
  'Company',
  'Technology',
  'Location',
  'Preference',
  'Event',
  'Topic',
]);

const relationTypeEnum = z.enum([
  'KNOWS',
  'WORKS_WITH',
  'WORKS_AT',
  'OWNS',
  'USES',
  'LOCATED_IN',
  'PREFERS',
  'MANAGES',
  'PARTICIPATES_IN',
  'INTERESTED_IN',
  'SCHEDULED_FOR',
  'CONNECTED_THROUGH',
  'CONTAINS',
]);

// Schema for additional properties - Gemini requires concrete types, not z.unknown()
const propertiesSchema = z.object({
  description: z.string().optional().describe('Optional description'),
  value: z.string().optional().describe('Optional value'),
  date: z.string().optional().describe('Optional date in ISO format'),
  location: z.string().optional().describe('Optional location'),
  url: z.string().optional().describe('Optional URL'),
}).optional().describe('Additional properties (all fields optional)');

const extractionSchema = z.object({
  entities: z.array(
    z.object({
      id: z.string().describe('Unique identifier for the entity (lowercase, underscores)'),
      type: nodeTypeEnum.describe('Type of entity'),
      name: z.string().describe('Human-readable display name'),
      properties: propertiesSchema,
    })
  ),
  relationships: z.array(
    z.object({
      from: z.string().describe('Source entity ID'),
      to: z.string().describe('Target entity ID'),
      type: relationTypeEnum.describe('Type of relationship'),
      properties: propertiesSchema,
    })
  ),
});

/**
 * Result of extracting and inserting entities into the graph.
 */
export interface ExtractionInsertResult {
  extraction: ExtractionResult;
  graphUpdated: boolean;
  newNodes: number;
  newRelations: number;
}

/**
 * Extracts entities and relationships from a message using LLM.
 * Uses structured output (generateObject) for reliable JSON responses.
 *
 * @param message - The user message to extract from
 * @param config - Optional AI configuration override
 * @returns The extraction result with entities and relationships
 */
export async function extractEntities(
  message: string,
  config?: AIConfig
): Promise<ExtractionResult> {
  const aiConfig = config ?? getRuntimeExtractionConfig();

  debugLog('extraction', `Extracting from message: "${message.slice(0, 100)}..."`);
  debugLog('extraction', `Using ${aiConfig.provider}/${aiConfig.model}`);

  const model = createAIModel(aiConfig) as LanguageModel;

  try {
    const result = await generateObject({
      model,
      schema: extractionSchema,
      system: EXTRACTION_SYSTEM_PROMPT,
      prompt: `Extract entities and relationships from this user message:\n\n"${message}"\n\nRemember:\n- The user speaking is always id "user" with type "Person"\n- Only extract what is explicitly stated`,
      temperature: 0.1, // Low temperature for consistent extraction
    });

    debugLog('extraction', 'Structured extraction result:', result.object);

    // Helper to convert properties, filtering out undefined values
    const cleanProperties = (props: typeof result.object.entities[0]['properties']): Record<string, unknown> => {
      if (!props) return {};
      const clean: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(props)) {
        if (value !== undefined && value !== null && value !== '') {
          clean[key] = value;
        }
      }
      return clean;
    };

    // Convert to ExtractionResult format
    const entities: ExtractedEntity[] = result.object.entities.map((e) => ({
      id: e.id || generateEntityId(e.name, e.type),
      type: e.type as NodeType,
      name: e.name,
      properties: cleanProperties(e.properties),
      isNew: false,
    }));

    const relationships: ExtractedRelation[] = result.object.relationships.map((r) => ({
      from: r.from,
      to: r.to,
      type: r.type as ExtractedRelation['type'],
      properties: cleanProperties(r.properties),
      isNew: false,
    }));

    debugLog('extraction', `Extracted ${entities.length} entities, ${relationships.length} relationships`);

    return { entities, relationships, raw: JSON.stringify(result.object) };
  } catch (error) {
    debugLog('extraction', 'Structured extraction failed, falling back to text parsing:', error);

    // Fallback: try with generateText if generateObject fails
    const { generateText } = await import('ai');
    const textResult = await generateText({
      model,
      system: EXTRACTION_SYSTEM_PROMPT,
      prompt: `Extract entities and relationships from this user message:\n\n"${message}"\n\nRemember:\n- The user speaking is always id "user" with type "Person"\n- Only extract what is explicitly stated\n- Return only valid JSON`,
      temperature: 0.1,
    });

    debugLog('extraction', 'Fallback raw response:', textResult.text);
    return parseExtractionResponse(textResult.text);
  }
}

/**
 * Parses the LLM extraction response into structured data.
 * Handles various response formats and validates types.
 */
export function parseExtractionResponse(responseText: string): ExtractionResult {
  const entities: ExtractedEntity[] = [];
  const relationships: ExtractedRelation[] = [];

  try {
    // Clean the response - remove markdown code blocks if present
    let cleanedText = responseText.trim();

    // Remove markdown code blocks
    if (cleanedText.startsWith('```json')) {
      cleanedText = cleanedText.slice(7);
    } else if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.slice(3);
    }
    if (cleanedText.endsWith('```')) {
      cleanedText = cleanedText.slice(0, -3);
    }
    cleanedText = cleanedText.trim();

    // Try to parse as JSON
    const parsed = JSON.parse(cleanedText) as ExtractionLLMResponse;

    // Process entities
    if (Array.isArray(parsed.entities)) {
      for (const entity of parsed.entities) {
        const nodeType = validateNodeType(entity.type);
        if (!nodeType) {
          debugLog('extraction', `Invalid entity type: ${entity.type}, skipping`);
          continue;
        }

        // Ensure we have valid id and name
        const id = entity.id || generateEntityId(entity.name, entity.type);
        const name = entity.name || id;

        entities.push({
          id,
          type: nodeType,
          name,
          properties: entity.properties || {},
          isNew: false, // Will be updated after graph insertion
        });
      }
    }

    // Process relationships
    if (Array.isArray(parsed.relationships)) {
      for (const rel of parsed.relationships) {
        const relationType = validateRelationType(rel.type);
        if (!relationType) {
          debugLog('extraction', `Invalid relation type: ${rel.type}, skipping`);
          continue;
        }

        // Ensure we have valid from and to
        if (!rel.from || !rel.to) {
          debugLog('extraction', 'Relationship missing from or to, skipping');
          continue;
        }

        relationships.push({
          from: rel.from,
          to: rel.to,
          type: relationType,
          properties: rel.properties || {},
          isNew: false, // Will be updated after graph insertion
        });
      }
    }
  } catch (error) {
    debugLog('extraction', 'Failed to parse extraction response:', error);
    // Return empty result on parse failure
    return { entities: [], relationships: [], raw: responseText };
  }

  return { entities, relationships, raw: responseText };
}

/**
 * Extracts entities from a message and inserts them into the knowledge graph.
 *
 * @param message - The user message to extract from
 * @param config - Optional AI configuration override
 * @returns The extraction result with graph update info
 */
export async function extractAndInsertEntities(
  message: string,
  config?: AIConfig
): Promise<ExtractionInsertResult> {
  // First extract entities
  const extraction = await extractEntities(message, config);

  let newNodes = 0;
  let newRelations = 0;

  // Insert entities into graph
  const entityIdMap = new Map<string, { type: NodeType; exists: boolean }>();

  for (const entity of extraction.entities) {
    try {
      // Check if entity already exists
      const exists = await nodeExists(entity.type, entity.id);
      entityIdMap.set(entity.id, { type: entity.type, exists });

      // Upsert the node
      const { isNew } = await upsertNode(
        entity.type,
        entity.id,
        entity.name,
        entity.properties
      );

      if (isNew) {
        newNodes++;
        entity.isNew = true;
      }

      debugLog('extraction', `${isNew ? 'Created' : 'Updated'} node: ${entity.type}:${entity.id}`);
    } catch (error) {
      debugLog('extraction', `Failed to insert entity ${entity.id}:`, error);
    }
  }

  // Insert relationships into graph
  for (const rel of extraction.relationships) {
    try {
      // Get source and target types from our entity map or check graph
      const sourceInfo = entityIdMap.get(rel.from);
      const targetInfo = entityIdMap.get(rel.to);

      // If source or target not in our extracted entities, check if they exist in graph
      let sourceType: NodeType = 'Person';
      let targetType: NodeType = 'Person';

      if (sourceInfo) {
        sourceType = sourceInfo.type;
      } else {
        // Default to Person for 'user' or check graph
        if (rel.from !== 'user') {
          debugLog('extraction', `Source entity ${rel.from} not found, skipping relationship`);
          continue;
        }
      }

      if (targetInfo) {
        targetType = targetInfo.type;
      } else {
        // Target must exist
        const targetExists = await nodeExists('Person', rel.to);
        if (!targetExists) {
          debugLog('extraction', `Target entity ${rel.to} not found, skipping relationship`);
          continue;
        }
      }

      // Upsert the relationship
      const { isNew } = await upsertRelation(
        sourceType,
        rel.from,
        targetType,
        rel.to,
        rel.type,
        rel.properties
      );

      if (isNew) {
        newRelations++;
        rel.isNew = true;
      }

      debugLog('extraction', `${isNew ? 'Created' : 'Existing'} relation: ${rel.from} -[${rel.type}]-> ${rel.to}`);
    } catch (error) {
      debugLog('extraction', `Failed to insert relationship ${rel.from}->${rel.to}:`, error);
    }
  }

  return {
    extraction,
    graphUpdated: newNodes > 0 || newRelations > 0,
    newNodes,
    newRelations,
  };
}

/**
 * Batch extract from multiple messages.
 * Useful for processing dataset conversations.
 */
export async function batchExtractAndInsert(
  messages: string[],
  config?: AIConfig
): Promise<{
  totalEntities: number;
  totalRelationships: number;
  newNodes: number;
  newRelations: number;
}> {
  let totalEntities = 0;
  let totalRelationships = 0;
  let newNodes = 0;
  let newRelations = 0;

  for (const message of messages) {
    const result = await extractAndInsertEntities(message, config);
    totalEntities += result.extraction.entities.length;
    totalRelationships += result.extraction.relationships.length;
    newNodes += result.newNodes;
    newRelations += result.newRelations;
  }

  return { totalEntities, totalRelationships, newNodes, newRelations };
}
