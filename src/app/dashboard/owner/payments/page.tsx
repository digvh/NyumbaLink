// src/app/dashboard/owner/payments/page.tsx
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Wallet,
  ShieldCheck,
  DollarSign,
  ArrowDownToLine,
  Lock,
  Loader2,
  CheckCircle2,
  Clock,
  Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { formatPrice } from '@/utils/helpers';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';

interface OwnerLedger {
  payoutProfile: {
    payoutMethod: 'MOBILE_MONEY' | 'BANK';
    networkOrBank: string;
    accountName: string;
    accountNumber: string;
    isVerified: boolean;
  } | null;
  summary: {
    grossBookingPayments: number;
    platformCommissionTotal: number;
    netEarnedTotal: number;
    pendingCollections: number;
    totalPaidOut: number;
    availableBalance: number;
    totalTransactions: number;
  };
  bookingPayments: any[];
  rentPayments: any[];
  payouts: any[];
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function OwnerPaymentsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [ledger, setLedger] = useState<OwnerLedger | null>(null);
  const [loading, setLoading] = useState(true);

  // Private payout account form
  const [payoutMethod, setPayoutMethod] = useState<'MOBILE_MONEY' | 'BANK'>('MOBILE_MONEY');
  const [networkOrBank, setNetworkOrBank] = useState('MPESA');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Payout withdrawal form
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawNote, setWithdrawNote] = useState('');
  const [requestingPayout, setRequestingPayout] = useState(false);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiService.ownerPaymentLedger();
      const d = res.data as OwnerLedger;
      setLedger(d);
      if (d.payoutProfile) {
        setPayoutMethod(d.payoutProfile.payoutMethod);
        setNetworkOrBank(d.payoutProfile.networkOrBank);
        setAccountName(d.payoutProfile.accountName);
        setAccountNumber(d.payoutProfile.accountNumber);
      } else if (user) {
        setAccountName(user.fullName || user.name || '');
        setAccountNumber(user.phone || '');
      }
    } catch {
      toast.error('Failed to load your private payment ledger');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'OWNER' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
      return;
    }
    void loadLedger();
  }, [user, router, loadLedger]);

  const handleSavePayoutProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiService.ownerSavePayoutProfile({
        payoutMethod,
        networkOrBank,
        accountName,
        accountNumber,
      });
      toast.success('Private payout destination saved and verified!');
      await loadLedger();
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to save payout account'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestingPayout(true);
    try {
      const res = await apiService.ownerRequestPayout({
        amount: Number(withdrawAmount),
        note: withdrawNote.trim() || undefined,
      });
      toast.success((res.data as { message?: string })?.message || 'Payout request submitted!');
      setWithdrawAmount('');
      setWithdrawNote('');
      await loadLedger();
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Could not request payout'
      );
    } finally {
      setRequestingPayout(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold mb-2">
            <Lock className="w-3.5 h-3.5" /> Private Owner Payment Control Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            My Payments &amp; Payouts
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Strictly private to your account ({user.fullName || user.email}). Every verified guest &amp; tenant payment routes exclusively to your own payout destination.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      ) : (
        ledger && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <GlassCard padding="md">
                <p className="text-xs text-gray-500">Available to Withdraw</p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">
                  {formatPrice(ledger.summary.availableBalance, 'TZS')}
                </p>
              </GlassCard>
              <GlassCard padding="md">
                <p className="text-xs text-gray-500">Total Net Earned</p>
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                  {formatPrice(ledger.summary.netEarnedTotal, 'TZS')}
                </p>
              </GlassCard>
              <GlassCard padding="md">
                <p className="text-xs text-gray-500">Pending Collections</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">
                  {formatPrice(ledger.summary.pendingCollections, 'TZS')}
                </p>
              </GlassCard>
              <GlassCard padding="md">
                <p className="text-xs text-gray-500">Paid Out</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {formatPrice(ledger.summary.totalPaidOut, 'TZS')}
                </p>
              </GlassCard>
            </div>

            {/* Private Payout Destination + Withdraw */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <GlassCard padding="lg">
                <h2 className="text-lg font-bold flex items-center gap-2 mb-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  Your Private Payout Destination
                </h2>
                <p className="text-xs text-gray-500 mb-4">
                  Guest bookings and tenant rent payments for your properties automatically bind their recipient snapshot to this account.
                </p>
                <form onSubmit={handleSavePayoutProfile} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Payout Method</label>
                      <select
                        value={payoutMethod}
                        onChange={(e) => {
                          const m = e.target.value as 'MOBILE_MONEY' | 'BANK';
                          setPayoutMethod(m);
                          setNetworkOrBank(m === 'BANK' ? 'CRDB' : 'MPESA');
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      >
                        <option value="MOBILE_MONEY">Mobile Money (Tanzania)</option>
                        <option value="BANK">Bank Account</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        {payoutMethod === 'BANK' ? 'Bank Name' : 'Mobile Network'}
                      </label>
                      <select
                        value={networkOrBank}
                        onChange={(e) => setNetworkOrBank(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      >
                        {payoutMethod === 'MOBILE_MONEY' ? (
                          <>
                            <option value="MPESA">Vodacom M-Pesa</option>
                            <option value="TIGO_PESA">Mixx by Yas (Tigo Pesa)</option>
                            <option value="AIRTEL_MONEY">Airtel Money</option>
                            <option value="HALOPESA">HaloPesa</option>
                            <option value="AZAMPESA">AzamPesa</option>
                          </>
                        ) : (
                          <>
                            <option value="CRDB">CRDB Bank</option>
                            <option value="NMB">NMB Bank</option>
                            <option value="NBC">NBC Bank</option>
                            <option value="EXIM">Exim Bank</option>
                            <option value="OTHER">Other Bank</option>
                          </>
                        )}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Account / Wallet Name</label>
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="Full Legal Name"
                        required
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        {payoutMethod === 'BANK' ? 'Bank Account Number' : 'Mobile Number (07...)'}
                      </label>
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder={payoutMethod === 'BANK' ? '0152...' : '0712345678'}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      />
                    </div>
                  </div>
                  <GlassButton type="submit" variant="gradient" disabled={savingProfile}>
                    {savingProfile ? 'Saving...' : 'Save Private Payout Account'}
                  </GlassButton>
                </form>
              </GlassCard>

              <GlassCard padding="lg">
                <h2 className="text-lg font-bold flex items-center gap-2 mb-3">
                  <ArrowDownToLine className="w-5 h-5 text-indigo-500" />
                  Request Payout Withdrawal
                </h2>
                <p className="text-xs text-gray-500 mb-4">
                  Withdraw from your available net balance (
                  <strong>{formatPrice(ledger.summary.availableBalance, 'TZS')}</strong>) to your verified destination.
                </p>
                <form onSubmit={handleRequestPayout} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Amount (TZS)</label>
                    <input
                      type="number"
                      min={1000}
                      max={Math.max(1000, Math.floor(ledger.summary.availableBalance))}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="e.g. 100000"
                      required
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Reference Note (Optional)</label>
                    <input
                      type="text"
                      value={withdrawNote}
                      onChange={(e) => setWithdrawNote(e.target.value)}
                      placeholder="Monthly settlement"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                    />
                  </div>
                  <GlassButton
                    type="submit"
                    variant="gradient"
                    disabled={requestingPayout || ledger.summary.availableBalance <= 0}
                  >
                    {requestingPayout ? 'Submitting...' : 'Request Payout'}
                  </GlassButton>
                </form>
              </GlassCard>
            </div>

            {/* Incoming Booking Payments (Strictly Private to This Owner) */}
            <GlassCard padding="lg">
              <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                <Building2 className="w-5 h-5 text-indigo-500" />
                Property Booking Payments Received ({ledger.bookingPayments.length})
              </h2>
              {ledger.bookingPayments.length === 0 ? (
                <p className="text-sm text-gray-500">No guest booking payments yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {ledger.bookingPayments.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-2xl bg-white/60 dark:bg-gray-900/60 border border-gray-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-gray-900 dark:text-white text-sm">
                          {p.booking?.listing?.title}
                          {p.booking?.unitLabel ? ` · ${p.booking.unitLabel}` : ''}
                        </p>
                        <p className="text-gray-500">
                          Payer: {p.user?.name ?? 'Guest'} ({p.user?.phone ?? p.phoneNumber ?? '—'}) ·{' '}
                          {formatDate(p.createdAt)}
                        </p>
                        {p.payoutDestination && (
                          <p className="text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                            Routed to: {p.payoutDestination.ownerName} ({p.payoutDestination.networkOrBank} ·{' '}
                            {p.payoutDestination.accountNumber})
                          </p>
                        )}
                      </div>

                      <div className="text-right space-y-0.5">
                        <p className="font-bold text-sm text-indigo-600 dark:text-indigo-400">
                          Net: {formatPrice(p.ownerNetAmount || p.amount, p.currency)}
                        </p>
                        <p className="text-gray-500">
                          Gross: {formatPrice(p.amount, p.currency)} (Fee {p.commissionRate}%)
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'SUCCESS'
                              ? 'bg-emerald-100 text-emerald-700'
                              : p.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {p.status === 'SUCCESS' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {p.status} · {p.provider}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            {/* Tenant Rent Payments & Payout Withdrawals */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <GlassCard padding="lg">
                <h2 className="text-lg font-bold flex items-center gap-2 mb-3">
                  <DollarSign className="w-5 h-5 text-emerald-500" />
                  Rent Payments Received ({ledger.rentPayments.length})
                </h2>
                {ledger.rentPayments.length === 0 ? (
                  <p className="text-sm text-gray-500">No rent payments recorded yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {ledger.rentPayments.map((rp) => (
                      <div
                        key={rp.id}
                        className="p-3 rounded-xl border border-gray-200/70 dark:border-white/10 flex justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold">
                            {rp.tenant?.fullName} · {rp.agreement?.listing?.title}
                          </p>
                          <p className="text-gray-500">
                            {rp.durationValue} {rp.durationUnit.toLowerCase()} · {rp.provider}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-indigo-600">
                            {formatPrice(rp.ownerNetAmount || rp.amount, rp.currency)}
                          </p>
                          <span className="font-bold text-[10px]">{rp.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>

              <GlassCard padding="lg">
                <h2 className="text-lg font-bold flex items-center gap-2 mb-3">
                  <Wallet className="w-5 h-5 text-purple-500" />
                  My Payout Withdrawals ({ledger.payouts.length})
                </h2>
                {ledger.payouts.length === 0 ? (
                  <p className="text-sm text-gray-500">No withdrawal requests yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {ledger.payouts.map((po) => (
                      <div
                        key={po.id}
                        className="p-3 rounded-xl border border-gray-200/70 dark:border-white/10 flex justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold">
                            {po.reference} · {po.networkOrBank} ({po.accountNumber})
                          </p>
                          <p className="text-gray-500">{formatDate(po.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-emerald-600">
                            {formatPrice(po.amount, po.currency)}
                          </p>
                          <span className="font-bold text-[10px]">{po.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </div>
          </>
        )
      )}
    </div>
  );
}
