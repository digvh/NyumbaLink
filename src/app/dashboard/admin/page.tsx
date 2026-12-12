// src/app/dashboard/admin/page.tsx
'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Building2,
  Calendar,
  DollarSign,
  FileCheck,
  Flag,
  Shield,
  Loader2,
  TrendingUp,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { apiService } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';

interface AdminStats {
  totalUsers: number;
  totalOwners: number;
  activeListings: number;
  totalBookings: number;
  pendingVerifications: number;
  openReports: number;
  totalRevenue: number;
  platformRevenue: number;
  commissionRate: number;
}

const formatTzs = (n: number) => `TZS ${n.toLocaleString('en-TZ')}`;

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const { data: stats, isLoading, isError, error } = useQuery<AdminStats>({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await apiService.adminStats();
      return res.data as AdminStats;
    },
    enabled: user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN',
    refetchInterval: 30000,
    retry: false,
  });

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  useEffect(() => {
    if (isError) {
      const status = (
        error as { response?: { status?: number } } | null
      )?.response?.status;
      if (status === 401 || status === 403) {
        logout();
        router.replace('/login');
      }
    }
  }, [isError, error, logout, router]);

  if (!user) return null;

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers ?? 0,
      sub: `${stats?.totalOwners ?? 0} owners`,
      icon: Users,
      gradient: 'from-slate-600 to-slate-800',
    },
    {
      label: 'Active Listings',
      value: stats?.activeListings ?? 0,
      icon: Building2,
      gradient: 'from-indigo-600 to-indigo-800',
    },
    {
      label: 'Bookings',
      value: stats?.totalBookings ?? 0,
      icon: Calendar,
      gradient: 'from-emerald-600 to-teal-700',
    },
    {
      label: 'Platform Revenue',
      value: formatTzs(stats?.platformRevenue ?? 0),
      sub: `${((stats?.commissionRate ?? 0.1) * 100).toFixed(0)}% commission`,
      icon: DollarSign,
      gradient: 'from-amber-500 to-orange-600',
      small: true,
    },
  ];

  const queues = [
    {
      href: '/dashboard/admin/verifications',
      label: 'Pending Verifications',
      description: 'Owner requests awaiting approval',
      icon: FileCheck,
      count: stats?.pendingVerifications ?? 0,
    },
    {
      href: '/dashboard/admin/reports',
      label: 'Open Reports',
      description: 'Reports filed by users',
      icon: Flag,
      count: stats?.openReports ?? 0,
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
          <Shield className="w-5 h-5 text-slate-600 dark:text-slate-400" />
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Admin Control Room
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
          Platform Overview
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Manage users, listings, verifications, and revenue. Your control room.
        </p>
      </motion.div>

      {isError &&
        !(
          (error as { response?: { status?: number } } | null)?.response?.status ===
            401 ||
          (error as { response?: { status?: number } } | null)?.response?.status ===
            403
        ) && (
          <GlassCard
            padding="md"
            className="mb-6 border-red-500/30 bg-red-50/50 dark:bg-red-950/20"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-red-800 dark:text-red-300">
                  Could not load admin statistics
                </p>
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {(error as Error)?.message ?? 'Unknown error'}
                </p>
              </div>
            </div>
          </GlassCard>
        )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {statCards.map((stat, i) => {
              const Icon = stat.icon;
              const isString = typeof stat.value === 'string';
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <GlassCard padding="md">
                    <div
                      className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center mb-3`}
                    >
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {stat.label}
                    </p>
                    <p
                      className={`font-bold text-gray-900 dark:text-white mt-0.5 ${
                        stat.small || isString ? 'text-lg' : 'text-2xl'
                      }`}
                    >
                      {stat.value}
                    </p>
                    {stat.sub && (
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                        {stat.sub}
                      </p>
                    )}
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {queues.map((q, i) => {
              const Icon = q.icon;
              const hasItems = q.count > 0;
              return (
                <motion.div
                  key={q.href}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.05 }}
                >
                  <Link href={q.href}>
                    <GlassCard
                      padding="lg"
                      className={`h-full hover:scale-[1.01] transition-transform cursor-pointer ${
                        hasItems
                          ? 'ring-2 ring-amber-500/30 border-amber-500/20'
                          : ''
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-600 to-gray-800 flex items-center justify-center shrink-0">
                          <Icon className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            {q.label}
                            {hasItems && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                                NEW
                              </span>
                            )}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {q.description}
                          </p>
                        </div>
                        <span
                          className={`text-2xl font-bold ${
                            hasItems
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {q.count}
                        </span>
                      </div>
                    </GlassCard>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            {[
              { href: '/dashboard/admin/users', label: 'Users', icon: Users },
              { href: '/dashboard/admin/listings', label: 'Listings', icon: Building2 },
              { href: '/dashboard/admin/reports', label: 'Reports', icon: Flag },
              { href: '/dashboard/admin/revenue', label: 'Revenue', icon: TrendingUp },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <GlassCard
                    padding="md"
                    className="flex items-center gap-2 hover:scale-[1.02] transition-transform cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                    <span className="text-sm font-medium text-gray-900 dark:text-white flex-1">
                      {item.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                  </GlassCard>
                </Link>
              );
            })}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <GlassCard
              padding="md"
              className="bg-gradient-to-br from-slate-600/5 to-gray-800/5 border-slate-500/20 flex flex-wrap items-center justify-between gap-3"
            >
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Manage platform commissions, payment gateways (AzamPay & Pesapal), driver approvals, and account security.
              </p>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <Link
                  href="/dashboard/settings"
                  className="text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Account Settings →
                </Link>
                {user.role === 'SUPER_ADMIN' && (
                  <Link
                    href="/dashboard/super-admin"
                    className="text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    Super Admin Console →
                  </Link>
                )}
              </div>
            </GlassCard>
          </motion.div>
        </>
      )}
    </div>
  );
}