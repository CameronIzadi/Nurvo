import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useUser } from '../context/UserContext';

// Launch Screen
import LaunchScreen from '../screens/LaunchScreen';

// Auth Screens
import LoginScreen from '../screens/Auth/LoginScreen';
import SignupScreen from '../screens/Auth/SignupScreen';
import TermsOfServiceScreen from '../screens/Profile/TermsOfServiceScreen';
import PrivacyPolicyScreen from '../screens/Profile/PrivacyPolicyScreen';

// Onboarding Screens
import OnboardingNavigator from './OnboardingNavigator';

// Main App
import MainTabNavigator from './MainTabNavigator';

export type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  TermsOfService: undefined;
  PrivacyPolicy: undefined;
  Onboarding: undefined;
  Main: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { user, isLoading, isAuthenticated } = useUser();

  if (isLoading) {
    return <LaunchScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        // Auth Flow
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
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
        // Onboarding Flow
        <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
      ) : (
        // Main App
        <Stack.Screen name="Main" component={MainTabNavigator} />
      )}
    </Stack.Navigator>
  );
}
