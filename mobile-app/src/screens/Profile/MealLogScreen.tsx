import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Animated,
  Easing,
  Pressable,
  useWindowDimensions,
  Modal,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';

type Meal = {
  id: string;
  logged_at: string;
  image_url?: string;
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

type GroupedMeals = {
  date: string;
  displayDate: string;
  meals: Meal[];
  totalCalories: number;
};

const PAGE_SIZE = 20;
const MEAL_LOG_CACHE_KEY = 'meal_log_cache_v2';
const MEAL_LOG_CACHE_TTL_MS = 5 * 60 * 1000;
const SCREEN_WIDTH = Dimensions.get('window').width;

const accentColor = '#C4A484';

export default function MealLogScreen() {
  const { theme, appColors } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  // Modal state
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [isSheetVisible, setIsSheetVisible] = useState(false);
  const sheetHeight = Math.round(windowHeight * 0.75);
  const sheetTranslateY = useRef(new Animated.Value(sheetHeight)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  const cacheMeals = useCallback(async (nextMeals: Meal[], cursor: string | null) => {
    try {
      await AsyncStorage.setItem(
        MEAL_LOG_CACHE_KEY,
        JSON.stringify({
          meals: nextMeals,
          nextCursor: cursor,
          timestamp: Date.now(),
        })
      );
    } catch (error) {
      console.warn('Meal log cache write failed:', error);
    }
  }, []);

  const fetchMeals = useCallback(async (cursor?: string, replace = false) => {
    const isLoadMore = Boolean(cursor) && !replace;
    if (isLoadMore) {
      setLoadingMore(true);
    } else if (!refreshing) {
      setLoading(true);
    }
    try {
      const response = await api.getMeals(undefined, undefined, { limit: PAGE_SIZE, cursor });
      if (response.success && Array.isArray(response.meals)) {
        const fetchedMeals = response.meals as Meal[];
        const next = response.next_cursor || null;
        setNextCursor(next);
        setMeals((prev) => {
          const merged = replace ? fetchedMeals : [...prev, ...fetchedMeals];
          cacheMeals(merged, next);
          return merged;
        });
      } else if (replace) {
        setMeals([]);
        setNextCursor(null);
      }
    } catch (err) {
      console.error('Failed to fetch meals:', err);
      if (replace) {
        setMeals([]);
        setNextCursor(null);
      }
    } finally {
      setLoadingMore(false);
      setLoading(false);
      setRefreshing(false);
    }
  }, [cacheMeals, refreshing]);

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      try {
        const cached = await AsyncStorage.getItem(MEAL_LOG_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          const age = Date.now() - (parsed.timestamp || 0);
          if (Array.isArray(parsed.meals) && age < MEAL_LOG_CACHE_TTL_MS) {
            if (isMounted) {
              setMeals(parsed.meals);
              setNextCursor(parsed.nextCursor || null);
              setLoading(false);
            }
            return;
          }
        }
      } catch (error) {
        console.warn('Meal log cache read failed:', error);
      }

      if (isMounted) {
        fetchMeals(undefined, true);
      }
    };

    init();

    return () => {
      isMounted = false;
    };
  }, [fetchMeals]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMeals(undefined, true);
  }, [fetchMeals]);

  // Modal functions
  const openSheet = useCallback((meal: Meal) => {
    setSelectedMeal(meal);
    sheetTranslateY.setValue(sheetHeight);
    backdropOpacity.setValue(0);
    setIsSheetVisible(true);

    Animated.parallel([
      Animated.timing(sheetTranslateY, {
        toValue: 0,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [sheetHeight, sheetTranslateY, backdropOpacity]);

  const closeSheet = useCallback(() => {
    Animated.parallel([
      Animated.timing(sheetTranslateY, {
        toValue: sheetHeight,
        duration: 300,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setIsSheetVisible(false);
        setSelectedMeal(null);
      }
    });
  }, [sheetHeight, sheetTranslateY, backdropOpacity]);

  const groupedMeals = useMemo((): GroupedMeals[] => {
    const groups: Record<string, GroupedMeals> = {};

    meals.forEach((meal) => {
      const date = new Date(meal.logged_at);
      const dateKey = date.toISOString().split('T')[0];

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      let displayDate: string;
      if (dateKey === today.toISOString().split('T')[0]) {
        displayDate = 'Today';
      } else if (dateKey === yesterday.toISOString().split('T')[0]) {
        displayDate = 'Yesterday';
      } else {
        displayDate = date.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        });
      }

      if (!groups[dateKey]) {
        groups[dateKey] = {
          date: dateKey,
          displayDate,
          meals: [],
          totalCalories: 0,
        };
      }
      groups[dateKey].meals.push(meal);
      groups[dateKey].totalCalories += Number(meal.calories) || 0;
    });

    return Object.values(groups).sort((a, b) => b.date.localeCompare(a.date));
  }, [meals]);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatMacro = (value?: number | null) => {
    const num = Number(value);
    return Number.isFinite(num) ? Math.round(num) : 0;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={accentColor} />
          <Text variant="bodyMedium" style={[styles.loadingText, { color: appColors.textMuted }]}>
            Loading meals...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={accentColor}
          />
        }
      >
        {groupedMeals.length > 0 ? (
          groupedMeals.map((group) => (
            <View key={group.date} style={styles.dateGroup}>
              {/* Date Header */}
              <View style={styles.dateHeader}>
                <Text style={[styles.dateTitle, { color: appColors.cardText }]}>
                  {group.displayDate}
                </Text>
                <Text style={[styles.dateCalories, { color: appColors.textMuted }]}>
                  {Math.round(group.totalCalories)} cal
                </Text>
              </View>

              {/* Meals for this date */}
              <LinearGradient
                colors={appColors.cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.mealsCard}
              >
                {group.meals.map((meal, index) => (
                  <TouchableOpacity
                    key={meal.id}
                    style={[
                      styles.mealRow,
                      index < group.meals.length - 1 && styles.mealRowBorder,
                    ]}
                    onPress={() => openSheet(meal)}
                    activeOpacity={0.7}
                  >
                    {/* Thumbnail */}
                    {meal.image_url ? (
                      <Image source={{ uri: meal.image_url }} style={styles.thumbnail} />
                    ) : (
                      <View style={[styles.thumbnailPlaceholder, { backgroundColor: 'rgba(196, 164, 132, 0.15)' }]}>
                        <MaterialCommunityIcons name="food" size={20} color={accentColor} />
                      </View>
                    )}

                    {/* Meal Info */}
                    <View style={styles.mealInfo}>
                      <Text style={[styles.mealName, { color: appColors.cardText }]} numberOfLines={1}>
                        {meal.food_name}
                      </Text>
                      <Text style={[styles.mealTime, { color: appColors.textMuted }]}>
                        {formatTime(meal.logged_at)}
                      </Text>
                    </View>

                    {/* Calories */}
                    <View style={styles.mealMacros}>
                      <Text style={[styles.mealCalories, { color: accentColor }]}>
                        {formatMacro(meal.calories)}
                      </Text>
                      <Text style={[styles.calLabel, { color: appColors.textMuted }]}>cal</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </LinearGradient>
            </View>
          ))
        ) : (
          <LinearGradient
            colors={appColors.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyCard}
          >
            <MaterialCommunityIcons name="food-off" size={48} color={appColors.textMuted} />
            <Text style={[styles.emptyTitle, { color: appColors.cardText }]}>
              No Meals Yet
            </Text>
            <Text style={[styles.emptyText, { color: appColors.textMuted }]}>
              Start logging meals by taking photos with the camera button
            </Text>
          </LinearGradient>
        )}

        {nextCursor && (
          <TouchableOpacity
            style={[styles.loadMoreButton, { borderColor: accentColor }]}
            onPress={() => fetchMeals(nextCursor)}
            disabled={loadingMore}
          >
            {loadingMore ? (
              <ActivityIndicator size={16} color={accentColor} />
            ) : (
              <Text style={[styles.loadMoreText, { color: accentColor }]}>Load More</Text>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Meal Detail Sheet */}
      <Modal
        visible={isSheetVisible}
        transparent
        statusBarTranslucent
        animationType="none"
        onRequestClose={closeSheet}
      >
        <View style={styles.modalContainer}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
          <Pressable
            style={[styles.backdropPressable, { bottom: sheetHeight }]}
            onPress={closeSheet}
          />
          <Animated.View
            style={[
              styles.sheetContainer,
              {
                height: sheetHeight,
                transform: [{ translateY: sheetTranslateY }],
                backgroundColor: appColors.surface,
              },
            ]}
          >
            <View style={[styles.sheetHandle, { backgroundColor: appColors.border }]} />
            <ScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
              {/* Image Hero */}
              <View style={styles.sheetImageWrap}>
                {selectedMeal?.image_url ? (
                  <Image source={{ uri: selectedMeal.image_url }} style={styles.sheetImage} />
                ) : (
                  <View style={[styles.sheetImage, styles.sheetImagePlaceholder, { backgroundColor: appColors.surfaceAlt }]}>
                    <MaterialCommunityIcons name="food" size={48} color={appColors.textMuted} />
                  </View>
                )}
                <TouchableOpacity
                  style={[styles.sheetClose, { backgroundColor: appColors.surface }]}
                  onPress={closeSheet}
                >
                  <MaterialCommunityIcons name="close" size={20} color={appColors.text} />
                </TouchableOpacity>
              </View>

              {/* Meal Info */}
              <View style={styles.sheetInfo}>
                <Text style={[styles.sheetTitle, { color: appColors.text }]} numberOfLines={2}>
                  {selectedMeal?.food_name || 'Meal Details'}
                </Text>
                <Text style={[styles.sheetSubtitle, { color: appColors.textMuted }]}>
                  {selectedMeal ? formatTime(selectedMeal.logged_at) : '--'}
                </Text>
              </View>

              {/* Calories Card */}
              <View style={[styles.sheetCaloriesCard, { backgroundColor: appColors.surfaceAlt }]}>
                <Text style={[styles.sheetCaloriesValue, { color: appColors.text }]}>
                  {formatMacro(selectedMeal?.calories)}
                </Text>
                <Text style={[styles.sheetCaloriesLabel, { color: appColors.textMuted }]}>
                  calories
                </Text>
              </View>

              {/* Macros Grid */}
              <View style={styles.sheetMacroGrid}>
                {[
                  { label: 'Protein', value: formatMacro(selectedMeal?.protein_g), color: '#10B981' },
                  { label: 'Carbs', value: formatMacro(selectedMeal?.carbs_g), color: '#F59E0B' },
                  { label: 'Fat', value: formatMacro(selectedMeal?.fat_g), color: '#EC4899' },
                ].map((macro) => (
                  <View
                    key={macro.label}
                    style={[styles.sheetMacroTile, { backgroundColor: appColors.surfaceAlt }]}
                  >
                    <View style={[styles.sheetMacroDot, { backgroundColor: macro.color }]} />
                    <Text style={[styles.sheetMacroValue, { color: appColors.text }]}>
                      {macro.value}
                      <Text style={[styles.sheetMacroUnit, { color: appColors.textMuted }]}>g</Text>
                    </Text>
                    <Text style={[styles.sheetMacroLabel, { color: appColors.textMuted }]}>
                      {macro.label}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </Animated.View>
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
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  // Date groups
  dateGroup: {
    marginBottom: 20,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  dateTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  dateCalories: {
    fontSize: 13,
    fontWeight: '500',
  },

  // Meals card
  mealsCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  mealRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },

  // Thumbnail
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  thumbnailPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Meal info
  mealInfo: {
    flex: 1,
  },
  mealName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  mealTime: {
    fontSize: 12,
  },

  // Macros
  mealMacros: {
    alignItems: 'flex-end',
  },
  mealCalories: {
    fontSize: 18,
    fontWeight: '700',
  },
  calLabel: {
    fontSize: 11,
    marginTop: -2,
  },

  // Empty state
  emptyCard: {
    padding: 40,
    borderRadius: 16,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Load more
  loadMoreButton: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 8,
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // Sheet modal
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  backdropPressable: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginTop: 12,
    marginBottom: 8,
  },
  sheetContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sheetImageWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  sheetImage: {
    width: '100%',
    height: 220,
    borderRadius: 16,
  },
  sheetImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetClose: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetInfo: {
    marginTop: 20,
    marginBottom: 4,
  },
  sheetTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 22,
    lineHeight: 28,
  },
  sheetSubtitle: {
    marginTop: 4,
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
  },
  sheetCaloriesCard: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 24,
    borderRadius: 16,
    marginTop: 16,
  },
  sheetCaloriesValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 48,
  },
  sheetCaloriesLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
  },
  sheetMacroGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  sheetMacroTile: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  sheetMacroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  sheetMacroValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
  },
  sheetMacroUnit: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
  },
  sheetMacroLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
    marginTop: 4,
  },
});
