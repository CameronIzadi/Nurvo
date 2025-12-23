import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, Surface, Divider, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';

type ProgramReviewScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ProgramReview'>;
};

type Meal = {
  name: string;
  time: string;
  foods: string[];
  calories: number;
};

type Program = {
  daily_calories: number;
  daily_protein_g: number;
  daily_carbs_g: number;
  daily_fat_g: number;
  meal_plan: Array<{
    day: number;
    meals: Meal[];
  }>;
};

export default function ProgramReviewScreen({ navigation }: ProgramReviewScreenProps) {
  const { completeOnboarding } = useUser();
  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProgram = async () => {
      try {
        const response = await api.getProgram();
        if (response.success && response.program) {
          setProgram(response.program);
        }
      } catch (err) {
        console.error('Failed to fetch program:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProgram();
  }, []);

  const handleComplete = () => {
    completeOnboarding();
    // Navigation will automatically switch to Main due to RootNavigator logic
  };

  // Get first day's meals for preview
  const firstDayMeals = program?.meal_plan?.[0]?.meals || [];

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text variant="bodyLarge" style={styles.loadingText}>Loading your program...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.emoji}>🎉</Text>
          <Text variant="headlineMedium" style={styles.title}>
            Your Program is Ready!
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            Here's your personalized meal plan
          </Text>
        </View>

        <Surface style={styles.macrosCard} elevation={2}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Daily Targets
          </Text>
          <View style={styles.macrosGrid}>
            <View style={styles.macroItem}>
              <Text variant="headlineMedium" style={styles.macroValue}>
                {program?.daily_calories || 0}
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Calories</Text>
            </View>
            <View style={styles.macroItem}>
              <Text variant="headlineMedium" style={styles.macroValue}>
                {program?.daily_protein_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Protein</Text>
            </View>
            <View style={styles.macroItem}>
              <Text variant="headlineMedium" style={styles.macroValue}>
                {program?.daily_carbs_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Carbs</Text>
            </View>
            <View style={styles.macroItem}>
              <Text variant="headlineMedium" style={styles.macroValue}>
                {program?.daily_fat_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Fat</Text>
            </View>
          </View>
        </Surface>

        <Surface style={styles.mealsCard} elevation={1}>
          <Text variant="titleMedium" style={styles.mealsSectionTitle}>
            Day 1 Meals
          </Text>
          {firstDayMeals.length > 0 ? (
            firstDayMeals.map((meal, index) => (
              <View key={`${meal.name}-${index}`}>
                {index > 0 && <Divider style={styles.divider} />}
                <View style={styles.mealItem}>
                  <View style={styles.mealHeader}>
                    <Text variant="titleSmall" style={styles.mealName}>{meal.name}</Text>
                    <Text variant="bodySmall" style={styles.mealTime}>{meal.time}</Text>
                  </View>
                  {meal.foods?.map((food, i) => (
                    <Text key={i} variant="bodyMedium" style={styles.foodItem}>
                      • {food}
                    </Text>
                  ))}
                  <Text variant="labelSmall" style={styles.mealCalories}>
                    {meal.calories} cal
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text variant="bodyMedium" style={styles.noMealsText}>
              Your personalized meal plan is ready in the app!
            </Text>
          )}
        </Surface>

        <Text variant="bodySmall" style={styles.disclaimer}>
          This is Day 1 of your 7-day plan. Your AI will adjust recommendations based on your actual meals and progress.
        </Text>

        <Button
          mode="contained"
          onPress={handleComplete}
          style={styles.startButton}
          contentStyle={styles.buttonContent}
        >
          Start My Journey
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#757575',
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  title: {
    color: '#212121',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  subtitle: {
    color: '#757575',
    marginTop: 8,
  },
  macrosCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#4CAF50',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#FFFFFF',
    marginBottom: 16,
  },
  mealsSectionTitle: {
    color: '#212121',
    marginBottom: 16,
  },
  noMealsText: {
    color: '#757575',
    textAlign: 'center',
    paddingVertical: 20,
  },
  macrosGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroItem: {
    alignItems: 'center',
  },
  macroValue: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  macroLabel: {
    color: 'rgba(255,255,255,0.8)',
  },
  mealsCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  mealItem: {
    paddingVertical: 12,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  mealName: {
    color: '#212121',
    fontWeight: '600',
  },
  mealTime: {
    color: '#757575',
  },
  foodItem: {
    color: '#424242',
    marginLeft: 8,
    marginTop: 2,
  },
  mealCalories: {
    color: '#4CAF50',
    marginTop: 8,
    fontWeight: '600',
  },
  divider: {
    marginVertical: 4,
  },
  disclaimer: {
    color: '#9E9E9E',
    textAlign: 'center',
    marginBottom: 24,
  },
  startButton: {
    borderRadius: 12,
    marginBottom: 16,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
