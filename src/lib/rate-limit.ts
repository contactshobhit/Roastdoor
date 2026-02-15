import { incrementRateLimit } from './db';
import { NextRequest } from 'next/server';

// ═══════════════════════════════════════════════════════════
// RATE LIMITING — Simple sliding-window using Redis INCR
// ═══════════════════════════════════════════════════════════

const RATE_LIMITS = {
  generate: { max: 10, windowSeconds: 3600 },
  interaction: { max: 60, windowSeconds: 3600 },
  review: { max: 30, windowSeconds: 3600 },
} as const;

export type RateLimitType = 'generate' | 'interaction' | 'review';

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Get the client IP address from a request
 */
export function getClientIP(request: NextRequest): string {
  // Try various headers that might contain the real IP
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  const realIP = request.headers.get('x-real-ip');
  if (realIP) {
    return realIP;
  }

  // Vercel-specific header
  const vercelIP = request.headers.get('x-vercel-forwarded-for');
  if (vercelIP) {
    return vercelIP.split(',')[0].trim();
  }

  // Fallback - in development this might be 127.0.0.1
  return '127.0.0.1';
}

/**
 * Check rate limit for a request
 */
export async function checkRateLimit(
  request: NextRequest,
  type: RateLimitType
): Promise<RateLimitResult> {
  const ip = getClientIP(request);
  const config = RATE_LIMITS[type];
  const key = `ratelimit:${type}:${ip}`;

  try {
    const count = await incrementRateLimit(key, config.windowSeconds);

    return {
      success: count <= config.max,
      limit: config.max,
      remaining: Math.max(0, config.max - count),
      reset: Date.now() + config.windowSeconds * 1000,
    };
  } catch (error) {
    console.error('Rate limit check failed:', error);
    // On error, allow the request (fail open)
    return {
      success: true,
      limit: 0,
      remaining: 0,
      reset: Date.now(),
    };
  }
}

/**
 * Create rate limit exceeded response
 */
export function rateLimitExceededResponse(result: RateLimitResult): Response {
  const resetDate = new Date(result.reset);

  return new Response(
    JSON.stringify({
      error: 'Rate limit exceeded',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil((result.reset - Date.now()) / 1000),
      resetAt: resetDate.toISOString(),
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
        'X-RateLimit-Reset': String(result.reset),
        'Retry-After': String(Math.ceil((result.reset - Date.now()) / 1000)),
      },
    }
  );
}
