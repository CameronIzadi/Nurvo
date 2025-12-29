import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, LayoutAnimation, Platform, UIManager, Dimensions } from 'react-native';
import { Text, Button, ActivityIndicator, Snackbar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Localization from 'expo-localization';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import InteractiveLineGraph from '../../components/InteractiveLineGraph';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { MACRO_META, MacroMeta } from '../../utils/macros';
import { MainTabParamList } from '../../navigation/MainTabNavigator';

const SCREEN_WIDTH = Dimensions.get('window').width;

type MealTargets = {
  breakfast: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
  lunch: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
  dinner: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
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
  current: number;
  target: number;
  cardText: string;
  cardTextMuted: string;
};

const MacroBar = React.memo(function MacroBar({
  macro,
  current,
  target,
  cardText,
  cardTextMuted,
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
        <Text variant="bodySmall" style={[styles.macroValue, { color: cardTextMuted }]}>
          {current}/{target}
        </Text>
      </View>
      <View style={[styles.macroTrack, { backgroundColor: macro.track }]}>
        <LinearGradient
          colors={macro.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.macroBar, { width: `${progress * 100}%` }]}
        />
      </View>
    </View>
  );
});

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function HomeScreen() {
  const { user } = useUser();
  const { theme, isDark, appColors } = useTheme();
  const isFree = user?.tier === 'free';
  const isPro = user?.tier === 'pro';
  const navigation = useNavigation();
  const route = useRoute<RouteProp<MainTabParamList, 'Home'>>();
  const openUpgrade = useUpgradeNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showMealTargets, setShowMealTargets] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hasFetchedRef = useRef(false);
  const cardGradient = appColors.cardGradientStrong;
  const upgradeGradient = appColors.cardGradient;
  const cardText = appColors.cardText;
  const cardTextMuted = appColors.cardTextMuted;
  const cardTextSoft = appColors.textSoft;
  const cardTextFaint = appColors.textFaint;
  const cardDivider = appColors.divider;
  const cardItemBackground = appColors.cardItem;
  const cardItemBackgroundAlt = appColors.cardItemAlt;
  const inactiveDayColor = isDark ? '#37474F' : appColors.surfaceAlt;
  const upgradeTitleColor = appColors.cardText;
  const upgradeSubtitleColor = appColors.cardTextMuted;
  const tipBadgeColor = isDark ? '#13c8ec' : appColors.cardText;
  const locale = Localization.getLocales?.()?.[0]?.languageTag || Localization.locale || 'en-US';
  const shortDateFormatter = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
  const weekdayFormatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });

  const fetchDashboard = useCallback(async () => {
    const showLoading = !hasFetchedRef.current;
    if (showLoading) setLoading(true);

    try {
      const response = await api.getDashboard();
      if (response.success && response.dashboard) {
        const d = response.dashboard;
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
        });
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

  useFocusEffect(
    useCallback(() => {
      fetchDashboard();
    }, [fetchDashboard])
  );

  useEffect(() => {
    const toast = route.params?.toast;
    if (toast) {
      setToastMessage(toast);
      setToastVisible(true);
      navigation.setParams({ toast: undefined } as never);
    }
  }, [navigation, route.params?.toast]);

  const isLosingWeight = user?.profile?.goal === 'lose_weight';
  const getWeekDateRange = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const start = new Date(now);
    start.setDate(now.getDate() - dayOfWeek);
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
  };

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

  const trackColor = isOnTrack ? '#4CAF50' : '#FF6B6B';
  const mealWindow = data.meal_window || getMealWindowForHour(new Date().getHours());
  const mealWindowLabel = MEAL_WINDOW_LABELS[mealWindow];
  const currentMealTargets = data.targets?.meals?.[mealWindow] || null;

  const trendDays = data.trends?.days || [];
  const trendRange = formatDateRange(data.trends?.week_start, data.trends?.week_end);
  const weeklyRecap = data.weekly_recap;
  const weeklyRecapRange = formatDateRange(weeklyRecap?.week_start, weeklyRecap?.week_end);
  const targetWeeklyChange = data.trends?.target_weekly_change_lbs ?? 0;
  const todayProjection =
    data.trends?.days?.[data.trends?.today_index ?? 0]?.projected_change_lbs ?? null;

  const graphData = trendDays.map((day) => {
    const dateObj = new Date(`${day.date}T00:00:00`);
    const dayName = weekdayFormatter.format(dateObj);
    return {
      date: day.date,
      label: dayName,
      value: day.projected_change_lbs,
    };
  });

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]}>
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

  const renderUpNextItem = (macro: MacroMeta, value: string) => (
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
      <Text variant="titleMedium" style={[styles.upNextValue, { color: cardText }]}>
        {value}
      </Text>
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
      'Profile' as never,
      { screen: 'WeeklyRecap', params: { weekStart: weeklyRecap?.week_start } } as never
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.container,
        { backgroundColor: appColors.background },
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
          colors={cardGradient}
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
            <Text variant="displayLarge" style={[styles.heroValue, { color: cardText }]}>
              {data.projected_weight_change > 0 ? '+' : ''}
              {data.projected_weight_change.toFixed(1)}
            </Text>
            <Text variant="titleMedium" style={[styles.heroUnit, { color: cardTextMuted }]}>
              {' '}
              lbs
            </Text>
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
        </LinearGradient>

        {/* Macro Control Panel */}
        <View style={styles.sectionHeader}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            Daily Targets
          </Text>
        </View>

        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.macroCard}
        >
          <MacroBar
            macro={MACRO_META.calories}
            current={data.avg_daily_calories}
            target={data.target_calories}
            cardText={cardText}
            cardTextMuted={cardTextMuted}
          />
          <MacroBar
            macro={MACRO_META.protein}
            current={data.avg_daily_protein}
            target={data.target_protein}
            cardText={cardText}
            cardTextMuted={cardTextMuted}
          />
          <MacroBar
            macro={MACRO_META.fat}
            current={data.avg_daily_fat}
            target={data.target_fat}
            cardText={cardText}
            cardTextMuted={cardTextMuted}
          />
        </LinearGradient>

        {/* Secondary Cards */}
        <View style={styles.secondaryGrid}>
          {/* Consistency Card - Minimal 7-day strip */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.consistencyCard}
          >
            <MaterialCommunityIcons name="calendar-check" size={18} color={cardText} />
            <Text variant="labelMedium" style={[styles.secondaryLabel, { color: cardTextSoft }]}>
              Consistency
            </Text>
            <Text variant="headlineMedium" style={[styles.secondaryValue, { color: cardText }]}>
              {data.days_tracked}
              <Text variant="bodyMedium" style={[styles.secondarySub, { color: cardTextFaint }]}>
                /7
              </Text>
            </Text>
            <View style={styles.dayStrip}>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <View
                  key={day}
                  style={[
                    styles.dayBar,
                    day <= data.days_tracked
                      ? { backgroundColor: '#13c8ec' }
                      : { backgroundColor: inactiveDayColor },
                  ]}
                />
              ))}
            </View>
          </LinearGradient>

          {/* AI Tip Card - with accent border */}
          <LinearGradient
            colors={cardGradient}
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
              <Text variant="labelSmall" style={[styles.tipBadge, { color: tipBadgeColor }]}>
                AI TIP
              </Text>
            </View>
            <Text variant="bodyMedium" style={[styles.tipText, { color: cardTextMuted }]}>
              {data.days_tracked > 0
                ? "You're slightly under on protein. A Greek yogurt snack would bridge the gap perfectly."
                : 'Log meals for a day to unlock tips. We tailor insights once we have data.'}
            </Text>
          </LinearGradient>
        </View>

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
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.upNextCard}
          >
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
                {renderUpNextItem(MACRO_META.calories, `${currentMealTargets.calories}`)}
                {renderUpNextItem(MACRO_META.protein, `${currentMealTargets.protein_g}g`)}
                {renderUpNextItem(MACRO_META.carbs, `${currentMealTargets.carbs_g}g`)}
                {renderUpNextItem(MACRO_META.fat, `${currentMealTargets.fat_g}g`)}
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
          </LinearGradient>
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
              <View>
                <Text variant="titleMedium" style={[styles.recapTitle, { color: cardText }]}>
                  Weekly Recap
                </Text>
                <Text variant="labelSmall" style={[styles.recapSubtitle, { color: cardTextSoft }]}>
                  {weeklyRecapRange ? `Week of ${weeklyRecapRange}` : 'Last week'}
                </Text>
              </View>
              <MaterialCommunityIcons
                name={isPro ? 'chevron-right' : 'lock'}
                size={22}
                color={cardTextMuted}
              />
            </View>
              <Text variant="bodySmall" style={[styles.recapHint, { color: cardTextMuted }]}>
                {isPro
                  ? 'Tap to view your AI recap and weekly highlights.'
                  : 'Upgrade to Pro to unlock your weekly AI recap.'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        <TouchableOpacity activeOpacity={0.9} onPress={handleOpenTrends}>
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.trendCard}
          >
            <View style={styles.trendHeaderRow}>
              <View>
                <Text variant="titleMedium" style={[styles.trendTitle, { color: cardText }]}>
                  Trends
                </Text>
                <Text variant="labelSmall" style={[styles.trendSubtitle, { color: cardTextSoft }]}>
                  {trendRange ? `Week of ${trendRange}` : 'This week'}
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={cardTextMuted} />
            </View>

            {graphData.length > 0 ? (
              <>
                <View style={styles.trendSummaryRow}>
                  <Text variant="bodySmall" style={[styles.trendSummaryLabel, { color: cardTextMuted }]}>
                    Goal {targetWeeklyChange > 0 ? '+' : ''}
                    {targetWeeklyChange.toFixed(1)} lbs/wk
                  </Text>
                  {todayProjection != null && (
                    <Text variant="bodySmall" style={[styles.trendSummaryValue, { color: cardTextMuted }]}>
                      Today {todayProjection > 0 ? '+' : ''}
                      {todayProjection.toFixed(1)} lbs
                    </Text>
                  )}
                </View>
                <View style={styles.graphContainer}>
                  <InteractiveLineGraph
                    data={graphData}
                    width={SCREEN_WIDTH - 80}
                    height={190}
                    todayIndex={data.trends?.today_index}
                  />
                </View>
                <Text variant="labelSmall" style={[styles.graphHint, { color: cardTextFaint }]}>
                  Hold to see daily details
                </Text>
              </>
            ) : (
              <Text variant="bodySmall" style={[styles.trendEmptyText, { color: cardTextMuted }]}>
                Log meals to start tracking your daily pace.
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
      <Snackbar
        visible={toastVisible}
        onDismiss={() => setToastVisible(false)}
        duration={3000}
        style={styles.toast}
      >
        {toastMessage || ''}
      </Snackbar>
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

  // Up Next
  upNextCard: {
    borderRadius: 20,
    padding: 20,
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
    color: '#E8EEF2',
    fontWeight: '700',
  },
  upNextSubtitle: {
    color: '#90A4AE',
    marginTop: 2,
  },
  upNextGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  upNextItem: {
    flexBasis: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  upNextLabel: {
    color: '#90A4AE',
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
    color: '#E8EEF2',
    fontWeight: '600',
  },
  upNextEmptyText: {
    color: '#B0BEC5',
  },
  upNextDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  upNextFullGrid: {
    gap: 10,
  },
  upNextFullItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
  },
  upNextFullTitle: {
    color: '#B0BEC5',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  upNextFullValue: {
    color: '#E8EEF2',
  },

  recapCard: {
    borderRadius: 20,
    padding: 20,
    gap: 10,
    marginBottom: 24,
  },
  recapHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recapTitle: {
    color: '#E8EEF2',
    fontWeight: '700',
  },
  recapSubtitle: {
    color: '#90A4AE',
    marginTop: 2,
  },
  recapHint: {
    color: '#B0BEC5',
  },

  trendCard: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
    marginBottom: 16,
  },
  trendHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendTitle: {
    color: '#E8EEF2',
    fontWeight: '700',
  },
  trendSubtitle: {
    color: '#90A4AE',
    marginTop: 2,
  },
  trendSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendSummaryLabel: {
    color: '#B0BEC5',
  },
  trendSummaryValue: {
    color: '#B0BEC5',
  },
  graphContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  graphHint: {
    color: '#78909C',
    textAlign: 'center',
    marginTop: 4,
  },
  trendEmptyText: {
    color: '#B0BEC5',
  },
});
