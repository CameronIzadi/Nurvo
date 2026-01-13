import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import TrendsScreen from '../screens/Profile/TrendsScreen';
import WeeklyRecapScreen from '../screens/Profile/WeeklyRecapScreen';
import LeaderboardScreen from '../screens/Profile/LeaderboardScreen';

export type TrendsStackParamList = {
  TrendsMain: undefined;
  WeeklyRecap: { weekStart?: string } | undefined;
  Leaderboard: undefined;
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
      <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
    </Stack.Navigator>
  );
}
