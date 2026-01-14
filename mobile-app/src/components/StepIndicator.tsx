import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getOnboardingColors } from '../config/onboardingTheme';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  onBack?: () => void;
  showBackButton?: boolean;
}

export default function StepIndicator({
  currentStep,
  totalSteps,
  onBack,
  showBackButton = true,
}: StepIndicatorProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const progress = currentStep / totalSteps;

  return (
    <View style={styles.container}>
      {showBackButton && onBack ? (
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={onboardingColors.text} />
        </TouchableOpacity>
      ) : (
        <View style={styles.backButton} />
      )}

      <View style={styles.progressContainer}>
        <View style={[styles.track, { backgroundColor: onboardingColors.border }]}>
          <View
            style={[
              styles.fill,
              { width: `${progress * 100}%`, backgroundColor: onboardingColors.buttonEnabled },
            ]}
          />
        </View>
      </View>

      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  progressContainer: {
    flex: 1,
    maxWidth: '60%',
    marginHorizontal: 12,
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  spacer: {
    width: 40,
  },
});
