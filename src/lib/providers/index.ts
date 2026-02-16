import type { Suggestion, ProviderAdapter, ProviderName } from '../types';
import { getAndIncrementNextIndex, recordProviderCall } from '../db';
import { buildPrompt } from '../prompt';
import { geminiProvider } from './gemini';
import { geminiFlashProvider } from './gemini-flash';
import { grokProvider } from './grok';
import { openaiProvider } from './openai';
import { claudeProvider } from './claude';
import { perplexityProvider } from './perplexity';

// ═══════════════════════════════════════════════════════════
// LLM PROVIDER ROTATION
// Round-robin across 6 providers with fallback
// ═══════════════════════════════════════════════════════════

const PROVIDERS: ProviderAdapter[] = [
  geminiProvider,
  geminiFlashProvider,
  grokProvider,
  openaiProvider,
  claudeProvider,
  perplexityProvider,
];

const PROVIDER_ORDER: ProviderName[] = ['gemini', 'gemini-flash', 'grok', 'openai', 'claude', 'perplexity'];

export interface GenerateResult {
  suggestions: Suggestion[];
  provider: ProviderName;
}

/**
 * Generate suggestions using provider rotation with fallback.
 * Starts from the next provider in rotation and tries each one until success.
 * If all providers fail, returns empty suggestions.
 */
export async function generateWithRotation(
  name: string,
  context?: string
): Promise<GenerateResult> {
  const prompt = buildPrompt(name, context);
  const startIndex = await getAndIncrementNextIndex();

  let lastError: Error | null = null;

  // Try each provider starting from the rotation index
  for (let i = 0; i < PROVIDERS.length; i++) {
    const index = (startIndex + i) % PROVIDERS.length;
    const provider = PROVIDERS[index];

    try {
      console.log(`Trying provider: ${provider.name}`);
      const suggestions = await provider.generate(prompt);

      // Validate suggestions
      if (Array.isArray(suggestions) && suggestions.length > 0) {
        await recordProviderCall(provider.name, true);
        console.log(`Success with provider: ${provider.name}`);
        return {
          suggestions: suggestions.slice(0, 8), // Ensure max 8
          provider: provider.name,
        };
      }

      throw new Error('Invalid suggestions returned');
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`Provider ${provider.name} failed:`, lastError.message);
      await recordProviderCall(provider.name, false);
    }
  }

  // All providers failed
  console.error('All providers failed. Last error:', lastError?.message);
  return {
    suggestions: [],
    provider: PROVIDER_ORDER[startIndex],
  };
}

/**
 * Check which providers are configured (have API keys)
 */
export function getConfiguredProviders(): ProviderName[] {
  const configured: ProviderName[] = [];

  if (process.env.GEMINI_API_KEY) configured.push('gemini', 'gemini-flash');
  if (process.env.XAI_API_KEY) configured.push('grok');
  if (process.env.OPENAI_API_KEY) configured.push('openai');
  if (process.env.ANTHROPIC_API_KEY) configured.push('claude');
  if (process.env.PERPLEXITY_API_KEY) configured.push('perplexity');

  return configured;
}

/**
 * Test a specific provider
 */
export async function testProvider(
  providerName: ProviderName
): Promise<{ success: boolean; error?: string }> {
  const provider = PROVIDERS.find((p) => p.name === providerName);

  if (!provider) {
    return { success: false, error: 'Provider not found' };
  }

  try {
    const testPrompt = buildPrompt('Test Person', 'friendly colleague');
    const suggestions = await provider.generate(testPrompt);

    if (Array.isArray(suggestions) && suggestions.length > 0) {
      return { success: true };
    }

    return { success: false, error: 'Invalid response format' };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
