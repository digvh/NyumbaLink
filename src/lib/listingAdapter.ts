// src/lib/listingAdapter.ts
import type { Listing, ListingCategory } from '@/types/listing';

/**
 * Backend listing shape (matches Prisma `Listing` model + photos + owner).
 */
export interface BackendListing {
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
  bedrooms?: number | null;
  bathrooms?: number | null;
  maxGuests?: number | null;
  isActive?: boolean;
  isVerified?: boolean;
  viewCount?: number;
  averageRating?: number;
  reviewCount?: number;
  distanceKm?: number;
  createdAt: string;
  updatedAt: string;
  photos?: Array<{
    id: string;
    url: string;
    publicId?: string | null;
    order?: number;
  }>;
  owner?: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
    phoneVerified?: boolean;
    phone?: string | null;
  } | null;
}

/**
 * Convert backend `priceUnit` ("night" | "month" | "sale" | anything else)
 * into the frontend `priceType` union.
 */
export const priceUnitToPriceType = (
  unit: string | undefined
): Listing['priceType'] => {
  if (!unit) return 'PER_NIGHT';
  const u = unit.toLowerCase();
  if (u.includes('month')) return 'PER_MONTH';
  if (u.includes('sale') || u.includes('sold')) return 'SALE';
  return 'PER_NIGHT';
};

/**
 * Inverse: frontend `priceType` → backend `priceUnit` string.
 */
export const priceTypeToPriceUnit = (
  type: Listing['priceType']
): 'night' | 'month' | 'sale' => {
  switch (type) {
    case 'PER_MONTH':
      return 'month';
    case 'SALE':
      return 'sale';
    default:
      return 'night';
  }
};

/**
 * Convert string[] amenities → Record<string, boolean> for the frontend shape.
 * Keys are lowercased so lookups like `amenities['wifi']` work.
 */
export const amenitiesArrayToRecord = (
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

/**
 * Convert Record<string, boolean> → string[] for sending to the backend.
 * Human-friendly labels: 'wifi' → 'WiFi', 'beach access' → 'Beach Access'.
 */
export const amenitiesRecordToArray = (
  rec: Record<string, boolean>
): string[] =>
  Object.entries(rec)
    .filter(([, v]) => v)
    .map(([k]) => k);

/**
 * Full backend → frontend adapter.
 */
export const adaptListing = (b: BackendListing): Listing => {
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
    hasElevator: Boolean(
      amenitiesRecord['elevator'] || amenitiesRecord['lift']
    ),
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
          phoneNumber: b.owner.phone ?? '',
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