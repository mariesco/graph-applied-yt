// src/app/api/config/route.ts
// Runtime configuration endpoint for AI providers and models

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { ApiResponse, AIProvider, ProviderConfig } from '@/lib/types';
import { getAllConfigs, checkOllamaHealth, validateProviderConfig } from '@/lib/ai';
import { getEnv, getFeatureFlags, getAppConfig } from '@/lib/config';
import { debugLog } from '@/lib/config';

export const dynamic = 'force-dynamic';

// Response type for config endpoint
interface ConfigResponse {
  aiProviders: ProviderConfig;
  database: {
    host: string;
    port: number;
    database: string;
    graphName: string;
  };
  featureFlags: {
    enableStreaming: boolean;
    enableTokenTracking: boolean;
    enableLatencyTracking: boolean;
    debugMode: boolean;
    validationMode: boolean;
  };
  app: {
    nodeEnv: string;
    appUrl: string;
    port: number;
  };
  validation: {
    valid: boolean;
    errors: string[];
    warnings: string[];
  };
  ollamaStatus?: {
    available: boolean;
    models: string[];
  };
}

// Schema for PUT request to update config
// Note: Runtime config updates are limited to safe options
const updateConfigSchema = z.object({
  // AI provider can be changed at runtime
  chatProvider: z.enum(['openai', 'anthropic', 'google', 'groq', 'ollama']).optional(),
  chatModel: z.string().optional(),
  extractionProvider: z.enum(['openai', 'anthropic', 'google', 'groq', 'ollama']).optional(),
  extractionModel: z.string().optional(),
  evalProvider: z.enum(['openai', 'anthropic', 'google', 'groq', 'ollama']).optional(),
  evalModel: z.string().optional(),
});

export type UpdateConfigRequest = z.infer<typeof updateConfigSchema>;

// In-memory runtime config overrides
// These persist until server restart
let runtimeConfigOverrides: Partial<{
  chatProvider: AIProvider;
  chatModel: string;
  extractionProvider: AIProvider;
  extractionModel: string;
  evalProvider: AIProvider;
  evalModel: string;
}> = {};

/**
 * GET /api/config
 * Returns the current runtime configuration.
 *
 * Query params:
 *   includeOllama: boolean - Include Ollama status check (default: false)
 *
 * Response: {
 *   success: true,
 *   data: ConfigResponse
 * }
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<ConfigResponse>>> {
  debugLog('general', 'Config GET requested');

  const searchParams = request.nextUrl.searchParams;
  const includeOllama = searchParams.get('includeOllama') === 'true';

  try {
    const env = getEnv();
    const featureFlags = getFeatureFlags();
    const appConfig = getAppConfig();
    const aiProviders = getAllConfigs();
    const validation = validateProviderConfig();

    // Apply runtime overrides if any
    if (runtimeConfigOverrides.chatProvider) {
      aiProviders.chat.provider = runtimeConfigOverrides.chatProvider;
    }
    if (runtimeConfigOverrides.chatModel) {
      aiProviders.chat.model = runtimeConfigOverrides.chatModel;
    }
    if (runtimeConfigOverrides.extractionProvider) {
      aiProviders.extraction.provider = runtimeConfigOverrides.extractionProvider;
    }
    if (runtimeConfigOverrides.extractionModel) {
      aiProviders.extraction.model = runtimeConfigOverrides.extractionModel;
    }
    if (runtimeConfigOverrides.evalProvider) {
      aiProviders.evaluation.provider = runtimeConfigOverrides.evalProvider;
    }
    if (runtimeConfigOverrides.evalModel) {
      aiProviders.evaluation.model = runtimeConfigOverrides.evalModel;
    }

    const response: ConfigResponse = {
      aiProviders,
      database: {
        host: env.POSTGRES_HOST,
        port: env.POSTGRES_PORT,
        database: env.POSTGRES_DB,
        graphName: env.AGE_GRAPH_NAME,
      },
      featureFlags: {
        enableStreaming: featureFlags.enableStreaming,
        enableTokenTracking: featureFlags.enableTokenTracking,
        enableLatencyTracking: featureFlags.enableLatencyTracking,
        debugMode: featureFlags.debugMode,
        validationMode: env.VALIDATION_MODE,
      },
      app: {
        nodeEnv: appConfig.nodeEnv,
        appUrl: appConfig.appUrl,
        port: appConfig.port,
      },
      validation,
    };

    // Optionally include Ollama status
    if (includeOllama) {
      const ollamaHealth = await checkOllamaHealth();
      response.ollamaStatus = {
        available: ollamaHealth.available,
        models: ollamaHealth.models,
      };
    }

    debugLog('general', 'Config GET completed', { hasOverrides: Object.keys(runtimeConfigOverrides).length > 0 });

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    debugLog('general', 'Config GET failed', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get config',
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/config
 * Updates runtime configuration.
 * Changes persist until server restart.
 *
 * Request: {
 *   chatProvider?: AIProvider,
 *   chatModel?: string,
 *   extractionProvider?: AIProvider,
 *   extractionModel?: string,
 *   evalProvider?: AIProvider,
 *   evalModel?: string
 * }
 *
 * Response: {
 *   success: true,
 *   data: { updated: string[], config: ConfigResponse }
 * }
 */
export async function PUT(
  request: NextRequest
): Promise<NextResponse<ApiResponse<{ updated: string[]; config: ProviderConfig }>>> {
  debugLog('general', 'Config PUT requested');

  try {
    const body = await request.json();
    const validation = updateConfigSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request body',
        },
        { status: 400 }
      );
    }

    const updates = validation.data;
    const updated: string[] = [];

    // Apply updates to runtime overrides
    if (updates.chatProvider !== undefined) {
      runtimeConfigOverrides.chatProvider = updates.chatProvider;
      updated.push('chatProvider');
    }
    if (updates.chatModel !== undefined) {
      runtimeConfigOverrides.chatModel = updates.chatModel;
      updated.push('chatModel');
    }
    if (updates.extractionProvider !== undefined) {
      runtimeConfigOverrides.extractionProvider = updates.extractionProvider;
      updated.push('extractionProvider');
    }
    if (updates.extractionModel !== undefined) {
      runtimeConfigOverrides.extractionModel = updates.extractionModel;
      updated.push('extractionModel');
    }
    if (updates.evalProvider !== undefined) {
      runtimeConfigOverrides.evalProvider = updates.evalProvider;
      updated.push('evalProvider');
    }
    if (updates.evalModel !== undefined) {
      runtimeConfigOverrides.evalModel = updates.evalModel;
      updated.push('evalModel');
    }

    // Get updated config
    const aiProviders = getAllConfigs();

    // Apply runtime overrides
    if (runtimeConfigOverrides.chatProvider) {
      aiProviders.chat.provider = runtimeConfigOverrides.chatProvider;
    }
    if (runtimeConfigOverrides.chatModel) {
      aiProviders.chat.model = runtimeConfigOverrides.chatModel;
    }
    if (runtimeConfigOverrides.extractionProvider) {
      aiProviders.extraction.provider = runtimeConfigOverrides.extractionProvider;
    }
    if (runtimeConfigOverrides.extractionModel) {
      aiProviders.extraction.model = runtimeConfigOverrides.extractionModel;
    }
    if (runtimeConfigOverrides.evalProvider) {
      aiProviders.evaluation.provider = runtimeConfigOverrides.evalProvider;
    }
    if (runtimeConfigOverrides.evalModel) {
      aiProviders.evaluation.model = runtimeConfigOverrides.evalModel;
    }

    debugLog('general', 'Config PUT completed', { updated });

    return NextResponse.json({
      success: true,
      data: {
        updated,
        config: aiProviders,
      },
    });
  } catch (error) {
    debugLog('general', 'Config PUT failed', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update config',
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/config
 * Resets runtime configuration overrides to defaults.
 *
 * Response: {
 *   success: true,
 *   data: { reset: true, config: ProviderConfig }
 * }
 */
export async function DELETE(): Promise<NextResponse<ApiResponse<{ reset: boolean; config: ProviderConfig }>>> {
  debugLog('general', 'Config DELETE requested (reset)');

  // Clear all runtime overrides
  runtimeConfigOverrides = {};

  // Get default config
  const aiProviders = getAllConfigs();

  debugLog('general', 'Config reset completed');

  return NextResponse.json({
    success: true,
    data: {
      reset: true,
      config: aiProviders,
    },
  });
}
