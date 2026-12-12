// src/app/dashboard/settings/page.tsx
'use client';

import GlassCard from '@/components/ui/GlassCard';

export default function SettingsPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
        Account Settings
      </h1>
      <GlassCard padding="lg" className="text-center py-16">
        <div className="text-6xl mb-4">⚙️</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Coming Soon
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Profile and notification settings are being built.
        </p>
      </GlassCard>
    </div>
  );
}