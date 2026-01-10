import React, { useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Alert,
} from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { haptics } from '../../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type MealType = 'breakfast' | 'lunch' | 'dinner';

interface Ingredient {
  name: string;
  calories: number;
  amount: string;
  icon: string;
  iconColor: string;
  lowConfidence?: boolean;
}

interface MealConfirmationScreenProps {
  imageUri: string;
  analysisResult: {
    food_name: string;
    confidence: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    ingredients?: Ingredient[];
  };
  onRetake: () => void;
  onConfirm: (mealData: any) => void;
  initialMealType?: MealType;
}

const MEAL_TYPE_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
];

const getMealWindowForHour = (hour: number): MealType => {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  return 'dinner';
};

export default function MealConfirmationScreen({
  imageUri,
  analysisResult,
  onRetake,
  onConfirm,
  initialMealType,
}: MealConfirmationScreenProps) {
  const insets = useSafeAreaInsets();
  const { theme, isDark, appColors } = useTheme();
  const { user } = useUser();
  const [mealName, setMealName] = useState(analysisResult.food_name?.trim() || 'Meal');
  const [mealType, setMealType] = useState<MealType>(
    initialMealType || getMealWindowForHour(new Date().getHours())
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const normalizedMacros = useMemo(() => {
    const toFiniteNumber = (value: unknown) => {
      if (value === null || value === undefined) return null;
      const cleaned = typeof value === 'string' ? value.replace(/[^\d.-]/g, '') : value;
      const numeric = Number(cleaned);
      return Number.isFinite(numeric) ? numeric : null;
    };

    const protein = toFiniteNumber(analysisResult.protein_g);
    const carbs = toFiniteNumber(analysisResult.carbs_g);
    const fat = toFiniteNumber(analysisResult.fat_g);
    let calories = toFiniteNumber(analysisResult.calories);

    if (!Number.isFinite(calories) && [protein, carbs, fat].every((val) => Number.isFinite(val))) {
      calories = (protein as number) * 4 + (carbs as number) * 4 + (fat as number) * 9;
    }

    return {
      calories,
      protein,
      carbs,
      fat,
    };
  }, [analysisResult]);

  const totalCalories = Number.isFinite(normalizedMacros.calories)
    ? Math.round(normalizedMacros.calories as number)
    : 0;
  const mainCalories = Math.round(totalCalories * 0.6);
  const sideCalories = Math.round(totalCalories * 0.3);
  const otherCalories = Math.max(0, totalCalories - mainCalories - sideCalories);

  // Generate mock ingredients if not provided
  const ingredients: Ingredient[] = analysisResult.ingredients || [
    {
      name: 'Main Item',
      calories: mainCalories,
      amount: '1 serving',
      icon: 'food',
      iconColor: '#f97316',
    },
    {
      name: 'Side',
      calories: sideCalories,
      amount: '1/2 cup',
      icon: 'food-variant',
      iconColor: '#22c55e',
    },
    {
      name: 'Other',
      calories: otherCalories,
      amount: '1 tbsp',
      icon: 'food-drumstick',
      iconColor: '#eab308',
      lowConfidence: true,
    },
  ];

  const handleConfirm = async () => {
    const trimmedName = mealName.trim();
    const caloriesValue = normalizedMacros.calories;
    if (!trimmedName) {
      haptics.warning();
      Alert.alert('Missing meal name', 'Please enter a meal name before saving.');
      return;
    }
    if (!Number.isFinite(caloriesValue)) {
      haptics.warning();
      Alert.alert('Missing calories', 'Please re-run the analysis before saving.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onConfirm({
        food_name: trimmedName,
        meal_type: mealType,
        calories: caloriesValue,
        protein_g: normalizedMacros.protein,
        carbs_g: normalizedMacros.carbs,
        fat_g: normalizedMacros.fat,
        confidence: analysisResult.confidence,
      });
      // Success haptic after meal is logged
      haptics.success();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmPress = () => {
    if (isSubmitting) return;
    haptics.tap();
    Alert.alert(
      'Log this meal?',
      'This will save the meal to your log.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Meal', style: 'default', onPress: handleConfirm },
      ]
    );
  };

  const confidencePercent = Math.round(analysisResult.confidence * 100);
  const mealTargets = user?.profile?.meal_targets?.windows?.[mealType] || null;

  const formatDelta = (value: number) => `${value > 0 ? '+' : ''}${value}`;
  const buildDelta = (value: number, target: number) => {
    const delta = Math.round(value - target);
    return {
      delta,
      text: formatDelta(delta),
      isOver: delta > 0,
    };
  };

  const calorieDelta =
    mealTargets && Number.isFinite(normalizedMacros.calories)
      ? buildDelta(normalizedMacros.calories as number, mealTargets.calories)
      : null;
  const proteinDelta =
    mealTargets && Number.isFinite(normalizedMacros.protein)
      ? buildDelta(normalizedMacros.protein as number, mealTargets.protein_g)
      : null;
  const carbsDelta =
    mealTargets && Number.isFinite(normalizedMacros.carbs)
      ? buildDelta(normalizedMacros.carbs as number, mealTargets.carbs_g)
      : null;
  const fatDelta =
    mealTargets && Number.isFinite(normalizedMacros.fat)
      ? buildDelta(normalizedMacros.fat as number, mealTargets.fat_g)
      : null;

  const buttonColor = isDark ? '#FFFFFF' : '#000000';
  const buttonTextColor = isDark ? '#000000' : '#FFFFFF';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Image */}
        <View style={styles.heroContainer}>
          <Image source={{ uri: imageUri }} style={styles.heroImage} />
          <View style={styles.heroGradient} />

          {/* Top App Bar */}
          <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
            <TouchableOpacity
              style={styles.topBarButton}
              onPress={onRetake}
              activeOpacity={0.7}
            >
              <IconButton icon="arrow-left" iconColor="#FFFFFF" size={24} />
            </TouchableOpacity>
            <View style={styles.topBarActions}>
              <TouchableOpacity style={styles.topBarButton} activeOpacity={0.7}>
                <IconButton icon="crop" iconColor="#FFFFFF" size={24} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.topBarButton} activeOpacity={0.7}>
                <IconButton icon="dots-vertical" iconColor="#FFFFFF" size={24} />
              </TouchableOpacity>
            </View>
          </View>

          {/* AI Confidence Badge */}
          <View style={[styles.confidenceBadge, { borderColor: `${theme.colors.primary}50` }]}>
            <IconButton
              icon="auto-fix"
              iconColor={theme.colors.primary}
              size={16}
              style={styles.confidenceIcon}
            />
            <Text style={styles.confidenceText}>AI Confidence: {confidencePercent}%</Text>
          </View>
        </View>

        {/* Nutrition Summary Card */}
        <View style={[styles.nutritionCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.nutritionHeader}>
            <View>
              <Text style={[styles.energyLabel, { color: theme.colors.onSurfaceVariant }]}>
                Total Energy
              </Text>
              <Text style={[styles.caloriesValue, { color: theme.colors.onSurface }]}>
                {Number.isFinite(normalizedMacros.calories) ? Math.round(normalizedMacros.calories as number) : '--'}{' '}
                <Text style={[styles.caloriesUnit, { color: theme.colors.onSurfaceVariant }]}>
                  kcal
                </Text>
              </Text>
            </View>
            {/* Macro pie chart placeholder */}
            <View style={[styles.macroChart, { borderColor: theme.colors.surfaceVariant }]}>
              <View style={[styles.macroChartSegment, { borderTopColor: theme.colors.primary }]} />
            </View>
          </View>

          <View style={[styles.macroGrid, { borderTopColor: theme.colors.outline }]}>
            <View style={styles.macroItem}>
              <View style={styles.macroHeader}>
                <View style={[styles.macroDot, { backgroundColor: theme.colors.primary }]} />
                <Text style={[styles.macroLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Protein
                </Text>
              </View>
              <Text style={[styles.macroValue, { color: theme.colors.onSurface }]}>
                {Number.isFinite(normalizedMacros.protein) ? `${Math.round(normalizedMacros.protein as number)}g` : '--'}
              </Text>
            </View>
            <View style={styles.macroItem}>
              <View style={styles.macroHeader}>
                <View style={[styles.macroDot, { backgroundColor: '#a855f7' }]} />
                <Text style={[styles.macroLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Carbs
                </Text>
              </View>
              <Text style={[styles.macroValue, { color: theme.colors.onSurface }]}>
                {Number.isFinite(normalizedMacros.carbs) ? `${Math.round(normalizedMacros.carbs as number)}g` : '--'}
              </Text>
            </View>
            <View style={styles.macroItem}>
              <View style={styles.macroHeader}>
                <View style={[styles.macroDot, { backgroundColor: '#f97316' }]} />
                <Text style={[styles.macroLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Fats
                </Text>
              </View>
              <Text style={[styles.macroValue, { color: theme.colors.onSurface }]}>
                {Number.isFinite(normalizedMacros.fat) ? `${Math.round(normalizedMacros.fat as number)}g` : '--'}
              </Text>
            </View>
          </View>
        </View>

        {mealTargets ? (
          <View style={[styles.targetCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.targetHeader}>
              <View>
                <Text style={[styles.targetTitle, { color: theme.colors.onSurface }]}>
                  {mealType.charAt(0).toUpperCase() + mealType.slice(1)} Targets
                </Text>
                <Text style={[styles.targetSubtitle, { color: theme.colors.onSurfaceVariant }]}>
                  Compare this meal to your target
                </Text>
              </View>
              <IconButton icon="target" size={18} iconColor={theme.colors.primary} />
            </View>
            <View style={styles.targetGrid}>
              <View style={styles.targetItem}>
                <Text style={[styles.targetLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Calories
                </Text>
                <Text style={[styles.targetValue, { color: theme.colors.onSurface }]}>
                  {mealTargets.calories} kcal
                </Text>
                {calorieDelta && (
                  <Text
                    style={[
                      styles.targetDelta,
                      { color: calorieDelta.isOver ? '#FF6B6B' : '#4CAF50' },
                    ]}
                  >
                    {calorieDelta.text} kcal
                  </Text>
                )}
              </View>
              <View style={styles.targetItem}>
                <Text style={[styles.targetLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Protein
                </Text>
                <Text style={[styles.targetValue, { color: theme.colors.onSurface }]}>
                  {mealTargets.protein_g}g
                </Text>
                {proteinDelta && (
                  <Text
                    style={[
                      styles.targetDelta,
                      { color: proteinDelta.isOver ? '#FF6B6B' : '#4CAF50' },
                    ]}
                  >
                    {proteinDelta.text}g
                  </Text>
                )}
              </View>
              <View style={styles.targetItem}>
                <Text style={[styles.targetLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Carbs
                </Text>
                <Text style={[styles.targetValue, { color: theme.colors.onSurface }]}>
                  {mealTargets.carbs_g}g
                </Text>
                {carbsDelta && (
                  <Text
                    style={[
                      styles.targetDelta,
                      { color: carbsDelta.isOver ? '#FF6B6B' : '#4CAF50' },
                    ]}
                  >
                    {carbsDelta.text}g
                  </Text>
                )}
              </View>
              <View style={styles.targetItem}>
                <Text style={[styles.targetLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Fat
                </Text>
                <Text style={[styles.targetValue, { color: theme.colors.onSurface }]}>
                  {mealTargets.fat_g}g
                </Text>
                {fatDelta && (
                  <Text
                    style={[
                      styles.targetDelta,
                      { color: fatDelta.isOver ? '#FF6B6B' : '#4CAF50' },
                    ]}
                  >
                    {fatDelta.text}g
                  </Text>
                )}
              </View>
            </View>
          </View>
        ) : null}

        {/* Meal Name Input */}
        <View style={styles.formSection}>
          <Text style={[styles.formLabel, { color: theme.colors.onSurfaceVariant }]}>
            Meal Name
          </Text>
          <View style={[styles.inputContainer, { backgroundColor: isDark ? theme.colors.surfaceVariant : appColors.surface }]}>
            <TextInput
              style={[styles.textInput, { color: theme.colors.onSurface }]}
              value={mealName}
              onChangeText={setMealName}
              placeholder="Enter meal name"
              placeholderTextColor={theme.colors.onSurfaceVariant}
            />
            <IconButton
              icon="pencil"
              iconColor={theme.colors.onSurfaceVariant}
              size={20}
              style={styles.inputIcon}
            />
          </View>
        </View>

        {/* Meal Type Selector */}
        <View style={styles.formSection}>
          <Text style={[styles.formLabel, { color: theme.colors.onSurfaceVariant }]}>
            Meal Type
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.mealTypeContainer}
          >
            {MEAL_TYPE_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.mealTypeChip,
                  mealType === option.value
                    ? { backgroundColor: theme.colors.primary }
                    : { backgroundColor: isDark ? theme.colors.surfaceVariant : appColors.surface },
                ]}
                onPress={() => {
                  haptics.selection();
                  setMealType(option.value);
                }}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.mealTypeText,
                    mealType === option.value
                      ? { color: isDark ? theme.colors.background : appColors.text, fontWeight: 'bold' }
                      : { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Ingredients List */}
        <View style={styles.formSection}>
          <View style={styles.ingredientsHeader}>
            <Text style={[styles.formLabel, { color: theme.colors.onSurfaceVariant }]}>
              Ingredients Detected
            </Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={[styles.addItemText, { color: theme.colors.primary }]}>
                ADD ITEM
              </Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.ingredientsList, { backgroundColor: theme.colors.surface }]}>
            {ingredients.map((ingredient, index) => (
              <View
                key={index}
                style={[
                  styles.ingredientItem,
                  index < ingredients.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: theme.colors.outline,
                  },
                  ingredient.lowConfidence && {
                    backgroundColor: isDark ? 'rgba(234, 179, 8, 0.1)' : '#fef9c3',
                  },
                ]}
              >
                <View style={styles.ingredientLeft}>
                  <View
                    style={[
                      styles.ingredientIcon,
                      { backgroundColor: isDark ? `${ingredient.iconColor}30` : `${ingredient.iconColor}20` },
                    ]}
                  >
                    <IconButton
                      icon={ingredient.icon as any}
                      iconColor={ingredient.iconColor}
                      size={20}
                      style={styles.ingredientIconButton}
                    />
                  </View>
                  <View>
                    <View style={styles.ingredientNameRow}>
                      <Text style={[styles.ingredientName, { color: theme.colors.onSurface }]}>
                        {ingredient.name}
                      </Text>
                      {ingredient.lowConfidence && (
                        <IconButton
                          icon="alert"
                          iconColor="#eab308"
                          size={14}
                          style={styles.warningIcon}
                        />
                      )}
                    </View>
                    <Text style={[styles.ingredientCalories, { color: theme.colors.onSurfaceVariant }]}>
                      ~{ingredient.calories} kcal
                    </Text>
                  </View>
                </View>
                <View style={styles.ingredientRight}>
                  <Text style={[styles.ingredientAmount, { color: theme.colors.onSurfaceVariant }]}>
                    {ingredient.amount}
                  </Text>
                  <IconButton
                    icon="pencil"
                    iconColor={theme.colors.onSurfaceVariant}
                    size={18}
                    style={styles.editIcon}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Action Buttons */}
        <View
          style={[
            styles.actionBar,
            {
              paddingBottom: insets.bottom + 16,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.retakeButton, { backgroundColor: isDark ? theme.colors.surfaceVariant : appColors.surfaceAlt }]}
            onPress={onRetake}
            activeOpacity={0.7}
          >
            <IconButton icon="camera" iconColor={theme.colors.onSurface} size={24} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: buttonColor }]}
            onPress={handleConfirmPress}
            activeOpacity={0.8}
            disabled={isSubmitting}
          >
            <IconButton icon="check" iconColor={buttonTextColor} size={24} />
            <Text style={[styles.confirmText, { color: buttonTextColor }]}>
              {isSubmitting ? 'Saving...' : 'Confirm & Log Meal'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroContainer: {
    height: 320,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    zIndex: 10,
  },
  topBarButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarActions: {
    flexDirection: 'row',
    gap: 8,
  },
  confidenceBadge: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 50,
    borderWidth: 1,
  },
  confidenceIcon: {
    margin: 0,
    marginRight: 4,
  },
  confidenceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  nutritionCard: {
    marginHorizontal: 16,
    marginTop: -16,
    borderRadius: 16,
    padding: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  nutritionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  energyLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  caloriesValue: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  caloriesUnit: {
    fontSize: 16,
    fontWeight: 'normal',
  },
  macroChart: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 6,
    transform: [{ rotate: '45deg' }],
  },
  macroChartSegment: {
    position: 'absolute',
    top: -6,
    left: -6,
    right: -6,
    bottom: -6,
    borderRadius: 28,
    borderWidth: 6,
    borderColor: 'transparent',
    borderTopWidth: 6,
    borderRightWidth: 6,
  },
  macroGrid: {
    flexDirection: 'row',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  macroItem: {
    flex: 1,
  },
  macroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  macroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  macroLabel: {
    fontSize: 12,
  },
  macroValue: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  targetCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  targetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  targetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  targetSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  targetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  targetItem: {
    flexBasis: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  targetLabel: {
    fontSize: 11,
    letterSpacing: 0.4,
  },
  targetValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  targetDelta: {
    fontSize: 12,
    fontWeight: '600',
  },
  formSection: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    paddingVertical: 16,
  },
  inputIcon: {
    margin: 0,
  },
  mealTypeContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  mealTypeChip: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 50,
  },
  mealTypeText: {
    fontSize: 14,
  },
  ingredientsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  addItemText: {
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  ingredientsList: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  ingredientLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  ingredientIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  ingredientIconButton: {
    margin: 0,
  },
  ingredientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ingredientName: {
    fontSize: 15,
    fontWeight: '500',
  },
  warningIcon: {
    margin: 0,
    marginLeft: 4,
  },
  ingredientCalories: {
    fontSize: 12,
    marginTop: 2,
  },
  ingredientRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ingredientAmount: {
    fontSize: 14,
    marginRight: 4,
  },
  editIcon: {
    margin: 0,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 24,
    marginTop: 20,
    gap: 12,
  },
  retakeButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  confirmText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
