import React, { useCallback, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { useTheme, useAnimatedBackground } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { Card, DataValue, Skeleton, WeightGraph } from '../../components';
import type { WeightDataPoint } from '../../components/WeightGraph';
import { TrendsStackParamList } from '../../navigation/TrendsNavigator';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { colors } from '../../config/designSystem';

const SCREEN_WIDTH = Dimensions.get('window').width;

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

const DAY_MS = 24 * 60 * 60 * 1000;

const STATS_RANGES: { key: StatsRangeKey; label: string; days: number }[] = [
  { key: '7d', label: '7D', days: 7 },
  { key: '30d', label: '30D', days: 30 },
  { key: '120d', label: '120D', days: 120 },
  { key: '1y', label: '1Y', days: 365 },
];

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
  const { theme, appColors } = useTheme();
  const animatedBg = useAnimatedBackground();
  const { user } = useUser();
  const navigation = useNavigation<NativeStackNavigationProp<TrendsStackParamList, 'TrendsMain'>>();
  const openUpgrade = useUpgradeNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const isPro = user?.tier === 'pro';
  const [trends, setTrends] = useState<TrendsData | null>(null);
  const [projection, setProjection] = useState<ProjectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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

  useFocusEffect(
    useCallback(() => {
      fetchTrends();
      fetchWeeklyRecaps();
      fetchStats(statsRange);
    }, [fetchTrends, fetchWeeklyRecaps, fetchStats, statsRange])
  );

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayIndex = trends?.today_index ?? -1;
  // Calculate weight data for the new weight graph
  // Starting weight from profile (in lbs), then add cumulative changes
  const startingWeightLbs = user?.profile?.weight_kg ? user.profile.weight_kg * 2.205 : 0;
  const weightGraphData = useMemo((): WeightDataPoint[] => {
    if (!trends?.days || !startingWeightLbs) return [];

    // Calculate cumulative weight change for each day
    let cumulativeChange = 0;
    return trends.days.map((day, index) => {
      // Add each day's projected change to get cumulative
      cumulativeChange += day.projected_change_lbs;
      return {
        date: day.date,
        weight: startingWeightLbs + cumulativeChange,
        label: dayLabels[index] || '',
      };
    });
  }, [trends?.days, startingWeightLbs]);

  // Calculate current weight (starting + all changes up to today)
  const currentWeightLbs = useMemo(() => {
    if (!weightGraphData.length || todayIndex < 0) return startingWeightLbs;
    // Get weight at today's index (or last available)
    const effectiveIndex = Math.min(todayIndex, weightGraphData.length - 1);
    return weightGraphData[effectiveIndex]?.weight ?? startingWeightLbs;
  }, [weightGraphData, todayIndex, startingWeightLbs]);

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

  if (loading) {
    return (
      <Animated.View style={[styles.container, animatedBg]}>
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
          <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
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
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.container, animatedBg]}>
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
        {error ? (
          <Card variant="secondary" style={styles.errorCard}>
            <MaterialCommunityIcons name="alert-circle" size={28} color={appColors.error} />
            <Text variant="bodyMedium" style={[styles.errorText, { color: appColors.textMuted }]}>
              {error}
            </Text>
          </Card>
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

            {/* Weight Trend Graph - New Professional Design */}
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
              />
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
              )}
            </LinearGradient>

          </>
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
});
