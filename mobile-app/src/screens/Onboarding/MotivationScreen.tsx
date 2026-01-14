import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type MotivationScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Motivation'>;
};

const motivations = [
  { id: 'confidence', title: 'To feel more confident' },
  { id: 'health', title: 'To improve my overall health' },
  { id: 'fitness', title: 'To increase my fitness level' },
  { id: 'event', title: 'To prepare for a special event' },
  { id: 'mental', title: 'To support my mental wellbeing' },
  { id: 'other', title: 'Something else' },
];

export default function MotivationScreen({ navigation }: MotivationScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selected, setSelected] = useState<string | null>(data.motivation);

  const isFormValid = selected !== null;

  // Dynamic title based on goal
  const getTitle = () => {
    switch (data.goal) {
      case 'lose_weight':
        return 'Why do you want to lose weight?';
      case 'gain_weight':
        return 'Why do you want to gain weight?';
      case 'maintain':
        return 'Why do you want to eat healthier?';
      default:
        return 'What motivates you?';
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    if (!selected) return;
    setField('motivation', selected);
    navigation.navigate('Features');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={4}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            {getTitle()}
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {motivations.map((motivation) => (
            <TouchableOpacity
              key={motivation.id}
              style={[
                styles.optionCard,
                { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                selected === motivation.id && { borderColor: onboardingColors.accent },
              ]}
              onPress={() => setSelected(motivation.id)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionTitle,
                  { color: onboardingColors.text },
                  selected === motivation.id && { color: onboardingColors.accent },
                ]}
              >
                {motivation.title}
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
