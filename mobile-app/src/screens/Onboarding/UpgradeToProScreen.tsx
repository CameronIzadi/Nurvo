import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  LayoutChangeEvent,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { getOnboardingColors } from '../../config/onboardingTheme';
import { showRevenueCatPaywall } from '../../services/revenuecat';

type PlanOption = 'monthly' | 'annual';

export default function UpgradeToProScreen() {
  const { user, updateProfile } = useUser();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const onboardingColors = getOnboardingColors(theme);
  const insets = useSafeAreaInsets();
  const [plansExpanded, setPlansExpanded] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanOption>('annual');
  const [planListHeight, setPlanListHeight] = useState(0);
  const [bottomCardHeight, setBottomCardHeight] = useState(0);
  const expandAnim = useRef(new Animated.Value(0)).current;

  const proAccent = theme.colors.secondary;
  const proButtonText = '#FFFFFF';
  const heroGradient: [string, string] = theme.dark ? ['#5b5852', '#3c3a37'] : ['#E6E2DB', '#F7F5F0'];
  const cardBackground = theme.dark ? '#2B2B2F' : '#FFFFFF';

  const handleExit = async () => {
    if (!user?.has_completed_onboarding) {
      await updateProfile({ has_completed_onboarding: true });
      return;
    }
    if ('goBack' in navigation && navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleUpgrade = async () => {
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('Paywall error:', error);
    }
    if (!user?.has_completed_onboarding) {
      await updateProfile({ has_completed_onboarding: true });
      return;
    }
    if ('goBack' in navigation && navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const togglePlans = () => {
    const willExpand = !plansExpanded;
    setPlansExpanded(willExpand);
    Animated.spring(expandAnim, {
      toValue: willExpand ? 1 : 0,
      useNativeDriver: false,
      tension: 100,
      friction: 12,
    }).start();
  };

  const handlePlanListLayout = (event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    if (height && height !== planListHeight) {
      setPlanListHeight(height);
    }
  };

  // Derived animated values
  const planListAnimatedHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, planListHeight],
  });

  const trialLineOpacity = expandAnim.interpolate({
    inputRange: [0, 0.5],
    outputRange: [1, 0],
  });

  const trialLineHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  const planListOpacity = expandAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0.5, 1],
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <LinearGradient colors={heroGradient} style={styles.heroBackground}>
        <View style={styles.page}>
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingBottom: Math.max(bottomCardHeight, 220) + insets.bottom + 16,
              },
            ]}
          >
            <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <Text style={[styles.brandText, { color: onboardingColors.text }]}>Ophem</Text>
              <View style={[styles.proBadge, { backgroundColor: onboardingColors.text }]}>
                <Text style={[styles.proBadgeText, { color: onboardingColors.background }]}>PRO</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={handleExit}
              style={styles.closeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MaterialCommunityIcons name="close" size={24} color={onboardingColors.text} />
            </TouchableOpacity>
            </View>

            <View style={styles.heroArea}>
              <View style={styles.deviceStack}>
                <View style={[styles.phoneFrame, { backgroundColor: onboardingColors.surface }]}>
                  <View style={[styles.phoneHeader, { backgroundColor: onboardingColors.surfaceAlt }]} />
                  <View style={[styles.phoneCard, { backgroundColor: onboardingColors.surfaceAlt }]} />
                  <View style={[styles.phoneFooter, { backgroundColor: onboardingColors.surfaceAlt }]} />
                </View>
                <View style={[styles.watchCard, { backgroundColor: onboardingColors.surfaceAlt }]}>
                  <View style={[styles.watchDot, { backgroundColor: proAccent }]} />
                  <View style={[styles.watchLine, { backgroundColor: onboardingColors.border }]} />
                  <View style={[styles.watchLine, { backgroundColor: onboardingColors.border }]} />
                </View>
              </View>
            </View>

            <View style={[styles.topCard, { backgroundColor: cardBackground }]}>
              <View style={[styles.iconContainer, { backgroundColor: onboardingColors.surfaceAlt }]}>
                <MaterialCommunityIcons name="magic-staff" size={28} color={proAccent} />
              </View>
              <Text style={[styles.title, { color: onboardingColors.text }]}>
                AI-Generated{'\n'}Workout Plans
              </Text>
              <Text style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
                Workouts tailored specifically to you based on your past workouts, recovery, and fitness goals.
              </Text>
              <Text style={[styles.customizedText, { color: onboardingColors.textMuted }]}>
                Customized to your Goals
              </Text>
            </View>
          </ScrollView>

          <View
            style={[
              styles.bottomCardContainer,
              {
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
            onLayout={(event) => setBottomCardHeight(event.nativeEvent.layout.height)}
          >
            <View style={[styles.bottomCard, { backgroundColor: cardBackground }]}>
              {/* Trial line - fades out when expanded */}
              <Animated.View
                style={[
                  styles.trialLineWrapper,
                  {
                    opacity: trialLineOpacity,
                    height: trialLineHeight,
                  },
                ]}
              >
                <Text style={[styles.trialLine, { color: onboardingColors.textMuted }]}>
                  1 week free, then $99.99/yr ($8.33/mo)
                </Text>
              </Animated.View>

              {/* Plan list - expands when toggled */}
              <Animated.View
                style={[
                  styles.planListWrapper,
                  {
                    height: planListAnimatedHeight,
                    opacity: planListOpacity,
                  },
                ]}
              >
                <View style={styles.planListContent}>
                  {(['monthly', 'annual'] as PlanOption[]).map((plan) => {
                    const isSelected = selectedPlan === plan;
                    const title = plan === 'monthly' ? 'Monthly' : 'Annual';
                    const subtitle =
                      plan === 'monthly'
                        ? '1 week free, then $19.99/mo'
                        : '1 week free, then $99.99/yr ($8.33/mo)';

                    return (
                      <TouchableOpacity
                        key={plan}
                        style={[
                          styles.planOption,
                          { borderColor: onboardingColors.border, backgroundColor: onboardingColors.surface },
                          isSelected && styles.planOptionSelected,
                          isSelected && { borderColor: proAccent },
                        ]}
                        onPress={() => setSelectedPlan(plan)}
                        activeOpacity={0.8}
                      >
                        <MaterialCommunityIcons
                          name={isSelected ? 'check-circle' : 'checkbox-blank-circle-outline'}
                          size={20}
                          color={isSelected ? proAccent : onboardingColors.textMuted}
                        />
                        <View style={styles.planText}>
                          <Text style={[styles.planTitle, { color: onboardingColors.text }]}>{title}</Text>
                          <Text style={[styles.planSubtitle, { color: onboardingColors.textMuted }]}>{subtitle}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Animated.View>

              <TouchableOpacity
                style={[styles.upgradeButton, { backgroundColor: proAccent }]}
                onPress={handleUpgrade}
                activeOpacity={0.8}
              >
                <Text style={[styles.upgradeButtonText, { color: proButtonText }]}>
                  Start Free Trial
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.allPlansButton} onPress={togglePlans} activeOpacity={0.7}>
                <Text style={[styles.allPlansText, { color: onboardingColors.textMuted }]}>
                  {plansExpanded ? 'Hide plans' : 'All plans'}
                </Text>
              </TouchableOpacity>

              {/* Hidden measurement view */}
              <View style={styles.planMeasure} pointerEvents="none" onLayout={handlePlanListLayout}>
                <View style={styles.planListContent}>
                  {(['monthly', 'annual'] as PlanOption[]).map((plan) => {
                    const title = plan === 'monthly' ? 'Monthly' : 'Annual';
                    const subtitle =
                      plan === 'monthly'
                        ? '1 week free, then $19.99/mo'
                        : '1 week free, then $99.99/yr ($8.33/mo)';

                    return (
                      <View
                        key={`measure-${plan}`}
                        style={[
                          styles.planOption,
                          { borderColor: onboardingColors.border, backgroundColor: onboardingColors.surface },
                        ]}
                      >
                        <MaterialCommunityIcons name="checkbox-blank-circle-outline" size={20} color="transparent" />
                        <View style={styles.planText}>
                          <Text style={[styles.planTitle, { color: onboardingColors.text }]}>{title}</Text>
                          <Text style={[styles.planSubtitle, { color: onboardingColors.textMuted }]}>{subtitle}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heroBackground: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    fontSize: 18,
    fontWeight: '700',
    fontStyle: 'italic',
  },
  proBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  heroArea: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    alignItems: 'center',
  },
  deviceStack: {
    width: '100%',
    maxWidth: 280,
    height: 220,
    justifyContent: 'center',
  },
  phoneFrame: {
    width: '70%',
    aspectRatio: 0.55,
    borderRadius: 28,
    padding: 12,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
  },
  phoneHeader: {
    height: 18,
    borderRadius: 9,
    marginBottom: 12,
  },
  phoneCard: {
    flex: 1,
    borderRadius: 16,
    marginBottom: 12,
  },
  phoneFooter: {
    height: 38,
    borderRadius: 12,
  },
  watchCard: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 90,
    height: 120,
    borderRadius: 20,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    justifyContent: 'center',
    gap: 8,
  },
  watchDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  watchLine: {
    height: 6,
    borderRadius: 3,
  },
  topCard: {
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    marginHorizontal: 12,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    alignSelf: 'center',
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 20,
  },
  customizedText: {
    textAlign: 'center',
    marginTop: 8,
    fontSize: 12,
  },
  bottomCard: {
    borderRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 8,
  },
  bottomCardContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
  },
  trialLineWrapper: {
    overflow: 'hidden',
    marginBottom: 4,
  },
  trialLine: {
    textAlign: 'center',
    fontSize: 13,
  },
  planListWrapper: {
    overflow: 'hidden',
  },
  planListContent: {
    gap: 10,
    paddingBottom: 4,
  },
  upgradeButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  upgradeButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  allPlansButton: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 4,
  },
  allPlansText: {
    fontSize: 14,
    fontWeight: '500',
  },
  planOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  planOptionSelected: {
    borderWidth: 2,
  },
  planText: {
    flex: 1,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  planSubtitle: {
    fontSize: 13,
  },
  planMeasure: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: -9999,
    opacity: 0,
  },
});
