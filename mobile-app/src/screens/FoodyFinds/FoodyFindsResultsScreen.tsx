import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ImageBackground } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFoodyFinds } from '../../context/FoodyFindsContext';
import { Restaurant, MacroSnapshot, ServiceStyle } from '../../types/foodyFinds';
import { api } from '../../services/api';
import { searchNearbyRestaurants } from '../../services/googlePlaces';
import { formatServiceStyle } from '../../utils/foodyFinds';
import { MACRO_META } from '../../utils/macros';
import { Card, AnimatedListItem, Skeleton, SkeletonListItem } from '../../components';
import { haptics } from '../../utils/haptics';
import Animated from 'react-native-reanimated';
import { useAnimatedBackground } from '../../context/ThemeContext';

type FoodyFindsStackParamList = {
  FoodyFindsMap: undefined;
  FoodyFindsResults: {
    latitude: number;
    longitude: number;
    mealWindow?: 'breakfast' | 'lunch' | 'dinner';
    radiusMiles?: number;
    serviceStyle?: ServiceStyle;
  };
  RestaurantDetail: {
    restaurant: Restaurant;
  };
};

type RouteProps = RouteProp<FoodyFindsStackParamList, 'FoodyFindsResults'>;
type NavigationProp = NativeStackNavigationProp<FoodyFindsStackParamList, 'FoodyFindsResults'>;

const formatMealWindow = (mealWindow?: string) => {
  if (!mealWindow) return null;
  return `${mealWindow.charAt(0).toUpperCase()}${mealWindow.slice(1)}`;
};

export default function FoodyFindsResultsScreen() {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const { theme, isDark, appColors } = useTheme();
  const animatedBg = useAnimatedBackground();
  const tabBarHeight = useBottomTabBarHeight();
  const { cachedSearch, setCachedSearch, getCachedPhoto, setCachedPhoto } = useFoodyFinds();

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStage, setLoadingStage] = useState<'finding' | 'checking'>('finding');
  const [remainingMacros, setRemainingMacros] = useState<MacroSnapshot>({
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
  });
  const [mealLabel, setMealLabel] = useState<string | null>(null);
  const [radiusLabel, setRadiusLabel] = useState<number | null>(null);
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);
  const [photoRetryToken, setPhotoRetryToken] = useState(0);
  const photoRequestedRef = useRef(new Set<string>());
  const recLoadingRef = useRef(new Set<string>());

  const { latitude, longitude, mealWindow, radiusMiles, serviceStyle } = route.params;

  const getEstimatedCaloriesLabel = (restaurant?: Restaurant | null) => {
    const calories = restaurant?.estimated_macros?.calories;
    if (!Number.isFinite(calories) || calories <= 0) return null;
    return `Est. ~${Math.round(calories)} cals`;
  };

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      const hasCache =
        cachedSearch &&
        Math.abs(cachedSearch.latitude - latitude) < 0.0001 &&
        Math.abs(cachedSearch.longitude - longitude) < 0.0001 &&
        (cachedSearch.mealWindow || null) === (mealWindow || null) &&
        (cachedSearch.radiusMiles || null) === (radiusMiles || null) &&
        (cachedSearch.serviceStyle || null) === (serviceStyle || null);

      if (hasCache && cachedSearch) {
        photoRequestedRef.current.clear();
        recLoadingRef.current.clear();
        setRestaurants(cachedSearch.restaurants);
        setRemainingMacros(cachedSearch.remainingMacros);
        setMealLabel(cachedSearch.mealLabel || null);
        setRadiusLabel(cachedSearch.radiusMiles ?? null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const result = await searchNearbyRestaurants(latitude, longitude, {
        mealWindow,
        radiusMiles,
        serviceStyle,
      });
      if (!isMounted) return;

      const effectiveMealWindow = mealWindow || result.mealWindow;
      const formattedMeal = formatMealWindow(effectiveMealWindow) || null;
      setRestaurants(result.restaurants);
      photoRequestedRef.current.clear();
      recLoadingRef.current.clear();
      setRemainingMacros(result.remainingMacros);
      setMealLabel(formattedMeal);
      setRadiusLabel(radiusMiles ?? null);
      setCachedSearch({
        latitude,
        longitude,
        restaurants: result.restaurants,
        remainingMacros: result.remainingMacros,
        mealLabel: formattedMeal,
        mealWindow: effectiveMealWindow || null,
        radiusMiles: radiusMiles ?? null,
        serviceStyle: serviceStyle ?? null,
        fetchedAt: Date.now(),
      });
      setLoading(false);
    };

    init();

    return () => {
      isMounted = false;
    };
  }, [cachedSearch, latitude, longitude, mealWindow, radiusMiles, serviceStyle, setCachedSearch]);

  useEffect(() => {
    if (!loading) return undefined;
    setLoadingStage('finding');
    const timer = setTimeout(() => {
      setLoadingStage('checking');
    }, 1200);
    return () => clearTimeout(timer);
  }, [loading]);

  // Progressive recommendation loading
  useEffect(() => {
    if (loading || restaurants.length === 0) return undefined;

    const restaurantsNeedingRecs = restaurants.filter(
      (r) => r.needs_recommendation && !recLoadingRef.current.has(r.id)
    );

    if (restaurantsNeedingRecs.length === 0) return undefined;

    let cancelled = false;

    const loadNext = async () => {
      for (const restaurant of restaurantsNeedingRecs) {
        if (cancelled) break;

        // Track that we're loading this restaurant
        recLoadingRef.current.add(restaurant.id);

        // Mark as loading in UI
        setRestaurants((prev) =>
          prev.map((r) => (r.id === restaurant.id ? { ...r, recommendation_loading: true } : r))
        );

        try {
          const response = await api.getRestaurantRecommendations(restaurant.id, restaurant.name, {
            mealWindow: mealWindow || cachedSearch?.mealWindow || undefined,
            formattedAddress: restaurant.address,
          });

          if (cancelled) break;

          const rec = response?.rec_result;
          if (rec) {
            // Update with recommendation
            setRestaurants((prev) =>
              prev.map((r) =>
                r.id === restaurant.id
                  ? {
                      ...r,
                      match_score: rec.match_score,
                      recommended_item: rec.recommended_item,
                      modification_instruction: rec.modification_instruction,
                      estimated_macros: rec.estimated_macros,
                      reliability_label: rec.reliability_label,
                      needs_recommendation: false,
                      recommendation_loading: false,
                    }
                  : r
              )
            );
          }
        } catch (error) {
          console.error('Progressive recommendation load failed:', error);
          setRestaurants((prev) =>
            prev.map((r) =>
              r.id === restaurant.id
                ? { ...r, recommendation_loading: false, recommendation_error: true }
                : r
            )
          );
        }

        // Small delay between requests
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    };

    loadNext();

    return () => {
      cancelled = true;
    };
  }, [loading, restaurants.length, mealWindow, cachedSearch?.mealWindow]);

  useEffect(() => {
    let cancelled = false;
    const abortController = new AbortController();

    const loadPhotos = async () => {
      const targets = restaurants
        .slice(0, 5)
        .filter(
          (restaurant) =>
            restaurant.photo_reference &&
            !restaurant.photo_url &&
            !photoRequestedRef.current.has(restaurant.id)
        );

      setPhotoLoadFailed(false);

      if (!targets.length) {
        return;
      }

      targets.forEach((restaurant) => {
        photoRequestedRef.current.add(restaurant.id);
      });

      const updates = await Promise.all(
        targets.map(async (restaurant) => {
          try {
            // Check client cache first
            const cachedUrl = getCachedPhoto(restaurant.photo_reference || '');
            if (cachedUrl) {
              return { id: restaurant.id, photo_url: cachedUrl };
            }

            const response = await api.getFoodyFindsPhoto(restaurant.photo_reference || '', 600, {
              signal: abortController.signal,
            });
            const dataUrl = response?.photo_data_url;
            if (!dataUrl) {
              return null;
            }

            // Cache the photo for future use
            setCachedPhoto(restaurant.photo_reference || '', dataUrl);
            return { id: restaurant.id, photo_url: dataUrl };
          } catch (error) {
            photoRequestedRef.current.delete(restaurant.id);
            if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') {
              return null;
            }
            console.warn('Foody Finds photo load failed:', error);
            return null;
          }
        })
      );

      if (cancelled || abortController.signal.aborted) {
        return;
      }

      const filteredUpdates = updates.filter(
        (update): update is { id: string; photo_url: string } => Boolean(update)
      );
      if (targets.length && filteredUpdates.length === 0) {
        setPhotoLoadFailed(true);
      }
      const updateMap = new Map(filteredUpdates.map((update) => [update.id, update.photo_url]));

      if (!updateMap.size) {
        return;
      }

      const updatedRestaurants = restaurants.map((restaurant) => {
        const photoUrl = updateMap.get(restaurant.id);
        return photoUrl ? { ...restaurant, photo_url: photoUrl } : restaurant;
      });

      setRestaurants(updatedRestaurants);

      setCachedSearch({
        latitude,
        longitude,
        restaurants: updatedRestaurants,
        remainingMacros,
        mealLabel,
        mealWindow: mealWindow || cachedSearch?.mealWindow || null,
        radiusMiles: radiusMiles ?? cachedSearch?.radiusMiles ?? radiusLabel ?? null,
        serviceStyle: serviceStyle ?? cachedSearch?.serviceStyle ?? null,
        fetchedAt: cachedSearch?.fetchedAt || Date.now(),
      });
    };

    loadPhotos();

    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, [
    cachedSearch,
    getCachedPhoto,
    latitude,
    longitude,
    mealLabel,
    mealWindow,
    radiusLabel,
    radiusMiles,
    photoRetryToken,
    remainingMacros,
    restaurants,
    serviceStyle,
    setCachedPhoto,
    setCachedSearch,
  ]);

  const handleRetryPhotos = () => {
    setPhotoLoadFailed(false);
    setPhotoRetryToken((prev) => prev + 1);
  };

  const featuredRestaurant = restaurants.length > 0 ? restaurants[0] : null;
  const featuredEstimate = getEstimatedCaloriesLabel(featuredRestaurant);
  const budgetLabel = mealLabel ? `${mealLabel} Budget` : 'Meal Budget';
  const budgetCalories = Number.isFinite(remainingMacros.calories)
    ? Math.round(remainingMacros.calories)
    : 0;

  const subtitle = useMemo(() => {
    if (mealLabel) {
      if (budgetCalories > 0) {
        return `${mealLabel} budget: ~${budgetCalories} cals`;
      }
      return `${mealLabel} budget`;
    }
    return 'Based on your meal budget';
  }, [budgetCalories, mealLabel]);

  const searchMeta = useMemo(() => {
    const parts = [];
    if (mealLabel) {
      parts.push(mealLabel);
    }
    if (radiusLabel) {
      parts.push(`${radiusLabel} mi radius`);
    }
    const serviceLabel = formatServiceStyle(serviceStyle);
    if (serviceLabel) {
      parts.push(serviceLabel);
    }
    return parts.length ? parts.join(' • ') : null;
  }, [mealLabel, radiusLabel, serviceStyle]);

  if (loading) {
    return (
      <Animated.View style={[styles.container, animatedBg]}>
        <SafeAreaView
          style={styles.container}
          edges={['top', 'left', 'right']}
        >
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 12 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Header skeleton */}
            <View style={styles.header}>
              <Skeleton width={180} height={32} borderRadius={8} />
              <View style={[styles.headerSubtitleRow, { marginTop: 10 }]}>
                <Skeleton width={8} height={8} borderRadius={4} />
                <Skeleton width={160} height={16} borderRadius={4} />
              </View>
            </View>

            {/* Macro grid skeleton */}
            <View style={styles.macroGrid}>
              {[1, 2, 3, 4].map((i) => (
                <View
                  key={i}
                  style={[styles.macroCard, { backgroundColor: appColors.cardItem }]}
                >
                  <Skeleton width={22} height={22} borderRadius={11} />
                  <Skeleton width={60} height={28} borderRadius={6} style={{ marginTop: 6 }} />
                  <Skeleton width={80} height={12} borderRadius={4} style={{ marginTop: 6 }} />
                </View>
              ))}
            </View>

            {/* Top match skeleton */}
            <View style={styles.sectionHeader}>
              <Skeleton width={20} height={20} borderRadius={10} />
              <Skeleton width={100} height={22} borderRadius={6} />
            </View>
            <View style={[styles.topMatchCard, { backgroundColor: appColors.cardItem }]}>
              <View style={styles.topMatchOverlay}>
                <Skeleton width={100} height={24} borderRadius={12} style={{ marginBottom: 10 }} />
                <Skeleton width="70%" height={28} borderRadius={8} />
                <View style={[styles.topMatchMeta, { marginTop: 12 }]}>
                  <Skeleton width={80} height={14} borderRadius={4} />
                  <Skeleton width={50} height={14} borderRadius={4} />
                  <Skeleton width={30} height={14} borderRadius={4} />
                </View>
                <Skeleton width="60%" height={14} borderRadius={4} style={{ marginTop: 12 }} />
              </View>
            </View>

            {/* Restaurant list skeleton */}
            <View style={styles.sectionHeader}>
              <Skeleton width={20} height={20} borderRadius={10} />
              <Skeleton width={110} height={22} borderRadius={6} />
            </View>
            {[1, 2, 3].map((i) => (
              <SkeletonListItem key={i} style={{ marginBottom: 12 }} />
            ))}

            {/* Loading stage indicator */}
            <View style={styles.loadingStageIndicator}>
              <ActivityIndicator size="small" color={appColors.primary} />
              <Text variant="bodySmall" style={{ color: appColors.textMuted, marginLeft: 8 }}>
                {loadingStage === 'finding' ? 'Finding restaurants...' : 'Checking menus...'}
              </Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.container, animatedBg]}>
      <SafeAreaView
        style={styles.container}
        edges={['top', 'left', 'right']}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 12 }]}
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.header}>
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: appColors.text }]}
          >
            Nearby Fuel
          </Text>
          <View style={styles.headerSubtitleRow}>
            <View
              style={[
                styles.headerDot,
                { backgroundColor: theme.colors.primary },
              ]}
            />
            <Text variant="bodyMedium" style={[styles.headerSubtitle, { color: appColors.textMuted }]}
            >
              {subtitle}
            </Text>
          </View>
          {searchMeta ? (
            <View style={styles.headerMetaRow}>
              <MaterialCommunityIcons name="tune" size={14} color={appColors.textMuted} />
              <Text
                variant="bodySmall"
                style={[styles.headerMetaText, { color: appColors.textMuted }]}
              >
                {searchMeta}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.macroGrid}>
          <View style={[styles.macroCard, { backgroundColor: appColors.cardItem }]}>
            <MaterialCommunityIcons name="fire" size={22} color={MACRO_META.calories.color} />
            <Text variant="headlineSmall" style={[styles.macroValue, { color: appColors.cardText }]}
            >
              ~{budgetCalories}
            </Text>
            <Text variant="bodySmall" style={[styles.macroLabel, { color: appColors.textMuted }]}
            >
              {budgetLabel}
            </Text>
          </View>
          <View style={[styles.macroCard, { backgroundColor: appColors.cardItem }]}>
            <MaterialCommunityIcons name="food-drumstick" size={22} color={MACRO_META.protein.color} />
            <Text variant="headlineSmall" style={[styles.macroValue, { color: appColors.cardText }]}
            >
              {remainingMacros.protein_g}g
            </Text>
            <Text variant="bodySmall" style={[styles.macroLabel, { color: appColors.textMuted }]}
            >
              Protein Budget
            </Text>
          </View>
          <View style={[styles.macroCard, { backgroundColor: appColors.cardItem }]}>
            <MaterialCommunityIcons name="bread-slice" size={22} color={MACRO_META.carbs.color} />
            <Text variant="headlineSmall" style={[styles.macroValue, { color: appColors.cardText }]}
            >
              {remainingMacros.carbs_g}g
            </Text>
            <Text variant="bodySmall" style={[styles.macroLabel, { color: appColors.textMuted }]}
            >
              Carbs Budget
            </Text>
          </View>
          <View style={[styles.macroCard, { backgroundColor: appColors.cardItem }]}>
            <MaterialCommunityIcons name="water" size={22} color={MACRO_META.fat.color} />
            <Text variant="headlineSmall" style={[styles.macroValue, { color: appColors.cardText }]}
            >
              {remainingMacros.fat_g}g
            </Text>
            <Text variant="bodySmall" style={[styles.macroLabel, { color: appColors.textMuted }]}
            >
              Fat Budget
            </Text>
          </View>
        </View>

        {photoLoadFailed ? (
          <View style={[styles.photoErrorCard, { backgroundColor: appColors.cardItem }]}>
            <MaterialCommunityIcons name="image-off-outline" size={22} color={appColors.textMuted} />
            <Text variant="bodySmall" style={[styles.photoErrorText, { color: appColors.textMuted }]}>
              Photos are unavailable right now.
            </Text>
            <TouchableOpacity onPress={handleRetryPhotos} style={styles.photoRetryButton}>
              <Text style={[styles.photoRetryText, { color: theme.colors.primary }]}>Retry photos</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {featuredRestaurant && (
          <>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="star" size={20} color={appColors.warning} />
              <Text
                variant="titleLarge"
                style={[styles.sectionTitle, { color: appColors.text }]}
              >
                Top Match
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                haptics.tap();
                navigation.navigate('RestaurantDetail', { restaurant: featuredRestaurant });
              }}
            >
              {featuredRestaurant.photo_url ? (
                <ImageBackground
                  source={{ uri: featuredRestaurant.photo_url }}
                  style={styles.topMatchCard}
                  imageStyle={styles.topMatchImage}
                >
                  <LinearGradient
                    colors={
                      isDark
                        ? ['rgba(16, 31, 34, 0.0)', 'rgba(16, 31, 34, 0.9)']
                        : ['rgba(255, 255, 255, 0.05)', 'rgba(0, 0, 0, 0.45)']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.topMatchOverlay}
                  >
                    <View style={styles.matchBadge}>
                      <MaterialCommunityIcons name="check-circle" size={14} color={appColors.success} />
                      <Text variant="labelMedium" style={[styles.matchText, { color: appColors.success }]}>
                        {featuredRestaurant.match_score}% Match
                      </Text>
                    </View>

                    <Text variant="headlineMedium" style={styles.topMatchName}>
                      {featuredRestaurant.name}
                    </Text>

                    <View style={styles.topMatchMeta}>
                      <MaterialCommunityIcons name="silverware-fork-knife" size={16} color="rgba(255,255,255,0.85)" />
                      <Text variant="bodySmall" style={styles.topMatchMetaText}>
                        {featuredRestaurant.cuisine}
                      </Text>
                      <MaterialCommunityIcons name="map-marker" size={16} color="rgba(255,255,255,0.85)" style={styles.metaSpacer} />
                      <Text variant="bodySmall" style={styles.topMatchMetaText}>
                        {featuredRestaurant.distance_miles.toFixed(1)} mi
                      </Text>
                      <Text variant="bodySmall" style={[styles.topMatchMetaText, styles.metaSpacer]}>
                        {'$'.repeat(featuredRestaurant.price_level)}
                      </Text>
                    </View>

                    {featuredRestaurant.recommended_item ? (
                      <Text variant="bodySmall" style={styles.topMatchPick}>
                        Best Pick: {featuredRestaurant.recommended_item}
                      </Text>
                    ) : null}
                    {featuredEstimate ? (
                      <Text variant="bodySmall" style={styles.topMatchEstimate}>
                        {featuredEstimate}
                      </Text>
                    ) : null}
                    {featuredRestaurant.reliability_label === 'LOW' ? (
                      <Text variant="bodySmall" style={styles.lowReliabilityText}>
                        Menu vague - best guess.
                      </Text>
                    ) : null}
                  </LinearGradient>
                </ImageBackground>
              ) : (
                <View style={styles.topMatchCard}>
                  <LinearGradient
                    colors={
                      isDark
                        ? ['rgba(30, 58, 95, 0.95)', 'rgba(16, 31, 34, 0.95)']
                        : ['rgba(30, 58, 95, 0.85)', 'rgba(14, 25, 32, 0.9)']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.topMatchOverlay}
                  >
                    <View style={styles.matchBadge}>
                      <MaterialCommunityIcons name="check-circle" size={14} color={appColors.success} />
                      <Text variant="labelMedium" style={[styles.matchText, { color: appColors.success }]}>
                        {featuredRestaurant.match_score}% Match
                      </Text>
                    </View>

                    <Text variant="headlineMedium" style={styles.topMatchName}>
                      {featuredRestaurant.name}
                    </Text>

                    <View style={styles.topMatchMeta}>
                      <MaterialCommunityIcons name="silverware-fork-knife" size={16} color="rgba(255,255,255,0.85)" />
                      <Text variant="bodySmall" style={styles.topMatchMetaText}>
                        {featuredRestaurant.cuisine}
                      </Text>
                      <MaterialCommunityIcons name="map-marker" size={16} color="rgba(255,255,255,0.85)" style={styles.metaSpacer} />
                      <Text variant="bodySmall" style={styles.topMatchMetaText}>
                        {featuredRestaurant.distance_miles.toFixed(1)} mi
                      </Text>
                      <Text variant="bodySmall" style={[styles.topMatchMetaText, styles.metaSpacer]}>
                        {'$'.repeat(featuredRestaurant.price_level)}
                      </Text>
                    </View>

                    {featuredRestaurant.recommended_item ? (
                      <Text variant="bodySmall" style={styles.topMatchPick}>
                        Best Pick: {featuredRestaurant.recommended_item}
                      </Text>
                    ) : null}
                    {featuredEstimate ? (
                      <Text variant="bodySmall" style={styles.topMatchEstimate}>
                        {featuredEstimate}
                      </Text>
                    ) : null}
                    {featuredRestaurant.reliability_label === 'LOW' ? (
                      <Text variant="bodySmall" style={styles.lowReliabilityText}>
                        Menu vague - best guess.
                      </Text>
                    ) : null}
                  </LinearGradient>
                </View>
              )}
            </TouchableOpacity>
          </>
        )}

        {restaurants.length > 1 && (
          <>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="food" size={20} color={appColors.primary} />
              <Text
                variant="titleLarge"
                style={[styles.sectionTitle, { color: appColors.text }]}
              >
                All Matches
              </Text>
            </View>

            {restaurants.slice(1).map((restaurant, index) => (
              <AnimatedListItem key={restaurant.id} index={index} animation="fadeInUp">
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    haptics.tap();
                    navigation.navigate('RestaurantDetail', { restaurant });
                  }}
                >
                  <Card variant="secondary" style={styles.restaurantCard}>
                  {restaurant.photo_url ? (
                    <ImageBackground
                      source={{ uri: restaurant.photo_url }}
                      style={styles.restaurantImage}
                      imageStyle={styles.restaurantImageStyle}
                    />
                  ) : (
                    <View style={[styles.restaurantImage, { backgroundColor: appColors.cardItem }]}>
                      <View style={styles.imagePlaceholder}>
                        <MaterialCommunityIcons
                          name="image-off-outline"
                          size={26}
                          color={appColors.textMuted}
                        />
                      </View>
                    </View>
                  )}
                  <View style={styles.restaurantInfo}>
                    <Text variant="titleMedium" style={[styles.restaurantName, { color: appColors.cardText }]}>
                      {restaurant.name}
                    </Text>
                    <Text variant="bodySmall" style={[styles.restaurantMeta, { color: appColors.textMuted }]}>
                      {restaurant.cuisine} • {restaurant.distance_miles.toFixed(1)} mi • {'$'.repeat(restaurant.price_level)}
                    </Text>
                    {restaurant.recommendation_loading ? (
                      <View style={styles.recLoadingOverlay}>
                        <ActivityIndicator size="small" color={appColors.primary} />
                        <Text variant="bodySmall" style={[styles.restaurantSummary, { color: appColors.textMuted }]}>
                          Analyzing menu...
                        </Text>
                      </View>
                    ) : restaurant.recommended_item ? (
                      <Text variant="bodySmall" style={[styles.restaurantSummary, { color: appColors.cardText }]}>
                        Best Pick: {restaurant.recommended_item}
                      </Text>
                    ) : (
                      <Text variant="bodySmall" style={[styles.restaurantSummary, { color: appColors.textMuted }]}>
                        {restaurant.fallback_reason || 'Checking menu...'}
                      </Text>
                    )}
                    {getEstimatedCaloriesLabel(restaurant) && !restaurant.recommendation_loading ? (
                      <Text variant="bodySmall" style={[styles.restaurantSummary, { color: appColors.textMuted }]}>
                        {getEstimatedCaloriesLabel(restaurant)}
                      </Text>
                    ) : null}
                    {restaurant.reliability_label === 'LOW' && !restaurant.recommendation_loading ? (
                      <Text variant="bodySmall" style={[styles.lowReliabilityText, { color: appColors.textMuted }]}>
                        Menu vague - best guess.
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.restaurantScore}>
                    <Text variant="titleMedium" style={[styles.scoreValue, { color: appColors.primary }]}>
                      {restaurant.match_score}%
                    </Text>
                    <Text variant="bodySmall" style={[styles.scoreLabel, { color: appColors.textMuted }]}>
                      match
                    </Text>
                  </View>
                  </Card>
                </TouchableOpacity>
              </AnimatedListItem>
            ))}
          </>
        )}

        {restaurants.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: appColors.cardItem }]}>
            <MaterialCommunityIcons name="map-marker-off" size={64} color={appColors.textMuted} />
            <Text variant="titleMedium" style={[styles.emptyTitle, { color: appColors.text }]}
            >
              No Restaurants Found
            </Text>
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textMuted }]}
            >
              We couldn't find any restaurants in your area. Try a different location.
            </Text>
          </View>
        )}
        </ScrollView>
      </SafeAreaView>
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
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontFamily: 'Outfit_700Bold',
  },
  headerSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  headerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  headerSubtitle: {
    flexShrink: 1,
  },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  headerMetaText: {
    flexShrink: 1,
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  macroCard: {
    flex: 1,
    minWidth: '47%',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  macroValue: {
    fontFamily: 'Outfit_700Bold',
    marginTop: 6,
  },
  macroLabel: {
    marginTop: 4,
  },
  photoErrorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    marginBottom: 20,
  },
  photoErrorText: {
    flex: 1,
  },
  photoRetryButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  photoRetryText: {
    fontFamily: 'Outfit_600SemiBold',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
  },
  sectionNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  sectionNoteText: {
    flexShrink: 1,
  },
  topMatchCard: {
    height: 240,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 28,
  },
  topMatchImage: {
    borderRadius: 20,
  },
  topMatchOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 20,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34, 197, 94, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.6)',
    gap: 6,
    marginBottom: 10,
  },
  matchText: {
    fontFamily: 'Outfit_600SemiBold',
  },
  topMatchName: {
    color: '#FFFFFF',
    fontFamily: 'Outfit_700Bold',
  },
  topMatchMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  topMatchMetaText: {
    color: 'rgba(255,255,255,0.85)',
  },
  metaSpacer: {
    marginLeft: 6,
  },
  topMatchSummary: {
    color: 'rgba(255,255,255,0.85)',
    marginTop: 8,
  },
  topMatchPick: {
    color: 'rgba(255,255,255,0.85)',
    marginTop: 8,
  },
  topMatchEstimate: {
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  restaurantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    marginBottom: 12,
  },
  restaurantImage: {
    width: 84,
    height: 84,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 12,
  },
  restaurantImageStyle: {
    borderRadius: 12,
  },
  imagePlaceholder: {
    flex: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restaurantInfo: {
    flex: 1,
  },
  restaurantName: {
    fontFamily: 'Outfit_600SemiBold',
  },
  restaurantMeta: {
    marginTop: 4,
  },
  restaurantSummary: {
    marginTop: 6,
  },
  lowReliabilityText: {
    marginTop: 4,
    fontStyle: 'italic',
  },
  recLoadingOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  restaurantScore: {
    alignItems: 'center',
    marginLeft: 10,
  },
  scoreValue: {
    fontFamily: 'Outfit_700Bold',
  },
  scoreLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyCard: {
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
  },
  emptyTitle: {
    fontFamily: 'Outfit_600SemiBold',
    marginTop: 16,
    marginBottom: 6,
  },
  emptyText: {
    textAlign: 'center',
  },
  loadingStageIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingVertical: 12,
  },
});
