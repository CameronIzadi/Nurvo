import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { ActivityLevel } from '../../context/UserContext';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type ActivityLevelScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ActivityLevel'>;
};

const activityLevels: { id: ActivityLevel; title: string }[] = [
  { id: 'sedentary', title: 'Sedentary' },
  { id: 'light', title: 'Lightly Active' },
  { id: 'moderate', title: 'Moderately Active' },
  { id: 'very_active', title: 'Very Active' },
  { id: 'extra_active', title: 'Extra Active' },
];

export default function ActivityLevelScreen({ navigation }: ActivityLevelScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedLevel, setSelectedLevel] = useState<ActivityLevel | null>(data.activityLevel);

  const isFormValid = selectedLevel !== null;
  const isMaintainGoal = data.goal === 'maintain';

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    if (!selectedLevel) return;
    setField('activityLevel', selectedLevel);
    // Skip IntensitySelection for maintain goal
    if (isMaintainGoal) {
      navigation.navigate('MedicalConditions');
    } else {
      navigation.navigate('IntensitySelection');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={10}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            How active are you?
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {activityLevels.map((level) => (
            <TouchableOpacity
              key={level.id}
              style={[
                styles.optionCard,
                { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                selectedLevel === level.id && { borderColor: onboardingColors.accent },
              ]}
              onPress={() => setSelectedLevel(level.id)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionTitle,
                  { color: onboardingColors.text },
                  selectedLevel === level.id && { color: onboardingColors.accent },
                ]}
              >
                {level.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.spacer} />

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
            Next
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
