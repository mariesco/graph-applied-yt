// drizzle.config.ts
// Drizzle Kit configuration for migrations

import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './src/lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/memory_agents',
  },
  verbose: true,
  strict: true,
});
