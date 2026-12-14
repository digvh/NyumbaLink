// src/app/dashboard/guest/rent/page.tsx
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, CreditCard, Loader2, ShieldCheck, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { formatPrice } from '@/utils/helpers';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';
import MpesaModal from '@/components/payment/MpesaModal';

type DurationUnit = 'DAYS' | 'MONTHS' | 'YEARS';

const RENEWAL_OPTIONS: Array<{ label: string; value: number; unit: DurationUnit }> = [
  { label: '1 Month', value: 1, unit: 'MONTHS' },
  { label: '3 Months', value: 3, unit: 'MONTHS' },
  { label: '6 Months', value: 6, unit: 'MONTHS' },
  { label: '12 Months (1 Year)', value: 12, unit: 'MONTHS' },
  { label: '2 Years', value: 2, unit: 'YEARS' },
  { label: '3 Years', value: 3, unit: 'YEARS' },
];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const computeRenewalEstimate = (
  baseAmount: number,
  baseVal: number,
  baseUnit: DurationUnit,
  reqVal: number,
  reqUnit: DurationUnit
) => {
  const monthlyBase =
    baseUnit === 'YEARS'
      ? baseAmount / (baseVal * 12)
      : baseUnit === 'MONTHS'
      ? baseAmount / baseVal
      : (baseAmount / baseVal) * 30;
  const reqMonths =
    reqUnit === 'YEARS' ? reqVal * 12 : reqUnit === 'MONTHS' ? reqVal : reqVal / 30;
  return Math.max(1000, Math.round(monthlyBase * reqMonths));
};

export default function GuestRentPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [leases, setLeases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDuration, setSelectedDuration] = useState<
    Record<string, { value: number; unit: DurationUnit }>
  >({});
  const [payingLease, setPayingLease] = useState<any | null>(null);

  const loadLeases = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiService.getMyRentLeases();
      const rows = (res.data as { leases?: any[] })?.leases ?? [];
      setLeases(rows);
      const defaults: Record<string, { value: number; unit: DurationUnit }> = {};
      for (const l of rows) {
        defaults[l.id] = { value: l.durationValue, unit: l.durationUnit };
      }
      setSelectedDuration(defaults);
    } catch {
      toast.error('Could not load your rental agreements');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    void loadLeases();
  }, [user, router, loadLeases]);

  if (!user) return null;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Wallet className="w-7 h-7 text-indigo-500" /> My Rent &amp; Direct Payments
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          View your active tenancy expiration dates and pay rent directly to your verified property owner.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      ) : leases.length === 0 ? (
        <GlassCard padding="lg" className="text-center py-14">
          <div className="text-5xl mb-3">🏠</div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            No active long-term leases linked to this account
          </h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            When your landlord registers you using your phone number ({user.phone || 'not set'}) or email ({user.email || 'not set'}), your rent schedule and direct online payment button will appear here automatically.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {leases.map((lease) => {
            const dur = selectedDuration[lease.id] ?? {
              value: lease.durationValue,
              unit: lease.durationUnit,
            };
            const estimatedAmount = computeRenewalEstimate(
              lease.rentAmount,
              lease.durationValue,
              lease.durationUnit,
              dur.value,
              dur.unit
            );

            return (
              <GlassCard key={lease.id} padding="lg" className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      {lease.listing.title}
                      {lease.unitLabel ? ` · ${lease.unitLabel}` : ''}
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Property Owner: <strong>{lease.owner?.name ?? 'Verified Host'}</strong>
                      {lease.owner?.phone ? ` (${lease.owner.phone})` : ''} · {lease.listing.city},{' '}
                      {lease.listing.region}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      lease.daysRemaining < 0
                        ? 'bg-rose-100 text-rose-700'
                        : lease.daysRemaining <= 7
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {lease.daysRemaining < 0
                      ? `Overdue by ${Math.abs(lease.daysRemaining)} day(s)`
                      : lease.daysRemaining === 0
                      ? 'Expires Today'
                      : `${lease.daysRemaining} day(s) remaining`}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs p-3.5 rounded-2xl bg-white/60 dark:bg-gray-900/60 border border-gray-200/70 dark:border-white/10">
                  <div>
                    <span className="text-gray-400 block">Current Plan</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {lease.durationValue} {lease.durationUnit.toLowerCase()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Expiration Date</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {formatDate(lease.expirationDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Base Rate</span>
                    <span className="font-bold">
                      {formatPrice(lease.rentAmount, lease.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Recipient Security</span>
                    <span className="font-bold text-emerald-600 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified Owner
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">
                      Choose Renewal Duration
                    </label>
                    <select
                      value={`${dur.value}_${dur.unit}`}
                      onChange={(e) => {
                        const [v, u] = e.target.value.split('_');
                        setSelectedDuration((prev) => ({
                          ...prev,
                          [lease.id]: { value: Number(v), unit: u as DurationUnit },
                        }));
                      }}
                      className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                    >
                      {RENEWAL_OPTIONS.map((opt) => (
                        <option key={opt.label} value={`${opt.value}_${opt.unit}`}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <GlassButton
                    variant="gradient"
                    icon={<CreditCard className="w-4 h-4" />}
                    onClick={() => setPayingLease({ ...lease, estimatedAmount, dur })}
                  >
                    Pay {formatPrice(estimatedAmount, lease.currency)} Now
                  </GlassButton>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {payingLease && (
        <MpesaModal
          isOpen={Boolean(payingLease)}
          onClose={() => setPayingLease(null)}
          amount={payingLease.estimatedAmount}
          currency={(payingLease.currency as 'TZS' | 'USD') || 'TZS'}
          bookingRef={payingLease.id}
          targetType="RENT"
          rentDurationValue={payingLease.dur.value}
          rentDurationUnit={payingLease.dur.unit}
          recipientOwnerName={payingLease.owner?.name ?? payingLease.listing.title}
          onSuccess={() => {
            void loadLeases();
          }}
        />
      )}
    </div>
  );
}
