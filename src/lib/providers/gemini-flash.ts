import type { Suggestion, ProviderAdapter } from '../types';
import { parseProviderResponse } from '../prompt';

// ═══════════════════════════════════════════════════════════
// GEMINI FLASH LITE PROVIDER — Google AI (separate quota)
// ═══════════════════════════════════════════════════════════

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

export const geminiFlashProvider: ProviderAdapter = {
  name: 'gemini-flash',

  async generate(prompt: string): Promise<Suggestion[]> {
    if (!GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY not configured');
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.9,
            maxOutputTokens: 2048,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Gemini Flash Lite API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    if (!text) {
      throw new Error('Empty response from Gemini Flash Lite');
    }

    const parsed = parseProviderResponse(text);

    if (!Array.isArray(parsed)) {
      throw new Error('Invalid response format from Gemini Flash Lite');
    }

    return parsed as Suggestion[];
  },
};
