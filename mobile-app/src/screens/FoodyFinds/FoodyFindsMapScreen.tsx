import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, Platform, Modal, TouchableOpacity } from 'react-native';
import { Text, Button, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { RATE_LIMITS } from '../../config/constants';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { useFoodyFinds } from '../../context/FoodyFindsContext';
import { ServiceStyle } from '../../types/foodyFinds';

type FoodyFindsStackParamList = {
  FoodyFindsMap: undefined;
  FoodyFindsResults: {
    latitude: number;
    longitude: number;
    mealWindow?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    radiusMiles?: number;
    serviceStyle?: ServiceStyle;
  };
};

type NavigationProp = NativeStackNavigationProp<FoodyFindsStackParamList, 'FoodyFindsMap'>;

export default function FoodyFindsMapScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();
  const { user, usage } = useUser();
  const { resetSearch } = useFoodyFinds();

  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('lunch');
  const [selectedRadius, setSelectedRadius] = useState(5);
  const [selectedServiceStyle, setSelectedServiceStyle] = useState<ServiceStyle>('quick_bite');

  const mealOptions = [
    { value: 'breakfast', label: 'Breakfast' },
    { value: 'lunch', label: 'Lunch' },
    { value: 'dinner', label: 'Dinner' },
    { value: 'snack', label: 'Snack' },
  ] as const;
  const radiusOptions = [1, 2, 5, 10];
  const serviceStyleOptions = [
    { value: 'quick_bite', label: 'Quick Bite' },
    { value: 'sit_down', label: 'Sit-Down' },
  ] as const;

  useEffect(() => {
    getLocation();
  }, []);

  const getLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission',
          'We need your location to find restaurants near you.',
          [{ text: 'OK' }]
        );
        setLoading(false);
        return;
      }

      const userLocation = await Location.getCurrentPositionAsync({});
      setLocation(userLocation);
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Could not get your location. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFindRestaurants = async () => {
    // Check if user is Pro
    if (user?.tier !== 'pro') {
      try {
        await showRevenueCatPaywall();
      } catch (error) {
        console.error('RevenueCat paywall error:', error);
        Alert.alert('Upgrade Required', 'Foody Finds is a Pro feature. Upgrade to access restaurant recommendations.');
      }
      return;
    }

    const foodyLimit = RATE_LIMITS.pro.foody_finds_per_month;
    const foodyUsed = usage.foody_finds_used || 0;
    if (Number.isFinite(foodyLimit) && foodyUsed >= foodyLimit) {
      Alert.alert(
        'Foody Finds Limit Reached',
        'You have used all of your Foody Finds searches for this month. Try again after your limit resets.'
      );
      return;
    }

    if (!location) {
      Alert.alert('Location Required', 'Please enable location services to find restaurants.');
      return;
    }

    setShowOptions(true);
  };

  const handleConfirmSearch = () => {
    if (!location) {
      return;
    }

    setSearching(true);
    setShowOptions(false);
    resetSearch();

    navigation.navigate('FoodyFindsResults', {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      mealWindow: selectedMeal,
      radiusMiles: selectedRadius,
      serviceStyle: selectedServiceStyle,
    });

    setSearching(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Getting your location...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!location) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="map-marker-off" size={64} color={theme.colors.onSurfaceVariant} />
          <Text variant="headlineSmall" style={[styles.errorTitle, { color: theme.colors.onBackground }]}>
            Location Unavailable
          </Text>
          <Text variant="bodyMedium" style={[styles.errorText, { color: theme.colors.onSurfaceVariant }]}>
            We need your location to find restaurants near you.
          </Text>
          <Button mode="contained" onPress={getLocation} style={styles.retryButton}>
            Try Again
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top', 'left', 'right']}>
      <MapView
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={styles.map}
        initialRegion={{
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        showsUserLocation
        showsMyLocationButton
      >
        <Marker
          coordinate={{
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          }}
          title="You are here"
        >
          <View style={styles.userMarker}>
            <MaterialCommunityIcons name="account" size={24} color="#FFFFFF" />
          </View>
        </Marker>
      </MapView>

      <View style={styles.overlay}>
        <View style={[styles.headerCard, { backgroundColor: theme.colors.surface }]}>
          <MaterialCommunityIcons name="food" size={32} color={theme.colors.primary} />
          <View style={styles.headerText}>
            <Text variant="titleLarge" style={[styles.title, { color: theme.colors.onSurface }]}>
              Foody Finds
            </Text>
            <Text variant="bodyMedium" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              Discover restaurants that match your macros
            </Text>
          </View>
        </View>

        <Button
          mode="contained"
          onPress={handleFindRestaurants}
          loading={searching}
          disabled={searching}
          style={styles.searchButton}
          contentStyle={styles.searchButtonContent}
          labelStyle={styles.searchButtonLabel}
        >
          {searching ? 'Searching...' : 'Find Foodys'}
        </Button>
      </View>

      <Modal
        visible={showOptions}
        transparent
        animationType="slide"
        onRequestClose={() => setShowOptions(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface }]}>
            <Text variant="titleLarge" style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
              Find Foodys
            </Text>
            <Text variant="bodyMedium" style={[styles.modalSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              What meal are you looking for?
            </Text>
            <View style={styles.optionsWrap}>
              {mealOptions.map((option) => {
                const isSelected = selectedMeal === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.optionChip,
                      {
                        backgroundColor: isSelected ? theme.colors.primary : theme.colors.surfaceVariant,
                        borderColor: isSelected ? theme.colors.primary : theme.colors.outline,
                      },
                    ]}
                    onPress={() => setSelectedMeal(option.value)}
                    activeOpacity={0.8}
                  >
                    <Text
                      variant="labelMedium"
                      style={{ color: isSelected ? theme.colors.onPrimary : theme.colors.onSurface }}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text variant="bodyMedium" style={[styles.modalSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              Quick bite or sit-down?
            </Text>
            <View style={styles.optionsWrap}>
              {serviceStyleOptions.map((option) => {
                const isSelected = selectedServiceStyle === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.optionChip,
                      {
                        backgroundColor: isSelected ? theme.colors.primary : theme.colors.surfaceVariant,
                        borderColor: isSelected ? theme.colors.primary : theme.colors.outline,
                      },
                    ]}
                    onPress={() => setSelectedServiceStyle(option.value)}
                    activeOpacity={0.8}
                  >
                    <Text
                      variant="labelMedium"
                      style={{ color: isSelected ? theme.colors.onPrimary : theme.colors.onSurface }}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text variant="bodyMedium" style={[styles.modalSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              How far should we search?
            </Text>
            <View style={styles.optionsWrap}>
              {radiusOptions.map((radius) => {
                const isSelected = selectedRadius === radius;
                return (
                  <TouchableOpacity
                    key={radius}
                    style={[
                      styles.optionChip,
                      {
                        backgroundColor: isSelected ? theme.colors.primary : theme.colors.surfaceVariant,
                        borderColor: isSelected ? theme.colors.primary : theme.colors.outline,
                      },
                    ]}
                    onPress={() => setSelectedRadius(radius)}
                    activeOpacity={0.8}
                  >
                    <Text
                      variant="labelMedium"
                      style={{ color: isSelected ? theme.colors.onPrimary : theme.colors.onSurface }}
                    >
                      {radius} mi
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <Button mode="text" onPress={() => setShowOptions(false)}>
                Cancel
              </Button>
              <Button mode="contained" onPress={handleConfirmSearch}>
                Search
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    marginTop: 8,
  },
  map: {
    flex: 1,
  },
  userMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#13c8ec',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  headerText: {
    marginLeft: 16,
    flex: 1,
  },
  title: {
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 4,
  },
  searchButton: {
    borderRadius: 12,
  },
  searchButtonContent: {
    paddingVertical: 8,
  },
  searchButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  modalCard: {
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalTitle: {
    fontWeight: '700',
    marginBottom: 8,
  },
  modalSubtitle: {
    marginTop: 8,
    marginBottom: 12,
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
});
