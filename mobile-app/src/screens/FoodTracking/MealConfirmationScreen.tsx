import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Alert,
  LayoutAnimation,
  Platform,
  UIManager,
  Pressable,
  KeyboardAvoidingView,
  Modal,
  Animated as RNAnimated,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { haptics } from '../../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type MealType = 'breakfast' | 'lunch' | 'dinner';

interface Ingredient {
  id: string;
  name: string;
  calories: number;
  amount: string;
  icon: string;
  iconColor: string;
  confidence?: number;
  isUserModified?: boolean;
  isUserAdded?: boolean;
  originalData?: {
    name: string;
    amount: string;
    calories: number;
  };
}

interface EditableMacros {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
}

// Confidence color helper
const getConfidenceColor = (confidence?: number): string => {
  if (confidence === undefined || confidence === null) return '#9ca3af';
  if (confidence >= 0.85) return '#22c55e';
  if (confidence >= 0.60) return '#f59e0b';
  return '#ef4444';
};

// Confidence badge text
const getConfidenceLabel = (confidence?: number): string => {
  if (confidence === undefined || confidence === null) return '';
  if (confidence >= 0.85) return 'Verified';
  if (confidence >= 0.60) return 'Review';
  return 'Uncertain';
};

// Raw ingredient from Gemini response
interface GeminiIngredient {
  name?: string;
  amount?: string;
  calories?: number;
  confidence?: number;
}

interface MealConfirmationScreenProps {
  imageUri: string | null;
  analysisResult: {
    food_name: string;
    confidence: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    ingredients?: GeminiIngredient[];
    source?: 'photo' | 'barcode';
    barcode?: string;
    brand?: string;
    serving_size?: string;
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

  // Editable macros state
  const [editableMacros, setEditableMacros] = useState<EditableMacros>({
    calories: null,
    protein: null,
    carbs: null,
    fat: null,
  });

  // Editable ingredients state
  const [editableIngredients, setEditableIngredients] = useState<Ingredient[]>([]);

  // Track which ingredient is being edited
  const [editingIngredientId, setEditingIngredientId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const confirmButtonScale = useRef(new RNAnimated.Value(1)).current;
  const savingOpacity = useRef(new RNAnimated.Value(0)).current;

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

  // Initialize editable macros from normalized values
  useEffect(() => {
    const normalizeMacro = (value: number | null) =>
      Number.isFinite(value) ? Math.round(value as number) : null;

    setEditableMacros({
      calories: normalizeMacro(normalizedMacros.calories),
      protein: normalizeMacro(normalizedMacros.protein),
      carbs: normalizeMacro(normalizedMacros.carbs),
      fat: normalizeMacro(normalizedMacros.fat),
    });
  }, [normalizedMacros]);

  // Initialize editable ingredients from analysis result
  useEffect(() => {
    const rawIngredients = Array.isArray(analysisResult.ingredients)
      ? analysisResult.ingredients.slice(0, 8)
      : [];
    const ingredients = rawIngredients.map((ing, index) => {
      const name = typeof ing?.name === 'string' ? ing.name.trim() : '';
      const amount = typeof ing?.amount === 'string' ? ing.amount.trim() : '';
      const caloriesValue = Number(ing?.calories);
      const confidenceValue = Number(ing?.confidence);
      const calories = Number.isFinite(caloriesValue) ? caloriesValue : 0;
      const confidence = Number.isFinite(confidenceValue) ? confidenceValue : undefined;

      return {
        id: `${Date.now()}-${index}`,
        name: name || 'Unknown',
        amount: amount || '1 serving',
        calories,
        confidence,
        icon: 'food',
        iconColor: getConfidenceColor(confidence),
        originalData: {
          name: name || 'Unknown',
          amount: amount || '1 serving',
          calories,
        },
      };
    });
    setEditableIngredients(ingredients);
    setEditingIngredientId(null);
  }, [analysisResult.ingredients]);

  // Ingredient manipulation functions
  const addIngredient = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    haptics.selection();
    const newIngredient: Ingredient = {
      id: Date.now().toString(),
      name: '',
      amount: '1 serving',
      calories: 0,
      icon: 'food-variant',
      iconColor: '#9ca3af',
      isUserAdded: true,
    };
    setEditableIngredients(prev => [...prev, newIngredient]);
    setEditingIngredientId(newIngredient.id);
  };

  const updateIngredient = (id: string, field: keyof Ingredient, value: any) => {
    setEditableIngredients(prev =>
      prev.map(ing =>
        ing.id === id
          ? { ...ing, [field]: value, isUserModified: true }
          : ing
      )
    );
  };

  const removeIngredient = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
    setEditableIngredients(prev => prev.filter(ing => ing.id !== id));
    if (editingIngredientId === id) {
      setEditingIngredientId(null);
    }
  };

  const confirmRemoveIngredient = (id: string) => {
    Alert.alert(
      'Delete ingredient?',
      'This will remove it from your list.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            haptics.warning();
            removeIngredient(id);
          },
        },
      ]
    );
  };

  const resetIngredient = (id: string) => {
    setEditableIngredients(prev =>
      prev.map(ing => {
        if (ing.id === id && ing.originalData) {
          return {
            ...ing,
            name: ing.originalData.name,
            amount: ing.originalData.amount,
            calories: ing.originalData.calories,
            isUserModified: false,
          };
        }
        return ing;
      })
    );
  };

  // Macro change handler with validation
  const handleMacroChange = (field: keyof EditableMacros, text: string) => {
    const cleaned = text.replace(/[^\d]/g, '');
    if (cleaned === '') {
      setEditableMacros(prev => ({ ...prev, [field]: null }));
      return;
    }
    const numericValue = Number(cleaned);
    if (Number.isFinite(numericValue)) {
      setEditableMacros(prev => ({ ...prev, [field]: numericValue }));
    }
  };

  const handleConfirm = async () => {
    const trimmedName = mealName.trim();
    const caloriesValue = editableMacros.calories;
    if (!trimmedName) {
      haptics.warning();
      Alert.alert('Missing meal name', 'Please enter a meal name before saving.');
      return;
    }
    if (!Number.isFinite(caloriesValue)) {
      haptics.warning();
      Alert.alert('Missing calories', 'Please enter calories before saving.');
      return;
    }

    // Show saving screen
    setIsSaving(true);
    setIsSubmitting(true);
    RNAnimated.timing(savingOpacity, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();

    try {
      await onConfirm({
        food_name: trimmedName,
        meal_type: mealType,
        calories: caloriesValue,
        protein_g: editableMacros.protein,
        carbs_g: editableMacros.carbs,
        fat_g: editableMacros.fat,
        confidence: analysisResult.confidence,
        // Barcode metadata (if from barcode scan)
        source: analysisResult.source || 'photo',
        barcode: analysisResult.barcode,
        brand: analysisResult.brand,
      });
      // Success haptic after meal is logged
      haptics.success();
    } catch (error) {
      // Hide saving screen on error
      RNAnimated.timing(savingOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setIsSaving(false);
      });
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmPress = () => {
    if (isSubmitting || isSaving) return;
    haptics.tap();
    handleConfirm();
  };

  const handleConfirmPressIn = () => {
    RNAnimated.spring(confirmButtonScale, {
      toValue: 0.95,
      speed: 50,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  };

  const handleConfirmPressOut = () => {
    RNAnimated.spring(confirmButtonScale, {
      toValue: 1,
      speed: 30,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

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
    mealTargets && Number.isFinite(editableMacros.calories)
      ? buildDelta(editableMacros.calories as number, mealTargets.calories)
      : null;
  const proteinDelta =
    mealTargets && Number.isFinite(editableMacros.protein)
      ? buildDelta(editableMacros.protein as number, mealTargets.protein_g)
      : null;
  const carbsDelta =
    mealTargets && Number.isFinite(editableMacros.carbs)
      ? buildDelta(editableMacros.carbs as number, mealTargets.carbs_g)
      : null;
  const fatDelta =
    mealTargets && Number.isFinite(editableMacros.fat)
      ? buildDelta(editableMacros.fat as number, mealTargets.fat_g)
      : null;

  const buttonColor = isDark ? '#FFFFFF' : '#000000';
  const buttonTextColor = isDark ? '#000000' : '#FFFFFF';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'height' : undefined}
        keyboardVerticalOffset={insets.top}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 120 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        {/* Hero Image */}
        <View style={styles.heroContainer}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.heroImage} />
          ) : (
            <View style={[styles.heroImage, styles.heroPlaceholder]}>
              <IconButton icon="barcode" iconColor="#9ca3af" size={64} style={{ margin: 0 }} />
              {analysisResult.brand && (
                <Text style={styles.heroPlaceholderBrand}>{analysisResult.brand}</Text>
              )}
            </View>
          )}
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
          </View>
        </View>

        {/* Nutrition Summary Card */}
        <View style={[styles.nutritionCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.nutritionHeader}>
            <View>
              <Text style={[styles.energyLabel, { color: theme.colors.onSurfaceVariant }]}>
                Total Energy
              </Text>
              <View style={styles.caloriesInputRow}>
                <TextInput
                  style={[styles.caloriesInput, { color: theme.colors.onSurface }]}
                  value={editableMacros.calories !== null ? String(editableMacros.calories) : ''}
                  onChangeText={(text) => handleMacroChange('calories', text)}
                  keyboardType="number-pad"
                  placeholder="--"
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  selectTextOnFocus
                />
                <Text style={[styles.caloriesUnit, { color: theme.colors.onSurfaceVariant }]}>
                  kcal
                </Text>
              </View>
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
              <View style={styles.macroInputRow}>
                <TextInput
                  style={[styles.macroInput, { color: theme.colors.onSurface }]}
                  value={editableMacros.protein !== null ? String(editableMacros.protein) : ''}
                  onChangeText={(text) => handleMacroChange('protein', text)}
                  keyboardType="number-pad"
                  placeholder="--"
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  selectTextOnFocus
                />
                <Text style={[styles.macroUnitText, { color: theme.colors.onSurface }]}>g</Text>
              </View>
            </View>
            <View style={styles.macroItem}>
              <View style={styles.macroHeader}>
                <View style={[styles.macroDot, { backgroundColor: '#a855f7' }]} />
                <Text style={[styles.macroLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Carbs
                </Text>
              </View>
              <View style={styles.macroInputRow}>
                <TextInput
                  style={[styles.macroInput, { color: theme.colors.onSurface }]}
                  value={editableMacros.carbs !== null ? String(editableMacros.carbs) : ''}
                  onChangeText={(text) => handleMacroChange('carbs', text)}
                  keyboardType="number-pad"
                  placeholder="--"
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  selectTextOnFocus
                />
                <Text style={[styles.macroUnitText, { color: theme.colors.onSurface }]}>g</Text>
              </View>
            </View>
            <View style={styles.macroItem}>
              <View style={styles.macroHeader}>
                <View style={[styles.macroDot, { backgroundColor: '#f97316' }]} />
                <Text style={[styles.macroLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Fats
                </Text>
              </View>
              <View style={styles.macroInputRow}>
                <TextInput
                  style={[styles.macroInput, { color: theme.colors.onSurface }]}
                  value={editableMacros.fat !== null ? String(editableMacros.fat) : ''}
                  onChangeText={(text) => handleMacroChange('fat', text)}
                  keyboardType="number-pad"
                  placeholder="--"
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  selectTextOnFocus
                />
                <Text style={[styles.macroUnitText, { color: theme.colors.onSurface }]}>g</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Meal Name Input */}
        <View style={styles.formSection}>
          <Text style={[styles.formLabel, { color: theme.colors.onSurfaceVariant }]}>
            Meal Name
          </Text>
          <View style={[styles.inputContainer, { backgroundColor: isDark ? theme.colors.surfaceVariant : appColors.surface }]}>
            <TextInput
              style={[styles.textInput, styles.textInputMultiline, { color: theme.colors.onSurface }]}
              value={mealName}
              onChangeText={setMealName}
              placeholder="Enter meal name"
              placeholderTextColor={theme.colors.onSurfaceVariant}
              multiline
              numberOfLines={2}
              textAlignVertical="center"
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

        {/* Ingredients List */}
        <View style={styles.formSection}>
          <View style={styles.ingredientsHeader}>
            <Text style={[styles.formLabel, { color: theme.colors.onSurfaceVariant }]}>
              {editableIngredients.length > 0 ? 'Ingredients Detected' : 'No Ingredients Detected'}
            </Text>
            <TouchableOpacity onPress={addIngredient} activeOpacity={0.7}>
              <Text style={[styles.addItemText, { color: theme.colors.primary }]}>
                + ADD ITEM
              </Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.ingredientsList, { backgroundColor: theme.colors.surface }]}>
            {editableIngredients.length === 0 ? (
              <View style={styles.emptyIngredientsState}>
                <Text style={[styles.emptyIngredientsText, { color: theme.colors.onSurfaceVariant }]}>
                  No ingredients detected. Tap "+ ADD ITEM" to add manually.
                </Text>
              </View>
            ) : (
              editableIngredients.map((ingredient, index) => {
                const isEditing = editingIngredientId === ingredient.id;
                const isLowConfidence = ingredient.confidence !== undefined && ingredient.confidence < 0.60;
                const confidenceLabel = getConfidenceLabel(ingredient.confidence);

                return (
                  <View
                    key={ingredient.id}
                    style={[
                      styles.ingredientItem,
                      index < editableIngredients.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: theme.colors.outline,
                      },
                      isLowConfidence && {
                        backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2',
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
                      <View style={styles.ingredientContent}>
                        {isEditing ? (
                          <>
                            <TextInput
                              style={[styles.ingredientNameInput, { color: theme.colors.onSurface, backgroundColor: isDark ? theme.colors.surfaceVariant : '#f5f5f5' }]}
                              value={ingredient.name}
                              onChangeText={(text) => updateIngredient(ingredient.id, 'name', text)}
                              placeholder="Ingredient name"
                              placeholderTextColor={theme.colors.onSurfaceVariant}
                              autoFocus={ingredient.isUserAdded}
                            />
                            <View style={styles.ingredientEditRow}>
                              <TextInput
                                style={[styles.ingredientAmountInput, { color: theme.colors.onSurface, backgroundColor: isDark ? theme.colors.surfaceVariant : '#f5f5f5' }]}
                                value={ingredient.amount}
                                onChangeText={(text) => updateIngredient(ingredient.id, 'amount', text)}
                                placeholder="Amount"
                                placeholderTextColor={theme.colors.onSurfaceVariant}
                              />
                              <TextInput
                                style={[styles.ingredientCaloriesInput, { color: theme.colors.onSurface, backgroundColor: isDark ? theme.colors.surfaceVariant : '#f5f5f5' }]}
                                value={String(ingredient.calories)}
                                onChangeText={(text) => {
                                  const num = parseInt(text) || 0;
                                  updateIngredient(ingredient.id, 'calories', num);
                                }}
                                keyboardType="number-pad"
                                placeholder="Cal"
                                placeholderTextColor={theme.colors.onSurfaceVariant}
                              />
                              <Text style={[styles.ingredientCaloriesUnit, { color: theme.colors.onSurfaceVariant }]}>kcal</Text>
                            </View>
                          </>
                        ) : (
                          <>
                            <View style={styles.ingredientNameRow}>
                              <Text
                                style={[styles.ingredientName, { color: theme.colors.onSurface }]}
                                numberOfLines={1}
                              >
                                {ingredient.name || 'Unnamed'}
                              </Text>
                              {ingredient.isUserModified && (
                                <MaterialCommunityIcons
                                  name="pencil"
                                  size={12}
                                  color={theme.colors.primary}
                                  style={styles.modifiedIcon}
                                />
                              )}
                            </View>
                            <View style={styles.ingredientMetaRow}>
                              <Text style={[styles.ingredientCalories, { color: theme.colors.onSurfaceVariant }]}>
                                {ingredient.amount} · ~{ingredient.calories} kcal
                              </Text>
                              {confidenceLabel && (
                                <View style={[styles.confidenceBadgeSmall, { backgroundColor: `${ingredient.iconColor}20` }]}>
                                  <Text style={[styles.confidenceBadgeText, { color: ingredient.iconColor }]}>
                                    {confidenceLabel}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </>
                        )}
                      </View>
                    </View>
                    <View style={styles.ingredientActions}>
                      {ingredient.isUserModified && ingredient.originalData && !isEditing && (
                        <Pressable
                          style={({ pressed }) => [
                            styles.actionButton,
                            pressed && styles.actionButtonPressed,
                          ]}
                          onPress={() => {
                            haptics.selection();
                            resetIngredient(ingredient.id);
                          }}
                        >
                          <MaterialCommunityIcons name="restore" size={18} color={theme.colors.primary} />
                        </Pressable>
                      )}
                      <Pressable
                        style={({ pressed }) => [
                          styles.actionButton,
                          pressed && styles.actionButtonPressed,
                        ]}
                        onPress={() => {
                          haptics.selection();
                          setEditingIngredientId(isEditing ? null : ingredient.id);
                        }}
                      >
                        <MaterialCommunityIcons
                          name={isEditing ? 'check' : 'pencil'}
                          size={18}
                          color={isEditing ? '#22c55e' : theme.colors.onSurfaceVariant}
                        />
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [
                          styles.actionButton,
                          pressed && styles.actionButtonPressed,
                        ]}
                        onPress={() => {
                          haptics.tap();
                          confirmRemoveIngredient(ingredient.id);
                        }}
                      >
                        <MaterialCommunityIcons name="delete" size={18} color="#ef4444" />
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Action Buttons */}
      <View
        style={[
          styles.actionBar,
          {
            paddingBottom: insets.bottom,
            backgroundColor: theme.colors.background,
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
        <RNAnimated.View style={{ flex: 1, transform: [{ scale: confirmButtonScale }] }}>
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: buttonColor }]}
            onPress={handleConfirmPress}
            onPressIn={handleConfirmPressIn}
            onPressOut={handleConfirmPressOut}
            activeOpacity={1}
            disabled={isSubmitting || isSaving}
          >
            <IconButton icon="check" iconColor={buttonTextColor} size={24} />
            <Text style={[styles.confirmText, { color: buttonTextColor }]}>
              Confirm & Log Meal
            </Text>
          </TouchableOpacity>
        </RNAnimated.View>
      </View>

      {/* Saving Meal Overlay */}
      <Modal
        visible={isSaving}
        transparent
        animationType="none"
        statusBarTranslucent
      >
        <RNAnimated.View style={[styles.savingOverlay, { opacity: savingOpacity }]}>
          <LinearGradient
            colors={isDark ? ['#1A1A1A', '#2D2D2D', '#1A1A1A'] : ['#FFFFFF', '#F5F5F5', '#FFFFFF']}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={styles.savingGradient}
          >
            <View style={styles.savingContent}>
              <View style={[styles.savingIconWrap, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)' }]}>
                <IconButton
                  icon="check-circle-outline"
                  size={48}
                  iconColor={isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.7)'}
                  style={{ margin: 0 }}
                />
              </View>
              <Text style={[styles.savingTitle, { color: isDark ? '#FFFFFF' : '#1A1A1A' }]}>
                Saving Meal
              </Text>
              <Text style={[styles.savingSubtitle, { color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }]}>
                Adding to your daily log...
              </Text>
            </View>
          </LinearGradient>
        </RNAnimated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardAvoid: {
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
  heroPlaceholder: {
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPlaceholderBrand: {
    color: '#9ca3af',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 8,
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
  textInputMultiline: {
    minHeight: 52,
    maxHeight: 80,
    textAlignVertical: 'center',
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
    gap: 6,
  },
  ingredientName: {
    fontSize: 15,
    fontWeight: '500',
    flexShrink: 1,
  },
  ingredientMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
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
  // Editable macro styles
  caloriesInputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  caloriesInput: {
    fontSize: 36,
    fontWeight: 'bold',
    minWidth: 80,
    padding: 0,
  },
  macroInputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  macroInput: {
    fontSize: 22,
    fontWeight: 'bold',
    minWidth: 40,
    padding: 0,
  },
  macroUnitText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  // Ingredient editing styles
  ingredientContent: {
    flex: 1,
  },
  ingredientEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
  },
  ingredientNameInput: {
    fontSize: 14,
    fontWeight: '500',
    padding: 8,
    borderRadius: 6,
    minWidth: 120,
  },
  ingredientAmountInput: {
    fontSize: 12,
    padding: 6,
    borderRadius: 6,
    flex: 1,
  },
  ingredientCaloriesInput: {
    fontSize: 12,
    padding: 6,
    borderRadius: 6,
    width: 50,
    textAlign: 'center',
  },
  ingredientCaloriesUnit: {
    fontSize: 12,
  },
  ingredientActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonPressed: {
    transform: [{ scale: 0.92 }],
  },
  confidenceBadgeSmall: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  confidenceBadgeText: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  modifiedIcon: {
    marginTop: 2,
  },
  emptyIngredientsState: {
    padding: 24,
    alignItems: 'center',
  },
  emptyIngredientsText: {
    fontSize: 13,
    textAlign: 'center',
  },
  // Saving overlay styles
  savingOverlay: {
    flex: 1,
  },
  savingGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  savingContent: {
    alignItems: 'center',
    gap: 16,
  },
  savingIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  savingTitle: {
    fontSize: 24,
    fontFamily: 'Outfit_600SemiBold',
    textAlign: 'center',
  },
  savingSubtitle: {
    fontSize: 16,
    fontFamily: 'Outfit_400Regular',
    textAlign: 'center',
  },
});
