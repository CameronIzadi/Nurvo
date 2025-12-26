import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, ActivityIndicator, SegmentedButtons } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { useTheme } from '../../context/ThemeContext';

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
  const { theme } = useTheme();
  const backgroundColor = theme.colors.background;
  const secondaryText = theme.colors.onSurfaceVariant;
  const accent = theme.colors.primary;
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
      <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={accent} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: secondaryText }]}>
            Loading your program...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!program) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <Text variant="bodyLarge" style={[styles.loadingText, { color: secondaryText }]}>
            No program found
          </Text>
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
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Daily Targets Card */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.macrosCard}
        >
          <Text variant="titleLarge" style={styles.sectionTitle}>
            Daily Targets
          </Text>
          <View style={styles.macrosGrid}>
            <View style={styles.macroItem}>
              <MaterialCommunityIcons name="fire" size={20} color="#FF6B35" />
              <Text variant="headlineSmall" style={styles.macroValue}>
                {program.daily_calories || 0}
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Calories</Text>
            </View>
            <View style={styles.macroItem}>
              <MaterialCommunityIcons name="food-drumstick" size={20} color="#13c8ec" />
              <Text variant="headlineSmall" style={styles.macroValue}>
                {program.daily_protein_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Protein</Text>
            </View>
            <View style={styles.macroItem}>
              <MaterialCommunityIcons name="bread-slice" size={20} color="#FFC107" />
              <Text variant="headlineSmall" style={styles.macroValue}>
                {program.daily_carbs_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Carbs</Text>
            </View>
            <View style={styles.macroItem}>
              <MaterialCommunityIcons name="water" size={20} color="#FF9800" />
              <Text variant="headlineSmall" style={styles.macroValue}>
                {program.daily_fat_g || 0}g
              </Text>
              <Text variant="bodySmall" style={styles.macroLabel}>Fat</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Day Selector */}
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

        {/* Meals Card */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.mealsCard}
        >
          <Text variant="titleLarge" style={styles.mealsSectionTitle}>
            Day {selectedDay} Meals
          </Text>
          {meals.length > 0 ? (
            meals.map((meal, index) => (
              <View key={`${meal.name}-${index}`} style={styles.mealItem}>
                <View style={styles.mealHeader}>
                  <View style={styles.mealTitleRow}>
                    <MaterialCommunityIcons name="silverware-fork-knife" size={18} color="#13c8ec" />
                    <Text variant="titleMedium" style={styles.mealName}>{meal.name}</Text>
                  </View>
                  <Text variant="bodySmall" style={styles.mealTime}>{meal.time}</Text>
                </View>
                <View style={styles.foodsList}>
                  {meal.foods?.map((food, i) => (
                    <Text key={i} variant="bodyMedium" style={styles.foodItem}>
                      • {food}
                    </Text>
                  ))}
                </View>
                <Text variant="labelMedium" style={styles.mealCalories}>
                  {meal.calories} calories
                </Text>
              </View>
            ))
          ) : (
            <Text variant="bodyMedium" style={styles.noMealsText}>
              No meals planned for this day
            </Text>
          )}
        </LinearGradient>

        {/* Tips Card */}
        {program.tips && program.tips.length > 0 && (
          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.tipsCard}
          >
            <View style={styles.tipsHeader}>
              <MaterialCommunityIcons name="lightbulb-outline" size={20} color="#13c8ec" />
              <Text variant="titleMedium" style={styles.tipsSectionTitle}>
                Tips
              </Text>
            </View>
            {program.tips.map((tip, index) => (
              <Text key={index} variant="bodyMedium" style={styles.tipItem}>
                • {tip}
              </Text>
            ))}
          </LinearGradient>
        )}

        {/* Notes Card */}
        {program.notes && (
          <LinearGradient
            colors={['#263238', '#2C3942']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.notesCard}
          >
            <View style={styles.notesHeader}>
              <MaterialCommunityIcons name="note-text-outline" size={20} color="#FFC107" />
              <Text variant="titleMedium" style={styles.notesSectionTitle}>
                Notes
              </Text>
            </View>
            <Text variant="bodyMedium" style={styles.notesText}>
              {program.notes}
            </Text>
          </LinearGradient>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },

  // Daily Targets Card
  macrosCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  macrosGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroItem: {
    alignItems: 'center',
    gap: 8,
  },
  macroValue: {
    color: '#E8EEF2',
    fontWeight: 'bold',
  },
  macroLabel: {
    color: '#90A4AE',
  },

  // Day Selector
  daySelector: {
    marginBottom: 24,
  },
  segmentedButtons: {
    flexShrink: 0,
  },

  // Meals Card
  mealsCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  mealsSectionTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  noMealsText: {
    color: '#90A4AE',
    textAlign: 'center',
    paddingVertical: 20,
    fontStyle: 'italic',
  },
  mealItem: {
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  mealHeader: {
    marginBottom: 12,
  },
  mealTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  mealName: {
    color: '#E8EEF2',
    fontWeight: '600',
  },
  mealTime: {
    color: '#78909C',
    marginLeft: 26,
  },
  foodsList: {
    marginBottom: 12,
    gap: 4,
  },
  foodItem: {
    color: '#B0BEC5',
    marginLeft: 8,
  },
  mealCalories: {
    color: '#13c8ec',
    fontWeight: '600',
  },

  // Tips Card
  tipsCard: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 24,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  tipsSectionTitle: {
    color: '#E8EEF2',
    fontWeight: '600',
  },
  tipItem: {
    color: '#B0BEC5',
    marginBottom: 8,
    lineHeight: 20,
  },

  // Notes Card
  notesCard: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 24,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  notesSectionTitle: {
    color: '#E8EEF2',
    fontWeight: '600',
  },
  notesText: {
    color: '#B0BEC5',
    lineHeight: 20,
  },
});
