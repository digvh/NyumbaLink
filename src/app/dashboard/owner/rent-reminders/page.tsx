'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BellRing,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Settings2,
  Sparkles,
  UserPlus,
  AlertTriangle,
  X,
  MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';

type DurationUnit = 'DAYS' | 'MONTHS' | 'YEARS';
type Channel = 'IN_APP' | 'SMS' | 'WHATSAPP' | 'EMAIL';
type Tone = 'FRIENDLY' | 'PROFESSIONAL' | 'FIRM';

interface DashboardData {
  preferences: {
    mode: 'AUTO' | 'APPROVAL';
    channels: Channel[];
    intervalDaysBefore: number[];
    tone: Tone;
    timezone: string;
    defaultLanguage: 'EN' | 'SW' | 'BILINGUAL';
    sendHourLocal: number;
    customTemplateEn: string | null;
    customTemplateSw: string | null;
  };
  summary: {
    totalAgreements: number;
    expiringWithin7Days: number;
    expiringWithin3Days: number;
    expiringTomorrow: number;
    expiringToday: number;
    overdueCount: number;
    upcomingScheduledCount: number;
    pendingApprovalCount: number;
    sentCount: number;
    deliveredCount: number;
    failedCount: number;
  };
  agreements: any[];
  reminders: any[];
  recentPayments: any[];
}

const DURATION_PRESETS: Array<{ label: string; value: number; unit: DurationUnit }> = [
  { label: '1 Month', value: 1, unit: 'MONTHS' },
  { label: '2 Months', value: 2, unit: 'MONTHS' },
  { label: '3 Months', value: 3, unit: 'MONTHS' },
  { label: '6 Months', value: 6, unit: 'MONTHS' },
  { label: '12 Months', value: 12, unit: 'MONTHS' },
  { label: '2 Years', value: 2, unit: 'YEARS' },
  { label: '3 Years', value: 3, unit: 'YEARS' },
];

const STATUS_BADGES: Record<string, string> = {
  SCHEDULED: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  PENDING_APPROVAL: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  PROCESSING: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
  SENT: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  DELIVERED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  FAILED: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  CANCELLED: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  OVERDUE: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300',
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const previewExpiration = (startStr: string, val: number, unit: DurationUnit): string => {
  if (!startStr || !val || val <= 0) return '—';
  const d = new Date(startStr);
  if (Number.isNaN(d.getTime())) return '—';
  const copy = new Date(d);
  if (unit === 'DAYS') {
    copy.setDate(copy.getDate() + val);
  } else {
    const months = unit === 'YEARS' ? val * 12 : val;
    const origDay = copy.getDate();
    copy.setDate(1);
    copy.setMonth(copy.getMonth() + months);
    const maxDay = new Date(copy.getFullYear(), copy.getMonth() + 1, 0).getDate();
    copy.setDate(Math.min(origDay, maxDay));
  }
  return formatDate(copy.toISOString());
};

export default function OwnerRentRemindersPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'tenants' | 'reminders' | 'settings'>('overview');
  const [tenantBucket, setTenantBucket] = useState<'ALL' | '7D' | '3D' | '1D' | '0D' | 'OVERDUE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Register Tenant Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [submittingTenant, setSubmittingTenant] = useState(false);
  const [listingId, setListingId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [unitLabel, setUnitLabel] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [prefLang, setPrefLang] = useState<'en' | 'sw'>('en');
  const [rentAmount, setRentAmount] = useState('350000');
  const [currency, setCurrency] = useState<'TZS' | 'USD'>('TZS');
  const [durationValue, setDurationValue] = useState(3);
  const [durationUnit, setDurationUnit] = useState<DurationUnit>('MONTHS');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [initialPaymentStatus, setInitialPaymentStatus] = useState<'PAID' | 'PENDING'>('PAID');
  const [tenantChannels, setTenantChannels] = useState<Channel[]>(['IN_APP', 'SMS']);

  // Record Payment Modal
  const [payAgreement, setPayAgreement] = useState<any | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDurationVal, setPayDurationVal] = useState(12);
  const [payDurationUnit, setPayDurationUnit] = useState<DurationUnit>('MONTHS');
  const [payProvider, setPayProvider] = useState('MPESA');
  const [payStatus, setPayStatus] = useState<'PAID' | 'PENDING' | 'FAILED'>('PAID');
  const [submittingPay, setSubmittingPay] = useState(false);

  // Edit / Reschedule / History / Manual Modals
  const [editingReminder, setEditingReminder] = useState<any | null>(null);
  const [editBody, setEditBody] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState<any | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [historyReminder, setHistoryReminder] = useState<any | null>(null);
  const [manualAgreement, setManualAgreement] = useState<any | null>(null);
  const [manualChannel, setManualChannel] = useState<Channel>('IN_APP');
  const [manualCustomMsg, setManualCustomMsg] = useState('');

  // Preferences draft
  const [prefMode, setPrefMode] = useState<'AUTO' | 'APPROVAL'>('AUTO');
  const [prefChannels, setPrefChannels] = useState<Channel[]>(['IN_APP', 'SMS']);
  const [prefIntervals, setPrefIntervals] = useState('7, 3, 1, 0, -1');
  const [prefTone, setPrefTone] = useState<Tone>('FRIENDLY');
  const [prefDefaultLang, setPrefDefaultLang] = useState<'EN' | 'SW' | 'BILINGUAL'>('BILINGUAL');
  const [prefTimezone, setPrefTimezone] = useState('Africa/Dar_es_Salaam');
  const [prefSendHour, setPrefSendHour] = useState(9);
  const [prefTplEn, setPrefTplEn] = useState('');
  const [prefTplSw, setPrefTplSw] = useState('');
  const [savingPrefs, setSavingPrefs] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, listRes] = await Promise.all([
        apiService.rentReminderDashboard(),
        apiService.getMyListings(),
      ]);
      const d = dashRes.data as DashboardData;
      setData(d);
      const listings = ((listRes.data as { listings?: any[] })?.listings ?? []) as any[];
      setMyListings(listings);
      if (listings.length > 0 && !listingId) {
        setListingId(listings[0].id);
      }

      if (d.preferences) {
        setPrefMode(d.preferences.mode);
        setPrefChannels(d.preferences.channels);
        setPrefIntervals(d.preferences.intervalDaysBefore.join(', '));
        setPrefTone(d.preferences.tone);
        setPrefDefaultLang(d.preferences.defaultLanguage);
        setPrefTimezone(d.preferences.timezone);
        setPrefSendHour(d.preferences.sendHourLocal);
        setPrefTplEn(d.preferences.customTemplateEn ?? '');
        setPrefTplSw(d.preferences.customTemplateSw ?? '');
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to load rent reminders dashboard';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'OWNER' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
      return;
    }
    void loadAll();
  }, [user, router, loadAll]);

  const selectedPropertyUnits = useMemo(() => {
    const found = myListings.find((l) => l.id === listingId);
    return (found?.units ?? []) as Array<{ id: string; floorNumber: number; unitNumber: string }>;
  }, [myListings, listingId]);

  const filteredAgreements = useMemo(() => {
    const list = data?.agreements ?? [];
    if (tenantBucket === 'ALL') return list;
    if (tenantBucket === '7D') return list.filter((a) => a.daysRemaining >= 0 && a.daysRemaining <= 7);
    if (tenantBucket === '3D') return list.filter((a) => a.daysRemaining >= 0 && a.daysRemaining <= 3);
    if (tenantBucket === '1D') return list.filter((a) => a.daysRemaining === 1);
    if (tenantBucket === '0D') return list.filter((a) => a.daysRemaining === 0);
    return list.filter((a) => a.daysRemaining < 0);
  }, [data?.agreements, tenantBucket]);

  const filteredReminders = useMemo(() => {
    const list = data?.reminders ?? [];
    if (statusFilter === 'ALL') return list;
    return list.filter((r) => r.status === statusFilter);
  }, [data?.reminders, statusFilter]);

  const handleRegisterTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listingId) {
      toast.error('Please select a property first');
      return;
    }
    setSubmittingTenant(true);
    try {
      const res = await apiService.rentReminderCreateTenantLease({
        listingId,
        unitId: unitId || undefined,
        unitLabel: unitLabel.trim() || undefined,
        fullName,
        phone,
        email: email.trim() || undefined,
        preferredLanguage: prefLang,
        preferredChannels: tenantChannels,
        rentAmount: Number(rentAmount),
        currency,
        durationValue: Number(durationValue),
        durationUnit,
        startDate,
        timezone: prefTimezone,
        initialPaymentStatus,
      });
      toast.success((res.data as { message?: string })?.message || 'Tenant & reminders scheduled!');
      setShowAddModal(false);
      setFullName('');
      setPhone('');
      setEmail('');
      setUnitLabel('');
      await loadAll();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not register tenant';
      toast.error(msg);
    } finally {
      setSubmittingTenant(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payAgreement) return;
    setSubmittingPay(true);
    try {
      await apiService.rentReminderRecordPayment({
        agreementId: payAgreement.id,
        amount: Number(payAmount),
        durationValue: Number(payDurationVal),
        durationUnit: payDurationUnit,
        provider: payProvider,
        status: payStatus,
      });
      toast.success(
        payStatus === 'PAID'
          ? 'Payment verified! Old reminders cancelled and new schedule created.'
          : `Payment recorded as ${payStatus}. Existing reminders preserved.`
      );
      setPayAgreement(null);
      await loadAll();
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to record payment'
      );
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const parsedIntervals = prefIntervals
        .split(',')
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => !Number.isNaN(n));
      await apiService.rentReminderSavePrefs({
        mode: prefMode,
        channels: prefChannels,
        intervalDaysBefore: parsedIntervals.length > 0 ? parsedIntervals : [7, 3, 1, 0, -1],
        tone: prefTone,
        defaultLanguage: prefDefaultLang,
        timezone: prefTimezone,
        sendHourLocal: Number(prefSendHour),
        customTemplateEn: prefTplEn.trim() || null,
        customTemplateSw: prefTplSw.trim() || null,
      });
      toast.success('Automation settings saved!');
      await loadAll();
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleRunSweep = async () => {
    try {
      const res = await apiService.rentReminderDispatchDue();
      const s = (res.data as { summary: any }).summary;
      toast.success(
        `Checked ${s.checked}: ${s.delivered} delivered, ${s.sent} sent, ${s.pendingApproval} awaiting approval, ${s.failed} failed`
      );
      await loadAll();
    } catch {
      toast.error('Dispatch check failed');
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-2">
            <BellRing className="w-3.5 h-3.5" /> AI-Powered Tenant Communication & Rent Tracking
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            Rent Reminders
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Supports 1–36+ month & custom leases, timezone-aware reminders (7d, 3d, 1d, due day, overdue), and automatic renewal recalculation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunSweep}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold border border-gray-200 dark:border-white/10 bg-white/80 dark:bg-gray-900/80 hover:bg-white transition"
          >
            <RefreshCw className="w-4 h-4 text-indigo-500" /> Run Due Check Now
          </button>
          <GlassButton
            variant="gradient"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={() => setShowAddModal(true)}
          >
            Register Tenant & Lease
          </GlassButton>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Overview & Buckets', icon: BellRing },
          { id: 'tenants', label: `Tenants (${data?.agreements.length ?? 0})`, icon: Calendar },
          {
            id: 'reminders',
            label: `Reminders (${data?.summary.pendingApprovalCount ? `${data.summary.pendingApprovalCount} Pending` : data?.reminders.length ?? 0})`,
            icon: Send,
          },
          { id: 'settings', label: 'Automation & Channels', icon: Settings2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition ${
                active
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg'
                  : 'bg-white/75 dark:bg-gray-900/75 text-gray-700 dark:text-gray-300 border border-white/30 dark:border-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      ) : (
        data && (
          <>
            {/* KPI Buckets — always visible on Overview & clickable */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  {[
                    {
                      label: 'Expiring ≤ 7 Days',
                      val: data.summary.expiringWithin7Days,
                      color: 'text-indigo-600',
                      onClick: () => {
                        setTenantBucket('7D');
                        setTab('tenants');
                      },
                    },
                    {
                      label: 'Expiring ≤ 3 Days',
                      val: data.summary.expiringWithin3Days,
                      color: 'text-amber-600',
                      onClick: () => {
                        setTenantBucket('3D');
                        setTab('tenants');
                      },
                    },
                    {
                      label: 'Expiring Tomorrow / Today',
                      val: `${data.summary.expiringTomorrow} / ${data.summary.expiringToday}`,
                      color: 'text-orange-600',
                      onClick: () => {
                        setTenantBucket('0D');
                        setTab('tenants');
                      },
                    },
                    {
                      label: 'Overdue Rent',
                      val: data.summary.overdueCount,
                      color: 'text-rose-600',
                      onClick: () => {
                        setTenantBucket('OVERDUE');
                        setTab('tenants');
                      },
                    },
                    {
                      label: 'Pending Approval',
                      val: data.summary.pendingApprovalCount,
                      color: 'text-amber-600',
                      onClick: () => {
                        setStatusFilter('PENDING_APPROVAL');
                        setTab('reminders');
                      },
                    },
                    {
                      label: 'Sent / Delivered',
                      val: `${data.summary.sentCount} (${data.summary.deliveredCount} confirmed)`,
                      color: 'text-emerald-600',
                      onClick: () => {
                        setStatusFilter('DELIVERED');
                        setTab('reminders');
                      },
                    },
                    {
                      label: 'Failed Deliveries',
                      val: data.summary.failedCount,
                      color: 'text-rose-600',
                      onClick: () => {
                        setStatusFilter('FAILED');
                        setTab('reminders');
                      },
                    },
                    {
                      label: 'Upcoming Scheduled',
                      val: data.summary.upcomingScheduledCount,
                      color: 'text-sky-600',
                      onClick: () => {
                        setStatusFilter('SCHEDULED');
                        setTab('reminders');
                      },
                    },
                  ].map((k) => (
                    <button key={k.label} type="button" onClick={k.onClick} className="text-left">
                      <GlassCard padding="md" className="h-full hover:scale-[1.01] transition-transform">
                        <p className="text-xs text-gray-500 dark:text-gray-400">{k.label}</p>
                        <p className={`text-xl sm:text-2xl font-bold mt-1 ${k.color}`}>{k.val}</p>
                      </GlassCard>
                    </button>
                  ))}
                </div>

                {/* Recent Rent Payments */}
                <GlassCard padding="lg">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">
                    Recent Rent Payments & Renewals
                  </h2>
                  {data.recentPayments.length === 0 ? (
                    <p className="text-sm text-gray-500">No rent payments recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {data.recentPayments.slice(0, 6).map((p) => (
                        <div
                          key={p.id}
                          className="p-3 rounded-2xl bg-white/60 dark:bg-gray-900/60 border border-gray-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white">
                              {p.tenant?.fullName} · {p.agreement?.listing?.title}
                              {p.agreement?.unitLabel ? ` (${p.agreement.unitLabel})` : ''}
                            </p>
                            <p className="text-gray-500">
                              {p.durationValue} {p.durationUnit.toLowerCase()} · {formatDate(p.periodStart)} → {formatDate(p.periodEnd)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-indigo-600">
                              {Number(p.amount).toLocaleString()} {p.currency}
                            </p>
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                p.status === 'PAID'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : p.status === 'PENDING'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {p.status} · {p.provider}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </GlassCard>
              </div>
            )}

            {/* Tenants & Leases Tab */}
            {tab === 'tenants' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'ALL', label: 'All Tenants' },
                    { id: '7D', label: '≤ 7 Days' },
                    { id: '3D', label: '≤ 3 Days' },
                    { id: '1D', label: 'Tomorrow' },
                    { id: '0D', label: 'Due Today' },
                    { id: 'OVERDUE', label: 'Overdue' },
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setTenantBucket(b.id as typeof tenantBucket)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                        tenantBucket === b.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white/70 dark:bg-gray-900/70 text-gray-600 dark:text-gray-300 border border-white/20'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                {filteredAgreements.length === 0 ? (
                  <GlassCard padding="lg" className="text-center py-12">
                    <p className="text-gray-500 mb-4">No tenant leases match this filter.</p>
                    <GlassButton variant="gradient" onClick={() => setShowAddModal(true)}>
                      + Register First Tenant
                    </GlassButton>
                  </GlassCard>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredAgreements.map((ag) => (
                      <GlassCard key={ag.id} padding="md" className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-base text-gray-900 dark:text-white">
                              {ag.tenant.fullName}
                            </h3>
                            <p className="text-xs text-gray-500">
                              {ag.listing.title}
                              {ag.unitLabel ? ` · ${ag.unitLabel}` : ''}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {ag.tenant.phone} {ag.tenant.email ? `· ${ag.tenant.email}` : ''}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              ag.daysRemaining < 0
                                ? STATUS_BADGES.OVERDUE
                                : ag.daysRemaining <= 7
                                ? STATUS_BADGES.PENDING_APPROVAL
                                : STATUS_BADGES.DELIVERED
                            }`}
                          >
                            {ag.daysRemaining < 0
                              ? `Overdue ${Math.abs(ag.daysRemaining)}d`
                              : ag.daysRemaining === 0
                              ? 'Expires Today'
                              : `${ag.daysRemaining}d left`}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs p-3 rounded-2xl bg-gray-50/80 dark:bg-gray-900/60">
                          <div>
                            <span className="text-gray-400 block">Paid Plan</span>
                            <span className="font-bold text-gray-900 dark:text-white">
                              {ag.durationValue} {ag.durationUnit.toLowerCase()}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 block">Expiration Date</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              {formatDate(ag.expirationDate)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 block">Rent Amount</span>
                            <span className="font-bold text-gray-900 dark:text-white">
                              {Number(ag.rentAmount).toLocaleString()} {ag.currency}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 block">Reminder Status</span>
                            <span className="font-bold">{ag.latestReminderStatus}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPayAgreement(ag);
                              setPayAmount(String(ag.rentAmount));
                              setPayDurationVal(ag.durationValue);
                              setPayDurationUnit(ag.durationUnit);
                              setPayStatus('PAID');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                          >
                            <CreditCard className="w-3.5 h-3.5" /> Record / Renew Payment
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setManualAgreement(ag);
                              setManualChannel('IN_APP');
                              setManualCustomMsg('');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
                          >
                            <Send className="w-3.5 h-3.5" /> Send Reminder
                          </button>
                          <a
                            href={`https://wa.me/${ag.tenant.phone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-500" /> WhatsApp
                          </a>
                        </div>
                      </GlassCard>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Reminders Queue & History Tab */}
            {tab === 'reminders' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    'ALL',
                    'PENDING_APPROVAL',
                    'SCHEDULED',
                    'SENT',
                    'DELIVERED',
                    'FAILED',
                    'CANCELLED',
                  ].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                        statusFilter === st
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white/70 dark:bg-gray-900/70 text-gray-600 dark:text-gray-300 border border-white/20'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>

                {filteredReminders.length === 0 ? (
                  <GlassCard padding="lg" className="text-center py-10">
                    <p className="text-sm text-gray-500">No reminders found for this status.</p>
                  </GlassCard>
                ) : (
                  <div className="space-y-3">
                    {filteredReminders.map((r) => (
                      <GlassCard key={r.id} padding="md" className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-gray-900 dark:text-white">
                                {r.tenant?.fullName}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  STATUS_BADGES[r.status] ?? ''
                                }`}
                              >
                                {r.status.replace('_', ' ')}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] font-semibold">
                                {r.channel}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-[10px] font-semibold">
                                {r.offsetDays < 0
                                  ? `${Math.abs(r.offsetDays)}d Overdue`
                                  : r.offsetDays === 0
                                  ? 'Expiration Day'
                                  : `${r.offsetDays}d Before`}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              {r.agreement?.listing?.title}
                              {r.agreement?.unitLabel ? ` · ${r.agreement.unitLabel}` : ''} · Scheduled:{' '}
                              <strong>{formatDateTime(r.scheduledFor)}</strong>
                            </p>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-200 p-3 rounded-xl bg-white/70 dark:bg-gray-900/70 border border-gray-200/70 dark:border-white/10">
                          {r.messageBody}
                        </p>

                        {r.lastError && (
                          <div className="flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>Provider status note: {r.lastError}</span>
                          </div>
                        )}
                        {r.cancelReason && (
                          <p className="text-xs text-gray-500 italic">Cancelled: {r.cancelReason}</p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {(r.status === 'PENDING_APPROVAL' || r.status === 'SCHEDULED') && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiService.rentReminderApprove(r.id);
                                toast.success('Delivery triggered');
                                await loadAll();
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Send Now
                            </button>
                          )}

                          {['SCHEDULED', 'PENDING_APPROVAL', 'FAILED'].includes(r.status) && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReminder(r);
                                  setEditBody(r.messageBody);
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-semibold"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Edit Message
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiService.rentReminderRegenerate(r.id, {
                                    language: r.language === 'sw' ? 'en' : 'sw',
                                  });
                                  toast.success('AI regenerated message (switched EN/SW)');
                                  await loadAll();
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-semibold"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> AI Rewrite ({r.language === 'sw' ? 'EN' : 'SW'})
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRescheduleTarget(r);
                                  setRescheduleDate(new Date(r.scheduledFor).toISOString().slice(0, 16));
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-semibold"
                              >
                                <Clock className="w-3.5 h-3.5" /> Reschedule
                              </button>
                            </>
                          )}

                          {r.status === 'FAILED' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiService.rentReminderRetry(r.id);
                                toast.success('Retry attempt complete');
                                await loadAll();
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                            >
                              <RefreshCw className="w-3.5 h-3.5" /> Retry Delivery
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiService.rentReminderHistory(r.id);
                              setHistoryReminder((res.data as { reminder: any }).reminder);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-semibold"
                          >
                            <History className="w-3.5 h-3.5" /> History ({r.attempts?.length ?? 0})
                          </button>
                        </div>
                      </GlassCard>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Automation Settings Tab */}
            {tab === 'settings' && (
              <GlassCard padding="lg">
                <form onSubmit={handleSavePrefs} className="space-y-5">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    Rent Reminder Automation Preferences
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1.5">Delivery Mode</label>
                      <select
                        value={prefMode}
                        onChange={(e) => setPrefMode(e.target.value as 'AUTO' | 'APPROVAL')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      >
                        <option value="AUTO">Mode A: Fully Automatic (Send automatically at due time)</option>
                        <option value="APPROVAL">Mode B: Owner Approval (Queue in dashboard for approval)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        Reminder Schedule Offsets (comma-separated days before expiration; 0 = due day, -1 = 1 day overdue)
                      </label>
                      <input
                        type="text"
                        value={prefIntervals}
                        onChange={(e) => setPrefIntervals(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">Communication Tone</label>
                      <select
                        value={prefTone}
                        onChange={(e) => setPrefTone(e.target.value as Tone)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      >
                        <option value="FRIENDLY">Friendly & Warm</option>
                        <option value="PROFESSIONAL">Professional & Formal</option>
                        <option value="FIRM">Firm Notice</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">Language Mode</label>
                      <select
                        value={prefDefaultLang}
                        onChange={(e) => setPrefDefaultLang(e.target.value as 'EN' | 'SW' | 'BILINGUAL')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      >
                        <option value="BILINGUAL">Match Each Tenant&apos;s Preferred Language</option>
                        <option value="EN">English</option>
                        <option value="SW">Kiswahili</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">Property Timezone</label>
                      <select
                        value={prefTimezone}
                        onChange={(e) => setPrefTimezone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      >
                        <option value="Africa/Dar_es_Salaam">Africa/Dar_es_Salaam (EAT, UTC+3)</option>
                        <option value="Africa/Nairobi">Africa/Nairobi (EAT, UTC+3)</option>
                        <option value="UTC">UTC</option>
                        <option value="Europe/London">Europe/London</option>
                        <option value="America/New_York">America/New_York</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">Preferred Send Hour (Local 0-23)</label>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={prefSendHour}
                        onChange={(e) => setPrefSendHour(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-2">Delivery Channels</label>
                    <div className="flex flex-wrap gap-2">
                      {(['IN_APP', 'SMS', 'WHATSAPP', 'EMAIL'] as Channel[]).map((ch) => {
                        const checked = prefChannels.includes(ch);
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => {
                              if (checked && prefChannels.length === 1) return;
                              setPrefChannels(
                                checked ? prefChannels.filter((c) => c !== ch) : [...prefChannels, ch]
                              );
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                              checked
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white/70 dark:bg-gray-900/70 border-gray-200 dark:border-white/10'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        Optional Custom English Template (variables: {'{tenantName}'}, {'{propertyName}'}, {'{unitLabel}'}, {'{expirationDate}'}, {'{amount}'}, {'{currency}'})
                      </label>
                      <textarea
                        rows={3}
                        value={prefTplEn}
                        onChange={(e) => setPrefTplEn(e.target.value)}
                        placeholder="Leave blank to let AI generate personalized messages..."
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        Optional Custom Swahili Template
                      </label>
                      <textarea
                        rows={3}
                        value={prefTplSw}
                        onChange={(e) => setPrefTplSw(e.target.value)}
                        placeholder="Acha wazi kuruhusu AI kutunga ujumbe wa Kiswahili..."
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                      />
                    </div>
                  </div>

                  <GlassButton type="submit" variant="gradient" disabled={savingPrefs}>
                    {savingPrefs ? 'Saving...' : 'Save Automation Settings'}
                  </GlassButton>
                </form>
              </GlassCard>
            )}
          </>
        )
      )}

      {/* Modal: Register Tenant & Lease */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-gray-900 border border-white/20 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-500" /> Register Tenant & Rent Agreement
              </h2>
              <button type="button" onClick={() => setShowAddModal(false)}>
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleRegisterTenant} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Property</label>
                  <select
                    value={listingId}
                    onChange={(e) => {
                      setListingId(e.target.value);
                      setUnitId('');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                    required
                  >
                    {myListings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title} ({l.city})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedPropertyUnits.length > 0 ? (
                  <div>
                    <label className="block text-xs font-bold mb-1">Room / Floor Unit</label>
                    <select
                      value={unitId}
                      onChange={(e) => setUnitId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                    >
                      <option value="">Whole property / Custom label</option>
                      {selectedPropertyUnits.map((u) => (
                        <option key={u.id} value={u.id}>
                          Floor {u.floorNumber} · Room {u.unitNumber}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold mb-1">Apartment / Room Label</label>
                    <input
                      type="text"
                      value={unitLabel}
                      onChange={(e) => setUnitLabel(e.target.value)}
                      placeholder="e.g. Apartment A12"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Tenant Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="John Mushi"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Tenant Phone (TZ)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712345678"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tenant@example.com"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Preferred Language</label>
                  <select
                    value={prefLang}
                    onChange={(e) => setPrefLang(e.target.value as 'en' | 'sw')}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  >
                    <option value="en">English</option>
                    <option value="sw">Kiswahili</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">Paid Rental Duration Preset</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {DURATION_PRESETS.map((p) => {
                    const active = durationValue === p.value && durationUnit === p.unit;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setDurationValue(p.value);
                          setDurationUnit(p.unit);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={1}
                    value={durationValue}
                    onChange={(e) => setDurationValue(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                  <select
                    value={durationUnit}
                    onChange={(e) => setDurationUnit(e.target.value as DurationUnit)}
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  >
                    <option value="MONTHS">Months</option>
                    <option value="YEARS">Years</option>
                    <option value="DAYS">Days (Custom)</option>
                  </select>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold mt-1">
                  Calculated Expiration Date: {previewExpiration(startDate, durationValue, durationUnit)}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold mb-1">Rent Amount</label>
                  <input
                    type="number"
                    min={1}
                    value={rentAmount}
                    onChange={(e) => setRentAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as 'TZS' | 'USD')}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  >
                    <option value="TZS">TZS</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Initial Payment</label>
                  <select
                    value={initialPaymentStatus}
                    onChange={(e) => setInitialPaymentStatus(e.target.value as 'PAID' | 'PENDING')}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  >
                    <option value="PAID">Verified Paid</option>
                    <option value="PENDING">Pending</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Reminder Channels for Tenant</label>
                <div className="flex flex-wrap gap-2">
                  {(['IN_APP', 'SMS', 'WHATSAPP', 'EMAIL'] as Channel[]).map((ch) => {
                    const active = tenantChannels.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => {
                          if (active && tenantChannels.length === 1) return;
                          setTenantChannels(
                            active ? tenantChannels.filter((c) => c !== ch) : [...tenantChannels, ch]
                          );
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>

              <GlassButton type="submit" variant="gradient" fullWidth disabled={submittingTenant}>
                {submittingTenant ? 'Saving & Scheduling Reminders...' : 'Register Tenant & Schedule Reminders'}
              </GlassButton>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Record / Renew Payment */}
      {payAgreement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-gray-900 border border-white/20 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Record Rent Payment / Renewal</h3>
              <button type="button" onClick={() => setPayAgreement(null)}>
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <p className="text-xs text-gray-500">
              Tenant: <strong>{payAgreement.tenant.fullName}</strong> · Current expiration:{' '}
              <strong>{formatDate(payAgreement.expirationDate)}</strong>
            </p>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold mb-1">Amount ({payAgreement.currency})</label>
                  <input
                    type="number"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Status</label>
                  <select
                    value={payStatus}
                    onChange={(e) => setPayStatus(e.target.value as 'PAID' | 'PENDING' | 'FAILED')}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  >
                    <option value="PAID">Verified Paid</option>
                    <option value="PENDING">Pending</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold mb-1">Duration</label>
                  <input
                    type="number"
                    min={1}
                    value={payDurationVal}
                    onChange={(e) => setPayDurationVal(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Unit</label>
                  <select
                    value={payDurationUnit}
                    onChange={(e) => setPayDurationUnit(e.target.value as DurationUnit)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  >
                    <option value="MONTHS">Months</option>
                    <option value="YEARS">Years</option>
                    <option value="DAYS">Days</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Method</label>
                  <select
                    value={payProvider}
                    onChange={(e) => setPayProvider(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  >
                    <option value="MPESA">M-Pesa</option>
                    <option value="AZAMPAY">AzamPay</option>
                    <option value="PESAPAL">Pesapal</option>
                    <option value="CASH">Cash</option>
                  </select>
                </div>
              </div>
              <p className="text-[11px] text-indigo-600 dark:text-indigo-400">
                {payStatus === 'PAID'
                  ? `If renewed before expiration, extends from ${formatDate(payAgreement.expirationDate)} → ${previewExpiration(payAgreement.expirationDate, payDurationVal, payDurationUnit)}, and cancels old reminders.`
                  : 'Pending/Failed payments are logged for audit without altering existing expiration or reminders.'}
              </p>
              <GlassButton type="submit" variant="gradient" fullWidth disabled={submittingPay}>
                {submittingPay ? 'Processing...' : 'Save Rent Payment'}
              </GlassButton>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Reminder Message */}
      {editingReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-gray-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Edit Reminder Message</h3>
              <button type="button" onClick={() => setEditingReminder(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={5}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
            <div className="flex gap-2">
              <GlassButton
                variant="gradient"
                fullWidth
                onClick={async () => {
                  await apiService.rentReminderEditMessage(editingReminder.id, {
                    messageBody: editBody,
                  });
                  toast.success('Message saved');
                  setEditingReminder(null);
                  await loadAll();
                }}
              >
                Save Message
              </GlassButton>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reschedule Reminder */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-gray-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Reschedule Reminder</h3>
              <button type="button" onClick={() => setRescheduleTarget(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="datetime-local"
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
            <GlassButton
              variant="gradient"
              fullWidth
              onClick={async () => {
                await apiService.rentReminderReschedule(
                  rescheduleTarget.id,
                  new Date(rescheduleDate).toISOString()
                );
                toast.success('Reminder rescheduled');
                setRescheduleTarget(null);
                await loadAll();
              }}
            >
              Update Schedule
            </GlassButton>
          </div>
        </div>
      )}

      {/* Modal: Send Manual Reminder */}
      {manualAgreement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-gray-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Send Manual Reminder</h3>
              <button type="button" onClick={() => setManualAgreement(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-500">
              To: <strong>{manualAgreement.tenant.fullName}</strong> ({manualAgreement.listing.title})
            </p>
            <select
              value={manualChannel}
              onChange={(e) => setManualChannel(e.target.value as Channel)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              <option value="IN_APP">In-App Notification & Chat</option>
              <option value="SMS">SMS</option>
              <option value="WHATSAPP">WhatsApp Business API</option>
              <option value="EMAIL">Email</option>
            </select>
            <textarea
              rows={4}
              value={manualCustomMsg}
              onChange={(e) => setManualCustomMsg(e.target.value)}
              placeholder="Leave blank to let AI craft a personalized reminder automatically..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
            <GlassButton
              variant="gradient"
              fullWidth
              onClick={async () => {
                const res = await apiService.rentReminderSendManual({
                  agreementId: manualAgreement.id,
                  channel: manualChannel,
                  customMessage: manualCustomMsg.trim() || undefined,
                });
                const rem = (res.data as { reminder: any }).reminder;
                toast(
                  rem?.status === 'FAILED'
                    ? `Marked FAILED: ${rem.lastError}`
                    : `Reminder status: ${rem?.status}`
                );
                setManualAgreement(null);
                await loadAll();
              }}
            >
              Send Now
            </GlassButton>
          </div>
        </div>
      )}

      {/* Modal: Delivery Attempts History */}
      {historyReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-gray-900 p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Reminder Delivery History</h3>
              <button type="button" onClick={() => setHistoryReminder(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {(historyReminder.attempts ?? []).length === 0 ? (
                <p className="text-gray-500">No delivery attempts recorded yet.</p>
              ) : (
                historyReminder.attempts.map((a: any) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-xl border border-gray-200 dark:border-white/10 space-y-1"
                  >
                    <div className="flex justify-between font-bold">
                      <span>
                        Attempt #{a.attemptNumber} · {a.channel} ({a.provider})
                      </span>
                      <span>{a.status}</span>
                    </div>
                    <p className="text-gray-500">{formatDateTime(a.attemptedAt)}</p>
                    {a.providerRef && <p className="text-indigo-500">Ref: {a.providerRef}</p>}
                    {a.errorMessage && <p className="text-rose-500">{a.errorMessage}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
