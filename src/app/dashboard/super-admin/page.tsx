'use client';

import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Percent,
  Car,
  CreditCard,
  Users,
  Wallet,
  History,
  Settings,
  CheckCircle2,
  XCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

type Tab =
  | 'overview'
  | 'commissions'
  | 'fares'
  | 'payments'
  | 'ai'
  | 'drivers'
  | 'payouts'
  | 'audit';

export default function SuperAdminPage() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState<Record<string, number> | null>(null);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [aiProviders, setAiProviders] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Commission form
  const [commTarget, setCommTarget] = useState<'RIDE' | 'BOOKING'>('RIDE');
  const [commCity, setCommCity] = useState('');
  const [commVehicleTypeId, setCommVehicleTypeId] = useState('');
  const [commRate, setCommRate] = useState('15');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Fare edit draft
  const [editingFare, setEditingFare] = useState<Record<string, any>>({});

  // New vehicle type
  const [newVtName, setNewVtName] = useState('');
  const [newVtSlug, setNewVtSlug] = useState('');
  const [newVtCapacity, setNewVtCapacity] = useState('4');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ov, cm, vt, pp, aiRes, dr, po, st, au] = await Promise.all([
        apiService.superAdminOverview(),
        apiService.superAdminCommissions(),
        apiService.superAdminVehicleTypes(),
        apiService.superAdminPaymentProviders(),
        apiService.superAdminAiProviders(),
        apiService.superAdminDrivers(),
        apiService.superAdminPayouts(),
        apiService.superAdminSettings(),
        apiService.superAdminAuditLogs(),
      ]);
      setOverview(ov.data);
      setCommissions(cm.data.rules ?? []);
      setVehicleTypes(vt.data.vehicleTypes ?? []);
      setProviders(pp.data.providers ?? []);
      setAiProviders(aiRes.data.providers ?? []);
      setDrivers(dr.data.drivers ?? []);
      setPayouts(po.data.payouts ?? []);
      setSettings(st.data.settings ?? []);
      setAuditLogs(au.data.logs ?? []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Super Admin access required');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN') {
      void loadAll();
    } else {
      setLoading(false);
    }
  }, [user?.role]);

  if (user?.role !== 'SUPER_ADMIN') {
    return (
      <div className="p-8 text-center">
        <ShieldCheck className="w-12 h-12 text-amber-500 mx-auto mb-3" />
        <h1 className="text-2xl font-bold mb-2">Super Admin Only</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Commission, fare, and payment provider controls require the SUPER_ADMIN role.
        </p>
      </div>
    );
  }

  const handleSaveCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.superAdminUpsertCommission({
        target: commTarget,
        city: commCity.trim() || null,
        vehicleTypeId: commVehicleTypeId || null,
        ratePercent: Number(commRate),
        confirmPassword: confirmPassword || undefined,
      });
      toast.success('Commission rule saved!');
      setConfirmPassword('');
      void loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save commission');
    }
  };

  const handleDeleteCommission = async (id: string) => {
    try {
      await apiService.superAdminDeleteCommission(id);
      toast.success('Rule deleted');
      void loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete');
    }
  };

  const handleSaveFare = async (vt: any) => {
    const existing = vt.fareConfigs?.[0] ?? {};
    const draft = editingFare[vt.id] ?? existing;
    try {
      await apiService.superAdminUpsertFare({
        vehicleTypeId: vt.id,
        city: 'Arusha',
        baseFare: Number(draft.baseFare ?? 3000),
        perKm: Number(draft.perKm ?? 1300),
        perMin: Number(draft.perMin ?? 120),
        minFare: Number(draft.minFare ?? 4000),
        bookingFee: Number(draft.bookingFee ?? 500),
        fixedUsdPrice: draft.fixedUsdPrice ? Number(draft.fixedUsdPrice) : null,
      });
      toast.success(`Saved Arusha fare for ${vt.name}`);
      void loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save fare');
    }
  };

  const handleAddVehicleType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVtName.trim() || !newVtSlug.trim()) return;
    try {
      await apiService.superAdminUpsertVehicleType({
        name: newVtName.trim(),
        slug: newVtSlug.trim().toLowerCase().replace(/\s+/g, '_'),
        capacity: Number(newVtCapacity) || 4,
        isActive: true,
      });
      toast.success('Vehicle type added');
      setNewVtName('');
      setNewVtSlug('');
      void loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add vehicle type');
    }
  };

  const handleToggleProvider = async (
    provider: string,
    patch: Record<string, unknown>
  ) => {
    try {
      await apiService.superAdminUpdatePaymentProvider(provider, patch);
      toast.success(`Updated ${provider}`);
      void loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update provider');
    }
  };

  const handleVerifyDriver = async (id: string, status: string) => {
    try {
      await apiService.superAdminVerifyDriver(id, { status });
      toast.success(`Driver marked ${status}`);
      void loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update driver');
    }
  };

  const handleReviewPayout = async (id: string, status: string) => {
    try {
      await apiService.superAdminReviewPayout(id, { status });
      toast.success(`Payout marked ${status}`);
      void loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update payout');
    }
  };

  const handleUpdateSetting = async (key: string, value: unknown) => {
    try {
      await apiService.superAdminUpdateSetting(key, value);
      toast.success(`Updated ${key}`);
      void loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update setting');
    }
  };

  const tabs: Array<{ id: Tab; label: string; icon: typeof ShieldCheck }> = [
    { id: 'overview', label: 'Overview', icon: ShieldCheck },
    { id: 'commissions', label: 'Commission', icon: Percent },
    { id: 'fares', label: 'Vehicles & Fares', icon: Car },
    { id: 'payments', label: 'Payments (AzamPay)', icon: CreditCard },
    { id: 'ai', label: 'AI Models', icon: Settings },
    { id: 'drivers', label: 'Drivers', icon: Users },
    { id: 'payouts', label: 'Payouts & Settings', icon: Wallet },
    { id: 'audit', label: 'Audit Log', icon: History },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-indigo-600" />
            Super Admin Control Center
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage commission %, Arusha ride fares, AzamPay & payment switches, and driver verification.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-white/10 hover:bg-gray-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : (
        <>
          {tab === 'overview' && overview && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: overview.totalUsers },
                { label: 'Total Listings', value: overview.totalListings },
                { label: 'Total Rides', value: overview.totalRides },
                { label: 'Online Drivers', value: overview.activeDrivers },
                { label: 'Pending Drivers', value: overview.pendingDrivers },
                { label: 'Pending Payouts', value: overview.pendingPayouts },
                {
                  label: 'Ride Revenue',
                  value: `${(overview.rideRevenueTzs ?? 0).toLocaleString()} TZS`,
                },
                {
                  label: 'Commission Earned',
                  value: `${(overview.commissionEarnedTzs ?? 0).toLocaleString()} TZS`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 shadow-sm"
                >
                  <p className="text-xs text-gray-500 uppercase">{stat.label}</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'commissions' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleSaveCommission}
                className="p-6 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 space-y-4"
              >
                <h2 className="font-bold text-lg">Set Commission Rule (0% – 50%)</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold block mb-1">Target</label>
                    <select
                      value={commTarget}
                      onChange={(e) => setCommTarget(e.target.value as 'RIDE' | 'BOOKING')}
                      className="w-full rounded-xl border px-3 py-2 bg-transparent text-sm"
                    >
                      <option value="RIDE">NyumbaRide</option>
                      <option value="BOOKING">Property Booking</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Commission %</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="50"
                      value={commRate}
                      onChange={(e) => setCommRate(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 bg-transparent text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold block mb-1">City (optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Arusha or blank for all"
                      value={commCity}
                      onChange={(e) => setCommCity(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 bg-transparent text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">
                      Vehicle Type (optional)
                    </label>
                    <select
                      value={commVehicleTypeId}
                      onChange={(e) => setCommVehicleTypeId(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 bg-transparent text-sm"
                    >
                      <option value="">All Vehicles</option>
                      {vehicleTypes.map((vt) => (
                        <option key={vt.id} value={vt.id}>
                          {vt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Confirm Your Password
                  </label>
                  <input
                    type="password"
                    placeholder="Required to authorize rate change"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 bg-transparent text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700"
                >
                  Save Commission Rule
                </button>
              </form>

              <div className="p-6 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 space-y-3">
                <h2 className="font-bold text-lg">Active Commission Rules</h2>
                {commissions.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800"
                  >
                    <div>
                      <p className="font-semibold text-sm">
                        {r.target} — <span className="text-indigo-600">{r.ratePercent}%</span>
                      </p>
                      <p className="text-xs text-gray-500">
                        City: {r.city || 'All'} | Vehicle: {r.vehicleType?.name || 'All'}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteCommission(r.id)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'fares' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddVehicleType}
                className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 flex flex-wrap gap-3 items-end"
              >
                <div>
                  <label className="text-xs font-semibold block mb-1">New Vehicle Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Electric TukTuk"
                    value={newVtName}
                    onChange={(e) => setNewVtName(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-sm bg-transparent"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Slug</label>
                  <input
                    type="text"
                    placeholder="e.g. electric_tuktuk"
                    value={newVtSlug}
                    onChange={(e) => setNewVtSlug(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-sm bg-transparent"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Seats</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={newVtCapacity}
                    onChange={(e) => setNewVtCapacity(e.target.value)}
                    className="w-20 rounded-xl border px-3 py-2 text-sm bg-transparent"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                >
                  Add Vehicle Type
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vehicleTypes.map((vt) => {
                  const fc = editingFare[vt.id] ?? vt.fareConfigs?.[0] ?? {};
                  return (
                    <div
                      key={vt.id}
                      className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-bold">{vt.name}</h3>
                          <p className="text-xs text-gray-500">
                            {vt.slug} • {vt.capacity} seats • Pilot: Arusha
                          </p>
                        </div>
                        <button
                          onClick={async () => {
                            await apiService.superAdminUpsertVehicleType({
                              id: vt.id,
                              slug: vt.slug,
                              name: vt.name,
                              isActive: !vt.isActive,
                            });
                            void loadAll();
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            vt.isActive
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          {vt.isActive ? 'Enabled' : 'Disabled'}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        {[
                          { k: 'baseFare', label: 'Base (TZS)' },
                          { k: 'perKm', label: 'Per Km' },
                          { k: 'perMin', label: 'Per Min' },
                          { k: 'minFare', label: 'Min Fare' },
                          { k: 'bookingFee', label: 'Booking Fee' },
                          { k: 'fixedUsdPrice', label: 'Fixed USD' },
                        ].map((field) => (
                          <div key={field.k}>
                            <label className="text-gray-500 block mb-0.5">{field.label}</label>
                            <input
                              type="number"
                              value={fc[field.k] ?? ''}
                              onChange={(e) =>
                                setEditingFare((prev) => ({
                                  ...prev,
                                  [vt.id]: { ...fc, [field.k]: e.target.value },
                                }))
                              }
                              className="w-full rounded-lg border px-2 py-1 bg-transparent"
                            />
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={() => handleSaveFare(vt)}
                        className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                      >
                        Save Arusha Fares
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-4">
              {providers.map((p) => (
                <div
                  key={p.id}
                  className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold">{p.displayName}</h3>
                      {p.isDefault && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Provider: {p.provider} • Methods: {(p.supportedMethods || []).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={p.mode}
                      onChange={(e) =>
                        handleToggleProvider(p.provider, { mode: e.target.value })
                      }
                      className="rounded-xl border px-3 py-1.5 text-xs bg-transparent"
                    >
                      <option value="sandbox">Sandbox</option>
                      <option value="live">Live</option>
                    </select>
                    <button
                      onClick={() =>
                        handleToggleProvider(p.provider, { isDefault: true, isEnabled: true })
                      }
                      className="px-3 py-1.5 rounded-xl border text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      Set Default
                    </button>
                    <button
                      onClick={() =>
                        handleToggleProvider(p.provider, { isEnabled: !p.isEnabled })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        p.isEnabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gray-300 text-gray-800'
                      }`}
                    >
                      {p.isEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'ai' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-xs text-gray-700 dark:text-gray-300">
                Enable or disable which AI models customers and owners can pick in Ask Nyumba, Owner Co-Pilot, Settings, and Rent Reminders. Server API keys are set in Render Environment Variables (<code className="font-mono">GEMINI_API_KEY</code>, <code className="font-mono">OPENAI_API_KEY</code>, <code className="font-mono">DEEPSEEK_API_KEY</code>, <code className="font-mono">ANTHROPIC_API_KEY</code>). Owners can also enter their own encrypted key.
              </div>
              {aiProviders.map((ai) => (
                <div
                  key={ai.id}
                  className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold">{ai.displayName}</h3>
                      {ai.isDefault && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                          Default
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${
                          ai.hasServerKey
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ai.provider === 'BUILTIN'
                          ? 'Built-in Ready'
                          : ai.hasServerKey
                          ? 'Server Key Connected'
                          : 'No Server Key (.env)'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Model: <span className="font-mono">{ai.modelName}</span> · {ai.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        await apiService.superAdminUpdateAiProvider(ai.provider, {
                          isDefault: true,
                          isEnabled: true,
                        });
                        toast.success(`${ai.displayName} set as default`);
                        void loadAll();
                      }}
                      className="px-3 py-1.5 rounded-xl border text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      Set Default
                    </button>
                    <button
                      onClick={async () => {
                        await apiService.superAdminUpdateAiProvider(ai.provider, {
                          isEnabled: !ai.isEnabled,
                        });
                        toast.success(`Updated ${ai.displayName}`);
                        void loadAll();
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        ai.isEnabled ? 'bg-emerald-600 text-white' : 'bg-gray-300 text-gray-800'
                      }`}
                    >
                      {ai.isEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'drivers' && (
            <div className="space-y-3">
              {drivers.length === 0 ? (
                <p className="text-sm text-gray-500">No driver applications yet.</p>
              ) : (
                drivers.map((d) => (
                  <div
                    key={d.id}
                    className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <h3 className="font-bold">
                        {d.fullName} ({d.phone})
                      </h3>
                      <p className="text-xs text-gray-500">
                        City: {d.city} • License: {d.licenseNumber} • LATRA:{' '}
                        {d.latraPermit || 'Pending'}
                      </p>
                      {d.vehicles?.[0] && (
                        <p className="text-xs text-indigo-600 mt-1">
                          Vehicle: {d.vehicles[0].vehicleType?.name} — {d.vehicles[0].makeModel} (
                          {d.vehicles[0].plateNumber})
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800">
                        {d.status}
                      </span>
                      {d.status !== 'VERIFIED' && (
                        <button
                          onClick={() => handleVerifyDriver(d.id, 'VERIFIED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {d.status !== 'SUSPENDED' && (
                        <button
                          onClick={() => handleVerifyDriver(d.id, 'SUSPENDED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Suspend
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'payouts' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 space-y-3">
                <h2 className="font-bold flex items-center gap-2">
                  <Wallet className="w-4 h-4" /> Driver Payout Requests
                </h2>
                {payouts.length === 0 ? (
                  <p className="text-xs text-gray-500">No payout requests yet.</p>
                ) : (
                  payouts.map((po) => (
                    <div
                      key={po.id}
                      className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-semibold text-sm">
                          {po.driver?.fullName} — {po.amount.toLocaleString()} TZS
                        </p>
                        <p className="text-xs text-gray-500">
                          {po.phoneNumber} • {po.status}
                        </p>
                      </div>
                      {po.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleReviewPayout(po.id, 'PAID')}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Mark Paid
                          </button>
                          <button
                            onClick={() => handleReviewPayout(po.id, 'REJECTED')}
                            className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 space-y-3">
                <h2 className="font-bold flex items-center gap-2">
                  <Settings className="w-4 h-4" /> Platform Settings
                </h2>
                {settings.map((s) => (
                  <div key={s.key} className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-mono text-xs">{s.key}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">{JSON.stringify(s.value)}</span>
                      {typeof s.value === 'boolean' && (
                        <button
                          onClick={() => handleUpdateSetting(s.key, !s.value)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs"
                        >
                          Toggle
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="text-xs p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800 flex justify-between gap-4"
                >
                  <div>
                    <span className="font-bold text-indigo-600">{log.action}</span> on{' '}
                    <span className="font-semibold">{log.entity}</span> ({log.entityId}) by{' '}
                    {log.actor?.email || log.actor?.name}
                  </div>
                  <span className="text-gray-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
