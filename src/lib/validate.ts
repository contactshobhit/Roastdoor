import { REACTION_TYPES, type ReactionType } from './types';

// ═══════════════════════════════════════════════════════════
// INPUT VALIDATION — Sanitize and validate all user inputs
// ═══════════════════════════════════════════════════════════

// Characters for roast codes (alphabetic only, no O/I to avoid confusion)
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  error?: string;
}

/**
 * Generate a roast code from the person's name
 * Uses the first name (uppercase, letters only) + random suffix if needed
 */
export function generateCodeFromName(name: string): string {
  // Extract first name and clean it (letters only, uppercase)
  const firstName = name.trim().split(/\s+/)[0] || '';
  const cleanName = firstName.toUpperCase().replace(/[^A-Z]/g, '');

  // Replace confusing letters
  const normalized = cleanName
    .replace(/O/g, 'Q')
    .replace(/I/g, 'J');

  // If name is valid (3-10 chars), use it directly
  if (normalized.length >= 3 && normalized.length <= 10) {
    return normalized;
  }

  // If name is too short, pad with random letters
  if (normalized.length < 3) {
    let code = normalized;
    while (code.length < 5) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return code;
  }

  // If name is too long, truncate
  return normalized.slice(0, 10);
}

/**
 * Generate a random alphabetic code (fallback)
 */
export function generateCode(): string {
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

/**
 * Generate a unique ID for reviews
 */
export function generateUID(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

/**
 * Validate and sanitize a roast code (3-10 alphabetic characters)
 */
export function validateCode(code: unknown): ValidationResult<string> {
  if (typeof code !== 'string') {
    return { valid: false, error: 'Code must be a string' };
  }

  const cleaned = code.trim().toUpperCase();

  if (cleaned.length < 3 || cleaned.length > 10) {
    return { valid: false, error: 'Code must be 3-10 characters' };
  }

  // Check that all characters are alphabetic
  if (!/^[A-Z]+$/.test(cleaned)) {
    return { valid: false, error: 'Code must be letters only' };
  }

  return { valid: true, data: cleaned };
}

/**
 * Validate and sanitize a name
 */
export function validateName(name: unknown): ValidationResult<string> {
  if (typeof name !== 'string') {
    return { valid: false, error: 'Name must be a string' };
  }

  const cleaned = name.trim();

  if (cleaned.length === 0) {
    return { valid: false, error: 'Name is required' };
  }

  if (cleaned.length > 50) {
    return { valid: false, error: 'Name must be 50 characters or less' };
  }

  return { valid: true, data: cleaned };
}

/**
 * Validate and sanitize context (optional)
 */
export function validateContext(ctx: unknown): ValidationResult<string> {
  if (ctx === undefined || ctx === null || ctx === '') {
    return { valid: true, data: '' };
  }

  if (typeof ctx !== 'string') {
    return { valid: false, error: 'Context must be a string' };
  }

  const cleaned = ctx.trim();

  if (cleaned.length > 200) {
    return { valid: false, error: 'Context must be 200 characters or less' };
  }

  return { valid: true, data: cleaned };
}

/**
 * Validate star rating (1-5)
 */
export function validateStars(stars: unknown): ValidationResult<number> {
  if (typeof stars !== 'number') {
    return { valid: false, error: 'Stars must be a number' };
  }

  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { valid: false, error: 'Stars must be between 1 and 5' };
  }

  return { valid: true, data: stars };
}

/**
 * Validate headline
 */
export function validateHeadline(headline: unknown): ValidationResult<string> {
  if (typeof headline !== 'string') {
    return { valid: false, error: 'Headline must be a string' };
  }

  const cleaned = headline.trim();

  if (cleaned.length === 0) {
    return { valid: false, error: 'Headline is required' };
  }

  if (cleaned.length > 100) {
    return { valid: false, error: 'Headline must be 100 characters or less' };
  }

  return { valid: true, data: cleaned };
}

/**
 * Validate pros/cons text
 */
export function validateReviewText(
  text: unknown,
  fieldName: string
): ValidationResult<string> {
  if (typeof text !== 'string') {
    return { valid: false, error: `${fieldName} must be a string` };
  }

  const cleaned = text.trim();

  if (cleaned.length === 0) {
    return { valid: false, error: `${fieldName} is required` };
  }

  if (cleaned.length > 500) {
    return { valid: false, error: `${fieldName} must be 500 characters or less` };
  }

  return { valid: true, data: cleaned };
}

/**
 * Validate advice (optional)
 */
export function validateAdvice(advice: unknown): ValidationResult<string> {
  if (advice === undefined || advice === null || advice === '') {
    return { valid: true, data: '' };
  }

  if (typeof advice !== 'string') {
    return { valid: false, error: 'Advice must be a string' };
  }

  const cleaned = advice.trim();

  if (cleaned.length > 200) {
    return { valid: false, error: 'Advice must be 200 characters or less' };
  }

  return { valid: true, data: cleaned };
}

/**
 * Validate reaction type
 */
export function validateReaction(reaction: unknown): ValidationResult<ReactionType> {
  if (typeof reaction !== 'string') {
    return { valid: false, error: 'Reaction must be a string' };
  }

  if (!REACTION_TYPES.includes(reaction as ReactionType)) {
    return {
      valid: false,
      error: `Reaction must be one of: ${REACTION_TYPES.join(', ')}`,
    };
  }

  return { valid: true, data: reaction as ReactionType };
}

/**
 * Validate reply text
 */
export function validateReply(reply: unknown): ValidationResult<string> {
  if (typeof reply !== 'string') {
    return { valid: false, error: 'Reply must be a string' };
  }

  const cleaned = reply.trim();

  if (cleaned.length === 0) {
    return { valid: false, error: 'Reply cannot be empty' };
  }

  if (cleaned.length > 500) {
    return { valid: false, error: 'Reply must be 500 characters or less' };
  }

  return { valid: true, data: cleaned };
}

/**
 * Validate review ID
 */
export function validateReviewId(id: unknown): ValidationResult<string> {
  if (typeof id !== 'string') {
    return { valid: false, error: 'Review ID must be a string' };
  }

  const cleaned = id.trim();

  if (cleaned.length === 0 || cleaned.length > 50) {
    return { valid: false, error: 'Invalid review ID' };
  }

  return { valid: true, data: cleaned };
}

/**
 * Validate full review submission
 */
export interface ReviewInput {
  stars: number;
  headline: string;
  pros: string;
  cons: string;
  advice: string;
}

export function validateReviewInput(input: unknown): ValidationResult<ReviewInput> {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Invalid input' };
  }

  const data = input as Record<string, unknown>;

  const starsResult = validateStars(data.stars);
  if (!starsResult.valid) return { valid: false, error: starsResult.error };

  const headlineResult = validateHeadline(data.headline);
  if (!headlineResult.valid) return { valid: false, error: headlineResult.error };

  const prosResult = validateReviewText(data.pros, 'Pros');
  if (!prosResult.valid) return { valid: false, error: prosResult.error };

  const consResult = validateReviewText(data.cons, 'Cons');
  if (!consResult.valid) return { valid: false, error: consResult.error };

  const adviceResult = validateAdvice(data.advice);
  if (!adviceResult.valid) return { valid: false, error: adviceResult.error };

  return {
    valid: true,
    data: {
      stars: starsResult.data!,
      headline: headlineResult.data!,
      pros: prosResult.data!,
      cons: consResult.data!,
      advice: adviceResult.data!,
    },
  };
}
