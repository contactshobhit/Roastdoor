import type { Metadata, Viewport } from 'next';
import { Outfit, Playfair_Display, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Roastdoor — Birthday Roasts from Your Friends',
  description:
    'Glassdoor-style birthday roasts from people who know you too well. Anonymous reviews, AI-powered templates, and WhatsApp sharing.',
  keywords: ['birthday', 'roast', 'glassdoor', 'anonymous', 'review', 'friends', 'party'],
  authors: [{ name: 'Roastdoor' }],
  openGraph: {
    title: 'Roastdoor 🔥',
    description:
      "Anonymous birthday roasts from your friends. It's a roast, not a burn — everyone leaves smiling.",
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Roastdoor 🔥',
    description:
      "Anonymous birthday roasts from your friends. It's a roast, not a burn — everyone leaves smiling.",
  },
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🔥</text></svg>",
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#08080a',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${outfit.variable} ${playfair.variable} ${jetbrains.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
