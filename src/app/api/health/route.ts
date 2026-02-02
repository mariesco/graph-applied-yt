// src/app/api/health/route.ts
// Health check endpoint for system status

import { NextResponse } from 'next/server';
import type { ApiResponse, HealthCheckResponse, HealthStatus } from '@/lib/types';
import { testConnection } from '@/lib/db/client';
import { testGraphConnection } from '@/lib/graph';
import { checkOllamaHealth, getAllConfigs } from '@/lib/ai';
import { debugLog } from '@/lib/config';

export const dynamic = 'force-dynamic';

/**
 * GET /api/health
 * Returns the health status of all system dependencies.
 *
 * Response: {
 *   success: true,
 *   data: HealthCheckResponse
 * }
 */
export async function GET(): Promise<NextResponse<ApiResponse<HealthCheckResponse>>> {
  debugLog('general', 'Health check requested');

  const startTime = Date.now();

  // Check all dependencies in parallel for faster response
  const [databaseResult, graphResult, ollamaResult] = await Promise.allSettled([
    testConnection(),
    testGraphConnection(),
    checkOllamaHealth(),
  ]);

  // Extract results from Promise.allSettled
  const databaseHealthy = databaseResult.status === 'fulfilled' && databaseResult.value === true;
  const graphHealthy = graphResult.status === 'fulfilled' && graphResult.value === true;
  const ollamaHealthy = ollamaResult.status === 'fulfilled' && ollamaResult.value.available === true;
  const ollamaModels = ollamaResult.status === 'fulfilled' && ollamaResult.value.available
    ? ollamaResult.value.models
    : [];

  // Determine overall status
  let status: HealthStatus = 'healthy';
  if (!databaseHealthy || !graphHealthy) {
    // Critical dependencies down = unhealthy
    status = 'unhealthy';
  } else if (!ollamaHealthy) {
    // Ollama is optional if using cloud providers
    const configs = getAllConfigs();
    const allUsingOllama =
      configs.chat.provider === 'ollama' &&
      configs.extraction.provider === 'ollama' &&
      configs.evaluation.provider === 'ollama';

    if (allUsingOllama) {
      // Ollama is required but not available
      status = 'unhealthy';
    } else {
      // Ollama is just one option, system can still work
      status = 'degraded';
    }
  }

  const healthResponse: HealthCheckResponse = {
    status,
    database: databaseHealthy,
    graphDatabase: graphHealthy,
    ollama: ollamaHealthy,
    ollamaModels: ollamaModels.length > 0 ? ollamaModels : undefined,
    timestamp: new Date(),
  };

  const latency = Date.now() - startTime;
  debugLog('general', 'Health check completed', { status, latencyMs: latency });

  // Return appropriate HTTP status based on health
  const httpStatus = status === 'healthy' ? 200 : status === 'degraded' ? 200 : 503;

  return NextResponse.json(
    { success: true, data: healthResponse },
    { status: httpStatus }
  );
}
