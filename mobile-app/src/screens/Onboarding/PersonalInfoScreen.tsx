import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Text, Button, TextInput, IconButton, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Gender } from '../../context/UserContext';
import StepIndicator from '../../components/StepIndicator';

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
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('');
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('cm');
  const [heightCm, setHeightCm] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [weightValue, setWeightValue] = useState('');
  const [error, setError] = useState('');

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
    if (!age || !weightValue || (heightUnit === 'cm' ? !heightCm : !heightFeet)) {
      setError('Please fill in all fields');
      return;
    }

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
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <IconButton
          icon="arrow-left"
          size={24}
          onPress={() => navigation.goBack()}
          iconColor="#212121"
        />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <StepIndicator currentStep={3} totalSteps={6} />
          <View style={styles.header}>
            <Text variant="bodyMedium" style={styles.stepIndicator}>Step 3 of 6</Text>
            <Text variant="headlineMedium" style={styles.title}>
              Your Info
            </Text>
            <Text variant="bodyLarge" style={styles.subtitle}>
              To build your perfect plan, our AI needs accurate data to calculate your metabolic rate.
            </Text>
          </View>

          <View style={styles.formContainer}>
            <Text variant="labelLarge" style={styles.label}>Gender</Text>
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
                        isSelected && styles.genderCardSelected,
                      ]}
                      elevation={0}
                    >
                      <MaterialCommunityIcons
                        name={option.icon as any}
                        size={24}
                        color={isSelected ? '#13c8ec' : '#90A4AE'}
                      />
                      <Text
                        variant="bodyMedium"
                        style={[
                          styles.genderLabel,
                          isSelected && styles.genderLabelSelected,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Surface>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text variant="labelLarge" style={styles.label}>Age</Text>
            <TextInput
              value={age}
              onChangeText={(text) => {
                setAge(text);
                if (error) setError('');
              }}
              mode="outlined"
              keyboardType="number-pad"
              style={styles.input}
              placeholder="25"
            />

            <Text variant="labelLarge" style={styles.label}>Height</Text>
            <View style={styles.inputRow}>
              {heightUnit === 'cm' ? (
                <TextInput
                  value={heightCm}
                  onChangeText={(text) => {
                    setHeightCm(text);
                    if (error) setError('');
                  }}
                  mode="outlined"
                  keyboardType="decimal-pad"
                  style={[styles.input, styles.flexInput]}
                  placeholder="175"
                />
              ) : (
                <View style={styles.feetInchesGroup}>
                  <TextInput
                    value={heightFeet}
                    onChangeText={(text) => {
                      setHeightFeet(text);
                      if (error) setError('');
                    }}
                    mode="outlined"
                    keyboardType="number-pad"
                    style={[styles.input, styles.feetInput]}
                    placeholder="5"
                  />
                  <TextInput
                    value={heightInches}
                    onChangeText={(text) => {
                      setHeightInches(text);
                      if (error) setError('');
                    }}
                    mode="outlined"
                    keyboardType="number-pad"
                    style={[styles.input, styles.inchesInput]}
                    placeholder="8"
                  />
                </View>
              )}
              <View style={styles.unitToggle}>
                {(['cm', 'ft'] as HeightUnit[]).map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => handleHeightUnitChange(unit)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.unitPill, heightUnit === unit && styles.unitPillActive]}>
                      <Text style={[styles.unitText, heightUnit === unit && styles.unitTextActive]}>
                        {unit.toUpperCase()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Text variant="labelLarge" style={styles.label}>Current Weight</Text>
            <View style={styles.inputRow}>
              <TextInput
                value={weightValue}
                onChangeText={(text) => {
                  setWeightValue(text);
                  if (error) setError('');
                }}
                mode="outlined"
                keyboardType="decimal-pad"
                style={[styles.input, styles.flexInput]}
                placeholder={weightUnit === 'kg' ? '70' : '155'}
              />
              <View style={styles.unitToggle}>
                {(['kg', 'lbs'] as WeightUnit[]).map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => handleWeightUnitChange(unit)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.unitPill, weightUnit === unit && styles.unitPillActive]}>
                      <Text style={[styles.unitText, weightUnit === unit && styles.unitTextActive]}>
                        {unit.toUpperCase()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}
          </View>

          <Button
            mode="contained"
            onPress={handleContinue}
            style={styles.continueButton}
            icon="arrow-right"
            contentStyle={[styles.buttonContent, { flexDirection: 'row-reverse' }]}
          >
            Continue
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 8,
  },
  header: {
    marginBottom: 24,
  },
  stepIndicator: {
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 8,
  },
  title: {
    color: '#212121',
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#757575',
    marginTop: 8,
    lineHeight: 22,
  },
  formContainer: {
    flex: 1,
  },
  label: {
    color: '#212121',
    marginBottom: 8,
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
    borderColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
  },
  genderCardSelected: {
    borderColor: '#13c8ec',
    backgroundColor: '#EAF9FE',
  },
  genderLabel: {
    color: '#607D8B',
    fontWeight: '600',
  },
  genderLabelSelected: {
    color: '#13c8ec',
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
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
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
    backgroundColor: '#F5F7F8',
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  unitPill: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  unitPillActive: {
    backgroundColor: '#212121',
  },
  unitText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#90A4AE',
  },
  unitTextActive: {
    color: '#FFFFFF',
  },
  errorText: {
    color: '#F44336',
    textAlign: 'center',
    marginTop: 8,
  },
  continueButton: {
    borderRadius: 12,
    backgroundColor: '#13c8ec',
    marginTop: 24,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
