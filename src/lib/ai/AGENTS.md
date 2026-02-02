# AI Module

## Structure
- `provider.ts` - AI provider factory (OpenAI, Anthropic, Google, Groq, Ollama)
- `chat.ts` - Chat completion functions for no-memory and with-KG agents
- `extraction.ts` - Entity/relationship extraction from user messages
- `prompts/extraction.ts` - Prompt templates for entity extraction
- `index.ts` - Module exports

## Patterns

### Creating AI Models
```typescript
import { createAIModel, getChatConfig } from '@/lib/ai';
import type { LanguageModel } from 'ai';

// Always cast to LanguageModel for SDK compatibility
const model = createAIModel(getChatConfig()) as LanguageModel;
```

### Using generateText
```typescript
const result = await generateText({
  model,
  system: systemPrompt,
  messages: [...],
  temperature: 0.7,
  maxOutputTokens: 1024, // NOT maxTokens
});
```

### Parsing LLM JSON Responses
LLMs may wrap JSON in markdown code blocks. Always clean:
```typescript
let cleanedText = responseText.trim();
if (cleanedText.startsWith('```json')) cleanedText = cleanedText.slice(7);
if (cleanedText.startsWith('```')) cleanedText = cleanedText.slice(3);
if (cleanedText.endsWith('```')) cleanedText = cleanedText.slice(0, -3);
const parsed = JSON.parse(cleanedText.trim());
```

## Gotchas

### AI SDK Parameter Names
- Use `maxOutputTokens` not `maxTokens` for token limits
- Must cast model to `LanguageModel` type for compatibility

### Extraction
- Low temperature (0.1) for consistent extraction results
- User is always id "user" with type "Person"
- Validate entity/relation types against allowed values before graph insertion
- Use upsertNode/upsertRelation for idempotent operations

## Dependencies
- Requires @/lib/config for environment configuration
- Requires @/lib/graph for entity insertion
- Requires @/lib/types for type definitions
