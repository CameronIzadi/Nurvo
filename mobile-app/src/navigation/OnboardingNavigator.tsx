import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useUser } from '../context/UserContext';

// Onboarding Screens
import SignUpScreen from '../screens/Onboarding/SignUpScreen';
import GoalSelectionScreen from '../screens/Onboarding/GoalSelectionScreen';
import ActivityLevelScreen from '../screens/Onboarding/ActivityLevelScreen';
import IntensitySelectionScreen from '../screens/Onboarding/IntensitySelectionScreen';
import PersonalInfoScreen from '../screens/Onboarding/PersonalInfoScreen';
import MedicalConditionsScreen from '../screens/Onboarding/MedicalConditionsScreen';
import AllergiesScreen from '../screens/Onboarding/AllergiesScreen';
import ContactsSyncScreen from '../screens/Onboarding/ContactsSyncScreen';
import UpgradeToProScreen from '../screens/Onboarding/UpgradeToProScreen';

export type OnboardingStackParamList = {
  SignUp: undefined;
  GoalSelection: undefined;
  ActivityLevel: undefined;
  IntensitySelection: undefined;
  PersonalInfo: undefined;
  MedicalConditions: undefined;
  Allergies: undefined;
  ContactsSync: undefined;
  UpgradeToPro: undefined;
};

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export default function OnboardingNavigator() {
  const { isAuthenticated } = useUser();

  // If user is already authenticated, skip SignUp and start from GoalSelection
  const initialRouteName = isAuthenticated ? 'GoalSelection' : 'SignUp';

  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="GoalSelection" component={GoalSelectionScreen} />
      <Stack.Screen name="ActivityLevel" component={ActivityLevelScreen} />
      <Stack.Screen name="IntensitySelection" component={IntensitySelectionScreen} />
      <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} />
      <Stack.Screen name="MedicalConditions" component={MedicalConditionsScreen} />
      <Stack.Screen name="Allergies" component={AllergiesScreen} />
      <Stack.Screen name="ContactsSync" component={ContactsSyncScreen} />
      <Stack.Screen name="UpgradeToPro" component={UpgradeToProScreen} />
    </Stack.Navigator>
  );
}
