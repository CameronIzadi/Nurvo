import React, { useState } from 'react';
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

type HeightScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Height'>;
};

type HeightUnit = 'cm' | 'ft';

export default function HeightScreen({ navigation }: HeightScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);

  // Convert stored cm to display value
  const storedCm = data.height_cm ?? 170;
  const initialFeet = Math.floor(storedCm / 30.48);
  const initialInches = Math.round((storedCm / 2.54) % 12);

  const [unit, setUnit] = useState<HeightUnit>('cm');
  const [cmValue, setCmValue] = useState(String(storedCm));
  const [feetValue, setFeetValue] = useState(String(initialFeet));
  const [inchesValue, setInchesValue] = useState(String(initialInches));

  const handleBack = () => {
    navigation.goBack();
  };

  const getCmFromInputs = (): number => {
    if (unit === 'cm') {
      return parseInt(cmValue, 10) || 0;
    }
    const feet = parseInt(feetValue, 10) || 0;
    const inches = parseInt(inchesValue, 10) || 0;
    return Math.round((feet * 12 + inches) * 2.54);
  };

  const isFormValid = getCmFromInputs() > 0;

  const handleContinue = () => {
    const heightCm = getCmFromInputs();
    if (heightCm <= 0) return;
    setField('height_cm', heightCm);
    navigation.navigate('CurrentWeight');
  };

  const toggleUnit = (newUnit: HeightUnit) => {
    if (newUnit === unit) return;

    if (newUnit === 'ft') {
      // Convert cm to feet/inches
      const cm = parseInt(cmValue, 10) || 170;
      const totalInches = cm / 2.54;
      const feet = Math.floor(totalInches / 12);
      const inches = Math.round(totalInches % 12);
      setFeetValue(String(feet));
      setInchesValue(String(inches));
    } else {
      // Convert feet/inches to cm
      const feet = parseInt(feetValue, 10) || 0;
      const inches = parseInt(inchesValue, 10) || 0;
      const cm = Math.round((feet * 12 + inches) * 2.54);
      setCmValue(String(cm));
    }
    setUnit(newUnit);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={7}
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
              How tall are you?
            </Text>
          </View>

          <View style={styles.toggleContainer}>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                { backgroundColor: onboardingColors.surface },
                unit === 'cm' && { backgroundColor: onboardingColors.buttonEnabled },
              ]}
              onPress={() => toggleUnit('cm')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleText,
                  { color: onboardingColors.textMuted },
                  unit === 'cm' && { color: onboardingColors.buttonTextEnabled },
                ]}
              >
                cm
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                { backgroundColor: onboardingColors.surface },
                unit === 'ft' && { backgroundColor: onboardingColors.buttonEnabled },
              ]}
              onPress={() => toggleUnit('ft')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleText,
                  { color: onboardingColors.textMuted },
                  unit === 'ft' && { color: onboardingColors.buttonTextEnabled },
                ]}
              >
                ft/in
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            {unit === 'cm' ? (
              <View style={styles.singleInputRow}>
                <TextInput
                  style={[styles.bigInput, { color: onboardingColors.text }]}
                  value={cmValue}
                  onChangeText={setCmValue}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="170"
                  placeholderTextColor={onboardingColors.placeholder}
                  textAlign="center"
                />
                <Text style={[styles.unitLabel, { color: onboardingColors.textMuted }]}>cm</Text>
              </View>
            ) : (
              <View style={styles.doubleInputRow}>
                <View style={styles.inputGroup}>
                  <TextInput
                    style={[styles.bigInput, { color: onboardingColors.text }]}
                    value={feetValue}
                    onChangeText={setFeetValue}
                    keyboardType="number-pad"
                    maxLength={1}
                    placeholder="5"
                    placeholderTextColor={onboardingColors.placeholder}
                    textAlign="center"
                  />
                  <Text style={[styles.unitLabel, { color: onboardingColors.textMuted }]}>ft</Text>
                </View>
                <View style={styles.inputGroup}>
                  <TextInput
                    style={[styles.bigInput, { color: onboardingColors.text }]}
                    value={inchesValue}
                    onChangeText={setInchesValue}
                    keyboardType="number-pad"
                    maxLength={2}
                    placeholder="7"
                    placeholderTextColor={onboardingColors.placeholder}
                    textAlign="center"
                  />
                  <Text style={[styles.unitLabel, { color: onboardingColors.textMuted }]}>in</Text>
                </View>
              </View>
            )}
            <View style={[styles.underline, { backgroundColor: onboardingColors.border }]} />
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
  singleInputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
  },
  doubleInputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 32,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  bigInput: {
    fontSize: 64,
    fontWeight: '700',
    minWidth: 100,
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
