'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flag, CheckCircle2, XCircle, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function AdminReportsPage() {
  const { user } = useAuthStore();
  const [reports, setReports] = useState<any[]>([]);
  const [status, setStatus] = useState('OPEN');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiService.adminListReports(status);
      setReports(res.data.reports ?? []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') void load();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, status]);

  const handleResolve = async (id: string, nextStatus: string, deactivateListing = false) => {
    try {
      await apiService.adminUpdateReport(id, { status: nextStatus, deactivateListing });
      toast.success(`Report marked ${nextStatus}`);
      void load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Flag className="w-6 h-6 text-rose-500" /> User Reports
          </h1>
          <p className="text-sm text-gray-500">
            Review flagged listings and take moderation action.
          </p>
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border bg-white dark:bg-gray-900 px-3 py-2 text-sm"
        >
          <option value="OPEN">Open</option>
          <option value="REVIEWING">Reviewing</option>
          <option value="RESOLVED">Resolved</option>
          <option value="DISMISSED">Dismissed</option>
          <option value="ALL">All</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
        </div>
      ) : reports.length === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-white dark:bg-gray-900 border text-sm text-gray-500">
          No reports in this queue.
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div
              key={r.id}
              className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">{r.reason}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800">
                  {r.status}
                </span>
              </div>
              {r.details && <p className="text-xs text-gray-600 dark:text-gray-400">{r.details}</p>}
              <p className="text-xs text-gray-500">
                Reported by: {r.reporter?.name || r.reporter?.phone}{' '}
                {r.listing && (
                  <>
                    • Listing:{' '}
                    <Link href={`/listing/${r.listing.id}`} className="text-indigo-600 underline">
                      {r.listing.title}
                    </Link>
                  </>
                )}
              </p>

              <div className="flex flex-wrap gap-2 pt-2">
                {r.listing && (
                  <button
                    onClick={() => handleResolve(r.id, 'RESOLVED', true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                  >
                    <EyeOff className="w-3.5 h-3.5" /> Hide Listing & Resolve
                  </button>
                )}
                <button
                  onClick={() => handleResolve(r.id, 'RESOLVED', false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                </button>
                <button
                  onClick={() => handleResolve(r.id, 'DISMISSED', false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" /> Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
