import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Goal } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getOnboardingColors } from '../../config/onboardingTheme';

type GoalSelectionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'GoalSelection'>;
};

const goals: { id: Goal; title: string; description: string; icon: string }[] = [
  {
    id: 'lose_weight',
    title: 'Lose Weight',
    description: 'Burn fat and get lean with a caloric deficit.',
    icon: 'run',
  },
  {
    id: 'gain_weight',
    title: 'Gain Muscle',
    description: 'Build mass and strength with a protein-rich surplus.',
    icon: 'dumbbell',
  },
  {
    id: 'maintain',
    title: 'Maintain Weight',
    description: 'Optimize health and energy without changing size.',
    icon: 'yoga',
  },
];

export default function GoalSelectionScreen({ navigation }: GoalSelectionScreenProps) {
  const { updateProfile } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const parentNavigation = navigation.getParent();
  const canGoBack = navigation.getState().index > 0 || parentNavigation?.canGoBack();

  const isFormValid = selectedGoal !== null;

  const handleContinue = async () => {
    if (!selectedGoal) return;

    if (selectedGoal === 'maintain') {
      await updateProfile({
        goal: selectedGoal,
        intensity: 'medium',
        target_weight_change_per_week: 0,
      });
      navigation.navigate('PersonalInfo');
    } else {
      await updateProfile({ goal: selectedGoal });
      navigation.navigate('IntensitySelection');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            if (navigation.getState().index > 0) {
              navigation.goBack();
              return;
            }
            parentNavigation?.canGoBack() && parentNavigation.goBack();
          }}
          style={[styles.backButton, !canGoBack && styles.backButtonDisabled]}
          disabled={!canGoBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={onboardingColors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <StepIndicator currentStep={2} totalSteps={7} />

        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            What is your{'\n'}primary goal?
          </Text>
          <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
            We will calibrate your AI nutrition targets based on this choice.
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {goals.map((goal) => (
            <TouchableOpacity
              key={goal.id}
              onPress={() => setSelectedGoal(goal.id)}
              activeOpacity={0.8}
            >
              <Surface
                style={[
                  styles.optionCard,
                  { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                  selectedGoal === goal.id && { borderColor: onboardingColors.accent },
                ]}
                elevation={0}
              >
                <View style={styles.optionTextContainer}>
                  <Text
                    variant="titleLarge"
                    style={[
                      styles.optionTitle,
                      { color: onboardingColors.text },
                      selectedGoal === goal.id && { color: onboardingColors.text },
                    ]}
                  >
                    {goal.title}
                  </Text>
                  <Text variant="bodyMedium" style={[styles.optionDescription, { color: onboardingColors.textMuted }]}>
                    {goal.description}
                  </Text>
                </View>
                <View
                  style={[
                    styles.iconContainer,
                    { backgroundColor: onboardingColors.surfaceAlt },
                    selectedGoal === goal.id && { backgroundColor: onboardingColors.accentSoft },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={goal.icon as any}
                    size={48}
                    color={selectedGoal === goal.id ? onboardingColors.text : onboardingColors.textMuted}
                  />
                </View>
              </Surface>
            </TouchableOpacity>
          ))}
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
  backButtonDisabled: {
    opacity: 0,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 16,
    borderWidth: 2,
  },
  optionTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  optionTitle: {
    fontWeight: '600',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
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
