import React, { useState, useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../context/UserContext';

// Launch Screen
import LaunchScreen from '../screens/LaunchScreen';

// Splash Animation Screen
import SplashAnimationScreen from '../screens/Onboarding/SplashAnimationScreen';

// Welcome/Landing Screen
import WelcomeScreen from '../screens/Onboarding/WelcomeScreen';

// Auth Method Screen
import AuthMethodScreen from '../screens/Onboarding/AuthMethodScreen';

// Auth Screens
import LoginScreen from '../screens/Auth/LoginScreen';
import TermsOfServiceScreen from '../screens/Profile/TermsOfServiceScreen';
import PrivacyPolicyScreen from '../screens/Profile/PrivacyPolicyScreen';

// Onboarding Screens
import OnboardingNavigator from './OnboardingNavigator';
import UpgradeToProScreen from '../screens/Onboarding/UpgradeToProScreen';

// Main App
import MainTabNavigator from './MainTabNavigator';

export type RootStackParamList = {
  SplashAnimation: undefined;
  Welcome: undefined;
  AuthMethod: undefined;
  Login: undefined;
  TermsOfService: undefined;
  PrivacyPolicy: undefined;
  Onboarding: undefined;
  UpgradeToPro: undefined;
  Main: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { user, isLoading, isAuthenticated } = useUser();
  const [hasSeenSplash, setHasSeenSplash] = useState<boolean | null>(null);

  useEffect(() => {
    const checkSplash = async () => {
      try {
        const value = await AsyncStorage.getItem('has_seen_splash');
        setHasSeenSplash(value === 'true');
      } catch (e) {
        setHasSeenSplash(false);
      }
    };
    checkSplash();
  }, []);

  if (isLoading || hasSeenSplash === null) {
    return <LaunchScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SplashAnimation" component={SplashAnimationScreen} />
      {!isAuthenticated ? (
        // Auth Flow
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="AuthMethod" component={AuthMethodScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
          <Stack.Screen
            name="TermsOfService"
            component={TermsOfServiceScreen}
            options={{ headerShown: true, title: 'Terms of Service' }}
          />
          <Stack.Screen
            name="PrivacyPolicy"
            component={PrivacyPolicyScreen}
            options={{ headerShown: true, title: 'Privacy Policy' }}
          />
        </>
      ) : !user?.has_completed_onboarding ? (
        // Onboarding Flow (for authenticated users who haven't completed onboarding)
        <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
      ) : (
        // Main App
        <>
          <Stack.Screen name="Main" component={MainTabNavigator} />
          <Stack.Group screenOptions={{ presentation: 'modal' }}>
            <Stack.Screen name="UpgradeToPro" component={UpgradeToProScreen} />
          </Stack.Group>
        </>
      )}
    </Stack.Navigator>
  );
}
