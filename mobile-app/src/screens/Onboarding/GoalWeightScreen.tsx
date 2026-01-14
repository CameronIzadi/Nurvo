import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type GoalWeightScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'GoalWeight'>;
};

type WeightUnit = 'kg' | 'lb';

export default function GoalWeightScreen({ navigation }: GoalWeightScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);

  // Skip this screen if goal is maintain or eat healthier (no weight change goal)
  useEffect(() => {
    if (data.goal === 'maintain') {
      navigation.replace('ActivityLevel');
    }
  }, [data.goal, navigation]);

  // Default to current weight or a reasonable value
  const defaultKg = data.goalWeight_kg ?? data.weight_kg ?? 65;
  const defaultLb = Math.round(defaultKg * 2.205);

  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [kgValue, setKgValue] = useState(String(defaultKg));
  const [lbValue, setLbValue] = useState(String(defaultLb));

  const handleBack = () => {
    navigation.goBack();
  };

  const getKgFromInputs = (): number => {
    if (unit === 'kg') {
      return parseFloat(kgValue) || 0;
    }
    const lb = parseFloat(lbValue) || 0;
    return Math.round(lb / 2.205 * 10) / 10;
  };

  const isFormValid = getKgFromInputs() > 0;

  const handleContinue = () => {
    const goalWeightKg = getKgFromInputs();
    if (goalWeightKg <= 0) return;
    setField('goalWeight_kg', goalWeightKg);
    navigation.navigate('ActivityLevel');
  };

  const toggleUnit = (newUnit: WeightUnit) => {
    if (newUnit === unit) return;

    if (newUnit === 'lb') {
      const kg = parseFloat(kgValue) || 65;
      setLbValue(String(Math.round(kg * 2.205)));
    } else {
      const lb = parseFloat(lbValue) || 143;
      setKgValue(String(Math.round(lb / 2.205 * 10) / 10));
    }
    setUnit(newUnit);
  };

  // Calculate weight difference message
  const currentKg = data.weight_kg ?? 70;
  const goalKg = getKgFromInputs();
  const diff = Math.round((goalKg - currentKg) * 10) / 10;
  const diffText = diff > 0 ? `+${diff} kg` : `${diff} kg`;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={9}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              What is your goal weight?
            </Text>
          </View>

          <View style={styles.toggleContainer}>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                { backgroundColor: onboardingColors.surface },
                unit === 'kg' && { backgroundColor: onboardingColors.buttonEnabled },
              ]}
              onPress={() => toggleUnit('kg')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleText,
                  { color: onboardingColors.textMuted },
                  unit === 'kg' && { color: onboardingColors.buttonTextEnabled },
                ]}
              >
                kg
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                { backgroundColor: onboardingColors.surface },
                unit === 'lb' && { backgroundColor: onboardingColors.buttonEnabled },
              ]}
              onPress={() => toggleUnit('lb')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleText,
                  { color: onboardingColors.textMuted },
                  unit === 'lb' && { color: onboardingColors.buttonTextEnabled },
                ]}
              >
                lb
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.bigInput, { color: onboardingColors.text }]}
                value={unit === 'kg' ? kgValue : lbValue}
                onChangeText={unit === 'kg' ? setKgValue : setLbValue}
                keyboardType="decimal-pad"
                maxLength={5}
                placeholder={unit === 'kg' ? '65' : '143'}
                placeholderTextColor={onboardingColors.placeholder}
                textAlign="center"
              />
              <Text style={[styles.unitLabel, { color: onboardingColors.textMuted }]}>
                {unit}
              </Text>
            </View>
            <View style={[styles.underline, { backgroundColor: onboardingColors.border }]} />

            {goalKg > 0 && diff !== 0 && (
              <Text style={[styles.diffText, { color: onboardingColors.textMuted }]}>
                {diffText} from current weight
              </Text>
            )}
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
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
    textAlign: 'center',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignSelf: 'center',
    borderRadius: 12,
    overflow: 'hidden',
    gap: 4,
    marginBottom: 48,
  },
  toggleButton: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  toggleText: {
    fontSize: 16,
    fontWeight: '600',
  },
  inputContainer: {
    alignItems: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
  },
  bigInput: {
    fontSize: 64,
    fontWeight: '700',
    minWidth: 140,
  },
  unitLabel: {
    fontSize: 24,
    fontWeight: '500',
  },
  underline: {
    height: 3,
    width: '60%',
    borderRadius: 2,
    marginTop: 8,
  },
  diffText: {
    fontSize: 15,
    marginTop: 16,
  },
  spacer: {
    flex: 1,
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
