// src/app/dashboard/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }

    switch (user.role) {
      case 'SUPER_ADMIN':
        router.replace('/dashboard/super-admin');
        break;
      case 'ADMIN':
        router.replace('/dashboard/admin');
        break;
      case 'OWNER':
        router.replace('/dashboard/owner');
        break;
      default:
        router.replace('/dashboard/guest');
    }
  }, [user, router]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mx-auto mb-3" />
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          Loading your dashboard...
        </p>
      </div>
    </div>
  );
}