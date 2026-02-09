import { NextRequest, NextResponse } from 'next/server';
import { getRoast, setRoast } from '@/lib/db';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rate-limit';
import { validateCode, validateReviewId, validateReaction } from '@/lib/validate';

// ═══════════════════════════════════════════════════════════
// POST /api/react — Add a reaction to a review
// ═══════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimit = await checkRateLimit(request, 'interaction');
  if (!rateLimit.success) {
    return rateLimitExceededResponse(rateLimit);
  }

  try {
    const body = await request.json();

    // Validate inputs
    const codeResult = validateCode(body.code);
    if (!codeResult.valid) {
      return NextResponse.json({ error: codeResult.error }, { status: 400 });
    }

    const reviewIdResult = validateReviewId(body.reviewId);
    if (!reviewIdResult.valid) {
      return NextResponse.json({ error: reviewIdResult.error }, { status: 400 });
    }

    const reactionResult = validateReaction(body.reaction);
    if (!reactionResult.valid) {
      return NextResponse.json({ error: reactionResult.error }, { status: 400 });
    }

    const code = codeResult.data!;
    const reviewId = reviewIdResult.data!;
    const reaction = reactionResult.data!;

    // Fetch roast
    const roast = await getRoast(code);
    if (!roast) {
      return NextResponse.json({ error: 'Roast not found' }, { status: 404 });
    }

    // Find review
    const review = roast.reviews.find((r) => r.id === reviewId);
    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    // Increment reaction (no limit - it's a party!)
    review.reactions[reaction] = (review.reactions[reaction] || 0) + 1;

    // Save updated roast
    const saved = await setRoast(roast);
    if (!saved) {
      return NextResponse.json(
        { error: 'Failed to save reaction' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      reactions: review.reactions,
    });
  } catch (error) {
    console.error('React error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
