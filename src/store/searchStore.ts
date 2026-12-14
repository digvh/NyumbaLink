// src/store/searchStore.ts
import { create } from 'zustand';
import { ListingCategory } from '@/types/listing';
import type { LocationSource } from '@/hooks/useSmartLocation';

interface SearchState {
  location: { lat: number; lng: number } | null;
  locationSource: LocationSource | null;
  accuracyMeters: number | null;
  radius: number;
  maxPrice: number;
  minPrice: number;
  category: ListingCategory | null;
  currency: 'TZS' | 'USD';
  sortBy: 'distance' | 'price_asc' | 'price_desc' | 'newest' | 'rating';

  setLocation: (
    location: { lat: number; lng: number },
    meta?: { source?: LocationSource; accuracyMeters?: number | null }
  ) => void;
  setRadius: (radius: number) => void;
  setMaxPrice: (price: number) => void;
  setMinPrice: (price: number) => void;
  setCategory: (category: ListingCategory | null) => void;
  setSortBy: (sort: 'distance' | 'price_asc' | 'price_desc' | 'newest' | 'rating') => void;
  toggleCurrency: () => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  location: null,
  locationSource: null,
  accuracyMeters: null,
  radius: 5000,
  maxPrice: 10000000,
  minPrice: 0,
  category: null,
  currency: 'TZS',
  sortBy: 'distance',

  setLocation: (location, meta) =>
    set((state) => ({
      location,
      locationSource: meta?.source ?? state.locationSource,
      accuracyMeters:
        meta?.accuracyMeters !== undefined ? meta.accuracyMeters : state.accuracyMeters,
    })),
  setRadius: (radius) => set({ radius }),
  setMaxPrice: (maxPrice) => set({ maxPrice }),
  setMinPrice: (minPrice) => set({ minPrice }),
  setCategory: (category) => set({ category }),
  setSortBy: (sortBy) => set({ sortBy }),
  toggleCurrency: () =>
    set((state) => ({
      currency: state.currency === 'TZS' ? 'USD' : 'TZS',
    })),
}));
