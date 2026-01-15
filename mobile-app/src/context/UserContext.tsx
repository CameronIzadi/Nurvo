import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api } from '../services/api';
import { configureRevenueCat, loginRevenueCat, logoutRevenueCat } from '../services/revenuecat';

// Types
export type UserTier = 'free' | 'pro';
export type Goal = 'lose_weight' | 'gain_weight' | 'maintain';
export type Intensity = 'low' | 'medium' | 'high';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very_active' | 'extra_active';
export type Gender = 'male' | 'female' | 'other';
export type DietaryPreference = 'none' | 'vegetarian' | 'vegan' | 'pescatarian' | 'keto' | 'paleo' | 'halal' | 'kosher' | 'gluten_free';

export interface UserProfile {
  height_cm: number;
  weight_kg: number;
  age: number;
  gender: Gender;
  goal: Goal;
  intensity: Intensity;
  activity_level?: ActivityLevel;
  target_weight_change_per_week: number;
  allergies: string[];
  food_dislikes: string[];
  dietary_preference: DietaryPreference;
  medical_conditions: string[];
  metabolic_adjustment_factor: number;
  daily_calories?: number | null;
  daily_protein_g?: number | null;
  daily_carbs_g?: number | null;
  daily_fat_g?: number | null;
  meal_targets?: {
    ratios?: {
      breakfast: number;
      lunch: number;
      dinner: number;
    };
    windows?: {
      breakfast: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
      lunch: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
      dinner: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
    };
  } | null;
  has_completed_onboarding?: boolean;
}

export interface User {
  id: string;
  email: string;
  name?: string | null;
  tier: UserTier;
  subscription_status: 'active' | 'canceled' | 'expired' | null;
  trial_ends_at: string | null;
  created_at?: string | null;
  profile_picture_url?: string | null;
  profile: UserProfile | null;
  has_completed_onboarding: boolean;
}

export interface UsageStats {
  photos_this_week: number;
  photos_today: number;
  foody_finds_used: number;
  photos_reset_at?: number | null;
  foody_finds_reset_at?: number | null;
}

interface SocialAuthData {
  token: string;
  user: User;
  is_new_user?: boolean;
}

interface UserContextType {
  user: User | null;
  usage: UsageStats;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  socialLogin: (authData: SocialAuthData) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (profile: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: () => void;
  refreshUsage: (force?: boolean) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [usage, setUsage] = useState<UsageStats>({
    photos_this_week: 0,
    photos_today: 0,
    foody_finds_used: 0,
    photos_reset_at: null,
    foody_finds_reset_at: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const minLaunchDurationMs = 3000;
  const lastUsageFetchRef = useRef(0);
  const usageTtlMs = 45 * 1000;

  const logout = useCallback(async () => {
    try {
      await SecureStore.deleteItemAsync('auth_token');
      api.clearCache();
      try {
        await logoutRevenueCat();
      } catch (error) {
        console.warn('RevenueCat logout error:', error);
      }
      setUser(null);
      setUsage({
        photos_this_week: 0,
        photos_today: 0,
        foody_finds_used: 0,
        photos_reset_at: null,
        foody_finds_reset_at: null,
      });
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }, []);

  // Check for existing session on mount
  useEffect(() => {
    configureRevenueCat().catch((error) => {
      console.warn('RevenueCat configure error:', error);
    });
    checkAuthStatus();
  }, []);

  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      console.warn('Session expired. Redirecting to login.');
      logout().catch((error) => {
        console.error('Auto-logout error:', error);
      });
    });

    return () => {
      api.setUnauthorizedHandler(undefined);
    };
  }, [logout]);


  const checkAuthStatus = async () => {
    const startTime = Date.now();
    try {
      const token = await SecureStore.getItemAsync('auth_token');
      if (token) {
        // Validate token by fetching user profile
        try {
          const response = await api.getProfile();
          if (response.success && response.user) {
            api.clearCache();
            setUser(response.user);
            loginRevenueCat(response.user.id).catch((error) => {
              console.warn('RevenueCat login error:', error);
            });
            // Also refresh usage stats
            refreshUsage();
          } else if (response.offline) {
            return;
          } else {
            // Token invalid, clear it
            await SecureStore.deleteItemAsync('auth_token');
            api.clearCache();
          }
        } catch (error) {
          // Token invalid or expired
          console.log('Token validation failed, clearing session');
          await SecureStore.deleteItemAsync('auth_token');
          api.clearCache();
        }
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
    } finally {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, minLaunchDurationMs - elapsed);
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await api.login(email, password);

      if (response.success && response.token && response.user) {
        // Store the JWT token
        await SecureStore.setItemAsync('auth_token', response.token);
        api.clearCache();

        // Set user data
        setUser(response.user);
        try {
          await loginRevenueCat(response.user.id);
        } catch (error) {
          console.warn('RevenueCat login error:', error);
        }

        // Refresh usage stats
        await refreshUsage();
      } else {
        throw new Error(response.error || 'Login failed');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      // Re-throw with user-friendly message
      const message = error.response?.data?.error || error.message || 'Login failed. Please try again.';
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (email: string, password: string, name: string) => {
    setIsLoading(true);
    try {
      const response = await api.signup(email, password, name);

      if (response.success && response.token && response.user) {
        // Store the JWT token
        await SecureStore.setItemAsync('auth_token', response.token);
        api.clearCache();

        // Set user data
        setUser(response.user);
        try {
          await loginRevenueCat(response.user.id);
        } catch (error) {
          console.warn('RevenueCat login error:', error);
        }
      } else {
        throw new Error(response.error || 'Signup failed');
      }
    } catch (error: any) {
      console.error('Signup error:', error);
      // Re-throw with user-friendly message
      const message = error.response?.data?.error || error.message || 'Signup failed. Please try again.';
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const socialLogin = async (authData: SocialAuthData) => {
    setIsLoading(true);
    try {
      // Store the JWT token
      await SecureStore.setItemAsync('auth_token', authData.token);
      api.clearCache();

      // Set user data
      setUser(authData.user);

      try {
        await loginRevenueCat(authData.user.id);
      } catch (error) {
        console.warn('RevenueCat login error:', error);
      }

      // Refresh usage stats
      await refreshUsage();
    } catch (error: any) {
      console.error('Social login error:', error);
      const message = error.message || 'Social login failed. Please try again.';
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (profileData: Partial<UserProfile>) => {
    if (!user) return;

    try {
      const response = await api.updateProfile(profileData);

      if (response.success) {
        const nextProfile = response.profile || {
          ...(user.profile || {}),
          ...profileData,
        };
        // Update local user state
        setUser({
          ...user,
          profile: nextProfile as UserProfile,
          has_completed_onboarding:
            typeof profileData.has_completed_onboarding === 'boolean'
              ? profileData.has_completed_onboarding
              : user.has_completed_onboarding,
        });
      } else {
        throw new Error(response.error || 'Failed to update profile');
      }
    } catch (error: any) {
      console.error('Update profile error:', error);
      const message = error.response?.data?.error || error.message || 'Failed to update profile';
      throw new Error(message);
    }
  };

  const completeOnboarding = () => {
    if (!user) return;
    setUser({
      ...user,
      has_completed_onboarding: true,
    });
  };

  const refreshUsage = useCallback(async (force = false) => {
    if (!user) return;

    const now = Date.now();
    if (!force && now - lastUsageFetchRef.current < usageTtlMs) {
      return;
    }
    lastUsageFetchRef.current = now;

    try {
      const response = await api.getUsage();
      if (response.success && response.usage) {
        setUsage((prev) => ({ ...prev, ...response.usage }));
      }
    } catch (error) {
      const status = (error as any)?.response?.status;
      const message =
        (error as any)?.response?.data?.message ||
        (error as any)?.response?.data?.error ||
        (error as any)?.message ||
        'Unknown error';
      console.error('Refresh usage error:', { status, message, code: 'USAGE_REFRESH_FAILED' });
      // Don't throw - this is a background refresh
    }
  }, [user]);

  const refreshUser = useCallback(async () => {
    try {
      const response = await api.getProfile();
      if (response.success && response.user) {
        setUser(response.user);
      }
    } catch (error) {
      console.error('Refresh user error:', error);
    }
  }, []);

  return (
    <UserContext.Provider
      value={{
        user,
        usage,
        isLoading,
        isAuthenticated: !!user,
        login,
        signup,
        socialLogin,
        logout,
        updateProfile,
        completeOnboarding,
        refreshUsage,
        refreshUser,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
