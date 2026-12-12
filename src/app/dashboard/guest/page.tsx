// src/app/dashboard/guest/page.tsx
'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Calendar,
  Heart,
  MessageSquare,
  Search,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';

export default function GuestDashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role === 'OWNER' || user.role === 'ADMIN') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  if (!user) return null;

  const quickActions = [
    {
      href: '/search',
      label: 'Find a place',
      description: 'Browse thousands of verified listings',
      icon: Search,
      gradient: 'from-rose-500 to-pink-500',
    },
    {
      href: '/dashboard/guest/bookings',
      label: 'My bookings',
      description: 'View upcoming and past stays',
      icon: Calendar,
      gradient: 'from-orange-500 to-amber-500',
    },
    {
      href: '/favorites',
      label: 'Saved homes',
      description: 'Properties you liked',
      icon: Heart,
      gradient: 'from-pink-500 to-rose-500',
    },
    {
      href: '/dashboard/guest/messages',
      label: 'Messages',
      description: 'Chat with hosts',
      icon: MessageSquare,
      gradient: 'from-violet-500 to-purple-500',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-rose-500" />
          <span className="text-sm font-medium text-rose-600 dark:text-rose-400">
            Guest Dashboard
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
          Karibu, {user.fullName.split(' ')[0]}! 👋
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Find your next stay, manage bookings, and discover Tanzania.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {quickActions.map((action, i) => {
          const Icon = action.icon;
          return (
            <motion.div
              key={action.href}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link href={action.href}>
                <GlassCard
                  padding="md"
                  className="h-full hover:scale-[1.02] transition-transform cursor-pointer group"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${action.gradient} flex items-center justify-center mb-3`}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-1">
                    {action.label}
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {action.description}
                  </p>
                </GlassCard>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <GlassCard
          padding="lg"
          className="bg-gradient-to-br from-rose-500/10 to-pink-500/10 border-rose-500/20"
        >
          <div className="flex items-start sm:items-center gap-4 flex-col sm:flex-row">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                Have a property to list?
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Become a verified owner on NyumbaLink and start earning from
                your hotels, lodges, rooms, restaurants, or land.
              </p>
            </div>
            <Link href="/become-owner" className="shrink-0">
              <GlassButton variant="gradient" icon={<ArrowRight className="w-4 h-4" />}>
                Become an Owner
              </GlassButton>
            </Link>
          </div>
        </GlassCard>
      </motion.div>

      <div className="mt-8 text-center text-xs text-gray-400 dark:text-gray-500 flex items-center justify-center gap-2">
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>All listings are verified by our team</span>
      </div>
    </div>
  );
}