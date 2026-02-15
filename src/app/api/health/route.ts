import { NextResponse } from 'next/server';
import { getConfiguredProviders } from '@/lib/providers';
import { getRoastCount } from '@/lib/db';
import type { ProviderName, HealthResponse } from '@/lib/types';

// ═══════════════════════════════════════════════════════════
// GET /api/health — Health check and provider status
// ═══════════════════════════════════════════════════════════

const ALL_PROVIDERS: ProviderName[] = ['gemini', 'grok', 'openai', 'claude', 'perplexity'];

export async function GET() {
  try {
    const configuredProviders = getConfiguredProviders();

    // Build provider status
    const providerStatus: Record<ProviderName, 'up' | 'down' | 'unknown'> = {
      gemini: 'unknown',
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

    // Test Redis connectivity
    let redisStatus: 'up' | 'down' | 'not_configured' = 'not_configured';
    try {
      if (process.env.REDIS_URL) {
        await getRoastCount();
        redisStatus = 'up';
      }
    } catch {
      redisStatus = 'down';
    }

    return NextResponse.json({
      status,
      providers: providerStatus,
      redis: redisStatus,
      redisUrlSet: !!process.env.REDIS_URL,
      timestamp: Date.now(),
    } as HealthResponse & { redis: string; redisUrlSet: boolean });
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json(
      {
        status: 'down',
        providers: {
          gemini: 'unknown',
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
