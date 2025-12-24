import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Surface, Divider, ActivityIndicator, SegmentedButtons } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../services/api';

type Meal = {
  name: string;
  time: string;
  foods: string[];
  calories: number;
};

type DayPlan = {
  day: number;
  meals: Meal[];
};

type Program = {
  daily_calories: number;
  daily_protein_g: number;
  daily_carbs_g: number;
  daily_fat_g: number;
  meal_plan: DayPlan[];
  tips?: string[];
  notes?: string;
};

export default function ViewProgramScreen() {
  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState('1');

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

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text variant="bodyLarge" style={styles.loadingText}>Loading your program...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!program) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <Text variant="bodyLarge" style={styles.loadingText}>No program found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const dayPlan = program.meal_plan?.find((d) => d.day === parseInt(selectedDay, 10));
  const meals = dayPlan?.meals || [];

  const dayButtons = Array.from({ length: 7 }, (_, i) => ({
    value: String(i + 1),
    label: `Day ${i + 1}`,
  }));

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.macrosCard} elevation={2}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Daily Targets
          </Text>
          <View style={styles.macrosGrid}>
            <View style={styles.macroItem}>
              <Text variant="headlineMedium" style={styles.macroValue}>
                {program.daily_calories || 0}
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Calories</Text>
            </View>
            <View style={styles.macroItem}>
              <Text variant="headlineMedium" style={styles.macroValue}>
                {program.daily_protein_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Protein</Text>
            </View>
            <View style={styles.macroItem}>
              <Text variant="headlineMedium" style={styles.macroValue}>
                {program.daily_carbs_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Carbs</Text>
            </View>
            <View style={styles.macroItem}>
              <Text variant="headlineMedium" style={styles.macroValue}>
                {program.daily_fat_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Fat</Text>
            </View>
          </View>
        </Surface>

        <View style={styles.daySelector}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <SegmentedButtons
              value={selectedDay}
              onValueChange={setSelectedDay}
              buttons={dayButtons}
              density="small"
              style={styles.segmentedButtons}
            />
          </ScrollView>
        </View>

        <Surface style={styles.mealsCard} elevation={1}>
          <Text variant="titleMedium" style={styles.mealsSectionTitle}>
            Day {selectedDay} Meals
          </Text>
          {meals.length > 0 ? (
            meals.map((meal, index) => (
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
              No meals planned for this day
            </Text>
          )}
        </Surface>

        {program.tips && program.tips.length > 0 && (
          <Surface style={styles.tipsCard} elevation={1}>
            <Text variant="titleMedium" style={styles.tipsSectionTitle}>
              Tips
            </Text>
            {program.tips.map((tip, index) => (
              <Text key={index} variant="bodyMedium" style={styles.tipItem}>
                • {tip}
              </Text>
            ))}
          </Surface>
        )}

        {program.notes && (
          <Surface style={styles.notesCard} elevation={1}>
            <Text variant="titleMedium" style={styles.notesSectionTitle}>
              Notes
            </Text>
            <Text variant="bodyMedium" style={styles.notesText}>
              {program.notes}
            </Text>
          </Surface>
        )}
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
    padding: 16,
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
  daySelector: {
    marginBottom: 16,
  },
  segmentedButtons: {
    flexShrink: 0,
  },
  mealsCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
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
  tipsCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#E8F5E9',
    marginBottom: 16,
  },
  tipsSectionTitle: {
    color: '#2E7D32',
    marginBottom: 12,
  },
  tipItem: {
    color: '#1B5E20',
    marginBottom: 8,
  },
  notesCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#FFF3E0',
    marginBottom: 16,
  },
  notesSectionTitle: {
    color: '#E65100',
    marginBottom: 12,
  },
  notesText: {
    color: '#BF360C',
  },
});
