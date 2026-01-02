import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Linking, Platform } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFoodyFinds } from '../../context/FoodyFindsContext';
import { RecommendationResult, Restaurant } from '../../types/foodyFinds';
import { api } from '../../services/api';
import { formatServiceStyle } from '../../utils/foodyFinds';
import { MACRO_META } from '../../utils/macros';

type FoodyFindsStackParamList = {
  FoodyFindsMap: undefined;
  FoodyFindsResults: {
    latitude: number;
    longitude: number;
    mealWindow?: 'breakfast' | 'lunch' | 'dinner';
    radiusMiles?: number;
  };
  RestaurantDetail: {
    restaurant: Restaurant;
  };
};

type RouteProps = RouteProp<FoodyFindsStackParamList, 'RestaurantDetail'>;

const buildRecommendation = (restaurant: Restaurant): RecommendationResult | null => {
  if (!restaurant.recommended_item) return null;
  return {
    match_score: restaurant.match_score,
    recommended_item: restaurant.recommended_item,
    modification_instruction: restaurant.modification_instruction || null,
    estimated_macros: restaurant.estimated_macros || { calories: 0, protein: 0, fat: 0, carbs: 0 },
    reliability_label: restaurant.reliability_label,
  };
};

export default function RestaurantDetailScreen() {
  const route = useRoute<RouteProps>();
  const { theme, appColors } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { cachedSearch } = useFoodyFinds();

  const { restaurant } = route.params;

  const [recommendation, setRecommendation] = useState<RecommendationResult | null>(() =>
    buildRecommendation(restaurant)
  );
  const [loading, setLoading] = useState(!restaurant.recommended_item);
  const cardGradient = appColors.cardGradient;
  const cardGradientStrong = appColors.cardGradientStrong;
  const cardText = appColors.cardText;
  const cardTextMuted = appColors.textMuted;
  const cardTextSoft = appColors.textSoft;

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

  const openDirections = () => {
    const { latitude, longitude, name } = restaurant;
    const encodedName = encodeURIComponent(name);
    const url = Platform.select({
      ios: `maps://app?daddr=${latitude},${longitude}&q=${encodedName}`,
      android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodedName})`,
      default: `https://maps.apple.com/?daddr=${latitude},${longitude}&q=${encodedName}`,
    });
    Linking.openURL(url);
  };

  useEffect(() => {
    if (recommendation) {
      return;
    }
    const loadRecommendation = async () => {
      try {
        const response = await api.getRestaurantRecommendations(restaurant.id, restaurant.name, {
          mealWindow: cachedSearch?.mealWindow || undefined,
          formattedAddress: restaurant.address,
        });
        const rec = response?.rec_result;
        if (rec) {
          setRecommendation(rec);
        }
      } catch (error) {
        console.error('Error loading recommendation:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRecommendation();
  }, [cachedSearch?.mealWindow, recommendation, restaurant.address, restaurant.id, restaurant.name]);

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
        <LinearGradient
          colors={cardGradient}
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

          <Text variant="headlineMedium" style={[styles.restaurantName, { color: cardText }]}>
            {restaurant.name}
          </Text>

          <View style={styles.restaurantInfo}>
            <MaterialCommunityIcons name="silverware-fork-knife" size={18} color={theme.colors.primary} />
            <Text variant="bodyMedium" style={[styles.infoText, { color: cardTextMuted }]}>
              {restaurant.cuisine}
            </Text>
            <MaterialCommunityIcons name="map-marker" size={18} color={theme.colors.primary} style={styles.infoSpacer} />
            <Text variant="bodyMedium" style={[styles.infoText, { color: cardTextMuted }]}>
              {restaurant.distance_miles.toFixed(1)} mi
            </Text>
            <Text variant="bodyMedium" style={[styles.priceLevel, styles.infoSpacer, { color: theme.colors.primary }]}>
              {'$'.repeat(restaurant.price_level)}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.directionsButton, { backgroundColor: appColors.primary }]}
            onPress={openDirections}
          >
            <MaterialCommunityIcons name="directions" size={18} color="#fff" />
            <Text variant="labelMedium" style={styles.directionsButtonText}>
              Get Directions
            </Text>
          </TouchableOpacity>
        </LinearGradient>

        <LinearGradient
          colors={cardGradientStrong}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoHeader}>
            <MaterialCommunityIcons name="star-four-points" size={20} color={theme.colors.primary} />
            <Text variant="labelMedium" style={[styles.infoBadge, { color: theme.colors.primary }]}>
              AI-POWERED RECOMMENDATIONS
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.infoDescription, { color: cardTextMuted }]}>
            Based on your remaining macros, allergies, and dietary preferences
          </Text>
          {searchDetails ? (
            <View style={styles.searchDetailsRow}>
              <MaterialCommunityIcons name="tune" size={16} color={cardTextSoft} />
              <Text variant="bodySmall" style={[styles.searchDetailsText, { color: cardTextSoft }]}>
                {searchDetails}
              </Text>
            </View>
          ) : null}
        </LinearGradient>

        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="food" size={22} color={theme.colors.primary} />
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: cardText }]}>
            Best Pick for You
          </Text>
        </View>

        {recommendation ? (
          <LinearGradient
            colors={cardGradientStrong}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.menuCard}
          >
            <View style={styles.menuHeader}>
              <View style={styles.menuLeft}>
                <Text variant="titleMedium" style={[styles.menuName, { color: cardText }]}>
                  {recommendation.recommended_item}
                </Text>
                <Text variant="bodySmall" style={[styles.menuDescription, { color: cardTextMuted }]}>
                  Est. ~{recommendation.estimated_macros?.calories || 0} cals
                </Text>
              </View>
              <View style={styles.matchScore}>
                <Text variant="headlineSmall" style={[styles.scoreValue, { color: theme.colors.primary }]}>
                  {recommendation.match_score}%
                </Text>
                <Text variant="bodySmall" style={[styles.scoreLabel, { color: cardTextSoft }]}>
                  match
                </Text>
              </View>
            </View>

            <View style={styles.macrosRow}>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="food-drumstick" size={14} color={MACRO_META.protein.color} />
                <Text variant="bodySmall" style={[styles.macroText, { color: cardTextSoft }]}>
                  {recommendation.estimated_macros?.protein ?? 0}g protein
                </Text>
              </View>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="bread-slice" size={14} color={MACRO_META.carbs.color} />
                <Text variant="bodySmall" style={[styles.macroText, { color: cardTextSoft }]}>
                  {recommendation.estimated_macros?.carbs ?? 0}g carbs
                </Text>
              </View>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="water" size={14} color={MACRO_META.fat.color} />
                <Text variant="bodySmall" style={[styles.macroText, { color: cardTextSoft }]}>
                  {recommendation.estimated_macros?.fat ?? 0}g fat
                </Text>
              </View>
            </View>

            {recommendation.modification_instruction ? (
              <View style={[styles.modificationBox, { backgroundColor: appColors.surface }]}> 
                <Text variant="bodySmall" style={[styles.modificationText, { color: appColors.text }]}>
                  Tip: Ask for {recommendation.modification_instruction} to hit your targets.
                </Text>
              </View>
            ) : null}

            {recommendation.reliability_label === 'LOW' ? (
              <View style={styles.lowReliabilityContainer}>
                <Text variant="bodySmall" style={[styles.lowReliabilityText, { color: cardTextMuted }]}>
                  {restaurant.fallback_reason || 'Menu unavailable'} - estimates based on cuisine averages.
                </Text>
                {restaurant.menu_search_url ? (
                  <TouchableOpacity
                    style={[styles.searchMenuButton, { backgroundColor: appColors.primary }]}
                    onPress={() => Linking.openURL(restaurant.menu_search_url!)}
                  >
                    <MaterialCommunityIcons name="magnify" size={16} color="#fff" />
                    <Text variant="labelMedium" style={styles.searchMenuButtonText}>
                      Search Menu
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
          </LinearGradient>
        ) : (
          <Text variant="bodyMedium" style={[styles.emptyText, { color: cardTextMuted }]}>
            Recommendation unavailable right now. Try again later.
          </Text>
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
  headerCard: {
    padding: 20,
    borderRadius: 20,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(76, 175, 80, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.6)',
    gap: 6,
    marginBottom: 10,
  },
  matchText: {
    color: '#4CAF50',
    fontWeight: '600',
  },
  restaurantName: {
    fontWeight: '700',
  },
  restaurantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  infoText: {
    marginRight: 8,
  },
  infoSpacer: {
    marginLeft: 6,
  },
  priceLevel: {
    fontWeight: '600',
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    marginTop: 16,
    alignSelf: 'flex-start',
  },
  directionsButtonText: {
    color: '#fff',
    marginLeft: 8,
    fontWeight: '600',
  },
  infoCard: {
    marginTop: 16,
    padding: 18,
    borderRadius: 20,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoBadge: {
    letterSpacing: 1,
  },
  infoDescription: {
    marginTop: 8,
  },
  searchDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  searchDetailsText: {
    flexShrink: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontWeight: '700',
  },
  menuCard: {
    padding: 18,
    borderRadius: 20,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  menuLeft: {
    flex: 1,
  },
  menuName: {
    fontWeight: '600',
  },
  menuDescription: {
    marginTop: 6,
  },
  matchScore: {
    alignItems: 'center',
  },
  scoreValue: {
    fontWeight: '700',
  },
  scoreLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  macrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  macroText: {
    fontWeight: '500',
  },
  modificationBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
  },
  modificationText: {
    fontWeight: '600',
  },
  lowReliabilityContainer: {
    marginTop: 10,
  },
  lowReliabilityText: {
    fontStyle: 'italic',
  },
  searchMenuButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  searchMenuButtonText: {
    color: '#fff',
    marginLeft: 6,
    fontWeight: '600',
  },
  emptyText: {
    marginTop: 8,
  },
});
