# Technical Specifications

## 1. System Architecture

### Overview
Next.js 14+ application with App Router comparing two AI agents: one without memory and one using Apache AGE Knowledge Graph for persistent context.

### Components
- **Frontend**: Next.js App Router, React 18, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL 16 with Apache AGE extension
- **AI**: Vercel AI SDK with multi-provider support (Ollama, OpenAI, Anthropic, Google, Groq)
- **Visualization**: react-force-graph or D3.js

### Key Flows
1. **Chat Flow**: User message → API → LLM (with/without graph context) → Response → Store
2. **Extraction Flow**: User message → Extraction LLM → Parse entities → Insert into graph
3. **Evaluation Flow**: Load questions → Query both agents → Judge responses → Calculate metrics

## 2. Data Models

### PostgreSQL Tables
| Table | Purpose |
|-------|---------|
| conversation_sessions | Store chat sessions with agent type and model info |
| messages | Store individual messages with tokens and latency |
| evaluations | Store individual question evaluation results |
| evaluation_runs | Store complete evaluation run metrics |

### Apache AGE Graph Schema
- **Graph name**: user_knowledge
- **Node types**: Person, Project, Company, Technology, Location, Preference, Event, Topic
- **Relation types**: KNOWS, WORKS_WITH, WORKS_AT, OWNS, USES, LOCATED_IN, PREFERS, MANAGES, PARTICIPATES_IN, INTERESTED_IN, SCHEDULED_FOR, CONNECTED_THROUGH, CONTAINS

### Key Queries
```cypher
-- Get user context (2 levels deep)
MATCH (u:Person {id: 'user'})-[r*1..2]-(related)
RETURN u, r, related

-- Get full graph for visualization
MATCH (n) OPTIONAL MATCH (n)-[r]->(m) RETURN n, r, m
```

## 3. API Specifications

### Chat APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| /api/chat/no-memory | POST | Chat without context |
| /api/chat/with-kg | POST | Chat with graph context |

**Request**: `{ sessionId: string, message: string }`
**Response**: `{ message: Message, tokensUsed: number, latencyMs: number }`

### Graph APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| /api/graph | GET | Get full graph |
| /api/graph/extract | POST | Extract entities from text |
| /api/graph/context | GET | Get context for prompts |
| /api/graph/stats | GET | Get node/relation counts |
| /api/graph/reset | DELETE | Clear graph |

### Evaluation APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| /api/evaluation/run | POST | Start evaluation run |
| /api/evaluation/results | GET | Get run results |
| /api/evaluation/export | GET | Export CSV/JSON |

### Other APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| /api/session | POST/GET | Manage sessions |
| /api/dataset | GET | List datasets |
| /api/health | GET | System health check |
| /api/config | GET/PUT | Runtime configuration |

## 4. User Interface

### Pages
| Route | Purpose |
|-------|---------|
| / | Landing page with project overview |
| /demo | Main split-view demo |
| /evaluation | Evaluation panel and metrics |
| /graph | Full-screen graph visualization |
| /settings | Provider and model configuration |

### Demo Page Layout
Three-column split view:
1. Left: No-memory agent chat
2. Center: With-KG agent chat
3. Right: Interactive knowledge graph

Bottom bar: Simulation controls (play/pause/step/reset, speed, progress)

### Graph Visualization
- Node colors by type (Person=blue, Project=green, Company=purple, etc.)
- Labeled edges showing relation type
- Animation on node/edge creation
- Zoom, pan, and node selection

## 5. Performance Requirements

| Metric | Target |
|--------|--------|
| Chat response | <2s with Ollama local |
| Graph render | 60fps with up to 100 nodes |
| Entity extraction | <1s per message |
| Evaluation run | <5min for 40 questions |

## 6. Security Considerations

- API keys stored in environment variables only
- No client-side exposure of credentials
- Input sanitization for Cypher queries
- Rate limiting on API endpoints
- Validation of user inputs

## 7. Dependencies

### Core
- next: ^14.0.0
- react: ^18.0.0
- typescript: ^5.0.0
- tailwindcss: ^3.0.0

### Database
- drizzle-orm: ^0.30.0
- pg: ^8.11.0

### AI
- ai: ^3.0.0 (Vercel AI SDK)
- @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google
- ollama-ai-provider

### Visualization
- react-force-graph-2d or d3

### Testing
- vitest or jest
- playwright

## 8. Environment Variables

Required:
- DATABASE_URL
- AGE_GRAPH_NAME

Optional (at least one AI provider):
- OLLAMA_BASE_URL (default: http://localhost:11434)
- OPENAI_API_KEY
- ANTHROPIC_API_KEY
- GOOGLE_API_KEY
- GROQ_API_KEY

Configuration:
- AI_PROVIDER (default: ollama)
- AI_MODEL (default: llama3.2:8b)
- VALIDATION_MODE (default: false)

Feature Flags:
- ENABLE_STREAMING (default: true)
- ENABLE_TOKEN_TRACKING (default: true)
- ENABLE_LATENCY_TRACKING (default: true)
- DEBUG_MODE (default: false)
- DEBUG_EXTRACTION (default: false)
- DEBUG_GRAPH_QUERIES (default: false)

## 9. Streaming Implementation

### Chat Streaming
Both chat endpoints support streaming responses via Server-Sent Events:
- Use `ai.streamText()` from Vercel AI SDK
- Return `ReadableStream` with text deltas
- Client receives tokens as they're generated
- Track total tokens after stream completes

### Helper Functions
```typescript
// src/lib/ai/streaming.ts
export function createStreamingResponse(stream: ReadableStream): Response
export function parseStreamedTokens(stream: ReadableStream): AsyncGenerator<string>
```

## 10. Validation Mode

When `VALIDATION_MODE=true`:
- All AI operations forced through Ollama
- Extra logging enabled for debugging
- Uses `VALIDATION_MODEL` instead of configured model
- Useful for testing without cloud API costs

### Validation Script
```bash
npx ts-node scripts/test-ollama.ts
```
Checks:
- Ollama server connectivity
- Required models available
- Chat, extraction, and evaluation work correctly

## 11. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Space | Play/Pause simulation |
| → | Step forward one message |
| ← | Step backward one message |
| R | Reset simulation |
| D | Toggle dark mode |
| F | Toggle fullscreen graph |

## 12. Recording Mode

Optimizations for video capture:
- Hide non-essential UI elements
- Larger fonts (1.25x scale)
- Higher contrast colors
- Disable hover effects that cause flicker
- Stable 60fps animations

## 13. Utility Scripts

| Script | Purpose |
|--------|---------|
| scripts/setup-db.ts | Initialize PostgreSQL + AGE schema |
| scripts/seed-dataset.ts | Load dataset conversations |
| scripts/run-evaluation.ts | CLI for headless evaluation |
| scripts/test-ollama.ts | Verify Ollama connectivity |
| scripts/export-results.ts | Export evaluation results |
| scripts/validate-all-features.ts | Full system validation |

## 14. Graph Filters

Node types that can be filtered in visualization:
- Person (blue)
- Project (green)
- Company (purple)
- Technology (orange)
- Location (red)
- Preference (pink)
- Event (teal)
- Topic (amber)

## 15. Custom Dataset Format

```typescript
interface CustomDataset {
  id: string;
  name: string;
  description: string;
  persona: {
    name: string;
    occupation: string;
    context: string;
  };
  days: Array<{
    dayNumber: number;
    dayLabel: string;
    messages: Array<{
      role: 'user';
      content: string;
    }>;
  }>;
}
```

Upload via `/api/dataset/upload` with JSON file.

## 16. Evaluation Questions Structure

40 questions per dataset distributed as:
- Personal (8): Basic user information
- Relationships (10): People and connections
- Projects (8): Work and projects
- Technical (6): Technology stack
- Preferences (4): Likes and preferences
- Temporal (4): Dates and deadlines
- Complex (5): Requires inference across multiple facts

Each question includes:
- id, question, expectedAnswer
- category, difficulty (easy/medium/hard)
- requiresInference boolean
