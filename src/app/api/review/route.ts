import { NextRequest, NextResponse } from 'next/server';
import { getRoast, setRoast } from '@/lib/db';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rate-limit';
import { validateCode, validateReviewInput, generateUID } from '@/lib/validate';
import type { Review } from '@/lib/types';

// ═══════════════════════════════════════════════════════════
// POST /api/review — Submit a review to a roast
// ═══════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimit = await checkRateLimit(request, 'review');
  if (!rateLimit.success) {
    return rateLimitExceededResponse(rateLimit);
  }

  try {
    const body = await request.json();

    // Validate code
    const codeResult = validateCode(body.code);
    if (!codeResult.valid) {
      return NextResponse.json({ error: codeResult.error }, { status: 400 });
    }

    // Validate review input
    const reviewResult = validateReviewInput(body);
    if (!reviewResult.valid) {
      return NextResponse.json({ error: reviewResult.error }, { status: 400 });
    }

    const code = codeResult.data!;
    const reviewInput = reviewResult.data!;

    // Fetch roast
    const roast = await getRoast(code);
    if (!roast) {
      return NextResponse.json({ error: 'Roast not found' }, { status: 404 });
    }

    // Create review
    const review: Review = {
      id: generateUID(),
      stars: reviewInput.stars,
      headline: reviewInput.headline,
      pros: reviewInput.pros,
      cons: reviewInput.cons,
      advice: reviewInput.advice,
      reactions: {
        fire: 0,
        lol: 0,
        skull: 0,
        '100': 0,
      },
      reply: '',
      ts: Date.now(),
    };

    // Add review to roast
    roast.reviews.push(review);

    // Save updated roast
    const saved = await setRoast(roast);
    if (!saved) {
      return NextResponse.json(
        { error: 'Failed to save review' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      review,
      reviewCount: roast.reviews.length,
    });
  } catch (error) {
    console.error('Review submit error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
