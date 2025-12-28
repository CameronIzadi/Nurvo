import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  TextInput as RNTextInput,
} from 'react-native';
import { Text, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Gender } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type PersonalInfoScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'PersonalInfo'>;
};

type HeightUnit = 'cm' | 'ft';
type WeightUnit = 'kg' | 'lbs';

const genderOptions: { id: Gender; label: string; icon: string }[] = [
  { id: 'male', label: 'Male', icon: 'gender-male' },
  { id: 'female', label: 'Female', icon: 'gender-female' },
  { id: 'other', label: 'Other', icon: 'gender-transgender' },
];

const formatNumber = (value: number, decimals = 1) => {
  const fixed = value.toFixed(decimals);
  return fixed.replace(/\.0$/, '');
};

const convertWeight = (value: string, from: WeightUnit, to: WeightUnit) => {
  const parsed = parseFloat(value);
  if (!Number.isFinite(parsed)) return '';
  const kg = from === 'kg' ? parsed : parsed * 0.453592;
  const nextValue = to === 'kg' ? kg : kg / 0.453592;
  return formatNumber(nextValue);
};

const convertCmToFeetInches = (cm: number) => {
  const totalInches = cm / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);

  if (inches === 12) {
    feet += 1;
    inches = 0;
  }

  return {
    feet: String(feet),
    inches: String(inches),
  };
};

export default function PersonalInfoScreen({ navigation }: PersonalInfoScreenProps) {
  const { updateProfile } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('');
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('cm');
  const [heightCm, setHeightCm] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [weightValue, setWeightValue] = useState('');
  const [error, setError] = useState('');
  const canGoBack = navigation.canGoBack();

  const isFormValid =
    age.trim().length > 0 &&
    weightValue.trim().length > 0 &&
    (heightUnit === 'cm' ? heightCm.trim().length > 0 : heightFeet.trim().length > 0);

  const handleHeightUnitChange = (unit: HeightUnit) => {
    if (unit === heightUnit) return;
    if (unit === 'cm') {
      const feet = parseInt(heightFeet, 10);
      const inches = parseInt(heightInches || '0', 10);
      if (Number.isFinite(feet) && Number.isFinite(inches)) {
        const cm = (feet * 12 + inches) * 2.54;
        setHeightCm(formatNumber(cm, 1));
      } else {
        setHeightCm('');
      }
    } else {
      const cm = parseFloat(heightCm);
      if (Number.isFinite(cm)) {
        const converted = convertCmToFeetInches(cm);
        setHeightFeet(converted.feet);
        setHeightInches(converted.inches);
      } else {
        setHeightFeet('');
        setHeightInches('');
      }
    }
    setHeightUnit(unit);
    if (error) setError('');
  };

  const handleWeightUnitChange = (unit: WeightUnit) => {
    if (unit === weightUnit) return;
    setWeightValue(convertWeight(weightValue, weightUnit, unit));
    setWeightUnit(unit);
  };

  const handleContinue = async () => {
    if (!isFormValid) return;

    const ageNum = parseInt(age, 10);
    const weightNum = parseFloat(weightValue);

    if (!Number.isFinite(ageNum) || ageNum < 13 || ageNum > 120) {
      setError('Please enter a valid age');
      return;
    }

    if (!Number.isFinite(weightNum)) {
      setError('Please enter a valid weight');
      return;
    }

    let height_cm = 0;
    if (heightUnit === 'cm') {
      const heightNum = parseFloat(heightCm);
      if (!Number.isFinite(heightNum)) {
        setError('Please enter a valid height');
        return;
      }
      height_cm = heightNum;
      if (height_cm < 90 || height_cm > 250) {
        setError('Please enter a valid height');
        return;
      }
    } else {
      const feet = parseInt(heightFeet, 10);
      const inches = parseInt(heightInches || '0', 10);
      if (!Number.isFinite(feet) || feet < 3 || feet > 8) {
        setError('Please enter a valid height');
        return;
      }
      if (!Number.isFinite(inches) || inches < 0 || inches > 11) {
        setError('Please enter a valid height');
        return;
      }
      height_cm = (feet * 12 + inches) * 2.54;
      if (height_cm < 90 || height_cm > 250) {
        setError('Please enter a valid height');
        return;
      }
    }
    const weight_kg = weightUnit === 'kg' ? weightNum : weightNum * 0.453592;

    if (weight_kg < 23 || weight_kg > 320) {
      setError('Please enter a valid weight');
      return;
    }

    await updateProfile({
      gender,
      age: ageNum,
      height_cm,
      weight_kg,
    });

    navigation.navigate('MedicalConditions');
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

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <StepIndicator currentStep={4} totalSteps={7} />

          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              Your Info
            </Text>
            <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
              To build your targets, our AI needs accurate data to calculate your metabolic rate.
            </Text>
          </View>

          <View style={styles.formContainer}>
            <Text style={[styles.label, { color: onboardingColors.text }]}>Gender</Text>
            <View style={styles.genderRow}>
              {genderOptions.map((option) => {
                const isSelected = gender === option.id;
                return (
                  <TouchableOpacity
                    key={option.id}
                    style={styles.genderTouchable}
                    onPress={() => setGender(option.id)}
                    activeOpacity={0.8}
                  >
                    <Surface
                      style={[
                        styles.genderCard,
                        { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                        isSelected && { borderColor: onboardingColors.accent },
                      ]}
                      elevation={0}
                    >
                      <MaterialCommunityIcons
                        name={option.icon as any}
                        size={24}
                        color={isSelected ? onboardingColors.accent : onboardingColors.textMuted}
                      />
                      <Text
                        style={[
                          styles.genderLabel,
                          { color: onboardingColors.textMuted },
                          isSelected && { color: onboardingColors.accent },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Surface>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: onboardingColors.text }]}>Age</Text>
            <RNTextInput
              value={age}
              onChangeText={(text) => {
                setAge(text);
                if (error) setError('');
              }}
              keyboardType="number-pad"
              style={[styles.input, { backgroundColor: onboardingColors.surface, color: onboardingColors.text }]}
              placeholder="25"
              placeholderTextColor={onboardingColors.placeholder}
            />

            <Text style={[styles.label, { color: onboardingColors.text }]}>Height</Text>
            <View style={styles.inputRow}>
              {heightUnit === 'cm' ? (
                <RNTextInput
                  value={heightCm}
                  onChangeText={(text) => {
                    setHeightCm(text);
                    if (error) setError('');
                  }}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    styles.flexInput,
                    { backgroundColor: onboardingColors.surface, color: onboardingColors.text },
                  ]}
                  placeholder="175"
                  placeholderTextColor={onboardingColors.placeholder}
                />
              ) : (
                <View style={styles.feetInchesGroup}>
                  <RNTextInput
                    value={heightFeet}
                    onChangeText={(text) => {
                      setHeightFeet(text);
                      if (error) setError('');
                    }}
                    keyboardType="number-pad"
                    style={[
                      styles.input,
                      styles.feetInput,
                      { backgroundColor: onboardingColors.surface, color: onboardingColors.text },
                    ]}
                    placeholder="5"
                    placeholderTextColor={onboardingColors.placeholder}
                  />
                  <RNTextInput
                    value={heightInches}
                    onChangeText={(text) => {
                      setHeightInches(text);
                      if (error) setError('');
                    }}
                    keyboardType="number-pad"
                    style={[
                      styles.input,
                      styles.inchesInput,
                      { backgroundColor: onboardingColors.surface, color: onboardingColors.text },
                    ]}
                    placeholder="8"
                    placeholderTextColor={onboardingColors.placeholder}
                  />
                </View>
              )}
              <View style={[styles.unitToggle, { backgroundColor: onboardingColors.surface }]}>
                {(['cm', 'ft'] as HeightUnit[]).map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => handleHeightUnitChange(unit)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.unitPill,
                        heightUnit === unit && { backgroundColor: onboardingColors.buttonEnabled },
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitText,
                          { color: onboardingColors.textMuted },
                          heightUnit === unit && { color: onboardingColors.buttonTextEnabled },
                        ]}
                      >
                        {unit.toUpperCase()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Text style={[styles.label, { color: onboardingColors.text }]}>Current Weight</Text>
            <View style={styles.inputRow}>
              <RNTextInput
                value={weightValue}
                onChangeText={(text) => {
                  setWeightValue(text);
                  if (error) setError('');
                }}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  styles.flexInput,
                  { backgroundColor: onboardingColors.surface, color: onboardingColors.text },
                ]}
                placeholder={weightUnit === 'kg' ? '70' : '155'}
                placeholderTextColor={onboardingColors.placeholder}
              />
              <View style={[styles.unitToggle, { backgroundColor: onboardingColors.surface }]}>
                {(['kg', 'lbs'] as WeightUnit[]).map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => handleWeightUnitChange(unit)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.unitPill,
                        weightUnit === unit && { backgroundColor: onboardingColors.buttonEnabled },
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitText,
                          { color: onboardingColors.textMuted },
                          weightUnit === unit && { color: onboardingColors.buttonTextEnabled },
                        ]}
                      >
                        {unit.toUpperCase()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {error ? (
              <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
            ) : null}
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
      </KeyboardAvoidingView>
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
  keyboardView: {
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
    marginBottom: 12,
  },
  subtitle: {
    lineHeight: 24,
  },
  formContainer: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 16,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 12,
  },
  genderTouchable: {
    flex: 1,
  },
  genderCard: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
  },
  genderLabel: {
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  feetInchesGroup: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 17,
    marginBottom: 16,
  },
  flexInput: {
    flex: 1,
  },
  feetInput: {
    flex: 1,
  },
  inchesInput: {
    flex: 1,
  },
  unitToggle: {
    flexDirection: 'row',
    gap: 6,
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  unitPill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  unitText: {
    fontSize: 12,
    fontWeight: '700',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 8,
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
