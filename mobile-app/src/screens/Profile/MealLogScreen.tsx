import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Image } from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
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

const PAGE_SIZE = 10;
const MEAL_LOG_CACHE_KEY = 'meal_log_cache_v1';
const MEAL_LOG_CACHE_TTL_MS = 5 * 60 * 1000;

export default function MealLogScreen() {
  const { theme, isDark, appColors } = useTheme();
  const cardGradient = appColors.cardGradient;
  const infoGradient = isDark ? ['#1E3A5F', '#2A4A6F'] : ['#e3f2fd', '#f1f8ff'];
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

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
    } else {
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
      if (isLoadMore) {
        setLoadingMore(false);
      } else {
        setLoading(false);
      }
    }
  }, [cacheMeals]);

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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading your meals...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="history" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Meal Log
          </Text>
          <Text variant="bodyMedium" style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            Your nutrition history
          </Text>
        </LinearGradient>

        {meals.length > 0 ? (
          meals.map((meal) => (
            <LinearGradient
              key={meal.id}
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.mealCard}
            >
              <View style={styles.mealHeader}>
                <View style={styles.mealTitleRow}>
                  <MaterialCommunityIcons name="food" size={20} color="#13c8ec" />
                  <Text variant="titleMedium" style={[styles.mealName, { color: theme.colors.onSurface }]}>
                    {meal.food_name}
                  </Text>
                </View>
                <Text variant="bodySmall" style={[styles.mealDate, { color: theme.colors.onSurfaceVariant }]}>
                  {formatDate(meal.logged_at)}
                </Text>
              </View>

              {meal.image_url && (
                <Image source={{ uri: meal.image_url }} style={styles.mealImage} />
              )}

              <View style={styles.macrosRow}>
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="fire" size={16} color="#FF6B35" />
                  <Text variant="labelMedium" style={[styles.macroValue, { color: theme.colors.onSurfaceVariant }]}>
                    {meal.calories} cal
                  </Text>
                </View>
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="food-drumstick" size={16} color="#13c8ec" />
                  <Text variant="labelMedium" style={[styles.macroValue, { color: theme.colors.onSurfaceVariant }]}>
                    {meal.protein_g}g protein
                  </Text>
                </View>
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="bread-slice" size={16} color="#FFC107" />
                  <Text variant="labelMedium" style={[styles.macroValue, { color: theme.colors.onSurfaceVariant }]}>
                    {meal.carbs_g}g carbs
                  </Text>
                </View>
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="water" size={16} color="#FF9800" />
                  <Text variant="labelMedium" style={[styles.macroValue, { color: theme.colors.onSurfaceVariant }]}>
                    {meal.fat_g}g fat
                  </Text>
                </View>
              </View>
            </LinearGradient>
          ))
        ) : (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyCard}
          >
            <MaterialCommunityIcons name="food-off" size={64} color="#546E7A" />
            <Text variant="titleMedium" style={[styles.emptyTitle, { color: theme.colors.onSurface }]}>
              No Meals Yet
            </Text>
            <Text variant="bodyMedium" style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              Start logging meals by taking photos with the camera button!
            </Text>
          </LinearGradient>
        )}

        {nextCursor ? (
          <Button
            mode="outlined"
            onPress={() => fetchMeals(nextCursor)}
            loading={loadingMore}
            disabled={loadingMore}
            style={styles.loadMoreButton}
          >
            {loadingMore ? 'Loading more...' : 'Load more'}
          </Button>
        ) : null}

        {/* Info Card */}
        <LinearGradient
          colors={infoGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoCardHeader}>
            <MaterialCommunityIcons name="information-outline" size={20} color="#64B5F6" />
            <Text variant="labelMedium" style={[styles.infoCardBadge, { color: theme.colors.primary }]}>
              TIP
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.infoCardText, { color: theme.colors.onSurfaceVariant }]}>
            Your meal history helps us provide better recommendations and track your progress over time.
          </Text>
        </LinearGradient>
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
    paddingBottom: 32,
  },
  loadMoreButton: {
    alignSelf: 'center',
    marginTop: 8,
  },

  // Header Card
  headerCard: {
    padding: 32,
    borderRadius: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  headerSubtitle: {
    color: '#90A4AE',
  },

  // Meal Cards
  mealCard: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
  },
  mealHeader: {
    marginBottom: 16,
  },
  mealTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  mealName: {
    color: '#E8EEF2',
    fontWeight: '600',
  },
  mealDate: {
    color: '#78909C',
  },
  mealImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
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
  macroValue: {
    color: '#B0BEC5',
  },

  // Empty State
  emptyCard: {
    padding: 48,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 24,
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

  // Info Card
  infoCard: {
    padding: 20,
    borderRadius: 20,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoCardBadge: {
    color: '#64B5F6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoCardText: {
    color: '#90CAF9',
    lineHeight: 20,
  },
});
