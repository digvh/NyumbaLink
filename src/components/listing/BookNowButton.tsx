// src/components/listing/BookNowButton.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useBookingStore } from '@/store/bookingStore';
import toast from 'react-hot-toast';
import { Calendar } from 'lucide-react';
import GlassButton from '@/components/ui/GlassButton';
import BookingModal from '@/components/booking/BookingModal';
import type { Listing } from '@/types/listing';

interface BookNowButtonProps {
  listing: Listing;
  variant?: 'gradient' | 'glass' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  className?: string;
}

export default function BookNowButton({
  listing,
  variant = 'gradient',
  size = 'md',
  fullWidth = false,
  className = '',
}: BookNowButtonProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { user } = useAuthStore();

  const handleClick = () => {
    if (!user) {
      router.push(`/login?next=/listing/${listing.id}`);
      return;
    }
    if (user.id === listing.ownerId) {
      toast.error('You cannot book your own listing');
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <GlassButton
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        className={className}
        onClick={handleClick}
        icon={<Calendar className="w-4 h-4" />}
      >
        Book Now
      </GlassButton>

      {open && (
        <BookingModal
          listingId={listing.id}
          listingTitle={listing.title}
          price={listing.priceTzs}
          priceType={listing.priceType}
          maxGuests={listing.maxGuests}
          onClose={() => setOpen(false)}
          onSuccess={() => {
            setOpen(false);
            router.push('/dashboard/guest/bookings');
          }}
        />
      )}
    </>
  );
}