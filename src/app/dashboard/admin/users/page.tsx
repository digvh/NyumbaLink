'use client';

import { useEffect, useState } from 'react';
import { Users, Search, Shield, Ban, CheckCircle2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiService.adminListUsers({ q: q || undefined, role: roleFilter });
      setUsers(res.data.users ?? []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN') {
      void load();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.role, roleFilter]);

  const handleToggleActive = async (u: any) => {
    try {
      await apiService.adminUpdateUser(u.id, { isActive: !u.isActive });
      toast.success(u.isActive ? 'User deactivated' : 'User activated');
      void load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Update failed');
    }
  };

  const handleRoleChange = async (u: any, newRole: string) => {
    try {
      await apiService.adminUpdateUser(u.id, { role: newRole });
      toast.success(`Role updated to ${newRole}`);
      void load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Role update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6 text-indigo-600" /> User Management
        </h1>
        <p className="text-sm text-gray-500">
          Search users, manage roles, and activate or suspend accounts.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 rounded-xl border bg-white dark:bg-gray-900 px-3 py-2">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search name, email, or phone..."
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
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border bg-white dark:bg-gray-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Roles</option>
          <option value="GUEST">Guests</option>
          <option value="OWNER">Owners</option>
          <option value="ADMIN">Admins</option>
          <option value="SUPER_ADMIN">Super Admins</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
        </div>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-bold text-sm flex items-center gap-2">
                  {u.name || 'Unnamed User'}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {u.isActive ? 'Active' : 'Suspended'}
                  </span>
                </p>
                <p className="text-xs text-gray-500">
                  {u.phone || 'No phone'} • {u.email || 'No email'} • Listings: {u._count?.listings ?? 0} • Bookings:{' '}
                  {u._count?.bookings ?? 0} • Rides: {u._count?.ridesAsRider ?? 0}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={u.role}
                  disabled={u.role === 'SUPER_ADMIN' && currentUser?.role !== 'SUPER_ADMIN'}
                  onChange={(e) => handleRoleChange(u, e.target.value)}
                  className="rounded-xl border px-2.5 py-1.5 text-xs bg-transparent"
                >
                  <option value="GUEST">GUEST</option>
                  <option value="OWNER">OWNER</option>
                  <option value="ADMIN">ADMIN</option>
                  {currentUser?.role === 'SUPER_ADMIN' && (
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  )}
                </select>

                <button
                  onClick={() => handleToggleActive(u)}
                  disabled={u.id === currentUser?.id}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    u.isActive
                      ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                      : 'bg-emerald-600 text-white'
                  } disabled:opacity-40`}
                >
                  {u.isActive ? (
                    <>
                      <Ban className="w-3.5 h-3.5" /> Suspend
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Activate
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
