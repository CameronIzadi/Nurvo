import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { Goal, useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import InteractiveLineGraph from '../../components/InteractiveLineGraph';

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

type MealWindow = 'breakfast' | 'lunch' | 'dinner';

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

const formatDateRange = (startKey?: string, endKey?: string) => {
  if (!startKey || !endKey) return '';
  const startDate = new Date(`${startKey}T00:00:00`);
  const endDate = new Date(`${endKey}T00:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return '';
  const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${formatDate(startDate)}-${formatDate(endDate).split(' ')[1]}`;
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
  const { theme } = useTheme();
  const { user } = useUser();
  const isPro = user?.tier === 'pro';
  const [trends, setTrends] = useState<TrendsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiNextStep, setAiNextStep] = useState<NextStepData | null>(null);
  const [aiNextStepLoading, setAiNextStepLoading] = useState(false);

  const fetchTrends = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getDashboard();
      if (response.success && response.dashboard?.trends) {
        setTrends(response.dashboard.trends);
      } else {
        setTrends(null);
      }
    } catch (err: any) {
      console.error('Trends fetch error:', err);
      setError(err?.message || 'Unable to load trends.');
    } finally {
      setLoading(false);
    }
  }, []);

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
    }, [fetchTrends])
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
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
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
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="chart-line-variant" size={44} color="#13c8ec" />
          <Text variant="headlineSmall" style={styles.headerTitle}>
            Weekly Trends
          </Text>
          <Text variant="bodySmall" style={styles.headerSubtitle}>
            {weekRange ? `Week of ${weekRange}` : 'This week'}
          </Text>
        </LinearGradient>

        {error ? (
          <LinearGradient
            colors={['#2A3034', '#323B40']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.errorCard}
          >
            <MaterialCommunityIcons name="alert-circle" size={28} color="#FF6B6B" />
            <Text variant="bodyMedium" style={styles.errorText}>
              {error}
            </Text>
          </LinearGradient>
        ) : (
          <>
            <LinearGradient
              colors={['#263238', '#2C3942']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.summaryCard}
            >
              <View style={styles.summaryRow}>
                <Text variant="labelSmall" style={styles.summaryLabel}>
                  WEEKLY GOAL
                </Text>
                <Text variant="titleMedium" style={styles.summaryValue}>
                  {trends ? `${trends.target_weekly_change_lbs > 0 ? '+' : ''}${trends.target_weekly_change_lbs.toFixed(1)} lbs` : '--'}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text variant="labelSmall" style={styles.summaryLabel}>
                  TODAY'S PACE
                </Text>
                <Text variant="titleMedium" style={styles.summaryValue}>
                  {trends ? `${todayProjection > 0 ? '+' : ''}${todayProjection.toFixed(1)} lbs` : '--'}
                </Text>
              </View>
            </LinearGradient>

            {trends?.days?.length ? (
              <LinearGradient
                colors={['#263238', '#2C3942']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.stripCard}
              >
                <Text variant="labelSmall" style={styles.stripTitle}>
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
                        style={[styles.trendCell, isToday ? styles.trendCellActive : null]}
                      >
                        <Text variant="labelSmall" style={styles.trendDayLabel}>
                          {label}
                        </Text>
                        <Text variant="bodySmall" style={styles.trendDayValue}>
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
              colors={['#263238', '#2C3942']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.graphCard}
            >
              <View style={styles.graphHeader}>
                <Text variant="titleMedium" style={styles.graphTitle}>
                  Daily Pace
                </Text>
                <Text variant="bodySmall" style={styles.graphSubtitle}>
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
                <Text variant="bodySmall" style={styles.emptyText}>
                  Log meals to populate your daily pace.
                </Text>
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
                  <Text variant="labelMedium" style={styles.nextStepBadge}>
                    {aiNextStep ? 'AI NEXT STEP' : 'NEXT STEP'}
                  </Text>
                  {aiNextStepLoading && (
                    <ActivityIndicator size={14} color="#64B5F6" style={{ marginLeft: 8 }} />
                  )}
                </View>
                <Text variant="bodyMedium" style={styles.nextStepText}>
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
                colors={['#2A3034', '#323B40']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.lockedCard}
              >
                <View style={styles.lockedHeader}>
                  <MaterialCommunityIcons name="lock" size={20} color="#B0BEC5" />
                  <Text variant="labelMedium" style={styles.lockedTitle}>
                    Pro Next Step
                  </Text>
                </View>
                <Text variant="bodyMedium" style={styles.lockedText}>
                  Upgrade to unlock a daily next step based on your meals logged.
                </Text>
                <Button
                  mode="contained"
                  onPress={handleUpgrade}
                  style={styles.lockedButton}
                  buttonColor="#FFFFFF"
                  textColor="#1F2A30"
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
    paddingBottom: 32,
    gap: 20,
  },
  headerCard: {
    padding: 28,
    borderRadius: 20,
    alignItems: 'flex-start',
    gap: 6,
  },
  headerTitle: {
    color: '#E8EEF2',
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#90A4AE',
  },
  errorCard: {
    borderRadius: 18,
    padding: 20,
    gap: 12,
    alignItems: 'center',
  },
  errorText: {
    color: '#B0BEC5',
    textAlign: 'center',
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
    color: '#90A4AE',
    letterSpacing: 1,
  },
  summaryValue: {
    color: '#E8EEF2',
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
    color: '#E8EEF2',
    fontWeight: '700',
  },
  graphSubtitle: {
    color: '#90A4AE',
  },
  graphContainer: {
    alignItems: 'center',
  },
  emptyText: {
    color: '#90A4AE',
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
    color: '#64B5F6',
    fontWeight: '700',
  },
  nextStepText: {
    color: '#E8EEF2',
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
    color: '#B0BEC5',
    fontWeight: '700',
  },
  lockedText: {
    color: '#90A4AE',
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
    color: '#90A4AE',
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
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    gap: 4,
  },
  trendCellActive: {
    borderWidth: 1,
    borderColor: 'rgba(19, 200, 236, 0.6)',
  },
  trendDayLabel: {
    color: '#90A4AE',
  },
  trendDayValue: {
    color: '#E8EEF2',
    fontWeight: '600',
  },
});
