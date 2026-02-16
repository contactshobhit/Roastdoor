// ═══════════════════════════════════════════════════════════
// ROASTDOOR TYPES
// ═══════════════════════════════════════════════════════════

export interface Suggestion {
  stars: number;
  headline: string;
  pros: string;
  cons: string;
  advice: string;
}

export interface Review {
  id: string;
  stars: number;
  headline: string;
  pros: string;
  cons: string;
  advice: string;
  reactions: Record<ReactionType, number>;
  reply: string;
  ts: number;
}

export interface Roast {
  code: string;
  name: string;
  ctx: string;
  reviews: Review[];
  suggestions: Suggestion[];
  provider: string;
  ts: number;
}

export interface RoastIndexEntry {
  code: string;
  name: string;
  ts: number;
}

export type RoastIndex = RoastIndexEntry[];

export type ReactionType = 'fire' | 'lol' | 'skull' | '100';

export const REACTION_TYPES: ReactionType[] = ['fire', 'lol', 'skull', '100'];

export const REACTION_LABELS: Record<ReactionType, { emoji: string; label: string }> = {
  fire: { emoji: '🔥', label: 'Brutal' },
  lol: { emoji: '😂', label: 'LOL' },
  skull: { emoji: '💀', label: 'Dead' },
  '100': { emoji: '💯', label: 'Facts' },
};

// LLM Provider types
export type ProviderName = 'gemini' | 'gemini-flash' | 'grok' | 'openai' | 'claude' | 'perplexity';

export interface ProviderStats {
  totalCalls: number;
  successes: number;
  failures: number;
  lastUsed: number | null;
}

export interface LLMStats {
  nextIndex: number;
  providers: Record<ProviderName, ProviderStats>;
}

export interface ProviderAdapter {
  name: ProviderName;
  generate: (prompt: string) => Promise<Suggestion[]>;
}

// API Response types
export interface ApiError {
  error: string;
  code?: string;
}

export interface GenerateResponse {
  suggestions: Suggestion[];
  provider: string;
}

export interface RoastResponse {
  roast: Roast;
}

export interface ReviewResponse {
  review: Review;
}

export interface ReactResponse {
  reactions: Record<ReactionType, number>;
}

export interface ReplyResponse {
  reply: string;
}

export interface StatsResponse {
  llm: LLMStats;
  roastCount: number;
}

export interface HealthResponse {
  status: 'ok' | 'degraded' | 'down';
  providers: Record<ProviderName, 'up' | 'down' | 'unknown'>;
  timestamp: number;
}
