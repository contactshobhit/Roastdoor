import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getRoast } from '@/lib/db';
import { validateCode } from '@/lib/validate';
import RedirectClient from './redirect-client';

interface Props {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const result = validateCode(code);
  if (!result.valid) return {};

  const roast = await getRoast(result.data!);
  if (!roast) return {};

  const reviewCount = roast.reviews.length;
  const avg = reviewCount
    ? (roast.reviews.reduce((s, r) => s + r.stars, 0) / reviewCount).toFixed(1)
    : null;

  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

  const title = `${roast.name}'s Roast`;
  const description = avg
    ? `${reviewCount} reviews | ${avg} avg rating | Drop your anonymous review!`
    : `Be the first to roast ${roast.name}! Anonymous Glassdoor-style reviews.`;

  return {
    title,
    description,
    openGraph: {
      title: `${roast.name}'s Roast 🔥`,
      description,
      type: 'website',
      url: `${baseUrl}/r/${roast.code}`,
      images: [
        {
          url: `${baseUrl}/r/${roast.code}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `${roast.name}'s Roastdoor page`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${roast.name}'s Roast 🔥`,
      description,
    },
  };
}

export default async function RoastSharePage({ params }: Props) {
  const { code } = await params;
  const result = validateCode(code);
  if (!result.valid) notFound();

  const roast = await getRoast(result.data!);
  if (!roast) notFound();

  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=/?code=${roast.code}`} />
      <RedirectClient code={roast.code} />
    </>
  );
}
