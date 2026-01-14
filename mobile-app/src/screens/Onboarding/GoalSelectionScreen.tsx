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
import { Goal } from '../../context/UserContext';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type GoalSelectionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'GoalSelection'>;
};

const goals: { id: Goal | 'other'; title: string }[] = [
  { id: 'lose_weight', title: 'Lose weight' },
  { id: 'maintain', title: 'Eat healthier' },
  { id: 'gain_weight', title: 'Gain weight' },
  { id: 'gain_weight', title: 'Build muscle' },
  { id: 'maintain', title: 'Something else' },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface OptionButtonProps {
  title: string;
  isSelected: boolean;
  onPress: () => void;
  onboardingColors: ReturnType<typeof getOnboardingColors>;
}

function OptionButton({ title, isSelected, onPress, onboardingColors }: OptionButtonProps) {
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
      <Text
        style={[
          styles.optionTitle,
          { color: onboardingColors.text },
          isSelected && { color: '#FFFFFF' },
        ]}
      >
        {title}
      </Text>
    </AnimatedPressable>
  );
}

export default function GoalSelectionScreen({ navigation }: GoalSelectionScreenProps) {
  const { data, setField, setMultipleFields } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const parentNavigation = navigation.getParent();
  const canGoBack = navigation.getState().index > 0 || parentNavigation?.canGoBack();

  const isFormValid = selectedIndex !== null;

  const buttonScale = useSharedValue(1);

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handleBack = () => {
    if (navigation.getState().index > 0) {
      navigation.goBack();
      return;
    }
    parentNavigation?.canGoBack() && parentNavigation.goBack();
  };

  const handleContinue = () => {
    if (selectedIndex === null) return;

    const selected = goals[selectedIndex];

    if (selected.id === 'maintain') {
      setMultipleFields({
        goal: 'maintain',
        intensity: 'medium',
      });
    } else {
      setField('goal', selected.id as Goal);
    }

    navigation.navigate('Sex');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={1}
        totalSteps={19}
        onBack={handleBack}
        showBackButton={canGoBack}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            What's your main goal?
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {goals.map((goal, index) => (
            <OptionButton
              key={index}
              title={goal.title}
              isSelected={selectedIndex === index}
              onPress={() => setSelectedIndex(index)}
              onboardingColors={onboardingColors}
            />
          ))}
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
    marginBottom: 32,
  },
  title: {
    fontWeight: '700',
  },
  optionsContainer: {
    gap: 12,
  },
  optionCard: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 2,
  },
  optionTitle: {
    fontSize: 17,
    fontWeight: '600',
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
