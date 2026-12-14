// src/app/search/page.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { Search, SlidersHorizontal, MapPin, LocateFixed, ChevronDown, Crosshair, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { TANZANIA_CITIES, findNearestCity, getCityByName } from '@/utils/cities';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import type { NearbyLandmarkPin } from '@/components/map/PropertyMap';
import { useSearchStore } from '@/store/searchStore';
import { useUIStore } from '@/store/uiStore';
import { acquireSmartPosition, type LocationSource } from '@/hooks/useSmartLocation';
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

const calcDistanceMeters = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

const QUICK_TANZANIA_SPOTS: Array<{ keys: string[]; label: string; lat: number; lng: number }> = [
  { keys: ['sekei', 'sekai'], label: 'Sekei, Arusha', lat: -3.3636, lng: 36.6953 },
  { keys: ['mount meru', 'mt meru'], label: 'Mount Meru Hotel, Sekei, Arusha', lat: -3.3642, lng: 36.6976 },
  { keys: ['njiro'], label: 'Njiro, Arusha', lat: -3.4017, lng: 36.7069 },
  { keys: ['sakina'], label: 'Sakina, Arusha', lat: -3.3568, lng: 36.6647 },
  { keys: ['clock tower'], label: 'Clock Tower, Arusha', lat: -3.3694, lng: 36.6946 },
];

export default function SearchPage() {
  const {
    location,
    locationSource,
    accuracyMeters,
    radius,
    maxPrice,
    minPrice,
    category,
    sortBy,
    currency,
    setLocation,
    setRadius,
    setMaxPrice,
    setCategory,
    toggleCurrency,
  } = useSearchStore();
  const { isBottomSheetOpen, toggleBottomSheet } = useUIStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedListing, setSelectedListing] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [areaLabel, setAreaLabel] = useState<string | null>(null);
  const [areaInput, setAreaInput] = useState('');
  const [findingArea, setFindingArea] = useState(false);
  const [pinLocationMode, setPinLocationMode] = useState(false);
  const [nearbyLandmarks, setNearbyLandmarks] = useState<NearbyLandmarkPin[]>([]);
  const [gpsPromptNeeded, setGpsPromptNeeded] = useState(false);
  const [gpsDetecting, setGpsDetecting] = useState(false);
  const activeGpsCancelRef = useRef<(() => void) | null>(null);

  const saveAndApplyLocation = (
    lat: number,
    lng: number,
    label?: string,
    source: LocationSource = 'manual',
    accuracy: number | null = null
  ) => {
    setLocation({ lat, lng }, { source, accuracyMeters: accuracy });
    const resolvedLabel = label ?? findNearestCity(lat, lng).name;
    setAreaLabel(resolvedLabel);
    if (source !== 'default') {
      setGpsPromptNeeded(false);
    }

    const shouldPersist =
      source === 'manual' ||
      source === 'pin' ||
      source === 'city' ||
      (source === 'gps' && (accuracy === null || accuracy <= 1500));

    if (shouldPersist && typeof window !== 'undefined') {
      localStorage.setItem(
        'nyumbalink_exact_location',
        JSON.stringify({ lat, lng, label: resolvedLabel })
      );
      localStorage.setItem(
        'nyumbalink_preferred_city',
        findNearestCity(lat, lng).name
      );
    }
  };

  const resolveLabelForCoords = async (
    lat: number,
    lng: number,
    source: LocationSource = 'pin',
    accuracy: number | null = null
  ) => {
    try {
      const res = await apiService.reverseGeocodeLocation(lat, lng);
      const d = res.data as { city?: string; region?: string };
      const label = [d.city, d.region].filter(Boolean).join(', ');
      if (label) {
        saveAndApplyLocation(lat, lng, label, source, accuracy);
        return;
      }
    } catch {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16`
        );
        if (res.ok) {
          const j = (await res.json()) as {
            address?: { suburb?: string; neighbourhood?: string; city?: string; town?: string };
          };
          const sub = j.address?.suburb || j.address?.neighbourhood || j.address?.town;
          const cty = j.address?.city;
          const label = [sub, cty].filter(Boolean).join(', ');
          if (label) {
            saveAndApplyLocation(lat, lng, label, source, accuracy);
            return;
          }
        }
      } catch {
        // ignore
      }
    }
    saveAndApplyLocation(lat, lng, undefined, source, accuracy);
  };

  useEffect(() => {
    if (location) return;

    const applySavedOrPromptDefault = () => {
      if (typeof window !== 'undefined') {
        const exactRaw = localStorage.getItem('nyumbalink_exact_location');
        if (exactRaw) {
          try {
            const parsed = JSON.parse(exactRaw) as { lat: number; lng: number; label?: string };
            if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
              setLocation({ lat: parsed.lat, lng: parsed.lng }, { source: 'saved', accuracyMeters: null });
              setAreaLabel(parsed.label ?? findNearestCity(parsed.lat, parsed.lng).name);
              return;
            }
          } catch {
            // ignore
          }
        }
        const savedCityName = localStorage.getItem('nyumbalink_preferred_city');
        if (savedCityName) {
          const savedCity = getCityByName(savedCityName);
          if (savedCity) {
            setLocation({ lat: savedCity.lat, lng: savedCity.lng }, { source: 'city', accuracyMeters: null });
            setAreaLabel(savedCity.name);
            return;
          }
        }
      }

      // Honest default view (never saved as user's real location, and no unreliable IP guess)
      setGpsPromptNeeded(true);
      setLocation({ lat: -6.7924, lng: 39.2083 }, { source: 'default', accuracyMeters: null });
      setAreaLabel('Dar es Salaam');
    };

    const cancel = acquireSmartPosition({
      onFix: (pos) => {
        void resolveLabelForCoords(pos.lat, pos.lng, 'gps', pos.accuracyMeters);
      },
      onError: () => {
        applySavedOrPromptDefault();
      },
    });

    return () => {
      cancel();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, setLocation]);

  // Load real nearby hotels/lodges (e.g. Mount Meru Hotel near Sekei) around current map location
  useEffect(() => {
    if (!location) return;
    let cancelled = false;

    const loadNearbyLandmarks = async () => {
      const pins: NearbyLandmarkPin[] = [];
      // Ensure well-known local anchors appear cleanly near Arusha/Sekei
      if (calcDistanceMeters(location.lat, location.lng, -3.3642, 36.6976) <= 8000) {
        pins.push({
          id: 'mt-meru-hotel',
          name: 'Mount Meru Hotel',
          kind: 'Hotel',
          lat: -3.3642,
          lng: 36.6976,
        });
      }

      try {
        const query = `[out:json][timeout:6];(node["tourism"~"hotel|guest_house|hostel|motel"](around:2500,${location.lat},${location.lng});way["tourism"~"hotel|guest_house|hostel|motel"](around:2500,${location.lat},${location.lng}););out center 18;`;
        const res = await fetch('https://overpass-api.de/api/interpreter', {
          method: 'POST',
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(5500),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            elements?: Array<{
              id: number;
              lat?: number;
              lon?: number;
              center?: { lat: number; lon: number };
              tags?: { name?: string; tourism?: string };
            }>;
          };
          for (const el of json.elements ?? []) {
            const name = el.tags?.name;
            const pLat = el.lat ?? el.center?.lat;
            const pLng = el.lon ?? el.center?.lon;
            if (name && pLat != null && pLng != null) {
              if (!pins.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
                pins.push({
                  id: String(el.id),
                  name,
                  kind: (el.tags?.tourism ?? 'hotel').replace(/_/g, ' '),
                  lat: pLat,
                  lng: pLng,
                });
              }
            }
          }
        }
      } catch {
        // graceful fallback with local anchors only
      }

      if (!cancelled) setNearbyLandmarks(pins.slice(0, 15));
    };

    void loadNearbyLandmarks();
    return () => {
      cancelled = true;
    };
  }, [location]);

  const activeCityName = areaLabel
    ? areaLabel
    : location
    ? findNearestCity(location.lat, location.lng).name
    : 'Dar es Salaam';

  const handleSelectCity = (cityName: string) => {
    const city = getCityByName(cityName);
    if (!city) return;
    saveAndApplyLocation(city.lat, city.lng, city.name, 'city', null);
  };

  const handleFindExactArea = async () => {
    const q = areaInput.trim();
    if (!q || q.length < 2) {
      toast.error('Type your neighborhood or hotel (e.g. Sekei, Arusha)');
      return;
    }
    const lower = q.toLowerCase();
    const quick = QUICK_TANZANIA_SPOTS.find((s) => s.keys.some((k) => lower.includes(k)));
    if (quick) {
      saveAndApplyLocation(quick.lat, quick.lng, quick.label, 'manual', null);
      setAreaInput('');
      toast.success(`Location pinned to ${quick.label}`);
      return;
    }

    try {
      setFindingArea(true);
      try {
        const res = await apiService.geocodeLocation(q);
        const d = res.data as { lat: number; lng: number; city?: string; displayName?: string };
        saveAndApplyLocation(d.lat, d.lng, d.city ?? q, 'manual', null);
        setAreaInput('');
        toast.success(`Location pinned to ${d.city ?? q}`);
        return;
      } catch {
        const nom = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=tz&q=${encodeURIComponent(
            `${q}, Tanzania`
          )}`
        );
        if (nom.ok) {
          const arr = (await nom.json()) as Array<{ lat: string; lon: string; display_name: string }>;
          if (arr[0]) {
            saveAndApplyLocation(parseFloat(arr[0].lat), parseFloat(arr[0].lon), q, 'manual', null);
            setAreaInput('');
            toast.success(`Location pinned to ${q}`);
            return;
          }
        }
      }
      toast.error('Could not find that street — try tapping "Pin on Map" and clicking your exact spot!');
    } finally {
      setFindingArea(false);
    }
  };

  const handleUseMyGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast.error('GPS is not supported on this device. Enter your street/area or pin on map.');
      return;
    }
    activeGpsCancelRef.current?.();
    setGpsDetecting(true);
    let notified = false;

    activeGpsCancelRef.current = acquireSmartPosition({
      onFix: (pos) => {
        void resolveLabelForCoords(pos.lat, pos.lng, 'gps', pos.accuracyMeters);
        if (pos.isFinal || !notified) {
          if (pos.isFinal) {
            setGpsDetecting(false);
            if (pos.accuracyMeters > 1000) {
              toast(
                `Approximate GPS (±${(pos.accuracyMeters / 1000).toFixed(1)} km) — type your street or pin map for exact spot.`
              );
            } else {
              toast.success('Updated to your exact GPS location!');
            }
          }
          notified = true;
        }
      },
      onError: (err) => {
        setGpsDetecting(false);
        const code = 'code' in err ? err.code : 0;
        if (code === 1) {
          setGpsPromptNeeded(true);
          toast.error(
            'Browser Location is blocked! Click the lock/tune icon left of the URL bar → Location → Allow, or enter your area (e.g. Sekei, Arusha).',
            { duration: 6000 }
          );
        } else {
          toast.error('Could not get GPS signal — try typing your area (e.g. Sekei, Arusha) or pinning the map.');
        }
      },
    });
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
    retry: 2,
    retryDelay: 2500,
    queryFn: async () => {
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
        if (radius < 500000) {
          params.radiusKm = Math.max(1, Math.round(radius / 1000));
        }
      }

      const res = await apiService.searchListings(params);
      const payload = res.data as
        | {
            listings?: BackendListing[];
            withinRadius?: boolean;
            radiusKm?: number | null;
            nearestDistanceKm?: number | null;
          }
        | undefined;
      const apiList = payload?.listings ?? [];

      return {
        listings: apiList.map(adaptListing),
        withinRadius: payload?.withinRadius ?? true,
        radiusKm: payload?.radiusKm ?? null,
        nearestDistanceKm: payload?.nearestDistanceKm ?? null,
      };
    },
  });

  const listings: Listing[] = data?.listings ?? [];
  const withinRadius = data?.withinRadius ?? true;
  const activeRadiusKm = data?.radiusKm ?? null;
  const nearestDistanceKm = data?.nearestDistanceKm ?? null;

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

            <div className="space-y-2 mb-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="relative flex items-center gap-1.5 text-gray-700 dark:text-gray-300 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="shrink-0">Location:</span>
                  <button
                    type="button"
                    onClick={() => setCityMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-white/10 rounded-lg px-2.5 py-1 font-semibold text-gray-900 dark:text-white shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition truncate max-w-[175px]"
                  >
                    <span className="truncate">{activeCityName}</span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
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
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setPinLocationMode((p) => !p);
                      if (!pinLocationMode) {
                        toast('Tap anywhere on the map to move your blue location dot');
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-medium transition ${
                      pinLocationMode
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                    title="Tap map to set exact location"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    {pinLocationMode ? 'Tap Map' : 'Pin'}
                  </button>
                  <button
                    type="button"
                    onClick={handleUseMyGps}
                    disabled={gpsDetecting}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-medium transition disabled:opacity-60"
                  >
                    <LocateFixed className={`w-3.5 h-3.5 ${gpsDetecting ? 'animate-spin' : ''}`} />
                    {gpsDetecting ? 'Locating...' : 'Use GPS'}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={areaInput}
                  onChange={(e) => setAreaInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleFindExactArea();
                    }
                  }}
                  placeholder="Exact street/ward (e.g. Sekei, Arusha)"
                  className="flex-1 rounded-lg px-2.5 py-1.5 text-xs bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <button
                  type="button"
                  onClick={() => void handleFindExactArea()}
                  disabled={findingArea}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-500 disabled:opacity-60"
                >
                  {findingArea ? '...' : 'Set Area'}
                </button>
              </div>

              {(gpsPromptNeeded ||
                (locationSource === 'gps' && accuracyMeters !== null && accuracyMeters > 1000)) && (
                <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/30 px-2.5 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    {gpsPromptNeeded
                      ? 'Location access is off. Pick your city, type your street, or tap Pin to see nearby stays.'
                      : `Approximate location (±${(accuracyMeters! / 1000).toFixed(1)} km). Type your street or tap Pin for exact nearby lodges.`}
                  </span>
                </div>
              )}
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
            <div className="flex items-center justify-between gap-1 mt-2.5">
              <span className="text-[11px] font-medium text-gray-600 dark:text-gray-400">
                Radius:
              </span>
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {[
                  { label: '2 km', meters: 2000 },
                  { label: '5 km', meters: 5000 },
                  { label: '10 km', meters: 10000 },
                  { label: '25 km', meters: 25000 },
                  { label: 'All TZ', meters: 500000 },
                ].map((opt) => (
                  <button
                    key={opt.meters}
                    type="button"
                    onClick={() => setRadius(opt.meters)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition ${
                      radius === opt.meters
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white/60 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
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
                {!withinRadius && activeRadiusKm && nearestDistanceKm !== null && (
                  <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/25 px-3.5 py-2.5 text-xs text-indigo-800 dark:text-indigo-200 flex items-center justify-between gap-2">
                    <span>
                      No registered properties within {activeRadiusKm} km — showing closest ({nearestDistanceKm} km away).
                    </span>
                    <button
                      type="button"
                      onClick={() => setRadius(500000)}
                      className="shrink-0 font-bold underline hover:opacity-80"
                    >
                      All TZ
                    </button>
                  </div>
                )}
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
            areaLabel={areaLabel ?? undefined}
            nearbyLandmarks={nearbyLandmarks}
            pinLocationMode={pinLocationMode}
            onPinUserLocation={(lat, lng) => {
              setPinLocationMode(false);
              void resolveLabelForCoords(lat, lng, 'pin', null);
              toast.success('Location updated on map!');
            }}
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