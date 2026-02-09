import type { Roast, RoastIndex, LLMStats, ProviderName } from './types';

// ═══════════════════════════════════════════════════════════
// DATABASE LAYER — Vercel KV with in-memory fallback
// ═══════════════════════════════════════════════════════════

const ROAST_PREFIX = 'roast:';
const ROAST_INDEX_KEY = 'roast-index';
const LLM_STATS_KEY = 'llm-stats';

// Check if KV is configured
const hasKV = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);

// In-memory storage for local development
const memoryStore: Map<string, unknown> = new Map();

// Lazy-load KV only if configured
let kv: typeof import('@vercel/kv').kv | null = null;
async function getKV() {
  if (!hasKV) return null;
  if (!kv) {
    const module = await import('@vercel/kv');
    kv = module.kv;
  }
  return kv;
}

// ─── Storage abstraction ────────────────────────────────────

async function get<T>(key: string): Promise<T | null> {
  const kvClient = await getKV();
  if (kvClient) {
    return kvClient.get<T>(key);
  }
  return (memoryStore.get(key) as T) || null;
}

async function set(key: string, value: unknown): Promise<void> {
  const kvClient = await getKV();
  if (kvClient) {
    await kvClient.set(key, value);
  } else {
    memoryStore.set(key, value);
  }
}

async function del(key: string): Promise<void> {
  const kvClient = await getKV();
  if (kvClient) {
    await kvClient.del(key);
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

export async function getRateLimitCount(key: string): Promise<number> {
  try {
    const count = await get<number>(key);
    return count || 0;
  } catch (error) {
    console.error('Error getting rate limit count:', error);
    return 0;
  }
}

export async function incrementRateLimit(key: string, ttlSeconds: number): Promise<number> {
  try {
    const kvClient = await getKV();
    if (kvClient) {
      const count = await kvClient.incr(key);
      if (count === 1) {
        await kvClient.expire(key, ttlSeconds);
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

// Log storage mode on startup
if (!hasKV) {
  console.log('⚠️  Running with in-memory storage (data will be lost on restart)');
  console.log('   Set KV_REST_API_URL and KV_REST_API_TOKEN for persistent storage');
}
