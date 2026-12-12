'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Search, ShieldCheck, Eye, EyeOff, Trash2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function AdminListingsPage() {
  const { user } = useAuthStore();
  const [listings, setListings] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiService.adminListListings({ q: q || undefined, status });
      setListings(res.data.listings ?? []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') void load();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, status]);

  const handleModerate = async (id: string, data: { isActive?: boolean; isVerified?: boolean }) => {
    try {
      await apiService.adminModerateListing(id, data);
      toast.success('Listing updated');
      void load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Update failed');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Permanently delete this listing?')) return;
    try {
      await apiService.adminDeleteListing(id);
      toast.success('Listing deleted');
      void load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Building2 className="w-6 h-6 text-indigo-600" /> Listings Moderation
        </h1>
        <p className="text-sm text-gray-500">
          Verify properties, hide/unpublish suspicious listings, or inspect 3D room inventory.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 rounded-xl border bg-white dark:bg-gray-900 px-3 py-2">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search title, city, or region..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void load()}
            className="flex-1 text-sm bg-transparent outline-none"
          />
          <button
            onClick={() => void load()}
            className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
          >
            Search
          </button>
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border bg-white dark:bg-gray-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Listings</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Hidden / Inactive</option>
          <option value="UNVERIFIED">Unverified</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((l) => (
            <div
              key={l.id}
              className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                {l.photos?.[0]?.url && (
                  <img
                    src={l.photos[0].url}
                    alt={l.title}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <Link
                    href={`/listing/${l.id}`}
                    className="font-bold text-sm hover:underline truncate block"
                  >
                    {l.title}
                  </Link>
                  <p className="text-xs text-gray-500">
                    {l.category} • {l.city}, {l.region} • {l.price.toLocaleString()} {l.currency}
                  </p>
                  <p className="text-xs text-gray-400">
                    Owner: {l.owner?.name || l.owner?.phone} • 3D Rooms: {l._count?.units ?? 0} • Bookings:{' '}
                    {l._count?.bookings ?? 0}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleModerate(l.id, { isVerified: !l.isVerified })}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    l.isVerified
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {l.isVerified ? 'Verified' : 'Verify'}
                </button>

                <button
                  onClick={() => handleModerate(l.id, { isActive: !l.isActive })}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    l.isActive
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {l.isActive ? (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Active
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hidden
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleDelete(l.id)}
                  className="p-2 rounded-xl bg-rose-100 text-rose-700 hover:bg-rose-200"
                  aria-label="Delete listing"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
