import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFoodyFinds } from '../../context/FoodyFindsContext';
import { MenuItem, Restaurant, ServiceStyle } from '../../types/foodyFinds';
import { api } from '../../services/api';

type FoodyFindsStackParamList = {
  FoodyFindsMap: undefined;
  FoodyFindsResults: {
    latitude: number;
    longitude: number;
    mealWindow?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    radiusMiles?: number;
  };
  RestaurantDetail: {
    restaurant: Restaurant;
  };
};

type RouteProps = RouteProp<FoodyFindsStackParamList, 'RestaurantDetail'>;

const formatServiceStyle = (serviceStyle?: ServiceStyle | null) => {
  if (serviceStyle === 'quick_bite') return 'Quick Bite';
  if (serviceStyle === 'sit_down') return 'Sit-Down';
  return null;
};

export default function RestaurantDetailScreen() {
  const route = useRoute<RouteProps>();
  const { theme } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { cachedSearch, getMenuRecommendations, setMenuRecommendations } = useFoodyFinds();

  const { restaurant } = route.params;

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  const searchDetails = useMemo(() => {
    const parts = [];
    if (cachedSearch?.mealLabel) {
      parts.push(cachedSearch.mealLabel);
    }
    if (cachedSearch?.radiusMiles) {
      parts.push(`${cachedSearch.radiusMiles} mi radius`);
    }
    const serviceLabel = formatServiceStyle(cachedSearch?.serviceStyle);
    if (serviceLabel) {
      parts.push(serviceLabel);
    }
    return parts.length ? parts.join(' • ') : null;
  }, [cachedSearch?.mealLabel, cachedSearch?.radiusMiles, cachedSearch?.serviceStyle]);

  useEffect(() => {
    const cached = getMenuRecommendations(restaurant.id);
    if (cached) {
      setMenuItems(cached);
      setLoading(false);
      return;
    }
    loadMenuRecommendations();
  }, [getMenuRecommendations, restaurant.id]);

  const loadMenuRecommendations = async () => {
    try {
      // Call backend which uses Gemini Flash to:
      // 1. Analyze the restaurant's menu (from Gemini's training data)
      // 2. Consider user's remaining macros, allergies, conditions
      // 3. Return personalized recommendations with nutritional info and customizations
      const response = await api.getRestaurantRecommendations(restaurant.id, restaurant.name, {
        mealWindow: cachedSearch?.mealWindow || undefined,
      });

      const recommendations = (response?.menu_items || []).slice(0, 3);
      setMenuItems(recommendations);
      setMenuRecommendations(restaurant.id, recommendations);
    } catch (error) {
      console.error('Error loading menu recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Analyzing menu for your needs...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
        {/* Restaurant Header */}
        <LinearGradient
          colors={['#1E3A5F', '#2A4A6F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <View style={styles.matchBadge}>
            <MaterialCommunityIcons name="check-circle" size={16} color="#4CAF50" />
            <Text variant="labelMedium" style={styles.matchText}>
              {restaurant.match_score}% Match
            </Text>
          </View>

          <Text variant="headlineMedium" style={styles.restaurantName}>
            {restaurant.name}
          </Text>

          <View style={styles.restaurantInfo}>
            <MaterialCommunityIcons name="silverware-fork-knife" size={18} color="#90CAF9" />
            <Text variant="bodyMedium" style={styles.infoText}>
              {restaurant.cuisine}
            </Text>
            <MaterialCommunityIcons name="map-marker" size={18} color="#90CAF9" style={styles.infoSpacer} />
            <Text variant="bodyMedium" style={styles.infoText}>
              {restaurant.distance_miles.toFixed(1)} mi
            </Text>
            <Text variant="bodyMedium" style={[styles.priceLevel, styles.infoSpacer]}>
              {'$'.repeat(restaurant.price_level)}
            </Text>
          </View>
        </LinearGradient>

        {/* Recommendations Info */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoHeader}>
            <MaterialCommunityIcons name="star-four-points" size={20} color="#13c8ec" />
            <Text variant="labelMedium" style={styles.infoBadge}>
              AI-POWERED RECOMMENDATIONS
            </Text>
          </View>
          <Text variant="bodyMedium" style={styles.infoDescription}>
            Based on your remaining macros, allergies, and dietary preferences
          </Text>
          {searchDetails ? (
            <View style={styles.searchDetailsRow}>
              <MaterialCommunityIcons name="tune" size={16} color="#92c0c9" />
              <Text variant="bodySmall" style={styles.searchDetailsText}>
                {searchDetails}
              </Text>
            </View>
          ) : null}
        </LinearGradient>

        {/* Menu Items */}
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="food" size={22} color="#13c8ec" />
          <Text variant="titleLarge" style={styles.sectionTitle}>
            Recommended for You
          </Text>
        </View>

        {menuItems.map((item) => (
          <LinearGradient
            key={item.id}
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.menuCard}
          >
            <View style={styles.menuHeader}>
              <View style={styles.menuLeft}>
                <Text variant="titleMedium" style={styles.menuName}>
                  {item.name}
                </Text>
                <Text variant="bodySmall" style={styles.menuDescription}>
                  {item.description}
                </Text>
              </View>
              <View style={styles.matchScore}>
                <Text variant="headlineSmall" style={styles.scoreValue}>
                  {item.match_score}%
                </Text>
                <Text variant="bodySmall" style={styles.scoreLabel}>
                  match
                </Text>
              </View>
            </View>

            {/* Tags */}
            <View style={styles.tagsRow}>
              {item.tags.map((tag, index) => (
                <View key={index} style={styles.tag}>
                  <Text variant="labelSmall" style={styles.tagText}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>

            {/* Macros */}
            <View style={styles.macrosRow}>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="fire" size={14} color="#FF6B35" />
                <Text variant="bodySmall" style={styles.macroText}>
                  {item.calories} cal
                </Text>
              </View>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="food-drumstick" size={14} color="#13c8ec" />
                <Text variant="bodySmall" style={styles.macroText}>
                  {item.protein_g}g protein
                </Text>
              </View>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="bread-slice" size={14} color="#FFC107" />
                <Text variant="bodySmall" style={styles.macroText}>
                  {item.carbs_g}g carbs
                </Text>
              </View>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="water" size={14} color="#FF9800" />
                <Text variant="bodySmall" style={styles.macroText}>
                  {item.fat_g}g fat
                </Text>
              </View>
            </View>
          </LinearGradient>
        ))}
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

  // Header Card
  headerCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 20,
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
  restaurantName: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    marginBottom: 12,
  },
  restaurantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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

  // Info Card
  infoCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoBadge: {
    color: '#13c8ec',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoDescription: {
    color: '#B0BEC5',
    lineHeight: 20,
  },
  searchDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  searchDetailsText: {
    color: '#92c0c9',
  },

  // Section Header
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

  // Menu Cards
  menuCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  menuLeft: {
    flex: 1,
    marginRight: 12,
  },
  menuName: {
    color: '#E8EEF2',
    fontWeight: '600',
    marginBottom: 6,
  },
  menuDescription: {
    color: '#90A4AE',
    lineHeight: 18,
  },
  matchScore: {
    alignItems: 'center',
    minWidth: 60,
  },
  scoreValue: {
    color: '#13c8ec',
    fontWeight: 'bold',
  },
  scoreLabel: {
    color: '#78909C',
  },

  // Tags
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  tag: {
    backgroundColor: 'rgba(19, 200, 236, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#13c8ec',
  },
  tagText: {
    color: '#13c8ec',
    fontWeight: '600',
  },

  // Macros
  macrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  macroText: {
    color: '#B0BEC5',
  },
});
