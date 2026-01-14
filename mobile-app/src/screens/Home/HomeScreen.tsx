import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  LayoutAnimation,
  Platform,
  UIManager,
  Dimensions,
  Modal,
  Pressable,
  useWindowDimensions,
  Animated as RNAnimated,
  Easing,
} from 'react-native';
import { Text, Button, ActivityIndicator, Snackbar, Avatar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../../context/UserContext';
import { useTheme, useAnimatedBackground } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { Card, DataValue, MacroValue, AnimatedProgressBar, SkeletonHeroCard, SkeletonMacros, SkeletonCard, WeightGraph, DailyMealsCard } from '../../components';
import WaterGlassIcon from '../../components/WaterGlassIcon';
import type { WeightDataPoint } from '../../components/WeightGraph';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { MACRO_META, MacroMeta } from '../../utils/macros';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import { typography } from '../../config/designSystem';

const SCREEN_WIDTH = Dimensions.get('window').width;
const WATER_TARGET_LITERS = 2;
const WATER_CUP_LITERS = 0.25;
const WATER_TARGET_CUPS = Math.round(WATER_TARGET_LITERS / WATER_CUP_LITERS);
// Calculate glass size to fit 8 in a row: (screen - page margins - minimal internal padding - gaps) / 8
const WATER_GLASS_GAP = 0;
const WATER_GLASS_SIZE = Math.floor((SCREEN_WIDTH - 40 - 16 - (7 * WATER_GLASS_GAP)) / 8);

type MealTargets = {
  breakfast: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
  lunch: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
  dinner: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
};

type WeightHistoryPoint = {
  date: string;
  weight: number;
  days_logged: number;
};

type WeightHistoryData = {
  starting_weight_lbs: number;
  current_weight_lbs: number;
  history: WeightHistoryPoint[];
};

type DashboardData = {
  projected_weight_change: number;
  avg_daily_calories: number;
  avg_daily_protein: number;
  avg_daily_fat: number;
  days_tracked: number;
  current_weight: number;
  target_calories: number;
  target_protein: number;
  target_fat: number;
  targets?: {
    daily?: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
    meals?: MealTargets | null;
  } | null;
  meal_window?: MealWindow | null;
  trends?: TrendsData | null;
  weekly_recap?: WeeklyRecapInfo | null;
  weight_history?: WeightHistoryData | null;
};

type TrendDay = {
  date: string;
  calories: number;
  projected_change_lbs: number;
  meals_logged: number;
};

type TrendsData = {
  week_start: string;
  week_end: string;
  today_index: number;
  today_meals_count: number;
  target_weekly_change_lbs: number;
  target_daily_calories: number;
  days: TrendDay[];
};

type WeeklyRecapInfo = {
  available: boolean;
  week_start: string;
  week_end: string;
};

type MealWindow = 'breakfast' | 'lunch' | 'dinner';

type TodayMeal = {
  id: string;
  food_name: string;
  calories: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  image_url?: string;
  logged_at: string;
  meal_type: MealWindow;
};

const MEAL_WINDOW_LABELS: Record<MealWindow, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
};


const getMealWindowForHour = (hour: number): MealWindow => {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  return 'dinner';
};

const toPounds = (kg?: number | null) => (kg ? Number((kg * 2.205).toFixed(1)) : 0);

type MacroBarProps = {
  macro: MacroMeta;
  macroType: 'calories' | 'protein' | 'carbs' | 'fat';
  current: number;
  target: number;
  cardText: string;
  cardTextMuted: string;
};

const MacroBar = React.memo(function MacroBar({
  macro,
  macroType,
  current,
  target,
  cardText,
}: MacroBarProps) {
  const progress = target > 0 ? Math.min(current / target, 1) : 0;
  return (
    <View style={styles.macroRow}>
      <View style={styles.macroLabelRow}>
        <View style={styles.macroLabelGroup}>
          <View style={[styles.macroIconWrap, { backgroundColor: `${macro.color}22` }]}>
            <MaterialCommunityIcons name={macro.icon} size={14} color={macro.color} />
          </View>
          <Text variant="bodyMedium" style={[styles.macroLabel, { color: cardText }]}>
            {macro.label}
          </Text>
        </View>
        <MacroValue
          type={macroType}
          current={Math.round(current)}
          target={Math.round(target)}
          size="small"
          animate={true}
          showUnit={macroType !== 'calories'}
        />
      </View>
      <AnimatedProgressBar
        progress={progress}
        colors={macro.gradient}
        trackColor={macro.track}
        height={6}
        borderRadius={3}
        duration={600}
      />
    </View>
  );
});

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function HomeScreen() {
  const { user } = useUser();
  const { theme, isDark, appColors } = useTheme();
  const animatedBg = useAnimatedBackground();
  const isFree = user?.tier === 'free';
  const isPro = user?.tier === 'pro';
  const navigation = useNavigation();
  const route = useRoute<RouteProp<MainTabParamList, 'Home'>>();
  const openUpgrade = useUpgradeNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [todayMeals, setTodayMeals] = useState<TodayMeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMealTargets, setShowMealTargets] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<TodayMeal | null>(null);
  const [isMealSheetVisible, setIsMealSheetVisible] = useState(false);
  const [selectedProfilePic, setSelectedProfilePic] = useState<string | null>(null);
  const [waterCups, setWaterCups] = useState(0);
  const [waterDateKey, setWaterDateKey] = useState('');
  const hasFetchedRef = useRef(false);
  const mealSheetTranslateY = useRef(new RNAnimated.Value(0)).current;
  const mealSheetBackdropOpacity = useRef(new RNAnimated.Value(0)).current;
  const cardGradient = appColors.cardGradientStrong;
  const upgradeGradient = appColors.cardGradient;
  const cardText = appColors.cardText;
  const cardTextMuted = appColors.cardTextMuted;
  const cardTextSoft = appColors.textSoft;
  const cardTextFaint = appColors.textFaint;
  const cardDivider = appColors.divider;
  const cardItemBackground = appColors.cardItem;
  const cardItemBackgroundAlt = appColors.cardItemAlt;
  const inactiveDayColor = appColors.surfaceAlt;
  const upgradeTitleColor = appColors.cardText;
  const upgradeSubtitleColor = appColors.cardTextMuted;
  const locale = Localization.getLocales?.()?.[0]?.languageTag ?? 'en-US';
  const shortDateFormatter = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
  const { height: windowHeight } = useWindowDimensions();
  const mealSheetHeight = Math.round(windowHeight * 0.8);
  const mealHeroHeight = Math.round(Math.min(280, mealSheetHeight * 0.35));
  const getWaterDateKey = useCallback(() => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }, []);

  const loadWaterForDate = useCallback(async (dateKey: string) => {
    try {
      const stored = await AsyncStorage.getItem(`water_intake_${dateKey}`);
      const nextValue = stored ? Number.parseInt(stored, 10) : 0;
      setWaterCups(Number.isFinite(nextValue) ? Math.max(0, nextValue) : 0);
    } catch (error) {
      console.warn('Failed to load water intake', error);
      setWaterCups(0);
    }
  }, []);

  const fetchDashboard = useCallback(async () => {
    const showLoading = !hasFetchedRef.current;
    if (showLoading) setLoading(true);

    try {
      const [dashboardResponse, mealsResponse] = await Promise.all([
        api.getDashboard(),
        api.getMeals(), // Gets today's meals by default
      ]);

      if (dashboardResponse.success && dashboardResponse.dashboard) {
        const d = dashboardResponse.dashboard;
        setDashboardData({
          projected_weight_change: d.projection?.projected_change_lbs || 0,
          avg_daily_calories: d.today?.calories || 0,
          avg_daily_protein: d.today?.protein_g || 0,
          avg_daily_fat: d.today?.fat_g || 0,
          days_tracked: d.weekly?.days_logged || 0,
          current_weight: toPounds(d.projection?.current_weight_kg),
          target_calories: d.targets?.daily?.calories || d.today?.target_calories || 2000,
          target_protein: d.targets?.daily?.protein_g || d.today?.target_protein_g || 150,
          target_fat: d.targets?.daily?.fat_g || d.today?.target_fat_g || 70,
          targets: d.targets || null,
          meal_window: d.meal_window || null,
          trends: d.trends || null,
          weekly_recap: d.weekly_recap || null,
          weight_history: d.weight_history || null,
        });
      }

      if (mealsResponse.success && mealsResponse.meals) {
        setTodayMeals(mealsResponse.meals);
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      if (showLoading) {
        setLoading(false);
        hasFetchedRef.current = true;
      }
    }
  }, []);

  // Track water values that need syncing on screen exit
  const waterSyncRef = useRef<{ dateKey: string; cups: number } | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchDashboard();
      const dateKey = getWaterDateKey();
      setWaterDateKey(dateKey);
      loadWaterForDate(dateKey);

      // Cleanup: sync water to backend when leaving screen
      return () => {
        if (waterSyncRef.current) {
          const { dateKey: syncDateKey, cups } = waterSyncRef.current;
          api.updateWater(syncDateKey, cups).catch((error) => {
            console.warn('Failed to sync water intake on screen exit', error);
          });
        }
      };
    }, [fetchDashboard, getWaterDateKey, loadWaterForDate])
  );

  // Save to AsyncStorage immediately (local backup) and track pending sync
  useEffect(() => {
    if (!waterDateKey) return;
    AsyncStorage.setItem(`water_intake_${waterDateKey}`, String(waterCups)).catch((error) => {
      console.warn('Failed to save water intake', error);
    });
    // Track latest value for sync on screen exit
    waterSyncRef.current = { dateKey: waterDateKey, cups: waterCups };
  }, [waterCups, waterDateKey]);

  useEffect(() => {
    const toast = route.params?.toast;
    if (toast) {
      setToastMessage(toast);
      setToastVisible(true);
      navigation.setParams({ toast: undefined } as never);
    }
  }, [navigation, route.params?.toast]);

  useEffect(() => {
    if (!isMealSheetVisible) {
      mealSheetTranslateY.setValue(mealSheetHeight);
      mealSheetBackdropOpacity.setValue(0);
      return;
    }

    RNAnimated.parallel([
      RNAnimated.timing(mealSheetTranslateY, {
        toValue: 0,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      RNAnimated.timing(mealSheetBackdropOpacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [
    isMealSheetVisible,
    mealSheetHeight,
    mealSheetTranslateY,
    mealSheetBackdropOpacity,
  ]);

  const openMealSheet = useCallback(
    (meal: TodayMeal) => {
      setSelectedMeal(meal);
      mealSheetTranslateY.setValue(mealSheetHeight);
      mealSheetBackdropOpacity.setValue(0);
      setIsMealSheetVisible(true);
    },
    [mealSheetHeight, mealSheetTranslateY, mealSheetBackdropOpacity]
  );

  const closeMealSheet = useCallback(() => {
    RNAnimated.parallel([
      RNAnimated.timing(mealSheetTranslateY, {
        toValue: mealSheetHeight,
        duration: 300,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      RNAnimated.timing(mealSheetBackdropOpacity, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setIsMealSheetVisible(false);
        setSelectedMeal(null);
      }
    });
  }, [mealSheetHeight, mealSheetTranslateY, mealSheetBackdropOpacity]);

  const isLosingWeight = user?.profile?.goal === 'lose_weight';
  const getWeekDateRange = () => {
    const now = new Date();
    const local = new Date(now);
    local.setHours(0, 0, 0, 0);
    const dayOfWeek = local.getDay();
    const mondayOffset = (dayOfWeek + 6) % 7;
    const start = new Date(local);
    start.setDate(local.getDate() - mondayOffset);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return `${shortDateFormatter.format(start)}-${shortDateFormatter.format(end)}`;
  };

  const formatDateRange = (startKey?: string, endKey?: string) => {
    if (!startKey || !endKey) return '';
    const startDate = new Date(`${startKey}T00:00:00`);
    const endDate = new Date(`${endKey}T00:00:00`);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return '';
    return `${shortDateFormatter.format(startDate)}-${shortDateFormatter.format(endDate)}`;
  };

  const formatMealTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatMacroValue = (value?: number | string | null) => {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? `${Math.round(numericValue)}` : '--';
  };

  const data = dashboardData || {
    projected_weight_change: 0,
    avg_daily_calories: 0,
    avg_daily_protein: 0,
    avg_daily_fat: 0,
    days_tracked: 0,
    current_weight: toPounds(user?.profile?.weight_kg),
    target_calories: 2000,
    target_protein: 150,
    target_fat: 70,
    targets: null,
    meal_window: null,
    trends: null,
    weekly_recap: null,
    weight_history: null,
  };

  const waterLiters = useMemo(() => waterCups * WATER_CUP_LITERS, [waterCups]);
  const waterTargetLabel = `${WATER_TARGET_LITERS.toFixed(2)} L`;
  const waterCurrentLabel = `${waterLiters.toFixed(2)} L`;

  const handleWaterGlassPress = useCallback(
    (index: number) => {
      const nextValue = index + 1;
      const updated = nextValue <= waterCups ? nextValue - 1 : nextValue;
      setWaterCups(Math.min(WATER_TARGET_CUPS, Math.max(0, updated)));
    },
    [waterCups]
  );

  const isOnTrack =
    isLosingWeight
      ? data.projected_weight_change < 0
      : data.projected_weight_change > 0;

  const handleUpgrade = async () => {
    const didNavigate = openUpgrade();
    if (didNavigate) return;
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  const handleToggleMealTargets = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowMealTargets((prev) => !prev);
  };

  const trackColor = isOnTrack ? appColors.success : appColors.error;
  const mealWindow = data.meal_window || getMealWindowForHour(new Date().getHours());
  const mealWindowLabel = MEAL_WINDOW_LABELS[mealWindow];
  const currentMealTargets = data.targets?.meals?.[mealWindow] || null;

  const trendDays = data.trends?.days || [];
  const trendRange = formatDateRange(data.trends?.week_start, data.trends?.week_end);
  const weeklyRecap = data.weekly_recap;
  const weeklyRecapRange = formatDateRange(weeklyRecap?.week_start, weeklyRecap?.week_end);
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const consistencyDays = useMemo(() => {
    if (trendDays.length) {
      return trendDays.map((day, index) => ({
        ...day,
        key: day.date || `day-${index}`,
      }));
    }
    return Array.from({ length: 7 }, (_, index) => ({
      date: '',
      calories: 0,
      projected_change_lbs: 0,
      meals_logged: 0,
      key: `empty-${index}`,
    }));
  }, [trendDays]);
  // Use weight history from API for the graph (historical weekly data)
  const weightHistory = data.weight_history;
  const startingWeightLbs = weightHistory?.starting_weight_lbs || (user?.profile?.weight_kg ? user.profile.weight_kg * 2.205 : data.current_weight);
  const currentWeightLbs = weightHistory?.current_weight_lbs || startingWeightLbs;

  const weightGraphData = useMemo<WeightDataPoint[]>(() => {
    // Use historical weight data if available
    if (weightHistory?.history?.length) {
      return weightHistory.history.map((point, index) => ({
        date: point.date,
        weight: point.weight,
        label: `W${index + 1}`,
      }));
    }

    // Fallback to current week trendDays if no history
    if (!trendDays.length || !startingWeightLbs) return [];
    let cumulativeChange = 0;
    return trendDays.map((day, index) => {
      cumulativeChange += day.projected_change_lbs;
      return {
        date: day.date,
        weight: startingWeightLbs + cumulativeChange,
        label: dayLabels[index] || '',
      };
    });
  }, [weightHistory, trendDays, startingWeightLbs]);

  if (loading) {
    return (
      <Animated.View style={[styles.container, animatedBg]}>
        <SafeAreaView style={styles.container}>
          <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
            {/* Header skeleton */}
            <View style={styles.header}>
              <View style={styles.consistencyHeader}>
                <View style={[styles.dayStrip, styles.headerDayStrip]}>
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                    <View
                      key={`header-skeleton-${day}`}
                      style={[styles.dayBar, { backgroundColor: appColors.surfaceAlt }]}
                    />
                  ))}
                </View>
                <View
                  style={{
                    width: 92,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: appColors.surfaceAlt,
                    marginTop: 8,
                  }}
                />
              </View>
            </View>
            {/* Hero card skeleton */}
            <SkeletonHeroCard style={styles.heroCard} />
            {/* Macros skeleton */}
            <SkeletonMacros style={styles.macroCard} />
            {/* Up Next skeleton */}
            <SkeletonCard style={{ marginBottom: 20 }} />
            {/* Trends skeleton */}
            <SkeletonCard style={{ marginBottom: 16 }} />
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    );
  }

  const renderUpNextItem = (macro: MacroMeta, macroType: 'calories' | 'protein' | 'carbs' | 'fat', value: number) => (
    <View style={[styles.upNextItem, { backgroundColor: cardItemBackground }]}>
      <View style={styles.upNextLabelRow}>
        <View style={[styles.upNextIconWrap, { backgroundColor: `${macro.color}22` }]}>
          <MaterialCommunityIcons name={macro.icon} size={16} color={macro.color} />
        </View>
        <Text
          variant="labelSmall"
          style={[styles.upNextLabel, { color: isDark ? macro.color : theme.colors.onSurface }]}
        >
          {macro.label}
        </Text>
      </View>
      <MacroValue
        type={macroType}
        current={value}
        size="medium"
        animate={true}
        showUnit={macroType !== 'calories'}
      />
    </View>
  );

  const handleOpenTrends = () => {
    navigation.navigate('Profile' as never, {
      state: {
        index: 1,
        routes: [{ name: 'ProfileMain' }, { name: 'Trends' }],
      },
    } as never);
  };

  const handleOpenWeeklyRecap = () => {
    navigation.navigate(
      'Trends' as never,
      { screen: 'WeeklyRecap', params: { weekStart: weeklyRecap?.week_start } } as never
    );
  };

  return (
    <Animated.View style={[styles.container, animatedBg]}>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerProfile}>
            <TouchableOpacity activeOpacity={0.8} onPress={() => user?.profile_picture_url && setSelectedProfilePic(user.profile_picture_url)}>
              {user?.profile_picture_url ? (
                <Avatar.Image
                  size={44}
                  source={{ uri: user.profile_picture_url }}
                  style={styles.avatar}
                />
              ) : (
                <Avatar.Text
                  size={44}
                  label={user?.name ? user.name.substring(0, 1).toUpperCase() : 'U'}
                  style={styles.avatar}
                  labelStyle={{ fontFamily: 'Outfit_700Bold' }}
                />
              )}
            </TouchableOpacity>
            <View style={styles.headerNameStack}>
              <Text variant="bodySmall" style={{ color: cardTextSoft, fontFamily: 'Outfit_500Medium' }}>
                Welcome back,
              </Text>
              <Text
                variant="headlineSmall"
                style={[styles.headerName, { color: theme.colors.onBackground }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {user?.name || 'User'}
              </Text>
            </View>
          </View>
          <View style={styles.headerConsistency}>
            <View style={[styles.dayStrip, styles.headerDayStrip]}>
              {consistencyDays.map((day) => (
                <View
                  key={`header-day-${day.key}`}
                  style={[
                    styles.dayBar,
                    day.meals_logged > 0
                      ? { backgroundColor: appColors.primary }
                      : { backgroundColor: inactiveDayColor },
                  ]}
                />
              ))}
            </View>
          </View>
        </View>

        {/* Hero Metric - Focal Point */}
        <Card variant="hero" style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View style={[styles.trackBadge, { backgroundColor: isOnTrack ? 'rgba(76, 175, 80, 0.15)' : 'rgba(255, 107, 107, 0.15)' }]}>
              <MaterialCommunityIcons
                name={isOnTrack ? 'check-circle' : 'alert-circle'}
                size={14}
                color={trackColor}
              />
              <Text variant="labelSmall" style={[styles.trackText, { color: trackColor }]}>
                {isOnTrack ? 'On track' : 'Off track'}
              </Text>
            </View>
          </View>

          <View style={styles.heroMetric}>
            <DataValue
              value={data.projected_weight_change}
              format="signedDecimal"
              decimals={1}
              unit="lbs"
              color={cardText}
              size="hero"
              animate={true}
            />
          </View>

          <Text variant="bodyMedium" style={[styles.heroLabel, { color: cardTextMuted }]}>
            Projected Weekly Change
          </Text>

          <View style={[styles.heroFooter, { borderTopColor: cardDivider }]}>
            <Text variant="labelSmall" style={[styles.heroFooterLabel, { color: cardTextFaint }]}>
              TIMELINE
            </Text>
            <Text variant="bodySmall" style={[styles.heroFooterValue, { color: cardTextMuted }]}>
              This week · {getWeekDateRange()}
            </Text>
          </View>
        </Card>

        {/* Macro Control Panel */}
        <View style={styles.sectionHeader}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            Daily Targets
          </Text>
        </View>

        <Card variant="primary" style={styles.macroCard}>
          <MacroBar
            macro={MACRO_META.calories}
            macroType="calories"
            current={data.avg_daily_calories}
            target={data.target_calories}
            cardText={cardText}
            cardTextMuted={cardTextMuted}
          />
          <MacroBar
            macro={MACRO_META.protein}
            macroType="protein"
            current={data.avg_daily_protein}
            target={data.target_protein}
            cardText={cardText}
            cardTextMuted={cardTextMuted}
          />
          <MacroBar
            macro={MACRO_META.fat}
            macroType="fat"
            current={data.avg_daily_fat}
            target={data.target_fat}
            cardText={cardText}
            cardTextMuted={cardTextMuted}
          />
        </Card>

        {/* Water Tracker */}
        <Card variant="secondary" style={styles.waterCard} noPadding>
          <View style={styles.waterHeader}>
            <View>
              <Text variant="titleMedium" style={[styles.waterTitle, { color: cardText }]}>
                Water
              </Text>
              <Text variant="labelSmall" style={[styles.waterTarget, { color: cardTextMuted }]}>
                Target: {waterTargetLabel}
              </Text>
            </View>
            <Text variant="titleSmall" style={[styles.waterValue, { color: cardText }]}>
              {waterCurrentLabel}
            </Text>
          </View>
          <View style={styles.waterGlassesRow}>
            {Array.from({ length: WATER_TARGET_CUPS }).map((_, index) => {
              const filled = index < waterCups;
              return (
                <Pressable
                  key={`water-glass-${index}`}
                  onPress={() => handleWaterGlassPress(index)}
                  style={({ pressed }) => [styles.waterGlass, pressed && styles.waterGlassPressed]}
                >
                  <WaterGlassIcon filled={filled} size={WATER_GLASS_SIZE} />
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Today's Meals */}
        <View style={styles.sectionHeader}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            Today's Meals
          </Text>
        </View>
        <DailyMealsCard meals={todayMeals} onMealPress={openMealSheet} />

        {/* Upgrade Card (Free Tier) */}
        {isFree && (
          <LinearGradient
            colors={upgradeGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.upgradeCard}
          >
            <MaterialCommunityIcons name="lock" size={24} color={cardText} />
            <View style={styles.upgradeText}>
              <Text variant="titleMedium" style={{ color: upgradeTitleColor }}>
                Unlock Advanced Trends
              </Text>
              <Text variant="bodySmall" style={{ color: upgradeSubtitleColor }}>
                See in-depth projections and analysis with Pro
              </Text>
            </View>
            <Button
              mode="contained"
              onPress={handleUpgrade}
              style={styles.upgradeButton}
              labelStyle={styles.upgradeButtonLabel}
              buttonColor="#FFFFFF"
            >
              Upgrade
            </Button>
          </LinearGradient>
        )}

        {/* Up Next */}
        <View style={styles.sectionHeader}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            Up Next
          </Text>
        </View>

        <TouchableOpacity activeOpacity={0.9} onPress={handleToggleMealTargets}>
          <Card variant="primary" style={styles.upNextCard}>
            <View style={styles.upNextHeader}>
              <View>
                <Text variant="titleMedium" style={[styles.upNextTitle, { color: cardText }]}>
                  {mealWindowLabel}
                </Text>
                <Text variant="labelSmall" style={[styles.upNextSubtitle, { color: cardTextSoft }]}>
                  Targets for this meal
                </Text>
              </View>
              <View style={styles.upNextChevron}>
                <MaterialCommunityIcons
                  name={showMealTargets ? 'chevron-up' : 'chevron-down'}
                  size={22}
                  color={cardTextMuted}
                />
                <MaterialCommunityIcons name="clock-outline" size={18} color={cardTextMuted} />
              </View>
            </View>

            {currentMealTargets ? (
              <View style={styles.upNextGrid}>
                {renderUpNextItem(MACRO_META.calories, 'calories', currentMealTargets.calories)}
                {renderUpNextItem(MACRO_META.protein, 'protein', currentMealTargets.protein_g)}
                {renderUpNextItem(MACRO_META.carbs, 'carbs', currentMealTargets.carbs_g)}
                {renderUpNextItem(MACRO_META.fat, 'fat', currentMealTargets.fat_g)}
              </View>
            ) : (
              <Text variant="bodySmall" style={[styles.upNextEmptyText, { color: cardTextMuted }]}>
                Log a meal to calibrate your targets for this time of day.
              </Text>
            )}

            {showMealTargets && data.targets?.meals ? (
              <>
                <View style={[styles.upNextDivider, { backgroundColor: cardDivider }]} />
                <View style={styles.upNextFullGrid}>
                  {(Object.keys(MEAL_WINDOW_LABELS) as MealWindow[]).map((windowKey) => {
                    const targets = data.targets?.meals?.[windowKey];
                    if (!targets) return null;
                    return (
                      <View key={windowKey} style={[styles.upNextFullItem, { backgroundColor: cardItemBackgroundAlt }]}>
                        <Text variant="labelSmall" style={[styles.upNextFullTitle, { color: cardTextMuted }]}>
                          {MEAL_WINDOW_LABELS[windowKey]}
                        </Text>
                        <Text variant="bodySmall" style={[styles.upNextFullValue, { color: cardText }]}>
                          {targets.calories} cal · {targets.protein_g}g P · {targets.carbs_g}g C · {targets.fat_g}g F
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : null}
          </Card>
        </TouchableOpacity>

        {weeklyRecap?.available && (
          <TouchableOpacity activeOpacity={0.9} onPress={isPro ? handleOpenWeeklyRecap : handleUpgrade}>
            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.recapCard}
            >
              <View style={styles.recapHeaderRow}>
                <Text variant="labelSmall" style={[styles.recapLabel, { color: cardTextSoft }]}>
                  WEEKLY RECAP
                </Text>
                <MaterialCommunityIcons
                  name={isPro ? 'chevron-right' : 'lock'}
                  size={18}
                  color={isPro ? cardTextSoft : cardTextMuted}
                />
              </View>
              <View style={styles.recapBody}>
                <View style={styles.recapTextStack}>
                  <Text variant="titleSmall" style={[styles.recapTitle, { color: cardText }]}>
                    Last Week
                  </Text>
                  <Text variant="bodySmall" style={[styles.recapAction, { color: cardTextSoft }]}>
                    {isPro ? 'View weekly recap' : 'Upgrade to unlock'}
                  </Text>
                </View>
                {weeklyRecapRange ? (
                  <Text variant="bodySmall" style={[styles.recapRange, { color: cardTextMuted }]} numberOfLines={1}>
                    {weeklyRecapRange}
                  </Text>
                ) : null}
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}

        <Card variant="primary" style={styles.trendCard}>
          <View style={styles.trendHeaderRow}>
            <View>
              <Text variant="titleMedium" style={[styles.trendTitle, { color: cardText }]}>
                Trends
              </Text>
              <Text variant="labelSmall" style={[styles.trendSubtitle, { color: cardTextSoft }]}>
                {trendRange ? `Week of ${trendRange}` : 'This week'}
              </Text>
            </View>
          </View>

          <View style={styles.graphContainer}>
            <WeightGraph
              data={weightGraphData}
              width={SCREEN_WIDTH - 80}
              height={320}
              startingWeight={startingWeightLbs}
              currentWeight={currentWeightLbs}
              unit="lbs"
              isPro={isPro}
              onUpgradePress={handleUpgrade}
            />
          </View>
        </Card>
        </ScrollView>
        <Modal
          visible={isMealSheetVisible}
          transparent
          animationType="none"
          onRequestClose={closeMealSheet}
        >
          <View style={styles.mealSheetModal}>
            <RNAnimated.View
              style={[
                styles.mealSheetBackdrop,
                { opacity: mealSheetBackdropOpacity },
              ]}
            />
            <Pressable
              style={[styles.mealSheetBackdropPressable, { bottom: mealSheetHeight }]}
              onPress={closeMealSheet}
              accessibilityRole="button"
              accessibilityLabel="Close meal details"
            />
            <RNAnimated.View
              style={[
                styles.mealSheetContainer,
                {
                  height: mealSheetHeight,
                  transform: [{ translateY: mealSheetTranslateY }],
                },
              ]}
            >
              <LinearGradient
                colors={['#2A0C4E', '#5A23B2', '#6D28D9']}
                start={{ x: 0.1, y: 0.1 }}
                end={{ x: 0.9, y: 0.9 }}
                style={styles.mealSheetGradient}
              >
                <ScrollView
                  contentContainerStyle={styles.mealSheetContent}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.mealSheetHandle} />
                  <View style={styles.mealSheetHeader}>
                    <View style={styles.mealSheetTitleGroup}>
                      <Text
                        variant="titleMedium"
                        style={styles.mealSheetTitle}
                      >
                        {selectedMeal?.food_name || 'Meal Details'}
                      </Text>
                      <Text style={styles.mealSheetSubtitle}>
                        Logged at {selectedMeal ? formatMealTime(selectedMeal.logged_at) : '--'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.mealSheetClose}
                      onPress={closeMealSheet}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel="Close meal details"
                    >
                      <MaterialCommunityIcons name="close" size={20} color="#F8F5FF" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.mealSheetImageWrap}>
                    {selectedMeal?.image_url ? (
                      <Image
                        source={{ uri: selectedMeal.image_url }}
                        style={[styles.mealSheetImage, { height: mealHeroHeight }]}
                      />
                    ) : (
                      <View style={[styles.mealSheetImage, styles.mealSheetImagePlaceholder, { height: mealHeroHeight }]}>
                        <MaterialCommunityIcons name="food" size={42} color="rgba(248,245,255,0.7)" />
                      </View>
                    )}
                  </View>

                  <View style={styles.mealSheetStats}>
                    <View style={styles.mealSheetCalories}>
                      <Text style={styles.mealSheetCaloriesLabel}>Calories</Text>
                      <View style={styles.mealSheetCaloriesRow}>
                        <Text style={styles.mealSheetCaloriesValue}>
                          {formatMacroValue(selectedMeal?.calories)}
                        </Text>
                        <Text style={styles.mealSheetCaloriesUnit}>kcal</Text>
                      </View>
                    </View>

                    <View style={styles.mealSheetMacroGrid}>
                      {[
                        { label: 'Protein', value: formatMacroValue(selectedMeal?.protein_g), unit: 'g' },
                        { label: 'Carbs', value: formatMacroValue(selectedMeal?.carbs_g), unit: 'g' },
                        { label: 'Fats', value: formatMacroValue(selectedMeal?.fat_g), unit: 'g' },
                      ].map((macro) => (
                        <View key={macro.label} style={styles.mealSheetMacroTile}>
                          <Text style={styles.mealSheetMacroLabel}>{macro.label}</Text>
                          <View style={styles.mealSheetMacroValueRow}>
                            <Text style={styles.mealSheetMacroValue}>{macro.value}</Text>
                            <Text style={styles.mealSheetMacroUnit}>{macro.unit}</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                </ScrollView>
              </LinearGradient>
            </RNAnimated.View>
          </View>
        </Modal>
        <Modal
          visible={!!selectedProfilePic}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedProfilePic(null)}
        >
          <Pressable style={styles.profilePicModalOverlay} onPress={() => setSelectedProfilePic(null)}>
            <Pressable activeOpacity={1} style={styles.profilePicModalContent}>
              {selectedProfilePic ? (
                <Image
                  source={{ uri: selectedProfilePic }}
                  style={styles.profilePicLarge}
                  resizeMode="cover"
                />
              ) : null}
            </Pressable>
          </Pressable>
        </Modal>
        <Snackbar
          visible={toastVisible}
          onDismiss={() => setToastVisible(false)}
          duration={3000}
          style={styles.toast}
        >
          {toastMessage || ''}
        </Snackbar>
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
  toast: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 16,
  },
  avatar: {
    backgroundColor: 'rgba(19, 200, 236, 0.12)',
  },
  headerNameStack: {
    justifyContent: 'center',
    flexShrink: 1,
  },
  headerName: {
    fontFamily: 'Outfit_700Bold',
    lineHeight: 32,
  },
  headerConsistency: {
    width: 90,
  },

  // Hero Card - Focal Point
  heroCard: {
    marginBottom: 32,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 20,
  },
  trackBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  trackText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
  },
  heroMetric: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  heroValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 56,
    lineHeight: 64,
  },
  heroUnit: {
    fontFamily: 'Outfit_500Medium',
  },
  heroLabel: {
    marginBottom: 20,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
  },
  heroFooterLabel: {
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 1,
  },
  heroFooterValue: {
    fontFamily: 'Outfit_500Medium',
  },

  // Section Header
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
  },

  // Macro Control Panel
  macroCard: {
    marginBottom: 32,
    gap: 16,
  },
  waterCard: {
    marginBottom: 24,
  },
  waterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  waterTitle: {
    fontFamily: 'Outfit_700Bold',
  },
  waterTarget: {
    marginTop: 2,
  },
  waterValue: {
    fontFamily: 'Outfit_700Bold',
  },
  waterGlassesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: WATER_GLASS_GAP,
    paddingHorizontal: 8,
    paddingBottom: 12,
  },
  waterGlass: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterGlassPressed: {
    transform: [{ scale: 0.96 }],
  },
  macroRow: {
    gap: 8,
  },
  macroLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  macroLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  macroIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  macroLabel: {
    fontFamily: 'Outfit_500Medium',
  },
  macroValue: {
    fontSize: 13,
  },
  macroTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  macroBar: {
    height: '100%',
    borderRadius: 3,
  },

  dayStrip: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 8,
  },
  headerDayStrip: {
    marginTop: 0,
  },
  dayBar: {
    flex: 1,
    height: 28,
    borderRadius: 3,
  },

  // Upgrade Card
  upgradeCard: {
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 16,
  },
  upgradeText: {
    flex: 1,
  },
  upgradeButton: {
    borderRadius: 8,
  },
  upgradeButtonLabel: {
    color: '#18181B',
    fontFamily: 'Outfit_700Bold',
  },

  // Up Next
  upNextCard: {
    gap: 16,
    marginBottom: 24,
  },
  upNextHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  upNextChevron: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  upNextTitle: {
    fontFamily: 'Outfit_700Bold',
  },
  upNextSubtitle: {
    marginTop: 2,
  },
  upNextGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  upNextItem: {
    width: '48%',
    borderRadius: 12,
    padding: 12,
    gap: 4,
    marginBottom: 12,
  },
  upNextLabel: {
    letterSpacing: 0.4,
  },
  upNextLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  upNextIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upNextValue: {
    fontFamily: 'Outfit_600SemiBold',
  },
  upNextEmptyText: {},
  upNextDivider: {
    height: 1,
  },
  upNextFullGrid: {
    gap: 10,
  },
  upNextFullItem: {
    borderRadius: 12,
    padding: 12,
  },
  upNextFullTitle: {
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  upNextFullValue: {},

  recapCard: {
    borderRadius: 18,
    padding: 16,
    gap: 10,
    marginBottom: 24,
  },
  recapHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  recapLabel: {
    letterSpacing: 1,
  },
  recapBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  recapTextStack: {
    gap: 4,
  },
  recapTitle: {
    fontFamily: 'Outfit_600SemiBold',
  },
  recapAction: {
    fontFamily: 'Outfit_600SemiBold',
  },
  recapRange: {
    flexShrink: 1,
  },
  mealSheetModal: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  mealSheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8, 6, 16, 0.6)',
  },
  mealSheetBackdropPressable: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  mealSheetContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  mealSheetGradient: {
    flex: 1,
  },
  mealSheetContent: {
    padding: 20,
    paddingBottom: 36,
    gap: 16,
  },
  mealSheetHandle: {
    alignSelf: 'center',
    width: 48,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 245, 255, 0.35)',
  },
  mealSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  mealSheetTitleGroup: {
    flex: 1,
    paddingRight: 12,
  },
  mealSheetTitle: {
    fontFamily: 'Outfit_700Bold',
    color: '#F8F5FF',
  },
  mealSheetSubtitle: {
    marginTop: 4,
    fontFamily: 'Outfit_400Regular',
    color: 'rgba(248, 245, 255, 0.68)',
  },
  mealSheetClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealSheetImageWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  mealSheetImage: {
    width: '100%',
    borderRadius: 22,
  },
  mealSheetImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealSheetStats: {
    gap: 16,
  },
  mealSheetCalories: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  mealSheetCaloriesLabel: {
    fontFamily: 'Outfit_600SemiBold',
    color: 'rgba(248, 245, 255, 0.8)',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontSize: 12,
  },
  mealSheetCaloriesRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 6,
  },
  mealSheetCaloriesValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 40,
    color: '#F8F5FF',
  },
  mealSheetCaloriesUnit: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: 'rgba(248, 245, 255, 0.75)',
  },
  mealSheetMacroGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  mealSheetMacroTile: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  mealSheetMacroLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: 'rgba(248, 245, 255, 0.7)',
  },
  mealSheetMacroValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 6,
  },
  mealSheetMacroValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 22,
    color: '#F8F5FF',
  },
  mealSheetMacroUnit: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: 'rgba(248, 245, 255, 0.7)',
  },

  trendCard: {
    gap: 12,
    marginBottom: 16,
  },
  trendHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendTitle: {
    fontFamily: 'Outfit_700Bold',
  },
  trendSubtitle: {
    marginTop: 2,
  },
  graphContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  profilePicModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profilePicModalContent: {
    width: SCREEN_WIDTH - 40,
    aspectRatio: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  profilePicLarge: {
    width: '100%',
    height: '100%',
  },
});
