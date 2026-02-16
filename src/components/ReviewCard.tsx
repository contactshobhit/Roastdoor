'use client';

import { useState } from 'react';
import { Stars } from './Stars';
import { REACTION_LABELS, type Review, type ReactionType } from '@/lib/types';

// ═══════════════════════════════════════════════════════════
// REVIEW CARD — Display a review with reactions and reply
// ═══════════════════════════════════════════════════════════

interface ReviewCardProps {
  review: Review;
  name: string;
  code: string;
  onReact: (reviewId: string, reaction: ReactionType) => Promise<void>;
  onReply: (reviewId: string, reply: string) => Promise<void>;
}

export function ReviewCard({ review, name, code, onReact, onReply }: ReviewCardProps) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleReact = async (reaction: ReactionType) => {
    await onReact(review.id, reaction);
  };

  const handleReply = async () => {
    if (!replyText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onReply(review.id, replyText.trim());
      setReplyText('');
      setShowReplyForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const reviewUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/r/${code}/review/${review.id}`
    : '';

  const shareOnWhatsApp = () => {
    const stars = '★'.repeat(review.stars) + '☆'.repeat(5 - review.stars);

    let text = `${stars} — "${review.headline}"\n\n✅ ${review.pros}\n❌ ${review.cons}`;
    if (review.advice) text += `\n💡 ${review.advice}`;
    text += `\n\n— Anon review of ${name} on Roastdoor 🔥`;
    text += `\n\n👉 ${reviewUrl}`;

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const copyReviewLink = () => {
    navigator.clipboard.writeText(reviewUrl).then(
      () => {},
      () => {},
    );
  };

  const totalReactions = Object.values(review.reactions).reduce((sum, count) => sum + count, 0);

  return (
    <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 mb-3">
      {/* Header */}
      <div className="flex items-center gap-2 flex-wrap">
        <Stars count={review.stars} />
        <span className="italic text-warm/70 text-sm">"{review.headline}"</span>
      </div>

      {/* Content */}
      <div className="mt-3 space-y-1.5">
        <div className="flex gap-1.5 text-sm">
          <span className="flex-shrink-0">✅</span>
          <span className="text-warm/60">{review.pros}</span>
        </div>
        <div className="flex gap-1.5 text-sm">
          <span className="flex-shrink-0">❌</span>
          <span className="text-warm/60">{review.cons}</span>
        </div>
        {review.advice && (
          <div className="flex gap-1.5 text-sm">
            <span className="flex-shrink-0">💡</span>
            <span className="text-warm/60">{review.advice}</span>
          </div>
        )}
      </div>

      {/* Reactions */}
      <div className="mt-4">
        <p className="text-xs text-warm/30 mb-2 tracking-wide uppercase">React to this review</p>
        <div className="flex items-center gap-2.5 flex-wrap">
          {(Object.entries(REACTION_LABELS) as [ReactionType, { emoji: string; label: string }][]).map(
            ([type, { emoji, label }]) => (
              <button
                key={type}
                onClick={() => handleReact(type)}
                className={`
                  flex items-center gap-1.5 px-3 py-2 rounded-xl
                  border transition-all cursor-pointer
                  active:scale-95
                  ${review.reactions[type] > 0
                    ? 'bg-white/[0.08] border-flame/30 shadow-[0_0_8px_rgba(255,107,0,0.1)]'
                    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.08] hover:border-white/20'
                  }
                `}
              >
                <span className="text-lg">{emoji}</span>
                <span className="text-xs font-medium text-warm/50">{label}</span>
                {review.reactions[type] > 0 && (
                  <span className="text-xs font-bold text-flame ml-0.5">{review.reactions[type]}</span>
                )}
              </button>
            )
          )}
        </div>
        {totalReactions > 0 && (
          <p className="text-xs text-warm/25 mt-2">{totalReactions} reaction{totalReactions !== 1 ? 's' : ''}</p>
        )}
      </div>

      {/* Management Reply */}
      {review.reply && (
        <div className="mt-4 bg-blue-500/5 border border-blue-500/10 rounded-lg p-3">
          <div className="text-xs text-blue-400 font-bold tracking-wide uppercase mb-1.5">
            💼 Management Response
          </div>
          <p className="text-blue-200/70 italic text-sm leading-relaxed">
            "{review.reply}"
          </p>
        </div>
      )}

      {/* Reply Form */}
      {!review.reply && !showReplyForm && (
        <button
          onClick={() => setShowReplyForm(true)}
          className="
            mt-3 text-xs text-blue-400 px-3 py-1.5 rounded-lg
            bg-blue-500/5 border border-blue-500/10
            hover:bg-blue-500/10 transition-colors
          "
        >
          💼 Reply as {name}
        </button>
      )}

      {!review.reply && showReplyForm && (
        <div className="mt-3">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write your HR-style response..."
            rows={2}
            className="
              w-full px-3 py-2 bg-white/[0.03] border border-white/5 rounded-lg
              text-warm text-sm resize-y
              focus:outline-none focus:border-flame
            "
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleReply}
              disabled={isSubmitting || !replyText.trim()}
              className="
                px-3 py-1.5 text-xs font-semibold rounded-lg
                bg-flame text-white
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              {isSubmitting ? 'Submitting...' : 'Submit'}
            </button>
            <button
              onClick={() => {
                setShowReplyForm(false);
                setReplyText('');
              }}
              className="px-3 py-1.5 text-xs text-warm/50 hover:text-warm/70"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Share Buttons */}
      <div className="flex gap-2 mt-3">
        <button
          onClick={shareOnWhatsApp}
          className="
            text-xs font-semibold px-2.5 py-1.5 rounded-lg
            bg-whatsapp/5 text-whatsapp border border-whatsapp/10
            hover:bg-whatsapp/10 transition-colors
          "
        >
          📲 Share
        </button>
        <button
          onClick={copyReviewLink}
          className="
            text-xs px-2.5 py-1.5 rounded-lg
            text-warm/40 hover:text-warm/60
            bg-white/[0.03] border border-white/5
            hover:bg-white/[0.06] transition-colors
          "
        >
          🔗 Copy Link
        </button>
      </div>
    </div>
  );
}
