import { ImageResponse } from 'next/og';
import { getRoast } from '@/lib/db';
import { validateCode } from '@/lib/validate';

export const alt = 'Roastdoor Review';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function ReviewOGImage({
  params,
}: {
  params: Promise<{ code: string; reviewId: string }>;
}) {
  const { code, reviewId } = await params;
  const result = validateCode(code);

  if (!result.valid) {
    return fallback('Roastdoor');
  }

  const roast = await getRoast(result.data!);
  if (!roast) {
    return fallback('Roast not found');
  }

  const review = roast.reviews.find((r) => r.id === reviewId);
  if (!review) {
    return fallback('Review not found');
  }

  const stars = '\u2605'.repeat(review.stars) + '\u2606'.repeat(5 - review.stars);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(135deg, #08080a 0%, #1a1008 50%, #08080a 100%)',
          fontFamily: 'system-ui, sans-serif',
          padding: '48px 64px',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 36 }}>🔥</span>
          <span style={{ fontSize: 20, color: '#FFD700', letterSpacing: 4, fontWeight: 700 }}>
            ROASTDOOR
          </span>
          <span style={{ fontSize: 18, color: 'rgba(224,219,210,0.3)', marginLeft: 8 }}>
            Anonymous review of {roast.name}
          </span>
        </div>

        {/* Review card */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 20,
            padding: '32px 40px',
            marginTop: 32,
            flex: 1,
          }}
        >
          {/* Stars + headline */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 28, color: '#FFD700' }}>{stars}</span>
          </div>
          <div
            style={{
              fontSize: 36,
              color: '#e0dbd2',
              fontWeight: 700,
              marginTop: 12,
              display: 'flex',
            }}
          >
            &ldquo;{truncate(review.headline, 60)}&rdquo;
          </div>

          {/* Pros & Cons */}
          <div style={{ display: 'flex', gap: 40, marginTop: 24, flex: 1 }}>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span style={{ fontSize: 16, color: '#4ade80', fontWeight: 700 }}>PROS</span>
              <span
                style={{ fontSize: 22, color: 'rgba(224,219,210,0.7)', marginTop: 8, display: 'flex' }}
              >
                {truncate(review.pros, 120)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span style={{ fontSize: 16, color: '#f87171', fontWeight: 700 }}>CONS</span>
              <span
                style={{ fontSize: 22, color: 'rgba(224,219,210,0.7)', marginTop: 8, display: 'flex' }}
              >
                {truncate(review.cons, 120)}
              </span>
            </div>
          </div>

          {/* Advice */}
          {review.advice && (
            <div style={{ display: 'flex', marginTop: 16 }}>
              <span style={{ fontSize: 18, color: 'rgba(224,219,210,0.4)', fontStyle: 'italic' }}>
                Advice: {truncate(review.advice, 80)}
              </span>
            </div>
          )}
        </div>
      </div>
    ),
    { ...size },
  );
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + '...' : text;
}

function fallback(text: string) {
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
        {text}
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
