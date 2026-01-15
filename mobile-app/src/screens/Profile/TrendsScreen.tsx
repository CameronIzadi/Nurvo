import React, { useCallback, useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Pressable,
  Animated as RNAnimated,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated from 'react-native-reanimated';
import { BarChart } from 'react-native-gifted-charts';
import { useTheme, useAnimatedBackground } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { Card, DataValue, WeightGraph, LeaderboardCard } from '../../components';
import { Skeleton } from '../../components/Skeleton';
import type { WeightDataPoint } from '../../components/WeightGraph';
import { TrendsStackParamList } from '../../navigation/TrendsNavigator';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { colors } from '../../config/designSystem';

const SCREEN_WIDTH = Dimensions.get('window').width;
const TOP_GRADIENT_COLORS: readonly [string, string, ...string[]] = ['#373b44', '#4286f4'];
const TOP_GRADIENT_HEIGHT = 300;
const TOP_GRADIENT_SPACER = 48;
const AnimatedPressable = RNAnimated.createAnimatedComponent(Pressable);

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

type WeeklyRecapSummary = {
  label: string;
  weekStart: string;
  weekEnd?: string;
  range?: string;
  available: boolean;
  generated?: boolean;
  rating?: number;
};

type WeeklyRecapEntry = {
  label: string;
  weekStart: string;
};

type ProjectionData = {
  projected_change_lbs?: number | null;
  target_change_per_week_lbs?: number | null;
  current_weight_kg?: number | null;
  projected_weight_kg?: number | null;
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

type StatsRangeKey = '7d' | '30d' | '120d' | '1y';
type CaloriesRangeKey = 'daily' | 'weekly' | 'monthly';

type StatsSnapshot = {
  photos: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

type CalorieBar = {
  label: string;
  value: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const STATS_RANGES: { key: StatsRangeKey; label: string; days: number }[] = [
  { key: '7d', label: '7D', days: 7 },
  { key: '30d', label: '30D', days: 30 },
  { key: '120d', label: '120D', days: 120 },
  { key: '1y', label: '1Y', days: 365 },
];

const CALORIE_RANGES: { key: CaloriesRangeKey; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

type PressableScaleProps = {
  onPress: () => void;
  children: React.ReactNode;
  style?: any;
  disabled?: boolean;
};

const PressableScale = ({ onPress, children, style, disabled }: PressableScaleProps) => {
  const scale = useRef(new RNAnimated.Value(1)).current;

  useEffect(() => {
    if (disabled) {
      scale.setValue(1);
    }
  }, [disabled, scale]);

  const handlePressIn = () => {
    if (disabled) return;
    RNAnimated.spring(scale, {
      toValue: 0.96,
      speed: 40,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    RNAnimated.spring(scale, {
      toValue: 1,
      speed: 30,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
};

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'Su'];
const TOOLTIP_WIDTH = 76;
const TOOLTIP_GAP = 6;

const formatDateRange = (startKey?: string, endKey?: string) => {
  if (!startKey || !endKey) return '';
  const startDate = new Date(`${startKey}T00:00:00`);
  const endDate = new Date(`${endKey}T00:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return '';
  const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${formatDate(startDate)}-${formatDate(endDate).split(' ')[1]}`;
};

const formatDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDateKey = (key: string) => {
  const date = new Date(`${key}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getWeekEndKey = (weekStartKey: string) => {
  const startDate = parseDateKey(weekStartKey);
  if (!startDate) return undefined;
  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + 6);
  return formatDateKey(endDate);
};

const getStartOfWeek = (date: Date) => {
  const local = new Date(date);
  local.setHours(0, 0, 0, 0);
  const dayOfWeek = local.getDay();
  const mondayOffset = (dayOfWeek + 6) % 7;
  const startOfWeek = new Date(local);
  startOfWeek.setDate(local.getDate() - mondayOffset);
  return startOfWeek;
};

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const getWeeklyRecapEntries = (createdAt?: string | null, maxWeeks = 3): WeeklyRecapEntry[] => {
  const now = new Date();
  const currentWeekStart = getStartOfWeek(now);
  const lastCompletedWeekStart = new Date(currentWeekStart);
  lastCompletedWeekStart.setDate(currentWeekStart.getDate() - 7);

  if (!createdAt) {
    return [
      {
        label: 'Week 1',
        weekStart: formatDateKey(lastCompletedWeekStart),
      },
    ];
  }

  const createdDate = new Date(createdAt);
  if (Number.isNaN(createdDate.getTime())) {
    return [
      {
        label: 'Week 1',
        weekStart: formatDateKey(lastCompletedWeekStart),
      },
    ];
  }

  const createdWeekStart = getStartOfWeek(createdDate);
  const weeksElapsed = Math.floor((lastCompletedWeekStart.getTime() - createdWeekStart.getTime()) / (DAY_MS * 7)) + 1;
  if (weeksElapsed <= 0) {
    return [];
  }
  const weeksToShow = Math.min(maxWeeks, weeksElapsed);

  return Array.from({ length: weeksToShow }, (_, index) => {
    const weekStart = new Date(lastCompletedWeekStart);
    weekStart.setDate(lastCompletedWeekStart.getDate() - index * 7);
    const weekNumber = weeksElapsed - index;
    return {
      label: `Week ${weekNumber}`,
      weekStart: formatDateKey(weekStart),
    };
  });
};

export default function TrendsScreen() {
  const { theme, appColors, isDark } = useTheme();
  const animatedBg = useAnimatedBackground();
  const { user } = useUser();
  const navigation = useNavigation<NativeStackNavigationProp<TrendsStackParamList, 'TrendsMain'>>();
  const isFocused = useIsFocused();
  const openUpgrade = useUpgradeNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const isPro = user?.tier === 'pro';
  const [trends, setTrends] = useState<TrendsData | null>(null);
  const [projection, setProjection] = useState<ProjectionData | null>(null);
  const [weightHistory, setWeightHistory] = useState<WeightHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [weeklyRecaps, setWeeklyRecaps] = useState<WeeklyRecapSummary[]>([]);
  const [weeklyRecapsLoading, setWeeklyRecapsLoading] = useState(false);
  const [weeklyRecapsError, setWeeklyRecapsError] = useState<string | null>(null);
  const [statsRange, setStatsRange] = useState<StatsRangeKey>('7d');
  const [stats, setStats] = useState<StatsSnapshot | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [calorieRange, setCalorieRange] = useState<CaloriesRangeKey>('daily');
  const [calorieBars, setCalorieBars] = useState<CalorieBar[]>([]);
  const [calorieTarget, setCalorieTarget] = useState<number>(0);
  const [calorieBarsLoading, setCalorieBarsLoading] = useState(false);
  const [calorieBarsError, setCalorieBarsError] = useState<string | null>(null);
  const [leaderboardRank, setLeaderboardRank] = useState<number | null>(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [weightModalVisible, setWeightModalVisible] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [weightSubmitting, setWeightSubmitting] = useState(false);

  const fetchLeaderboardRank = useCallback(async () => {
    try {
      setLeaderboardLoading(true);
      const response = await api.getLeaderboard('weight', 'M');
      if (response.success) {
        setLeaderboardRank(response.user_rank);
      }
    } catch (err) {
      console.error('Leaderboard fetch error:', err);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const fetchTrends = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getDashboard();
      if (response.success && response.dashboard?.trends) {
        setTrends(response.dashboard.trends);
        setProjection(response.dashboard.projection || null);
        setWeightHistory(response.dashboard.weight_history || null);
      } else {
        setTrends(null);
        setProjection(null);
        setWeightHistory(null);
      }
    } catch (err: any) {
      console.error('Trends fetch error:', err);
      setError(err?.message || 'Unable to load trends.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWeeklyRecaps = useCallback(async () => {
    if (!isPro) {
      setWeeklyRecaps([]);
      return;
    }
    try {
      setWeeklyRecapsLoading(true);
      setWeeklyRecapsError(null);
      const weekEntries = getWeeklyRecapEntries(user?.created_at, 3);
      const results = await Promise.all(
        weekEntries.map(async ({ weekStart, label }) => {
          const weekEndKey = getWeekEndKey(weekStart);
          try {
            const startDate = parseDateKey(weekStart);
            const endDate = weekEndKey ? parseDateKey(weekEndKey) : null;
            if (!startDate || !endDate) {
              return {
                label,
                weekStart,
                available: false,
              } as WeeklyRecapSummary;
            }
            const response = await api.getWeeklyRecap(weekStart, { checkOnly: true });
            if (response?.success === false) {
              return {
                label,
                weekStart,
                weekEnd: weekEndKey,
                range: formatDateRange(weekStart, weekEndKey),
                available: false,
                generated: false,
              } as WeeklyRecapSummary;
            }
            const cached = response?.cached === true;
            const available = cached || response?.available === true;
            return {
              label,
              weekStart,
              weekEnd: weekEndKey,
              range: formatDateRange(weekStart, weekEndKey),
              available,
              generated: cached,
            } as WeeklyRecapSummary;
          } catch (err) {
            console.error('Weekly recap fetch error:', err);
            return {
              label,
              weekStart,
              available: false,
              generated: false,
            } as WeeklyRecapSummary;
          }
        })
      );
      setWeeklyRecaps(results);
    } catch (err: any) {
      console.error('Weekly recap list error:', err);
      setWeeklyRecapsError(err?.message || 'Unable to load weekly recaps.');
    } finally {
      setWeeklyRecapsLoading(false);
    }
  }, [isPro, user?.created_at]);

  const fetchStats = useCallback(
    async (rangeKey: StatsRangeKey) => {
      if (!user) {
        setStats(null);
        return;
      }

      const range = STATS_RANGES.find((entry) => entry.key === rangeKey);
      if (!range) return;

      try {
        setStatsLoading(true);
        setStatsError(null);
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        const start = new Date(end);
        start.setDate(end.getDate() - range.days + 1);
        start.setHours(0, 0, 0, 0);

        const response = await api.getMeals(start.toISOString(), end.toISOString());
        if (response.success) {
          const totals = response.totals || {};
          const meals = Array.isArray(response.meals) ? response.meals : [];
          const photos = meals.reduce((count: number, meal: any) => (meal?.image_url ? count + 1 : count), 0);
          setStats({
            photos,
            calories: Number.isFinite(totals.calories) ? Math.round(totals.calories) : 0,
            protein: Number.isFinite(totals.protein_g) ? Math.round(totals.protein_g) : 0,
            carbs: Number.isFinite(totals.carbs_g) ? Math.round(totals.carbs_g) : 0,
            fat: Number.isFinite(totals.fat_g) ? Math.round(totals.fat_g) : 0,
          });
        } else {
          setStats(null);
        }
      } catch (err: any) {
        console.error('Stats fetch error:', err);
        setStatsError(err?.message || 'Unable to load stats.');
        setStats(null);
      } finally {
        setStatsLoading(false);
      }
    },
    [user]
  );

  const fetchCalorieBars = useCallback(
    async (rangeKey: CaloriesRangeKey) => {
      if (rangeKey === 'daily') {
        setCalorieBarsLoading(false);
        setCalorieBarsError(null);
        const dailyBars = trends?.days?.length
          ? trends.days.map((day, index) => ({
              label: WEEKDAY_LABELS[index] || '',
              value: day.calories ?? 0,
            }))
          : [];
        setCalorieBars(dailyBars);
        setCalorieTarget(trends?.target_daily_calories || 0);
        return;
      }

      try {
        setCalorieBarsLoading(true);
        setCalorieBarsError(null);
        const now = new Date();
        const today = new Date(now);
        today.setHours(0, 0, 0, 0);
        let start: Date;
        let end: Date;

        if (rangeKey === 'weekly') {
          const currentWeekStart = getStartOfWeek(now);
          start = addDays(currentWeekStart, -21);
          end = addDays(currentWeekStart, 7);
        } else {
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
          start = new Date(monthStart.getFullYear(), monthStart.getMonth() - 5, 1);
          end = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
        }

        const response = await api.getMeals(start.toISOString(), end.toISOString());
        if (!response.success) {
          throw new Error(response.error || 'Unable to load calories');
        }

        const meals = Array.isArray(response.meals) ? response.meals : [];
        const dayTotals = new Map<string, number>();
        meals.forEach((meal: any) => {
          if (!meal?.logged_at) return;
          const dateKey = formatDateKey(new Date(meal.logged_at));
          const existing = dayTotals.get(dateKey) || 0;
          dayTotals.set(dateKey, existing + (Number(meal.calories) || 0));
        });

        if (rangeKey === 'weekly') {
          const currentWeekStart = getStartOfWeek(now);
          const bars: CalorieBar[] = [];
          for (let i = 3; i >= 0; i -= 1) {
            const weekStart = addDays(currentWeekStart, -7 * i);
            const isCurrentWeek = weekStart.getTime() === currentWeekStart.getTime();
            const daysInBucket = isCurrentWeek
              ? Math.max(1, Math.floor((today.getTime() - weekStart.getTime()) / DAY_MS) + 1)
              : 7;
            let total = 0;
            for (let d = 0; d < daysInBucket; d += 1) {
              const key = formatDateKey(addDays(weekStart, d));
              total += dayTotals.get(key) || 0;
            }
            bars.push({
              label: `W${4 - i}`,
              value: total / daysInBucket,
            });
          }
          const firstIndex = bars.findIndex((bar) => bar.value > 0);
          const lastIndex = bars.length - 1 - [...bars].reverse().findIndex((bar) => bar.value > 0);
          if (firstIndex >= 0 && lastIndex >= firstIndex) {
            const slice = bars.slice(firstIndex, lastIndex + 1).map((bar, index) => ({
              ...bar,
              label: `W${index + 1}`,
            }));
            setCalorieBars(slice);
          } else {
            setCalorieBars([]);
          }
        } else {
          const bars: CalorieBar[] = [];
          for (let i = 5; i >= 0; i -= 1) {
            const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthStartDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
            const monthEndDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
            const isCurrentMonth =
              monthDate.getFullYear() === now.getFullYear() && monthDate.getMonth() === now.getMonth();
            const daysInMonth = Math.floor((monthEndDate.getTime() - monthStartDate.getTime()) / DAY_MS);
            const daysInBucket = isCurrentMonth ? Math.max(1, now.getDate()) : daysInMonth;
            let total = 0;
            for (let d = 0; d < daysInBucket; d += 1) {
              const key = formatDateKey(addDays(monthStartDate, d));
              total += dayTotals.get(key) || 0;
            }
            bars.push({
              label: monthDate.toLocaleDateString('en-US', { month: 'short' }),
              value: total / daysInBucket,
            });
          }
          const firstIndex = bars.findIndex((bar) => bar.value > 0);
          const lastIndex = bars.length - 1 - [...bars].reverse().findIndex((bar) => bar.value > 0);
          if (firstIndex >= 0 && lastIndex >= firstIndex) {
            setCalorieBars(bars.slice(firstIndex, lastIndex + 1));
          } else {
            setCalorieBars([]);
          }
        }

        setCalorieTarget(trends?.target_daily_calories || 0);
      } catch (err: any) {
        console.error('Calories bar fetch error:', err);
        setCalorieBarsError(err?.message || 'Unable to load calories.');
      } finally {
        setCalorieBarsLoading(false);
      }
    },
    [trends?.days, trends?.target_daily_calories]
  );

  useFocusEffect(
    useCallback(() => {
      fetchTrends();
      fetchWeeklyRecaps();
      fetchLeaderboardRank();
    }, [fetchTrends, fetchWeeklyRecaps, fetchLeaderboardRank])
  );

  useEffect(() => {
    if (!isFocused) return;
    fetchStats(statsRange);
  }, [fetchStats, statsRange, isFocused]);

  useEffect(() => {
    fetchCalorieBars(calorieRange);
  }, [fetchCalorieBars, calorieRange, trends?.days]);


  const dayLabels = WEEKDAY_LABELS;
  const todayIndex = trends?.today_index ?? -1;

  // Use weight history from API for the graph (historical weekly data)
  const startingWeightLbs = weightHistory?.starting_weight_lbs || (user?.profile?.weight_kg ? user.profile.weight_kg * 2.205 : 0);
  const currentWeightLbs = weightHistory?.current_weight_lbs || startingWeightLbs;

  const weightGraphData = useMemo((): WeightDataPoint[] => {
    // Use historical weight data if available
    if (weightHistory?.history?.length) {
      return weightHistory.history.map((point, index) => ({
        date: point.date,
        weight: point.weight,
        label: `W${index + 1}`,
      }));
    }

    // Fallback to current week trendDays if no history
    if (!trends?.days || !startingWeightLbs) return [];
    let cumulativeChange = 0;
    return trends.days.map((day, index) => {
      cumulativeChange += day.projected_change_lbs;
      return {
        date: day.date,
        weight: startingWeightLbs + cumulativeChange,
        label: dayLabels[index] || '',
      };
    });
  }, [weightHistory, trends?.days, startingWeightLbs]);

  const handleUpgrade = async () => {
    const didNavigate = openUpgrade();
    if (didNavigate) return;
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  const handleStatsRangePress = (rangeKey: StatsRangeKey) => {
    if (rangeKey === statsRange) {
      return;
    }
    // Pro gating for 30d, 120d, 1y (7d is free)
    if ((rangeKey === '30d' || rangeKey === '120d' || rangeKey === '1y') && !isPro) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      handleUpgrade();
      return;
    }
    setStatsRange(rangeKey);
  };

  const handleCalorieRangePress = (rangeKey: CaloriesRangeKey) => {
    if (rangeKey === calorieRange) {
      return;
    }
    // Pro gating for weekly and monthly
    if ((rangeKey === 'weekly' || rangeKey === 'monthly') && !isPro) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      handleUpgrade();
      return;
    }
    setCalorieRange(rangeKey);
  };

  const handleOpenWeightModal = () => {
    // Pre-fill with current weight in lbs
    const currentLbs = currentWeightLbs ? Math.round(currentWeightLbs).toString() : '';
    setWeightInput(currentLbs);
    setWeightModalVisible(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleCloseWeightModal = () => {
    setWeightModalVisible(false);
    setWeightInput('');
  };

  const handleSubmitWeight = async () => {
    // Pro gating
    if (!isPro) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      handleCloseWeightModal();
      handleUpgrade();
      return;
    }

    const weightLbs = parseFloat(weightInput);
    if (!weightLbs || weightLbs <= 0 || weightLbs > 1000) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    const weightKg = weightLbs / 2.20462;

    try {
      setWeightSubmitting(true);
      await api.reportWeight(weightKg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      handleCloseWeightModal();
      fetchTrends();
    } catch (err: any) {
      console.error('Weight report error:', err);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setWeightSubmitting(false);
    }
  };

  const cardGradient = appColors.cardGradient as unknown as [string, string, ...string[]];
  const targetWeekly = projection?.target_change_per_week_lbs ?? trends?.target_weekly_change_lbs;
  const projectedWeekly = projection?.projected_change_lbs ?? null;
  const statsSnapshot = stats || { photos: 0, calories: 0, protein: 0, carbs: 0, fat: 0 };
  const calorieBarsSnapshot = useMemo(() => {
    if (calorieBars.length) return calorieBars;
    if (calorieRange === 'daily') {
      return WEEKDAY_LABELS.map((label) => ({ label, value: 0 }));
    }
    return [];
  }, [calorieBars, calorieRange]);
  const hasCalorieData = calorieBarsSnapshot.length > 0;
  const chartHeight = 140;
  const chartWidth = Math.max(SCREEN_WIDTH - 80, 0);
  const maxCaloriesRaw = Math.max(
    calorieTarget || 0,
    ...calorieBarsSnapshot.map((bar) => bar.value || 0),
    1
  );
  const chartMaxCalories = maxCaloriesRaw * 1.15;
  const sectionCount = 4;
  const chartMaxValue = Math.ceil(chartMaxCalories / sectionCount) * sectionCount;
  const chartStepValue = chartMaxValue / sectionCount;
  const barColor = isDark ? '#FFFFFF' : '#111111';
  const targetLineColor = isDark ? '#4A79E0' : '#1B4E9B';
  const targetLineTop =
    calorieTarget && chartMaxValue
      ? chartHeight - (Math.min(calorieTarget, chartMaxValue) / chartMaxValue) * chartHeight
      : 0;
  const { barWidth, barSpacing } = useMemo(() => {
    const count = Math.max(calorieBarsSnapshot.length, 1);
    let width = count <= 4 ? 14 : count <= 6 ? 12 : 10;
    let spacing = count > 1 ? Math.floor((chartWidth - width * count) / (count - 1)) : 0;
    spacing = Math.max(8, Math.min(36, spacing));
    if (count > 1 && spacing === 8) {
      width = Math.max(6, Math.floor((chartWidth - spacing * (count - 1)) / count));
    }
    return { barWidth: width, barSpacing: spacing };
  }, [calorieBarsSnapshot.length, chartWidth]);
  const totalBarsWidth =
    calorieBarsSnapshot.length > 1
      ? barWidth * calorieBarsSnapshot.length + barSpacing * (calorieBarsSnapshot.length - 1)
      : barWidth;
  const sidePadding = Math.max(0, (chartWidth - totalBarsWidth) / 2);
  const barChartData = useMemo(
    () =>
      calorieBarsSnapshot.map((bar) => ({
        value: bar.value,
      })),
    [calorieBarsSnapshot]
  );
  const avgCalories = useMemo(() => {
    const values = calorieBarsSnapshot
      .map((bar) => bar.value)
      .filter((value) => Number.isFinite(value));
    if (!values.length) return null;
    const total = values.reduce((sum, value) => sum + value, 0);
    if (total <= 0) return null;
    return Math.round(total / values.length);
  }, [calorieBarsSnapshot]);
  const renderBarTooltip = useCallback(
    (item: { value: number }) => (
      <View style={styles.barTooltip}>
        <View style={[styles.tooltipBubble, { backgroundColor: targetLineColor }]}>
          <Text style={styles.tooltipValueText}>{Math.round(item.value)} cal</Text>
        </View>
        <View style={[styles.tooltipArrow, { borderTopColor: targetLineColor }]} />
      </View>
    ),
    [targetLineColor]
  );

  if (loading) {
    return (
      <Animated.View style={[styles.container, animatedBg]}>
          <SafeAreaView style={styles.container} edges={['left', 'right']}>
          <ScrollView contentContainerStyle={{ paddingBottom: tabBarHeight + 20 }}>
            <View style={styles.scrollWrapper}>
              <LinearGradient
                colors={TOP_GRADIENT_COLORS}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0.9 }}
                style={styles.topGradient}
                pointerEvents="none"
              />
              <View style={styles.scrollContent}>
              {/* Section header skeleton */}
              <View style={styles.sectionHeader}>
                <Skeleton width={120} height={20} borderRadius={6} />
              </View>

            {/* Weekly recap card skeleton */}
            <View style={[styles.weeklyRecapCard, { backgroundColor: appColors.cardItem }]}>
              <View style={styles.weeklyRecapHeader}>
                <Skeleton width={100} height={12} borderRadius={4} />
                <Skeleton width={18} height={18} borderRadius={9} />
              </View>
              <Skeleton width="70%" height={18} borderRadius={6} style={{ marginTop: 8 }} />
              <Skeleton width="50%" height={14} borderRadius={4} style={{ marginTop: 6 }} />
            </View>

            {/* Progress section skeleton */}
            <View style={styles.sectionHeader}>
              <Skeleton width={80} height={20} borderRadius={6} />
            </View>

            {/* Progress card skeleton */}
            <View style={[styles.progressCard, { backgroundColor: appColors.cardItem }]}>
              <View style={styles.progressHeader}>
                <Skeleton width={100} height={12} borderRadius={4} />
                <Skeleton width={60} height={12} borderRadius={4} />
              </View>
              <View style={styles.progressRow}>
                <View style={styles.progressMetric}>
                  <Skeleton width={80} height={12} borderRadius={4} />
                  <Skeleton width={100} height={36} borderRadius={8} style={{ marginTop: 6 }} />
                </View>
                <View style={[styles.progressDivider, { backgroundColor: appColors.border }]} />
                <View style={styles.progressMetric}>
                  <Skeleton width={60} height={12} borderRadius={4} />
                  <Skeleton width={100} height={36} borderRadius={8} style={{ marginTop: 6 }} />
                </View>
              </View>
            </View>

            {/* Stats section skeleton */}
            <View style={styles.sectionHeader}>
              <Skeleton width={50} height={20} borderRadius={6} />
              <View style={[styles.statsToggle, { backgroundColor: appColors.cardItem }]}>
                <Skeleton width={30} height={24} borderRadius={12} />
                <Skeleton width={30} height={24} borderRadius={12} />
                <Skeleton width={30} height={24} borderRadius={12} />
                <Skeleton width={30} height={24} borderRadius={12} />
              </View>
            </View>

            {/* Stats grid skeleton */}
            <View style={[styles.statsCard, { backgroundColor: appColors.cardItem }]}>
              <View style={styles.statsGrid}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <View key={i} style={[styles.statsItem, { backgroundColor: appColors.surface }]}>
                    <Skeleton width={60} height={12} borderRadius={4} />
                    <Skeleton width={50} height={24} borderRadius={6} style={{ marginTop: 6 }} />
                  </View>
                ))}
              </View>
            </View>

            {/* Loading indicator */}
                <View style={styles.loadingIndicator}>
                  <ActivityIndicator size="small" color={appColors.primary} />
                  <Text variant="bodySmall" style={{ color: appColors.textMuted, marginLeft: 8 }}>
                    Loading trends...
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.container, animatedBg]}>
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
        <ScrollView contentContainerStyle={{ paddingBottom: tabBarHeight + 20 }}>
          <View style={styles.scrollWrapper}>
            <LinearGradient
              colors={TOP_GRADIENT_COLORS}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0.9 }}
              style={styles.topGradient}
              pointerEvents="none"
            />
            <View style={styles.scrollContent}>
            {error ? (
              <Card variant="secondary" style={styles.errorCard}>
                <MaterialCommunityIcons name="alert-circle" size={28} color={appColors.error} />
                <Text variant="bodyMedium" style={[styles.errorText, { color: appColors.textMuted }]}>
                  {error}
                </Text>
              </Card>
            ) : (
              <>
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.calorieCard}
              >
                <View style={styles.calorieHeaderRow}>
                  <View>
                    <Text variant="titleMedium" style={[styles.sectionTitle, { color: appColors.cardText }]}>
                      Calories
                    </Text>
                    <Text variant="labelSmall" style={{ color: appColors.textMuted }}>
                      {calorieRange === 'daily' ? 'Mon–Sun' : 'Avg per day'}
                    </Text>
                  </View>
                  <View style={styles.calorieAvgBlock}>
                    <Text variant="labelSmall" style={[styles.calorieAvgLabel, { color: appColors.textMuted }]}>
                      Avg Calories
                    </Text>
                  {avgCalories !== null ? (
                    <DataValue
                      value={avgCalories}
                      format="integer"
                      unit="cal"
                      color={appColors.cardText}
                      size="large"
                      animate={true}
                      style={styles.calorieAvgValue}
                      unitStyle={styles.calorieAvgUnit}
                    />
                  ) : (
                    <Text style={[styles.calorieAvgPlaceholder, { color: appColors.textMuted }]}>--</Text>
                  )}
                  </View>
                </View>

              <View style={styles.calorieChart}>
                <View style={[styles.barChartWrap, { width: chartWidth, height: chartHeight }]}>
                  {calorieTarget && calorieBarsSnapshot.length ? (
                    <View
                      pointerEvents="none"
                      style={[styles.targetLine, { top: targetLineTop, left: sidePadding, width: totalBarsWidth }]}
                    >
                      {calorieBarsSnapshot.map((bar, index) => (
                        <View
                          key={`dash-${bar.label}-${index}`}
                          style={{
                            width: barWidth,
                            marginRight: index === calorieBarsSnapshot.length - 1 ? 0 : barSpacing,
                            alignItems: 'center',
                          }}
                        >
                          <View
                            style={[
                              styles.targetDash,
                              {
                                backgroundColor: targetLineColor,
                                width: Math.max(6, Math.floor(barWidth * 0.8)),
                              },
                            ]}
                          />
                        </View>
                      ))}
                    </View>
                  ) : null}
                  <BarChart
                    key={`calorie-${calorieRange}-${barChartData.length}-${chartMaxValue}`}
                    data={barChartData}
                    width={chartWidth}
                    height={chartHeight}
                    barWidth={barWidth}
                    spacing={barSpacing}
                    initialSpacing={sidePadding}
                    endSpacing={sidePadding}
                    maxValue={chartMaxValue}
                    noOfSections={sectionCount}
                    stepValue={chartStepValue}
                    yAxisOffset={0}
                    yAxisLabelWidth={0}
                    xAxisColor="transparent"
                    yAxisColor="transparent"
                    xAxisThickness={0}
                    yAxisThickness={0}
                    xAxisLabelsHeight={0}
                    hideRules
                    hideYAxisText
                    disableScroll
                    showScrollIndicator={false}
                    roundedTop={false}
                    roundedBottom={false}
                    barBorderRadius={0}
                    frontColor={barColor}
                    minHeight={2}
                    activeOpacity={1}
                    focusBarOnPress={false}
                    highlightEnabled={false}
                    isAnimated
                    animationDuration={700}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                    }}
                    renderTooltip={renderBarTooltip}
                    autoCenterTooltip
                    leftShiftForTooltip={0}
                    leftShiftForLastIndexTooltip={0}
                  />
                </View>
              </View>

              <View style={[styles.barLabelsRow, { width: chartWidth, paddingLeft: sidePadding }]}>
                {calorieBarsSnapshot.map((bar, index) => {
                  const labelWidth = Math.max(28, barWidth);
                  const labelOffset = (labelWidth - barWidth) / 2;
                  return (
                    <View
                      key={`calorie-label-${bar.label}-${index}`}
                      style={{
                        width: barWidth,
                        marginRight: index === calorieBarsSnapshot.length - 1 ? 0 : barSpacing,
                        alignItems: 'center',
                      }}
                    >
                      <View style={{ width: labelWidth, marginLeft: -labelOffset, alignItems: 'center' }}>
                        <Text
                          variant="labelSmall"
                          numberOfLines={1}
                          ellipsizeMode="clip"
                          style={[styles.barLabelText, { color: appColors.textMuted }]}
                        >
                          {bar.label}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>

              {calorieBarsLoading ? (
                <View style={styles.calorieOverlay}>
                  <ActivityIndicator size={18} color={appColors.textSoft} />
                </View>
              ) : calorieBarsError ? (
                <View style={styles.calorieOverlay}>
                  <Text variant="bodySmall" style={[styles.statsErrorText, { color: appColors.textMuted }]}>
                    {calorieBarsError}
                  </Text>
                </View>
              ) : !hasCalorieData && calorieRange !== 'daily' ? (
                <View style={styles.calorieOverlay}>
                  <Text variant="bodySmall" style={[styles.statsErrorText, { color: appColors.textMuted }]}>
                    Log meals to see trends.
                  </Text>
                </View>
              ) : null}
            </LinearGradient>

            <View style={styles.calorieToggleRow}>
              <View style={[styles.calorieToggle, { backgroundColor: appColors.cardItem }]}>
                {CALORIE_RANGES.map((range) => {
                  const isActive = calorieRange === range.key;
                  const isLocked = !isPro && (range.key === 'weekly' || range.key === 'monthly');
                  return (
                    <PressableScale
                      key={range.key}
                      onPress={() => handleCalorieRangePress(range.key)}
                      style={[
                        styles.calorieToggleButton,
                        isActive ? styles.calorieToggleButtonActive : null,
                        {
                          backgroundColor: isActive ? appColors.surface : 'transparent',
                          borderColor: isActive ? appColors.textMuted : 'transparent',
                        },
                      ]}
                    >
                      <View style={styles.toggleButtonContent}>
                        {isLocked && (
                          <MaterialCommunityIcons name="lock" size={12} color={appColors.textMuted} style={{ marginRight: 4 }} />
                        )}
                        <Text
                          variant="labelSmall"
                          style={[styles.statsToggleText, { color: isActive ? appColors.text : appColors.textMuted }]}
                        >
                          {range.label}
                        </Text>
                      </View>
                    </PressableScale>
                  );
                })}
            </View>
          </View>

          {/* Leaderboard Card */}
          <LeaderboardCard
            rank={leaderboardRank}
            loading={leaderboardLoading}
            onPress={() => navigation.navigate('Leaderboard')}
          />

          {/* Weight Trend Graph */}
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={[styles.sectionTitle, { color: appColors.cardText }]}>
              Weight
            </Text>
          </View>

          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.weightGraphCard}
          >
            <WeightGraph
              data={weightGraphData}
              width={SCREEN_WIDTH - 80}
              height={340}
              startingWeight={startingWeightLbs}
              currentWeight={currentWeightLbs}
              unit="lbs"
              isPro={isPro}
              onUpgradePress={handleUpgrade}
            />
          </LinearGradient>

          {/* Report Weight Card */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleOpenWeightModal}
            style={[styles.reportWeightCard, { backgroundColor: appColors.cardItem }]}
          >
            <View style={styles.reportWeightContent}>
              <MaterialCommunityIcons name="scale-bathroom" size={20} color={appColors.textMuted} />
              <Text variant="bodyMedium" style={[styles.reportWeightText, { color: appColors.textMuted }]}>
                Weight not accurate? Report here
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={appColors.textMuted} />
          </TouchableOpacity>

          <View style={styles.sectionHeader}>
              <Text variant="titleMedium" style={[styles.sectionTitle, { color: appColors.cardText }]}>
                Weekly Recap
              </Text>
              {weeklyRecapsLoading ? (
                <ActivityIndicator size={16} color={appColors.textSoft} />
              ) : null}
            </View>

            {!isPro ? (
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.weeklyRecapCard}
              >
                <View style={styles.weeklyRecapHeader}>
                  <Text variant="labelSmall" style={[styles.weeklyRecapLabel, { color: appColors.textSoft }]}>
                    WEEKLY RECAP
                  </Text>
                  <MaterialCommunityIcons name="lock" size={18} color={appColors.textMuted} />
                </View>
                <View style={styles.weeklyRecapStack}>
                  <Text variant="titleSmall" style={[styles.weeklyRecapTitle, { color: appColors.cardText }]}>
                    Pro Required
                  </Text>
                  <Text variant="bodySmall" style={[styles.weeklyRecapRange, { color: appColors.textMuted }]}>
                    Upgrade to unlock your weekly recap.
                  </Text>
                </View>
                <Button
                  mode="contained"
                  onPress={handleUpgrade}
                  style={styles.weeklyRecapButton}
                  buttonColor={appColors.surface}
                  textColor={appColors.text}
                >
                  Upgrade
                </Button>
              </LinearGradient>
            ) : weeklyRecapsError ? (
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.weeklyRecapCard}
              >
                <View style={styles.weeklyRecapHeader}>
                  <Text variant="labelSmall" style={[styles.weeklyRecapLabel, { color: appColors.textSoft }]}>
                    WEEKLY RECAP
                  </Text>
                  <MaterialCommunityIcons name="alert-circle" size={18} color={appColors.error} />
                </View>
                <Text variant="bodySmall" style={[styles.weeklyRecapRange, { color: appColors.textMuted }]}>
                  {weeklyRecapsError}
                </Text>
              </LinearGradient>
            ) : weeklyRecaps.length ? (
              <View style={styles.weeklyRecapList}>
                {weeklyRecaps.map((recap) => {
                  const cardContent = (
                    <LinearGradient
                      colors={cardGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[styles.weeklyRecapCard, !recap.available ? styles.weeklyRecapCardMuted : null]}
                    >
                      <View style={styles.weeklyRecapHeader}>
                        <Text variant="labelSmall" style={[styles.weeklyRecapLabel, { color: appColors.textSoft }]}>
                          WEEKLY RECAP
                        </Text>
                        <MaterialCommunityIcons
                          name={recap.available ? 'chevron-right' : 'calendar-remove'}
                          size={18}
                          color={recap.available ? appColors.textSoft : appColors.textMuted}
                        />
                      </View>
                      <View style={styles.weeklyRecapBody}>
                        <View style={styles.weeklyRecapText}>
                          <Text variant="titleSmall" style={[styles.weeklyRecapTitle, { color: appColors.cardText }]}>
                            {recap.label}
                          </Text>
                          {recap.available ? (
                            <Text
                              variant="bodySmall"
                              style={[styles.weeklyRecapAction, { color: appColors.textSoft }]}
                            >
                              {recap.generated ? 'View weekly recap' : 'Generate weekly recap!'}
                            </Text>
                          ) : null}
                        </View>
                        {recap.range ? (
                          <Text
                            variant="bodySmall"
                            style={[styles.weeklyRecapRange, { color: appColors.textMuted }]}
                            numberOfLines={1}
                          >
                            {recap.range}
                          </Text>
                        ) : null}
                      </View>
                    </LinearGradient>
                  );

                  if (!recap.available) {
                    return <View key={`recap-${recap.label}-${recap.weekStart}`}>{cardContent}</View>;
                  }

                  return (
                    <TouchableOpacity
                      key={`recap-${recap.label}-${recap.weekStart}`}
                      activeOpacity={0.8}
                      onPress={() => navigation.navigate('WeeklyRecap', { weekStart: recap.weekStart })}
                    >
                      {cardContent}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.weeklyRecapCard}
              >
                <View style={styles.weeklyRecapHeader}>
                  <Text variant="labelSmall" style={[styles.weeklyRecapLabel, { color: appColors.textSoft }]}>
                    WEEKLY RECAP
                  </Text>
                  <MaterialCommunityIcons name="calendar-remove" size={18} color={appColors.textMuted} />
                </View>
                <Text variant="bodySmall" style={[styles.weeklyRecapRange, { color: appColors.textMuted }]}>
                  Log meals this week to unlock your next recap.
                </Text>
              </LinearGradient>
            )}

            <View style={styles.sectionHeader}>
              <Text variant="titleMedium" style={[styles.sectionTitle, { color: appColors.cardText }]}>
                Progress
              </Text>
            </View>

            <Card variant="primary" style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text variant="labelSmall" style={[styles.progressLabel, { color: appColors.textSoft }]}>
                  WEIGHT CHANGE
                </Text>
                <Text variant="labelSmall" style={[styles.progressLabel, { color: appColors.textSoft }]}>
                  PER WEEK
                </Text>
              </View>
              <View style={styles.progressRow}>
                <View style={styles.progressMetric}>
                  <Text variant="labelSmall" style={[styles.progressMetricLabel, { color: appColors.textMuted }]}>
                    PROJECTED
                  </Text>
                  {projectedWeekly !== null && projectedWeekly !== undefined ? (
                    <DataValue
                      value={projectedWeekly}
                      format="signedDecimal"
                      decimals={1}
                      unit="lbs"
                      color={appColors.cardText}
                      size="large"
                      animate={true}
                    />
                  ) : (
                    <Text variant="headlineSmall" style={[styles.progressMetricValue, { color: appColors.cardText }]}>
                      --
                    </Text>
                  )}
                </View>
                <View style={[styles.progressDivider, { backgroundColor: appColors.cardItem }]} />
                <View style={styles.progressMetric}>
                  <Text variant="labelSmall" style={[styles.progressMetricLabel, { color: appColors.textMuted }]}>
                    TARGET
                  </Text>
                  {targetWeekly !== null && targetWeekly !== undefined ? (
                    <DataValue
                      value={targetWeekly}
                      format="signedDecimal"
                      decimals={1}
                      unit="lbs"
                      color={appColors.cardText}
                      size="large"
                      animate={false}
                    />
                  ) : (
                    <Text variant="headlineSmall" style={[styles.progressMetricValue, { color: appColors.cardText }]}>
                      --
                    </Text>
                  )}
                </View>
              </View>
            </Card>

            <View style={styles.sectionHeader}>
              <Text variant="titleMedium" style={[styles.sectionTitle, { color: appColors.cardText }]}>
                Stats
              </Text>
              <View style={[styles.statsToggle, { backgroundColor: appColors.cardItem }]}>
                {STATS_RANGES.map((range) => {
                  const isActive = statsRange === range.key;
                  const isLocked = !isPro && (range.key === '30d' || range.key === '120d' || range.key === '1y');
                  return (
                    <PressableScale
                      key={range.key}
                      onPress={() => handleStatsRangePress(range.key)}
                      style={[
                        styles.statsToggleButton,
                        isActive ? styles.statsToggleButtonActive : null,
                        {
                          backgroundColor: isActive ? appColors.surface : 'transparent',
                          borderColor: isActive ? appColors.textMuted : 'transparent',
                        },
                      ]}
                    >
                      <View style={styles.toggleButtonContent}>
                        {isLocked && (
                          <MaterialCommunityIcons name="lock" size={10} color={appColors.textMuted} style={{ marginRight: 2 }} />
                        )}
                        <Text
                          variant="labelSmall"
                          style={[
                            styles.statsToggleText,
                            { color: isActive ? appColors.text : appColors.textMuted },
                          ]}
                        >
                          {range.label}
                        </Text>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
            </View>

              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.statsCard}
              >
                <View style={styles.statsGrid}>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: appColors.textMuted }]}>
                      Pics taken
                    </Text>
                    <DataValue
                      value={statsSnapshot.photos}
                      format="integer"
                      color={appColors.cardText}
                      size="medium"
                      animate={true}
                    />
                  </View>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: colors.macros.calories }]}>
                      Calories
                    </Text>
                    <DataValue
                      value={statsSnapshot.calories}
                      format="integer"
                      color={colors.macros.calories}
                      size="medium"
                      animate={true}
                    />
                  </View>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: colors.macros.protein }]}>
                      Protein
                    </Text>
                    <DataValue
                      value={statsSnapshot.protein}
                      format="integer"
                      unit="g"
                      color={colors.macros.protein}
                      size="medium"
                      animate={true}
                    />
                  </View>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: colors.macros.fat }]}>
                      Fats
                    </Text>
                    <DataValue
                      value={statsSnapshot.fat}
                      format="integer"
                      unit="g"
                      color={colors.macros.fat}
                      size="medium"
                      animate={true}
                    />
                  </View>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: colors.macros.carbs }]}>
                      Carbs
                    </Text>
                    <DataValue
                      value={statsSnapshot.carbs}
                      format="integer"
                      unit="g"
                      color={colors.macros.carbs}
                      size="medium"
                      animate={true}
                    />
                  </View>
                </View>
                {statsLoading ? (
                  <View style={styles.statsOverlay}>
                    <ActivityIndicator size={20} color={appColors.textSoft} />
                    <Text variant="bodySmall" style={[styles.statsLoadingText, { color: appColors.textMuted }]}>
                      Loading stats...
                    </Text>
                  </View>
                ) : statsError ? (
                  <View style={styles.statsOverlay}>
                    <Text variant="bodySmall" style={[styles.statsErrorText, { color: appColors.textMuted }]}>
                      {statsError}
                    </Text>
                  </View>
                ) : null}
              </LinearGradient>

              </>
            )}
            </View>
          </View>
        </ScrollView>

        {/* Weight Report Modal */}
        <Modal
          visible={weightModalVisible}
          transparent
          animationType="slide"
          onRequestClose={handleCloseWeightModal}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <Pressable style={styles.modalBackdrop} onPress={handleCloseWeightModal} />
            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalContent}
            >
              <View style={styles.modalHandle} />

              <View style={styles.modalHeader}>
                <View style={[styles.modalIconWrap, { backgroundColor: appColors.cardItem }]}>
                  <MaterialCommunityIcons name="scale-bathroom" size={24} color={appColors.text} />
                </View>
                <Text variant="titleLarge" style={[styles.modalTitle, { color: appColors.text }]}>
                  Update Weight
                </Text>
                <Text variant="bodySmall" style={[styles.modalSubtitle, { color: appColors.textMuted }]}>
                  Helps calibrate your projections
                </Text>
              </View>

              <View style={[styles.weightInputWrapper, { backgroundColor: appColors.cardItem }]}>
                <TextInput
                  style={[styles.weightInput, { color: appColors.text }]}
                  value={weightInput}
                  onChangeText={setWeightInput}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={appColors.textMuted}
                  autoFocus
                  maxLength={5}
                />
                <View style={[styles.weightUnitBadge, { backgroundColor: appColors.surface }]}>
                  <Text variant="labelMedium" style={{ color: appColors.textSoft, fontWeight: '600' }}>
                    lbs
                  </Text>
                </View>
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButtonCancel, { borderColor: appColors.border }]}
                  onPress={handleCloseWeightModal}
                  activeOpacity={0.7}
                >
                  <Text variant="labelLarge" style={{ color: appColors.textMuted, fontWeight: '500' }}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalButtonSubmit,
                    { backgroundColor: appColors.text, opacity: weightInput ? 1 : 0.5 },
                  ]}
                  onPress={handleSubmitWeight}
                  disabled={weightSubmitting || !weightInput}
                  activeOpacity={0.8}
                >
                  {weightSubmitting ? (
                    <ActivityIndicator size={18} color={appColors.surface} />
                  ) : (
                    <Text variant="labelLarge" style={{ color: appColors.surface, fontWeight: '600' }}>
                      Save
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </KeyboardAvoidingView>
        </Modal>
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
    paddingHorizontal: 20,
    paddingTop: 20 + TOP_GRADIENT_SPACER,
    gap: 20,
  },
  scrollWrapper: {
    position: 'relative',
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: TOP_GRADIENT_HEIGHT,
  },
  errorCard: {
    borderRadius: 18,
    padding: 20,
    gap: 12,
    alignItems: 'center',
  },
  errorText: {
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  calorieCard: {
    borderRadius: 20,
    padding: 20,
    gap: 16,
    position: 'relative',
  },
  calorieHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calorieAvgBlock: {
    alignItems: 'flex-end',
    gap: 4,
  },
  calorieAvgLabel: {
    letterSpacing: 0.4,
  },
  calorieAvgValue: {
    fontSize: 28,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  calorieAvgUnit: {
    fontSize: 12,
    fontWeight: '600',
  },
  calorieAvgPlaceholder: {
    fontSize: 22,
    fontWeight: '600',
  },
  calorieChart: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barChartWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  targetLine: {
    position: 'absolute',
    left: 0,
    height: 2,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    zIndex: 2,
  },
  targetDash: {
    height: 2,
    borderRadius: 2,
    opacity: 0.8,
  },
  barTooltip: {
    alignItems: 'center',
    width: TOOLTIP_WIDTH,
    paddingBottom: TOOLTIP_GAP,
  },
  tooltipBubble: {
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  tooltipArrow: {
    width: 0,
    height: 0,
    marginTop: -1,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  tooltipValueText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: '#FFFFFF',
  },
  barLabelText: {
    textAlign: 'center',
  },
  barLabelsRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    marginTop: 6,
  },
  calorieToggleRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  calorieToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  calorieToggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  calorieToggleButtonActive: {
    borderWidth: 1,
  },
  calorieOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  sectionTitle: {
    fontWeight: '700',
  },
  weeklyRecapList: {
    gap: 12,
  },
  weeklyRecapCard: {
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  weeklyRecapCardMuted: {
    opacity: 0.7,
  },
  weeklyRecapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  weeklyRecapLabel: {
    letterSpacing: 1,
  },
  weeklyRecapBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  weeklyRecapText: {
    gap: 4,
  },
  weeklyRecapStack: {
    gap: 4,
  },
  weeklyRecapTitle: {
    fontWeight: '600',
  },
  weeklyRecapAction: {
    fontWeight: '600',
  },
  weeklyRecapRange: {
    flexShrink: 1,
  },
  weeklyRecapButton: {
    alignSelf: 'flex-start',
    borderRadius: 8,
  },
  progressCard: {
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    letterSpacing: 1,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  progressMetric: {
    flex: 1,
    gap: 6,
  },
  progressMetricLabel: {
    letterSpacing: 1,
  },
  progressMetricValue: {
    fontWeight: '700',
  },
  progressDivider: {
    width: 1,
    alignSelf: 'stretch',
    opacity: 0.7,
  },
  summaryCard: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    letterSpacing: 1,
  },
  summaryValue: {
    fontWeight: '600',
  },
  weightGraphCard: {
    borderRadius: 20,
    padding: 20,
  },
  statsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  statsToggleButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statsToggleButtonActive: {
    borderWidth: 1,
  },
  statsToggleText: {
    fontWeight: '600',
  },
  toggleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
    position: 'relative',
  },
  statsLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statsOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 20,
  },
  statsLoadingText: {
    flexShrink: 1,
  },
  statsErrorText: {
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statsItem: {
    flexBasis: '48%',
    flexGrow: 1,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  statsItemLabel: {
    letterSpacing: 0.6,
  },
  statsItemValue: {
    fontWeight: '700',
  },
  stripCard: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  stripTitle: {
    letterSpacing: 1,
  },
  trendStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  trendCell: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    gap: 4,
  },
  trendCellActive: {
    borderWidth: 1,
    borderColor: 'rgba(19, 200, 236, 0.6)',
  },
  trendDayLabel: {
    letterSpacing: 0.5,
  },
  trendDayValue: {
    fontWeight: '600',
  },
  loadingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingVertical: 12,
  },

  // Report Weight Card
  reportWeightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: -8,
  },
  reportWeightContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reportWeightText: {
    fontWeight: '500',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 24,
  },
  modalHeader: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  modalIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  modalTitle: {
    fontWeight: '700',
  },
  modalSubtitle: {
    opacity: 0.7,
  },
  weightInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 4,
    marginBottom: 24,
  },
  weightInput: {
    flex: 1,
    fontSize: 48,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 16,
    fontVariant: ['tabular-nums'],
  },
  weightUnitBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButtonCancel: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  modalButtonSubmit: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
