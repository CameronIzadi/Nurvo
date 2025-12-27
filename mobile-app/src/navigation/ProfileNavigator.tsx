import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';

import ProfileScreen from '../screens/Profile/ProfileScreen';
import PersonalInfoScreen from '../screens/Profile/PersonalInfoScreen';
import AllergiesPreferencesScreen from '../screens/Profile/AllergiesPreferencesScreen';
import MedicalConditionsEditScreen from '../screens/Profile/MedicalConditionsEditScreen';
import WeightHistoryScreen from '../screens/Profile/WeightHistoryScreen';
import MealLogScreen from '../screens/Profile/MealLogScreen';
import MealPhotoGalleryScreen from '../screens/Profile/MealPhotoGalleryScreen';
import PrivacyPolicyScreen from '../screens/Profile/PrivacyPolicyScreen';
import TermsOfServiceScreen from '../screens/Profile/TermsOfServiceScreen';
import HelpSupportScreen from '../screens/Profile/HelpSupportScreen';
import TrendsScreen from '../screens/Profile/TrendsScreen';
import WeeklyRecapScreen from '../screens/Profile/WeeklyRecapScreen';

export type ProfileStackParamList = {
  ProfileMain: undefined;
  PersonalInfo: undefined;
  AllergiesPreferences: undefined;
  MedicalConditionsEdit: undefined;
  WeightHistory: undefined;
  Trends: undefined;
  MealLog: undefined;
  MealPhotoGallery: undefined;
  WeeklyRecap: { weekStart?: string } | undefined;
  PrivacyPolicy: undefined;
  TermsOfService: undefined;
  HelpSupport: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileNavigator() {
  const { theme } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: theme.colors.background,
        },
        headerTintColor: theme.colors.primary,
        headerTitleStyle: {
          fontWeight: '600',
          color: theme.colors.onBackground,
        },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="ProfileMain"
        component={ProfileScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="PersonalInfo"
        component={PersonalInfoScreen}
        options={{ title: 'Personal Info' }}
      />
      <Stack.Screen
        name="AllergiesPreferences"
        component={AllergiesPreferencesScreen}
        options={{ title: 'Allergies & Preferences' }}
      />
      <Stack.Screen
        name="MedicalConditionsEdit"
        component={MedicalConditionsEditScreen}
        options={{ title: 'Medical Conditions' }}
      />
      <Stack.Screen
        name="WeightHistory"
        component={WeightHistoryScreen}
        options={{ title: 'Weight History' }}
      />
      <Stack.Screen
        name="Trends"
        component={TrendsScreen}
        options={{ title: 'Trends' }}
      />
      <Stack.Screen
        name="MealLog"
        component={MealLogScreen}
        options={{ title: 'Meal Log' }}
      />
      <Stack.Screen
        name="MealPhotoGallery"
        component={MealPhotoGalleryScreen}
        options={{ title: 'Meal Gallery' }}
      />
      <Stack.Screen
        name="WeeklyRecap"
        component={WeeklyRecapScreen}
        options={{ title: 'Weekly Recap' }}
      />
      <Stack.Screen
        name="PrivacyPolicy"
        component={PrivacyPolicyScreen}
        options={{ title: 'Privacy Policy' }}
      />
      <Stack.Screen
        name="TermsOfService"
        component={TermsOfServiceScreen}
        options={{ title: 'Terms of Service' }}
      />
      <Stack.Screen
        name="HelpSupport"
        component={HelpSupportScreen}
        options={{ title: 'Help & Support' }}
      />
    </Stack.Navigator>
  );
}
