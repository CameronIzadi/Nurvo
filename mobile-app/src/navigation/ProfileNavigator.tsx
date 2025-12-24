import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ProfileScreen from '../screens/Profile/ProfileScreen';
import ViewProgramScreen from '../screens/Profile/ViewProgramScreen';
import PersonalInfoScreen from '../screens/Profile/PersonalInfoScreen';
import AllergiesPreferencesScreen from '../screens/Profile/AllergiesPreferencesScreen';
import MedicalConditionsEditScreen from '../screens/Profile/MedicalConditionsEditScreen';

export type ProfileStackParamList = {
  ProfileMain: undefined;
  ViewProgram: undefined;
  PersonalInfo: undefined;
  AllergiesPreferences: undefined;
  MedicalConditionsEdit: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: '#FAFAFA',
        },
        headerTintColor: '#4CAF50',
        headerTitleStyle: {
          fontWeight: '600',
          color: '#212121',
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
        name="ViewProgram"
        component={ViewProgramScreen}
        options={{ title: 'My Program' }}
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
    </Stack.Navigator>
  );
}
