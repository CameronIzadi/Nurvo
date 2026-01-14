import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { Intensity } from '../../context/UserContext';
import { useOnboarding } from '../../context/OnboardingContext';
import { INTENSITY_LEVELS } from '../../config/constants';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type IntensitySelectionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'IntensitySelection'>;
};

const intensities: { id: Intensity; title: string }[] = [
  { id: 'low', title: 'Relaxed pace' },
  { id: 'medium', title: 'Steady pace' },
  { id: 'high', title: 'Aggressive pace' },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface OptionButtonProps {
  title: string;
  subtitle: string;
  isSelected: boolean;
  onPress: () => void;
  onboardingColors: ReturnType<typeof getOnboardingColors>;
}

function OptionButton({ title, subtitle, isSelected, onPress, onboardingColors }: OptionButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  return (
    <AnimatedPressable
      style={[
        styles.optionCard,
        { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
        isSelected && { backgroundColor: onboardingColors.accent, borderColor: onboardingColors.accent },
        animatedStyle,
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <View style={styles.optionContent}>
        <Text
          style={[
            styles.optionTitle,
            { color: onboardingColors.text },
            isSelected && { color: '#FFFFFF' },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            styles.weightChange,
            { color: onboardingColors.textMuted },
            isSelected && { color: 'rgba(255, 255, 255, 0.8)' },
          ]}
        >
          {subtitle}
        </Text>
      </View>
    </AnimatedPressable>
  );
}

export default function IntensitySelectionScreen({ navigation }: IntensitySelectionScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedIntensity, setSelectedIntensity] = useState<Intensity | null>(data.intensity);
  const isLosing = data.goal === 'lose_weight';

  const isFormValid = selectedIntensity !== null;

  const buttonScale = useSharedValue(1);

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    if (!selectedIntensity) return;
    setField('intensity', selectedIntensity);
    navigation.navigate('MedicalConditions');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={11}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            How fast do you want to reach your goal?
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {intensities.map((intensity) => {
            const intensityData = INTENSITY_LEVELS[intensity.id];
            const weightChange = isLosing
              ? `-${intensityData.weight_change_per_week}`
              : `+${intensityData.weight_change_per_week}`;

            return (
              <OptionButton
                key={intensity.id}
                title={intensity.title}
                subtitle={`${weightChange} lbs/week`}
                isSelected={selectedIntensity === intensity.id}
                onPress={() => setSelectedIntensity(intensity.id)}
                onboardingColors={onboardingColors}
              />
            );
          })}
        </View>

        <View style={styles.spacer} />

        <AnimatedPressable
          style={[
            styles.continueButton,
            { backgroundColor: onboardingColors.buttonDisabled },
            isFormValid && { backgroundColor: onboardingColors.buttonEnabled },
            buttonAnimatedStyle,
          ]}
          onPress={handleContinue}
          disabled={!isFormValid}
          onPressIn={() => {
            if (isFormValid) buttonScale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
          }}
          onPressOut={() => {
            buttonScale.value = withSpring(1, { damping: 15, stiffness: 400 });
          }}
        >
          <Text
            style={[
              styles.continueButtonText,
              { color: onboardingColors.buttonTextDisabled },
              isFormValid && { color: onboardingColors.buttonTextEnabled },
            ]}
          >
            Next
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
  header: {
    marginBottom: 40,
  },
  title: {
    fontWeight: '700',
  },
  optionsContainer: {
    gap: 16,
  },
  optionCard: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 2,
  },
  optionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  weightChange: {
    fontSize: 15,
    fontWeight: '500',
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
