import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { Restaurant, MacroSnapshot } from '../../types/foodyFinds';
import { searchNearbyRestaurants } from '../../services/googlePlaces';

type FoodyFindsStackParamList = {
  FoodyFindsMap: undefined;
  FoodyFindsResults: {
    latitude: number;
    longitude: number;
  };
  RestaurantDetail: {
    restaurant: Restaurant;
  };
};

type RouteProps = RouteProp<FoodyFindsStackParamList, 'FoodyFindsResults'>;
type NavigationProp = NativeStackNavigationProp<FoodyFindsStackParamList, 'FoodyFindsResults'>;

export default function FoodyFindsResultsScreen() {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();
  const { user } = useUser();
  const tabBarHeight = useBottomTabBarHeight();

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [remainingMacros, setRemainingMacros] = useState<MacroSnapshot>({
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
  });

  const { latitude, longitude } = route.params;

  useEffect(() => {
    const init = async () => {
      const macros = calculateRemainingMacros();
      setLoading(true);
      await loadRestaurants(macros);
    };

    init();
  }, []);

  const calculateRemainingMacros = () => {
    // Mock calculation - in production, fetch from daily log
    // For now, using sample remaining macros
    const macros = {
      calories: 1200,
      protein_g: 80,
      carbs_g: 120,
      fat_g: 40,
    };
    setRemainingMacros(macros);
    return macros;
  };

  const loadRestaurants = async (macros: MacroSnapshot) => {
    try {
      const results = await searchNearbyRestaurants(latitude, longitude, macros);
      setRestaurants(results);
    } catch (error) {
      console.error('Error loading restaurants:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Finding your perfect matches...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const featuredRestaurant = restaurants.length > 0 ? restaurants[0] : null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
        {/* Macro Snapshot Cards */}
        <View style={styles.macroGrid}>
          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.macroCard}
          >
            <MaterialCommunityIcons name="fire" size={24} color="#FF6B35" />
            <Text variant="headlineSmall" style={styles.macroValue}>
              {remainingMacros.calories}
            </Text>
            <Text variant="bodySmall" style={styles.macroLabel}>
              Calories Left
            </Text>
          </LinearGradient>

          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.macroCard}
          >
            <MaterialCommunityIcons name="food-drumstick" size={24} color="#13c8ec" />
            <Text variant="headlineSmall" style={styles.macroValue}>
              {remainingMacros.protein_g}g
            </Text>
            <Text variant="bodySmall" style={styles.macroLabel}>
              Protein Left
            </Text>
          </LinearGradient>

          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.macroCard}
          >
            <MaterialCommunityIcons name="bread-slice" size={24} color="#FFC107" />
            <Text variant="headlineSmall" style={styles.macroValue}>
              {remainingMacros.carbs_g}g
            </Text>
            <Text variant="bodySmall" style={styles.macroLabel}>
              Carbs Left
            </Text>
          </LinearGradient>

          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.macroCard}
          >
            <MaterialCommunityIcons name="water" size={24} color="#FF9800" />
            <Text variant="headlineSmall" style={styles.macroValue}>
              {remainingMacros.fat_g}g
            </Text>
            <Text variant="bodySmall" style={styles.macroLabel}>
              Fat Left
            </Text>
          </LinearGradient>
        </View>

        {/* Featured Match */}
        {featuredRestaurant && (
          <>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="star" size={22} color="#FFC107" />
              <Text variant="titleLarge" style={styles.sectionTitle}>
                Top Match
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation.navigate('RestaurantDetail', { restaurant: featuredRestaurant })}
            >
              <LinearGradient
                colors={['#1E3A5F', '#2A4A6F']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.featuredCard}
              >
                <View style={styles.matchBadge}>
                  <MaterialCommunityIcons name="check-circle" size={16} color="#4CAF50" />
                  <Text variant="labelMedium" style={styles.matchText}>
                    {featuredRestaurant.match_score}% Match
                  </Text>
                </View>

                <Text variant="headlineLarge" style={styles.featuredName}>
                  {featuredRestaurant.name}
                </Text>

                <View style={styles.featuredInfo}>
                  <MaterialCommunityIcons name="silverware-fork-knife" size={18} color="#90CAF9" />
                  <Text variant="bodyMedium" style={styles.infoText}>
                    {featuredRestaurant.cuisine}
                  </Text>
                  <MaterialCommunityIcons name="map-marker" size={18} color="#90CAF9" style={styles.infoSpacer} />
                  <Text variant="bodyMedium" style={styles.infoText}>
                    {featuredRestaurant.distance_miles.toFixed(1)} mi
                  </Text>
                  <Text variant="bodyMedium" style={[styles.priceLevel, styles.infoSpacer]}>
                    {'$'.repeat(featuredRestaurant.price_level)}
                  </Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </>
        )}

        {/* Restaurant List */}
        {restaurants.length > 1 && (
          <>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="food" size={22} color="#13c8ec" />
              <Text variant="titleLarge" style={styles.sectionTitle}>
                All Matches
              </Text>
            </View>

            {restaurants.slice(1).map((restaurant) => (
              <LinearGradient
                key={restaurant.id}
                colors={['#263238', '#2C3942']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.restaurantCard}
              >
                <View style={styles.restaurantHeader}>
                  <View style={styles.restaurantLeft}>
                    <Text variant="titleMedium" style={styles.restaurantName}>
                      {restaurant.name}
                    </Text>
                    <View style={styles.restaurantMeta}>
                      <Text variant="bodySmall" style={styles.metaText}>
                        {restaurant.cuisine}
                      </Text>
                      <Text variant="bodySmall" style={styles.metaDot}>
                        •
                      </Text>
                      <Text variant="bodySmall" style={styles.metaText}>
                        {restaurant.distance_miles.toFixed(1)} mi
                      </Text>
                      <Text variant="bodySmall" style={styles.metaDot}>
                        •
                      </Text>
                      <Text variant="bodySmall" style={styles.priceLevel}>
                        {'$'.repeat(restaurant.price_level)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.matchScore}>
                    <Text variant="titleLarge" style={styles.scoreValue}>
                      {restaurant.match_score}%
                    </Text>
                    <Text variant="bodySmall" style={styles.scoreLabel}>
                      match
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            ))}
          </>
        )}

        {restaurants.length === 0 && (
          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyCard}
          >
            <MaterialCommunityIcons name="map-marker-off" size={64} color="#546E7A" />
            <Text variant="titleMedium" style={styles.emptyTitle}>
              No Restaurants Found
            </Text>
            <Text variant="bodyMedium" style={styles.emptyText}>
              We couldn't find any restaurants in your area. Try a different location.
            </Text>
          </LinearGradient>
        )}
      </ScrollView>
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
  scrollContent: {
    padding: 20,
  },

  // Macro Grid
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  macroCard: {
    flex: 1,
    minWidth: '47%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  macroValue: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginTop: 8,
  },
  macroLabel: {
    color: '#90A4AE',
    marginTop: 4,
  },

  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
  },

  // Featured Card
  featuredCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#4CAF50',
    marginBottom: 12,
    gap: 6,
  },
  matchText: {
    color: '#4CAF50',
    fontWeight: '700',
  },
  featuredName: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    marginBottom: 16,
    fontSize: 28,
  },
  featuredInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    color: '#90CAF9',
  },
  infoSpacer: {
    marginLeft: 8,
  },
  priceLevel: {
    color: '#FFC107',
    fontWeight: '600',
  },

  // Restaurant Cards
  restaurantCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
  },
  restaurantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  restaurantLeft: {
    flex: 1,
  },
  restaurantName: {
    color: '#E8EEF2',
    fontWeight: '600',
    marginBottom: 6,
  },
  restaurantMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: '#90A4AE',
  },
  metaDot: {
    color: '#546E7A',
  },
  matchScore: {
    alignItems: 'center',
    marginLeft: 12,
  },
  scoreValue: {
    color: '#13c8ec',
    fontWeight: 'bold',
  },
  scoreLabel: {
    color: '#78909C',
  },

  // Empty State
  emptyCard: {
    padding: 48,
    borderRadius: 20,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#E8EEF2',
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    color: '#90A4AE',
    textAlign: 'center',
  },
});
