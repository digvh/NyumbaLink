// src/app/become-owner/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Clock,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { apiService } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';
import GlassInput from '@/components/ui/GlassInput';

const schema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  phone: z
    .string()
    .trim()
    .regex(
      /^(\+?255|0)[67]\d{8}$/,
      'Enter a valid Tanzanian phone (e.g. 0712345678)'
    ),
  idType: z.enum(['NIDA', 'PASSPORT', 'DRIVER_LICENSE', 'VOTER_ID']),
  idNumber: z.string().trim().min(5, 'ID number is required'),
  businessName: z.string().trim().optional(),
  reason: z
    .string()
    .trim()
    .min(20, 'Please tell us a bit more (min 20 characters)'),
});

type FormData = z.infer<typeof schema>;

type RequestStatus = {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string | null;
  createdAt: string;
};

export default function BecomeOwnerPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [existingRequest, setExistingRequest] = useState<RequestStatus | null>(null);
  const [checkingRequest, setCheckingRequest] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      phone: '',
      idType: 'NIDA',
      idNumber: '',
      businessName: '',
      reason: '',
    },
  });

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }

    if (user.role === 'OWNER' || user.role === 'ADMIN') {
      router.replace('/dashboard');
      return;
    }

    setValue('fullName', user.fullName);
    setValue('phone', user.phoneNumber);

    apiService
      .getOwnerRequest()
      .then((res) => {
        const payload = res.data as { request: RequestStatus | null };
        setExistingRequest(payload.request);
      })
      .catch(() => undefined)
      .finally(() => setCheckingRequest(false));
  }, [user, router, setValue]);

  const onSubmit = async (data: FormData) => {
    try {
      setIsLoading(true);
      await apiService.requestOwner({
        fullName: data.fullName,
        phone: data.phone,
        idType: data.idType,
        idNumber: data.idNumber,
        businessName: data.businessName || undefined,
        reason: data.reason,
      });
      toast.success(
        'Application submitted. We will review it within 24-48 hours.'
      );
      router.push('/dashboard/guest');
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Could not submit application';
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) return null;

  if (checkingRequest) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 relative overflow-hidden">
      <div className="blob w-96 h-96 bg-rose-400 top-20 -left-20" />
      <div
        className="blob w-96 h-96 bg-pink-400 bottom-20 -right-20"
        style={{ animationDelay: '3s' }}
      />

      <div className="max-w-2xl mx-auto relative z-10">
        <Link
          href="/dashboard/guest"
          className="inline-flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to dashboard
        </Link>

        <AnimatePresence mode="wait">
          {existingRequest && existingRequest.status === 'PENDING' && (
            <motion.div
              key="pending"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <GlassCard padding="lg" className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                  <Clock className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Application Under Review
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  We received your owner application. Our team will review it
                  within 24-48 hours. You will be notified once a decision is
                  made.
                </p>
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40">
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    Submitted on{' '}
                    {new Date(existingRequest.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {existingRequest && existingRequest.status === 'REJECTED' && (
            <motion.div
              key="rejected"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <GlassCard padding="lg" className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center">
                  <XCircle className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Application Not Approved
                </h1>
                {existingRequest.adminNote && (
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    <strong>Reason:</strong> {existingRequest.adminNote}
                  </p>
                )}
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  You can submit a new application with updated information.
                </p>
                <GlassButton
                  variant="gradient"
                  onClick={() => setExistingRequest(null)}
                >
                  Submit New Application
                </GlassButton>
              </GlassCard>
            </motion.div>
          )}

          {(!existingRequest || existingRequest.status === 'REJECTED') && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <GlassCard padding="lg">
                <div className="text-center mb-6">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center">
                    <ShieldCheck className="w-8 h-8 text-white" />
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                    Become an Owner
                  </h1>
                  <p className="mt-2 text-gray-600 dark:text-gray-400">
                    Tell us about yourself and what you want to list
                  </p>
                </div>

                <div className="mb-6 p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-900/40">
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-indigo-800 dark:text-indigo-300">
                      Once approved, you can list hotels, lodges, rooms,
                      restaurants, bars, and land. Verified owners get a badge
                      and priority placement.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <GlassInput
                    type="text"
                    label="Full Name"
                    placeholder="As on your ID"
                    error={errors.fullName?.message}
                    {...register('fullName')}
                  />

                  <GlassInput
                    type="tel"
                    label="Phone Number"
                    placeholder="0712 345 678"
                    error={errors.phone?.message}
                    {...register('phone')}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      ID Type
                    </label>
                    <select
                      {...register('idType')}
                      className="w-full px-4 py-3 rounded-2xl bg-white/70 dark:bg-gray-900/70 border border-white/30 dark:border-white/10 text-gray-900 dark:text-white outline-none focus:border-rose-400 focus:ring-4 focus:ring-rose-500/20"
                    >
                      <option value="NIDA">NIDA (National ID)</option>
                      <option value="PASSPORT">Passport</option>
                      <option value="DRIVER_LICENSE">Driver License</option>
                      <option value="VOTER_ID">Voter ID</option>
                    </select>
                  </div>

                  <GlassInput
                    type="text"
                    label="ID Number"
                    placeholder="Enter your ID number"
                    error={errors.idNumber?.message}
                    {...register('idNumber')}
                  />

                  <GlassInput
                    type="text"
                    label="Business Name (optional)"
                    placeholder="If listing as a company"
                    error={errors.businessName?.message}
                    {...register('businessName')}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      What do you want to list?
                    </label>
                    <textarea
                      rows={4}
                      placeholder="e.g. I have 3 self-contained rooms in Kariakoo and 1 lodge in Zanzibar..."
                      className="w-full px-4 py-3 rounded-2xl bg-white/70 dark:bg-gray-900/70 border border-white/30 dark:border-white/10 text-gray-900 dark:text-white outline-none focus:border-rose-400 focus:ring-4 focus:ring-rose-500/20 resize-none text-sm"
                      {...register('reason')}
                    />
                    {errors.reason && (
                      <p className="text-xs text-red-500 mt-1">
                        {errors.reason.message}
                      </p>
                    )}
                  </div>

                  <GlassButton
                    type="submit"
                    variant="gradient"
                    size="lg"
                    fullWidth
                    isLoading={isLoading}
                  >
                    Submit Application
                  </GlassButton>
                </form>

                <div className="mt-6 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 justify-center">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    Your information is encrypted and only reviewed by our team
                  </span>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {existingRequest && existingRequest.status === 'APPROVED' && (
            <motion.div
              key="approved"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <GlassCard padding="lg" className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Welcome, Owner!
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Your application was approved. You can now list properties.
                </p>
                <Link href="/dashboard/owner">
                  <GlassButton variant="gradient">
                    Go to Owner Dashboard
                  </GlassButton>
                </Link>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}