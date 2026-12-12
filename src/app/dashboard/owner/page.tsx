// src/app/dashboard/owner/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Home,
  PlusCircle,
  Settings,
  LogOut,
  Eye,
  Star,
  Trash2,
  Pause,
  Play,
  Edit3,
  Calendar,
  DollarSign,
  Building2,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { apiService } from '@/lib/api';
import { adaptListing, type BackendListing } from '@/lib/listingAdapter';
import { formatPrice, getCategoryLabel } from '@/utils/helpers';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';

type Tab = 'overview' | 'listings' | 'bookings' | 'reviews' | 'settings';

interface OwnerBooking {
  id: string;
  checkIn: string;
  checkOut: string;
  totalPrice: number;
  currency: string;
  status: string;
  guest: { name: string; phone: string };
  listing: { title: string; id: string };
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export default function OwnerDashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const [tab, setTab] = useState<Tab>('overview');

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'OWNER' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  // 1. Fetch real listings from backend
  const { data: listings = [], isLoading: isLoadingListings } = useQuery({
    queryKey: ['owner-listings'],
    queryFn: async () => {
      const res = await apiService.getMyListings();
      const payload = res.data as { listings: BackendListing[] };
      return payload.listings.map(adaptListing);
    },
    enabled: Boolean(user),
  });

  // 2. Fetch real bookings from backend
  const { data: bookings = [], isLoading: isLoadingBookings } = useQuery<OwnerBooking[]>({
    queryKey: ['owner-bookings'],
    queryFn: async () => {
      const res = await apiService.getOwnerBookings();
      console.log('🔥 OWNER BOOKINGS API RESPONSE:', res.data); // <--- DEBUG LOG
      return (res.data as { bookings: OwnerBooking[] }).bookings;
    },
    enabled: Boolean(user),
  });

  if (!user) return null;

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  // Calculate stats from real API data
  const totalEarnings = bookings
    .filter((b) => b.status === 'PAID' || b.status === 'COMPLETED')
    .reduce((sum, b) => sum + b.totalPrice, 0);
  const totalViews = listings.reduce((sum, l) => sum + (l.viewsCount ?? 0), 0);
  const pendingBookings = bookings.filter((b) => b.status === 'PENDING').length;

  const tabs: { id: Tab; label: string; icon: typeof Home; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'listings', label: 'My Listings', icon: Building2, count: listings.length },
    { id: 'bookings', label: 'Bookings', icon: Calendar, count: pendingBookings || bookings.length },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      await apiService.deleteListing(id);
      toast.success('Listing deleted');
      queryClient.invalidateQueries({ queryKey: ['owner-listings'] });
    } catch (err) {
      toast.error('Failed to delete listing');
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const next = currentStatus === 'ACTIVE' ? false : true;
    try {
      await apiService.updateListing(id, { isActive: next });
      toast.success(next ? 'Listing activated' : 'Listing paused');
      queryClient.invalidateQueries({ queryKey: ['owner-listings'] });
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const isLoading = isLoadingListings || isLoadingBookings;

  return (
    <div className="max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl rounded-3xl border border-white/40 dark:border-white/10 shadow-xl p-6 mb-8"
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-2xl font-bold">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {user.fullName}
              </h1>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                {user.phoneNumber}
                <span className="ml-2 px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold uppercase tracking-wider">
                  Owner
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/list-property">
              <GlassButton variant="gradient" icon={<PlusCircle className="w-4 h-4" />}>
                Add Listing
              </GlassButton>
            </Link>
            <button
              onClick={handleLogout}
              className="p-2.5 rounded-xl text-gray-600 dark:text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </motion.div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 rounded-2xl text-sm font-semibold transition flex items-center gap-2 whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                  : 'bg-white/70 dark:bg-gray-900/70 text-gray-700 dark:text-gray-300 border border-white/30 dark:border-white/10 hover:bg-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
              {typeof t.count === 'number' && t.count > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    active ? 'bg-white/25' : 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={Building2} label="Listings" value={listings.length} gradient="from-indigo-500 to-purple-500" />
              <StatCard icon={Eye} label="Total Views" value={totalViews} gradient="from-blue-500 to-cyan-500" />
              <StatCard icon={Calendar} label="Bookings" value={bookings.length} gradient="from-emerald-500 to-teal-500" />
              <StatCard icon={DollarSign} label="Earnings" value={formatPrice(totalEarnings, 'TZS')} gradient="from-amber-500 to-orange-500" small />
            </div>
          )}

          {tab === 'listings' && (
            <div className="space-y-4">
              {listings.length === 0 ? (
                <GlassCard padding="lg" className="text-center">
                  <div className="text-6xl mb-4">🏠</div>
                  <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">No listings yet</h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">List your first property to start earning.</p>
                  <Link href="/list-property">
                    <GlassButton variant="gradient" icon={<PlusCircle className="w-4 h-4" />}>Add Listing</GlassButton>
                  </Link>
                </GlassCard>
              ) : (
                listings.map((l) => (
                  <GlassCard key={l.id} padding="md">
                    <div className="flex gap-4">
                      <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800 shrink-0">
                        {l.primaryPhoto ? (
                          <img src={l.primaryPhoto} alt={l.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><Building2 className="w-8 h-8 text-gray-400" /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <h3 className="font-bold text-gray-900 dark:text-white truncate">{l.title}</h3>
                            <p className="text-xs text-gray-500">{getCategoryLabel(l.category)} · {l.district}</p>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${l.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                            {l.status}
                          </span>
                        </div>
                        <p className="text-lg font-bold gradient-text mb-2">{formatPrice(l.priceTzs, 'TZS')}</p>
                        <div className="flex gap-3 text-xs text-gray-500 mb-3">
                          <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {l.viewsCount}</span>
                          <span className="flex items-center gap-1"><Star className="w-3 h-3" /> {l.averageRating?.toFixed(1) ?? '—'}</span>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => handleToggleStatus(l.id, l.status)} className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 hover:bg-gray-200 transition inline-flex items-center gap-1">
                            {l.status === 'ACTIVE' ? <><Pause className="w-3 h-3" /> Pause</> : <><Play className="w-3 h-3" /> Activate</>}
                          </button>
                          <Link href={`/list-property?edit=${l.id}`}>
                            <button className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 hover:bg-gray-200 transition inline-flex items-center gap-1">
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                          </Link>
                          <button onClick={() => handleDelete(l.id)} className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 hover:bg-red-100 transition inline-flex items-center gap-1">
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                ))
              )}
            </div>
          )}

          {tab === 'bookings' && (
            <div className="space-y-3">
              {bookings.length === 0 ? (
                <GlassCard padding="lg" className="text-center py-12">
                  <div className="text-6xl mb-4">📅</div>
                  <p className="text-gray-600 dark:text-gray-400">No bookings received yet.</p>
                </GlassCard>
              ) : (
                bookings.map((b) => (
                  <GlassCard key={b.id} padding="md">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="min-w-0">
                        <h3 className="font-bold text-gray-900 dark:text-white truncate">{b.listing.title}</h3>
                        <p className="text-xs text-gray-500">Ref: {b.id.slice(0, 8)}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 text-[10px] font-bold">
                        {b.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400 mb-3">
                      <span>📅 {formatDate(b.checkIn)} – {formatDate(b.checkOut)}</span>
                      <span>👤 {b.guest.name}</span>
                      <span>📞 {b.guest.phone}</span>
                    </div>
                    <div className="pt-3 border-t border-white/20 dark:border-white/10 flex items-center justify-between">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">{formatPrice(b.totalPrice, b.currency as 'TZS')}</span>
                    </div>
                  </GlassCard>
                ))
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-4">
              {listings.length === 0 ? (
                <GlassCard padding="lg" className="text-center py-12">
                  <div className="text-5xl mb-3">⭐</div>
                  <p className="text-gray-600 dark:text-gray-400">
                    Add a listing first to start receiving verified guest reviews.
                  </p>
                </GlassCard>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {listings.map((l) => (
                    <GlassCard key={l.id} padding="md">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-bold text-gray-900 dark:text-white truncate">
                            {l.title}
                          </h3>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {getCategoryLabel(l.category)} · {l.district || l.city}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-bold shrink-0">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {l.averageRating ? l.averageRating.toFixed(1) : 'New'}
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                        <span>{l.reviewCount ?? 0} verified review(s)</span>
                        <Link
                          href={`/listing/${l.id}`}
                          className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          View & Reply →
                        </Link>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <GlassCard padding="lg">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                  Account, Security & Preferences
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Update your name, phone number, email, password, language, currency, and dark/light theme.
                </p>
                <Link href="/dashboard/settings">
                  <GlassButton variant="gradient" icon={<Settings className="w-4 h-4" />}>
                    Open Account Settings
                  </GlassButton>
                </Link>
              </GlassCard>

              <GlassCard padding="lg">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                  AI Co-Pilot & Social Marketing
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Configure automated WhatsApp/SMS/Email customer replies, photo quality audits, and scheduled social posters.
                </p>
                <Link href="/dashboard/owner/agent">
                  <GlassButton variant="gradient" icon={<Building2 className="w-4 h-4" />}>
                    Open AI Co-Pilot
                  </GlassButton>
                </Link>
              </GlassCard>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, gradient, small = false }: { icon: typeof Home; label: string; value: string | number; gradient: string; small?: boolean }) {
  return (
    <div className="rounded-3xl bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl border border-white/30 dark:border-white/10 shadow-lg p-4">
      <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-3`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`font-bold text-gray-900 dark:text-white ${small ? 'text-base' : 'text-2xl'} mt-0.5`}>{value}</p>
    </div>
  );
}