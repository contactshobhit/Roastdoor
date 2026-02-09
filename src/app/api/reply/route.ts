import { NextRequest, NextResponse } from 'next/server';
import { getRoast, setRoast } from '@/lib/db';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rate-limit';
import { validateCode, validateReviewId, validateReply } from '@/lib/validate';

// ═══════════════════════════════════════════════════════════
// POST /api/reply — Add a management reply to a review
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

    const replyResult = validateReply(body.reply);
    if (!replyResult.valid) {
      return NextResponse.json({ error: replyResult.error }, { status: 400 });
    }

    const code = codeResult.data!;
    const reviewId = reviewIdResult.data!;
    const reply = replyResult.data!;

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

    // Check if already has a reply
    if (review.reply) {
      return NextResponse.json(
        { error: 'This review already has a reply' },
        { status: 400 }
      );
    }

    // Add reply
    review.reply = reply;

    // Save updated roast
    const saved = await setRoast(roast);
    if (!saved) {
      return NextResponse.json(
        { error: 'Failed to save reply' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      reply: review.reply,
    });
  } catch (error) {
    console.error('Reply error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
