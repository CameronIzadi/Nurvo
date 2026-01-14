import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
  Image,
  Dimensions,
  StatusBar,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useFoodyFinds } from '../../context/FoodyFindsContext';
import { RecommendationResult, Restaurant } from '../../types/foodyFinds';
import { api } from '../../services/api';
import { MACRO_META } from '../../utils/macros';
import { haptics } from '../../utils/haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const HERO_HEIGHT = 380;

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
  const navigation = useNavigation();
  const { theme, isDark, appColors } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { cachedSearch, getCachedPhoto, setCachedPhoto } = useFoodyFinds();

  const { restaurant: initialRestaurant } = route.params;
  const [restaurant, setRestaurant] = useState(initialRestaurant);
  const [recommendation, setRecommendation] = useState<RecommendationResult | null>(() =>
    buildRecommendation(initialRestaurant)
  );
  const [loading, setLoading] = useState(!initialRestaurant.recommended_item);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [loadedPhotos, setLoadedPhotos] = useState<(string | null)[]>([]);
  const [loadingPhoto, setLoadingPhoto] = useState(false);

  const photoRefs = restaurant.photo_references || (restaurant.photo_reference ? [restaurant.photo_reference] : []);
  const hasMultiplePhotos = photoRefs.length > 1;
  const flatListRef = useRef<FlatList>(null);

  // Initialize with first photo or load it if not available
  useEffect(() => {
    if (loadedPhotos.length > 0) return;

    if (restaurant.photo_url) {
      setLoadedPhotos([restaurant.photo_url]);
    } else if (photoRefs[0]) {
      // Photo not pre-loaded on results screen, load it now
      setLoadingPhoto(true);
      handleLoadPhoto(photoRefs[0], 0).finally(() => setLoadingPhoto(false));
    }
  }, [restaurant.photo_url, loadedPhotos.length, photoRefs, handleLoadPhoto]);

  const handleLoadPhoto = useCallback(
    async (photoRef: string, index: number): Promise<string | null> => {
      try {
        const cachedUrl = getCachedPhoto(photoRef);
        if (cachedUrl) {
          setLoadedPhotos((prev) => {
            const updated = [...prev];
            updated[index] = cachedUrl;
            return updated;
          });
          return cachedUrl;
        }

        const response = await api.getFoodyFindsPhoto(photoRef, 800);
        const dataUrl = response?.photo_data_url;
        if (dataUrl) {
          setCachedPhoto(photoRef, dataUrl);
          setLoadedPhotos((prev) => {
            const updated = [...prev];
            updated[index] = dataUrl;
            return updated;
          });
          return dataUrl;
        }
      } catch (error) {
        console.warn('Photo load failed:', error);
      }
      return null;
    },
    [getCachedPhoto, setCachedPhoto]
  );

  // Handle swipe scroll end - detect index change and loop
  const handleScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const newIndex = Math.round(offsetX / SCREEN_WIDTH);

      if (newIndex !== currentPhotoIndex) {
        haptics.tap();
        setCurrentPhotoIndex(newIndex);

        // Load photo if not already loaded
        if (!loadedPhotos[newIndex] && photoRefs[newIndex]) {
          setLoadingPhoto(true);
          handleLoadPhoto(photoRefs[newIndex], newIndex).finally(() => setLoadingPhoto(false));
        }
      }
    },
    [currentPhotoIndex, loadedPhotos, photoRefs, handleLoadPhoto]
  );

  const scrollToIndex = useCallback((index: number) => {
    flatListRef.current?.scrollToIndex({ index, animated: true });
    setCurrentPhotoIndex(index);

    if (!loadedPhotos[index] && photoRefs[index]) {
      setLoadingPhoto(true);
      handleLoadPhoto(photoRefs[index], index).finally(() => setLoadingPhoto(false));
    }
  }, [loadedPhotos, photoRefs, handleLoadPhoto]);

  const handlePrevPhoto = useCallback(() => {
    haptics.tap();
    // Loop to last if at first
    const newIndex = currentPhotoIndex === 0 ? photoRefs.length - 1 : currentPhotoIndex - 1;
    scrollToIndex(newIndex);
  }, [currentPhotoIndex, photoRefs.length, scrollToIndex]);

  const handleNextPhoto = useCallback(() => {
    haptics.tap();
    // Loop to first if at last
    const newIndex = currentPhotoIndex === photoRefs.length - 1 ? 0 : currentPhotoIndex + 1;
    scrollToIndex(newIndex);
  }, [currentPhotoIndex, photoRefs.length, scrollToIndex]);

  const currentPhotoUrl = loadedPhotos[currentPhotoIndex] || restaurant.photo_url;

  const openDirections = () => {
    haptics.tap();
    const { latitude, longitude, name, address } = restaurant;
    const encodedAddress = encodeURIComponent(address || name);
    const url = Platform.select({
      ios: `maps://app?daddr=${latitude},${longitude}&q=${encodedAddress}`,
      android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodedAddress})`,
      default: `https://maps.apple.com/?daddr=${latitude},${longitude}&q=${encodedAddress}`,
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
          // Update restaurant with opening hours if returned
          if (response.opening_hours) {
            setRestaurant((prev) => ({ ...prev, opening_hours: response.opening_hours }));
          }
        }
      } catch (error) {
        console.error('Error loading recommendation:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRecommendation();
  }, [cachedSearch?.mealWindow, recommendation, restaurant.address, restaurant.id, restaurant.name]);

  const openingHoursText = restaurant.opening_hours?.hours_today;
  const isOpen = restaurant.opening_hours?.is_open;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: tabBarHeight + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Image Section - Swipeable */}
        <View style={styles.heroContainer}>
          {hasMultiplePhotos ? (
            <FlatList
              ref={flatListRef}
              data={photoRefs}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleScrollEnd}
              keyExtractor={(_, index) => index.toString()}
              getItemLayout={(_, index) => ({
                length: SCREEN_WIDTH,
                offset: SCREEN_WIDTH * index,
                index,
              })}
              renderItem={({ item: photoRef, index }) => {
                const photoUrl = loadedPhotos[index] || (index === 0 ? restaurant.photo_url : null);
                return (
                  <View style={styles.heroSlide}>
                    {photoUrl ? (
                      <Image source={{ uri: photoUrl }} style={styles.heroImage} resizeMode="cover" />
                    ) : (
                      <View style={[styles.heroPlaceholder, { backgroundColor: appColors.cardItem }]}>
                        <ActivityIndicator size="large" color={appColors.textMuted} />
                      </View>
                    )}
                  </View>
                );
              }}
            />
          ) : currentPhotoUrl ? (
            <Image source={{ uri: currentPhotoUrl }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={[styles.heroPlaceholder, { backgroundColor: appColors.cardItem }]}>
              <MaterialCommunityIcons name="silverware-fork-knife" size={64} color={appColors.textMuted} />
            </View>
          )}

          {/* Gradient overlay for back button visibility */}
          <LinearGradient
            colors={['rgba(0,0,0,0.4)', 'transparent']}
            style={styles.heroGradient}
            pointerEvents="none"
          />

          {/* Back button */}
          <TouchableOpacity
            style={[styles.backButton, { top: insets.top + 10 }]}
            onPress={() => {
              haptics.tap();
              navigation.goBack();
            }}
          >
            <MaterialCommunityIcons name="chevron-left" size={28} color="#fff" />
          </TouchableOpacity>

          {/* Photo loading overlay */}
          {loadingPhoto && (
            <View style={styles.photoLoadingOverlay}>
              <ActivityIndicator size="large" color="#fff" />
            </View>
          )}

          {/* Carousel arrows - always enabled for looping */}
          {hasMultiplePhotos && (
            <>
              <TouchableOpacity
                style={[styles.carouselArrow, styles.carouselArrowLeft]}
                onPress={handlePrevPhoto}
              >
                <MaterialCommunityIcons name="chevron-left" size={28} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.carouselArrow, styles.carouselArrowRight]}
                onPress={handleNextPhoto}
              >
                <MaterialCommunityIcons name="chevron-right" size={28} color="#fff" />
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

        {/* Restaurant Info Box - Connected to Image */}
        <View style={[styles.infoBox, { backgroundColor: isDark ? '#2a2520' : '#F5F0E8' }]}>
          <Text variant="headlineLarge" style={[styles.restaurantName, { color: isDark ? '#FAFAFA' : '#18181B' }]}>
            {restaurant.name}
          </Text>

          {/* Meta Row - Rating, Cuisine, Price, Distance */}
          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="star" size={16} color={appColors.warning} />
            <Text variant="bodyMedium" style={[styles.metaText, { color: isDark ? '#A1A1AA' : '#52525B' }]}>
              {restaurant.rating.toFixed(1)}
            </Text>
            <Text variant="bodyMedium" style={[styles.metaDot, { color: isDark ? '#71717A' : '#A1A1AA' }]}>•</Text>
            <Text variant="bodyMedium" style={{ color: isDark ? '#A1A1AA' : '#52525B' }}>
              {restaurant.cuisine}
            </Text>
            <Text variant="bodyMedium" style={[styles.metaDot, { color: isDark ? '#71717A' : '#A1A1AA' }]}>•</Text>
            <Text variant="bodyMedium" style={{ color: isDark ? '#A1A1AA' : '#52525B' }}>
              {'$'.repeat(restaurant.price_level)}
            </Text>
            <Text variant="bodyMedium" style={[styles.metaDot, { color: isDark ? '#71717A' : '#A1A1AA' }]}>•</Text>
            <Text variant="bodyMedium" style={{ color: isDark ? '#A1A1AA' : '#52525B' }}>
              {restaurant.distance_miles.toFixed(1)} mi
            </Text>
          </View>

          {/* Hours Row - Separate line for clarity */}
          {openingHoursText && (
            <View style={styles.hoursRow}>
              <MaterialCommunityIcons
                name={isOpen === false ? 'clock-outline' : 'clock-check-outline'}
                size={16}
                color={isOpen === false ? appColors.error : appColors.success}
              />
              <Text
                variant="bodyMedium"
                style={[styles.hoursText, { color: isOpen === false ? appColors.error : appColors.success }]}
              >
                {isOpen === false ? 'Closed' : openingHoursText}
              </Text>
            </View>
          )}

          {/* Address Row */}
          <TouchableOpacity onPress={openDirections} style={styles.addressButton}>
            <MaterialCommunityIcons name="map-marker-outline" size={16} color={appColors.primary} />
            <Text variant="bodyMedium" style={[styles.addressText, { color: appColors.primary }]} numberOfLines={1}>
              {restaurant.address}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Best Pick Card */}
        {loading ? (
          <View style={[styles.loadingCard, { backgroundColor: isDark ? appColors.surface : '#FFFFFF' }]}>
            <ActivityIndicator size="large" color={appColors.primary} />
            <Text variant="bodyMedium" style={[styles.loadingText, { color: appColors.textMuted }]}>
              Analyzing menu for your needs...
            </Text>
          </View>
        ) : recommendation ? (
          recommendation.reliability_label === 'LOW' ? (
            // Low reliability - show simplified fallback card
            <View style={[styles.fallbackCard, { backgroundColor: isDark ? appColors.surface : '#FFFFFF' }]}>
              <View style={[styles.fallbackIconContainer, { backgroundColor: isDark ? '#3d3020' : '#FFF8E8' }]}>
                <MaterialCommunityIcons name="food-variant" size={32} color={appColors.warning} />
              </View>

              <Text variant="labelSmall" style={[styles.fallbackLabel, { color: appColors.textMuted }]}>
                SUGGESTED ORDER
              </Text>

              <Text variant="headlineSmall" style={[styles.fallbackItem, { color: appColors.text }]}>
                {recommendation.recommended_item}
              </Text>

              <View style={[styles.fallbackReasonBox, { backgroundColor: isDark ? appColors.cardItem : '#F5F5F5' }]}>
                <MaterialCommunityIcons name="information-outline" size={18} color={appColors.textMuted} />
                <Text variant="bodySmall" style={[styles.fallbackReasonText, { color: appColors.textMuted }]}>
                  {restaurant.fallback_reason || 'Menu not available online'}
                </Text>
              </View>

              <Text variant="bodySmall" style={[styles.fallbackDisclaimer, { color: appColors.textMuted }]}>
                Estimate based on typical {restaurant.cuisine?.toLowerCase()} dishes
              </Text>

              {/* Estimated macros - smaller and clearly marked as estimates */}
              <View style={[styles.fallbackMacroRow, { borderTopColor: isDark ? '#333' : '#E5E5E5' }]}>
                <View style={styles.fallbackMacroItem}>
                  <MaterialCommunityIcons name="fire" size={16} color={MACRO_META.calories.color} />
                  <Text variant="bodyMedium" style={{ color: appColors.textMuted }}>
                    ~{recommendation.estimated_macros?.calories || '?'} cal
                  </Text>
                </View>
                <View style={styles.fallbackMacroItem}>
                  <MaterialCommunityIcons name="food-drumstick" size={16} color={MACRO_META.protein.color} />
                  <Text variant="bodyMedium" style={{ color: appColors.textMuted }}>
                    ~{recommendation.estimated_macros?.protein ?? '?'}g
                  </Text>
                </View>
                <View style={styles.fallbackMacroItem}>
                  <MaterialCommunityIcons name="bread-slice" size={16} color={MACRO_META.carbs.color} />
                  <Text variant="bodyMedium" style={{ color: appColors.textMuted }}>
                    ~{recommendation.estimated_macros?.carbs ?? '?'}g
                  </Text>
                </View>
                <View style={styles.fallbackMacroItem}>
                  <MaterialCommunityIcons name="water" size={16} color={MACRO_META.fat.color} />
                  <Text variant="bodyMedium" style={{ color: appColors.textMuted }}>
                    ~{recommendation.estimated_macros?.fat ?? '?'}g
                  </Text>
                </View>
              </View>

              {restaurant.menu_search_url && (
                <TouchableOpacity
                  style={[styles.searchMenuButtonLarge, { backgroundColor: appColors.primary }]}
                  onPress={() => {
                    haptics.tap();
                    Linking.openURL(restaurant.menu_search_url!);
                  }}
                >
                  <MaterialCommunityIcons name="magnify" size={20} color="#fff" />
                  <Text variant="labelLarge" style={styles.searchMenuButtonText}>
                    Search for Menu
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            // Normal reliability - show full recommendation card
            <View style={[styles.bestPickCard, { backgroundColor: isDark ? appColors.surface : '#FFFFFF' }]}>
              {/* Header */}
              <Text variant="labelSmall" style={[styles.bestPickLabel, { color: appColors.textMuted }]}>
                BEST PICK FOR YOU
              </Text>

              {/* Item Name */}
              <Text variant="headlineMedium" style={[styles.bestPickItem, { color: appColors.text }]}>
                {recommendation.recommended_item}
              </Text>

              {/* Calories */}
              <View style={styles.caloriesRow}>
                <MaterialCommunityIcons name="fire" size={20} color={MACRO_META.calories.color} />
                <Text variant="titleMedium" style={[styles.caloriesValue, { color: appColors.text }]}>
                  ~{recommendation.estimated_macros?.calories || 0}
                </Text>
                <Text variant="bodyMedium" style={{ color: appColors.textMuted }}>calories</Text>
              </View>

              {/* Macro Row - Horizontal */}
              <View style={styles.macroRow}>
                <View style={styles.macroItem}>
                  <View style={[styles.macroIcon, { backgroundColor: `${MACRO_META.protein.color}20` }]}>
                    <MaterialCommunityIcons name="food-drumstick" size={18} color={MACRO_META.protein.color} />
                  </View>
                  <Text variant="titleMedium" style={[styles.macroValue, { color: appColors.text }]}>
                    {recommendation.estimated_macros?.protein ?? 0}g
                  </Text>
                  <Text variant="bodySmall" style={{ color: appColors.textMuted }}>protein</Text>
                </View>

                <View style={styles.macroItem}>
                  <View style={[styles.macroIcon, { backgroundColor: `${MACRO_META.carbs.color}20` }]}>
                    <MaterialCommunityIcons name="bread-slice" size={18} color={MACRO_META.carbs.color} />
                  </View>
                  <Text variant="titleMedium" style={[styles.macroValue, { color: appColors.text }]}>
                    {recommendation.estimated_macros?.carbs ?? 0}g
                  </Text>
                  <Text variant="bodySmall" style={{ color: appColors.textMuted }}>carbs</Text>
                </View>

                <View style={styles.macroItem}>
                  <View style={[styles.macroIcon, { backgroundColor: `${MACRO_META.fat.color}20` }]}>
                    <MaterialCommunityIcons name="water" size={18} color={MACRO_META.fat.color} />
                  </View>
                  <Text variant="titleMedium" style={[styles.macroValue, { color: appColors.text }]}>
                    {recommendation.estimated_macros?.fat ?? 0}g
                  </Text>
                  <Text variant="bodySmall" style={{ color: appColors.textMuted }}>fat</Text>
                </View>
              </View>

              {/* Modification Tip - Larger and more prominent */}
              {recommendation.modification_instruction && (
                <View style={[styles.modificationTip, { backgroundColor: isDark ? '#3d3020' : '#FFF8E8' }]}>
                  <View style={styles.modificationHeader}>
                    <MaterialCommunityIcons name="lightbulb-on" size={22} color={appColors.warning} />
                    <Text variant="labelMedium" style={[styles.modificationLabel, { color: appColors.warning }]}>
                      PRO TIP
                    </Text>
                  </View>
                  <Text variant="bodyLarge" style={[styles.modificationText, { color: isDark ? '#FAFAFA' : '#18181B' }]}>
                    {recommendation.modification_instruction}
                  </Text>
                </View>
              )}
            </View>
          )
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: isDark ? appColors.surface : '#FFFFFF' }]}>
            <MaterialCommunityIcons name="food-off" size={48} color={appColors.textMuted} />
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textMuted }]}>
              Recommendation unavailable right now.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  heroContainer: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
    position: 'relative',
  },
  heroSlide: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  backButton: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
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
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  carouselArrowLeft: {
    left: 16,
  },
  carouselArrowRight: {
    right: 16,
  },
  photoIndicators: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    zIndex: 10,
  },
  photoIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  photoIndicatorDotActive: {
    backgroundColor: '#fff',
  },
  infoBox: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    marginBottom: 20,
  },
  restaurantName: {
    fontFamily: 'Outfit_700Bold',
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    marginBottom: 8,
  },
  metaText: {
    marginLeft: 4,
  },
  metaDot: {
    marginHorizontal: 6,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 6,
  },
  hoursText: {
    fontFamily: 'Outfit_500Medium',
  },
  addressButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addressText: {
    textDecorationLine: 'underline',
  },
  loadingCard: {
    marginHorizontal: 20,
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  bestPickCard: {
    marginHorizontal: 20,
    padding: 24,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
  bestPickLabel: {
    letterSpacing: 1,
    marginBottom: 12,
  },
  bestPickItem: {
    fontFamily: 'Outfit_700Bold',
    marginBottom: 12,
  },
  caloriesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  caloriesValue: {
    fontFamily: 'Outfit_700Bold',
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  macroItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  macroIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  macroValue: {
    fontFamily: 'Outfit_700Bold',
  },
  modificationTip: {
    padding: 16,
    borderRadius: 16,
    marginTop: 4,
  },
  modificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  modificationLabel: {
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 0.5,
  },
  modificationText: {
    fontFamily: 'Outfit_500Medium',
    lineHeight: 24,
  },
  searchMenuButtonText: {
    color: '#fff',
    fontFamily: 'Outfit_600SemiBold',
  },
  emptyCard: {
    marginHorizontal: 20,
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 12,
    textAlign: 'center',
  },
  // Fallback card styles (for LOW reliability)
  fallbackCard: {
    marginHorizontal: 20,
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
  fallbackIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  fallbackLabel: {
    letterSpacing: 1,
    marginBottom: 8,
  },
  fallbackItem: {
    fontFamily: 'Outfit_600SemiBold',
    textAlign: 'center',
    marginBottom: 16,
  },
  fallbackReasonBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  fallbackReasonText: {
    flex: 1,
  },
  fallbackDisclaimer: {
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 16,
  },
  fallbackMacroRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingTop: 16,
    borderTopWidth: 1,
    marginBottom: 20,
  },
  fallbackMacroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  searchMenuButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 25,
    gap: 8,
    width: '100%',
  },
});
