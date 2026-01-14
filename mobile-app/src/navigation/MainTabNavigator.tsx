import React from 'react';
import { View, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

// Screens
import HomeScreen from '../screens/Home/HomeScreen';
import FoodTrackingScreen from '../screens/FoodTracking/FoodTrackingScreen';
import TrendsNavigator from './TrendsNavigator';
import FoodyFindsNavigator from './FoodyFindsNavigator';
import ProfileNavigator from './ProfileNavigator';

export type MainTabParamList = {
  Home: { toast?: string } | undefined;
  FoodTracking: { mealType?: 'breakfast' | 'lunch' | 'dinner' } | undefined;
  Trends: undefined;
  FoodyFinds: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

// Custom elevated Snap button component
function SnapButton({
  onPress,
  theme,
  accentColor,
  iconColor,
}: {
  onPress: () => void;
  theme: any;
  accentColor: string;
  iconColor: string;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.snapButton,
        {
          backgroundColor: accentColor,
          borderColor: theme.colors.surface,
          shadowColor: accentColor,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <MaterialCommunityIcons name="camera" size={28} color={iconColor} />
    </TouchableOpacity>
  );
}

export default function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const tabBarActiveTintColor = theme.dark ? '#FFFFFF' : '#000000';
  const tabBarInactiveTintColor = theme.dark ? '#8A8A8A' : '#969696';
  const tabBarBackgroundColor = theme.dark ? theme.colors.background : '#F0F0F0';
  const snapButtonColor = tabBarActiveTintColor;
  const snapIconColor = theme.dark ? '#000000' : '#FFFFFF';

  // Calculate proper tab bar height accounting for safe area
  const tabBarHeight = 70 + (Platform.OS === 'ios' ? insets.bottom : 0);

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: tabBarActiveTintColor,
        tabBarInactiveTintColor: tabBarInactiveTintColor,
        tabBarStyle: {
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 8,
          paddingTop: 8,
          height: tabBarHeight,
          backgroundColor: tabBarBackgroundColor,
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
        name="Trends"
        component={TrendsNavigator}
        options={{
          tabBarLabel: 'Trends',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'chart-line-variant' : 'chart-line'}
              color={color}
              size={24}
            />
          ),
        }}
        listeners={({ navigation, route }) => ({
          tabPress: (e) => {
            // Prevent default to avoid briefly showing nested screen
            e.preventDefault();
            // Reset to TrendsMain when tab is pressed
            navigation.navigate('Trends', { screen: 'TrendsMain' });
          },
        })}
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
                accentColor={snapButtonColor}
                iconColor={snapIconColor}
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
        component={FoodyFindsNavigator}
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
