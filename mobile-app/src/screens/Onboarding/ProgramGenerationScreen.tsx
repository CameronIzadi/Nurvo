import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import StepIndicator from '../../components/StepIndicator';

type ProgramGenerationScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ProgramGeneration'>;
};

const steps = [
  { label: 'Analyzing Biometrics', completed: false },
  { label: 'Calculating Calorie Targets', completed: false },
  { label: 'Generating Meal Plan', completed: false },
];

export default function ProgramGenerationScreen({ navigation }: ProgramGenerationScreenProps) {
  const { user } = useUser();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<boolean[]>([false, false, false]);
  const programGenerated = useRef(false);
  const apiCallComplete = useRef(false);

  useEffect(() => {
    const generateProgram = async () => {
      if (programGenerated.current) return;
      programGenerated.current = true;

      try {
        const response = await api.createProgram(user?.profile);
        if (response.success) {
          apiCallComplete.current = true;
        }
      } catch (err: any) {
        console.error('Program generation error:', err);
        setError(err.response?.data?.message || err.message || 'Failed to generate program');
      }
    };

    generateProgram();

    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (apiCallComplete.current) {
          clearInterval(interval);
          setProgress(100);
          setCompletedSteps([true, true, true]);
          setTimeout(() => navigation.navigate('ProgramReview'), 800);
          return prev;
        }

        const nextStep = (prev + 1) % steps.length;
        setCompletedSteps((prevCompleted) => {
          const newCompleted = [...prevCompleted];
          if (prev < steps.length) {
            newCompleted[prev] = true;
          }
          return newCompleted;
        });

        setProgress(((nextStep + 1) / steps.length) * 100);
        return nextStep;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <StepIndicator currentStep={6} totalSteps={6} />

        <View style={styles.titleContainer}>
          <Text variant="displaySmall" style={styles.title}>
            Building Your
          </Text>
          <Text variant="displaySmall" style={styles.titleAccent}>
            Blueprint
          </Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${progress}%` }]} />
          </View>
          <Text variant="titleMedium" style={styles.progressText}>
            {steps[currentStepIndex].label}...
          </Text>
          <Text variant="bodyLarge" style={styles.progressPercentage}>
            {Math.round(progress)}%
          </Text>
        </View>

        <View style={styles.spinner}>
          <ActivityIndicator size={64} color="#13c8ec" />
        </View>

        <View style={styles.checklistContainer}>
          {steps.map((step, index) => (
            <View key={index} style={styles.checklistItem}>
              <View style={styles.checkIconContainer}>
                {completedSteps[index] ? (
                  <MaterialCommunityIcons name="check-circle" size={24} color="#4CAF50" />
                ) : currentStepIndex === index ? (
                  <MaterialCommunityIcons name="information" size={24} color="#13c8ec" />
                ) : (
                  <MaterialCommunityIcons name="checkbox-blank-circle-outline" size={24} color="#BDBDBD" />
                )}
              </View>
              <Text
                variant="bodyLarge"
                style={[
                  styles.checklistText,
                  completedSteps[index] && styles.checklistTextCompleted,
                  currentStepIndex === index && styles.checklistTextCurrent,
                ]}
              >
                {step.label}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <MaterialCommunityIcons name="database" size={20} color="#13c8ec" />
          <Text variant="bodyMedium" style={styles.footerText}>
            Based on 1.2M data points tailored to you
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  title: {
    color: '#212121',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  titleAccent: {
    color: '#13c8ec',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  progressContainer: {
    marginBottom: 32,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#13c8ec',
    borderRadius: 4,
  },
  progressText: {
    color: '#13c8ec',
    textAlign: 'center',
    marginBottom: 8,
  },
  progressPercentage: {
    color: '#757575',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  spinner: {
    alignItems: 'center',
    marginBottom: 48,
  },
  checklistContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    gap: 16,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkIconContainer: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checklistText: {
    flex: 1,
    color: '#9E9E9E',
  },
  checklistTextCompleted: {
    color: '#4CAF50',
    textDecorationLine: 'line-through',
  },
  checklistTextCurrent: {
    color: '#13c8ec',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 32,
  },
  footerText: {
    color: '#13c8ec',
  },
});
