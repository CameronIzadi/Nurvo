import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Goal } from '../../context/UserContext';
import StepIndicator from '../../components/StepIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { IconButton } from 'react-native-paper';

type GoalSelectionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'GoalSelection'>;
};

const goals: { id: Goal; title: string; description: string; icon: string }[] = [
  {
    id: 'lose_weight',
    title: 'Lose Weight',
    description: 'Burn fat and get lean with a caloric deficit.',
    icon: 'run',
  },
  {
    id: 'gain_weight',
    title: 'Gain Muscle',
    description: 'Build mass and strength with a protein-rich surplus.',
    icon: 'dumbbell',
  },
  {
    id: 'maintain',
    title: 'Maintain Weight',
    description: 'Optimize health and energy without changing size.',
    icon: 'yoga',
  },
];

export default function GoalSelectionScreen({ navigation }: GoalSelectionScreenProps) {
  const { updateProfile } = useUser();
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);

  const handleContinue = async () => {
    if (!selectedGoal) return;

    if (selectedGoal === 'maintain') {
      await updateProfile({
        goal: selectedGoal,
        intensity: 'medium',
        target_weight_change_per_week: 0,
      });
      navigation.navigate('PersonalInfo');
    } else {
      await updateProfile({ goal: selectedGoal });
      navigation.navigate('IntensitySelection');
    }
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
      <ScrollView contentContainerStyle={styles.content}>
        <StepIndicator currentStep={1} totalSteps={5} />

        <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.stepText}>
            Step 1 of 5
          </Text>
          <Text variant="headlineLarge" style={styles.title}>
            What is your{'\n'}primary goal?
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            We will calibrate your AI nutrition targets based on this choice.
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {goals.map((goal) => (
            <TouchableOpacity
              key={goal.id}
              onPress={() => setSelectedGoal(goal.id)}
              activeOpacity={0.8}
            >
              <Surface
                style={[
                  styles.optionCard,
                  selectedGoal === goal.id && styles.optionCardSelected,
                ]}
                elevation={selectedGoal === goal.id ? 4 : 0}
              >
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
                  <Text
                    variant="bodyMedium"
                    style={[
                      styles.optionDescription,
                      selectedGoal === goal.id && styles.optionDescriptionSelected,
                    ]}
                  >
                    {goal.description}
                  </Text>
                </View>
                <View style={styles.iconContainer}>
                  <MaterialCommunityIcons
                    name={goal.icon as any}
                    size={48}
                    color={selectedGoal === goal.id ? '#212121' : '#FFFFFF'}
                  />
                </View>
              </Surface>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          mode="contained"
          onPress={handleContinue}
          disabled={!selectedGoal}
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
  content: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 8,
  },
  header: {
    marginBottom: 32,
    marginTop: 16,
  },
  stepText: {
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 8,
  },
  title: {
    color: '#212121',
    fontWeight: 'bold',
    marginBottom: 12,
    lineHeight: 36,
  },
  subtitle: {
    color: '#757575',
    lineHeight: 24,
  },
  optionsContainer: {
    flex: 1,
    gap: 16,
    marginBottom: 24,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#37474F',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCardSelected: {
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
  },
  optionTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  optionTitle: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 4,
  },
  optionTitleSelected: {
    color: '#212121',
  },
  optionDescription: {
    color: '#CFD8DC',
    fontSize: 14,
    lineHeight: 20,
  },
  optionDescriptionSelected: {
    color: '#757575',
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueButton: {
    borderRadius: 12,
    backgroundColor: '#13c8ec',
  },
  buttonContent: {
    paddingVertical: 12,
  },
});
