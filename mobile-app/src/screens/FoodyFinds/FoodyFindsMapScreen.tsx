import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, Platform, Modal, TouchableOpacity, Dimensions } from 'react-native';
import Slider from '@react-native-community/slider';
import { Text, Button, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTheme, useAnimatedBackground } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { RATE_LIMITS } from '../../config/constants';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { useFoodyFinds } from '../../context/FoodyFindsContext';
import { ServiceStyle } from '../../types/foodyFinds';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { darkMapStyle } from '../../config/mapStyles';
import { haptics } from '../../utils/haptics';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type FoodyFindsStackParamList = {
  FoodyFindsMap: undefined;
  FoodyFindsResults: {
    latitude: number;
    longitude: number;
    mealWindow?: 'breakfast' | 'lunch' | 'dinner';
    radiusMiles?: number;
    serviceStyle?: ServiceStyle;
  };
};

type NavigationProp = NativeStackNavigationProp<FoodyFindsStackParamList, 'FoodyFindsMap'>;

export default function FoodyFindsMapScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { theme, appColors, isDark } = useTheme();
  const animatedBg = useAnimatedBackground();
  const { user, usage } = useUser();
  const { resetSearch } = useFoodyFinds();
  const openUpgrade = useUpgradeNavigation();

  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<'breakfast' | 'lunch' | 'dinner'>('lunch');
  const [selectedRadius, setSelectedRadius] = useState(5);
  const [selectedServiceStyle, setSelectedServiceStyle] = useState<ServiceStyle>('quick_bite');

  const mealOptions = [
    { value: 'breakfast', label: 'Breakfast', icon: 'coffee' },
    { value: 'lunch', label: 'Lunch', icon: 'food' },
    { value: 'dinner', label: 'Dinner', icon: 'food-variant' },
  ] as const;

  const serviceStyleOptions = [
    { value: 'quick_bite', label: 'Quick Bite', icon: 'run-fast' },
    { value: 'sit_down', label: 'Sit-Down', icon: 'seat' },
  ] as const;

  const selectedMealLabel = mealOptions.find((option) => option.value === selectedMeal)?.label || 'Lunch';
  const selectedServiceLabel = selectedServiceStyle === 'quick_bite' ? 'Quick Bite' : 'Sit-Down';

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
    if (user?.tier !== 'pro') {
      const didNavigate = openUpgrade();
      if (didNavigate) {
        return;
      }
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

    haptics.medium();
    setSearching(true);
    setShowOptions(false);

    setTimeout(() => {
      resetSearch();

      navigation.navigate('FoodyFindsResults', {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        mealWindow: selectedMeal,
        radiusMiles: selectedRadius,
        serviceStyle: selectedServiceStyle,
      });

      setSearching(false);
    }, 300);
  };

  if (loading) {
    return (
      <Animated.View style={[styles.container, animatedBg]}>
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={appColors.textMuted} />
            <Text variant="bodyLarge" style={[styles.loadingText, { color: appColors.textMuted }]}>
              Getting your location...
            </Text>
          </View>
        </SafeAreaView>
      </Animated.View>
    );
  }

  if (!location) {
    return (
      <Animated.View style={[styles.container, animatedBg]}>
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
          <View style={styles.errorContainer}>
            <View style={[styles.errorIcon, { backgroundColor: appColors.cardItem }]}>
              <MaterialCommunityIcons name="map-marker-off" size={48} color={appColors.textMuted} />
            </View>
            <Text variant="headlineSmall" style={[styles.errorTitle, { color: appColors.text }]}>
              Location Unavailable
            </Text>
            <Text variant="bodyMedium" style={[styles.errorText, { color: appColors.textMuted }]}>
              We need your location to find restaurants near you.
            </Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: isDark ? appColors.surface : '#FFFFFF' }]}
              onPress={getLocation}
            >
              <Text variant="labelLarge" style={{ color: appColors.text }}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.container, animatedBg]}>
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        {/* Header */}
        <View style={styles.header}>
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: appColors.text }]}>
            Foody Finds
          </Text>
          <Text variant="bodyMedium" style={{ color: appColors.textMuted }}>
            Discover restaurants that fit your macros
          </Text>
        </View>

        {/* Map Section */}
        <View style={styles.mapWrapper}>
          <View style={[styles.mapContainer, { backgroundColor: appColors.cardItem }]}>
            <MapView
              provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
              style={styles.map}
              customMapStyle={isDark ? darkMapStyle : undefined}
              initialRegion={{
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }}
              showsUserLocation
              showsMyLocationButton
              scrollEnabled
              zoomEnabled
              rotateEnabled
              pitchEnabled
            >
              <Marker
                coordinate={{
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                }}
              >
                <View style={[styles.userMarker, { backgroundColor: isDark ? '#FFFFFF' : '#18181B' }]}>
                  <MaterialCommunityIcons name="map-marker" size={20} color={isDark ? '#18181B' : '#FFFFFF'} />
                </View>
              </Marker>
            </MapView>

            {/* Location label overlay */}
            <View
              style={[styles.locationLabel, { backgroundColor: isDark ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.9)' }]}
              pointerEvents="none"
            >
              <MaterialCommunityIcons name="crosshairs-gps" size={14} color={appColors.textMuted} />
              <Text variant="labelSmall" style={{ color: appColors.text }}>Your Location</Text>
            </View>
          </View>
        </View>

        {/* Bottom Section */}
        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.bottomSection}>
          {/* Current Selection Summary */}
          <View style={[styles.selectionCard, { backgroundColor: isDark ? appColors.surface : '#FFFFFF' }]}>
            <View style={styles.selectionRow}>
              <View style={styles.selectionItem}>
                <View style={[styles.selectionIcon, { backgroundColor: appColors.cardItem }]}>
                  <MaterialCommunityIcons name="silverware-fork-knife" size={16} color={appColors.text} />
                </View>
                <View style={styles.selectionTextWrap}>
                  <Text variant="labelSmall" style={{ color: appColors.textMuted }}>Meal</Text>
                  <Text variant="bodySmall" style={[styles.selectionValue, { color: appColors.text }]} numberOfLines={1}>
                    {selectedMealLabel}
                  </Text>
                </View>
              </View>

              <View style={[styles.selectionDivider, { backgroundColor: appColors.divider }]} />

              <View style={styles.selectionItem}>
                <View style={[styles.selectionIcon, { backgroundColor: appColors.cardItem }]}>
                  <MaterialCommunityIcons name="store" size={16} color={appColors.text} />
                </View>
                <View style={styles.selectionTextWrap}>
                  <Text variant="labelSmall" style={{ color: appColors.textMuted }}>Style</Text>
                  <Text variant="bodySmall" style={[styles.selectionValue, { color: appColors.text }]} numberOfLines={1}>
                    {selectedServiceLabel}
                  </Text>
                </View>
              </View>

              <View style={[styles.selectionDivider, { backgroundColor: appColors.divider }]} />

              <View style={styles.selectionItem}>
                <View style={[styles.selectionIcon, { backgroundColor: appColors.cardItem }]}>
                  <MaterialCommunityIcons name="map-marker-radius" size={16} color={appColors.text} />
                </View>
                <View style={styles.selectionTextWrap}>
                  <Text variant="labelSmall" style={{ color: appColors.textMuted }}>Radius</Text>
                  <Text variant="bodySmall" style={[styles.selectionValue, { color: appColors.text }]} numberOfLines={1}>
                    {selectedRadius} mi
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Search Button */}
          <TouchableOpacity
            style={[styles.searchButton, { backgroundColor: isDark ? '#FFFFFF' : '#18181B' }]}
            onPress={handleFindRestaurants}
            disabled={searching}
            activeOpacity={0.8}
          >
            {searching ? (
              <ActivityIndicator size="small" color={isDark ? '#18181B' : '#FFFFFF'} />
            ) : (
              <>
                <MaterialCommunityIcons name="magnify" size={22} color={isDark ? '#18181B' : '#FFFFFF'} />
                <Text variant="titleMedium" style={[styles.searchButtonText, { color: isDark ? '#18181B' : '#FFFFFF' }]}>
                  Find Restaurants
                </Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </SafeAreaView>

      {/* Options Modal */}
      <Modal
        visible={showOptions}
        transparent
        animationType="slide"
        onRequestClose={() => setShowOptions(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowOptions(false)}
          />
          <View style={[styles.modalCard, { backgroundColor: isDark ? appColors.surface : '#FFFFFF' }]}>
            <View style={styles.modalHandle} />

            <Text variant="headlineSmall" style={[styles.modalTitle, { color: appColors.text }]}>
              Search Options
            </Text>

            {/* Meal Selection */}
            <Text variant="labelMedium" style={[styles.optionLabel, { color: appColors.textMuted }]}>
              MEAL TYPE
            </Text>
            <View style={styles.optionsRow}>
              {mealOptions.map((option) => {
                const isSelected = selectedMeal === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.optionChip,
                      {
                        backgroundColor: isSelected
                          ? (isDark ? '#FFFFFF' : '#18181B')
                          : appColors.cardItem,
                      },
                    ]}
                    onPress={() => {
                      haptics.selection();
                      setSelectedMeal(option.value);
                    }}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons
                      name={option.icon as any}
                      size={18}
                      color={isSelected ? (isDark ? '#18181B' : '#FFFFFF') : appColors.text}
                    />
                    <Text
                      variant="labelMedium"
                      style={{ color: isSelected ? (isDark ? '#18181B' : '#FFFFFF') : appColors.text }}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Service Style */}
            <Text variant="labelMedium" style={[styles.optionLabel, { color: appColors.textMuted }]}>
              DINING STYLE
            </Text>
            <View style={styles.optionsRow}>
              {serviceStyleOptions.map((option) => {
                const isSelected = selectedServiceStyle === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.optionChipWide,
                      {
                        backgroundColor: isSelected
                          ? (isDark ? '#FFFFFF' : '#18181B')
                          : appColors.cardItem,
                      },
                    ]}
                    onPress={() => {
                      haptics.selection();
                      setSelectedServiceStyle(option.value);
                    }}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons
                      name={option.icon as any}
                      size={18}
                      color={isSelected ? (isDark ? '#18181B' : '#FFFFFF') : appColors.text}
                    />
                    <Text
                      variant="labelMedium"
                      style={{ color: isSelected ? (isDark ? '#18181B' : '#FFFFFF') : appColors.text }}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Radius Slider */}
            <Text variant="labelMedium" style={[styles.optionLabel, { color: appColors.textMuted }]}>
              SEARCH RADIUS
            </Text>
            <View style={[styles.sliderCard, { backgroundColor: appColors.cardItem }]}>
              <Text variant="headlineMedium" style={[styles.radiusValue, { color: appColors.text }]}>
                {selectedRadius} <Text variant="bodyMedium" style={{ color: appColors.textMuted }}>miles</Text>
              </Text>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={10}
                step={1}
                value={selectedRadius}
                onValueChange={setSelectedRadius}
                minimumTrackTintColor={isDark ? '#FFFFFF' : '#18181B'}
                maximumTrackTintColor={appColors.divider}
                thumbTintColor={isDark ? '#FFFFFF' : '#18181B'}
              />
              <View style={styles.sliderLabels}>
                <Text variant="labelSmall" style={{ color: appColors.textMuted }}>1 mi</Text>
                <Text variant="labelSmall" style={{ color: appColors.textMuted }}>10 mi</Text>
              </View>
            </View>

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelButton, { borderColor: appColors.divider }]}
                onPress={() => setShowOptions(false)}
              >
                <Text variant="labelLarge" style={{ color: appColors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, { backgroundColor: isDark ? '#FFFFFF' : '#18181B' }]}
                onPress={handleConfirmSearch}
              >
                <MaterialCommunityIcons name="magnify" size={20} color={isDark ? '#18181B' : '#FFFFFF'} />
                <Text variant="labelLarge" style={{ color: isDark ? '#18181B' : '#FFFFFF' }}>Search</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Animated.View>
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
  errorIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  errorTitle: {
    fontFamily: 'Outfit_600SemiBold',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerTitle: {
    fontFamily: 'Outfit_700Bold',
    marginBottom: 4,
  },
  mapWrapper: {
    flex: 1,
    paddingHorizontal: 20,
  },
  mapContainer: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  userMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  locationLabel: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  bottomSection: {
    padding: 20,
    gap: 16,
  },
  selectionCard: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectionItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  selectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  selectionTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  selectionValue: {
    fontFamily: 'Outfit_600SemiBold',
  },
  selectionDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 8,
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 14,
  },
  searchButtonText: {
    fontFamily: 'Outfit_600SemiBold',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingTop: 12,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontFamily: 'Outfit_700Bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  optionLabel: {
    letterSpacing: 1,
    marginBottom: 12,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  optionChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  optionChipWide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  sliderCard: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 24,
  },
  radiusValue: {
    fontFamily: 'Outfit_700Bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
});
