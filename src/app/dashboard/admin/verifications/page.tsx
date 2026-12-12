// src/app/dashboard/admin/verifications/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FileCheck,
  Check,
  X,
  Loader2,
  Phone,
  Mail,
  IdCard,
  Briefcase,
  Clock,
  Calendar,
  User as UserIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { apiService } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';

interface OwnerRequest {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  idType: string;
  idNumber: string;
  businessName?: string | null;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  user: {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    avatarUrl: string | null;
    role: string;
    createdAt: string;
  };
}

type FilterTab = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

export default function AdminVerificationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [filter, setFilter] = useState<FilterTab>('PENDING');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  const { data: requests = [], isLoading } = useQuery<OwnerRequest[]>({
    queryKey: ['admin-owner-requests', filter],
    queryFn: async () => {
      const res = await apiService.adminListOwnerRequests(filter);
      const payload = res.data as { requests: OwnerRequest[] };
      return payload.requests;
    },
    enabled: user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN',
  });

  const handleApprove = async (id: string) => {
    try {
      setActionLoadingId(id);
      await apiService.adminApproveOwnerRequest(id);
      toast.success('Approved — user is now an owner');
      await queryClient.invalidateQueries({ queryKey: ['admin-owner-requests'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Could not approve';
      toast.error(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectingId) return;
    if (rejectNote.trim().length < 5) {
      toast.error('Please provide a reason (min 5 characters)');
      return;
    }
    try {
      setActionLoadingId(rejectingId);
      await apiService.adminRejectOwnerRequest(rejectingId, rejectNote.trim());
      toast.success('Request rejected');
      setRejectingId(null);
      setRejectNote('');
      await queryClient.invalidateQueries({ queryKey: ['admin-owner-requests'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Could not reject';
      toast.error(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  if (!user) return null;

  const filters: FilterTab[] = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];

  return (
    <div className="max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <div className="flex items-center gap-2 mb-2">
          <FileCheck className="w-5 h-5 text-slate-600 dark:text-slate-400" />
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Verifications
          </span>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Owner Requests
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Review applications from users who want to list properties.
        </p>
      </motion.div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-2xl text-sm font-semibold transition whitespace-nowrap ${
              filter === f
                ? 'bg-gradient-to-r from-slate-600 to-gray-800 text-white shadow-lg'
                : 'bg-white/70 dark:bg-gray-900/70 text-gray-700 dark:text-gray-300 border border-white/30 dark:border-white/10 hover:bg-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Loading */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
        </div>
      ) : requests.length === 0 ? (
        <GlassCard padding="lg" className="text-center py-12">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            No {filter === 'ALL' ? '' : filter.toLowerCase()} requests
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            {filter === 'PENDING'
              ? 'When users apply to become owners, they will appear here.'
              : 'Nothing to show for this filter.'}
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {requests.map((req, i) => (
            <motion.div
              key={req.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <GlassCard padding="lg">
                {/* Header */}
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-slate-600 to-gray-800 flex items-center justify-center text-white text-xl font-bold shrink-0">
                    {req.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        {req.fullName}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          req.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                            : req.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Applied {new Date(req.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="truncate">{req.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="truncate">
                      {req.user.email ?? 'No email'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <IdCard className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="truncate">
                      {req.idType}: {req.idNumber}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Briefcase className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="truncate">
                      {req.businessName || 'Individual'}
                    </span>
                  </div>
                </div>

                {/* Reason */}
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 mb-4">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    What they want to list
                  </p>
                  <p className="text-sm text-gray-900 dark:text-white">
                    {req.reason}
                  </p>
                </div>

                {/* Admin note (if rejected) */}
                {req.adminNote && req.status === 'REJECTED' && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 mb-4">
                    <p className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">
                      Your rejection note
                    </p>
                    <p className="text-sm text-red-900 dark:text-red-300">
                      {req.adminNote}
                    </p>
                  </div>
                )}

                {/* Reviewed info */}
                {req.reviewedAt && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-4">
                    <Calendar className="w-3 h-3" />
                    Reviewed {new Date(req.reviewedAt).toLocaleString()}
                  </div>
                )}

                {/* Actions */}
                {req.status === 'PENDING' && (
                  <div className="flex gap-2 pt-3 border-t border-white/20 dark:border-white/10">
                    <GlassButton
                      variant="gradient"
                      size="md"
                      icon={
                        actionLoadingId === req.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )
                      }
                      onClick={() => handleApprove(req.id)}
                      disabled={actionLoadingId === req.id}
                    >
                      Approve
                    </GlassButton>
                    <button
                      onClick={() => {
                        setRejectingId(req.id);
                        setRejectNote('');
                      }}
                      disabled={actionLoadingId === req.id}
                      className="px-4 py-2 rounded-2xl text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/60 transition inline-flex items-center gap-2 disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                )}

                {/* Reject dialog inline */}
                <AnimatePresence>
                  {rejectingId === req.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-3 pt-3 border-t border-white/20 dark:border-white/10"
                    >
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Reason for rejection (user will see this)
                      </label>
                      <textarea
                        rows={3}
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        placeholder="e.g. ID number does not match NIDA records. Please re-apply with a valid ID."
                        className="w-full px-4 py-3 rounded-2xl bg-white/70 dark:bg-gray-900/70 border border-white/30 dark:border-white/10 text-gray-900 dark:text-white outline-none focus:border-red-400 focus:ring-4 focus:ring-red-500/20 resize-none text-sm"
                      />
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={handleReject}
                          disabled={actionLoadingId === req.id}
                          className="px-4 py-2 rounded-2xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition inline-flex items-center gap-2 disabled:opacity-50"
                        >
                          {actionLoadingId === req.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <X className="w-4 h-4" />
                          )}
                          Confirm Rejection
                        </button>
                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setRejectNote('');
                          }}
                          className="px-4 py-2 rounded-2xl text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}

      {/* Privacy footer */}
      <div className="mt-8 text-xs text-gray-400 dark:text-gray-500 flex items-center justify-center gap-2">
        <UserIcon className="w-3.5 h-3.5" />
        <span>
          You see only what applicants choose to share. Private messages and
          passwords stay encrypted.
        </span>
      </div>
    </div>
  );
}