import React, { useCallback, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Surface, Button, ProgressBar, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { RATE_LIMITS } from '../../config/constants';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';

type DashboardData = {
  projected_weight_change: number;
  avg_daily_calories: number;
  avg_daily_protein: number;
  avg_daily_fat: number;
  days_tracked: number;
  current_weight: number;
  target_calories: number;
  target_protein: number;
};

export default function HomeScreen() {
  const { user, usage, refreshUsage } = useUser();
  const { theme, isDark } = useTheme();
  const isFree = user?.tier === 'free';
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const hasFetchedRef = useRef(false);
  const [selectedDateIndex, setSelectedDateIndex] = useState(2); // "Today" is index 2

  // Generate date options for the selector
  const getDateOptions = () => {
    const options = [];
    const today = new Date();
    for (let i = -2; i <= 2; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      let label = '';
      if (i === 0) {
        label = 'Today';
      } else if (i === -1) {
        label = 'Yesterday';
      } else if (i === 1) {
        label = 'Tomorrow';
      } else {
        label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
      options.push({ label, date });
    }
    return options;
  };

  const dateOptions = getDateOptions();

  const fetchDashboard = useCallback(async () => {
    const showLoading = !hasFetchedRef.current;
    if (showLoading) {
      setLoading(true);
    }

    try {
      const response = await api.getDashboard();
      if (response.success && response.dashboard) {
        const d = response.dashboard;
        setDashboardData({
          projected_weight_change: d.projection?.projected_change_lbs || 0,
          avg_daily_calories: d.weekly?.days_logged
            ? Math.round(d.weekly.calories_logged / d.weekly.days_logged)
            : 0,
          avg_daily_protein: d.today?.protein_g || 0,
          avg_daily_fat: d.today?.fat_g || 0,
          days_tracked: d.weekly?.days_logged || 0,
          current_weight: d.projection?.current_weight_kg
            ? Math.round(d.projection.current_weight_kg * 2.205)
            : 0,
          target_calories: d.program?.daily_calories || d.today?.target_calories || 2000,
          target_protein: d.program?.daily_protein_g || 150,
        });
      }
      await refreshUsage();
    } catch (err) {
      const status = (err as any)?.response?.status;
      const data = (err as any)?.response?.data;
      const headers = (err as any)?.response?.headers;
      console.error(
        'Dashboard fetch error:',
        status,
        data || err,
        headers?.['x-amzn-requestid'] || headers?.['x-amzn-request-id'] || headers?.['x-amzn-errortype']
      );
    } finally {
      if (showLoading) {
        setLoading(false);
        hasFetchedRef.current = true;
      }
    }
  }, [refreshUsage]);

  useFocusEffect(
    useCallback(() => {
      fetchDashboard();
    }, [fetchDashboard])
  );

  const isLosingWeight = user?.profile?.goal === 'lose_weight';

  const getWeekDateRange = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const start = new Date(now);
    start.setDate(now.getDate() - dayOfWeek);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `Week of ${formatDate(start)}-${formatDate(end)}`;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading dashboard...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleUpgrade = async () => {
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  const data = dashboardData || {
    projected_weight_change: 0,
    avg_daily_calories: 0,
    avg_daily_protein: 0,
    avg_daily_fat: 0,
    days_tracked: 0,
    current_weight: user?.profile?.weight_kg ? Math.round(user.profile.weight_kg * 2.205) : 0,
    target_calories: 2000,
    target_protein: 150,
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text variant="headlineSmall" style={[styles.greeting, { color: theme.colors.onBackground }]}>
            Welcome back!
          </Text>
          <Text variant="bodyMedium" style={[styles.date, { color: theme.colors.onSurfaceVariant }]}>
            {getWeekDateRange()}
          </Text>
        </View>

        {/* Date Selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateSelectorContainer}
        >
          {dateOptions.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.dateChip,
                selectedDateIndex === index
                  ? { backgroundColor: theme.colors.primary }
                  : { backgroundColor: isDark ? theme.colors.surfaceVariant : theme.colors.surface },
              ]}
              onPress={() => setSelectedDateIndex(index)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.dateChipText,
                  selectedDateIndex === index
                    ? { color: isDark ? '#101f22' : '#000000', fontWeight: 'bold' }
                    : { color: theme.colors.onSurfaceVariant },
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Main Projection Card */}
        <Surface style={[styles.projectionCard, { backgroundColor: theme.colors.primary }]} elevation={3}>
          <Text variant="labelLarge" style={styles.projectionLabel}>
            Projected Weight Change This Week
          </Text>
          <View style={styles.projectionValueContainer}>
            <Text variant="displayMedium" style={styles.projectionValue}>
              {data.projected_weight_change > 0 ? '+' : ''}
              {data.projected_weight_change.toFixed(1)}
            </Text>
            <Text variant="titleLarge" style={styles.projectionUnit}>lbs</Text>
          </View>
          <Text variant="bodyMedium" style={styles.projectionStatus}>
            {data.days_tracked === 0
              ? 'Start logging meals to see projections!'
              : isLosingWeight
              ? data.projected_weight_change < 0
                ? 'On track to meet your goal!'
                : 'Slightly off track this week'
              : data.projected_weight_change > 0
              ? 'On track to meet your goal!'
              : 'Slightly off track this week'}
          </Text>
        </Surface>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <Surface style={[styles.statCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
            <Text variant="headlineMedium" style={[styles.statValue, { color: theme.colors.onSurface }]}>
              {data.avg_daily_calories || '-'}
            </Text>
            <Text variant="bodySmall" style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
              Avg Calories
            </Text>
            <ProgressBar
              progress={data.target_calories ? data.avg_daily_calories / data.target_calories : 0}
              color={theme.colors.primary}
              style={styles.progressBar}
            />
          </Surface>

          <Surface style={[styles.statCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
            <Text variant="headlineMedium" style={[styles.statValue, { color: theme.colors.onSurface }]}>
              {data.avg_daily_protein ? `${data.avg_daily_protein}g` : '-'}
            </Text>
            <Text variant="bodySmall" style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
              Avg Protein
            </Text>
            <ProgressBar
              progress={data.target_protein ? data.avg_daily_protein / data.target_protein : 0}
              color={theme.colors.secondary}
              style={styles.progressBar}
            />
          </Surface>

          <Surface style={[styles.statCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
            <Text variant="headlineMedium" style={[styles.statValue, { color: theme.colors.onSurface }]}>
              {data.avg_daily_fat ? `${data.avg_daily_fat}g` : '-'}
            </Text>
            <Text variant="bodySmall" style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
              Avg Fat
            </Text>
            <ProgressBar
              progress={data.avg_daily_fat / 65}
              color={theme.colors.tertiary}
              style={styles.progressBar}
            />
          </Surface>

          <Surface style={[styles.statCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
            <Text variant="headlineMedium" style={[styles.statValue, { color: theme.colors.onSurface }]}>
              {data.days_tracked}/7
            </Text>
            <Text variant="bodySmall" style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
              Days Tracked
            </Text>
            <ProgressBar
              progress={data.days_tracked / 7}
              color="#9C27B0"
              style={styles.progressBar}
            />
          </Surface>
        </View>

        {/* Usage Limits (Free tier) */}
        {isFree && (
          <Surface style={[styles.usageCard, { backgroundColor: theme.colors.surfaceVariant }]} elevation={1}>
            <Text variant="titleMedium" style={[styles.usageTitle, { color: theme.colors.tertiary }]}>
              Free Trial Usage
            </Text>
            <View style={styles.usageItem}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>Photo uploads</Text>
              <Text variant="bodyMedium" style={[styles.usageValue, { color: theme.colors.tertiary }]}>
                {usage.photos_this_week}/{RATE_LIMITS.free.photos_per_week} this week
              </Text>
            </View>
            <View style={styles.usageItem}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>AI chat messages</Text>
              <Text variant="bodyMedium" style={[styles.usageValue, { color: theme.colors.tertiary }]}>
                {usage.chat_today}/{RATE_LIMITS.free.chat_per_day} today
              </Text>
            </View>
            <Button
              mode="contained"
              onPress={handleUpgrade}
              style={styles.upgradeButton}
              buttonColor={theme.colors.tertiary}
            >
              Upgrade to Pro
            </Button>
          </Surface>
        )}

        {/* Quick Actions */}
        <Surface style={[styles.actionsCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleMedium" style={[styles.actionsTitle, { color: theme.colors.onSurface }]}>
            Quick Actions
          </Text>
          <View style={styles.actionsGrid}>
            <Button
              mode="contained-tonal"
              icon="camera"
              style={styles.actionButton}
              contentStyle={styles.actionButtonContent}
            >
              Log Meal
            </Button>
            <Button
              mode="contained-tonal"
              icon="robot"
              style={styles.actionButton}
              contentStyle={styles.actionButtonContent}
            >
              Ask AI
            </Button>
          </View>
        </Surface>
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
    padding: 16,
  },
  header: {
    marginBottom: 16,
  },
  greeting: {
    fontWeight: 'bold',
  },
  date: {
    marginTop: 4,
  },
  dateSelectorContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
    marginBottom: 8,
  },
  dateChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 50,
  },
  dateChipText: {
    fontSize: 13,
  },
  projectionCard: {
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  projectionLabel: {
    color: 'rgba(255,255,255,0.9)',
  },
  projectionValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginVertical: 8,
  },
  projectionValue: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  projectionUnit: {
    color: 'rgba(255,255,255,0.9)',
    marginLeft: 4,
  },
  projectionStatus: {
    color: 'rgba(255,255,255,0.9)',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    width: '47%',
    padding: 16,
    borderRadius: 12,
  },
  statValue: {
    fontWeight: 'bold',
  },
  statLabel: {
    marginTop: 4,
  },
  progressBar: {
    marginTop: 8,
    height: 4,
    borderRadius: 2,
  },
  usageCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  usageTitle: {
    marginBottom: 12,
  },
  usageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  usageValue: {
    fontWeight: '600',
  },
  upgradeButton: {
    marginTop: 12,
  },
  actionsCard: {
    padding: 16,
    borderRadius: 12,
  },
  actionsTitle: {
    marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
  actionButtonContent: {
    paddingVertical: 8,
  },
});
