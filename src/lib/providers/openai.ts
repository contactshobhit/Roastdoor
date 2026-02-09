import type { Suggestion, ProviderAdapter } from '../types';
import { parseProviderResponse } from '../prompt';

// ═══════════════════════════════════════════════════════════
// OPENAI PROVIDER — ChatGPT
// ═══════════════════════════════════════════════════════════

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export const openaiProvider: ProviderAdapter = {
  name: 'openai',

  async generate(prompt: string): Promise<Suggestion[]> {
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY not configured');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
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
      throw new Error(`OpenAI API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';

    if (!text) {
      throw new Error('Empty response from OpenAI');
    }

    const parsed = parseProviderResponse(text);

    if (!Array.isArray(parsed)) {
      throw new Error('Invalid response format from OpenAI');
    }

    return parsed as Suggestion[];
  },
};
