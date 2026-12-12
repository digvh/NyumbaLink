// src/app/search/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { Search, SlidersHorizontal, MapPin, LocateFixed, ChevronDown } from 'lucide-react';
import { TANZANIA_CITIES, findNearestCity, getCityByName } from '@/utils/cities';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useSearchStore } from '@/store/searchStore';
import { useUIStore } from '@/store/uiStore';
import { ListingCategory, type Listing } from '@/types/listing';
import Loading from '@/components/ui/Loading';
import GlassButton from '@/components/ui/GlassButton';
import GlassInput from '@/components/ui/GlassInput';
import GlassCard from '@/components/ui/GlassCard';

const PropertyMap = dynamic(() => import('@/components/map/PropertyMap'), {
  ssr: false,
  loading: () => <Loading text="Loading map..." />,
});

const ListingCard = dynamic(() => import('@/components/listing/ListingCard'), {
  loading: () => (
    <div className="animate-pulse bg-white/50 backdrop-blur-xl rounded-3xl h-64" />
  ),
});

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
  photos?: Array<{ id: string; url: string; publicId?: string | null; order?: number }>;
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

export default function SearchPage() {
  const {
    location,
    radius,
    maxPrice,
    minPrice,
    category,
    sortBy,
    currency,
    setLocation,
    setMaxPrice,
    setCategory,
    toggleCurrency,
  } = useSearchStore();
  const { isBottomSheetOpen, toggleBottomSheet } = useUIStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedListing, setSelectedListing] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  useEffect(() => {
    if (location) return;
    const savedCityName =
      typeof window !== 'undefined'
        ? localStorage.getItem('nyumbalink_preferred_city')
        : null;
    if (savedCityName) {
      const savedCity = getCityByName(savedCityName);
      if (savedCity) {
        setLocation({ lat: savedCity.lat, lng: savedCity.lng });
        return;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) =>
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          }),
        () => setLocation({ lat: -6.7924, lng: 39.2083 }),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setLocation({ lat: -6.7924, lng: 39.2083 });
    }
  }, [location, setLocation]);

  const activeCityName = location
    ? findNearestCity(location.lat, location.lng).name
    : 'Dar es Salaam';

  const handleSelectCity = (cityName: string) => {
    const city = getCityByName(cityName);
    if (!city) return;
    if (typeof window !== 'undefined') {
      localStorage.setItem('nyumbalink_preferred_city', city.name);
    }
    setLocation({ lat: city.lat, lng: city.lng });
  };

  const handleUseMyGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nearest = findNearestCity(
          position.coords.latitude,
          position.coords.longitude
        );
        if (typeof window !== 'undefined') {
          localStorage.setItem('nyumbalink_preferred_city', nearest.name);
        }
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      undefined,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [
      'listings',
      location?.lat,
      location?.lng,
      radius,
      maxPrice,
      minPrice,
      category,
      sortBy,
      searchQuery,
    ],
    enabled: Boolean(location),
    queryFn: async () => {
      try {
        const params: Record<string, unknown> = {
          limit: 50,
          sortBy: sortBy ?? 'newest',
        };
        if (category) params.category = category;
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;
        if (searchQuery.trim()) params.q = searchQuery.trim();
        if (location) {
          params.lat = location.lat;
          params.lng = location.lng;
        }

        const res = await apiService.searchListings(params);
        const payload = res.data as { listings?: BackendListing[] } | undefined;
        const apiList = payload?.listings ?? [];

        if (apiList.length > 0) {
          return { listings: apiList.map(adaptListing) };
        }
        throw new Error('empty');
      } catch {
        const { mockListings } = await import('@/data/mockListings');
        let list = [...mockListings];
        if (category) list = list.filter((l) => l.category === category);
        list = list.filter(
          (l) => l.priceTzs >= minPrice && l.priceTzs <= maxPrice
        );
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          list = list.filter(
            (l) =>
              l.title.toLowerCase().includes(q) ||
              l.city?.toLowerCase().includes(q) ||
              l.region.toLowerCase().includes(q)
          );
        }
        if (sortBy === 'price_asc')
          list.sort((a, b) => a.priceTzs - b.priceTzs);
        else if (sortBy === 'price_desc')
          list.sort((a, b) => b.priceTzs - a.priceTzs);
        else if (sortBy === 'rating')
          list.sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0));
        else if (sortBy === 'distance')
          list.sort(
            (a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0)
          );
        return { listings: list };
      }
    },
  });

  const listings: Listing[] = data?.listings ?? [];

  const categories = [
    { value: null, label: 'All', icon: '🏠' },
    { value: 'HOTEL', label: 'Hotels', icon: '🏨' },
    { value: 'LODGE', label: 'Lodges', icon: '🏡' },
    { value: 'SELF_CONTAINED_ROOM', label: 'Rooms', icon: '🚪' },
    { value: 'BAR', label: 'Bars', icon: '🍺' },
    { value: 'RESTAURANT', label: 'Restaurants', icon: '🍽️' },
    { value: 'LAND', label: 'Land', icon: '🌍' },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="blob w-96 h-96 bg-indigo-400 top-20 -left-20" />
      <div
        className="blob w-96 h-96 bg-purple-400 bottom-20 -right-20"
        style={{ animationDelay: '3s' }}
      />

      <div className="flex h-screen relative z-10">
        <motion.div
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className={`w-full md:w-[480px] glass-sidebar flex flex-col ${
            isBottomSheetOpen ? 'block' : 'hidden md:flex'
          }`}
        >
          <div className="p-5 border-b border-white/20 dark:border-white/10">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex-1">
                <GlassInput
                  type="text"
                  placeholder="Search title, city, or region..."
                  icon={<Search className="w-5 h-5" />}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <GlassButton
                variant="glass"
                size="md"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                icon={<SlidersHorizontal className="w-4 h-4" />}
              >
                Filters
              </GlassButton>
              <GlassButton variant="gradient" size="md" onClick={toggleCurrency}>
                {currency}
              </GlassButton>
            </div>

            <div className="flex items-center justify-between gap-2 mb-3 text-xs">
              <div className="relative flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <span>Location:</span>
                <button
                  type="button"
                  onClick={() => setCityMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-white/10 rounded-lg px-2.5 py-1 font-semibold text-gray-900 dark:text-white shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                >
                  <span>{activeCityName}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>
                {cityMenuOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-44 rounded-xl bg-white dark:bg-gray-900 shadow-2xl border border-gray-200 dark:border-white/10 py-1 z-50">
                    {TANZANIA_CITIES.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          handleSelectCity(c.name);
                          setCityMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-xs font-medium transition ${
                          c.name === activeCityName
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold'
                            : 'text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleUseMyGps}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-medium transition"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                Use GPS
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {categories.map((cat) => (
                <motion.button
                  key={cat.label}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCategory(cat.value as ListingCategory | null)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-300 flex items-center gap-2 ${
                    category === cat.value
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-purple-500/30'
                      : 'bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl text-gray-700 dark:text-gray-300 border border-white/30 dark:border-white/10 hover:bg-white/80'
                  }`}
                >
                  <span>{cat.icon}</span>
                  {cat.label}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="px-5 py-3 border-b border-white/20 dark:border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                Price Range
              </span>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {maxPrice.toLocaleString()} TZS max
              </span>
            </div>
            <input
              type="range"
              min={50000}
              max={10000000}
              step={50000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full h-2 bg-white/40 dark:bg-gray-700/40 rounded-full appearance-none cursor-pointer accent-indigo-500"
            />
          </div>

          <div className="px-5 py-3 bg-white/40 dark:bg-gray-900/40 backdrop-blur-xl border-b border-white/20 dark:border-white/10">
            <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse" />
                  Searching...
                </span>
              ) : (
                <>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                    {listings.length}
                  </span>{' '}
                  properties found
                </>
              )}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {isLoading ? (
              <div className="flex justify-center items-center h-full">
                <Loading text="Finding properties..." />
              </div>
            ) : error ? (
              <GlassCard className="text-center py-8">
                <p className="text-red-500 mb-4">Failed to load properties</p>
                <GlassButton onClick={() => refetch()}>Retry</GlassButton>
              </GlassCard>
            ) : listings.length === 0 ? (
              <GlassCard className="text-center py-12">
                <div className="text-6xl mb-4">🏠</div>
                <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                  No listings found
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Try widening your search radius or clearing some filters.
                </p>
                <GlassButton
                  onClick={() => setCategory(null)}
                  variant="gradient"
                >
                  Clear Filters
                </GlassButton>
              </GlassCard>
            ) : (
              <div className="space-y-4">
                {listings.map((listing, index) => (
                  <motion.div
                    key={listing.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <ListingCard
                      listing={listing}
                      isSelected={selectedListing === listing.id}
                      onClick={() => setSelectedListing(listing.id)}
                    />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        <div className="flex-1 relative">
          <PropertyMap
            listings={listings}
            selectedListing={selectedListing}
            onSelectListing={setSelectedListing}
            userLocation={location ?? null}
          />

          <button
            onClick={toggleBottomSheet}
            className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold shadow-2xl shadow-purple-500/50 z-10"
          >
            {isBottomSheetOpen ? 'Show Map' : 'Show List'}
          </button>
        </div>
      </div>
    </div>
  );
}