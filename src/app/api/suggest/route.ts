import { NextRequest, NextResponse } from 'next/server';
import { generateWithRotation } from '@/lib/providers';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rate-limit';
import { getRoast, setRoast } from '@/lib/db';

// ═══════════════════════════════════════════════════════════
// POST /api/suggest — Generate AI suggestions for existing roast
// ═══════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  const rateLimit = await checkRateLimit(request, 'generate');
  if (!rateLimit.success) {
    return rateLimitExceededResponse(rateLimit);
  }

  try {
    const body = await request.json();
    const code = (body.code || '').trim().toUpperCase();

    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    const roast = await getRoast(code);
    if (!roast) {
      return NextResponse.json({ error: 'Roast not found' }, { status: 404 });
    }

    // Generate AI suggestions
    const { suggestions, provider } = await generateWithRotation(roast.name, roast.ctx);

    if (!suggestions.length) {
      return NextResponse.json(
        { error: 'All AI providers failed. Please try again later.' },
        { status: 502 }
      );
    }

    // Update roast with new suggestions
    roast.suggestions = suggestions;
    roast.provider = provider;

    const saved = await setRoast(roast);
    if (!saved) {
      return NextResponse.json({ error: 'Failed to save suggestions' }, { status: 500 });
    }

    return NextResponse.json({ suggestions, provider });
  } catch (error) {
    console.error('Suggest error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
