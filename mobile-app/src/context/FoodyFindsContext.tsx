import React, { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { MacroSnapshot, MenuItem, Restaurant, ServiceStyle } from '../types/foodyFinds';

type CachedSearch = {
  latitude: number;
  longitude: number;
  restaurants: Restaurant[];
  remainingMacros: MacroSnapshot;
  mealLabel?: string | null;
  mealWindow?: 'breakfast' | 'lunch' | 'dinner' | 'snack' | null;
  radiusMiles?: number | null;
  serviceStyle?: ServiceStyle | null;
  fetchedAt: number;
};

type FoodyFindsContextType = {
  cachedSearch: CachedSearch | null;
  menuRecommendations: Record<string, MenuItem[]>;
  setCachedSearch: (search: CachedSearch) => void;
  resetSearch: () => void;
  setMenuRecommendations: (restaurantId: string, items: MenuItem[]) => void;
  getMenuRecommendations: (restaurantId: string) => MenuItem[] | undefined;
};

const FoodyFindsContext = createContext<FoodyFindsContextType | undefined>(undefined);

export function FoodyFindsProvider({ children }: { children: ReactNode }) {
  const [cachedSearch, setCachedSearchState] = useState<CachedSearch | null>(null);
  const [menuRecommendations, setMenuRecommendationsState] = useState<Record<string, MenuItem[]>>({});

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

  const value = useMemo(
    () => ({
      cachedSearch,
      menuRecommendations,
      setCachedSearch,
      resetSearch,
      setMenuRecommendations,
      getMenuRecommendations,
    }),
    [cachedSearch, menuRecommendations]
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
