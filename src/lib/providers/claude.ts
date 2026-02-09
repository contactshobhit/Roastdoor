import type { Suggestion, ProviderAdapter } from '../types';
import { parseProviderResponse } from '../prompt';

// ═══════════════════════════════════════════════════════════
// CLAUDE PROVIDER — Anthropic
// ═══════════════════════════════════════════════════════════

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514';

export const claudeProvider: ProviderAdapter = {
  name: 'claude',

  async generate(prompt: string): Promise<Suggestion[]> {
    if (!ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY not configured');
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 2048,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Claude API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const text = data.content
      ?.filter((block: { type: string }) => block.type === 'text')
      .map((block: { text: string }) => block.text)
      .join('') || '';

    if (!text) {
      throw new Error('Empty response from Claude');
    }

    const parsed = parseProviderResponse(text);

    if (!Array.isArray(parsed)) {
      throw new Error('Invalid response format from Claude');
    }

    return parsed as Suggestion[];
  },
};
