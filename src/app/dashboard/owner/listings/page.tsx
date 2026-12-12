// src/app/dashboard/owner/listings/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function OwnerListingsRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard/owner');
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
    </div>
  );
}