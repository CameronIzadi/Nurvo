import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';

import FoodyFindsMapScreen from '../screens/FoodyFinds/FoodyFindsMapScreen';
import FoodyFindsResultsScreen from '../screens/FoodyFinds/FoodyFindsResultsScreen';
import RestaurantDetailScreen from '../screens/FoodyFinds/RestaurantDetailScreen';
import { Restaurant } from '../types/foodyFinds';

export type FoodyFindsStackParamList = {
  FoodyFindsMap: undefined;
  FoodyFindsResults: {
    latitude: number;
    longitude: number;
    mealWindow?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    radiusMiles?: number;
    serviceStyle?: 'quick_bite' | 'sit_down';
  };
  RestaurantDetail: {
    restaurant: Restaurant;
  };
};

const Stack = createNativeStackNavigator<FoodyFindsStackParamList>();

export default function FoodyFindsNavigator() {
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
        name="FoodyFindsMap"
        component={FoodyFindsMapScreen}
        options={{ title: 'Foody Finds' }}
      />
      <Stack.Screen
        name="FoodyFindsResults"
        component={FoodyFindsResultsScreen}
        options={{ title: 'Restaurants Near You' }}
      />
      <Stack.Screen
        name="RestaurantDetail"
        component={RestaurantDetailScreen}
        options={{ title: 'Menu Recommendations' }}
      />
    </Stack.Navigator>
  );
}
