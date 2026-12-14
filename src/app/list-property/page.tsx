// src/app/list-property/page.tsx
'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusCircle,
  Home,
  MapPin,
  Coins,
  ChevronRight,
  Upload,
  X,
  Loader2,
  Check,
  ShieldAlert,
  Crosshair,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { apiService } from '@/lib/api';
import {
  adaptListing,
  priceTypeToPriceUnit,
  type BackendListing,
} from '@/lib/listingAdapter';
import type { ListingCategory, PriceType } from '@/types/listing';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';
import GlassInput from '@/components/ui/GlassInput';

// ------------------------------------------------------------------
// Constants
// ------------------------------------------------------------------

const LocationPickerMap = dynamic(
  () => import('@/components/map/LocationPickerMap'),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 rounded-2xl bg-gray-100 dark:bg-gray-800/60 flex items-center justify-center text-xs text-gray-500">
        Loading map picker...
      </div>
    ),
  }
);

const TANZANIA_REGIONS = [
  'Dar es Salaam',
  'Arusha',
  'Mwanza',
  'Dodoma',
  'Zanzibar',
  'Kilimanjaro',
  'Tanga',
  'Mbeya',
  'Morogoro',
  'Pemba',
  'Iringa',
  'Manyara',
  'Mara',
  'Kagera',
  'Kigoma',
  'Tabora',
  'Shinyanga',
  'Pwani',
];

const CATEGORIES: { value: ListingCategory; label: string }[] = [
  { value: 'HOTEL', label: 'Hotel' },
  { value: 'LODGE', label: 'Lodge' },
  { value: 'SELF_CONTAINED_ROOM', label: 'Self-Contained Room' },
  { value: 'RESTAURANT', label: 'Restaurant' },
  { value: 'BAR', label: 'Bar' },
  { value: 'LAND', label: 'Land for Sale' },
];

const PRICE_UNITS: { value: PriceType; label: string }[] = [
  { value: 'PER_NIGHT', label: 'Per Night' },
  { value: 'PER_MONTH', label: 'Per Month' },
  { value: 'SALE', label: 'For Sale' },
];

const AMENITIES = [
  'WiFi',
  'Parking',
  'Water',
  'Security',
  'Kitchen',
  'AC',
  'Gym',
  'Pool',
  'Restaurant',
  'Bar',
  'Breakfast',
  'Beach Access',
  'Mountain View',
  'Sea View',
  'Garden',
  'Elevator',
  'TV',
  'Washing Machine',
  'Game Drives',
  'LUKU Independent',
  'LUKU Shared',
  '24/7 Water',
  'Borehole Tank',
  'Fenced Compound',
  'Zero Viewing Fee',
  'Hati Miliki (Title Deed)',
  'Offer Letter',
  'Sale Agreement',
  'Surveyed Plot',
  'Road Access',
  'Electricity Nearby',
  'Water Nearby',
];

const ROOM_LIKE_CATEGORIES: ListingCategory[] = [
  'HOTEL',
  'LODGE',
  'SELF_CONTAINED_ROOM',
];

const SUGGESTED_UNIT: Record<ListingCategory, PriceType> = {
  HOTEL: 'PER_NIGHT',
  LODGE: 'PER_NIGHT',
  SELF_CONTAINED_ROOM: 'PER_MONTH',
  RESTAURANT: 'PER_MONTH',
  BAR: 'PER_MONTH',
  LAND: 'SALE',
};

// ------------------------------------------------------------------
// Form schema (Step 1) — NO coerce, so input type = output type
// ------------------------------------------------------------------

const detailsSchema = z.object({
  title: z.string().trim().min(5, 'At least 5 characters').max(150),
  description: z.string().trim().min(20, 'At least 20 characters').max(5000),
  category: z.enum([
    'HOTEL',
    'LODGE',
    'SELF_CONTAINED_ROOM',
    'RESTAURANT',
    'BAR',
    'LAND',
  ]),
  priceType: z.enum(['PER_NIGHT', 'PER_MONTH', 'SALE']),
    priceTzs: z.number().positive('Price must be greater than 0'),
  region: z.string().trim().min(2, 'Region is required'),
  city: z.string().trim().min(2, 'City is required'),
  address: z.string().trim().max(255).optional(),
  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90')
    .optional(),
  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180')
    .optional(),
  bedrooms: z.number().int().min(0).max(50).optional(),
  bathrooms: z.number().int().min(0).max(50).optional(),
  maxGuests: z.number().int().min(1).max(200).optional(),
});

type DetailsFormData = z.infer<typeof detailsSchema>;

type Step = 'details' | 'photos';

const selectClass =
  'w-full px-4 py-3.5 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl border border-white/30 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white outline-none transition-all duration-300 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/20';

/**
 * `setValueAs` helper for optional numeric inputs.
 * Empty string → undefined (skips validation). Otherwise → finite number or undefined.
 */
const toOptionalNumber = (v: unknown): number | undefined => {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

// ------------------------------------------------------------------
// Component
// ------------------------------------------------------------------

export default function ListPropertyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      }
    >
      <ListPropertyContent />
    </Suspense>
  );
}

function ListPropertyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const isEditMode = Boolean(editId);

  const { user, isAuthenticated } = useAuthStore();
  const [step, setStep] = useState<Step>('details');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingExisting, setIsFetchingExisting] = useState(isEditMode);
  const [createdListingId, setCreatedListingId] = useState<string | null>(
    editId ?? null
  );
  const [existingPhotos, setExistingPhotos] = useState<
    { id: string; url: string }[]
  >([]);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [qualityWarnings, setQualityWarnings] = useState<Record<string, string>>({});
  const [locatingGps, setLocatingGps] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [showRawCoords, setShowRawCoords] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<DetailsFormData>({
    resolver: zodResolver(detailsSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'HOTEL',
      priceType: 'PER_NIGHT',
      region: '',
      city: '',
      address: '',
      // Numeric fields start undefined — the schema allows optional (except price)
    },
  });

  const category = watch('category');
  const watchedLat = watch('latitude');
  const watchedLng = watch('longitude');
  const watchedRegion = watch('region');
  const watchedCity = watch('city');
  const showRooms = ROOM_LIKE_CATEGORIES.includes(category);

  const matchRegion = (raw?: string): string | undefined => {
    if (!raw) return undefined;
    const lower = raw.toLowerCase();
    return TANZANIA_REGIONS.find(
      (r) => lower.includes(r.toLowerCase()) || r.toLowerCase().includes(lower)
    );
  };

  const applyLocationResult = (data: {
    lat: number;
    lng: number;
    region?: string;
    city?: string;
    address?: string;
    displayName?: string;
  }) => {
    setValue('latitude', Number(data.lat.toFixed(6)), { shouldDirty: true, shouldValidate: true });
    setValue('longitude', Number(data.lng.toFixed(6)), { shouldDirty: true, shouldValidate: true });
    const matchedReg = matchRegion(data.region) ?? matchRegion(data.city);
    if (matchedReg) {
      setValue('region', matchedReg, { shouldDirty: true, shouldValidate: true });
    }
    if (data.city) {
      setValue('city', data.city, { shouldDirty: true, shouldValidate: true });
    }
    if (data.address || data.displayName) {
      setValue('address', data.address ?? data.displayName ?? '', { shouldDirty: true });
    }
  };

  const useMyCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast.error('GPS is not supported by your browser. Search by village/city or tap the map.');
      return;
    }
    setLocatingGps(true);
    setLocationStatus(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setValue('latitude', lat, { shouldDirty: true, shouldValidate: true });
        setValue('longitude', lng, { shouldDirty: true, shouldValidate: true });
        try {
          const res = await apiService.reverseGeocodeLocation(lat, lng);
          const info = res.data as {
            lat: number;
            lng: number;
            region?: string;
            city?: string;
            address?: string;
            displayName?: string;
          };
          applyLocationResult(info);
          setLocationStatus(`Detected: ${info.city ?? info.region ?? `${lat}, ${lng}`}`);
          toast.success('Current GPS location detected & filled!');
        } catch {
          setLocationStatus(`Pinned at ${lat}, ${lng}`);
          toast.success('GPS coordinates filled!');
        } finally {
          setLocatingGps(false);
        }
      },
      () => {
        setLocatingGps(false);
        toast.error(
          'Location permission denied. Type your street/village below or click directly on the map.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const lookupPlaceByName = async () => {
    const query =
      locationQuery.trim() || [watchedCity, watchedRegion].filter(Boolean).join(', ');
    if (!query || query.length < 2) {
      toast.error('Type a city, ward, or village name (e.g. "Njiro, Arusha" or "Mbezi Beach")');
      return;
    }
    try {
      setSearchingLocation(true);
      setLocationStatus(null);
      const res = await apiService.geocodeLocation(query, watchedRegion || undefined);
      const info = res.data as {
        lat: number;
        lng: number;
        region?: string;
        city?: string;
        address?: string;
        displayName?: string;
      };
      applyLocationResult(info);
      setLocationStatus(`Found: ${info.displayName ?? query}`);
      toast.success('Property coordinates found & filled on the map!');
    } catch {
      toast.error('Place not found automatically — try clicking directly on the map below.');
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleMapPick = async (lat: number, lng: number) => {
    setValue('latitude', lat, { shouldDirty: true, shouldValidate: true });
    setValue('longitude', lng, { shouldDirty: true, shouldValidate: true });
    setLocationStatus(`Pinned on map (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
    try {
      const res = await apiService.reverseGeocodeLocation(lat, lng);
      const info = res.data as {
        lat: number;
        lng: number;
        region?: string;
        city?: string;
        address?: string;
        displayName?: string;
      };
      applyLocationResult(info);
    } catch {
      // coordinates already set cleanly
    }
  };

  // Auth gate
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login?next=/list-property');
      return;
    }
  }, [isAuthenticated, router]);

  // Auto-suggest price unit when category changes
  const prevCategoryRef = useRef<ListingCategory>(category);
  useEffect(() => {
    if (prevCategoryRef.current !== category) {
      setValue('priceType', SUGGESTED_UNIT[category]);
      prevCategoryRef.current = category;
    }
  }, [category, setValue]);

  // Load existing listing in edit mode
  useEffect(() => {
    if (!editId) return;
    let cancelled = false;

    (async () => {
      try {
        setIsFetchingExisting(true);
        const res = await apiService.getListing(editId);
        const payload = res.data as { listing: BackendListing };
        const backend = payload.listing;
        if (cancelled) return;
        const adapted = adaptListing(backend);

        reset({
          title: adapted.title,
          description: adapted.description,
          category: adapted.category,
          priceType: adapted.priceType,
          priceTzs: adapted.priceTzs,
          region: adapted.region,
          city: adapted.city,
          address: adapted.address ?? '',
          latitude: backend.latitude ?? undefined,
          longitude: backend.longitude ?? undefined,
          bedrooms: backend.bedrooms ?? undefined,
          bathrooms: backend.bathrooms ?? undefined,
          maxGuests: backend.maxGuests ?? undefined,
        });

        setAmenities(backend.amenities ?? []);
        setExistingPhotos(
          (backend.photos ?? []).map((p) => ({ id: p.id, url: p.url }))
        );
        setCreatedListingId(editId);
      } catch (err) {
        const msg =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? 'Could not load listing';
        toast.error(msg);
        router.replace('/dashboard/owner');
      } finally {
        if (!cancelled) setIsFetchingExisting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [editId, reset, router]);

  if (!isAuthenticated || !user) {
    return null;
  }

  if (user.role !== 'OWNER' && user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
        <div className="blob w-96 h-96 bg-indigo-400 top-0 -left-20" />
        <GlassCard
          padding="lg"
          className="max-w-md w-full text-center relative z-10"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
            Owners only
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            You need to be a verified owner to list properties. Apply in under a
            minute — approvals usually take less than 24 hours.
          </p>
          <Link href="/become-owner">
            <GlassButton variant="gradient" size="lg" fullWidth>
              Become an Owner
            </GlassButton>
          </Link>
        </GlassCard>
      </div>
    );
  }

  if (isFetchingExisting) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  // ---------- Submit Step 1 ----------
  const onSubmitDetails = async (data: DetailsFormData) => {
    try {
      setIsLoading(true);

      const payload = {
        title: data.title,
        description: data.description,
        category: data.category,
        price: data.priceTzs,
        currency: 'TZS',
        priceUnit: priceTypeToPriceUnit(data.priceType),
        region: data.region,
        city: data.city,
        address: data.address || undefined,
        latitude: data.latitude,
        longitude: data.longitude,
        amenities,
        bedrooms: showRooms ? data.bedrooms : undefined,
        bathrooms: showRooms ? data.bathrooms : undefined,
        maxGuests: showRooms ? data.maxGuests : undefined,
      };

      if (isEditMode && createdListingId) {
        await apiService.updateListing(createdListingId, payload);
        toast.success('Listing updated');
        if (files.length === 0) {
          router.push('/dashboard/owner');
          return;
        }
        setStep('photos');
        return;
      }

      const res = await apiService.createListing(payload);
      const created = (res.data as { listing: { id: string } }).listing;
      setCreatedListingId(created.id);
      toast.success('Listing created — now add photos');
      setStep('photos');
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Could not save listing';
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // ---------- Photo upload ----------
  const checkFileQuality = (file: File) => {
    const key = `${file.name}-${file.size}`;
    if (file.size < 25 * 1024) {
      setQualityWarnings((prev) => ({
        ...prev,
        [key]: `${file.name}: file is very small (${Math.round(file.size / 1024)} KB) — upload a clearer photo so guests see details well.`,
      }));
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth < 600 || img.naturalHeight < 450) {
        setQualityWarnings((prev) => ({
          ...prev,
          [key]: `${file.name}: low resolution (${img.naturalWidth}×${img.naturalHeight}px). Recommend ≥ 800×600px clear photo.`,
        }));
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const addFiles = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const maxSize = 5 * 1024 * 1024;

    const valid = arr.filter((f) => {
      if (!allowed.includes(f.type)) {
        toast.error(`${f.name}: unsupported type`);
        return false;
      }
      if (f.size > maxSize) {
        toast.error(`${f.name}: file is larger than 5MB`);
        return false;
      }
      return true;
    });

    valid.forEach(checkFileQuality);
    setFiles((prev) => [...prev, ...valid].slice(0, 10));
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const uploadPhotos = async () => {
    if (!createdListingId) return;
    if (files.length === 0) {
      toast.success('Listing saved');
      router.push('/dashboard/owner');
      return;
    }

    try {
      setUploading(true);
      const res = await apiService.uploadListingPhotos(createdListingId, files);
      const payload = res.data as {
        photos?: Array<{ id: string; url: string }>;
      };
      const uploadedCount = payload.photos?.length ?? files.length;
      toast.success(`${uploadedCount} photo(s) uploaded`);
      router.push('/dashboard/owner');
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Could not upload photos';
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const deleteExistingPhoto = async (photoId: string) => {
    if (!createdListingId) return;
    if (!window.confirm('Delete this photo?')) return;
    try {
      await apiService.deleteListingPhoto(createdListingId, photoId);
      setExistingPhotos((prev) => prev.filter((p) => p.id !== photoId));
      toast.success('Photo deleted');
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Could not delete photo';
      toast.error(msg);
    }
  };

  // ---------- Render ----------
  return (
    <div className="min-h-screen relative overflow-hidden py-10">
      <div className="blob w-96 h-96 bg-indigo-400 top-20 -left-20" />
      <div
        className="blob w-96 h-96 bg-purple-400 bottom-20 -right-20"
        style={{ animationDelay: '3s' }}
      />

      <div className="container-custom relative z-10 max-w-3xl px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
            <PlusCircle className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
            {isEditMode ? 'Edit Listing' : 'List Your Property'}
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            {step === 'details'
              ? 'Fill in the details below. Photos come next.'
              : 'Add up to 10 photos. Drag & drop or click to select.'}
          </p>

          <div className="flex items-center justify-center gap-2 mt-6">
            <StepDot
              n={1}
              label="Details"
              active={step === 'details'}
              done={step === 'photos'}
            />
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <StepDot
              n={2}
              label="Photos"
              active={step === 'photos'}
              done={false}
            />
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {step === 'details' && (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <GlassCard padding="lg">
                <form
                  onSubmit={handleSubmit(onSubmitDetails)}
                  className="space-y-5"
                >
                  <GlassInput
                    placeholder="e.g. Modern 2-bedroom apartment in Masaki"
                    label="Property Title"
                    icon={<Home className="w-5 h-5" />}
                    error={errors.title?.message}
                    {...register('title')}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Describe your property, what makes it special, nearby attractions..."
                      className={`${selectClass} resize-none`}
                      {...register('description')}
                    />
                    {errors.description && (
                      <p className="mt-2 text-sm text-red-500">
                        {errors.description.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Category
                      </label>
                      <select
                        className={selectClass}
                        {...register('category')}
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      {errors.category && (
                        <p className="mt-2 text-sm text-red-500">
                          {errors.category.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Pricing
                      </label>
                      <select
                        className={selectClass}
                        {...register('priceType')}
                      >
                        {PRICE_UNITS.map((u) => (
                          <option key={u.value} value={u.value}>
                            {u.label}
                          </option>
                        ))}
                      </select>
                      {errors.priceType && (
                        <p className="mt-2 text-sm text-red-500">
                          {errors.priceType.message}
                        </p>
                      )}
                    </div>

                                        <GlassInput
                      type="number"
                      placeholder="e.g. 250000"
                      label="Price (TZS)"
                      icon={<Coins className="w-5 h-5" />}
                      error={errors.priceTzs?.message}
                      {...register('priceTzs', {
                        setValueAs: toOptionalNumber,
                      })}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Region
                      </label>
                      <select className={selectClass} {...register('region')}>
                        <option value="">Select a region</option>
                        {TANZANIA_REGIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      {errors.region && (
                        <p className="mt-2 text-sm text-red-500">
                          {errors.region.message}
                        </p>
                      )}
                    </div>

                    <GlassInput
                      placeholder="e.g. Masaki"
                      label="City / Ward"
                      icon={<MapPin className="w-5 h-5" />}
                      error={errors.city?.message}
                      {...register('city')}
                    />
                  </div>

                  <GlassInput
                    placeholder="Street address (optional)"
                    label="Address"
                    icon={<MapPin className="w-5 h-5" />}
                    error={errors.address?.message}
                    {...register('address')}
                  />

                  {/* Easy Location Assistant — No manual latitude/longitude knowledge required */}
                  <div className="rounded-2xl p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-500/20 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-indigo-500" />
                          Smart Property Pin & Auto Coordinates
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          You don&apos;t need to know latitude or longitude. Use GPS if you are at the property, or type your city/village if listing remotely.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={useMyCurrentLocation}
                        disabled={locatingGps}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-semibold shadow-sm hover:opacity-95 disabled:opacity-60 shrink-0"
                      >
                        {locatingGps ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Crosshair className="w-3.5 h-3.5" />
                        )}
                        {locatingGps ? 'Detecting GPS...' : 'Use My Current GPS'}
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={locationQuery}
                        onChange={(e) => setLocationQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void lookupPlaceByName();
                          }
                        }}
                        placeholder="Not at the property? Type city, ward, or village (e.g. Njiro, Arusha or Mbezi Beach)"
                        className="flex-1 rounded-xl px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                      />
                      <button
                        type="button"
                        onClick={() => void lookupPlaceByName()}
                        disabled={searchingLocation}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-semibold hover:opacity-90 disabled:opacity-60 shrink-0"
                      >
                        {searchingLocation ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Search className="w-3.5 h-3.5" />
                        )}
                        Find Place
                      </button>
                    </div>

                    <LocationPickerMap
                      latitude={typeof watchedLat === 'number' ? watchedLat : undefined}
                      longitude={typeof watchedLng === 'number' ? watchedLng : undefined}
                      onSelect={(lat, lng) => void handleMapPick(lat, lng)}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                        {locationStatus ??
                          (typeof watchedLat === 'number' && typeof watchedLng === 'number'
                            ? `Pin set: ${watchedLat.toFixed(5)}, ${watchedLng.toFixed(5)}`
                            : 'Tap GPS, Find Place, or click anywhere on the map above')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowRawCoords((s) => !s)}
                        className="text-indigo-600 dark:text-indigo-400 underline hover:no-underline"
                      >
                        {showRawCoords ? 'Hide coordinates' : 'View / edit exact coordinates'}
                      </button>
                    </div>

                    <div className={showRawCoords ? 'grid grid-cols-1 md:grid-cols-2 gap-3 pt-1' : 'hidden'}>
                      <GlassInput
                        type="number"
                        step="any"
                        placeholder="Auto-filled from map/GPS"
                        label="Latitude (Auto-filled)"
                        error={errors.latitude?.message}
                        {...register('latitude', {
                          setValueAs: toOptionalNumber,
                        })}
                      />
                      <GlassInput
                        type="number"
                        step="any"
                        placeholder="Auto-filled from map/GPS"
                        label="Longitude (Auto-filled)"
                        error={errors.longitude?.message}
                        {...register('longitude', {
                          setValueAs: toOptionalNumber,
                        })}
                      />
                    </div>
                  </div>

                  {showRooms && (
                    <div className="grid grid-cols-3 gap-4">
                      <GlassInput
                        type="number"
                        placeholder="2"
                        label="Bedrooms"
                        error={errors.bedrooms?.message}
                        {...register('bedrooms', {
                          setValueAs: toOptionalNumber,
                        })}
                      />
                      <GlassInput
                        type="number"
                        placeholder="2"
                        label="Bathrooms"
                        error={errors.bathrooms?.message}
                        {...register('bathrooms', {
                          setValueAs: toOptionalNumber,
                        })}
                      />
                      <GlassInput
                        type="number"
                        placeholder="4"
                        label="Max guests"
                        error={errors.maxGuests?.message}
                        {...register('maxGuests', {
                          setValueAs: toOptionalNumber,
                        })}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Amenities
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {AMENITIES.map((a) => {
                        const checked = amenities.includes(a);
                        return (
                          <button
                            type="button"
                            key={a}
                            onClick={() =>
                              setAmenities((prev) =>
                                prev.includes(a)
                                  ? prev.filter((x) => x !== a)
                                  : [...prev, a]
                              )
                            }
                            className={`text-xs font-medium px-3 py-2 rounded-xl border transition text-left ${
                              checked
                                ? 'bg-indigo-500 text-white border-indigo-500'
                                : 'bg-white/60 dark:bg-gray-900/60 border-white/30 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-white'
                            }`}
                          >
                            {checked && (
                              <Check className="w-3 h-3 inline mr-1" />
                            )}
                            {a}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Link href="/dashboard/owner" className="flex-1">
                      <GlassButton
                        type="button"
                        variant="glass"
                        size="lg"
                        fullWidth
                      >
                        Cancel
                      </GlassButton>
                    </Link>
                    <GlassButton
                      type="submit"
                      variant="gradient"
                      size="lg"
                      fullWidth
                      isLoading={isLoading}
                      className="flex-1"
                    >
                      {isEditMode ? 'Save & Continue' : 'Create & Add Photos'}
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </GlassButton>
                  </div>
                </form>
              </GlassCard>
            </motion.div>
          )}

          {step === 'photos' && (
            <motion.div
              key="photos"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
            >
              <GlassCard padding="lg">
                {existingPhotos.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                      Current photos ({existingPhotos.length})
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                      {existingPhotos.map((p) => (
                        <div
                          key={p.id}
                          className="relative group rounded-xl overflow-hidden aspect-square bg-gray-100 dark:bg-gray-800"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => deleteExistingPhoto(p.id)}
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                            aria-label="Delete photo"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition ${
                    dragOver
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20'
                      : 'border-gray-300 dark:border-gray-700 hover:border-indigo-400 hover:bg-gray-50/50 dark:hover:bg-gray-900/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={(e) => {
                      if (e.target.files) addFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                    <Upload className="w-7 h-7 text-white" />
                  </div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Drag & drop photos here
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    or click to browse · JPEG, PNG, WebP · max 5MB each
                  </p>
                </div>

                {files.length > 0 && (
                  <div className="mt-6 space-y-3">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                      New photos to upload ({files.length})
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                      {files.map((f, i) => (
                        <FilePreview
                          key={`${f.name}-${i}`}
                          file={f}
                          onRemove={() => removeFile(i)}
                        />
                      ))}
                    </div>

                    {Object.values(qualityWarnings).length > 0 && (
                      <div className="rounded-xl p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-600/30 space-y-1">
                        <p className="text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          Photo Quality Advisor
                        </p>
                        {Object.values(qualityWarnings).map((warn, idx) => (
                          <p key={idx} className="text-xs text-amber-700 dark:text-amber-300">
                            • {warn}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {existingPhotos.length + files.length > 0 && existingPhotos.length + files.length < 3 && (
                  <div className="mt-4 rounded-xl p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/20 text-xs text-indigo-700 dark:text-indigo-200">
                    Tip: Properties with at least <strong>3 clear photos</strong> (outside view, room/interior, and bathroom or view) receive far more bookings!
                  </div>
                )}

                <div className="flex gap-2 mt-6">
                  <GlassButton
                    type="button"
                    variant="glass"
                    size="lg"
                    onClick={() => router.push('/dashboard/owner')}
                    disabled={uploading}
                  >
                    {files.length === 0 ? 'Done' : 'Skip for now'}
                  </GlassButton>
                  <GlassButton
                    type="button"
                    variant="gradient"
                    size="lg"
                    fullWidth
                    isLoading={uploading}
                    onClick={uploadPhotos}
                  >
                    {files.length === 0
                      ? 'Finish'
                      : `Upload ${files.length} photo${
                          files.length === 1 ? '' : 's'
                        } & Finish`}
                  </GlassButton>
                </div>

                <p className="mt-4 text-xs text-gray-500 text-center">
                  You can add or remove photos later from your dashboard.
                </p>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// Sub-components
// ------------------------------------------------------------------

function StepDot({
  n,
  label,
  active,
  done,
}: {
  n: number;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
          active
            ? 'bg-indigo-500 text-white'
            : done
              ? 'bg-emerald-500 text-white'
              : 'bg-gray-200 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
        }`}
      >
        {done ? <Check className="w-4 h-4" /> : n}
      </div>
      <span
        className={`text-sm font-medium ${
          active
            ? 'text-indigo-600 dark:text-indigo-400'
            : 'text-gray-500 dark:text-gray-400'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function FilePreview({
  file,
  onRemove,
}: {
  file: File;
  onRemove: () => void;
}) {
  const [url, setUrl] = useState<string>('');

    useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);

    return () => {
      // Defer revocation — React 18 Strict Mode double-mounts in dev,
      // which would otherwise revoke the URL before the image loads.
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    };
  }, [file]);

  return (
    <div className="relative group rounded-xl overflow-hidden aspect-square bg-gray-100 dark:bg-gray-800">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
        </div>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
        aria-label="Remove"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}