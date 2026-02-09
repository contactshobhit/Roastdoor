import type { Suggestion, ProviderAdapter } from '../types';
import { parseProviderResponse } from '../prompt';

// ═══════════════════════════════════════════════════════════
// PERPLEXITY PROVIDER — OpenAI-compatible API
// ═══════════════════════════════════════════════════════════

const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;
const PERPLEXITY_MODEL = process.env.PERPLEXITY_MODEL || 'sonar';

export const perplexityProvider: ProviderAdapter = {
  name: 'perplexity',

  async generate(prompt: string): Promise<Suggestion[]> {
    if (!PERPLEXITY_API_KEY) {
      throw new Error('PERPLEXITY_API_KEY not configured');
    }

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
      },
      body: JSON.stringify({
        model: PERPLEXITY_MODEL,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.9,
        max_tokens: 2048,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Perplexity API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';

    if (!text) {
      throw new Error('Empty response from Perplexity');
    }

    const parsed = parseProviderResponse(text);

    if (!Array.isArray(parsed)) {
      throw new Error('Invalid response format from Perplexity');
    }

    return parsed as Suggestion[];
  },
};
