'use client';

// ═══════════════════════════════════════════════════════════
// SPINNER — Loading indicator with optional text
// ═══════════════════════════════════════════════════════════

interface SpinnerProps {
  text?: string;
}

export function Spinner({ text }: SpinnerProps) {
  return (
    <div className="text-center py-7">
      <div className="text-3xl animate-pulse">🤖</div>
      {text && (
        <div className="text-ai text-xs mt-1.5">{text}</div>
      )}
    </div>
  );
}
