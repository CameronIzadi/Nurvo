import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Image } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';

type Meal = {
  id: string;
  logged_at: string;
  image_url?: string;
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export default function MealLogScreen() {
  const { theme, isDark } = useTheme();
  const cardGradient = isDark ? ['#263238', '#2C3942'] : ['#ffffff', '#f1f7f8'];
  const infoGradient = isDark ? ['#1E3A5F', '#2A4A6F'] : ['#e3f2fd', '#f1f8ff'];
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeals = async () => {
      try {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 30);

        const response = await api.getMeals(start.toISOString(), end.toISOString());
        if (response.success && Array.isArray(response.meals)) {
          const sorted = [...response.meals].sort(
            (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime()
          );
          setMeals(sorted.slice(0, 5));
        } else {
          setMeals([]);
        }
      } catch (err) {
        console.error('Failed to fetch meals:', err);
        setMeals([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMeals();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading your meals...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="history" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Meal Log
          </Text>
          <Text variant="bodyMedium" style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            Your nutrition history
          </Text>
        </LinearGradient>

        {meals.length > 0 ? (
          meals.map((meal) => (
            <LinearGradient
              key={meal.id}
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.mealCard}
            >
              <View style={styles.mealHeader}>
                <View style={styles.mealTitleRow}>
                  <MaterialCommunityIcons name="food" size={20} color="#13c8ec" />
                  <Text variant="titleMedium" style={[styles.mealName, { color: theme.colors.onSurface }]}>
                    {meal.food_name}
                  </Text>
                </View>
                <Text variant="bodySmall" style={[styles.mealDate, { color: theme.colors.onSurfaceVariant }]}>
                  {formatDate(meal.logged_at)}
                </Text>
              </View>

              {meal.image_url && (
                <Image source={{ uri: meal.image_url }} style={styles.mealImage} />
              )}

              <View style={styles.macrosRow}>
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="fire" size={16} color="#FF6B35" />
                  <Text variant="labelMedium" style={[styles.macroValue, { color: theme.colors.onSurfaceVariant }]}>
                    {meal.calories} cal
                  </Text>
                </View>
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="food-drumstick" size={16} color="#13c8ec" />
                  <Text variant="labelMedium" style={[styles.macroValue, { color: theme.colors.onSurfaceVariant }]}>
                    {meal.protein_g}g protein
                  </Text>
                </View>
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="bread-slice" size={16} color="#FFC107" />
                  <Text variant="labelMedium" style={[styles.macroValue, { color: theme.colors.onSurfaceVariant }]}>
                    {meal.carbs_g}g carbs
                  </Text>
                </View>
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="water" size={16} color="#FF9800" />
                  <Text variant="labelMedium" style={[styles.macroValue, { color: theme.colors.onSurfaceVariant }]}>
                    {meal.fat_g}g fat
                  </Text>
                </View>
              </View>
            </LinearGradient>
          ))
        ) : (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyCard}
          >
            <MaterialCommunityIcons name="food-off" size={64} color="#546E7A" />
            <Text variant="titleMedium" style={[styles.emptyTitle, { color: theme.colors.onSurface }]}>
              No Meals Yet
            </Text>
            <Text variant="bodyMedium" style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              Start logging meals by taking photos with the camera button!
            </Text>
          </LinearGradient>
        )}

        {/* Info Card */}
        <LinearGradient
          colors={infoGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoCardHeader}>
            <MaterialCommunityIcons name="information-outline" size={20} color="#64B5F6" />
            <Text variant="labelMedium" style={[styles.infoCardBadge, { color: theme.colors.primary }]}>
              TIP
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.infoCardText, { color: theme.colors.onSurfaceVariant }]}>
            Your meal history helps us provide better recommendations and track your progress over time.
          </Text>
        </LinearGradient>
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

  // Header Card
  headerCard: {
    padding: 32,
    borderRadius: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  headerSubtitle: {
    color: '#90A4AE',
  },

  // Meal Cards
  mealCard: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
  },
  mealHeader: {
    marginBottom: 16,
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
  mealDate: {
    color: '#78909C',
  },
  mealImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  macrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  macroValue: {
    color: '#B0BEC5',
  },

  // Empty State
  emptyCard: {
    padding: 48,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    color: '#E8EEF2',
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    color: '#90A4AE',
    textAlign: 'center',
  },

  // Info Card
  infoCard: {
    padding: 20,
    borderRadius: 20,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoCardBadge: {
    color: '#64B5F6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoCardText: {
    color: '#90CAF9',
    lineHeight: 20,
  },
});
