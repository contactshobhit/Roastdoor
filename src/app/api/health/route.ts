import { NextRequest, NextResponse } from 'next/server';
import { getConfiguredProviders, testProvider } from '@/lib/providers';
import { testRedisConnection } from '@/lib/db';
import type { ProviderName, HealthResponse } from '@/lib/types';

// ═══════════════════════════════════════════════════════════
// GET /api/health — Health check and provider status
// ═══════════════════════════════════════════════════════════

const ALL_PROVIDERS: ProviderName[] = ['gemini', 'gemini-flash', 'grok', 'openai', 'claude', 'perplexity'];

export async function GET(request: NextRequest) {
  try {
    const configuredProviders = getConfiguredProviders();

    // Build provider status
    const providerStatus: Record<ProviderName, 'up' | 'down' | 'unknown'> = {
      gemini: 'unknown',
      'gemini-flash': 'unknown',
      grok: 'unknown',
      openai: 'unknown',
      claude: 'unknown',
      perplexity: 'unknown',
    };

    // Mark configured providers as 'up' (we assume they're up if configured)
    // Mark unconfigured as 'down'
    for (const provider of ALL_PROVIDERS) {
      providerStatus[provider] = configuredProviders.includes(provider) ? 'up' : 'down';
    }

    // Determine overall status
    const configuredCount = configuredProviders.length;
    let status: HealthResponse['status'];

    if (configuredCount === 0) {
      status = 'down';
    } else if (configuredCount < 3) {
      status = 'degraded';
    } else {
      status = 'ok';
    }

    // Test Redis connectivity (read + write)
    const redisTest = process.env.REDIS_URL
      ? await testRedisConnection()
      : { read: false, write: false, error: 'REDIS_URL not set' };

    // If ?test=true, actually call each configured provider and return real errors
    const testParam = request.nextUrl.searchParams.get('test');
    let providerTests: Record<string, { success: boolean; error?: string }> | undefined;
    if (testParam === 'true') {
      providerTests = {};
      for (const p of configuredProviders) {
        providerTests[p] = await testProvider(p);
      }
    }

    return NextResponse.json({
      status,
      providers: providerStatus,
      ...(providerTests ? { providerTests } : {}),
      redis: redisTest,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json(
      {
        status: 'down',
        providers: {
          gemini: 'unknown',
          'gemini-flash': 'unknown',
          grok: 'unknown',
          openai: 'unknown',
          claude: 'unknown',
          perplexity: 'unknown',
        },
        timestamp: Date.now(),
        error: 'Health check failed',
      },
      { status: 500 }
    );
  }
}
