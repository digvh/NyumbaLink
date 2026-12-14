// src/app/dashboard/settings/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  User as UserIcon,
  Phone,
  Mail,
  ShieldCheck,
  KeyRound,
  Globe,
  Coins,
  Sun,
  Moon,
  Monitor,
  Save,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  ArrowRight,
  Sparkles,
  Building2,
  Users,
  FileCheck,
  Flag,
  DollarSign,
  SlidersHorizontal,
  Car,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { normalizeUser, useAuthStore } from '@/store/authStore';
import { useLangStore } from '@/store/langStore';
import { useSearchStore } from '@/store/searchStore';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';

interface LinkedMethods {
  phone: boolean;
  email: boolean;
  password: boolean;
  google: boolean;
  emailAddress: string | null;
  phoneNumber: string | null;
}

export default function SettingsPage() {
  const router = useRouter();
  const { user, setUser, logout } = useAuthStore();
  const { lang, setLang } = useLangStore();
  const { currency, toggleCurrency } = useSearchStore();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Profile form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'sw'>('en');
  const [preferredCurrency, setPreferredCurrency] = useState<'TZS' | 'USD'>('TZS');
  const [preferredAiProvider, setPreferredAiProvider] = useState<'AUTO' | 'GEMINI' | 'OPENAI' | 'DEEPSEEK' | 'CLAUDE' | 'BUILTIN'>('AUTO');
  const [savingProfile, setSavingProfile] = useState(false);

  // Linked login methods
  const [linked, setLinked] = useState<LinkedMethods | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    setName(user.name ?? user.fullName ?? '');
    setPhone(user.phone ?? user.phoneNumber ?? '');
    setEmail(user.email ?? '');
    setAvatarUrl(user.avatarUrl ?? '');
    setPreferredLanguage((user.preferredLanguage === 'sw' ? 'sw' : lang) as 'en' | 'sw');
    setPreferredCurrency((user.preferredCurrency === 'USD' ? 'USD' : currency) as 'TZS' | 'USD');
    setPreferredAiProvider(user.preferredAiProvider ?? 'AUTO');

    apiService
      .linkedMethods()
      .then((res) => setLinked(res.data as LinkedMethods))
      .catch(() => {
        // Non-blocking
      });
  }, [user, router, lang, currency]);

  if (!user) return null;

  const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN';
  const isOwner = user.role === 'OWNER';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Please enter your full name (at least 2 characters).');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await apiService.updateProfile({
        name: name.trim(),
        phone: phone.trim() || undefined,
        email: email.trim(),
        avatarUrl: avatarUrl.trim(),
        preferredLanguage,
        preferredCurrency,
        preferredAiProvider,
      });
      const updatedRaw = (res.data as { user: Record<string, unknown> }).user;
      setUser(normalizeUser(updatedRaw));
      setLang(preferredLanguage);
      if (preferredCurrency !== currency) {
        toggleCurrency();
      }
      toast.success('Profile & preferences saved!');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to save profile settings';
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePreferencesOnly = async (
    nextLang: 'en' | 'sw',
    nextCurr: 'TZS' | 'USD',
    nextAi: 'AUTO' | 'GEMINI' | 'OPENAI' | 'DEEPSEEK' | 'CLAUDE' | 'BUILTIN' = preferredAiProvider
  ) => {
    setPreferredLanguage(nextLang);
    setPreferredCurrency(nextCurr);
    setPreferredAiProvider(nextAi);
    setLang(nextLang);
    if (nextCurr !== currency) {
      toggleCurrency();
    }
    try {
      const res = await apiService.updateProfile({
        preferredLanguage: nextLang,
        preferredCurrency: nextCurr,
        preferredAiProvider: nextAi,
      });
      const updatedRaw = (res.data as { user: Record<string, unknown> }).user;
      setUser(normalizeUser(updatedRaw));
      toast.success('Preferences updated');
    } catch {
      // Local stores still updated
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (linked?.password && !currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (!/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      toast.error('New password must include uppercase, lowercase, and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await apiService.changePassword({
        ...(linked?.password ? { currentPassword } : {}),
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setLinked((prev) => (prev ? { ...prev, password: true } : prev));
      toast.success('Password updated successfully!');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to update password';
      toast.error(msg);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const roleManagementCards = isAdmin
    ? [
        ...(user.role === 'SUPER_ADMIN'
          ? [
              {
                href: '/dashboard/super-admin',
                label: 'Super Admin Controls',
                desc: 'Commissions, AzamPay & Pesapal keys, fares, driver approvals',
                icon: SlidersHorizontal,
              },
            ]
          : []),
        {
          href: '/dashboard/admin',
          label: 'Admin Overview',
          desc: 'Live KPIs, moderation queues & platform health',
          icon: ShieldCheck,
        },
        {
          href: '/dashboard/admin/users',
          label: 'User Management',
          desc: 'Search, verify, promote or suspend accounts',
          icon: Users,
        },
        {
          href: '/dashboard/admin/listings',
          label: 'Property Listings',
          desc: 'Approve, verify or pause properties',
          icon: Building2,
        },
        {
          href: '/dashboard/admin/verifications',
          label: 'ID Verifications',
          desc: 'Review owner & host identity documents',
          icon: FileCheck,
        },
        {
          href: '/dashboard/admin/reports',
          label: 'Safety Reports',
          desc: 'Resolve flagged listings & user disputes',
          icon: Flag,
        },
        {
          href: '/dashboard/admin/revenue',
          label: 'Revenue & Payouts',
          desc: 'Booking commissions & NyumbaRide earnings',
          icon: DollarSign,
        },
      ]
    : isOwner
    ? [
        {
          href: '/dashboard/owner/rent-reminders',
          label: 'Rent Reminders & Leases',
          desc: 'Automated rent expiration detection & tenant reminders',
          icon: Building2,
        },
        {
          href: '/dashboard/owner/agent',
          label: 'AI Co-Pilot & Social Marketing',
          desc: 'Auto-reply WhatsApp/SMS/Email & schedule posters',
          icon: Sparkles,
        },
        {
          href: '/dashboard/owner/listings',
          label: 'My Properties',
          desc: 'Edit rooms, 3D building floors & GPS pins',
          icon: Building2,
        },
        {
          href: '/dashboard/driver',
          label: 'NyumbaRide Driver Portal',
          desc: 'Manage rides or drive with NyumbaLink',
          icon: Car,
        },
      ]
    : [
        {
          href: '/become-owner',
          label: 'Become a Verified Owner',
          desc: 'List hotels, lodges, rooms, restaurants or land',
          icon: ShieldCheck,
        },
        {
          href: '/dashboard/driver',
          label: 'NyumbaRide Driver Portal',
          desc: 'Apply as a verified Boda, Bajaji or Cab driver',
          icon: Car,
        },
      ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Account & Platform Settings
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Manage your profile, security credentials, language, currency, and role controls.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {/* Account Overview Banner */}
      <GlassCard padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name || 'Profile avatar'}
              className="w-16 h-16 rounded-2xl object-cover border border-white/30"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white text-2xl font-bold shrink-0">
              {(name || user.phone || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white truncate">
                {user.name || user.fullName || 'NyumbaLink User'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                {user.role.replace('_', ' ')}
              </span>
              {user.idVerificationStatus === 'VERIFIED' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ID Verified
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                  ID: {user.idVerificationStatus}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {user.email || 'No email set'} · {user.phone || 'No phone set'}
            </p>
          </div>
          {!isAdmin && user.idVerificationStatus !== 'VERIFIED' && (
            <Link href="/become-owner" className="shrink-0">
              <GlassButton variant="gradient" icon={<ShieldCheck className="w-4 h-4" />}>
                Verify Identity
              </GlassButton>
            </Link>
          )}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Form */}
        <GlassCard padding="lg">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
            <UserIcon className="w-5 h-5 text-indigo-500" />
            Profile Details
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Phone Number (Tanzania)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0712345678 or +255712345678"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Avatar Image URL (Optional)
              </label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/..."
                className="w-full px-4 py-2.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <GlassButton
              type="submit"
              variant="gradient"
              disabled={savingProfile}
              icon={
                savingProfile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )
              }
              className="w-full"
            >
              {savingProfile ? 'Saving Profile...' : 'Save Profile Changes'}
            </GlassButton>
          </form>
        </GlassCard>

        {/* Security & Password */}
        <GlassCard padding="lg">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
            <KeyRound className="w-5 h-5 text-purple-500" />
            Security & Password
          </h2>

          {linked && (
            <div className="grid grid-cols-2 gap-2 mb-4">
              {[
                { label: 'Phone OTP', ok: linked.phone },
                { label: 'Email', ok: linked.email },
                { label: 'Password Login', ok: linked.password },
                { label: 'Google Sign-In', ok: linked.google },
              ].map((m) => (
                <div
                  key={m.label}
                  className="px-3 py-2 rounded-xl bg-gray-100/80 dark:bg-gray-800/70 flex items-center justify-between text-xs"
                >
                  <span className="text-gray-700 dark:text-gray-300 font-medium">{m.label}</span>
                  <span
                    className={`font-bold ${
                      m.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400'
                    }`}
                  >
                    {m.ok ? 'Linked' : 'Not set'}
                  </span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3.5">
            {linked?.password && (
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPw ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                {linked?.password ? 'New Password' : 'Create Password'}
              </label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars (A-Z, a-z, 0-9)"
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-4 py-2.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <GlassButton
              type="submit"
              disabled={savingPassword}
              className="w-full"
              icon={
                savingPassword ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )
              }
            >
              {savingPassword ? 'Updating Password...' : 'Update Password'}
            </GlassButton>
          </form>
        </GlassCard>
      </div>

      {/* Preferences: Language, Currency & Appearance */}
      <GlassCard padding="lg">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
          App Preferences & Display
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Language */}
          <div>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 flex items-center gap-1.5 mb-2">
              <Globe className="w-4 h-4 text-indigo-500" /> Language / Lugha
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['en', 'sw'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSavePreferencesOnly(code, preferredCurrency)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition ${
                    preferredLanguage === code
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                      : 'bg-white/70 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {code === 'en' ? '🇬🇧 English' : '🇹🇿 Kiswahili'}
                </button>
              ))}
            </div>
          </div>

          {/* Currency */}
          <div>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 flex items-center gap-1.5 mb-2">
              <Coins className="w-4 h-4 text-amber-500" /> Default Currency
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['TZS', 'USD'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => handleSavePreferencesOnly(preferredLanguage, curr)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition ${
                    preferredCurrency === curr
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                      : 'bg-white/70 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {curr === 'TZS' ? '🇹🇿 TZS' : '🇺🇸 USD'}
                </button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 flex items-center gap-1.5 mb-2">
              <Sun className="w-4 h-4 text-amber-500" /> Appearance Theme
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'Auto', icon: Monitor },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = mounted && theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`px-2.5 py-2.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 transition ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                        : 'bg-white/70 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/20 dark:border-white/10">
          <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 flex items-center gap-1.5 mb-2">
            <Sparkles className="w-4 h-4 text-purple-500" /> Preferred AI Assistant Model
          </p>
          <select
            value={preferredAiProvider}
            onChange={(e) =>
              void handleSavePreferencesOnly(
                preferredLanguage,
                preferredCurrency,
                e.target.value as 'AUTO' | 'GEMINI' | 'OPENAI' | 'DEEPSEEK' | 'CLAUDE' | 'BUILTIN'
              )
            }
            className="w-full sm:w-80 px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="AUTO">Auto (Best Available Platform AI)</option>
            <option value="GEMINI">Google Gemini</option>
            <option value="OPENAI">ChatGPT (OpenAI)</option>
            <option value="DEEPSEEK">DeepSeek AI</option>
            <option value="CLAUDE">Anthropic Claude</option>
            <option value="BUILTIN">NyumbaLink Built-in Smart AI</option>
          </select>
        </div>
      </GlassCard>

      {/* Role-Specific Controls & Quick Links */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">
          {isAdmin
            ? 'Admin & Super Admin Management'
            : isOwner
            ? 'Owner Tools & Services'
            : 'Explore More Services'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roleManagementCards.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <GlassCard
                  padding="md"
                  className="h-full hover:scale-[1.01] transition-transform cursor-pointer group"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-1">
                        {item.label}
                        <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </GlassCard>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
