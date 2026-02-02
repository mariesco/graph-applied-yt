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

## Gotchas
- ESLint uses flat config format (eslint.config.mjs), not .eslintrc
- Prettier config is in .prettierrc (JSON format)
