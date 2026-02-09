'use client';

// ═══════════════════════════════════════════════════════════
// STARS — Display star rating (read-only)
// ═══════════════════════════════════════════════════════════

interface StarsProps {
  count: number;
  size?: number;
}

export function Stars({ count, size = 15 }: StarsProps) {
  return (
    <span className="tracking-wide">
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{ fontSize: size }}
          className={i <= count ? 'text-flame' : 'text-zinc-800'}
        >
          ★
        </span>
      ))}
    </span>
  );
}
