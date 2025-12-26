import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text, Button, Surface, RadioButton, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Intensity } from '../../context/UserContext';
import { INTENSITY_LEVELS } from '../../config/constants';
import StepIndicator from '../../components/StepIndicator';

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
  const [selectedIntensity, setSelectedIntensity] = useState<Intensity>('medium');
  const isLosing = user?.profile?.goal === 'lose_weight';
  const isGaining = user?.profile?.goal === 'gain_weight';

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
        <Text variant="labelSmall" style={styles.difficultyLabel}>
          DIFFICULTY
        </Text>
        <View style={styles.difficultyBars}>
          {[1, 2, 3].map((bar) => (
            <View
              key={bar}
              style={[
                styles.difficultyBar,
                bar <= level && styles.difficultyBarActive,
              ]}
            />
          ))}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <IconButton
          icon="arrow-left"
          size={24}
          onPress={() => navigation.goBack()}
          iconColor="#212121"
        />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <StepIndicator currentStep={2} totalSteps={6} />

        <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.stepText}>
            Step 2 of 6
          </Text>
          <Text variant="headlineLarge" style={styles.title}>
            Choose your pace.
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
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
                    selectedIntensity === intensity.id && styles.optionCardSelected,
                  ]}
                  elevation={selectedIntensity === intensity.id ? 4 : 0}
                >
                  {intensity.recommended && (
                    <View style={styles.recommendedBadge}>
                      <Text style={styles.recommendedText}>AI RECOMMENDED</Text>
                    </View>
                  )}

                  <View style={styles.cardContent}>
                    <View style={styles.headerRow}>
                      <Text
                        variant="titleLarge"
                        style={[
                          styles.optionTitle,
                          selectedIntensity === intensity.id && styles.optionTitleSelected,
                        ]}
                      >
                        {intensity.title}
                      </Text>
                      <RadioButton
                        value={intensity.id}
                        status={selectedIntensity === intensity.id ? 'checked' : 'unchecked'}
                        onPress={() => setSelectedIntensity(intensity.id)}
                        color={selectedIntensity === intensity.id ? '#13c8ec' : '#FFFFFF'}
                      />
                    </View>

                    <Text
                      variant="bodyMedium"
                      style={[
                        styles.optionDescription,
                        selectedIntensity === intensity.id && styles.optionDescriptionSelected,
                      ]}
                    >
                      {intensity.description}
                    </Text>

                    <View style={styles.weightChangeRow}>
                      <Text variant="labelSmall" style={styles.weightChangeLabel}>
                        {isLosing ? 'Lose' : isGaining ? 'Gain' : 'Change'}:
                      </Text>
                      <Text variant="titleSmall" style={styles.weightChangeValue}>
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

        <Button
          mode="contained"
          onPress={handleContinue}
          style={styles.continueButton}
          icon="arrow-right"
          contentStyle={[styles.buttonContent, { flexDirection: 'row-reverse' }]}
        >
          Set Intensity
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  topBar: {
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  content: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 8,
  },
  header: {
    marginBottom: 32,
    marginTop: 16,
  },
  stepText: {
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 8,
  },
  title: {
    color: '#212121',
    fontWeight: 'bold',
    marginBottom: 12,
    lineHeight: 36,
  },
  subtitle: {
    color: '#757575',
    lineHeight: 24,
  },
  optionsContainer: {
    flex: 1,
    gap: 16,
    marginBottom: 24,
  },
  optionCard: {
    borderRadius: 16,
    backgroundColor: '#37474F',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCardSelected: {
    borderColor: '#13c8ec',
    backgroundColor: '#2A3F4E',
  },
  recommendedBadge: {
    backgroundColor: '#13c8ec',
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  recommendedText: {
    color: '#FFFFFF',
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
    color: '#FFFFFF',
    fontWeight: '600',
  },
  optionTitleSelected: {
    color: '#FFFFFF',
  },
  optionDescription: {
    color: '#CFD8DC',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  optionDescriptionSelected: {
    color: '#E0E0E0',
  },
  weightChangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  weightChangeLabel: {
    color: '#90A4AE',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  weightChangeValue: {
    color: '#E0E0E0',
    fontWeight: '600',
  },
  difficultyContainer: {
    marginTop: 8,
  },
  difficultyLabel: {
    color: '#90A4AE',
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
    backgroundColor: '#546E7A',
  },
  difficultyBarActive: {
    backgroundColor: '#13c8ec',
  },
  continueButton: {
    borderRadius: 12,
    backgroundColor: '#13c8ec',
  },
  buttonContent: {
    paddingVertical: 12,
  },
});
