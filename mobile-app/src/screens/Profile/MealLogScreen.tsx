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
              { height: sheetHeight, transform: [{ translateY: sheetTranslateY }] },
            ]}
          >
            <LinearGradient
              colors={['#2A0C4E', '#5A23B2', '#6D28D9']}
              start={{ x: 0.1, y: 0.1 }}
              end={{ x: 0.9, y: 0.9 }}
              style={styles.sheetGradient}
            >
              <ScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
                <View style={styles.sheetHandle} />
                <View style={styles.sheetHeader}>
                  <View style={styles.sheetTitleGroup}>
                    <Text style={styles.sheetTitle} numberOfLines={2}>
                      {selectedMeal?.food_name || 'Meal Details'}
                    </Text>
                    <Text style={styles.sheetSubtitle}>
                      Logged at {selectedMeal ? formatTime(selectedMeal.logged_at) : '--'}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.sheetClose} onPress={closeSheet}>
                    <MaterialCommunityIcons name="close" size={20} color="#F8F5FF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.sheetImageWrap}>
                  {selectedMeal?.image_url ? (
                    <Image source={{ uri: selectedMeal.image_url }} style={styles.sheetImage} />
                  ) : (
                    <View style={[styles.sheetImage, styles.sheetImagePlaceholder]}>
                      <MaterialCommunityIcons name="food" size={42} color="rgba(248,245,255,0.7)" />
                    </View>
                  )}
                </View>

                <View style={styles.sheetStats}>
                  <View style={styles.sheetCalories}>
                    <Text style={styles.sheetCaloriesLabel}>Calories</Text>
                    <View style={styles.sheetCaloriesRow}>
                      <Text style={styles.sheetCaloriesValue}>{formatMacro(selectedMeal?.calories)}</Text>
                      <Text style={styles.sheetCaloriesUnit}>kcal</Text>
                    </View>
                  </View>

                  <View style={styles.sheetMacroGrid}>
                    <View style={styles.sheetMacroTile}>
                      <Text style={styles.sheetMacroLabel}>Protein</Text>
                      <View style={styles.sheetMacroValueRow}>
                        <Text style={styles.sheetMacroValue}>{formatMacro(selectedMeal?.protein_g)}</Text>
                        <Text style={styles.sheetMacroUnit}>g</Text>
                      </View>
                    </View>
                    <View style={styles.sheetMacroTile}>
                      <Text style={styles.sheetMacroLabel}>Carbs</Text>
                      <View style={styles.sheetMacroValueRow}>
                        <Text style={styles.sheetMacroValue}>{formatMacro(selectedMeal?.carbs_g)}</Text>
                        <Text style={styles.sheetMacroUnit}>g</Text>
                      </View>
                    </View>
                    <View style={styles.sheetMacroTile}>
                      <Text style={styles.sheetMacroLabel}>Fat</Text>
                      <View style={styles.sheetMacroValueRow}>
                        <Text style={styles.sheetMacroValue}>{formatMacro(selectedMeal?.fat_g)}</Text>
                        <Text style={styles.sheetMacroUnit}>g</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </ScrollView>
            </LinearGradient>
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
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8, 6, 16, 0.6)',
  },
  backdropPressable: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  sheetContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  sheetGradient: {
    flex: 1,
  },
  sheetContent: {
    padding: 20,
    paddingBottom: 36,
    gap: 16,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 48,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 245, 255, 0.35)',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  sheetTitleGroup: {
    flex: 1,
    paddingRight: 12,
  },
  sheetTitle: {
    fontWeight: '700',
    fontSize: 18,
    color: '#F8F5FF',
  },
  sheetSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: 'rgba(248, 245, 255, 0.68)',
  },
  sheetClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetImageWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  sheetImage: {
    width: '100%',
    height: 240,
    borderRadius: 22,
  },
  sheetImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetStats: {
    gap: 16,
  },
  sheetCalories: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  sheetCaloriesLabel: {
    fontWeight: '600',
    color: 'rgba(248, 245, 255, 0.8)',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontSize: 12,
  },
  sheetCaloriesRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 6,
  },
  sheetCaloriesValue: {
    fontWeight: '700',
    fontSize: 40,
    color: '#F8F5FF',
  },
  sheetCaloriesUnit: {
    fontWeight: '500',
    fontSize: 16,
    color: 'rgba(248, 245, 255, 0.75)',
  },
  sheetMacroGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  sheetMacroTile: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  sheetMacroLabel: {
    fontWeight: '500',
    fontSize: 12,
    color: 'rgba(248, 245, 255, 0.7)',
  },
  sheetMacroValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 6,
  },
  sheetMacroValue: {
    fontWeight: '700',
    fontSize: 22,
    color: '#F8F5FF',
  },
  sheetMacroUnit: {
    fontWeight: '500',
    fontSize: 12,
    color: 'rgba(248, 245, 255, 0.7)',
  },
});
