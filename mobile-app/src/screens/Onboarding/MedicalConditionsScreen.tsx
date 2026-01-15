import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Checkbox, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useOnboarding } from '../../context/OnboardingContext';
import { MEDICAL_CONDITIONS } from '../../config/constants';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getOnboardingColors } from '../../config/onboardingTheme';

type MedicalConditionsScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'MedicalConditions'>;
};

export default function MedicalConditionsScreen({ navigation }: MedicalConditionsScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedConditions, setSelectedConditions] = useState<string[]>(data.medicalConditions);

  const toggleCondition = (conditionId: string) => {
    if (conditionId === 'none') {
      setSelectedConditions(['none']);
      return;
    }

    setSelectedConditions((prev) => {
      const filtered = prev.filter((id) => id !== 'none');
      if (filtered.includes(conditionId)) {
        return filtered.filter((id) => id !== conditionId);
      }
      return [...filtered, conditionId];
    });
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    const conditions = selectedConditions.filter((id) => id !== 'none');
    setField('medicalConditions', conditions);
    navigation.navigate('Dietary');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={12}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Any health conditions we should know about?
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {MEDICAL_CONDITIONS.map((condition) => (
            <TouchableOpacity
              key={condition.id}
              onPress={() => toggleCondition(condition.id)}
              activeOpacity={0.8}
            >
              <Surface
                style={[
                  styles.optionCard,
                  { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                  selectedConditions.includes(condition.id) && { borderColor: onboardingColors.accent },
                ]}
                elevation={0}
              >
                <Checkbox
                  status={selectedConditions.includes(condition.id) ? 'checked' : 'unchecked'}
                  onPress={() => toggleCondition(condition.id)}
                  color={onboardingColors.accent}
                  uncheckedColor={onboardingColors.textMuted}
                />
                <Text
                  variant="bodyLarge"
                  style={[
                    styles.optionLabel,
                    { color: onboardingColors.text },
                    selectedConditions.includes(condition.id) && { color: onboardingColors.accent },
                  ]}
                >
                  {condition.label}
                </Text>
              </Surface>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.infoBox, { backgroundColor: onboardingColors.surface }]}>
          <MaterialCommunityIcons name="information" size={20} color={onboardingColors.textMuted} />
          <Text style={[styles.infoText, { color: onboardingColors.textMuted }]}>
            This information is kept private and only used to improve accuracy. We are not medical professionals.
          </Text>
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

        <TouchableOpacity
          style={styles.preferNotButton}
          onPress={() => {
            setField('medicalConditions', []);
            navigation.navigate('Dietary');
          }}
          activeOpacity={0.8}
        >
          <Text style={[styles.preferNotButtonText, { color: onboardingColors.textMuted }]}>
            I prefer not to say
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
  scrollContent: {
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
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
  },
  optionLabel: {
    flex: 1,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  spacer: {
    flex: 1,
    minHeight: 24,
  },
  continueButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  preferNotButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  preferNotButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
