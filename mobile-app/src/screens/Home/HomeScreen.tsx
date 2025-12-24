import React, { useCallback, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Surface, Button, ProgressBar, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useUser } from '../../context/UserContext';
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
  const isFree = user?.tier === 'free';
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const hasFetchedRef = useRef(false);

  const fetchDashboard = useCallback(async () => {
    const showLoading = !hasFetchedRef.current;
    if (showLoading) {
      setLoading(true);
    }

    try {
      const response = await api.getDashboard();
      if (response.success && response.dashboard) {
        const d = response.dashboard;
        // Transform backend response to frontend format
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
      // Also refresh usage stats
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

  // Get current week date range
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
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text variant="bodyLarge" style={styles.loadingText}>Loading dashboard...</Text>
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

  // Default values if no data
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
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text variant="headlineSmall" style={styles.greeting}>
            Welcome back! 👋
          </Text>
          <Text variant="bodyMedium" style={styles.date}>
            {getWeekDateRange()}
          </Text>
        </View>

        {/* Main Projection Card */}
        <Surface style={styles.projectionCard} elevation={3}>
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
              ? '📝 Start logging meals to see projections!'
              : isLosingWeight
              ? data.projected_weight_change < 0
                ? '✅ On track to meet your goal!'
                : '⚠️ Slightly off track this week'
              : data.projected_weight_change > 0
              ? '✅ On track to meet your goal!'
              : '⚠️ Slightly off track this week'}
          </Text>
        </Surface>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <Surface style={styles.statCard} elevation={1}>
            <Text variant="headlineMedium" style={styles.statValue}>
              {data.avg_daily_calories || '-'}
            </Text>
            <Text variant="bodySmall" style={styles.statLabel}>Avg Calories</Text>
            <ProgressBar
              progress={data.target_calories ? data.avg_daily_calories / data.target_calories : 0}
              color="#4CAF50"
              style={styles.progressBar}
            />
          </Surface>

          <Surface style={styles.statCard} elevation={1}>
            <Text variant="headlineMedium" style={styles.statValue}>
              {data.avg_daily_protein ? `${data.avg_daily_protein}g` : '-'}
            </Text>
            <Text variant="bodySmall" style={styles.statLabel}>Avg Protein</Text>
            <ProgressBar
              progress={data.target_protein ? data.avg_daily_protein / data.target_protein : 0}
              color="#2196F3"
              style={styles.progressBar}
            />
          </Surface>

          <Surface style={styles.statCard} elevation={1}>
            <Text variant="headlineMedium" style={styles.statValue}>
              {data.avg_daily_fat ? `${data.avg_daily_fat}g` : '-'}
            </Text>
            <Text variant="bodySmall" style={styles.statLabel}>Avg Fat</Text>
            <ProgressBar
              progress={data.avg_daily_fat / 65}
              color="#FF9800"
              style={styles.progressBar}
            />
          </Surface>

          <Surface style={styles.statCard} elevation={1}>
            <Text variant="headlineMedium" style={styles.statValue}>
              {data.days_tracked}/7
            </Text>
            <Text variant="bodySmall" style={styles.statLabel}>Days Tracked</Text>
            <ProgressBar
              progress={data.days_tracked / 7}
              color="#9C27B0"
              style={styles.progressBar}
            />
          </Surface>
        </View>

        {/* Usage Limits (Free tier) */}
        {isFree && (
          <Surface style={styles.usageCard} elevation={1}>
            <Text variant="titleMedium" style={styles.usageTitle}>
              Free Trial Usage
            </Text>
            <View style={styles.usageItem}>
              <Text variant="bodyMedium">Photo uploads</Text>
              <Text variant="bodyMedium" style={styles.usageValue}>
                {usage.photos_this_week}/{RATE_LIMITS.free.photos_per_week} this week
              </Text>
            </View>
            <View style={styles.usageItem}>
              <Text variant="bodyMedium">AI chat messages</Text>
              <Text variant="bodyMedium" style={styles.usageValue}>
                {usage.chat_today}/{RATE_LIMITS.free.chat_per_day} today
              </Text>
            </View>
            <Button mode="contained" onPress={handleUpgrade} style={styles.upgradeButton}>
              Upgrade to Pro
            </Button>
          </Surface>
        )}

        {/* Quick Actions */}
        <Surface style={styles.actionsCard} elevation={1}>
          <Text variant="titleMedium" style={styles.actionsTitle}>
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
              icon="chat"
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
    backgroundColor: '#FAFAFA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#757575',
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    marginBottom: 16,
  },
  greeting: {
    color: '#212121',
    fontWeight: 'bold',
  },
  date: {
    color: '#757575',
    marginTop: 4,
  },
  projectionCard: {
    padding: 24,
    borderRadius: 20,
    backgroundColor: '#4CAF50',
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
    backgroundColor: '#FFFFFF',
  },
  statValue: {
    color: '#212121',
    fontWeight: 'bold',
  },
  statLabel: {
    color: '#757575',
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
    backgroundColor: '#FFF3E0',
    marginBottom: 16,
  },
  usageTitle: {
    color: '#E65100',
    marginBottom: 12,
  },
  usageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  usageValue: {
    color: '#E65100',
    fontWeight: '600',
  },
  upgradeButton: {
    marginTop: 12,
    backgroundColor: '#E65100',
  },
  actionsCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  actionsTitle: {
    color: '#212121',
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
