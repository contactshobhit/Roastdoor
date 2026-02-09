import { NextRequest, NextResponse } from 'next/server';
import { getRoast, getRoastIndex } from '@/lib/db';
import { validateCode } from '@/lib/validate';

// ═══════════════════════════════════════════════════════════
// GET /api/roast?code=XXXXX — Fetch a roast by code
// GET /api/roast — Fetch roast index (all roasts)
// ═══════════════════════════════════════════════════════════

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  try {
    // If no code provided, return the index
    if (!code) {
      const index = await getRoastIndex();
      return NextResponse.json({ index });
    }

    // Validate code
    const codeResult = validateCode(code);
    if (!codeResult.valid) {
      return NextResponse.json({ error: codeResult.error }, { status: 400 });
    }

    // Fetch roast
    const roast = await getRoast(codeResult.data!);

    if (!roast) {
      return NextResponse.json(
        { error: 'Roast not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ roast });
  } catch (error) {
    console.error('Roast fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
