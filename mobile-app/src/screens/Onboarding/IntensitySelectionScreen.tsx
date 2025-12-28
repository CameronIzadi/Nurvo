import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text, Surface, RadioButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Intensity } from '../../context/UserContext';
import { INTENSITY_LEVELS } from '../../config/constants';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getOnboardingColors } from '../../config/onboardingTheme';

type IntensitySelectionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'IntensitySelection'>;
};

const intensities: { id: Intensity; title: string; description: string; difficulty: number; recommended?: boolean }[] = [
  {
    id: 'low',
    title: 'Relaxed',
    description: 'Steady & sustainable. Eat more freely while making slow progress.',
    difficulty: 1,
  },
  {
    id: 'medium',
    title: 'Balanced',
    description: 'Best of both worlds. Moderate restrictions with steady weight loss.',
    difficulty: 2,
    recommended: true,
  },
  {
    id: 'high',
    title: 'Intense',
    description: 'Aggressive pace. Strict caloric deficit for rapid transformation.',
    difficulty: 3,
  },
];

export default function IntensitySelectionScreen({ navigation }: IntensitySelectionScreenProps) {
  const { user, updateProfile } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedIntensity, setSelectedIntensity] = useState<Intensity>('medium');
  const isLosing = user?.profile?.goal === 'lose_weight';
  const isGaining = user?.profile?.goal === 'gain_weight';
  const canGoBack = navigation.canGoBack();

  const isFormValid = selectedIntensity !== null;

  const handleContinue = async () => {
    const intensityData = INTENSITY_LEVELS[selectedIntensity];
    await updateProfile({
      intensity: selectedIntensity,
      target_weight_change_per_week: intensityData.weight_change_per_week,
    });
    navigation.navigate('PersonalInfo');
  };

  const renderDifficultyBars = (level: number) => {
    return (
      <View style={styles.difficultyContainer}>
        <Text variant="labelSmall" style={[styles.difficultyLabel, { color: onboardingColors.textMuted }]}>
          DIFFICULTY
        </Text>
        <View style={styles.difficultyBars}>
          {[1, 2, 3].map((bar) => (
            <View
              key={bar}
              style={[
                styles.difficultyBar,
                { backgroundColor: onboardingColors.border },
                bar <= level && { backgroundColor: onboardingColors.accent },
              ]}
            />
          ))}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            if (canGoBack) {
              navigation.goBack();
            }
          }}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={onboardingColors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <StepIndicator currentStep={3} totalSteps={7} />

        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Choose your pace.
          </Text>
          <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
            Select an intensity level. Higher intensity means faster results but stricter adherence.
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {intensities.map((intensity) => {
            const intensityData = INTENSITY_LEVELS[intensity.id];
            return (
              <TouchableOpacity
                key={intensity.id}
                onPress={() => setSelectedIntensity(intensity.id)}
                activeOpacity={0.8}
              >
                <Surface
                  style={[
                    styles.optionCard,
                    { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                    selectedIntensity === intensity.id && { borderColor: onboardingColors.accent },
                  ]}
                  elevation={0}
                >
                  {intensity.recommended && (
                    <View style={[styles.recommendedBadge, { backgroundColor: onboardingColors.accent }]}>
                      <Text style={styles.recommendedText}>AI RECOMMENDED</Text>
                    </View>
                  )}

                  <View style={styles.cardContent}>
                    <View style={styles.headerRow}>
                      <Text variant="titleLarge" style={[styles.optionTitle, { color: onboardingColors.text }]}>
                        {intensity.title}
                      </Text>
                      <RadioButton
                        value={intensity.id}
                        status={selectedIntensity === intensity.id ? 'checked' : 'unchecked'}
                        onPress={() => setSelectedIntensity(intensity.id)}
                        color={selectedIntensity === intensity.id ? onboardingColors.accent : onboardingColors.textMuted}
                      />
                    </View>

                    <Text variant="bodyMedium" style={[styles.optionDescription, { color: onboardingColors.textMuted }]}>
                      {intensity.description}
                    </Text>

                    <View style={styles.weightChangeRow}>
                      <Text variant="labelSmall" style={[styles.weightChangeLabel, { color: onboardingColors.textMuted }]}>
                        {isLosing ? 'Lose' : isGaining ? 'Gain' : 'Change'}:
                      </Text>
                      <Text variant="titleSmall" style={[styles.weightChangeValue, { color: onboardingColors.text }]}>
                        {intensityData.weight_change_per_week} lbs/week
                      </Text>
                    </View>

                    {renderDifficultyBars(intensity.difficulty)}
                  </View>
                </Surface>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[
            styles.continueButton,
            { backgroundColor: onboardingColors.buttonDisabled },
            isFormValid && { backgroundColor: onboardingColors.buttonEnabled },
          ]}
          onPress={handleContinue}
          disabled={!isFormValid}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.continueButtonText,
              { color: onboardingColors.buttonTextDisabled },
              isFormValid && { color: onboardingColors.buttonTextEnabled },
            ]}
          >
            Continue
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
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
    marginBottom: 12,
  },
  subtitle: {
    lineHeight: 24,
  },
  optionsContainer: {
    flex: 1,
    gap: 16,
    marginBottom: 24,
  },
  optionCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
  },
  recommendedBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  recommendedText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cardContent: {
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionTitle: {
    fontWeight: '600',
  },
  optionDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  weightChangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  weightChangeLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  weightChangeValue: {
    fontWeight: '600',
  },
  difficultyContainer: {
    marginTop: 8,
  },
  difficultyLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  difficultyBars: {
    flexDirection: 'row',
    gap: 4,
  },
  difficultyBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  continueButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
