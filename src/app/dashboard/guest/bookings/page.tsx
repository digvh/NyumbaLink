// src/app/dashboard/guest/bookings/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  MapPin,
  Loader2,
  Clock,
  CheckCircle2,
  XCircle,
  CreditCard,
  Users, // <--- Added import here
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { apiService } from '@/lib/api';
import { formatPrice } from '@/utils/helpers';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';

interface GuestBooking {
  id: string;
  listingId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  currency: string;
  status: 'PENDING' | 'CONFIRMED' | 'PAID' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  listing: {
    id: string;
    title: string;
    city: string;
    region: string;
    photos: Array<{ url: string }>;
  };
  payment?: {
    id: string;
    status: string;
    provider: string;
  };
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const getStatusDetails = (status: string) => {
  switch (status) {
    case 'PENDING':
      return { color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', icon: Clock, label: 'Awaiting Owner' };
    case 'CONFIRMED':
      return { color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300', icon: CheckCircle2, label: 'Confirmed' };
    case 'PAID':
      return { color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', icon: CheckCircle2, label: 'Paid' };
    case 'COMPLETED':
      return { color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: CheckCircle2, label: 'Completed' };
    case 'CANCELLED':
      return { color: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300', icon: XCircle, label: 'Cancelled' };
    default:
      return { color: 'bg-gray-100 text-gray-700', icon: Clock, label: status };
  }
};

export default function GuestBookingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [payingId, setPayingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) router.replace('/login');
  }, [user, router]);

  const { data: bookings = [], isLoading } = useQuery<GuestBooking[]>({
    queryKey: ['guest-bookings'],
    queryFn: async () => {
      const res = await apiService.getMyBookings();
      return (res.data as { bookings: GuestBooking[] }).bookings;
    },
    enabled: Boolean(user),
  });

  const handlePay = async (bookingId: string) => {
    try {
      setPayingId(bookingId);
      await apiService.simulatePayment({ bookingId });
      toast.success('Payment successful! (Simulated M-Pesa)');
      await queryClient.invalidateQueries({ queryKey: ['guest-bookings'] });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Payment failed';
      toast.error(msg);
    } finally {
      setPayingId(null);
    }
  };

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Cancel this booking?')) return;
    try {
      await apiService.cancelBooking(bookingId);
      toast.success('Booking cancelled');
      queryClient.invalidateQueries({ queryKey: ['guest-bookings'] });
    } catch (e: unknown) {
      toast.error(
        (e as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Error cancelling'
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          My Bookings
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage your upcoming trips and payment receipts.
        </p>
      </motion.div>

      {bookings.length === 0 ? (
        <GlassCard padding="lg" className="text-center py-16">
          <div className="text-6xl mb-4">🧳</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            No bookings yet
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Ready for your next adventure? Find a place to stay.
          </p>
          <Link href="/search">
            <GlassButton variant="gradient" size="lg">
              Browse Properties
            </GlassButton>
          </Link>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {bookings.map((b, i) => {
            const status = getStatusDetails(b.status);
            const StatusIcon = status.icon;
            const photo = b.listing.photos?.[0]?.url;

            return (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <GlassCard padding="md">
                  <div className="flex flex-col sm:flex-row gap-5">
                    <div className="w-full sm:w-40 h-32 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 shrink-0 relative">
                      {photo ? (
                        <Image src={photo} alt={b.listing.title} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl">🏠</div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <Link href={`/listing/${b.listing.id}`} className="text-lg font-bold text-gray-900 dark:text-white hover:text-rose-500 transition truncate">
                            {b.listing.title}
                          </Link>
                          <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${status.color}`}>
                            <StatusIcon className="w-3 h-3" />
                            {status.label}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 flex items-center gap-1 mb-2">
                          <MapPin className="w-3.5 h-3.5" />
                          {b.listing.city}, {b.listing.region}
                        </p>

                        <div className="flex flex-wrap gap-4 text-sm text-gray-700 dark:text-gray-300">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            {formatDate(b.checkIn)} – {formatDate(b.checkOut)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4 text-gray-400" />
                            {b.guests} {b.guests === 1 ? 'guest' : 'guests'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-end sm:items-center justify-between gap-3 mt-4 pt-4 border-t border-white/20 dark:border-white/10">
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">Total Price</p>
                          <p className="font-bold text-indigo-600 dark:text-indigo-400 text-lg">
                            {formatPrice(b.totalPrice, b.currency as 'TZS')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {b.status === 'CONFIRMED' && (
                            <GlassButton
                              variant="gradient"
                              size="md"
                              icon={
                                payingId === b.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <CreditCard className="w-4 h-4" />
                                )
                              }
                              onClick={() => handlePay(b.id)}
                              disabled={payingId === b.id}
                            >
                              Pay Now (Simulated)
                            </GlassButton>
                          )}
                          {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                            <button
                              onClick={() => handleCancel(b.id)}
                              className="px-4 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 transition"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}