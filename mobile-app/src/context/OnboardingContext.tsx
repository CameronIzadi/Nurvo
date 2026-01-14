import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Goal, Intensity, ActivityLevel, DietaryPreference } from './UserContext';

export type Sex = 'female' | 'male';

export interface OnboardingData {
  // Basic info
  name: string;
  sex: Sex | null;
  birthday: string | null; // ISO date string

  // Goals
  goal: Goal | null;
  motivation: string | null;
  intensity: Intensity | null;

  // Physical
  activityLevel: ActivityLevel | null;
  height_cm: number | null;
  weight_kg: number | null;
  goalWeight_kg: number | null;

  // Health & Diet
  medicalConditions: string[];
  dietaryPreference: DietaryPreference;
  allergies: string[];
  foodDislikes: string[];

  // Progress tracking
  beforePhotoUri: string | null;
}

const initialOnboardingData: OnboardingData = {
  name: '',
  sex: null,
  birthday: null,
  goal: null,
  motivation: null,
  intensity: null,
  activityLevel: null,
  height_cm: null,
  weight_kg: null,
  goalWeight_kg: null,
  medicalConditions: [],
  dietaryPreference: 'none',
  allergies: [],
  foodDislikes: [],
  beforePhotoUri: null,
};

interface OnboardingContextType {
  data: OnboardingData;
  setField: <K extends keyof OnboardingData>(field: K, value: OnboardingData[K]) => void;
  setMultipleFields: (fields: Partial<OnboardingData>) => void;
  clearData: () => void;
  getData: () => OnboardingData;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<OnboardingData>(initialOnboardingData);

  const setField = useCallback(<K extends keyof OnboardingData>(
    field: K,
    value: OnboardingData[K]
  ) => {
    setData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const setMultipleFields = useCallback((fields: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...fields }));
  }, []);

  const clearData = useCallback(() => {
    setData(initialOnboardingData);
  }, []);

  const getData = useCallback(() => data, [data]);

  return (
    <OnboardingContext.Provider
      value={{
        data,
        setField,
        setMultipleFields,
        clearData,
        getData,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
}
