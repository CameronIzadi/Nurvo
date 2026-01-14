import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { getOnboardingColors } from '../../config/onboardingTheme';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PlanOption = 'monthly' | 'annual';

interface Benefit {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  description: string;
}

const BENEFITS: Benefit[] = [
  {
    icon: 'camera-burst',
    title: 'Unlimited Meal Scans',
    description: 'Snap any meal for instant nutrition analysis',
  },
  {
    icon: 'silverware-fork-knife',
    title: 'Restaurant Recommendations',
    description: 'Find meals that match your goals nearby',
  },
  {
    icon: 'chart-timeline-variant',
    title: 'Detailed Analytics',
    description: 'Track trends and understand your progress',
  },
  {
    icon: 'head-lightbulb',
    title: 'Weekly AI Insights',
    description: 'Personalized reports to keep you on track',
  },
];

type UpgradeToProScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'UpgradeToPro'>;
};

export default function UpgradeToProScreen({ navigation }: UpgradeToProScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const insets = useSafeAreaInsets();
  const [selectedPlan, setSelectedPlan] = useState<PlanOption>('annual');

  const buttonScale = useSharedValue(1);

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handleClose = () => {
    navigation.navigate('AuthMethod');
  };

  const handleUpgrade = async () => {
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('Paywall error:', error);
    }
    navigation.navigate('AuthMethod');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft} />
        <View style={styles.headerCenter}>
          <Text style={[styles.brandText, { color: onboardingColors.text }]}>Nurvo</Text>
          <View style={[styles.proBadge, { backgroundColor: onboardingColors.accent }]}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        </View>
        <Pressable
          onPress={handleClose}
          style={styles.closeButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons name="close" size={24} color={onboardingColors.textMuted} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={[styles.heroTitle, { color: onboardingColors.text }]}>
            Unlock your full potential
          </Text>
          <Text style={[styles.heroSubtitle, { color: onboardingColors.textMuted }]}>
            Get unlimited access to all Pro features
          </Text>
        </View>

        {/* Benefits List */}
        <View style={styles.benefitsContainer}>
          {BENEFITS.map((benefit, index) => (
            <View key={index} style={styles.benefitRow}>
              <View style={[styles.benefitIconContainer, { backgroundColor: onboardingColors.surface }]}>
                <MaterialCommunityIcons
                  name={benefit.icon}
                  size={24}
                  color={onboardingColors.accent}
                />
              </View>
              <View style={styles.benefitTextContainer}>
                <Text style={[styles.benefitTitle, { color: onboardingColors.text }]}>
                  {benefit.title}
                </Text>
                <Text style={[styles.benefitDescription, { color: onboardingColors.textMuted }]}>
                  {benefit.description}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Plan Selection */}
        <View style={styles.planSection}>
          <Pressable
            style={[
              styles.planCard,
              { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
              selectedPlan === 'annual' && { borderColor: onboardingColors.accent, borderWidth: 2 },
            ]}
            onPress={() => setSelectedPlan('annual')}
          >
            <View style={styles.planHeader}>
              <View style={styles.planTitleRow}>
                <Text style={[styles.planTitle, { color: onboardingColors.text }]}>Annual</Text>
                <View style={[styles.saveBadge, { backgroundColor: onboardingColors.accent + '20' }]}>
                  <Text style={[styles.saveBadgeText, { color: onboardingColors.accent }]}>Save 45%</Text>
                </View>
              </View>
              <MaterialCommunityIcons
                name={selectedPlan === 'annual' ? 'radiobox-marked' : 'radiobox-blank'}
                size={24}
                color={selectedPlan === 'annual' ? onboardingColors.accent : onboardingColors.textMuted}
              />
            </View>
            <Text style={[styles.planPrice, { color: onboardingColors.text }]}>
              $99.99<Text style={[styles.planPeriod, { color: onboardingColors.textMuted }]}>/year</Text>
            </Text>
            <Text style={[styles.planSubtext, { color: onboardingColors.textMuted }]}>
              7-day free trial • Then $8.33/month
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.planCard,
              { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
              selectedPlan === 'monthly' && { borderColor: onboardingColors.accent, borderWidth: 2 },
            ]}
            onPress={() => setSelectedPlan('monthly')}
          >
            <View style={styles.planHeader}>
              <Text style={[styles.planTitle, { color: onboardingColors.text }]}>Monthly</Text>
              <MaterialCommunityIcons
                name={selectedPlan === 'monthly' ? 'radiobox-marked' : 'radiobox-blank'}
                size={24}
                color={selectedPlan === 'monthly' ? onboardingColors.accent : onboardingColors.textMuted}
              />
            </View>
            <Text style={[styles.planPrice, { color: onboardingColors.text }]}>
              $14.99<Text style={[styles.planPeriod, { color: onboardingColors.textMuted }]}>/month</Text>
            </Text>
            <Text style={[styles.planSubtext, { color: onboardingColors.textMuted }]}>
              7-day free trial • Cancel anytime
            </Text>
          </Pressable>
        </View>

        <View style={styles.spacer} />
      </ScrollView>

      {/* Bottom CTA */}
      <View style={[styles.bottomContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <AnimatedPressable
          style={[
            styles.upgradeButton,
            { backgroundColor: onboardingColors.buttonEnabled },
            buttonAnimatedStyle,
          ]}
          onPress={handleUpgrade}
          onPressIn={() => {
            buttonScale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
          }}
          onPressOut={() => {
            buttonScale.value = withSpring(1, { damping: 15, stiffness: 400 });
          }}
        >
          <Text style={[styles.upgradeButtonText, { color: onboardingColors.buttonTextEnabled }]}>
            Start Free Trial
          </Text>
        </AnimatedPressable>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerLeft: {
    width: 40,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    fontSize: 24,
    fontWeight: '700',
    fontFamily: 'Outfit_700Bold',
  },
  proBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  proBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#FFFFFF',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 32,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    fontFamily: 'Outfit_700Bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  benefitsContainer: {
    gap: 16,
    marginBottom: 32,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  benefitIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  benefitTextContainer: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  benefitDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  planSection: {
    gap: 12,
  },
  planCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  planTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  planTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  saveBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  saveBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  planPrice: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  planPeriod: {
    fontSize: 16,
    fontWeight: '400',
  },
  planSubtext: {
    fontSize: 14,
  },
  spacer: {
    flex: 1,
    minHeight: 16,
  },
  bottomContainer: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  upgradeButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  upgradeButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
