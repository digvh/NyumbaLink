'use client';

import { useEffect, useState } from 'react';
import { DollarSign, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function AdminRevenuePage() {
  const { user } = useAuthStore();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') {
      apiService
        .adminGetRevenue()
        .then((res) => setData(res.data))
        .catch((err) =>
          toast.error(err?.response?.data?.message || 'Failed to load revenue')
        )
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user?.role]);

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  const s = data?.summary ?? {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <DollarSign className="w-6 h-6 text-amber-500" /> Bookings & Rides Revenue
        </h1>
        <p className="text-sm text-gray-500">
          Platform revenue across property bookings and NyumbaRide trips.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Booking Gross', value: `${(s.bookingGrossTzs ?? 0).toLocaleString()} TZS` },
          {
            label: `Booking Commission (${s.bookingCommissionRate ?? 10}%)`,
            value: `${(s.bookingCommissionTzs ?? 0).toLocaleString()} TZS`,
          },
          { label: 'NyumbaRide Gross', value: `${(s.rideGrossTzs ?? 0).toLocaleString()} TZS` },
          {
            label: 'Total Platform Revenue',
            value: `${(s.totalPlatformRevenueTzs ?? 0).toLocaleString()} TZS`,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10"
          >
            <p className="text-xs text-gray-500">{card.label}</p>
            <p className="text-lg font-bold mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border space-y-3">
          <h2 className="font-bold">Recent Property Bookings</h2>
          {(data?.recentBookings ?? []).length === 0 ? (
            <p className="text-xs text-gray-500">No bookings yet.</p>
          ) : (
            data.recentBookings.map((b: any) => (
              <div
                key={b.id}
                className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-xs flex justify-between"
              >
                <div>
                  <p className="font-bold">{b.listing?.title}</p>
                  <p className="text-gray-500">
                    Guest: {b.guest?.name || b.guest?.phone} {b.unitLabel ? `• ${b.unitLabel}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{b.totalPrice.toLocaleString()} TZS</p>
                  <p className="text-indigo-600">{b.status}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border space-y-3">
          <h2 className="font-bold">Recent NyumbaRide Trips</h2>
          {(data?.recentRides ?? []).length === 0 ? (
            <p className="text-xs text-gray-500">No rides yet.</p>
          ) : (
            data.recentRides.map((r: any) => (
              <div
                key={r.id}
                className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-xs flex justify-between"
              >
                <div>
                  <p className="font-bold">
                    {r.vehicleType?.name} • {r.pickupAddress} → {r.dropoffAddress}
                  </p>
                  <p className="text-gray-500">
                    Rider: {r.rider?.name} • Driver: {r.driverUser?.name || 'Unassigned'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">
                    {(r.finalFare ?? r.estimatedFare).toLocaleString()} TZS
                  </p>
                  <p className="text-emerald-600">{r.status}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
