import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Card from './Card';
import { useTheme } from '../context/ThemeContext';
import { haptics } from '../utils/haptics';

type MealType = 'breakfast' | 'lunch' | 'dinner';

interface Meal {
  id: string;
  food_name: string;
  calories: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  image_url?: string;
  logged_at: string;
  meal_type: MealType;
}

interface DailyMealsCardProps {
  meals: Meal[];
  isAnalyzing?: boolean;
  analyzingMealType?: MealType | null;
  onMealPress?: (meal: Meal) => void;
}

const MEAL_SECTIONS: { type: MealType; label: string }[] = [
  { type: 'breakfast', label: 'Breakfast' },
  { type: 'lunch', label: 'Lunch' },
  { type: 'dinner', label: 'Dinner' },
];

export const DailyMealsCard: React.FC<DailyMealsCardProps> = ({
  meals,
  isAnalyzing = false,
  analyzingMealType = null,
  onMealPress,
}) => {
  const navigation = useNavigation();
  const { appColors, isDark } = useTheme();

  const getMealsByType = (type: MealType) =>
    meals.filter(m => m.meal_type === type);

  const handleAddMeal = (mealType: MealType) => {
    haptics.tap();
    navigation.navigate('FoodTracking' as never, { mealType } as never);
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <Card variant="primary">
      {MEAL_SECTIONS.map((section, index) => {
        const sectionMeals = getMealsByType(section.type);
        const showAnalyzing = isAnalyzing && analyzingMealType === section.type;
        const addButtonColor = isDark ? '#FFFFFF' : '#000000';
        const addButtonBackground = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)';

        return (
          <View key={section.type}>
            {/* Section Header */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
                {section.label}
              </Text>
              <TouchableOpacity
                onPress={() => handleAddMeal(section.type)}
                style={[styles.addButton, { backgroundColor: addButtonBackground }]}
                accessibilityLabel={`Add ${section.label} meal`}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={16}
                  color={addButtonColor}
                />
                <Text style={[styles.addButtonText, { color: addButtonColor }]}>
                  Add
                </Text>
              </TouchableOpacity>
            </View>

            {/* Logged Meals */}
            {sectionMeals.map(meal => {
              const canOpenMeal = Boolean(meal.image_url && onMealPress);

              return (
              <View key={meal.id} style={styles.mealRow}>
                {meal.image_url ? (
                  canOpenMeal ? (
                    <TouchableOpacity
                      style={styles.thumbnailButton}
                      onPress={() => {
                        haptics.tap();
                        onMealPress?.(meal);
                      }}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel={`View details for ${meal.food_name}`}
                    >
                      <Image
                        source={{ uri: meal.image_url }}
                        style={styles.thumbnailImage}
                      />
                    </TouchableOpacity>
                  ) : (
                    <Image
                      source={{ uri: meal.image_url }}
                      style={styles.thumbnail}
                    />
                  )
                ) : (
                  <View style={[styles.thumbnail, styles.placeholderThumb]}>
                    <MaterialCommunityIcons
                      name="food"
                      size={24}
                      color={appColors.cardTextMuted}
                    />
                  </View>
                )}
                <View style={styles.mealInfo}>
                  <Text
                    style={[styles.mealName, { color: appColors.cardText }]}
                    numberOfLines={1}
                  >
                    {meal.food_name}
                  </Text>
                  <Text style={[styles.mealCalories, { color: appColors.cardTextMuted }]}>
                    {Math.round(meal.calories)} cal
                  </Text>
                </View>
                <Text style={[styles.mealTime, { color: appColors.cardTextMuted }]}>
                  {formatTime(meal.logged_at)}
                </Text>
              </View>
              );
            })}

            {/* Analyzing State */}
            {showAnalyzing && (
              <View style={styles.mealRow}>
                <View style={[styles.thumbnail, styles.analyzingThumb]}>
                  <ActivityIndicator size="small" color={appColors.primary} />
                </View>
                <View style={styles.mealInfo}>
                  <Text style={[styles.mealName, { color: appColors.cardText }]}>
                    Analyzing food...
                  </Text>
                </View>
              </View>
            )}

            {/* Section Divider */}
            {index < MEAL_SECTIONS.length - 1 && (
              <View style={[styles.divider, { backgroundColor: appColors.divider }]} />
            )}
          </View>
        );
      })}
    </Card>
  );
};

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  sectionTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  addButtonText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#E5E5E7',
  },
  thumbnailButton: {
    width: 48,
    height: 48,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#E5E5E7',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  placeholderThumb: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyzingThumb: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  mealInfo: {
    flex: 1,
  },
  mealName: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 15,
  },
  mealCalories: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    marginTop: 2,
  },
  mealTime: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
});

export default DailyMealsCard;
