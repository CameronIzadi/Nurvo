import React, { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { MacroSnapshot, Restaurant, ServiceStyle } from '../types/foodyFinds';

type CachedSearch = {
  latitude: number;
  longitude: number;
  restaurants: Restaurant[];
  remainingMacros: MacroSnapshot;
  mealLabel?: string | null;
  mealWindow?: 'breakfast' | 'lunch' | 'dinner' | null;
  radiusMiles?: number | null;
  serviceStyle?: ServiceStyle | null;
  fetchedAt: number;
};

type CachedPhoto = {
  url: string;
  fetchedAt: number;
};

const PHOTO_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

type FoodyFindsContextType = {
  cachedSearch: CachedSearch | null;
  setCachedSearch: (search: CachedSearch) => void;
  resetSearch: () => void;
  getCachedPhoto: (photoReference: string) => string | undefined;
  setCachedPhoto: (photoReference: string, url: string) => void;
};

const FoodyFindsContext = createContext<FoodyFindsContextType | undefined>(undefined);

export function FoodyFindsProvider({ children }: { children: ReactNode }) {
  const [cachedSearch, setCachedSearchState] = useState<CachedSearch | null>(null);
  const photoCache = useRef<Record<string, CachedPhoto>>({});

  const setCachedSearch = (search: CachedSearch) => {
    setCachedSearchState((prev) => {
      // If this is a different search location, replace entirely
      if (!prev || prev.latitude !== search.latitude || prev.longitude !== search.longitude) {
        return search;
      }

      // Same location - preserve progressively loaded recommendations
      const mergedRestaurants = search.restaurants.map((newR) => {
        const existingR = prev.restaurants.find((r) => r.id === newR.id);
        // If existing has recommendation but new one doesn't, keep the existing one
        if (existingR?.recommended_item && !newR.recommended_item) {
          return existingR;
        }
        return newR;
      });

      return { ...search, restaurants: mergedRestaurants };
    });
  };

  const resetSearch = () => {
    setCachedSearchState(null);
  };

  const getCachedPhoto = useCallback((photoReference: string) => {
    const cached = photoCache.current[photoReference];
    if (!cached) return undefined;
    if (Date.now() - cached.fetchedAt > PHOTO_CACHE_TTL_MS) {
      delete photoCache.current[photoReference];
      return undefined;
    }
    return cached.url;
  }, []);

  const setCachedPhoto = useCallback((photoReference: string, url: string) => {
    photoCache.current[photoReference] = { url, fetchedAt: Date.now() };
  }, []);

  const value = useMemo(
    () => ({
      cachedSearch,
      setCachedSearch,
      resetSearch,
      getCachedPhoto,
      setCachedPhoto,
    }),
    [cachedSearch, getCachedPhoto, setCachedPhoto]
  );

  return <FoodyFindsContext.Provider value={value}>{children}</FoodyFindsContext.Provider>;
}

export function useFoodyFinds() {
  const context = useContext(FoodyFindsContext);
  if (!context) {
    throw new Error('useFoodyFinds must be used within a FoodyFindsProvider');
  }
  return context;
}
