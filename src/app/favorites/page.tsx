// src/app/favorites/page.tsx
'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Heart, Trash2 } from 'lucide-react';
import { useFavoritesStore } from '@/store/favoritesStore';
import { apiService } from '@/lib/api';
import { mockListings } from '@/data/mockListings';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';
import Loading from '@/components/ui/Loading';
import ListingCard from '@/components/listing/ListingCard';
import type { Listing } from '@/types/listing';
import { ListingCategory } from '@/types/listing';

// ------------------------------------------------------------------
// Shape adapter: backend listing → frontend `Listing`
// (mirrors the one in /search so favorites can show live data
//  once we build the backend /favorites endpoint)
// ------------------------------------------------------------------
interface BackendListing {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: ListingCategory;
  price: number | string;
  currency?: string;
  priceUnit?: string;
  region: string;
  city: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  amenities?: string[];
  isActive?: boolean;
  isVerified?: boolean;
  viewCount?: number;
  averageRating?: number;
  reviewCount?: number;
  distanceKm?: number;
  createdAt: string;
  updatedAt: string;
  photos?: Array<{ id: string; url: string }>;
  owner?: { id: string; name: string | null; avatarUrl: string | null } | null;
}

const priceUnitToPriceType = (unit: string | undefined): Listing['priceType'] => {
  if (!unit) return 'PER_NIGHT';
  const u = unit.toLowerCase();
  if (u.includes('month')) return 'PER_MONTH';
  if (u.includes('sale') || u.includes('sold')) return 'SALE';
  return 'PER_NIGHT';
};

const amenitiesArrayToRecord = (
  list: string[] | undefined
): Record<string, boolean> => {
  const rec: Record<string, boolean> = {};
  if (!list) return rec;
  for (const raw of list) {
    const key = raw.trim().toLowerCase();
    if (key) rec[key] = true;
  }
  return rec;
};

const adaptListing = (b: BackendListing): Listing => {
  const price = typeof b.price === 'number' ? b.price : Number(b.price ?? 0);
  const amenitiesRecord = amenitiesArrayToRecord(b.amenities);

  return {
    id: b.id,
    title: b.title,
    description: b.description,
    category: b.category,
    priceType: priceUnitToPriceType(b.priceUnit),
    priceTzs: Number.isFinite(price) ? price : 0,
    latitude: b.latitude ?? 0,
    longitude: b.longitude ?? 0,
    address: b.address ?? '',
    district: b.city ?? '',
    region: b.region,
    city: b.city,
    floorLevel: undefined,
    totalFloors: undefined,
    hasElevator: Boolean(amenitiesRecord['elevator'] || amenitiesRecord['lift']),
    viewType: 'NONE',
    amenities: amenitiesRecord,
    status: b.isActive === false ? 'INACTIVE' : 'ACTIVE',
    viewsCount: b.viewCount ?? 0,
    featured: false,
    isVerified: Boolean(b.isVerified),
    ownerId: b.ownerId,
    owner: b.owner
      ? {
          fullName: b.owner.name ?? 'Owner',
          verificationStatus: 'VERIFIED',
          phoneNumber: '',
        }
      : undefined,
    photos: (b.photos ?? []).map((p, i) => ({
      id: p.id,
      listingId: b.id,
      photoUrl: p.url,
      photoType: 'OTHER',
      isPrimary: i === 0,
      isPanorama: false,
    })),
    primaryPhoto: b.photos?.[0]?.url,
    distanceMeters:
      typeof b.distanceKm === 'number' ? b.distanceKm * 1000 : undefined,
    averageRating: b.averageRating ?? 0,
    reviewCount: b.reviewCount ?? 0,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  };
};

export default function FavoritesPage() {
  const { favoriteIds, clearFavorites } = useFavoritesStore();

  const { data: listings = [], isLoading } = useQuery<Listing[]>({
    queryKey: ['favorites', favoriteIds.join(',')],
    queryFn: async () => {
      if (favoriteIds.length === 0) return [];

      const found: Listing[] = [];
      const missing: string[] = [];

      // 1. Try the live API first — one fetch per favorite.
      //    Backend /favorites endpoint doesn't exist yet, so this will
      //    naturally fall through to mock data when it 404s.
      for (const id of favoriteIds) {
        try {
          const res = await apiService.getListing(id);
          const payload = res.data as
            | { listing?: BackendListing }
            | BackendListing
            | undefined;
          const backendListing = (
            payload && 'listing' in payload ? payload.listing : payload
          ) as BackendListing | undefined;

          if (backendListing && backendListing.id) {
            found.push(adaptListing(backendListing));
            continue;
          }
          missing.push(id);
        } catch {
          missing.push(id);
        }
      }

      // 2. Fall back to mock listings for the ones the API couldn't serve.
      if (missing.length > 0) {
        const fromMock = mockListings.filter((l) => missing.includes(l.id));
        found.push(...fromMock);
      }

      return found;
    },
    enabled: true,
  });

  return (
    <div className="min-h-screen relative overflow-hidden py-16">
      <div className="blob w-96 h-96 bg-rose-400 top-20 -left-20" />
      <div
        className="blob w-96 h-96 bg-pink-400 bottom-20 -right-20"
        style={{ animationDelay: '3s' }}
      />

      <div className="container-custom relative z-10 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8 flex-wrap gap-4"
        >
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <Heart className="w-8 h-8 text-rose-500 fill-rose-500" />
              Saved Homes
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              {favoriteIds.length}{' '}
              {favoriteIds.length === 1 ? 'property' : 'properties'} saved
            </p>
          </div>
          {favoriteIds.length > 0 && (
            <GlassButton
              variant="outline"
              size="sm"
              icon={<Trash2 className="w-4 h-4" />}
              onClick={clearFavorites}
            >
              Clear all
            </GlassButton>
          )}
        </motion.div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loading text="Loading favorites..." size="lg" />
          </div>
        ) : listings.length === 0 ? (
          <GlassCard padding="lg" className="text-center py-16">
            <div className="text-6xl mb-4">💗</div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
              No saved properties yet
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Tap the heart on any listing to save it here.
            </p>
            <Link href="/search">
              <GlassButton variant="gradient" size="lg">
                Browse Properties
              </GlassButton>
            </Link>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {listings.map((listing, i) => (
              <motion.div
                key={listing.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <ListingCard listing={listing} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}