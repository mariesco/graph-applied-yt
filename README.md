# Memory Agent Comparison System

A demonstration and evaluation system comparing AI agents: one without persistent memory versus one using Apache AGE Knowledge Graph for maintaining user context over time.

Built for the YouTube video: **"Cómo hacer que tu agente no se olvide nada"** (How to make your agent remember everything)

## Features

- **Split-View Demo**: Side-by-side comparison of both agents receiving identical messages
- **Real-Time Knowledge Graph**: Interactive visualization showing the graph growing as information is extracted
- **Multi-Provider Support**: Works with Ollama (local), OpenAI, Anthropic, Google, and Groq
- **Quantitative Evaluation**: LLM-as-Judge system with metrics dashboard
- **Recording Mode**: Optimized UI for video capture with larger fonts and clean animations

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- Ollama (for local models) or cloud API keys

### 1. Clone and Install

```bash
git clone <repository-url>
cd graph-applied-yt
npm install --legacy-peer-deps
```

### 2. Start Infrastructure

```bash
# Start PostgreSQL with Apache AGE and Ollama
docker compose up -d

# Pull the default model (if using Ollama)
ollama pull llama3.2:8b
```

### 3. Configure Environment

```bash
# Copy example environment file
cp .env.example .env.local

# Edit with your settings (required)
# DATABASE_URL is set automatically by Docker
```

### 4. Initialize Database

```bash
# Set up PostgreSQL tables and Apache AGE graph
npm run db:setup
```

### 5. Run the Application

```bash
# Development server
npm run dev

# Open http://localhost:3000
```

### 6. Validate Everything Works

```bash
# Test Ollama connectivity
npm run validate

# Full system validation (requires dev server running)
npm run validate:all
```

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Landing page
│   ├── demo/              # Main split-view demo
│   ├── evaluation/        # Evaluation dashboard
│   ├── graph/             # Full-screen graph visualization
│   ├── settings/          # Provider configuration
│   └── api/               # API routes
├── components/            # React components
│   ├── ui/               # Base UI components
│   ├── chat/             # Chat interface components
│   ├── graph/            # Graph visualization components
│   ├── demo/             # Demo-specific components
│   ├── evaluation/       # Metrics and results components
│   └── settings/         # Settings components
├── lib/                   # Core libraries
│   ├── ai/               # AI provider integration
│   ├── db/               # Database client and queries
│   ├── graph/            # Apache AGE graph operations
│   ├── evaluation/       # LLM-as-Judge evaluation
│   ├── config/           # Environment configuration
│   └── types/            # TypeScript types
├── data/                  # Datasets and questions
│   ├── datasets/         # Conversation datasets
│   └── questions/        # Evaluation questions
└── hooks/                 # React hooks

scripts/
├── setup-db.ts           # Initialize database
├── seed-dataset.ts       # Load dataset conversations
├── run-evaluation.ts     # CLI evaluation runner
├── test-ollama.ts        # Ollama validation
├── validate-all-features.ts  # Full system validation
└── export-results.ts     # Export evaluation results

docker/
├── docker-compose.yml    # PostgreSQL + Ollama services
└── Dockerfile.postgres-age  # Custom PostgreSQL with AGE

tests/
├── unit/                 # Unit tests (Vitest)
├── integration/          # Integration tests
└── e2e/                  # End-to-end tests (Playwright)
```

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with project overview and system status |
| `/demo` | Main split-view demo with simulation controls |
| `/evaluation` | Run evaluations and view metrics dashboard |
| `/graph` | Full-screen interactive Knowledge Graph |
| `/settings` | Configure AI providers and models |

## API Reference

### Chat APIs

#### POST `/api/chat/no-memory`
Send a message to the agent without persistent memory.

```json
// Request
{
  "sessionId": "uuid",
  "message": "Hello, my name is John",
  "dayNumber": 1,        // optional
  "messageIndex": 0      // optional
}

// Response
{
  "success": true,
  "data": {
    "message": {
      "id": "uuid",
      "role": "assistant",
      "content": "Hello John!",
      "tokensUsed": 45,
      "latencyMs": 230
    },
    "tokensUsed": 45,
    "latencyMs": 230
  }
}
```

#### POST `/api/chat/with-kg`
Send a message to the agent with Knowledge Graph context.

```json
// Request
{
  "sessionId": "uuid",
  "message": "What do you remember about me?",
  "userId": "user",         // optional, default: "user"
  "contextDepth": 2         // optional, default: 2, max: 5
}
```

#### POST `/api/chat/no-memory/stream` and `/api/chat/with-kg/stream`
Streaming versions using Server-Sent Events.

### Graph APIs

#### GET `/api/graph`
Get the complete Knowledge Graph for visualization.

```json
// Response
{
  "success": true,
  "data": {
    "nodes": [
      { "id": "user", "type": "Person", "name": "John", "properties": {...} }
    ],
    "relations": [
      { "id": "r1", "source": "user", "target": "acme", "type": "WORKS_AT", "properties": {...} }
    ]
  }
}
```

#### POST `/api/graph/extract`
Extract entities and relationships from text.

```json
// Request
{
  "text": "I work at Acme Corp as a software engineer",
  "insertIntoGraph": true   // optional, default: false
}

// Response
{
  "success": true,
  "data": {
    "extraction": {
      "entities": [
        { "id": "acme_corp", "type": "Company", "name": "Acme Corp", "isNew": true }
      ],
      "relationships": [
        { "from": "user", "to": "acme_corp", "type": "WORKS_AT", "isNew": true }
      ]
    },
    "graphUpdated": true,
    "newNodes": 1,
    "newRelations": 1
  }
}
```

#### GET `/api/graph/context`
Get graph context formatted for LLM prompts.

```
GET /api/graph/context?userId=user&depth=2&format=text
```

#### GET `/api/graph/stats`
Get node and relation counts by type.

#### DELETE `/api/graph/reset`
Clear all graph data.

```json
// Request
{
  "confirm": true,
  "nodeType": "Technology"  // optional, for partial clear
}
```

#### POST `/api/graph/query`
Execute custom Cypher queries (with security restrictions).

```json
// Request
{
  "query": "MATCH (p:Person)-[:WORKS_AT]->(c:Company) RETURN p.name, c.name",
  "allowMutations": false
}
```

### Session APIs

#### POST `/api/session`
Create a new conversation session.

```json
// Request
{
  "name": "Demo Session",
  "agentType": "with_kg",        // "no_memory" | "with_kg"
  "modelProvider": "ollama",
  "modelName": "llama3.2:8b",
  "datasetId": "content-creator" // optional
}
```

#### GET `/api/session`
List all sessions with optional filters.

```
GET /api/session?agentType=with_kg&datasetId=content-creator&limit=10
```

#### GET `/api/session/[id]`
Get a specific session with its messages.

#### GET `/api/session/[id]/messages`
Get messages for a session with filtering options.

```
GET /api/session/{id}/messages?dayNumber=1&limit=20&includeStats=true
```

### Dataset APIs

#### GET `/api/dataset`
List all available datasets.

#### GET `/api/dataset/[id]`
Get a specific dataset with optional format.

```
GET /api/dataset/content-creator?format=full
GET /api/dataset/content-creator?dayNumber=1
```

#### POST `/api/dataset/upload`
Upload a custom dataset (JSON format).

#### POST `/api/dataset/reset`
Reset dataset state (clear sessions, optionally reset graph).

### Evaluation APIs

#### POST `/api/evaluation/run`
Start a new evaluation run.

```json
// Request
{
  "datasetId": "content-creator",
  "name": "My Evaluation",          // optional
  "chatProvider": "ollama",         // optional
  "chatModel": "llama3.2:8b",       // optional
  "evalProvider": "ollama",         // optional
  "evalModel": "llama3.2:8b",       // optional
  "resetGraph": true                // optional, default: true
}
```

#### GET `/api/evaluation/run`
Get evaluation run(s) status and results.

```
GET /api/evaluation/run?runId={id}
GET /api/evaluation/run?status=completed&limit=10
```

#### POST `/api/evaluation/question`
Evaluate a single question-answer pair.

```json
// Request
{
  "question": "What is the user's name?",
  "expectedAnswer": "John",
  "agentAnswer": "The user is named John.",
  "saveToDatabase": false
}

// Response
{
  "success": true,
  "data": {
    "evaluation": {
      "precision": 9.5,
      "completeness": 10,
      "relevance": 10,
      "hallucination": 9,
      "total": 9.55,
      "isCorrect": true,
      "explanation": "The answer correctly identifies..."
    }
  }
}
```

#### GET `/api/evaluation/results`
Get detailed evaluation results with breakdowns.

```
GET /api/evaluation/results?runId={id}&includeResults=true
```

#### GET `/api/evaluation/export`
Export evaluation results as JSON or CSV.

```
GET /api/evaluation/export?runId={id}&format=csv
GET /api/evaluation/export?runId={id}&format=json&includeRawData=true
```

### Utility APIs

#### GET `/api/health`
System health check for all dependencies.

```json
// Response
{
  "status": "healthy",      // "healthy" | "degraded" | "unhealthy"
  "database": true,
  "graphDatabase": true,
  "ollama": true,
  "ollamaModels": ["llama3.2:8b", "..."],
  "timestamp": "2026-02-02T12:00:00Z"
}
```

#### GET `/api/config`
Get current AI provider configuration.

#### PUT `/api/config`
Update AI provider configuration at runtime.

#### GET/POST/DELETE `/api/ollama/models`
Manage Ollama models (list, pull, delete).

## NPM Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage |
| `npm run test:e2e` | Run Playwright E2E tests |
| `npm run test:e2e:ui` | Run E2E tests with UI |
| `npm run test:e2e:headed` | Run E2E tests with visible browser |
| `npm run db:setup` | Initialize database and graph |
| `npm run db:seed` | Seed database with dataset |
| `npm run evaluation` | Run CLI evaluation |
| `npm run export` | Export evaluation results |
| `npm run validate` | Test Ollama connectivity |
| `npm run validate:all` | Full system validation |

## Keyboard Shortcuts

When using the demo page:

| Key | Action |
|-----|--------|
| Space | Play/Pause simulation |
| Arrow Right | Step forward one message |
| Arrow Left | Step backward one message |
| R | Reset simulation |
| D | Skip to next day |

## Environment Variables

### Required
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/memory_agents
AGE_GRAPH_NAME=user_knowledge
```

### AI Providers (at least one required)
```env
# Local (recommended for development)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_CHAT_MODEL=llama3.2:8b
OLLAMA_EXTRACTION_MODEL=llama3.2:8b
OLLAMA_EVAL_MODEL=llama3.2:8b

# Cloud providers (optional)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...
GROQ_API_KEY=gsk_...
```

### Configuration
```env
AI_PROVIDER=ollama           # Default provider
AI_MODEL=llama3.2:8b         # Default model

# Validation mode (forces all AI through Ollama)
VALIDATION_MODE=false
VALIDATION_MODEL=llama3.2:8b
```

### Feature Flags
```env
ENABLE_STREAMING=true
ENABLE_TOKEN_TRACKING=true
ENABLE_LATENCY_TRACKING=true
DEBUG_MODE=false
DEBUG_EXTRACTION=false
DEBUG_GRAPH_QUERIES=false
```

## Datasets

The system includes three built-in datasets:

1. **content-creator** - Martín, 28, tech content creator from Buenos Aires
   - YouTube channel: CodeWithMartin (150k subscribers)
   - 7 days, 35 messages

2. **startup-founder** - Carolina, 32, B2B SaaS founder from Santiago
   - Company: DataFlow (data integration platform)
   - 7 days, 35 messages

3. **student** - Tomás, 21, CS student at UNAM in Mexico City
   - Internship at Rappi, side project: StudyMate app
   - 7 days, 35 messages

### Custom Datasets

Upload your own dataset in JSON format:

```json
{
  "id": "my-dataset",
  "name": "My Custom Dataset",
  "description": "Description here",
  "persona": {
    "name": "User Name",
    "occupation": "Job Title",
    "context": "Background context"
  },
  "days": [
    {
      "dayNumber": 1,
      "dayLabel": "Day 1: Introduction",
      "messages": [
        { "role": "user", "content": "Hello, I'm..." }
      ]
    }
  ]
}
```

## Evaluation Questions

Each dataset has 40 evaluation questions across categories:

| Category | Count | Description |
|----------|-------|-------------|
| Personal | 8 | Basic user information |
| Relationships | 10 | People and connections |
| Projects | 8 | Work and projects |
| Technical | 6 | Technology stack |
| Preferences | 4 | Likes and preferences |
| Temporal | 4 | Dates and deadlines |
| Complex | 5 | Requires inference |

## Docker Setup

The project includes Docker Compose configuration:

```yaml
services:
  postgres:
    # PostgreSQL 16 with Apache AGE 1.5.0
    ports: ["5432:5432"]

  ollama:
    # Ollama for local LLM inference
    ports: ["11434:11434"]
```

Start with:
```bash
docker compose up -d
```

## Testing

```bash
# Unit tests
npm test

# Unit tests with coverage
npm run test:coverage

# E2E tests (requires dev server)
npm run test:e2e

# E2E tests with Playwright UI
npm run test:e2e:ui
```

## Recording Mode

For video capture, enable Recording Mode from the demo page header. This provides:

- Larger fonts (1.25x scale)
- Higher contrast colors
- Hidden non-essential UI elements
- Disabled hover effects (prevents flicker)
- GPU-accelerated animations (60fps)

## Troubleshooting

### Ollama Connection Failed
```bash
# Ensure Ollama is running
ollama serve

# Or via Docker
docker compose up -d ollama

# Check connectivity
curl http://localhost:11434/api/tags
```

### Database Connection Failed
```bash
# Start PostgreSQL
docker compose up -d postgres

# Check connection
docker compose logs postgres
```

### Model Not Available
```bash
# Pull the required model
ollama pull llama3.2:8b

# Or use the settings page to pull models via UI
```

### Graph Extension Error
```bash
# Reinitialize the database
npm run db:setup -- --reset --force
```

## License

MIT

## Credits

Built with:
- [Next.js](https://nextjs.org/) - React framework
- [Apache AGE](https://age.apache.org/) - Graph extension for PostgreSQL
- [Vercel AI SDK](https://sdk.vercel.ai/) - AI provider integration
- [react-force-graph](https://github.com/vasturiano/react-force-graph) - Graph visualization
- [Tailwind CSS](https://tailwindcss.com/) - Styling
