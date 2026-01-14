import React from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

// Import SVGs
import Apple from '../../../assets/splash-icons/apple.svg';
import Broccoli from '../../../assets/splash-icons/broccoli.svg';
import Snackbar from '../../../assets/splash-icons/snackbar.svg';
import Donut from '../../../assets/splash-icons/donut.svg';
import Sushi from '../../../assets/splash-icons/sushi.svg';

type FeaturesScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Features'>;
};

const benefits = [
  {
    icon: 'camera',
    text: 'Snap your meals and get instant nutrition insights',
  },
  {
    icon: 'chart-line',
    text: 'Receive personalized weekly progress reports',
  },
  {
    icon: 'silverware-fork-knife',
    text: 'Discover restaurants with meals that match your goals',
  },
  {
    icon: 'trending-up',
    text: 'Track your journey with detailed metrics and trends',
  },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function FeaturesScreen({ navigation }: FeaturesScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);

  const buttonScale = useSharedValue(1);

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    navigation.navigate('Birthday');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={5}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Angled food icons row */}
        <View style={styles.foodIconsRow}>
          <View style={[styles.foodIconWrapper, { transform: [{ rotate: '-12deg' }], marginTop: 20 }]}>
            <View style={styles.iconCrop}>
              <Apple width={180} height={180} />
            </View>
          </View>
          <View style={[styles.foodIconWrapper, { transform: [{ rotate: '8deg' }], marginTop: 45 }]}>
            <View style={styles.iconCrop}>
              <Broccoli width={180} height={180} />
            </View>
          </View>
          <View style={[styles.foodIconWrapper, { transform: [{ rotate: '-5deg' }], marginTop: 5 }]}>
            <View style={styles.iconCrop}>
              <Snackbar width={180} height={180} />
            </View>
          </View>
          <View style={[styles.foodIconWrapper, { transform: [{ rotate: '10deg' }], marginTop: 35 }]}>
            <View style={styles.iconCrop}>
              <Donut width={180} height={180} />
            </View>
          </View>
          <View style={[styles.foodIconWrapper, { transform: [{ rotate: '-8deg' }], marginTop: 10 }]}>
            <View style={styles.iconCrop}>
              <Sushi width={180} height={180} />
            </View>
          </View>
        </View>

        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Nurvo can help you with this!
          </Text>
        </View>

        <View style={styles.benefitsContainer}>
          {benefits.map((benefit, index) => (
            <View key={index} style={styles.benefitRow}>
              <View style={[styles.iconContainer, { backgroundColor: onboardingColors.surface }]}>
                <MaterialCommunityIcons
                  name={benefit.icon as any}
                  size={24}
                  color={onboardingColors.accent}
                />
              </View>
              <Text style={[styles.benefitText, { color: onboardingColors.text }]}>
                {benefit.text}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.spacer} />

        <AnimatedPressable
          style={[
            styles.continueButton,
            { backgroundColor: onboardingColors.buttonEnabled },
            buttonAnimatedStyle,
          ]}
          onPress={handleContinue}
          onPressIn={() => {
            buttonScale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
          }}
          onPressOut={() => {
            buttonScale.value = withSpring(1, { damping: 15, stiffness: 400 });
          }}
        >
          <Text style={[styles.continueButtonText, { color: onboardingColors.buttonTextEnabled }]}>
            Continue
          </Text>
        </AnimatedPressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  foodIconsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginBottom: 16,
    marginHorizontal: -24,
  },
  foodIconWrapper: {
    marginHorizontal: -8,
  },
  iconCrop: {
    width: 120,
    height: 120,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
  },
  benefitsContainer: {
    gap: 20,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  benefitText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  spacer: {
    flex: 1,
    minHeight: 24,
  },
  continueButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
