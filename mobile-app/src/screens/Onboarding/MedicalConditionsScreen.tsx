import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, Checkbox, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser } from '../../context/UserContext';
import { MEDICAL_CONDITIONS } from '../../config/constants';

type MedicalConditionsScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'MedicalConditions'>;
};

export default function MedicalConditionsScreen({ navigation }: MedicalConditionsScreenProps) {
  const { updateProfile } = useUser();
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);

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
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.stepIndicator}>Step 4 of 6</Text>
          <Text variant="headlineMedium" style={styles.title}>
            Any medical conditions?
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            These can affect your metabolism and how we calculate your projections
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {MEDICAL_CONDITIONS.map((condition) => (
            <Surface key={condition.id} style={styles.optionCard} elevation={1}>
              <Checkbox
                status={selectedConditions.includes(condition.id) ? 'checked' : 'unchecked'}
                onPress={() => toggleCondition(condition.id)}
                color="#4CAF50"
              />
              <Text
                variant="bodyLarge"
                style={styles.optionLabel}
                onPress={() => toggleCondition(condition.id)}
              >
                {condition.label}
              </Text>
            </Surface>
          ))}
        </View>

        <View style={styles.infoBox}>
          <Text variant="bodySmall" style={styles.infoText}>
            This information is kept private and only used to improve the accuracy of your weight projections. We are not medical professionals and this app does not provide medical advice.
          </Text>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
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
  },
  optionsContainer: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  optionLabel: {
    flex: 1,
    color: '#212121',
  },
  infoBox: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
  },
  infoText: {
    color: '#1565C0',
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
