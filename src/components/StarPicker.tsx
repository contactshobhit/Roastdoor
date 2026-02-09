'use client';

// ═══════════════════════════════════════════════════════════
// STAR PICKER — Interactive star rating selector
// ═══════════════════════════════════════════════════════════

interface StarPickerProps {
  value: number;
  onChange: (value: number) => void;
}

export function StarPicker({ value, onChange }: StarPickerProps) {
  return (
    <div className="flex gap-1.5 justify-center my-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={`
            text-4xl p-0.5 transition-transform duration-100
            ${n <= value ? 'text-flame scale-110' : 'text-zinc-800 hover:text-zinc-600'}
          `}
        >
          ★
        </button>
      ))}
    </div>
  );
}
