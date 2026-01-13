import React, { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
  Animated,
  Easing,
  Pressable,
  useWindowDimensions,
  Modal,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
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

type DayGroup = {
  date: string;
  label: string;
  meals: Meal[];
};

const DAYS_TO_SHOW = 14;
const NUM_COLUMNS = 3;
const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_SPACING = 3;
const PADDING = 20;
const IMAGE_SIZE = (SCREEN_WIDTH - PADDING * 2 - GRID_SPACING * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

const accentColor = '#C4A484';

const formatDateLabel = (dateString: string): string => {
  const date = new Date(dateString + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.getTime() === today.getTime()) return 'Today';
  if (date.getTime() === yesterday.getTime()) return 'Yesterday';

  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

const getLocalDateKey = (dateString: string): string => {
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function MealPhotoGalleryScreen() {
  const { theme, appColors } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal state
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [isSheetVisible, setIsSheetVisible] = useState(false);
  const sheetHeight = Math.round(windowHeight * 0.75);
  const sheetTranslateY = useRef(new Animated.Value(sheetHeight)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  const fetchMeals = async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const end = new Date();
      const start = new Date(end);
      start.setDate(end.getDate() - (DAYS_TO_SHOW - 1));

      const response = await api.getMeals(start.toISOString(), end.toISOString());
      if (response.success && Array.isArray(response.meals)) {
        const mealsWithPhotos = response.meals.filter((m: Meal) => m.image_url);
        setMeals(mealsWithPhotos);
      } else {
        setMeals([]);
      }
    } catch (err) {
      console.error('Failed to fetch meals:', err);
      setMeals([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMeals();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchMeals(true);
  };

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

  const groupedMeals = useMemo((): DayGroup[] => {
    const groups: Record<string, Meal[]> = {};

    meals.forEach((meal) => {
      const dateKey = getLocalDateKey(meal.logged_at);
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(meal);
    });

    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, dayMeals]) => ({
        date,
        label: formatDateLabel(date),
        meals: dayMeals.sort(
          (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime()
        ),
      }));
  }, [meals]);

  const totalPhotos = meals.length;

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
            Loading photos...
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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accentColor} />
        }
      >
        {/* Stats bar */}
        {totalPhotos > 0 && (
          <View style={styles.statsBar}>
            <Text style={[styles.statsText, { color: appColors.textMuted }]}>
              {totalPhotos} {totalPhotos === 1 ? 'photo' : 'photos'} from the last {DAYS_TO_SHOW} days
            </Text>
          </View>
        )}

        {groupedMeals.length > 0 ? (
          groupedMeals.map((group) => (
            <View key={group.date} style={styles.dateGroup}>
              {/* Date Header */}
              <Text style={[styles.dateLabel, { color: appColors.cardText }]}>
                {group.label}
              </Text>

              {/* Photo Grid */}
              <View style={styles.photoGrid}>
                {group.meals.map((meal) => (
                  <TouchableOpacity
                    key={meal.id}
                    style={styles.photoItem}
                    onPress={() => openSheet(meal)}
                    activeOpacity={0.8}
                  >
                    <Image source={{ uri: meal.image_url }} style={styles.photoImage} />
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.7)']}
                      style={styles.photoGradient}
                    >
                      <Text style={styles.photoCalories}>{formatMacro(meal.calories)}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))
        ) : (
          <LinearGradient
            colors={appColors.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyCard}
          >
            <MaterialCommunityIcons name="camera-off" size={48} color={appColors.textMuted} />
            <Text style={[styles.emptyTitle, { color: appColors.cardText }]}>
              No Photos Yet
            </Text>
            <Text style={[styles.emptyText, { color: appColors.textMuted }]}>
              Take photos of your meals to see them here
            </Text>
          </LinearGradient>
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
    padding: PADDING,
    paddingBottom: 40,
  },

  // Stats
  statsBar: {
    marginBottom: 20,
  },
  statsText: {
    fontSize: 13,
  },

  // Date groups
  dateGroup: {
    marginBottom: 24,
  },
  dateLabel: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },

  // Photo grid
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_SPACING,
  },
  photoItem: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: 8,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 32,
    justifyContent: 'flex-end',
    paddingBottom: 4,
    paddingHorizontal: 6,
  },
  photoCalories: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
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
