import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import TrendsScreen from '../screens/Profile/TrendsScreen';
import WeeklyRecapScreen from '../screens/Profile/WeeklyRecapScreen';

export type TrendsStackParamList = {
  TrendsMain: undefined;
  WeeklyRecap: { weekStart?: string } | undefined;
};

const Stack = createNativeStackNavigator<TrendsStackParamList>();

export default function TrendsNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="TrendsMain" component={TrendsScreen} />
      <Stack.Screen name="WeeklyRecap" component={WeeklyRecapScreen} />
    </Stack.Navigator>
  );
}
