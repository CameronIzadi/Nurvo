import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Onboarding Screens
import WelcomeScreen from '../screens/Onboarding/WelcomeScreen';
import GoalSelectionScreen from '../screens/Onboarding/GoalSelectionScreen';
import IntensitySelectionScreen from '../screens/Onboarding/IntensitySelectionScreen';
import PersonalInfoScreen from '../screens/Onboarding/PersonalInfoScreen';
import MedicalConditionsScreen from '../screens/Onboarding/MedicalConditionsScreen';
import AllergiesScreen from '../screens/Onboarding/AllergiesScreen';

export type OnboardingStackParamList = {
  Welcome: undefined;
  GoalSelection: undefined;
  IntensitySelection: undefined;
  PersonalInfo: undefined;
  MedicalConditions: undefined;
  Allergies: undefined;
};

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export default function OnboardingNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="GoalSelection" component={GoalSelectionScreen} />
      <Stack.Screen name="IntensitySelection" component={IntensitySelectionScreen} />
      <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} />
      <Stack.Screen name="MedicalConditions" component={MedicalConditionsScreen} />
      <Stack.Screen name="Allergies" component={AllergiesScreen} />
    </Stack.Navigator>
  );
}
