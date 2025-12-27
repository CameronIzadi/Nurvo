import React, { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { MacroSnapshot, MenuItem, Restaurant, ServiceStyle } from '../types/foodyFinds';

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
  menuRecommendations: Record<string, MenuItem[]>;
  setCachedSearch: (search: CachedSearch) => void;
  resetSearch: () => void;
  setMenuRecommendations: (restaurantId: string, items: MenuItem[]) => void;
  getMenuRecommendations: (restaurantId: string) => MenuItem[] | undefined;
  getCachedPhoto: (photoReference: string) => string | undefined;
  setCachedPhoto: (photoReference: string, url: string) => void;
};

const FoodyFindsContext = createContext<FoodyFindsContextType | undefined>(undefined);

export function FoodyFindsProvider({ children }: { children: ReactNode }) {
  const [cachedSearch, setCachedSearchState] = useState<CachedSearch | null>(null);
  const [menuRecommendations, setMenuRecommendationsState] = useState<Record<string, MenuItem[]>>({});
  const photoCache = useRef<Record<string, CachedPhoto>>({});

  const setCachedSearch = (search: CachedSearch) => {
    setCachedSearchState(search);
  };

  const resetSearch = () => {
    setCachedSearchState(null);
    setMenuRecommendationsState({});
  };

  const setMenuRecommendations = (restaurantId: string, items: MenuItem[]) => {
    setMenuRecommendationsState((prev) => ({
      ...prev,
      [restaurantId]: items,
    }));
  };

  const getMenuRecommendations = (restaurantId: string) => menuRecommendations[restaurantId];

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
      menuRecommendations,
      setCachedSearch,
      resetSearch,
      setMenuRecommendations,
      getMenuRecommendations,
      getCachedPhoto,
      setCachedPhoto,
    }),
    [cachedSearch, menuRecommendations, getCachedPhoto, setCachedPhoto]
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
