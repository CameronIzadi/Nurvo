import React from 'react';
import { View, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

// Screens
import HomeScreen from '../screens/Home/HomeScreen';
import FoodTrackingScreen from '../screens/FoodTracking/FoodTrackingScreen';
import ChatScreen from '../screens/Chat/ChatScreen';
import FoodyFindsScreen from '../screens/FoodyFinds/FoodyFindsScreen';
import ProfileNavigator from './ProfileNavigator';

export type MainTabParamList = {
  Home: undefined;
  FoodTracking: undefined;
  Chat: undefined;
  FoodyFinds: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

// Custom elevated Snap button component
function SnapButton({ onPress, theme }: { onPress: () => void; theme: any }) {
  return (
    <TouchableOpacity
      style={[
        styles.snapButton,
        {
          backgroundColor: theme.colors.primary,
          borderColor: theme.colors.surface,
          shadowColor: theme.colors.primary,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <MaterialCommunityIcons name="camera" size={28} color={theme.dark ? '#101f22' : '#000000'} />
    </TouchableOpacity>
  );
}

export default function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  // Calculate proper tab bar height accounting for safe area
  const tabBarHeight = 70 + (Platform.OS === 'ios' ? insets.bottom : 0);

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: {
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 8,
          paddingTop: 8,
          height: tabBarHeight,
          backgroundColor: theme.dark ? 'rgba(25, 47, 51, 0.95)' : theme.colors.surface,
          borderTopWidth: 1,
          borderTopColor: theme.colors.outline,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
        },
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'view-dashboard' : 'view-dashboard-outline'}
              color={color}
              size={24}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          tabBarLabel: 'AI Coach',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'robot' : 'robot-outline'}
              color={color}
              size={24}
            />
          ),
        }}
      />
      <Tab.Screen
        name="FoodTracking"
        component={FoodTrackingScreen}
        options={{
          tabBarLabel: 'Snap',
          tabBarStyle: { display: 'none' },
          tabBarIcon: () => null,
          tabBarButton: (props) => (
            <View style={styles.snapButtonContainer}>
              <SnapButton
                onPress={() => props.onPress?.({} as any)}
                theme={theme}
              />
              <View style={styles.snapLabelContainer}>
                <MaterialCommunityIcons
                  name="camera"
                  size={0}
                  color="transparent"
                />
              </View>
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="FoodyFinds"
        component={FoodyFindsScreen}
        options={{
          tabBarLabel: 'Foody Finds',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'map-search' : 'map-search-outline'}
              color={color}
              size={24}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileNavigator}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'account' : 'account-outline'}
              color={color}
              size={24}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  snapButtonContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  snapButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
    borderWidth: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
  },
  snapLabelContainer: {
    marginTop: 4,
  },
});
