import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, Platform } from 'react-native';
import { Text, Button, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { showRevenueCatPaywall } from '../../services/revenuecat';

type FoodyFindsStackParamList = {
  FoodyFindsMap: undefined;
  FoodyFindsResults: {
    latitude: number;
    longitude: number;
  };
};

type NavigationProp = NativeStackNavigationProp<FoodyFindsStackParamList, 'FoodyFindsMap'>;

export default function FoodyFindsMapScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();
  const { user } = useUser();

  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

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

    if (!location) {
      Alert.alert('Location Required', 'Please enable location services to find restaurants.');
      return;
    }

    setSearching(true);

    // Navigate to results screen
    navigation.navigate('FoodyFindsResults', {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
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
          {searching ? 'Searching...' : 'Find Foody Finds'}
        </Button>
      </View>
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
});
