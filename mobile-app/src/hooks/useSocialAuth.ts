import { useState, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import * as GoogleSignInModule from '@novastera-oss/rn-google-signin';
import { api } from '../services/api';

const GoogleSignIn = GoogleSignInModule.GoogleSignIn;

interface SocialAuthResult {
  success: boolean;
  token?: string;
  user?: any;
  is_new_user?: boolean;
  error?: string;
}

interface UseSocialAuthReturn {
  signInWithGoogle: () => Promise<SocialAuthResult>;
  signInWithApple: () => Promise<SocialAuthResult>;
  isGoogleAvailable: boolean;
  isAppleAvailable: boolean;
  isLoading: boolean;
  error: string | null;
}

// Check if running in Expo Go - Google Sign-In won't work there
const isExpoGo = Constants.appOwnership === 'expo';

// Google OAuth client ID for iOS
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '';

export function useSocialAuth(): UseSocialAuthReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isGoogleAvailable, setIsGoogleAvailable] = useState(false);
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);

  // Check Apple Sign In availability on mount (iOS 13+ only)
  useEffect(() => {
    const checkAppleAvailability = async () => {
      if (Platform.OS === 'ios') {
        const available = await AppleAuthentication.isAvailableAsync();
        setIsAppleAvailable(available);
      }
    };
    checkAppleAvailability();
  }, []);

  // Configure Google Sign In on mount
  useEffect(() => {
    const initGoogleSignIn = async () => {
      // Skip entirely in Expo Go
      if (isExpoGo) {
        setIsGoogleAvailable(false);
        return;
      }

      if (!GOOGLE_IOS_CLIENT_ID) {
        console.log('Google Sign-In: No client ID configured');
        setIsGoogleAvailable(false);
        return;
      }

      try {
        await GoogleSignIn.configure({
          iosClientId: GOOGLE_IOS_CLIENT_ID,
        });
        setIsGoogleAvailable(true);
      } catch (err) {
        console.warn('Google Sign-In configuration failed:', err);
        setIsGoogleAvailable(false);
      }
    };

    initGoogleSignIn();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<SocialAuthResult> => {
    if (isExpoGo) {
      return {
        success: false,
        error: 'Google Sign-In requires a development build'
      };
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await GoogleSignIn.signIn();

      if (!response.idToken) {
        throw new Error('No ID token received from Google');
      }

      const authResult = await api.socialAuth(
        'google',
        response.idToken,
        response.user?.name || undefined
      );

      if (authResult.success) {
        return {
          success: true,
          token: authResult.token,
          user: authResult.user,
          is_new_user: authResult.is_new_user,
        };
      } else {
        throw new Error(authResult.error || 'Authentication failed');
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Google Sign In failed';
      setError(errorMessage);

      if (err.code === 'SIGN_IN_CANCELLED' || err.message?.includes('cancelled')) {
        return { success: false, error: 'cancelled' };
      }

      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signInWithApple = useCallback(async (): Promise<SocialAuthResult> => {
    if (Platform.OS !== 'ios') {
      return { success: false, error: 'Apple Sign In is only available on iOS' };
    }

    setIsLoading(true);
    setError(null);

    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        throw new Error('No identity token received from Apple');
      }

      let fullName: string | undefined;
      if (credential.fullName) {
        const nameParts = [
          credential.fullName.givenName,
          credential.fullName.familyName,
        ].filter(Boolean);
        if (nameParts.length > 0) {
          fullName = nameParts.join(' ');
        }
      }

      const authResult = await api.socialAuth(
        'apple',
        credential.identityToken,
        fullName
      );

      if (authResult.success) {
        return {
          success: true,
          token: authResult.token,
          user: authResult.user,
          is_new_user: authResult.is_new_user,
        };
      } else {
        throw new Error(authResult.error || 'Authentication failed');
      }
    } catch (err: any) {
      if (err.code === 'ERR_REQUEST_CANCELED') {
        return { success: false, error: 'cancelled' };
      }

      const errorMessage = err.message || 'Apple Sign In failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    signInWithGoogle,
    signInWithApple,
    isGoogleAvailable,
    isAppleAvailable,
    isLoading,
    error,
  };
}
