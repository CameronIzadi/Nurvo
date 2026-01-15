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
