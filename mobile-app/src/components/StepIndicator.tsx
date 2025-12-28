import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { getOnboardingColors } from '../config/onboardingTheme';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export default function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const progress = currentStep / totalSteps;

  return (
    <View style={styles.container}>
      <View style={[styles.track, { backgroundColor: onboardingColors.border }]}>
        <View
          style={[
            styles.fill,
            { width: `${progress * 100}%`, backgroundColor: onboardingColors.buttonEnabled },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});
