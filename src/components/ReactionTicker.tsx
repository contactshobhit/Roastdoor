'use client';

import { REACTION_LABELS, type ReactionType, type Review } from '@/lib/types';

// ═══════════════════════════════════════════════════════════
// REACTION TICKER — Aggregate reaction counts across all reviews
// ═══════════════════════════════════════════════════════════

interface ReactionTickerProps {
  reviews: Review[];
}

export function ReactionTicker({ reviews }: ReactionTickerProps) {
  // Aggregate reactions across all reviews
  const totals: Record<ReactionType, number> = {
    fire: 0,
    lol: 0,
    skull: 0,
    '100': 0,
  };

  reviews.forEach((review) => {
    Object.entries(review.reactions).forEach(([key, count]) => {
      totals[key as ReactionType] += count;
    });
  });

  const totalVotes = Object.values(totals).reduce((sum, count) => sum + count, 0);

  if (totalVotes === 0) return null;

  return (
    <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 mb-4">
      <div className="flex items-center justify-center gap-4 flex-wrap">
        {(Object.entries(totals) as [ReactionType, number][]).map(([type, count]) => {
          if (count === 0) return null;
          const { emoji, label } = REACTION_LABELS[type];
          return (
            <div key={type} className="flex items-center gap-1.5">
              <span className="text-lg animate-float">{emoji}</span>
              <span className="text-xs text-warm/70">{count}</span>
              <span className="text-xs text-warm/40">{label}</span>
            </div>
          );
        })}
        <div className="text-xs text-warm/30 pl-2 border-l border-white/10">
          {totalVotes} votes
        </div>
      </div>
    </div>
  );
}
