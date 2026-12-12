// src/app/dashboard/owner/messages/page.tsx
'use client';

import GlassCard from '@/components/ui/GlassCard';

export default function OwnerMessagesPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
        Messages
      </h1>
      <GlassCard padding="lg" className="text-center py-16">
        <div className="text-6xl mb-4">💬</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Coming Soon
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Our real-time messaging system is under construction.
        </p>
      </GlassCard>
    </div>
  );
}