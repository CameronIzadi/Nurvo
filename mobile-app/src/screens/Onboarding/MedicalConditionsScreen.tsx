import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Checkbox, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser } from '../../context/UserContext';
import { MEDICAL_CONDITIONS } from '../../config/constants';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getOnboardingColors } from '../../config/onboardingTheme';

type MedicalConditionsScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'MedicalConditions'>;
};

export default function MedicalConditionsScreen({ navigation }: MedicalConditionsScreenProps) {
  const { updateProfile } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const canGoBack = navigation.canGoBack();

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

  const handleContinue = async () => {
    const conditions = selectedConditions.filter((id) => id !== 'none');
    await updateProfile({ medical_conditions: conditions });
    navigation.navigate('Allergies');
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

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <StepIndicator currentStep={6} totalSteps={9} />

        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Any medical conditions?
          </Text>
          <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
            These can affect your metabolism and how we calculate your projections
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

        <TouchableOpacity
          style={[styles.continueButton, { backgroundColor: onboardingColors.buttonEnabled }]}
          onPress={handleContinue}
          activeOpacity={0.8}
        >
          <Text style={[styles.continueButtonText, { color: onboardingColors.buttonTextEnabled }]}>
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
  scrollContent: {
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
  continueButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 24,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
