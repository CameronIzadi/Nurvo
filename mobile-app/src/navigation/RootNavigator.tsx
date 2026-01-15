import React, { useState, useEffect } from 'react';
import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../context/UserContext';

// Launch Screen
import LaunchScreen from '../screens/LaunchScreen';

// Splash Animation Screen
import SplashAnimationScreen from '../screens/Onboarding/SplashAnimationScreen';

// Welcome/Landing Screen
import WelcomeScreen from '../screens/Onboarding/WelcomeScreen';

// Auth Screens
import LoginScreen from '../screens/Auth/LoginScreen';
import LoginMethodScreen from '../screens/Auth/LoginMethodScreen';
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
  LoginMethod: undefined;
  Login: undefined;
  TermsOfService: undefined;
  PrivacyPolicy: undefined;
  Onboarding: undefined;
  UpgradeToPro: undefined;
  Main: undefined;
};

// Wrapper component that checks for upgrade flag on mount
function MainWithUpgradeCheck({ navigation }: NativeStackScreenProps<RootStackParamList, 'Main'>) {
  useEffect(() => {
    const checkUpgradeFlag = async () => {
      try {
        const showUpgrade = await AsyncStorage.getItem('show_upgrade_after_onboarding');
        if (showUpgrade === 'true') {
          await AsyncStorage.removeItem('show_upgrade_after_onboarding');
          // Small delay to ensure navigation is ready
          setTimeout(() => {
            navigation.navigate('UpgradeToPro');
          }, 100);
        }
      } catch (e) {
        // Ignore errors
      }
    };
    checkUpgradeFlag();
  }, [navigation]);

  return <MainTabNavigator />;
}

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { user, isLoading, isAuthenticated } = useUser();
  const [showSplash, setShowSplash] = useState(true);

  if (isLoading) {
    return <LaunchScreen />;
  }

  if (showSplash) {
    return <SplashAnimationScreen onFinish={() => setShowSplash(false)} />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, gestureEnabled: true }}>
      {!isAuthenticated ? (
        // Auth Flow
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen
            name="LoginMethod"
            component={LoginMethodScreen}
            options={{ headerBackTitle: '' }}
          />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen
            name="Onboarding"
            component={OnboardingNavigator}
            options={{ gestureEnabled: false }}
          />
          <Stack.Screen
            name="TermsOfService"
            component={TermsOfServiceScreen}
            options={{
              headerShown: true,
              title: 'Terms of Service',
              headerBackTitle: '',
              headerBackTitleVisible: false,
            }}
          />
          <Stack.Screen
            name="PrivacyPolicy"
            component={PrivacyPolicyScreen}
            options={{
              headerShown: true,
              title: 'Privacy Policy',
              headerBackTitle: '',
              headerBackTitleVisible: false,
            }}
          />
        </>
      ) : !user?.has_completed_onboarding ? (
        // Onboarding Flow (for authenticated users who haven't completed onboarding)
        <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
      ) : (
        // Main App
        <>
          <Stack.Screen name="Main" component={MainWithUpgradeCheck} />
          <Stack.Group screenOptions={{ presentation: 'modal' }}>
            <Stack.Screen name="UpgradeToPro" component={UpgradeToProScreen} />
          </Stack.Group>
        </>
      )}
    </Stack.Navigator>
  );
}
