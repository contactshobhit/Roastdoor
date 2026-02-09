import { NextRequest, NextResponse } from 'next/server';
import { generateWithRotation } from '@/lib/providers';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rate-limit';
import { validateName, validateContext, generateCodeFromName } from '@/lib/validate';
import { setRoast, addToRoastIndex, getRoast } from '@/lib/db';
import type { Roast } from '@/lib/types';

// ═══════════════════════════════════════════════════════════
// POST /api/generate — Create a new roast with AI suggestions
// ═══════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimit = await checkRateLimit(request, 'generate');
  if (!rateLimit.success) {
    return rateLimitExceededResponse(rateLimit);
  }

  try {
    const body = await request.json();

    // Validate inputs
    const nameResult = validateName(body.name);
    if (!nameResult.valid) {
      return NextResponse.json({ error: nameResult.error }, { status: 400 });
    }

    const ctxResult = validateContext(body.ctx);
    if (!ctxResult.valid) {
      return NextResponse.json({ error: ctxResult.error }, { status: 400 });
    }

    const name = nameResult.data!;
    const ctx = ctxResult.data!;

    // Generate code from name (use first name as code)
    let code = generateCodeFromName(name);

    // Check if code already exists, if so add a random suffix
    const existing = await getRoast(code);
    if (existing) {
      // Add random letter suffix to make unique
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      code = code + chars[Math.floor(Math.random() * chars.length)];
    }

    // Generate AI suggestions
    const { suggestions, provider } = await generateWithRotation(name, ctx);

    // Create roast object
    const roast: Roast = {
      code,
      name,
      ctx,
      reviews: [],
      suggestions,
      provider,
      ts: Date.now(),
    };

    // Save to database
    const saved = await setRoast(roast);
    if (!saved) {
      return NextResponse.json(
        { error: 'Failed to save roast' },
        { status: 500 }
      );
    }

    // Add to index
    await addToRoastIndex(code, name);

    return NextResponse.json({
      roast,
      suggestionsCount: suggestions.length,
    });
  } catch (error) {
    console.error('Generate error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
