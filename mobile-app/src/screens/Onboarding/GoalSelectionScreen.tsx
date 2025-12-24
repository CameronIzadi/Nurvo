import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Goal } from '../../context/UserContext';

type GoalSelectionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'GoalSelection'>;
};

const goals: { id: Goal; title: string; description: string; emoji: string }[] = [
  {
    id: 'lose_weight',
    title: 'Lose Weight',
    description: 'Burn fat and reduce body weight through calorie deficit',
    emoji: '📉',
  },
  {
    id: 'gain_weight',
    title: 'Gain Weight',
    description: 'Build muscle and increase body mass with calorie surplus',
    emoji: '📈',
  },
  {
    id: 'maintain',
    title: 'Maintain Weight',
    description: 'Keep your current weight while eating healthier',
    emoji: '⚖️',
  },
];

export default function GoalSelectionScreen({ navigation }: GoalSelectionScreenProps) {
  const { updateProfile } = useUser();
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);

  const handleContinue = async () => {
    if (!selectedGoal) return;

    if (selectedGoal === 'maintain') {
      // Skip intensity selection for maintain - no weight change needed
      await updateProfile({
        goal: selectedGoal,
        intensity: 'medium', // Default intensity for plan strictness
        target_weight_change_per_week: 0, // No weight change for maintain
      });
      navigation.navigate('PersonalInfo');
    } else {
      await updateProfile({ goal: selectedGoal });
      navigation.navigate('IntensitySelection');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.stepIndicator}>Step 1 of 6</Text>
          <Text variant="headlineMedium" style={styles.title}>
            What's your goal?
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            This helps us create the right program for you
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {goals.map((goal) => (
            <TouchableOpacity
              key={goal.id}
              onPress={() => setSelectedGoal(goal.id)}
              activeOpacity={0.7}
            >
              <Surface
                style={[
                  styles.optionCard,
                  selectedGoal === goal.id && styles.optionCardSelected,
                ]}
                elevation={selectedGoal === goal.id ? 3 : 1}
              >
                <Text style={styles.optionEmoji}>{goal.emoji}</Text>
                <View style={styles.optionTextContainer}>
                  <Text
                    variant="titleLarge"
                    style={[
                      styles.optionTitle,
                      selectedGoal === goal.id && styles.optionTitleSelected,
                    ]}
                  >
                    {goal.title}
                  </Text>
                  <Text variant="bodyMedium" style={styles.optionDescription}>
                    {goal.description}
                  </Text>
                </View>
              </Surface>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.buttonContainer}>
          <Button
            mode="contained"
            onPress={handleContinue}
            disabled={!selectedGoal}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Continue
          </Button>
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
  optionsContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCardSelected: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
  },
  optionEmoji: {
    fontSize: 40,
    marginRight: 16,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    color: '#212121',
    fontWeight: '600',
  },
  optionTitleSelected: {
    color: '#4CAF50',
  },
  optionDescription: {
    color: '#757575',
    marginTop: 4,
  },
  buttonContainer: {
    marginTop: 24,
  },
  button: {
    borderRadius: 12,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
