import React, { useCallback, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Surface, Button, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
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
  target_fat: number;
};

export default function HomeScreen() {
  const { user, refreshUsage } = useUser();
  const { theme, isDark } = useTheme();
  const isFree = user?.tier === 'free';
  const navigation = useNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const hasFetchedRef = useRef(false);

  const fetchDashboard = useCallback(async () => {
    const showLoading = !hasFetchedRef.current;
    if (showLoading) setLoading(true);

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
          target_fat: 70,
        });
      }
      await refreshUsage();
    } catch (err) {
      console.error('Dashboard fetch error:', err);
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
    const formatDate = (d: Date) =>
      d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${formatDate(start)}-${formatDate(end).split(' ')[1]}`;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text
            variant="bodyLarge"
            style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}
          >
            Loading dashboard...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const data = dashboardData || {
    projected_weight_change: 0,
    avg_daily_calories: 0,
    avg_daily_protein: 0,
    avg_daily_fat: 0,
    days_tracked: 0,
    current_weight: user?.profile?.weight_kg ? Math.round(user.profile.weight_kg * 2.205) : 0,
    target_calories: 2000,
    target_protein: 150,
    target_fat: 70,
  };

  const isOnTrack =
    isLosingWeight
      ? data.projected_weight_change < 0
      : data.projected_weight_change > 0;

  const handleUpgrade = async () => {
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  const trackColor = isOnTrack ? '#4CAF50' : '#FF6B6B';

  const renderMacroBar = (
    label: string,
    current: number,
    target: number,
    color: string
  ) => {
    const progress = target > 0 ? Math.min(current / target, 1) : 0;
    return (
      <View style={styles.macroRow}>
        <View style={styles.macroLabelRow}>
          <Text variant="bodyMedium" style={styles.macroLabel}>
            {label}
          </Text>
          <Text variant="bodySmall" style={styles.macroValue}>
            {current}/{target}
          </Text>
        </View>
        <View style={styles.macroTrack}>
          <View style={[styles.macroBar, { width: `${progress * 100}%`, backgroundColor: color }]} />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
        {/* Header */}
        <View style={styles.header}>
          <Text variant="headlineMedium" style={[styles.pageTitle, { color: theme.colors.onBackground }]}>
            Dashboard
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Profile' as never)}>
            <MaterialCommunityIcons name="cog" size={24} color={theme.colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        {/* Hero Metric - Focal Point */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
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
            <Text variant="displayLarge" style={styles.heroValue}>
              {data.projected_weight_change > 0 ? '+' : ''}
              {data.projected_weight_change.toFixed(1)}
            </Text>
            <Text variant="titleMedium" style={styles.heroUnit}> lbs</Text>
          </View>

          <Text variant="bodyMedium" style={styles.heroLabel}>
            Projected Weekly Change
          </Text>

          <View style={styles.heroFooter}>
            <Text variant="labelSmall" style={styles.heroFooterLabel}>
              TIMELINE
            </Text>
            <Text variant="bodySmall" style={styles.heroFooterValue}>
              This week · {getWeekDateRange()}
            </Text>
          </View>
        </LinearGradient>

        {/* Macro Control Panel */}
        <View style={styles.sectionHeader}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            Daily Targets
          </Text>
        </View>

        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.macroCard}
        >
          {renderMacroBar('Calories', data.avg_daily_calories, data.target_calories, '#FF6B35')}
          {renderMacroBar('Protein', data.avg_daily_protein, data.target_protein, '#13c8ec')}
          {renderMacroBar('Fat', data.avg_daily_fat, data.target_fat, '#FFC107')}
        </LinearGradient>

        {/* Secondary Cards */}
        <View style={styles.secondaryGrid}>
          {/* Consistency Card - Minimal 7-day strip */}
          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.consistencyCard}
          >
            <MaterialCommunityIcons name="calendar-check" size={18} color="#E8EEF2" />
            <Text variant="labelMedium" style={styles.secondaryLabel}>
              Consistency
            </Text>
            <Text variant="headlineMedium" style={styles.secondaryValue}>
              {data.days_tracked}
              <Text variant="bodyMedium" style={styles.secondarySub}>/7</Text>
            </Text>
            <View style={styles.dayStrip}>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <View
                  key={day}
                  style={[
                    styles.dayBar,
                    day <= data.days_tracked
                      ? { backgroundColor: '#13c8ec' }
                      : { backgroundColor: '#37474F' },
                  ]}
                />
              ))}
            </View>
          </LinearGradient>

          {/* AI Tip Card - with accent border */}
          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.tipCard}
          >
            <View style={styles.tipAccent} />
            <View style={styles.tipHeader}>
              <MaterialCommunityIcons
                name={data.days_tracked > 0 ? 'lightbulb-outline' : 'lock-outline'}
                size={16}
                color="#13c8ec"
              />
              <Text variant="labelSmall" style={styles.tipBadge}>
                AI TIP
              </Text>
            </View>
            <Text variant="bodyMedium" style={styles.tipText}>
              {data.days_tracked > 0
                ? "You're slightly under on protein. A Greek yogurt snack would bridge the gap perfectly."
                : 'Log meals for a day to unlock tips. We tailor insights once we have data.'}
            </Text>
          </LinearGradient>
        </View>

        {/* Upgrade Card (Free Tier) */}
        {isFree && (
          <LinearGradient
            colors={['#1A1A1A', '#212121']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.upgradeCard}
          >
            <MaterialCommunityIcons name="lock" size={24} color="#E8EEF2" />
            <View style={styles.upgradeText}>
              <Text variant="titleMedium" style={{ color: '#FFFFFF' }}>
                Unlock Advanced Trends
              </Text>
              <Text variant="bodySmall" style={{ color: '#B0BEC5' }}>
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  pageTitle: {
    fontWeight: 'bold',
  },

  // Hero Card - Focal Point
  heroCard: {
    padding: 24,
    borderRadius: 20,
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
    fontWeight: '600',
    fontSize: 12,
  },
  heroMetric: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  heroValue: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    fontSize: 56,
    lineHeight: 64,
  },
  heroUnit: {
    color: '#B0BEC5',
    fontWeight: '500',
  },
  heroLabel: {
    color: '#B0BEC5',
    marginBottom: 20,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroFooterLabel: {
    color: '#78909C',
    fontWeight: '700',
    letterSpacing: 1,
  },
  heroFooterValue: {
    color: '#B0BEC5',
    fontWeight: '500',
  },

  // Section Header
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
  },

  // Macro Control Panel
  macroCard: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 32,
    gap: 16,
  },
  macroRow: {
    gap: 8,
  },
  macroLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  macroLabel: {
    color: '#E8EEF2',
    fontWeight: '500',
  },
  macroValue: {
    color: '#B0BEC5',
    fontSize: 13,
  },
  macroTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#37474F',
    overflow: 'hidden',
  },
  macroBar: {
    height: '100%',
    borderRadius: 3,
  },

  // Secondary Cards
  secondaryGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  consistencyCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    gap: 8,
  },
  secondaryLabel: {
    color: '#90A4AE',
    marginTop: 4,
  },
  secondaryValue: {
    color: '#E8EEF2',
    fontWeight: 'bold',
  },
  secondarySub: {
    color: '#78909C',
  },
  dayStrip: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 8,
  },
  dayBar: {
    flex: 1,
    height: 28,
    borderRadius: 3,
  },

  // AI Tip Card
  tipCard: {
    flex: 1.2,
    padding: 16,
    borderRadius: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  tipAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: '#13c8ec',
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  tipBadge: {
    color: '#13c8ec',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  tipText: {
    color: '#B0BEC5',
    lineHeight: 20,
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
    color: '#212121',
    fontWeight: '700',
  },
});
