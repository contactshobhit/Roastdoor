'use client';

import { Stars } from './Stars';
import type { Suggestion } from '@/lib/types';

// ═══════════════════════════════════════════════════════════
// SUGGESTION CARD — AI-generated review template (clickable)
// ═══════════════════════════════════════════════════════════

interface SuggestionCardProps {
  suggestion: Suggestion;
  onPick: () => void;
}

export function SuggestionCard({ suggestion, onPick }: SuggestionCardProps) {
  return (
    <div
      onClick={onPick}
      className="
        bg-ai/[0.03] border border-ai/15 rounded-xl p-3.5 cursor-pointer mb-2
        transition-all duration-150
        hover:border-ai/45 hover:bg-ai/[0.08]
        text-left
      "
    >
      <div className="flex items-center gap-1.5 mb-1.5">
        <Stars count={suggestion.stars} size={12} />
        <span className="italic text-warm/70 text-xs">"{suggestion.headline}"</span>
      </div>
      <div className="text-xs text-warm/50 leading-relaxed">
        <span>✅ {suggestion.pros}</span>
        <br />
        <span>❌ {suggestion.cons}</span>
        {suggestion.advice && (
          <>
            <br />
            <span>💡 {suggestion.advice}</span>
          </>
        )}
      </div>
      <div className="mt-1.5 text-[10px] text-ai font-bold tracking-wide">
        TAP TO USE ↑
      </div>
    </div>
  );
}
