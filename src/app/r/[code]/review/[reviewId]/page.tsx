import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getRoast } from '@/lib/db';
import { validateCode } from '@/lib/validate';
import RedirectClient from '../../redirect-client';

interface Props {
  params: Promise<{ code: string; reviewId: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code, reviewId } = await params;
  const result = validateCode(code);
  if (!result.valid) return {};

  const roast = await getRoast(result.data!);
  if (!roast) return {};

  const review = roast.reviews.find((r) => r.id === reviewId);
  if (!review) return {};

  const stars = '\u2605'.repeat(review.stars) + '\u2606'.repeat(5 - review.stars);
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

  const title = `${stars} "${review.headline}" — ${roast.name}'s Roast`;
  const description = `${review.pros.slice(0, 100)}${review.pros.length > 100 ? '...' : ''}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      url: `${baseUrl}/r/${roast.code}/review/${review.id}`,
      images: [
        {
          url: `${baseUrl}/r/${roast.code}/review/${review.id}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `Review of ${roast.name} on Roastdoor`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function ReviewSharePage({ params }: Props) {
  const { code, reviewId } = await params;
  const result = validateCode(code);
  if (!result.valid) notFound();

  const roast = await getRoast(result.data!);
  if (!roast) notFound();

  const review = roast.reviews.find((r) => r.id === reviewId);
  if (!review) notFound();

  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=/?code=${roast.code}`} />
      <RedirectClient code={roast.code} />
    </>
  );
}
