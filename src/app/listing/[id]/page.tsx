// src/app/listing/[id]/page.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  MapPin,
  Star,
  ChevronLeft,
  ChevronRight,
  Bed,
  Bath,
  Users,
  ShieldCheck,
  Phone,
  MessageSquare,
  Heart,
  Calendar,
  AlertCircle,
  ArrowLeft,
  Loader2,
  Check,
  Home,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { adaptListing, type BackendListing } from '@/lib/listingAdapter';
import { useAuthStore } from '@/store/authStore';
import { formatPrice, getCategoryLabel } from '@/utils/helpers';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';
import dynamic from 'next/dynamic';
import BookingModal from '@/components/booking/BookingModal'; // <--- Added import
import Building3DSelector, { type BuildingUnitItem } from '@/components/listing/Building3DSelector';

const PropertyMap = dynamic(() => import('@/components/map/PropertyMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-64 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
  ),
});

interface ListingResponse {
  listing: BackendListing;
}

interface ReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  ownerReply: string | null;
  isVerifiedStay?: boolean;
  createdAt: string;
  user: { id: string; name: string | null; avatarUrl: string | null };
}

interface ReviewsResponse {
  listing: {
    id: string;
    title: string;
    averageRating: number;
    reviewCount: number;
  };
  reviews: ReviewItem[];
}

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const listingId = params.id;

  const [activePhoto, setActivePhoto] = useState(0);
  const [isBookingOpen, setIsBookingOpen] = useState(false); // <--- Added state
  const [selectedUnit, setSelectedUnit] = useState<BuildingUnitItem | null>(null);

  const {
    data: listing,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['listing', listingId],
    queryFn: async () => {
      const res = await apiService.getListing(listingId);
      const payload = res.data as ListingResponse;
      return adaptListing(payload.listing);
    },
    enabled: Boolean(listingId),
    retry: false,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['listing-reviews', listingId],
    queryFn: async () => {
      const res = await apiService.getListingReviews(listingId, {
        page: 1,
        limit: 5,
      });
      return res.data as ReviewsResponse;
    },
    enabled: Boolean(listingId),
  });

  const { data: unitsData = [], refetch: refetchUnits } = useQuery<BuildingUnitItem[]>({
    queryKey: ['listing-units', listingId],
    queryFn: async () => {
      const res = await apiService.getListingUnits(listingId);
      return (res.data as { units?: BuildingUnitItem[] })?.units ?? [];
    },
    enabled: Boolean(listingId),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (isError || !listing) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <GlassCard padding="lg" className="max-w-md w-full text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Listing not found
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {(error as Error)?.message ??
              'This listing may have been removed or the link is invalid.'}
          </p>
          <Link href="/search">
            <GlassButton variant="gradient" size="lg" fullWidth>
              Browse other listings
            </GlassButton>
          </Link>
        </GlassCard>
      </div>
    );
  }

  const photos =
    listing.photos && listing.photos.length > 0
      ? listing.photos
      : listing.primaryPhoto
        ? [
            {
              id: 'primary',
              listingId: listing.id,
              photoUrl: listing.primaryPhoto,
              photoType: 'OTHER' as const,
              isPrimary: true,
              isPanorama: false,
            },
          ]
        : [];

  const currentPhoto = photos[activePhoto] ?? photos[0];

  const isOwnerOfListing =
    user &&
    (user.id === listing.ownerId || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');

  const amenitiesList = Object.entries(listing.amenities ?? {})
    .filter(([, v]) => v)
    .map(([k]) => k);

  const handleBook = () => {
    if (!user) {
      router.push(`/login?next=/listing/${listing.id}`);
      return;
    }
    if (isOwnerOfListing) {
      toast.error('You cannot book your own listing');
      return;
    }
    setIsBookingOpen(true); // <--- This opens the modal
  };

    const handleMessage = () => {
    if (!user) {
      router.push(`/login?next=/listing/${listing.id}`);
      return;
    }
    if (isOwnerOfListing) {
      toast.error("You can't message yourself");
      return;
    }
    // Send them to the messages page.
    // Note: In a perfect app, we would pre-select the owner's chat ID via URL.
    // We'll add that feature next! For now, it opens the inbox.
    router.push('/dashboard/messages');
    toast.success(`You can message ${listing.owner?.fullName} in the chat!`);
  };

  return (
    <div className="min-h-screen relative overflow-hidden py-6">
      <div className="blob w-96 h-96 bg-indigo-400 top-20 -left-20" />
      <div
        className="blob w-96 h-96 bg-purple-400 bottom-20 -right-20"
        style={{ animationDelay: '3s' }}
      />

      <div className="container-custom relative z-10 max-w-6xl px-4">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {photos.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative rounded-3xl overflow-hidden aspect-[16/10] bg-gray-100 dark:bg-gray-800"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={currentPhoto?.id}
                    src={currentPhoto?.photoUrl}
                    alt={listing.title}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="w-full h-full object-cover"
                  />
                </AnimatePresence>

                {photos.length > 1 && (
                  <>
                    <button
                      onClick={() =>
                        setActivePhoto((p) => (p - 1 + photos.length) % photos.length)
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 dark:bg-gray-900/90 backdrop-blur flex items-center justify-center shadow-lg hover:bg-white transition"
                      aria-label="Previous photo"
                    >
                      <ChevronLeft className="w-5 h-5 text-gray-900 dark:text-white" />
                    </button>
                    <button
                      onClick={() => setActivePhoto((p) => (p + 1) % photos.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 dark:bg-gray-900/90 backdrop-blur flex items-center justify-center shadow-lg hover:bg-white transition"
                      aria-label="Next photo"
                    >
                      <ChevronRight className="w-5 h-5 text-gray-900 dark:text-white" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/60 text-white text-xs font-medium">
                      {activePhoto + 1} / {photos.length}
                    </div>
                  </>
                )}
              </motion.div>
            )}

            <GlassCard padding="lg">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-2">
                    {getCategoryLabel(listing.category)}
                  </span>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                    {listing.title}
                  </h1>
                  <p className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 mt-2">
                    <MapPin className="w-4 h-4" />
                    {listing.city}
                    {listing.region ? `, ${listing.region}` : ''}
                    {listing.address ? ` · ${listing.address}` : ''}
                  </p>
                </div>
                {listing.isVerified && (
                  <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold shrink-0">
                    <ShieldCheck className="w-3 h-3" />
                    Verified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-gray-700 dark:text-gray-300 mt-3">
                {listing.averageRating !== undefined && listing.averageRating > 0 && (
                  <span className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <strong>{listing.averageRating.toFixed(1)}</strong>
                    <span className="text-gray-500">
                      ({listing.reviewCount ?? 0} reviews)
                    </span>
                  </span>
                )}
                {listing.amenities?.bedrooms && (
                  <span className="flex items-center gap-1">
                    <Bed className="w-4 h-4" />
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  Listed {new Date(listing.createdAt).toLocaleDateString()}
                </span>
              </div>
            </GlassCard>

            {(unitsData.length > 0 || isOwnerOfListing) &&
              ['HOTEL', 'LODGE', 'SELF_CONTAINED_ROOM'].includes(listing.category) && (
                <div id="room-selector">
                  <Building3DSelector
                    listingId={listing.id}
                    listingTitle={listing.title}
                    category={listing.category}
                    priceType={listing.priceType}
                    units={unitsData}
                    selectedUnitId={selectedUnit?.id}
                    canManage={Boolean(isOwnerOfListing)}
                    onSelectUnit={(unit) => setSelectedUnit(unit)}
                    onBookUnit={(unit) => {
                      setSelectedUnit(unit);
                      handleBook();
                    }}
                    onUnitsChanged={() => void refetchUnits()}
                  />
                </div>
              )}

            <GlassCard padding="lg">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">
                About this property
              </h2>
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line leading-relaxed">
                {listing.description}
              </p>
            </GlassCard>

            {amenitiesList.length > 0 && (
              <GlassCard padding="lg">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">
                  What this place offers
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {amenitiesList.map((a) => (
                    <div
                      key={a}
                      className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 capitalize"
                    >
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                      {a}
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}

            {listing.latitude && listing.longitude && (
              <GlassCard padding="lg">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">
                  Location
                </h2>
                <div className="rounded-2xl overflow-hidden h-72">
                  <PropertyMap
                    listings={[listing]}
                    selectedListing={listing.id}
                    onSelectListing={() => undefined}
                    userLocation={null}
                  />
                </div>
              </GlassCard>
            )}

            <GlassCard padding="lg">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Reviews
                </h2>
                {reviewsData?.listing.reviewCount ? (
                  <span className="text-sm text-gray-500">
                    {reviewsData.listing.reviewCount} total
                  </span>
                ) : null}
              </div>

              {!reviewsData || reviewsData.reviews.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  No reviews yet. Be the first to stay and review.
                </p>
              ) : (
                <div className="space-y-3">
                  {reviewsData.reviews.map((r) => (
                    <div
                      key={r.id}
                      className="p-4 rounded-2xl bg-white/50 dark:bg-gray-900/50 border border-white/30 dark:border-white/10"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                          {(r.user.name ?? 'G').charAt(0)}
                        </div>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          {r.user.name ?? 'Guest'}
                        </span>
                        <span className="text-yellow-500 text-xs">
                          {'★'.repeat(r.rating)}
                        </span>
                        {r.isVerifiedStay && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                            <ShieldCheck className="w-3 h-3" /> Verified Stay
                          </span>
                        )}
                      </div>
                      {r.comment && (
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          {r.comment}
                        </p>
                      )}
                      {r.ownerReply && (
                        <div className="mt-2 pl-3 border-l-2 border-indigo-400">
                          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            Owner reply
                          </p>
                          <p className="text-sm text-gray-700 dark:text-gray-300">
                            {r.ownerReply}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>

          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-4 space-y-4">
              <GlassCard padding="lg">
                <div className="mb-4">
                  <span className="text-3xl font-bold gradient-text">
                    {formatPrice(listing.priceTzs, 'TZS')}
                  </span>
                  <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">
                    {listing.priceType === 'PER_NIGHT'
                      ? '/ night'
                      : listing.priceType === 'PER_MONTH'
                        ? '/ month'
                        : ''}
                  </span>
                </div>

                {unitsData.length > 0 && (
                  <div className="mb-3 p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs space-y-1.5">
                    {selectedUnit ? (
                      <>
                        <p className="font-bold text-indigo-700 dark:text-indigo-300">
                          Selected: {selectedUnit.floorNumber === 0 ? 'Ground Floor' : `Floor ${selectedUnit.floorNumber}`} · Room {selectedUnit.unitNumber}
                        </p>
                        <p className="text-gray-600 dark:text-gray-400">
                          {selectedUnit.price.toLocaleString()} {selectedUnit.currency}
                        </p>
                      </>
                    ) : (
                      <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                        {unitsData.filter((u) => u.status === 'AVAILABLE').length} rooms available across floors
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('room-selector')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                      }
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {selectedUnit ? 'Change Floor / Room in 3D or Classic View →' : 'Choose Floor & Room (3D / Classic View) ↓'}
                    </button>
                  </div>
                )}

                <GlassButton
                  variant="gradient"
                  size="lg"
                  fullWidth
                  onClick={handleBook}
                  disabled={Boolean(isOwnerOfListing)}
                >
                  {isOwnerOfListing ? 'You own this listing' : 'Book Now'}
                </GlassButton>

                <button
                  onClick={handleMessage}
                  className="mt-2 w-full py-3 rounded-2xl font-semibold text-sm border border-white/30 dark:border-white/10 bg-white/60 dark:bg-gray-900/60 hover:bg-white transition flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Message Owner
                </button>

                <div className="mt-4 pt-4 border-t border-white/20 dark:border-white/10">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    Owner
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold">
                      {(listing.owner?.fullName ?? 'O').charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {listing.owner?.fullName ?? 'Owner'}
                      </p>
                      {listing.owner?.verificationStatus === 'VERIFIED' && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          Verified
                        </p>
                      )}
                    </div>
                  </div>
                  {listing.owner?.phoneNumber && (
                    <a
                      href={`tel:${listing.owner.phoneNumber}`}
                      className="mt-3 flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <Phone className="w-4 h-4" />
                      {listing.owner.phoneNumber}
                    </a>
                  )}
                </div>
              </GlassCard>

              <GlassCard padding="md" className="space-y-2">
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  NyumbaLink Buyer &amp; Guest Protection
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  • <strong>0% Dalali / Viewing Fee</strong> — deal directly with verified owners.
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  • <strong>Safe Payment Rule</strong> — inspect the property first or pay through NyumbaLink&apos;s verified checkout. Never send mobile money to unverified personal numbers.
                </p>
              </GlassCard>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal renders here at the bottom */}
      {isBookingOpen && (
        <BookingModal
          listingId={listing.id}
          listingTitle={listing.title}
          price={selectedUnit ? selectedUnit.price : listing.priceTzs}
          priceType={listing.priceType}
          maxGuests={listing.maxGuests}
          unitId={selectedUnit?.id}
          unitLabel={
            selectedUnit
              ? `${selectedUnit.floorNumber === 0 ? 'Ground Floor' : `Floor ${selectedUnit.floorNumber}`} · Room ${selectedUnit.unitNumber}`
              : undefined
          }
          units={unitsData}
          onSelectUnit={(unit) => setSelectedUnit(unit)}
          onClose={() => setIsBookingOpen(false)}
          onSuccess={() => {
            setIsBookingOpen(false);
            router.push('/dashboard/guest/bookings');
          }}
        />
      )}
    </div>
  );
}