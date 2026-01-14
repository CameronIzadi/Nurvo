import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { DietaryPreference } from '../../context/UserContext';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type DietaryScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Dietary'>;
};

const dietaryOptions: { id: DietaryPreference; title: string }[] = [
  { id: 'none', title: 'No restrictions' },
  { id: 'vegetarian', title: 'Vegetarian' },
  { id: 'vegan', title: 'Vegan' },
  { id: 'pescatarian', title: 'Pescatarian' },
  { id: 'keto', title: 'Keto' },
  { id: 'paleo', title: 'Paleo' },
  { id: 'halal', title: 'Halal' },
  { id: 'kosher', title: 'Kosher' },
  { id: 'gluten_free', title: 'Gluten-free' },
];

export default function DietaryScreen({ navigation }: DietaryScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selected, setSelected] = useState<DietaryPreference>(data.dietaryPreference || 'none');

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    setField('dietaryPreference', selected);
    navigation.navigate('Allergies');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={13}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Do you follow a specific diet?
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {dietaryOptions.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.optionCard,
                { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                selected === option.id && { borderColor: onboardingColors.accent },
              ]}
              onPress={() => setSelected(option.id)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionTitle,
                  { color: onboardingColors.text },
                  selected === option.id && { color: onboardingColors.accent },
                ]}
              >
                {option.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.spacer} />

        <TouchableOpacity
          style={[styles.continueButton, { backgroundColor: onboardingColors.buttonEnabled }]}
          onPress={handleContinue}
          activeOpacity={0.8}
        >
          <Text style={[styles.continueButtonText, { color: onboardingColors.buttonTextEnabled }]}>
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
