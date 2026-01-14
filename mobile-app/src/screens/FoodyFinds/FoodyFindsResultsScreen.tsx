import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions } from 'react-native';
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

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_PHOTO_HEIGHT = 180;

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

// Restaurant Card Component with Photo Carousel
interface RestaurantCardProps {
  restaurant: Restaurant;
  onPress: () => void;
  onLoadPhoto: (photoRef: string, index: number) => Promise<string | null>;
  appColors: any;
  isDark: boolean;
}

function RestaurantCard({ restaurant, onPress, onLoadPhoto, appColors, isDark }: RestaurantCardProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [loadedPhotos, setLoadedPhotos] = useState<(string | null)[]>([]);
  const [loadingPhoto, setLoadingPhoto] = useState(false);

  const photoRefs = restaurant.photo_references || (restaurant.photo_reference ? [restaurant.photo_reference] : []);
  const hasMultiplePhotos = photoRefs.length > 1;

  // Initialize with first photo if available
  useEffect(() => {
    if (restaurant.photo_url && loadedPhotos.length === 0) {
      setLoadedPhotos([restaurant.photo_url]);
    }
  }, [restaurant.photo_url, loadedPhotos.length]);

  const handlePrevPhoto = useCallback(async () => {
    if (currentPhotoIndex > 0) {
      haptics.tap();
      const newIndex = currentPhotoIndex - 1;
      setCurrentPhotoIndex(newIndex);

      // Load photo if not already loaded
      if (!loadedPhotos[newIndex] && photoRefs[newIndex]) {
        setLoadingPhoto(true);
        const url = await onLoadPhoto(photoRefs[newIndex], newIndex);
        if (url) {
          setLoadedPhotos((prev) => {
            const updated = [...prev];
            updated[newIndex] = url;
            return updated;
          });
        }
        setLoadingPhoto(false);
      }
    }
  }, [currentPhotoIndex, loadedPhotos, photoRefs, onLoadPhoto]);

  const handleNextPhoto = useCallback(async () => {
    if (currentPhotoIndex < photoRefs.length - 1) {
      haptics.tap();
      const newIndex = currentPhotoIndex + 1;
      setCurrentPhotoIndex(newIndex);

      // Load photo if not already loaded
      if (!loadedPhotos[newIndex] && photoRefs[newIndex]) {
        setLoadingPhoto(true);
        const url = await onLoadPhoto(photoRefs[newIndex], newIndex);
        if (url) {
          setLoadedPhotos((prev) => {
            const updated = [...prev];
            updated[newIndex] = url;
            return updated;
          });
        }
        setLoadingPhoto(false);
      }
    }
  }, [currentPhotoIndex, photoRefs, loadedPhotos, onLoadPhoto]);

  const currentPhotoUrl = loadedPhotos[currentPhotoIndex] || restaurant.photo_url;

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.restaurantCardContainer}>
      {/* Photo Section */}
      <View style={styles.photoContainer}>
        {currentPhotoUrl ? (
          <Image source={{ uri: currentPhotoUrl }} style={styles.restaurantPhoto} resizeMode="cover" />
        ) : (
          <View style={[styles.photoPlaceholder, { backgroundColor: appColors.cardItem }]}>
            <MaterialCommunityIcons name="silverware-fork-knife" size={48} color={appColors.textMuted} />
          </View>
        )}

        {/* Loading overlay */}
        {loadingPhoto && (
          <View style={styles.photoLoadingOverlay}>
            <ActivityIndicator size="small" color="#fff" />
          </View>
        )}

        {/* Carousel arrows */}
        {hasMultiplePhotos && (
          <>
            <TouchableOpacity
              style={[styles.carouselArrow, styles.carouselArrowLeft, currentPhotoIndex === 0 && styles.carouselArrowDisabled]}
              onPress={handlePrevPhoto}
              disabled={currentPhotoIndex === 0}
            >
              <MaterialCommunityIcons name="chevron-left" size={24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.carouselArrow,
                styles.carouselArrowRight,
                currentPhotoIndex === photoRefs.length - 1 && styles.carouselArrowDisabled,
              ]}
              onPress={handleNextPhoto}
              disabled={currentPhotoIndex === photoRefs.length - 1}
            >
              <MaterialCommunityIcons name="chevron-right" size={24} color="#fff" />
            </TouchableOpacity>

            {/* Photo indicator dots */}
            <View style={styles.photoIndicators}>
              {photoRefs.map((_, idx) => (
                <View
                  key={idx}
                  style={[styles.photoIndicatorDot, idx === currentPhotoIndex && styles.photoIndicatorDotActive]}
                />
              ))}
            </View>
          </>
        )}
      </View>

      {/* Info Box */}
      <View style={[styles.infoBox, { backgroundColor: isDark ? '#1a1a1e' : '#FFFFFF' }]}>
        <Text variant="titleMedium" style={[styles.restaurantName, { color: appColors.cardText }]} numberOfLines={1}>
          {restaurant.name}
        </Text>

        <View style={styles.restaurantMeta}>
          <MaterialCommunityIcons name="star" size={14} color={appColors.warning} />
          <Text variant="bodySmall" style={[styles.metaText, { color: appColors.textMuted }]}>
            {restaurant.rating.toFixed(1)}
          </Text>
          <Text variant="bodySmall" style={[styles.metaDot, { color: appColors.textMuted }]}>
            •
          </Text>
          <Text variant="bodySmall" style={[styles.metaText, { color: appColors.textMuted }]}>
            {restaurant.cuisine}
          </Text>
          <Text variant="bodySmall" style={[styles.metaDot, { color: appColors.textMuted }]}>
            •
          </Text>
          <Text variant="bodySmall" style={[styles.metaText, { color: appColors.textMuted }]}>
            {'$'.repeat(restaurant.price_level)}
          </Text>
        </View>

        <View style={styles.distanceRow}>
          <MaterialCommunityIcons name="map-marker-outline" size={14} color={appColors.textMuted} />
          <Text variant="bodySmall" style={[styles.distanceText, { color: appColors.textMuted }]}>
            {restaurant.distance_miles.toFixed(1)} mi
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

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
        mealWindow: (effectiveMealWindow as any) || null,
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

        recLoadingRef.current.add(restaurant.id);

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
                      opening_hours: response.opening_hours || null,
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

        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    };

    loadNext();

    return () => {
      cancelled = true;
    };
  }, [loading, restaurants.length, mealWindow, cachedSearch?.mealWindow]);

  // Photo loading for initial cards
  useEffect(() => {
    let cancelled = false;
    const abortController = new AbortController();

    const loadPhotos = async () => {
      const targets = restaurants
        .slice(0, 10)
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

            setCachedPhoto(restaurant.photo_reference || '', dataUrl);
            return { id: restaurant.id, photo_url: dataUrl };
          } catch (error) {
            photoRequestedRef.current.delete(restaurant.id);
            const err = error as any;
            if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') {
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

  // Handler for loading additional carousel photos
  const handleLoadPhoto = useCallback(
    async (photoRef: string, _index: number): Promise<string | null> => {
      try {
        const cachedUrl = getCachedPhoto(photoRef);
        if (cachedUrl) return cachedUrl;

        const response = await api.getFoodyFindsPhoto(photoRef, 600);
        const dataUrl = response?.photo_data_url;
        if (dataUrl) {
          setCachedPhoto(photoRef, dataUrl);
          return dataUrl;
        }
      } catch (error) {
        console.warn('Carousel photo load failed:', error);
      }
      return null;
    },
    [getCachedPhoto, setCachedPhoto]
  );

  const budgetCalories = Number.isFinite(remainingMacros.calories)
    ? Math.round(remainingMacros.calories)
    : 0;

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
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 12 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Budget card skeleton */}
            <View style={[styles.budgetCard, { backgroundColor: appColors.card }]}>
              <Skeleton width={120} height={14} borderRadius={4} />
              <View style={[styles.budgetRow, { marginTop: 12 }]}>
                {[1, 2, 3, 4].map((i) => (
                  <View key={i} style={styles.budgetItem}>
                    <Skeleton width={18} height={18} borderRadius={9} />
                    <Skeleton width={40} height={20} borderRadius={4} />
                  </View>
                ))}
              </View>
            </View>

            {/* Restaurant card skeletons */}
            {[1, 2, 3].map((i) => (
              <View key={i} style={[styles.restaurantCardContainer, { marginBottom: 16 }]}>
                <Skeleton width="100%" height={CARD_PHOTO_HEIGHT} borderRadius={0} />
                <View style={[styles.infoBox, { backgroundColor: appColors.card }]}>
                  <Skeleton width="70%" height={20} borderRadius={4} />
                  <Skeleton width="50%" height={14} borderRadius={4} style={{ marginTop: 8 }} />
                  <Skeleton width="30%" height={14} borderRadius={4} style={{ marginTop: 6 }} />
                </View>
              </View>
            ))}

            {/* Loading indicator */}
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
      <SafeAreaView style={styles.container} edges={['left', 'right']}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 12 }]}
          showsVerticalScrollIndicator={false}
        >
          {searchMeta && (
            <View style={styles.searchMetaContainer}>
              <Text variant="bodyMedium" style={{ color: appColors.textMuted }}>
                {searchMeta}
              </Text>
            </View>
          )}

          <Card variant="primary" style={styles.budgetCard}>
            <View style={styles.budgetHeader}>
              <Text variant="labelSmall" style={{ color: appColors.textMuted, letterSpacing: 1 }}>
                {mealLabel ? `${mealLabel.toUpperCase()} BUDGET` : 'MEAL BUDGET'}
              </Text>
            </View>
            <View style={styles.budgetRow}>
              <View style={styles.budgetItem}>
                <MaterialCommunityIcons name="fire" size={18} color={MACRO_META.calories.color} />
                <Text variant="titleMedium" style={[styles.budgetText, { color: appColors.text }]}>
                  {budgetCalories}
                </Text>
              </View>
              <View style={[styles.budgetDivider, { backgroundColor: appColors.divider }]} />
              <View style={styles.budgetItem}>
                <MaterialCommunityIcons name="food-drumstick" size={18} color={MACRO_META.protein.color} />
                <Text variant="titleMedium" style={[styles.budgetText, { color: appColors.text }]}>
                  {remainingMacros.protein_g}g
                </Text>
              </View>
              <View style={[styles.budgetDivider, { backgroundColor: appColors.divider }]} />
              <View style={styles.budgetItem}>
                <MaterialCommunityIcons name="bread-slice" size={18} color={MACRO_META.carbs.color} />
                <Text variant="titleMedium" style={[styles.budgetText, { color: appColors.text }]}>
                  {remainingMacros.carbs_g}g
                </Text>
              </View>
              <View style={[styles.budgetDivider, { backgroundColor: appColors.divider }]} />
              <View style={styles.budgetItem}>
                <MaterialCommunityIcons name="water" size={18} color={MACRO_META.fat.color} />
                <Text variant="titleMedium" style={[styles.budgetText, { color: appColors.text }]}>
                  {remainingMacros.fat_g}g
                </Text>
              </View>
            </View>
          </Card>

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

          {restaurants.length > 0 && (
            <View style={styles.restaurantsList}>
              {restaurants.map((restaurant, index) => (
                <AnimatedListItem key={restaurant.id} index={index} animation="fadeInUp">
                  <RestaurantCard
                    restaurant={restaurant}
                    onPress={() => {
                      haptics.tap();
                      navigation.navigate('RestaurantDetail', { restaurant });
                    }}
                    onLoadPhoto={handleLoadPhoto}
                    appColors={appColors}
                    isDark={isDark}
                  />
                </AnimatedListItem>
              ))}
            </View>
          )}

          {restaurants.length === 0 && (
            <View style={[styles.emptyCard, { backgroundColor: appColors.cardItem }]}>
              <MaterialCommunityIcons name="map-marker-off" size={64} color={appColors.textMuted} />
              <Text variant="titleMedium" style={[styles.emptyTitle, { color: appColors.text }]}>
                No Restaurants Found
              </Text>
              <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textMuted }]}>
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
  scrollContent: {
    padding: 20,
  },
  searchMetaContainer: {
    marginBottom: 16,
    paddingLeft: 4,
  },
  budgetCard: {
    padding: 16,
    borderRadius: 18,
    marginBottom: 20,
  },
  budgetHeader: {
    marginBottom: 12,
  },
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  budgetItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  budgetText: {
    fontFamily: 'Outfit_700Bold',
  },
  budgetDivider: {
    width: 1,
    height: 20,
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
  restaurantsList: {
    gap: 16,
  },
  restaurantCardContainer: {
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  photoContainer: {
    width: '100%',
    height: CARD_PHOTO_HEIGHT,
    position: 'relative',
  },
  restaurantPhoto: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselArrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselArrowLeft: {
    left: 10,
  },
  carouselArrowRight: {
    right: 10,
  },
  carouselArrowDisabled: {
    opacity: 0.3,
  },
  photoIndicators: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  photoIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  photoIndicatorDotActive: {
    backgroundColor: '#fff',
  },
  infoBox: {
    padding: 14,
  },
  restaurantName: {
    fontFamily: 'Outfit_600SemiBold',
  },
  restaurantMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    flexWrap: 'wrap',
  },
  metaText: {
    marginLeft: 4,
  },
  metaDot: {
    marginHorizontal: 6,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  distanceText: {
    marginLeft: 4,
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
