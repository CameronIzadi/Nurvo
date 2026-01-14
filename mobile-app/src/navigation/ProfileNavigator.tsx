import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';

import ProfileScreen from '../screens/Profile/ProfileScreen';
import PersonalInfoScreen from '../screens/Profile/PersonalInfoScreen';
import AllergiesPreferencesScreen from '../screens/Profile/AllergiesPreferencesScreen';
import MedicalConditionsEditScreen from '../screens/Profile/MedicalConditionsEditScreen';
import MealLogScreen from '../screens/Profile/MealLogScreen';
import MealPhotoGalleryScreen from '../screens/Profile/MealPhotoGalleryScreen';
import PrivacyPolicyScreen from '../screens/Profile/PrivacyPolicyScreen';
import TermsOfServiceScreen from '../screens/Profile/TermsOfServiceScreen';
import HelpSupportScreen from '../screens/Profile/HelpSupportScreen';
import FeedbackScreen from '../screens/Profile/FeedbackScreen';

export type ProfileStackParamList = {
  ProfileMain: undefined;
  PersonalInfo: undefined;
  AllergiesPreferences: undefined;
  MedicalConditionsEdit: undefined;
  MealLog: undefined;
  MealPhotoGallery: undefined;
  PrivacyPolicy: undefined;
  TermsOfService: undefined;
  HelpSupport: undefined;
  Feedback: undefined;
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
        headerBackTitle: '',
        headerBackTitleVisible: false,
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
      <Stack.Screen
        name="Feedback"
        component={FeedbackScreen}
        options={{ title: 'Feedback & Bug Report' }}
      />
    </Stack.Navigator>
  );
}
