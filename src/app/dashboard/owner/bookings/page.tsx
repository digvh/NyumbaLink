// src/app/dashboard/owner/bookings/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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
  Check,
  Phone,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { apiService } from '@/lib/api';
import { formatPrice } from '@/utils/helpers';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';

interface OwnerBooking {
  id: string;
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
  };
  guest: {
    id: string;
    name: string;
    phone: string;
    avatarUrl: string | null;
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
      return { color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', icon: Clock, label: 'Needs Confirmation' };
    case 'CONFIRMED':
      return { color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300', icon: CheckCircle2, label: 'Awaiting Payment' };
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

export default function OwnerBookingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [actioningId, setActioningId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) router.replace('/login');
  }, [user, router]);

  const { data: bookings = [], isLoading } = useQuery<OwnerBooking[]>({
    queryKey: ['owner-bookings'],
    queryFn: async () => {
      const res = await apiService.getOwnerBookings();
      return (res.data as { bookings: OwnerBooking[] }).bookings;
    },
    enabled: Boolean(user),
  });

  const handleAction = async (bookingId: string, action: 'confirm' | 'complete') => {
    try {
      setActioningId(bookingId);
      if (action === 'confirm') {
        await apiService.confirmBooking(bookingId);
        toast.success('Booking confirmed. Guest can now pay.');
      } else {
        await apiService.completeBooking(bookingId);
        toast.success('Stay marked as completed.');
      }
      await queryClient.invalidateQueries({ queryKey: ['owner-bookings'] });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? `Failed to ${action} booking`;
      toast.error(msg);
    } finally {
      setActioningId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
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
          Booking Requests
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Confirm guest bookings and manage your calendar.
        </p>
      </motion.div>

      {bookings.length === 0 ? (
        <GlassCard padding="lg" className="text-center py-16">
          <div className="text-6xl mb-4">📅</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            No bookings yet
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            When guests request your properties, they will appear here.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {bookings.map((b, i) => {
            const status = getStatusDetails(b.status);
            const StatusIcon = status.icon;

            return (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <GlassCard padding="md">
                  <div className="flex flex-col sm:flex-row gap-5">
                    <div className="w-full sm:w-48 shrink-0 flex flex-row sm:flex-col items-center sm:items-start gap-3 p-3 rounded-2xl bg-white/40 dark:bg-gray-900/40 border border-white/20 dark:border-white/5">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg shrink-0">
                        {b.guest.name?.charAt(0) ?? 'G'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                          {b.guest.name || 'Guest'}
                        </p>
                        {b.guest.phone && (
                          <a href={`tel:${b.guest.phone}`} className="text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1 hover:underline mt-1">
                            <Phone className="w-3 h-3" /> {b.guest.phone}
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <Link href={`/listing/${b.listing.id}`} className="text-base font-bold text-gray-900 dark:text-white hover:text-indigo-500 transition truncate">
                            {b.listing.title}
                          </Link>
                          <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${status.color}`}>
                            <StatusIcon className="w-3 h-3" />
                            {status.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 flex items-center gap-1 mb-3">
                          <MapPin className="w-3 h-3" />
                          {b.listing.city}
                        </p>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3 text-sm text-gray-700 dark:text-gray-300">
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase">Check-in</p>
                            <p className="font-medium flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              {formatDate(b.checkIn)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase">Check-out</p>
                            <p className="font-medium flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              {formatDate(b.checkOut)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase">Guests</p>
                            <p className="font-medium flex items-center gap-1">
                              <User className="w-3.5 h-3.5 text-gray-400" />
                              {b.guests}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-end sm:items-center justify-between gap-3 pt-3 border-t border-white/20 dark:border-white/10">
                        <div>
                          <p className="text-[10px] text-gray-500 uppercase mb-0.5">Total</p>
                          <p className="font-bold text-indigo-600 dark:text-indigo-400 text-lg">
                            {formatPrice(b.totalPrice, b.currency as 'TZS')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {b.status === 'PENDING' && (
                            <GlassButton
                              variant="gradient"
                              size="md"
                              icon={
                                actioningId === b.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Check className="w-4 h-4" />
                                )
                              }
                              onClick={() => handleAction(b.id, 'confirm')}
                              disabled={actioningId === b.id}
                            >
                              Confirm
                            </GlassButton>
                          )}
                          {b.status === 'PAID' && (
                            <GlassButton
                              variant="glass"
                              size="md"
                              icon={
                                actioningId === b.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4" />
                                )
                              }
                              onClick={() => handleAction(b.id, 'complete')}
                              disabled={actioningId === b.id}
                            >
                              Complete Stay
                            </GlassButton>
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