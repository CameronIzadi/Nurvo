import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, Checkbox, Surface, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser } from '../../context/UserContext';
import { MEDICAL_CONDITIONS } from '../../config/constants';
import StepIndicator from '../../components/StepIndicator';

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
      <View style={styles.topBar}>
        <IconButton
          icon="arrow-left"
          size={24}
          onPress={() => navigation.goBack()}
          iconColor="#212121"
        />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <StepIndicator currentStep={4} totalSteps={5} />
        <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.stepIndicator}>Step 4 of 5</Text>
          <Text variant="headlineMedium" style={styles.title}>
            Any medical conditions?
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            These can affect your metabolism and how we calculate your projections
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {MEDICAL_CONDITIONS.map((condition) => (
            <Surface
              key={condition.id}
              style={[
                styles.optionCard,
                selectedConditions.includes(condition.id) && styles.optionCardSelected,
              ]}
              elevation={1}
            >
              <Checkbox
                status={selectedConditions.includes(condition.id) ? 'checked' : 'unchecked'}
                onPress={() => toggleCondition(condition.id)}
                color="#4CAF50"
              />
              <Text
                variant="bodyLarge"
                style={[
                  styles.optionLabel,
                  selectedConditions.includes(condition.id) && styles.optionLabelSelected,
                ]}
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

        <Button
          mode="contained"
          onPress={handleContinue}
          style={styles.continueButton}
          contentStyle={styles.buttonContent}
          icon="arrow-right"
          contentStyle={{ flexDirection: 'row-reverse' }}
        >
          Continue
        </Button>
      </ScrollView>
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
  },
  optionsContainer: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#37474F',
  },
  optionCardSelected: {
    backgroundColor: '#E8F5E9',
  },
  optionLabel: {
    flex: 1,
    color: '#FFFFFF',
  },
  optionLabelSelected: {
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
  continueButton: {
    borderRadius: 12,
    backgroundColor: '#13c8ec',
    marginTop: 24,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
