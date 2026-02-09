// ═══════════════════════════════════════════════════════════
// PROMPT BUILDER — LLM prompt for generating review templates
// ═══════════════════════════════════════════════════════════

export function buildPrompt(name: string, context?: string): string {
  const contextLine = context
    ? `\nContext about ${name}: "${context}". Weave this context into at least half of the reviews.`
    : '';

  return `You are a comedy writer for "Roastdoor", a Glassdoor-style birthday roast app where friends write anonymous performance reviews of the birthday person.

Generate exactly 8 funny Glassdoor-style review templates for "${name}".${contextLine}

Requirements for each review:
- stars: Rating from 1-5. VARY the ratings across all 8 reviews (include at least one 1-star, one 2-star, one 5-star, and mix others)
- headline: A witty review title, maximum 8 words. Think Glassdoor review headlines but funnier.
- pros: Funny positive traits about being their friend, 1-2 vivid sentences
- cons: Humorous complaints about them, 1-2 vivid sentences
- advice: Comedic "advice to management" (what they should change), 1 short sentence

Tone guidelines:
- Range from affectionate to savage across the 8 reviews
- Birthday roast humor — funny but not truly mean
- Think: what would a friend write who knows them well
- Avoid generic jokes — make them specific and personal-feeling
- Keep it PG-13

CRITICAL: Respond ONLY with a raw JSON array. No markdown, no backticks, no explanation.
Format: [{"stars":3,"headline":"...","pros":"...","cons":"...","advice":"..."},...]`;
}

export function parseProviderResponse(text: string): unknown {
  // Clean up common issues with LLM JSON responses
  let cleaned = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  // Handle if response starts with text before JSON
  const jsonStart = cleaned.indexOf('[');
  if (jsonStart > 0) {
    cleaned = cleaned.slice(jsonStart);
  }

  // Handle if response has text after JSON
  const jsonEnd = cleaned.lastIndexOf(']');
  if (jsonEnd > 0 && jsonEnd < cleaned.length - 1) {
    cleaned = cleaned.slice(0, jsonEnd + 1);
  }

  return JSON.parse(cleaned);
}
