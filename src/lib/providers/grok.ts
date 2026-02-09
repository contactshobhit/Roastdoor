import type { Suggestion, ProviderAdapter } from '../types';
import { parseProviderResponse } from '../prompt';

// ═══════════════════════════════════════════════════════════
// GROK PROVIDER — xAI (OpenAI-compatible API)
// ═══════════════════════════════════════════════════════════

const XAI_API_KEY = process.env.XAI_API_KEY;
const GROK_MODEL = process.env.GROK_MODEL || 'grok-3-mini-fast';

export const grokProvider: ProviderAdapter = {
  name: 'grok',

  async generate(prompt: string): Promise<Suggestion[]> {
    if (!XAI_API_KEY) {
      throw new Error('XAI_API_KEY not configured');
    }

    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${XAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROK_MODEL,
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
      throw new Error(`Grok API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';

    if (!text) {
      throw new Error('Empty response from Grok');
    }

    const parsed = parseProviderResponse(text);

    if (!Array.isArray(parsed)) {
      throw new Error('Invalid response format from Grok');
    }

    return parsed as Suggestion[];
  },
};
