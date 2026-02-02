// src/lib/db/client.ts
// Database client singleton for PostgreSQL with Drizzle ORM

import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { getDatabaseConfig, debugLog } from '@/lib/config';

// Global singleton for the database pool
let pool: Pool | null = null;
let db: ReturnType<typeof drizzle<typeof schema>> | null = null;

/**
 * Gets or creates the PostgreSQL connection pool.
 */
export function getPool(): Pool {
  if (pool) {
    return pool;
  }

  const config = getDatabaseConfig();

  pool = new Pool({
    connectionString: config.url,
    max: 20, // Maximum pool size
    idleTimeoutMillis: 30000, // Close idle connections after 30s
    connectionTimeoutMillis: 5000, // Fail connection after 5s
  });

  // Log connection errors
  pool.on('error', (err) => {
    console.error('[DB] Unexpected error on idle client', err);
  });

  debugLog('general', 'PostgreSQL pool created', { host: config.host, database: config.database });

  return pool;
}

/**
 * Gets or creates the Drizzle database instance.
 */
export function getDb() {
  if (db) {
    return db;
  }

  const currentPool = getPool();
  db = drizzle(currentPool, { schema });

  debugLog('general', 'Drizzle ORM instance created');

  return db;
}

/**
 * Executes a raw SQL query.
 * Useful for AGE graph queries that Drizzle doesn't support natively.
 */
export async function executeRawQuery<T = unknown>(
  query: string,
  params: unknown[] = []
): Promise<T[]> {
  const currentPool = getPool();

  debugLog('graph', 'Executing raw query', { query, params });

  const result = await currentPool.query(query, params);
  return result.rows as T[];
}

/**
 * Tests the database connection.
 * Returns true if connected, false otherwise.
 */
export async function testConnection(): Promise<boolean> {
  try {
    const currentPool = getPool();
    const result = await currentPool.query('SELECT 1 as connected');
    return result.rows[0]?.connected === 1;
  } catch (error) {
    debugLog('general', 'Database connection test failed', error);
    return false;
  }
}

/**
 * Closes the database connection pool.
 * Should be called during graceful shutdown.
 */
export async function closeConnection(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    db = null;
    debugLog('general', 'Database connection pool closed');
  }
}

/**
 * Gets the current pool statistics.
 */
export function getPoolStats(): {
  totalCount: number;
  idleCount: number;
  waitingCount: number;
} {
  const currentPool = getPool();
  return {
    totalCount: currentPool.totalCount,
    idleCount: currentPool.idleCount,
    waitingCount: currentPool.waitingCount,
  };
}

// Export the schema for use in queries
export { schema };

// Export the drizzle instance type for type inference
export type Database = ReturnType<typeof getDb>;
