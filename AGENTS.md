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
