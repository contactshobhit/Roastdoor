import type { Roast, RoastIndex, LLMStats, ProviderName } from './types';
import Redis from 'ioredis';

// ═══════════════════════════════════════════════════════════
// DATABASE LAYER — Redis (ioredis) with in-memory fallback
// ═══════════════════════════════════════════════════════════

const ROAST_PREFIX = 'roast:';
const ROAST_INDEX_KEY = 'roast-index';
const LLM_STATS_KEY = 'llm-stats';

// Check if Redis is configured
const REDIS_URL = process.env.REDIS_URL;
const hasRedis = !!REDIS_URL;

// In-memory storage for local development
const memoryStore: Map<string, unknown> = new Map();

// Lazy Redis client (reused across warm invocations)
let redis: Redis | null = null;
function getRedis(): Redis | null {
  if (!hasRedis) return null;
  if (!redis) {
    // Redis Cloud (Vercel Redis) requires TLS for external connections
    const useTLS = REDIS_URL!.startsWith('rediss://');
    redis = new Redis(REDIS_URL!, {
      maxRetriesPerRequest: 2,
      lazyConnect: true,
      // Enable TLS for rediss:// URLs or Redis Cloud hosts
      ...(useTLS || REDIS_URL!.includes('redislabs.com') || REDIS_URL!.includes('upstash.io')
        ? { tls: { rejectUnauthorized: false } }
        : {}),
    });
    redis.connect().catch((err) => {
      console.error('Redis connection error:', err);
    });
  }
  return redis;
}

// ─── Storage abstraction ────────────────────────────────────

async function get<T>(key: string): Promise<T | null> {
  const client = getRedis();
  if (client) {
    const val = await client.get(key);
    if (val === null) return null;
    return JSON.parse(val) as T;
  }
  return (memoryStore.get(key) as T) || null;
}

async function set(key: string, value: unknown): Promise<void> {
  const client = getRedis();
  if (client) {
    await client.set(key, JSON.stringify(value));
  } else {
    memoryStore.set(key, value);
  }
}

async function del(key: string): Promise<void> {
  const client = getRedis();
  if (client) {
    await client.del(key);
  } else {
    memoryStore.delete(key);
  }
}

// ─── Roast Operations ───────────────────────────────────────

export async function getRoast(code: string): Promise<Roast | null> {
  try {
    return await get<Roast>(`${ROAST_PREFIX}${code.toUpperCase()}`);
  } catch (error) {
    console.error('Error getting roast:', error);
    return null;
  }
}

export async function setRoast(roast: Roast): Promise<boolean> {
  try {
    await set(`${ROAST_PREFIX}${roast.code}`, roast);
    return true;
  } catch (error) {
    console.error('Error setting roast:', error);
    return false;
  }
}

export async function deleteRoast(code: string): Promise<boolean> {
  try {
    await del(`${ROAST_PREFIX}${code.toUpperCase()}`);
    return true;
  } catch (error) {
    console.error('Error deleting roast:', error);
    return false;
  }
}

// ─── Roast Index Operations ─────────────────────────────────

export async function getRoastIndex(): Promise<RoastIndex> {
  try {
    const index = await get<RoastIndex>(ROAST_INDEX_KEY);
    return index || [];
  } catch (error) {
    console.error('Error getting roast index:', error);
    return [];
  }
}

export async function addToRoastIndex(code: string, name: string): Promise<boolean> {
  try {
    const index = await getRoastIndex();
    index.push({ code, name, ts: Date.now() });
    await set(ROAST_INDEX_KEY, index);
    return true;
  } catch (error) {
    console.error('Error adding to roast index:', error);
    return false;
  }
}

export async function removeFromRoastIndex(code: string): Promise<boolean> {
  try {
    const index = await getRoastIndex();
    const filtered = index.filter((entry) => entry.code !== code);
    await set(ROAST_INDEX_KEY, filtered);
    return true;
  } catch (error) {
    console.error('Error removing from roast index:', error);
    return false;
  }
}

// ─── LLM Stats Operations ───────────────────────────────────

const DEFAULT_LLM_STATS: LLMStats = {
  nextIndex: 0,
  providers: {
    gemini: { totalCalls: 0, successes: 0, failures: 0, lastUsed: null },
    grok: { totalCalls: 0, successes: 0, failures: 0, lastUsed: null },
    openai: { totalCalls: 0, successes: 0, failures: 0, lastUsed: null },
    claude: { totalCalls: 0, successes: 0, failures: 0, lastUsed: null },
    perplexity: { totalCalls: 0, successes: 0, failures: 0, lastUsed: null },
  },
};

export async function getLLMStats(): Promise<LLMStats> {
  try {
    const stats = await get<LLMStats>(LLM_STATS_KEY);
    return stats || { ...DEFAULT_LLM_STATS };
  } catch (error) {
    console.error('Error getting LLM stats:', error);
    return { ...DEFAULT_LLM_STATS };
  }
}

export async function setLLMStats(stats: LLMStats): Promise<boolean> {
  try {
    await set(LLM_STATS_KEY, stats);
    return true;
  } catch (error) {
    console.error('Error setting LLM stats:', error);
    return false;
  }
}

export async function recordProviderCall(
  provider: ProviderName,
  success: boolean
): Promise<void> {
  try {
    const stats = await getLLMStats();
    stats.providers[provider].totalCalls++;
    if (success) {
      stats.providers[provider].successes++;
    } else {
      stats.providers[provider].failures++;
    }
    stats.providers[provider].lastUsed = Date.now();
    await setLLMStats(stats);
  } catch (error) {
    console.error('Error recording provider call:', error);
  }
}

export async function getAndIncrementNextIndex(): Promise<number> {
  try {
    const stats = await getLLMStats();
    const index = stats.nextIndex;
    stats.nextIndex = (stats.nextIndex + 1) % 5; // 5 providers
    await setLLMStats(stats);
    return index;
  } catch (error) {
    console.error('Error getting next index:', error);
    return 0;
  }
}

// ─── Rate Limiting Keys ─────────────────────────────────────

export async function incrementRateLimit(key: string, ttlSeconds: number): Promise<number> {
  try {
    const client = getRedis();
    if (client) {
      const count = await client.incr(key);
      if (count === 1) {
        await client.expire(key, ttlSeconds);
      }
      return count;
    } else {
      // In-memory: simple increment
      const current = (memoryStore.get(key) as number) || 0;
      memoryStore.set(key, current + 1);
      return current + 1;
    }
  } catch (error) {
    console.error('Error incrementing rate limit:', error);
    return 0;
  }
}

// ─── Utility Functions ──────────────────────────────────────

export async function getRoastCount(): Promise<number> {
  try {
    const index = await getRoastIndex();
    return index.length;
  } catch (error) {
    console.error('Error getting roast count:', error);
    return 0;
  }
}

// Diagnostic: test Redis read/write and return detailed results
export async function testRedisConnection(): Promise<{
  read: boolean;
  write: boolean;
  error?: string;
}> {
  const client = getRedis();
  if (!client) return { read: false, write: false, error: 'Redis not configured' };

  const result = { read: false, write: false, error: undefined as string | undefined };

  try {
    await client.get('_health_test');
    result.read = true;
  } catch (err) {
    result.error = `Read failed: ${err instanceof Error ? err.message : String(err)}`;
  }

  try {
    await client.set('_health_test', 'ok');
    result.write = true;
  } catch (err) {
    result.error = `Write failed: ${err instanceof Error ? err.message : String(err)}`;
  }

  return result;
}

// Log storage mode on startup
if (!hasRedis) {
  console.log('⚠️  Running with in-memory storage (data will be lost on restart)');
  console.log('   Set REDIS_URL for persistent storage');
} else {
  console.log('✅ Redis configured:', REDIS_URL!.replace(/\/\/.*@/, '//***@'));
}
