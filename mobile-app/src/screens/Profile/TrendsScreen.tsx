import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { Goal, useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import InteractiveLineGraph from '../../components/InteractiveLineGraph';
import { TrendsStackParamList } from '../../navigation/TrendsNavigator';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';

const SCREEN_WIDTH = Dimensions.get('window').width;

type NextStepData = {
  message: string;
  emoji?: string;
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

type StatsRangeKey = '7d' | '30d' | '120d' | '1y';

type StatsSnapshot = {
  photos: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

type MealWindow = 'breakfast' | 'lunch' | 'dinner';

const MEAL_WINDOW_LABELS: Record<MealWindow, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
};

const DAY_MS = 24 * 60 * 60 * 1000;

const STATS_RANGES: { key: StatsRangeKey; label: string; days: number }[] = [
  { key: '7d', label: '7D', days: 7 },
  { key: '30d', label: '30D', days: 30 },
  { key: '120d', label: '120D', days: 120 },
  { key: '1y', label: '1Y', days: 365 },
];

const getMealWindowForHour = (hour: number): MealWindow => {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  return 'dinner';
};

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
  const startOfWeek = new Date(local);
  startOfWeek.setDate(local.getDate() - dayOfWeek);
  return startOfWeek;
};

const getWeeklyRecapEntries = (createdAt?: string | null, maxWeeks = 4): WeeklyRecapEntry[] => {
  const now = new Date();
  const currentWeekStart = getStartOfWeek(now);

  if (!createdAt) {
    return [
      {
        label: 'Week 1',
        weekStart: formatDateKey(currentWeekStart),
      },
    ];
  }

  const createdDate = new Date(createdAt);
  if (Number.isNaN(createdDate.getTime())) {
    return [
      {
        label: 'Week 1',
        weekStart: formatDateKey(currentWeekStart),
      },
    ];
  }

  const createdWeekStart = getStartOfWeek(createdDate);
  const weeksElapsed = Math.max(
    1,
    Math.floor((currentWeekStart.getTime() - createdWeekStart.getTime()) / (DAY_MS * 7)) + 1
  );
  const weeksToShow = Math.min(maxWeeks, weeksElapsed);

  return Array.from({ length: weeksToShow }, (_, index) => {
    const weekStart = new Date(currentWeekStart);
    weekStart.setDate(currentWeekStart.getDate() - index * 7);
    const weekNumber = weeksElapsed - index;
    return {
      label: `Week ${weekNumber}`,
      weekStart: formatDateKey(weekStart),
    };
  });
};

const formatSignedValue = (value?: number | null, digits = 1) => {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '--';
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(digits)}`;
};

const getNextStepMessage = (
  goal: Goal | undefined,
  targetWeekly: number,
  todayProjection: number,
  mealWindowLabel: string
) => {
  const buffer = 0.2;
  const isMaintain = goal === 'maintain' || targetWeekly === 0;
  const isLose = goal === 'lose_weight' || targetWeekly < 0;
  const isGain = goal === 'gain_weight' || targetWeekly > 0;

  const delta = todayProjection - targetWeekly;
  const isOnTrack = isMaintain ? Math.abs(todayProjection) <= buffer : Math.abs(delta) <= buffer;

  if (isOnTrack) {
    return `On pace for ${targetWeekly > 0 ? '+' : ''}${targetWeekly.toFixed(1)} lbs/week. Keep your next ${mealWindowLabel.toLowerCase()} balanced.`;
  }

  if (isLose) {
    if (delta > 0) {
      return `Slightly above pace today. Keep your next ${mealWindowLabel.toLowerCase()} lighter.`;
    }
    return `Ahead of pace today. Add a small protein-forward snack if you're hungry.`;
  }

  if (isGain) {
    if (delta < 0) {
      return `Slightly below pace today. Add a protein-rich snack to close the gap.`;
    }
    return `Ahead of pace today. Keep portions steady for your next meal.`;
  }

  if (delta > 0) {
    return `Trending above maintenance. Keep your next ${mealWindowLabel.toLowerCase()} lighter.`;
  }
  return `Trending below maintenance. Add a small snack to stay even.`;
};

export default function TrendsScreen() {
  const { theme, appColors } = useTheme();
  const { user } = useUser();
  const navigation = useNavigation<NativeStackNavigationProp<TrendsStackParamList, 'TrendsMain'>>();
  const openUpgrade = useUpgradeNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const isPro = user?.tier === 'pro';
  const [trends, setTrends] = useState<TrendsData | null>(null);
  const [projection, setProjection] = useState<ProjectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiNextStep, setAiNextStep] = useState<NextStepData | null>(null);
  const [aiNextStepLoading, setAiNextStepLoading] = useState(false);
  const [weeklyRecaps, setWeeklyRecaps] = useState<WeeklyRecapSummary[]>([]);
  const [weeklyRecapsLoading, setWeeklyRecapsLoading] = useState(false);
  const [weeklyRecapsError, setWeeklyRecapsError] = useState<string | null>(null);
  const [statsRange, setStatsRange] = useState<StatsRangeKey>('7d');
  const [stats, setStats] = useState<StatsSnapshot | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  const fetchTrends = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getDashboard();
      if (response.success && response.dashboard?.trends) {
        setTrends(response.dashboard.trends);
        setProjection(response.dashboard.projection || null);
      } else {
        setTrends(null);
        setProjection(null);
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
      const weekEntries = getWeeklyRecapEntries(user?.created_at, 4);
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

  const fetchAiNextStep = useCallback(async () => {
    if (!isPro) return;
    try {
      setAiNextStepLoading(true);
      const response = await api.getNextStep();
      if (response.success && response.next_step) {
        setAiNextStep(response.next_step);
      }
    } catch (err: any) {
      console.error('AI next step fetch error:', err);
      // Silently fail - will use rule-based fallback
    } finally {
      setAiNextStepLoading(false);
    }
  }, [isPro]);

  useFocusEffect(
    useCallback(() => {
      fetchTrends();
      fetchWeeklyRecaps();
      fetchStats(statsRange);
    }, [fetchTrends, fetchWeeklyRecaps, fetchStats, statsRange])
  );

  useEffect(() => {
    if (isPro && trends) {
      fetchAiNextStep();
    }
  }, [isPro, trends, fetchAiNextStep]);

  const mealWindowLabel = MEAL_WINDOW_LABELS[getMealWindowForHour(new Date().getHours())];
  const weekRange = formatDateRange(trends?.week_start, trends?.week_end);
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayIndex = trends?.today_index ?? -1;
  const todayProjection =
    trends?.days?.[todayIndex]?.projected_change_lbs ?? trends?.target_weekly_change_lbs ?? 0;
  const graphData = useMemo(() => {
    return (trends?.days || []).map((day, index) => ({
      date: day.date,
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][index] || dayLabels[index]?.charAt(0) || '',
      value: day.projected_change_lbs,
    }));
  }, [trends?.days]);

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
    if (!isPro) {
      handleUpgrade();
      return;
    }
    setStatsRange(rangeKey);
  };

  const cardGradient = appColors.cardGradient;
  const targetWeekly = projection?.target_change_per_week_lbs ?? trends?.target_weekly_change_lbs;
  const projectedWeekly = projection?.projected_change_lbs ?? null;
  const statsSnapshot = stats || { photos: 0, calories: 0, protein: 0, carbs: 0, fat: 0 };
  const projectedWeeklyLabel = formatSignedValue(projectedWeekly);
  const targetWeeklyLabel = formatSignedValue(targetWeekly ?? null);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading trends...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="chart-line-variant" size={44} color="#13c8ec" />
          <Text variant="headlineSmall" style={[styles.headerTitle, { color: appColors.cardText }]}>
            Trends
          </Text>
          <Text variant="bodySmall" style={[styles.headerSubtitle, { color: appColors.textSoft }]}>
            Trends
          </Text>
        </LinearGradient>

        {error ? (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.errorCard}
          >
            <MaterialCommunityIcons name="alert-circle" size={28} color="#FF6B6B" />
            <Text variant="bodyMedium" style={[styles.errorText, { color: appColors.textMuted }]}>
              {error}
            </Text>
          </LinearGradient>
        ) : (
          <>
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
                  <MaterialCommunityIcons name="alert-circle" size={18} color="#FF6B6B" />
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

            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.progressCard}
            >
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
                  <Text variant="headlineSmall" style={[styles.progressMetricValue, { color: appColors.cardText }]}>
                    {projectedWeeklyLabel === '--' ? '--' : `${projectedWeeklyLabel} lbs`}
                  </Text>
                </View>
                <View style={[styles.progressDivider, { backgroundColor: appColors.cardItem }]} />
                <View style={styles.progressMetric}>
                  <Text variant="labelSmall" style={[styles.progressMetricLabel, { color: appColors.textMuted }]}>
                    TARGET
                  </Text>
                  <Text variant="headlineSmall" style={[styles.progressMetricValue, { color: appColors.cardText }]}>
                    {targetWeeklyLabel === '--' ? '--' : `${targetWeeklyLabel} lbs`}
                  </Text>
                </View>
              </View>
            </LinearGradient>

            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.summaryCard}
            >
              <View style={styles.summaryRow}>
                <Text variant="labelSmall" style={[styles.summaryLabel, { color: appColors.textSoft }]}>
                  WEEKLY GOAL
                </Text>
                <Text variant="titleMedium" style={[styles.summaryValue, { color: appColors.cardText }]}>
                  {trends ? `${trends.target_weekly_change_lbs > 0 ? '+' : ''}${trends.target_weekly_change_lbs.toFixed(1)} lbs` : '--'}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text variant="labelSmall" style={[styles.summaryLabel, { color: appColors.textSoft }]}>
                  TODAY'S PACE
                </Text>
                <Text variant="titleMedium" style={[styles.summaryValue, { color: appColors.cardText }]}>
                  {trends ? `${todayProjection > 0 ? '+' : ''}${todayProjection.toFixed(1)} lbs` : '--'}
                </Text>
              </View>
            </LinearGradient>

            {trends?.days?.length ? (
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.stripCard}
              >
                <Text variant="labelSmall" style={[styles.stripTitle, { color: appColors.textSoft }]}>
                  QUICK VIEW
                </Text>
                <View style={styles.trendStrip}>
                  {trends.days.map((day, index) => {
                    const isToday = index === todayIndex;
                    const label = ['S', 'M', 'T', 'W', 'T', 'F', 'S'][index] || '';
                    const value = day.projected_change_lbs;
                    return (
                      <View
                        key={`strip-${day.date}-${index}`}
                        style={[
                          styles.trendCell,
                          { backgroundColor: appColors.cardItem },
                          isToday ? styles.trendCellActive : null,
                        ]}
                      >
                        <Text variant="labelSmall" style={[styles.trendDayLabel, { color: appColors.textSoft }]}>
                          {label}
                        </Text>
                        <Text variant="bodySmall" style={[styles.trendDayValue, { color: appColors.cardText }]}>
                          {value > 0 ? '+' : ''}
                          {value.toFixed(1)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </LinearGradient>
            ) : null}

            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.graphCard}
            >
              <View style={styles.graphHeader}>
                <Text variant="titleMedium" style={[styles.graphTitle, { color: appColors.cardText }]}>
                  Daily Pace
                </Text>
                <Text variant="bodySmall" style={[styles.graphSubtitle, { color: appColors.textSoft }]}>
                  Hold to see daily details
                </Text>
              </View>

              {graphData.length ? (
                <View style={styles.graphContainer}>
                  <InteractiveLineGraph
                    data={graphData}
                    width={SCREEN_WIDTH - 80}
                    height={240}
                    todayIndex={todayIndex}
                    showYAxisTicks
                    axisLabelX="Day"
                    axisLabelY="Projected lbs"
                  />
                </View>
              ) : (
                <Text variant="bodySmall" style={[styles.emptyText, { color: appColors.textSoft }]}>
                  Log meals to populate your daily pace.
                </Text>
              )}
            </LinearGradient>

            <View style={styles.sectionHeader}>
              <Text variant="titleMedium" style={[styles.sectionTitle, { color: appColors.cardText }]}>
                Stats
              </Text>
              <View style={[styles.statsToggle, { backgroundColor: appColors.cardItem }]}>
                {STATS_RANGES.map((range) => {
                  const isActive = statsRange === range.key;
                  return (
                    <TouchableOpacity
                      key={range.key}
                      activeOpacity={0.8}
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
                      <Text
                        variant="labelSmall"
                        style={[
                          styles.statsToggleText,
                          { color: isActive ? appColors.text : appColors.textMuted },
                        ]}
                      >
                        {range.label}
                      </Text>
                    </TouchableOpacity>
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
              {statsLoading ? (
                <View style={styles.statsLoading}>
                  <ActivityIndicator size={20} color={appColors.textSoft} />
                  <Text variant="bodySmall" style={[styles.statsLoadingText, { color: appColors.textMuted }]}>
                    Loading stats...
                  </Text>
                </View>
              ) : statsError ? (
                <Text variant="bodySmall" style={[styles.statsErrorText, { color: appColors.textMuted }]}>
                  {statsError}
                </Text>
              ) : (
                <View style={styles.statsGrid}>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: appColors.textMuted }]}>
                      Pics taken
                    </Text>
                    <Text variant="titleMedium" style={[styles.statsItemValue, { color: appColors.cardText }]}>
                      {statsSnapshot.photos}
                    </Text>
                  </View>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: appColors.textMuted }]}>
                      Calories
                    </Text>
                    <Text variant="titleMedium" style={[styles.statsItemValue, { color: appColors.cardText }]}>
                      {statsSnapshot.calories}
                    </Text>
                  </View>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: appColors.textMuted }]}>
                      Protein
                    </Text>
                    <Text variant="titleMedium" style={[styles.statsItemValue, { color: appColors.cardText }]}>
                      {statsSnapshot.protein}g
                    </Text>
                  </View>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: appColors.textMuted }]}>
                      Fats
                    </Text>
                    <Text variant="titleMedium" style={[styles.statsItemValue, { color: appColors.cardText }]}>
                      {statsSnapshot.fat}g
                    </Text>
                  </View>
                  <View style={[styles.statsItem, { backgroundColor: appColors.cardItem }]}>
                    <Text variant="labelSmall" style={[styles.statsItemLabel, { color: appColors.textMuted }]}>
                      Carbs
                    </Text>
                    <Text variant="titleMedium" style={[styles.statsItemValue, { color: appColors.cardText }]}>
                      {statsSnapshot.carbs}g
                    </Text>
                  </View>
                </View>
              )}
            </LinearGradient>

            {isPro ? (
              <LinearGradient
                colors={['#1E3A5F', '#2A4A6F']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.nextStepCard}
              >
                <View style={styles.nextStepHeader}>
                  <MaterialCommunityIcons name="lightbulb-on-outline" size={20} color="#64B5F6" />
                  <Text variant="labelMedium" style={[styles.nextStepBadge, { color: theme.colors.primary }]}>
                    {aiNextStep ? 'AI NEXT STEP' : 'NEXT STEP'}
                  </Text>
                  {aiNextStepLoading && (
                    <ActivityIndicator size={14} color="#64B5F6" style={{ marginLeft: 8 }} />
                  )}
                </View>
                <Text variant="bodyMedium" style={[styles.nextStepText, { color: appColors.cardText }]}>
                  {aiNextStep?.emoji ? `${aiNextStep.emoji} ` : ''}
                  {aiNextStep?.message
                    ? aiNextStep.message
                    : trends?.today_meals_count
                      ? getNextStepMessage(user?.profile?.goal, trends.target_weekly_change_lbs, todayProjection, mealWindowLabel)
                      : 'Log your first meal today to unlock a focused next step.'}
                </Text>
              </LinearGradient>
            ) : (
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.lockedCard}
              >
                <View style={styles.lockedHeader}>
                  <MaterialCommunityIcons name="lock" size={20} color={appColors.textMuted} />
                  <Text variant="labelMedium" style={[styles.lockedTitle, { color: appColors.textMuted }]}>
                    Pro Next Step
                  </Text>
                </View>
                <Text variant="bodyMedium" style={[styles.lockedText, { color: appColors.textSoft }]}>
                  Upgrade to unlock a daily next step based on your meals logged.
                </Text>
                <Button
                  mode="contained"
                  onPress={handleUpgrade}
                  style={styles.lockedButton}
                  buttonColor={appColors.surface}
                  textColor={appColors.text}
                >
                  Upgrade
                </Button>
              </LinearGradient>
            )}
          </>
        )}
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
    gap: 20,
  },
  headerCard: {
    padding: 28,
    borderRadius: 20,
    alignItems: 'flex-start',
    gap: 6,
  },
  headerTitle: {
    fontWeight: '700',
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
  graphCard: {
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  graphHeader: {
    gap: 4,
  },
  graphTitle: {
    fontWeight: '700',
  },
  graphContainer: {
    alignItems: 'center',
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
  statsCard: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  statsLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  nextStepCard: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  nextStepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nextStepBadge: {
    fontWeight: '700',
  },
  nextStepText: {
    lineHeight: 20,
  },
  lockedCard: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  lockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockedTitle: {
    fontWeight: '700',
  },
  lockedText: {
    lineHeight: 20,
  },
  lockedButton: {
    alignSelf: 'flex-start',
    borderRadius: 8,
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
  trendDayValue: {
    fontWeight: '600',
  },
});
