'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RedirectClient({ code }: { code: string }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/?code=${code}`);
  }, [code, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#08080a] text-warm/50 font-sans">
      <p>Redirecting to {code}&apos;s roast...</p>
    </div>
  );
}
