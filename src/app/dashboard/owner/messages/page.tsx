// src/app/dashboard/owner/messages/page.tsx
'use client';

import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';
import MessagesPage from '@/app/dashboard/messages/page';

export default function OwnerMessagesPage() {
  return (
    <div className="space-y-4">
      <div className="max-w-6xl mx-auto rounded-2xl bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
          <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
          <span>
            Want AI to draft or auto-reply to guest inquiries on WhatsApp, SMS, and Email?
          </span>
        </div>
        <Link
          href="/dashboard/owner/agent"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Configure AI Co-Pilot <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <MessagesPage />
    </div>
  );
}
