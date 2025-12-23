import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, Button, TextInput, SegmentedButtons } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Gender } from '../../context/UserContext';

type PersonalInfoScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'PersonalInfo'>;
};

export default function PersonalInfoScreen({ navigation }: PersonalInfoScreenProps) {
  const { updateProfile } = useUser();
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [weight, setWeight] = useState('');
  const [error, setError] = useState('');

  const handleContinue = async () => {
    if (!age || !heightFeet || !weight) {
      setError('Please fill in all fields');
      return;
    }

    const ageNum = parseInt(age);
    const feet = parseInt(heightFeet);
    const inches = parseInt(heightInches || '0');
    const weightNum = parseFloat(weight);

    if (ageNum < 13 || ageNum > 120) {
      setError('Please enter a valid age');
      return;
    }

    if (feet < 3 || feet > 8) {
      setError('Please enter a valid height');
      return;
    }

    if (weightNum < 50 || weightNum > 700) {
      setError('Please enter a valid weight');
      return;
    }

    // Convert to metric
    const height_cm = (feet * 12 + inches) * 2.54;
    const weight_kg = weightNum * 0.453592;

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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text variant="bodyMedium" style={styles.stepIndicator}>Step 3 of 6</Text>
            <Text variant="headlineMedium" style={styles.title}>
              Tell us about yourself
            </Text>
            <Text variant="bodyLarge" style={styles.subtitle}>
              This helps us calculate your metabolism accurately
            </Text>
          </View>

          <View style={styles.formContainer}>
            <Text variant="labelLarge" style={styles.label}>Gender</Text>
            <SegmentedButtons
              value={gender}
              onValueChange={(value) => setGender(value as Gender)}
              buttons={[
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
                { value: 'other', label: 'Other' },
              ]}
              style={styles.segmentedButtons}
            />

            <TextInput
              label="Age"
              value={age}
              onChangeText={setAge}
              mode="outlined"
              keyboardType="number-pad"
              style={styles.input}
              right={<TextInput.Affix text="years" />}
            />

            <Text variant="labelLarge" style={styles.label}>Height</Text>
            <View style={styles.heightContainer}>
              <TextInput
                label="Feet"
                value={heightFeet}
                onChangeText={setHeightFeet}
                mode="outlined"
                keyboardType="number-pad"
                style={[styles.input, styles.heightInput]}
                right={<TextInput.Affix text="ft" />}
              />
              <TextInput
                label="Inches"
                value={heightInches}
                onChangeText={setHeightInches}
                mode="outlined"
                keyboardType="number-pad"
                style={[styles.input, styles.heightInput]}
                right={<TextInput.Affix text="in" />}
              />
            </View>

            <TextInput
              label="Current Weight"
              value={weight}
              onChangeText={setWeight}
              mode="outlined"
              keyboardType="decimal-pad"
              style={styles.input}
              right={<TextInput.Affix text="lbs" />}
            />

            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}
          </View>

          <View style={styles.buttonContainer}>
            <Button
              mode="outlined"
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              contentStyle={styles.buttonContent}
            >
              Back
            </Button>
            <Button
              mode="contained"
              onPress={handleContinue}
              style={styles.continueButton}
              contentStyle={styles.buttonContent}
            >
              Continue
            </Button>
          </View>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    marginBottom: 32,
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
  },
  formContainer: {
    flex: 1,
  },
  label: {
    color: '#212121',
    marginBottom: 8,
    marginTop: 16,
  },
  segmentedButtons: {
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  heightContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  heightInput: {
    flex: 1,
  },
  errorText: {
    color: '#F44336',
    textAlign: 'center',
    marginTop: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  backButton: {
    flex: 1,
    borderRadius: 12,
  },
  continueButton: {
    flex: 2,
    borderRadius: 12,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
