// tests/unit/prompts.test.ts
// Unit tests for prompt generation and validation functions

import { describe, it, expect } from 'vitest';
import {
  JUDGE_SYSTEM_PROMPT,
  getJudgeUserPrompt,
} from '@/lib/ai/prompts/judge';
import {
  EXTRACTION_SYSTEM_PROMPT,
  getExtractionUserPrompt,
  validateNodeType,
  validateRelationType,
  generateEntityId,
  VALID_NODE_TYPES,
  VALID_RELATION_TYPES,
} from '@/lib/ai/prompts/extraction';

describe('Judge Prompts', () => {
  describe('JUDGE_SYSTEM_PROMPT', () => {
    it('contains evaluation criteria', () => {
      expect(JUDGE_SYSTEM_PROMPT).toContain('Evaluation Criteria');
      expect(JUDGE_SYSTEM_PROMPT).toContain('Precision');
      expect(JUDGE_SYSTEM_PROMPT).toContain('Completeness');
      expect(JUDGE_SYSTEM_PROMPT).toContain('Relevance');
      expect(JUDGE_SYSTEM_PROMPT).toContain('Hallucination');
    });

    it('contains scoring scale (0-10)', () => {
      expect(JUDGE_SYSTEM_PROMPT).toContain('0-10');
    });

    it('specifies output format as JSON', () => {
      expect(JUDGE_SYSTEM_PROMPT).toContain('JSON');
      expect(JUDGE_SYSTEM_PROMPT).toContain('scores');
      expect(JUDGE_SYSTEM_PROMPT).toContain('isCorrect');
      expect(JUDGE_SYSTEM_PROMPT).toContain('explanation');
    });

    it('mentions that hallucination score is inverted', () => {
      expect(JUDGE_SYSTEM_PROMPT).toContain('INVERTED');
      expect(JUDGE_SYSTEM_PROMPT).toContain('higher score = less hallucination');
    });

    it('mentions handling of "I don\'t know" responses', () => {
      expect(JUDGE_SYSTEM_PROMPT).toContain("I don't know");
    });
  });

  describe('getJudgeUserPrompt', () => {
    it('generates prompt with all three components', () => {
      const question = 'What is the capital of France?';
      const expectedAnswer = 'Paris';
      const agentAnswer = 'The capital of France is Paris.';

      const prompt = getJudgeUserPrompt(question, expectedAnswer, agentAnswer);

      expect(prompt).toContain('## Question');
      expect(prompt).toContain(question);
      expect(prompt).toContain('## Expected Answer');
      expect(prompt).toContain(expectedAnswer);
      expect(prompt).toContain("## Agent's Answer");
      expect(prompt).toContain(agentAnswer);
    });

    it('handles empty strings', () => {
      const prompt = getJudgeUserPrompt('', '', '');
      expect(prompt).toContain('## Question');
      expect(prompt).toContain('## Expected Answer');
      expect(prompt).toContain("## Agent's Answer");
    });

    it('preserves special characters in inputs', () => {
      const question = 'What is 2 + 2?';
      const expectedAnswer = '4';
      const agentAnswer = 'The answer is 2+2=4, or "four"';

      const prompt = getJudgeUserPrompt(question, expectedAnswer, agentAnswer);

      expect(prompt).toContain('2 + 2');
      expect(prompt).toContain('2+2=4');
      expect(prompt).toContain('"four"');
    });

    it('handles multiline content', () => {
      const question = 'List some colors.';
      const expectedAnswer = '1. Red\n2. Blue\n3. Green';
      const agentAnswer = 'Here are some colors:\n- Red\n- Blue';

      const prompt = getJudgeUserPrompt(question, expectedAnswer, agentAnswer);

      expect(prompt).toContain('1. Red');
      expect(prompt).toContain('2. Blue');
      expect(prompt).toContain('3. Green');
      expect(prompt).toContain('- Red');
      expect(prompt).toContain('- Blue');
    });

    it('includes reminder to return valid JSON', () => {
      const prompt = getJudgeUserPrompt('q', 'e', 'a');
      expect(prompt).toContain('valid JSON');
    });
  });
});

describe('Extraction Prompts', () => {
  describe('EXTRACTION_SYSTEM_PROMPT', () => {
    it('contains all valid entity types', () => {
      VALID_NODE_TYPES.forEach((type) => {
        expect(EXTRACTION_SYSTEM_PROMPT).toContain(type);
      });
    });

    it('contains all valid relationship types', () => {
      VALID_RELATION_TYPES.forEach((type) => {
        expect(EXTRACTION_SYSTEM_PROMPT).toContain(type);
      });
    });

    it('specifies user entity rules', () => {
      expect(EXTRACTION_SYSTEM_PROMPT).toContain('user');
      expect(EXTRACTION_SYSTEM_PROMPT).toContain('Person');
    });

    it('specifies JSON output format', () => {
      expect(EXTRACTION_SYSTEM_PROMPT).toContain('JSON');
      expect(EXTRACTION_SYSTEM_PROMPT).toContain('entities');
      expect(EXTRACTION_SYSTEM_PROMPT).toContain('relationships');
    });

    it('warns against inference', () => {
      expect(EXTRACTION_SYSTEM_PROMPT).toContain('explicitly stated');
      expect(EXTRACTION_SYSTEM_PROMPT).toContain("don't infer");
    });
  });

  describe('getExtractionUserPrompt', () => {
    it('wraps message in quotes', () => {
      const message = 'I work at Google as a software engineer.';
      const prompt = getExtractionUserPrompt(message);
      expect(prompt).toContain(`"${message}"`);
    });

    it('includes extraction instructions', () => {
      const prompt = getExtractionUserPrompt('test message');
      expect(prompt).toContain('Extract entities and relationships');
    });

    it('reminds about user entity ID', () => {
      const prompt = getExtractionUserPrompt('test');
      expect(prompt).toContain('user');
      expect(prompt).toContain('Person');
    });

    it('reminds to return valid JSON', () => {
      const prompt = getExtractionUserPrompt('test');
      expect(prompt).toContain('valid JSON');
    });

    it('handles messages with quotes', () => {
      const message = 'He said "hello" to me.';
      const prompt = getExtractionUserPrompt(message);
      expect(prompt).toContain(message);
    });
  });

  describe('VALID_NODE_TYPES', () => {
    it('contains expected node types', () => {
      expect(VALID_NODE_TYPES).toContain('Person');
      expect(VALID_NODE_TYPES).toContain('Project');
      expect(VALID_NODE_TYPES).toContain('Company');
      expect(VALID_NODE_TYPES).toContain('Technology');
      expect(VALID_NODE_TYPES).toContain('Location');
      expect(VALID_NODE_TYPES).toContain('Preference');
      expect(VALID_NODE_TYPES).toContain('Event');
      expect(VALID_NODE_TYPES).toContain('Topic');
    });

    it('has exactly 8 node types', () => {
      expect(VALID_NODE_TYPES).toHaveLength(8);
    });
  });

  describe('VALID_RELATION_TYPES', () => {
    it('contains expected relation types', () => {
      expect(VALID_RELATION_TYPES).toContain('KNOWS');
      expect(VALID_RELATION_TYPES).toContain('WORKS_WITH');
      expect(VALID_RELATION_TYPES).toContain('WORKS_AT');
      expect(VALID_RELATION_TYPES).toContain('OWNS');
      expect(VALID_RELATION_TYPES).toContain('USES');
      expect(VALID_RELATION_TYPES).toContain('LOCATED_IN');
      expect(VALID_RELATION_TYPES).toContain('PREFERS');
      expect(VALID_RELATION_TYPES).toContain('MANAGES');
      expect(VALID_RELATION_TYPES).toContain('PARTICIPATES_IN');
      expect(VALID_RELATION_TYPES).toContain('INTERESTED_IN');
      expect(VALID_RELATION_TYPES).toContain('SCHEDULED_FOR');
      expect(VALID_RELATION_TYPES).toContain('CONNECTED_THROUGH');
      expect(VALID_RELATION_TYPES).toContain('CONTAINS');
    });

    it('has exactly 13 relation types', () => {
      expect(VALID_RELATION_TYPES).toHaveLength(13);
    });
  });
});

describe('Extraction Validation Functions', () => {
  describe('validateNodeType', () => {
    it('returns valid node types unchanged', () => {
      expect(validateNodeType('Person')).toBe('Person');
      expect(validateNodeType('Project')).toBe('Project');
      expect(validateNodeType('Company')).toBe('Company');
      expect(validateNodeType('Technology')).toBe('Technology');
      expect(validateNodeType('Location')).toBe('Location');
      expect(validateNodeType('Preference')).toBe('Preference');
      expect(validateNodeType('Event')).toBe('Event');
      expect(validateNodeType('Topic')).toBe('Topic');
    });

    it('returns null for invalid node types', () => {
      expect(validateNodeType('Invalid')).toBeNull();
      expect(validateNodeType('PERSON')).toBeNull(); // Case-sensitive
      expect(validateNodeType('person')).toBeNull(); // Case-sensitive
      expect(validateNodeType('')).toBeNull();
    });

    it('trims whitespace from input', () => {
      expect(validateNodeType(' Person ')).toBe('Person');
      expect(validateNodeType('\tProject\n')).toBe('Project');
    });

    it('is case-sensitive', () => {
      expect(validateNodeType('person')).toBeNull();
      expect(validateNodeType('PERSON')).toBeNull();
      expect(validateNodeType('Person')).toBe('Person');
    });
  });

  describe('validateRelationType', () => {
    it('returns valid relation types in uppercase', () => {
      expect(validateRelationType('KNOWS')).toBe('KNOWS');
      expect(validateRelationType('WORKS_AT')).toBe('WORKS_AT');
      expect(validateRelationType('USES')).toBe('USES');
    });

    it('normalizes lowercase input to uppercase', () => {
      expect(validateRelationType('knows')).toBe('KNOWS');
      expect(validateRelationType('works_at')).toBe('WORKS_AT');
      expect(validateRelationType('uses')).toBe('USES');
    });

    it('normalizes mixed case input to uppercase', () => {
      expect(validateRelationType('Knows')).toBe('KNOWS');
      expect(validateRelationType('Works_At')).toBe('WORKS_AT');
    });

    it('returns null for invalid relation types', () => {
      expect(validateRelationType('INVALID')).toBeNull();
      expect(validateRelationType('FRIEND_OF')).toBeNull();
      expect(validateRelationType('')).toBeNull();
    });

    it('trims whitespace from input', () => {
      expect(validateRelationType(' KNOWS ')).toBe('KNOWS');
      expect(validateRelationType('\tWORKS_AT\n')).toBe('WORKS_AT');
    });
  });

  describe('generateEntityId', () => {
    it('generates ID with type prefix and lowercase name', () => {
      const id = generateEntityId('John Doe', 'Person');
      expect(id).toBe('pers_john_doe');
    });

    it('uses first 4 characters of type as prefix', () => {
      expect(generateEntityId('Test', 'Person')).toBe('pers_test');
      expect(generateEntityId('Test', 'Company')).toBe('comp_test');
      expect(generateEntityId('Test', 'Technology')).toBe('tech_test');
      expect(generateEntityId('Test', 'Location')).toBe('loca_test');
    });

    it('converts spaces to underscores', () => {
      const id = generateEntityId('New York City', 'Location');
      expect(id).toBe('loca_new_york_city');
    });

    it('removes special characters', () => {
      const id = generateEntityId("O'Brien & Co.", 'Company');
      // Special chars removed, spaces become underscores, multiple spaces collapse
      expect(id).toBe('comp_obrien_co');
    });

    it('truncates name to 20 characters', () => {
      const longName = 'This is a very long company name that should be truncated';
      const id = generateEntityId(longName, 'Company');
      // Type prefix (4) + underscore (1) + name (up to 20)
      expect(id.length).toBeLessThanOrEqual(25);
    });

    it('handles empty name', () => {
      const id = generateEntityId('', 'Person');
      expect(id).toBe('pers_');
    });

    it('handles names with only special characters', () => {
      const id = generateEntityId('!@#$%', 'Person');
      expect(id).toBe('pers_');
    });

    it('preserves numbers in name', () => {
      const id = generateEntityId('Project 123', 'Project');
      expect(id).toBe('proj_project_123');
    });

    it('collapses multiple spaces into single underscore', () => {
      const id = generateEntityId('John   Doe', 'Person');
      // The regex \s+ replaces one or more spaces with single underscore
      expect(id).toBe('pers_john_doe');
    });
  });
});
