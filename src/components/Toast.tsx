'use client';

// ═══════════════════════════════════════════════════════════
// TOAST — Notification popup
// ═══════════════════════════════════════════════════════════

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-slide-down">
      <div className="bg-flame text-white px-6 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-flame/30 whitespace-nowrap">
        {message}
      </div>
    </div>
  );
}
