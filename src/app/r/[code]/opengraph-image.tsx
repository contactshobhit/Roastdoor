import { ImageResponse } from 'next/og';
import { getRoast } from '@/lib/db';
import { validateCode } from '@/lib/validate';

export const alt = 'Roastdoor - Anonymous Birthday Roasts';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OGImage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const result = validateCode(code);

  if (!result.valid) {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#08080a',
            color: '#FFD700',
            fontSize: 48,
            fontFamily: 'system-ui',
          }}
        >
          Roastdoor
        </div>
      ),
      { ...size },
    );
  }

  const roast = await getRoast(result.data!);

  if (!roast) {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#08080a',
            color: '#e0dbd2',
            fontSize: 36,
            fontFamily: 'system-ui',
          }}
        >
          Roast not found
        </div>
      ),
      { ...size },
    );
  }

  const reviewCount = roast.reviews.length;
  const avg = reviewCount
    ? (roast.reviews.reduce((s, r) => s + r.stars, 0) / reviewCount).toFixed(1)
    : null;
  const fullStars = avg ? Math.round(parseFloat(avg)) : 0;
  const starDisplay = '\u2605'.repeat(fullStars) + '\u2606'.repeat(5 - fullStars);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #08080a 0%, #1a1008 50%, #08080a 100%)',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ fontSize: 72, display: 'flex' }}>🔥</div>

        <div
          style={{
            fontSize: 28,
            color: '#FFD700',
            letterSpacing: '6px',
            marginTop: 8,
            fontWeight: 700,
            display: 'flex',
          }}
        >
          ROASTDOOR
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 20,
            padding: '32px 64px',
            marginTop: 24,
          }}
        >
          <div
            style={{
              fontSize: 48,
              color: '#e0dbd2',
              fontWeight: 700,
              display: 'flex',
            }}
          >
            {roast.name}&apos;s Annual Review
          </div>

          {avg ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                marginTop: 16,
              }}
            >
              <span style={{ fontSize: 32, color: '#FFD700' }}>{starDisplay}</span>
              <span style={{ fontSize: 28, color: '#FFD700' }}>{avg}</span>
            </div>
          ) : null}

          <div
            style={{
              fontSize: 24,
              color: 'rgba(224,219,210,0.6)',
              marginTop: 12,
              display: 'flex',
            }}
          >
            {reviewCount > 0
              ? `${reviewCount} anonymous review${reviewCount !== 1 ? 's' : ''}`
              : 'Be the first to review!'}
          </div>
        </div>

        <div
          style={{
            fontSize: 20,
            color: 'rgba(224,219,210,0.4)',
            marginTop: 24,
            display: 'flex',
          }}
        >
          Drop your anonymous Glassdoor-style review
        </div>
      </div>
    ),
    { ...size },
  );
}
