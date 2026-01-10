import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, Platform, Modal, TouchableOpacity } from 'react-native';
import Slider from '@react-native-community/slider';
import { Text, Button, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { RATE_LIMITS } from '../../config/constants';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { useFoodyFinds } from '../../context/FoodyFindsContext';
import { ServiceStyle } from '../../types/foodyFinds';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { darkMapStyle } from '../../config/mapStyles';
import { Card } from '../../components';
import { haptics } from '../../utils/haptics';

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
    { value: 'breakfast', label: 'Breakfast' },
    { value: 'lunch', label: 'Lunch' },
    { value: 'dinner', label: 'Dinner' },
  ] as const;
  const serviceStyleOptions = [
    { value: 'quick_bite', label: 'Quick Bite' },
    { value: 'sit_down', label: 'Sit-Down' },
  ] as const;
  const selectedMealLabel =
    mealOptions.find((option) => option.value === selectedMeal)?.label || 'Lunch';
  const selectedServiceLabel = selectedServiceStyle === 'quick_bite' ? 'Quick Bite' : 'Sit-Down';

  const buttonColor = isDark ? '#FFFFFF' : '#000000';
  const buttonTextColor = isDark ? '#000000' : '#FFFFFF';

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

    // Wait for modal slide-down animation to complete before navigating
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
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: appColors.textMuted }]}>
            Getting your location...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!location) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="map-marker-off" size={64} color={appColors.textMuted} />
          <Text variant="headlineSmall" style={[styles.errorTitle, { color: appColors.text }]}>
            Location Unavailable
          </Text>
          <Text variant="bodyMedium" style={[styles.errorText, { color: appColors.textMuted }]}>
            We need your location to find restaurants near you.
          </Text>
          <Button mode="contained" onPress={getLocation} style={styles.retryButton} buttonColor={appColors.surface} textColor={appColors.text}>
            Try Again
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
      <View style={styles.mapContainer}>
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
        >
          <Marker
            coordinate={{
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            }}
            title="You are here"
          >
            <View style={[styles.userMarker, { backgroundColor: appColors.primary }]}>
              <MaterialCommunityIcons name="account" size={24} color="#FFFFFF" />
            </View>
          </Marker>
        </MapView>
      </View>

      <View style={styles.sheetWrapper}>
        <Card variant="primary" style={styles.sheetCard}>
          <View style={styles.headerRow}>
            <View style={[styles.iconBadge, { backgroundColor: appColors.cardItem }]}>
              <MaterialCommunityIcons name="food" size={22} color={buttonColor} />
            </View>
            <View style={styles.headerText}>
              <Text variant="bodyMedium" style={[styles.subtitle, { color: appColors.textMuted }]}>
                Discover restaurants that match your macros.
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={[styles.metaChip, { backgroundColor: appColors.cardItem }]}>
              <MaterialCommunityIcons name="silverware-fork-knife" size={14} color={appColors.textMuted} />
              <Text variant="labelSmall" style={[styles.metaText, { color: appColors.cardText }]}>
                {selectedMealLabel}
              </Text>
            </View>
            <View style={[styles.metaChip, { backgroundColor: appColors.cardItem }]}>
              <MaterialCommunityIcons name="store" size={14} color={appColors.textMuted} />
              <Text variant="labelSmall" style={[styles.metaText, { color: appColors.cardText }]}>
                {selectedServiceLabel}
              </Text>
            </View>
            <View style={[styles.metaChip, { backgroundColor: appColors.cardItem }]}>
              <MaterialCommunityIcons name="map-marker-radius" size={14} color={appColors.textMuted} />
              <Text variant="labelSmall" style={[styles.metaText, { color: appColors.cardText }]}>
                {selectedRadius} mi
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
            buttonColor={buttonColor}
            textColor={buttonTextColor}
          >
            {searching ? 'Searching...' : 'Find Foodys'}
          </Button>
        </Card>
      </View>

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
          <LinearGradient colors={appColors.cardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalCard}>
            <Text variant="titleLarge" style={[styles.modalTitle, { color: appColors.cardText }]}>
              Find Foodys
            </Text>
            <Text variant="bodyMedium" style={[styles.modalSubtitle, { color: appColors.textMuted }]}>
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
                        backgroundColor: isSelected ? appColors.surface : appColors.cardItem,
                        borderColor: isSelected ? appColors.textMuted : appColors.cardItem,
                      },
                    ]}
                    onPress={() => {
                      haptics.selection();
                      setSelectedMeal(option.value);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text
                      variant="labelMedium"
                      style={{ color: isSelected ? appColors.text : appColors.cardText }}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text variant="bodyMedium" style={[styles.modalSubtitle, { color: appColors.textMuted }]}>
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
                        backgroundColor: isSelected ? appColors.surface : appColors.cardItem,
                        borderColor: isSelected ? appColors.textMuted : appColors.cardItem,
                      },
                    ]}
                    onPress={() => {
                      haptics.selection();
                      setSelectedServiceStyle(option.value);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text
                      variant="labelMedium"
                      style={{ color: isSelected ? appColors.text : appColors.cardText }}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text variant="bodyMedium" style={[styles.modalSubtitle, { color: appColors.textMuted }]}>
              How far should we search?
            </Text>
            <View style={styles.sliderContainer}>
              <View style={styles.sliderLabelRow}>
                <Text variant="labelSmall" style={{ color: appColors.textMuted }}>1 mi</Text>
                <Text variant="titleMedium" style={{ color: appColors.text }}>{selectedRadius} mi</Text>
                <Text variant="labelSmall" style={{ color: appColors.textMuted }}>10 mi</Text>
              </View>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={10}
                step={1}
                value={selectedRadius}
                onValueChange={setSelectedRadius}
                minimumTrackTintColor={buttonColor}
                maximumTrackTintColor={appColors.cardItem}
                thumbTintColor={buttonColor}
              />
            </View>

            <View style={styles.modalActions}>
              <Button mode="text" onPress={() => setShowOptions(false)} textColor={appColors.textMuted}>
                Cancel
              </Button>
              <Button mode="contained" onPress={handleConfirmSearch} buttonColor={buttonColor} textColor={buttonTextColor}>
                Search
              </Button>
            </View>
          </LinearGradient>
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
  mapContainer: {
    flex: 1,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
  },
  userMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  sheetWrapper: {
    padding: 20,
    paddingTop: 16,
  },
  sheetCard: {
    padding: 20,
    borderRadius: 20,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  metaText: {
    fontWeight: '600',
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
    backgroundColor: 'transparent',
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
  sliderContainer: {
    marginBottom: 16,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  slider: {
    width: '100%',
    height: 40,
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