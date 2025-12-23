import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Animated, Alert } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';

type ProgramGenerationScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ProgramGeneration'>;
};

const steps = [
  'Analyzing your profile...',
  'Calculating your metabolism...',
  'Creating meal plans...',
  'Designing exercise routine...',
  'Finalizing your program...',
];

export default function ProgramGenerationScreen({ navigation }: ProgramGenerationScreenProps) {
  const { user } = useUser();
  const [currentStep, setCurrentStep] = useState(0);
  const [fadeAnim] = useState(new Animated.Value(1));
  const [error, setError] = useState<string | null>(null);
  const programGenerated = useRef(false);
  const apiCallComplete = useRef(false);

  useEffect(() => {
    // Start program generation API call in parallel with animation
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

    // Animation for step progression - loops until API completes
    const interval = setInterval(() => {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      setCurrentStep((prev) => {
        // If API is complete, navigate to review
        if (apiCallComplete.current) {
          clearInterval(interval);
          setTimeout(() => navigation.navigate('ProgramReview'), 500);
          return prev;
        }
        // Loop animation through steps while waiting
        return (prev + 1) % steps.length;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>🧠</Text>
        </View>

        <Text variant="headlineMedium" style={styles.title}>
          Creating Your Program
        </Text>

        <Animated.View style={[styles.stepContainer, { opacity: fadeAnim }]}>
          <ActivityIndicator size="small" color="#4CAF50" style={styles.spinner} />
          <Text variant="bodyLarge" style={styles.stepText}>
            {steps[currentStep]}
          </Text>
        </Animated.View>

        <View style={styles.progressContainer}>
          {steps.map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressDot,
                index <= currentStep && styles.progressDotActive,
              ]}
            />
          ))}
        </View>

        <View style={styles.infoContainer}>
          <Text variant="bodyMedium" style={styles.infoText}>
            Based on your profile:
          </Text>
          <Text variant="bodySmall" style={styles.infoDetail}>
            Goal: {user?.profile?.goal === 'lose_weight' ? 'Lose Weight' : 'Gain Weight'}
          </Text>
          <Text variant="bodySmall" style={styles.infoDetail}>
            Intensity: {user?.profile?.intensity}
          </Text>
          <Text variant="bodySmall" style={styles.infoDetail}>
            Target: {user?.profile?.target_weight_change_per_week} lbs/week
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
    alignItems: 'center',
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  icon: {
    fontSize: 48,
  },
  title: {
    color: '#212121',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 32,
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  spinner: {
    marginRight: 12,
  },
  stepText: {
    color: '#4CAF50',
  },
  progressContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 48,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
  },
  progressDotActive: {
    backgroundColor: '#4CAF50',
  },
  infoContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    width: '100%',
  },
  infoText: {
    color: '#212121',
    marginBottom: 8,
  },
  infoDetail: {
    color: '#757575',
    marginTop: 4,
  },
});
