# Memory Agent Comparison System

## Build & Run

```bash
# Install dependencies
npm install

# Development
npm run dev

# Build
npm run build

# Lint
npm run lint
```

## Patterns

### Project Structure
- Next.js App Router with src/app directory
- Import alias: @/* maps to src/*
- Components organized by feature in src/components/
- Business logic in src/lib/
- Custom hooks in src/hooks/

### Code Style
- ESLint with Next.js config (flat config format in eslint.config.mjs)
- Prettier for formatting
- TypeScript strict mode

## Dependencies
- Next.js 16.1.6
- React 18
- Tailwind CSS
- TypeScript 5
- Vercel AI SDK (ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google, @ai-sdk/groq)
- ollama-ai-provider (requires --legacy-peer-deps due to zod 4.x conflict)
- react-force-graph-2d (for graph visualization)

## Docker

```bash
# Start PostgreSQL with Apache AGE (uses port 15432 to avoid conflicts)
cd docker && POSTGRES_PORT=15432 docker compose up -d postgres

# Start all services (PostgreSQL + Ollama)
cd docker && POSTGRES_PORT=15432 docker compose up -d

# Stop services
cd docker && docker compose down

# Reset database (remove volumes)
cd docker && docker compose down -v
```

### PostgreSQL with Apache AGE
- Uses custom Dockerfile that installs Apache AGE 1.5.0 for PostgreSQL 16
- Graph name: `user_knowledge`
- Init script creates all tables in public schema
- Set `POSTGRES_PORT` env var to change external port (default: 5433)

## Gotchas
- ESLint uses flat config format (eslint.config.mjs), not .eslintrc
- Prettier config is in .prettierrc (JSON format)
- Port 5432 may be in use locally; Docker uses 15432 by default
- Apache AGE requires LOAD 'age' before using graph functions
- SET search_path must include ag_catalog to use AGE Cypher functions
- ollama-ai-provider requires zod 3.x; install with --legacy-peer-deps
- Ollama baseURL must be passed to createOllama(), not to model call
- ESLint react-hooks/set-state-in-effect rule: use RAF/setTimeout for deferred setState in effects
- Dynamic ring colors: use --tw-ring-color CSS variable, not ringColor prop

## AI Provider Usage

```typescript
import { createAIModel, getChatConfig } from '@/lib/ai';

// Create model from config
const model = createAIModel(getChatConfig());

// Check Ollama health
const health = await checkOllamaHealth();
if (health.available) {
  console.log('Models:', health.models);
}
```

## Utility Scripts

```bash
# Initialize database and graph
npm run db:setup
npm run db:setup -- --reset  # Drop and recreate

# Seed with dataset conversations
npm run db:seed
npm run db:seed -- --dataset content-creator --reset-graph

# Run headless evaluation
npm run evaluation
npm run evaluation -- --dataset content-creator --export json

# Export evaluation results
npm run export
npm run export -- --run-id <id> --format csv
```

### Script Patterns
- Scripts use `tsconfig.scripts.json` with CommonJS module format
- Scripts inline dataset definitions to avoid ts-node path alias issues
- Use `dotenv` to load `.env.local` and `.env` files
- AGE queries need `LOAD 'age'` per connection (not just per transaction)
- Always call `pool.end()` in finally block to prevent hanging

## Graph API Patterns

### Cypher Query Execution
- Use `executeCypher()` from `@/lib/graph/client` for standard queries
- For custom queries needing transaction control, use `pool.connect()` directly
- AGE requires explicit column definitions: `as (colname agtype)`
- Always wrap in BEGIN/COMMIT/ROLLBACK for safety

### Security for User-Provided Queries
- Block SQL injection patterns: UNION, --, chained statements
- Block AGE-specific attacks: cypher(), create_graph, drop_graph
- Block $$ delimiter escapes
- Mutations disabled by default, require explicit allowMutations flag

### RETURN Column Inference
- Parse RETURN clause to extract column names
- Handle parenthesis depth for function calls with commas
- Default all columns to `agtype` type
