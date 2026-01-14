import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Onboarding Screens
import GoalSelectionScreen from '../screens/Onboarding/GoalSelectionScreen';
import SexScreen from '../screens/Onboarding/SexScreen';
import NameScreen from '../screens/Onboarding/NameScreen';
import MotivationScreen from '../screens/Onboarding/MotivationScreen';
import FeaturesScreen from '../screens/Onboarding/FeaturesScreen';
import BirthdayScreen from '../screens/Onboarding/BirthdayScreen';
import HeightScreen from '../screens/Onboarding/HeightScreen';
import CurrentWeightScreen from '../screens/Onboarding/CurrentWeightScreen';
import GoalWeightScreen from '../screens/Onboarding/GoalWeightScreen';
import ActivityLevelScreen from '../screens/Onboarding/ActivityLevelScreen';
import IntensitySelectionScreen from '../screens/Onboarding/IntensitySelectionScreen';
import MedicalConditionsScreen from '../screens/Onboarding/MedicalConditionsScreen';
import DietaryScreen from '../screens/Onboarding/DietaryScreen';
import AllergiesScreen from '../screens/Onboarding/AllergiesScreen';
import DislikesScreen from '../screens/Onboarding/DislikesScreen';
import BeforePhotoScreen from '../screens/Onboarding/BeforePhotoScreen';
import ContactsSyncScreen from '../screens/Onboarding/ContactsSyncScreen';
import UpgradeToProScreen from '../screens/Onboarding/UpgradeToProScreen';
import AuthMethodScreen from '../screens/Onboarding/AuthMethodScreen';
import EmailSignupScreen from '../screens/Onboarding/EmailSignupScreen';

export type OnboardingStackParamList = {
  GoalSelection: undefined;
  Sex: undefined;
  Name: undefined;
  Motivation: undefined;
  Features: undefined;
  Birthday: undefined;
  Height: undefined;
  CurrentWeight: undefined;
  GoalWeight: undefined;
  ActivityLevel: undefined;
  IntensitySelection: undefined;
  MedicalConditions: undefined;
  Dietary: undefined;
  Allergies: undefined;
  Dislikes: undefined;
  BeforePhoto: undefined;
  ContactsSync: undefined;
  UpgradeToPro: undefined;
  AuthMethod: undefined;
  EmailSignup: undefined;
};

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export default function OnboardingNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="GoalSelection"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
      }}
    >
      <Stack.Screen name="GoalSelection" component={GoalSelectionScreen} />
      <Stack.Screen name="Sex" component={SexScreen} />
      <Stack.Screen name="Name" component={NameScreen} />
      <Stack.Screen name="Motivation" component={MotivationScreen} />
      <Stack.Screen name="Features" component={FeaturesScreen} />
      <Stack.Screen name="Birthday" component={BirthdayScreen} />
      <Stack.Screen name="Height" component={HeightScreen} />
      <Stack.Screen name="CurrentWeight" component={CurrentWeightScreen} />
      <Stack.Screen name="GoalWeight" component={GoalWeightScreen} />
      <Stack.Screen name="ActivityLevel" component={ActivityLevelScreen} />
      <Stack.Screen name="IntensitySelection" component={IntensitySelectionScreen} />
      <Stack.Screen name="MedicalConditions" component={MedicalConditionsScreen} />
      <Stack.Screen name="Dietary" component={DietaryScreen} />
      <Stack.Screen name="Allergies" component={AllergiesScreen} />
      <Stack.Screen name="Dislikes" component={DislikesScreen} />
      <Stack.Screen name="BeforePhoto" component={BeforePhotoScreen} />
      <Stack.Screen name="ContactsSync" component={ContactsSyncScreen} />
      <Stack.Screen name="UpgradeToPro" component={UpgradeToProScreen} />
      <Stack.Screen name="AuthMethod" component={AuthMethodScreen} />
      <Stack.Screen name="EmailSignup" component={EmailSignupScreen} />
    </Stack.Navigator>
  );
}
