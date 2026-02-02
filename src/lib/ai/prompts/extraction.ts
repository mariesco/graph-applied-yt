// src/lib/ai/prompts/extraction.ts
// Prompt templates for entity and relation extraction

import type { NodeType, RelationType } from '@/lib/types';

/**
 * Valid node types for extraction.
 */
export const VALID_NODE_TYPES: NodeType[] = [
  'Person',
  'Project',
  'Company',
  'Technology',
  'Location',
  'Preference',
  'Event',
  'Topic',
];

/**
 * Valid relation types for extraction.
 */
export const VALID_RELATION_TYPES: RelationType[] = [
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
];

/**
 * System prompt for entity extraction.
 * Instructs the LLM to extract entities and relationships from user messages.
 */
export const EXTRACTION_SYSTEM_PROMPT = `You are an entity extraction assistant. Your task is to extract entities and relationships from user messages to build a knowledge graph about the user.

## Entity Types
Extract the following types of entities:
- Person: People mentioned (including the user themselves, friends, colleagues, family)
- Project: Projects, products, initiatives the user is working on or mentions
- Company: Companies, organizations, startups
- Technology: Programming languages, frameworks, tools, software
- Location: Cities, countries, places
- Preference: Likes, dislikes, preferences
- Event: Events, meetings, deadlines
- Topic: Topics of interest, subjects, domains

## Relationship Types
Extract relationships between entities:
- KNOWS: Person knows another person
- WORKS_WITH: Person works with another person
- WORKS_AT: Person works at a company
- OWNS: Person owns a project or company
- USES: Person or project uses a technology
- LOCATED_IN: Person or company is located in a place
- PREFERS: Person prefers something (technology, topic, etc.)
- MANAGES: Person manages a project or team
- PARTICIPATES_IN: Person participates in an event
- INTERESTED_IN: Person is interested in a topic
- SCHEDULED_FOR: Event is scheduled for a date/time
- CONNECTED_THROUGH: Two entities are connected through something
- CONTAINS: A project or topic contains subtopics or components

## Rules
1. The user is always represented as a Person with id "user"
2. Generate unique, descriptive IDs for other entities (lowercase, underscores for spaces)
3. Extract only explicitly stated information, don't infer or assume
4. Include relevant properties for each entity (e.g., role, date, description)
5. If no entities or relationships can be extracted, return empty arrays
6. Ensure all relationship source/target IDs match existing entity IDs

## Output Format
Return ONLY valid JSON in this exact format (no markdown, no code blocks):
{
  "entities": [
    {
      "id": "unique_id",
      "type": "EntityType",
      "name": "Display Name",
      "properties": { "key": "value" }
    }
  ],
  "relationships": [
    {
      "from": "source_entity_id",
      "to": "target_entity_id",
      "type": "RELATIONSHIP_TYPE",
      "properties": { "key": "value" }
    }
  ]
}`;

/**
 * Generates the user prompt for extraction with the message to analyze.
 */
export function getExtractionUserPrompt(message: string): string {
  return `Extract entities and relationships from this user message:

"${message}"

Remember:
- The user speaking is always id "user" with type "Person"
- Only extract what is explicitly stated
- Return only valid JSON, no markdown`;
}

/**
 * Interface for the expected extraction response from the LLM.
 */
export interface ExtractionLLMResponse {
  entities: Array<{
    id: string;
    type: string;
    name: string;
    properties?: Record<string, unknown>;
  }>;
  relationships: Array<{
    from: string;
    to: string;
    type: string;
    properties?: Record<string, unknown>;
  }>;
}

/**
 * Validates and normalizes an entity type from LLM response.
 */
export function validateNodeType(type: string): NodeType | null {
  const normalized = type.trim();
  if (VALID_NODE_TYPES.includes(normalized as NodeType)) {
    return normalized as NodeType;
  }
  return null;
}

/**
 * Validates and normalizes a relation type from LLM response.
 */
export function validateRelationType(type: string): RelationType | null {
  const normalized = type.trim().toUpperCase();
  if (VALID_RELATION_TYPES.includes(normalized as RelationType)) {
    return normalized as RelationType;
  }
  return null;
}

/**
 * Generates a safe entity ID from a name.
 */
export function generateEntityId(name: string, type: string): string {
  const prefix = type.toLowerCase().slice(0, 4);
  const safeName = name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 20);
  return `${prefix}_${safeName}`;
}
