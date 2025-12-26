import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api } from '../services/api';
import { configureRevenueCat, loginRevenueCat, logoutRevenueCat } from '../services/revenuecat';

// Types
export type UserTier = 'free' | 'pro';
export type Goal = 'lose_weight' | 'gain_weight' | 'maintain';
export type Intensity = 'low' | 'medium' | 'high';
export type Gender = 'male' | 'female' | 'other';
export type DietaryPreference = 'none' | 'vegetarian' | 'vegan';

export interface UserProfile {
  height_cm: number;
  weight_kg: number;
  age: number;
  gender: Gender;
  goal: Goal;
  intensity: Intensity;
  target_weight_change_per_week: number;
  allergies: string[];
  food_dislikes: string[];
  dietary_preference: DietaryPreference;
  medical_conditions: string[];
  metabolic_adjustment_factor: number;
}

export interface User {
  id: string;
  email: string;
  tier: UserTier;
  subscription_status: 'active' | 'canceled' | 'expired' | null;
  trial_ends_at: string | null;
  profile: UserProfile | null;
  has_completed_onboarding: boolean;
}

export interface UsageStats {
  photos_this_week: number;
  photos_today: number;
  chat_today: number;
  program_tweaks_used: number;
}

interface UserContextType {
  user: User | null;
  usage: UsageStats;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (profile: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: () => void;
  refreshUsage: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [usage, setUsage] = useState<UsageStats>({
    photos_this_week: 0,
    photos_today: 0,
    chat_today: 0,
    program_tweaks_used: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const minLaunchDurationMs = 3000;

  // Check for existing session on mount
  useEffect(() => {
    configureRevenueCat().catch((error) => {
      console.warn('RevenueCat configure error:', error);
    });
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    const startTime = Date.now();
    try {
      const token = await SecureStore.getItemAsync('auth_token');
      if (token) {
        // Validate token by fetching user profile
        try {
          const response = await api.getProfile();
          if (response.success && response.user) {
            setUser(response.user);
            loginRevenueCat(response.user.id).catch((error) => {
              console.warn('RevenueCat login error:', error);
            });
            // Also refresh usage stats
            refreshUsage();
          } else {
            // Token invalid, clear it
            await SecureStore.deleteItemAsync('auth_token');
          }
        } catch (error) {
          // Token invalid or expired
          console.log('Token validation failed, clearing session');
          await SecureStore.deleteItemAsync('auth_token');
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
      // DEV ONLY: Test accounts for development testing
      // Remove these before production release
      if (__DEV__ && (email === 'testpro' || email === 'testfree')) {
        const isPro = email === 'testpro';
        const devUser = {
          id: `test-${isPro ? 'pro' : 'free'}-user`,
          email: `${email}@test.com`,
          tier: isPro ? 'pro' : 'free',
          subscription_status: isPro ? 'active' : null,
          trial_ends_at: null,
          profile: {
            height_cm: 175,
            weight_kg: 75,
            age: 30,
            gender: 'male',
            goal: 'lose_weight',
            intensity: 'medium',
            target_weight_change_per_week: 0.5,
            allergies: [],
            food_dislikes: [],
            dietary_preference: 'none',
            medical_conditions: [],
            metabolic_adjustment_factor: 1.0,
          },
          has_completed_onboarding: true,
        } as User;
        setUser(devUser);
        await SecureStore.setItemAsync('auth_token', 'dev-test-token');
        loginRevenueCat(devUser.id).catch((error) => {
          console.warn('RevenueCat login error:', error);
        });
        return;
      }

      const response = await api.login(email, password);

      if (response.success && response.token && response.user) {
        // Store the JWT token
        await SecureStore.setItemAsync('auth_token', response.token);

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

  const signup = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await api.signup(email, password);

      if (response.success && response.token && response.user) {
        // Store the JWT token
        await SecureStore.setItemAsync('auth_token', response.token);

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

  const logout = async () => {
    try {
      await SecureStore.deleteItemAsync('auth_token');
      try {
        await logoutRevenueCat();
      } catch (error) {
        console.warn('RevenueCat logout error:', error);
      }
      setUser(null);
      setUsage({
        photos_this_week: 0,
        photos_today: 0,
        chat_today: 0,
        program_tweaks_used: 0,
      });
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  };

  const updateProfile = async (profileData: Partial<UserProfile>) => {
    if (!user) return;

    try {
      const response = await api.updateProfile(profileData);

      if (response.success) {
        // Update local user state
        setUser({
          ...user,
          profile: {
            ...(user.profile || {}),
            ...profileData,
          } as UserProfile,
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

  const refreshUsage = useCallback(async () => {
    if (!user) return;

    try {
      const response = await api.getUsage();
      if (response.success && response.usage) {
        setUsage(response.usage);
      }
    } catch (error) {
      const status = (error as any)?.response?.status;
      const data = (error as any)?.response?.data;
      const headers = (error as any)?.response?.headers;
      console.error(
        'Refresh usage error:',
        status,
        data || error,
        headers?.['x-amzn-requestid'] || headers?.['x-amzn-request-id'] || headers?.['x-amzn-errortype']
      );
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
