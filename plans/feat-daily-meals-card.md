# feat: Daily Meals Card on Home Dashboard

## Overview

Add a "Daily Meals Card" to the Home Dashboard that displays Breakfast, Lunch, and Dinner sections. Each section has a "+ Log" button that navigates to the camera screen with the meal type pre-selected. After logging, meals appear in their respective sections with thumbnail, name, calories, and time.

## Design Reference

![pic2 - Daily Meals Card Design](file:///mnt/c/Users/Cameron/Claude%20Code/pictures/pic2.png)
![pic3 - Logged Meal Display](file:///mnt/c/Users/Cameron/Claude%20Code/pictures/pic3.png)

**Visual Design:**
- Card with three horizontal sections separated by lines
- Each section: meal type label (Breakfast/Lunch/Dinner) + "+ Log" button on right
- Logged meals show: thumbnail (left), food name + calories (middle), time (right)
- "Analyzing food..." loading state with progress indicator

## Problem Statement / Motivation

Currently, users log meals via the "Snap" tab which defaults meal type based on time-of-day. This feature:
1. Makes meal logging more intentional by pre-selecting meal type
2. Provides visibility into what meals have been logged today
3. Reduces friction by surfacing meal logging on the Home dashboard

## Proposed Solution

### High-Level Approach

1. **Backend**: Add `meal_type` field to getMeals API response
2. **Navigation**: Pass `mealType` param from Home → FoodTrackingScreen → MealConfirmationScreen
3. **UI**: Create DailyMealsCard component and integrate into HomeScreen

### User Flow

```
Home Screen
    ↓
[Daily Meals Card]
  Breakfast ─────── [+ Log] ← User taps
  Lunch ─────────── [+ Log]
  Dinner ────────── [+ Log]
    ↓
FoodTrackingScreen (Camera)
  params: { mealType: 'breakfast' }
    ↓
Take Photo → Analyze
    ↓
MealConfirmationScreen
  mealType auto-set to 'breakfast'
  (user can still change if needed)
    ↓
Confirm & Log Meal
    ↓
Return to Home → Daily Meals Card updates
  Breakfast
    [thumbnail] Avocado Toast  8:59
                490 cal
```

## Technical Approach

### Files to Modify

| File | Changes |
|------|---------|
| `backend/functions/food/getMeals.js:111-118` | Add `meal_type` to SELECT statement |
| `mobile-app/src/navigation/MainTabNavigator.tsx` | Update `MainTabParamList.FoodTracking` type to accept `mealType` param |
| `mobile-app/src/screens/FoodTracking/FoodTrackingScreen.tsx` | Read `mealType` from route params, pass to MealConfirmationScreen |
| `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx:68-69` | Accept optional `initialMealType` prop, use instead of time-based default |
| `mobile-app/src/screens/Home/HomeScreen.tsx` | Import and render DailyMealsCard |

### New Files to Create

| File | Purpose |
|------|---------|
| `mobile-app/src/components/DailyMealsCard.tsx` | Main card component with meal sections |

### Implementation Details

#### 1. Backend: getMeals.js

```javascript
// backend/functions/food/getMeals.js:111-118
// Add meal_type to SELECT statement
const query = `
  SELECT
    id, food_name, calories, protein_g, carbs_g, fat_g,
    saturated_fat_g, fiber_g, sodium_mg, portion_size,
    confidence, notes, image_url, logged_at, meal_type
  FROM meals
  WHERE user_id = $1
  ...
`;
```

#### 2. Navigation Types

```typescript
// mobile-app/src/navigation/MainTabNavigator.tsx
type MainTabParamList = {
  Home: { toast?: string } | undefined;
  FoodTracking: { mealType?: 'breakfast' | 'lunch' | 'dinner' } | undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined;
};
```

#### 3. FoodTrackingScreen

```typescript
// mobile-app/src/screens/FoodTracking/FoodTrackingScreen.tsx
// Read mealType from route params
const route = useRoute<RouteProp<MainTabParamList, 'FoodTracking'>>();
const initialMealType = route.params?.mealType;

// Pass to MealConfirmationScreen (around line 350-360)
<MealConfirmationScreen
  analysisResult={analysisResult}
  imageUri={imageUri!}
  onRetake={handleRetake}
  initialMealType={initialMealType}  // Add this prop
/>
```

#### 4. MealConfirmationScreen

```typescript
// mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx
interface MealConfirmationScreenProps {
  analysisResult: FoodAnalysisResult | null;
  imageUri: string;
  onRetake: () => void;
  initialMealType?: 'breakfast' | 'lunch' | 'dinner';  // Add this
}

// Update useState (line 68-69)
const [mealType, setMealType] = useState<MealType>(
  initialMealType || getMealWindowForHour(new Date().getHours())
);
```

#### 5. DailyMealsCard Component

```typescript
// mobile-app/src/components/DailyMealsCard.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Card } from './Card';
import { useTheme } from '../context/ThemeContext';
import { haptics } from '../utils/haptics';

type MealType = 'breakfast' | 'lunch' | 'dinner';

interface Meal {
  id: string;
  food_name: string;
  calories: number;
  image_url?: string;
  logged_at: string;
  meal_type: MealType;
}

interface DailyMealsCardProps {
  meals: Meal[];
  isAnalyzing?: boolean;
  analyzingMealType?: MealType | null;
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
}) => {
  const navigation = useNavigation();
  const { appColors } = useTheme();

  const getMealsByType = (type: MealType) =>
    meals.filter(m => m.meal_type === type);

  const handleAddMeal = (mealType: MealType) => {
    haptics.tap();
    navigation.navigate('FoodTracking', { mealType });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <Card variant="primary">
      {MEAL_SECTIONS.map((section, index) => {
        const sectionMeals = getMealsByType(section.type);
        const showAnalyzing = isAnalyzing && analyzingMealType === section.type;

        return (
          <View key={section.type}>
            {/* Section Header */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
                {section.label}
              </Text>
              <TouchableOpacity
                onPress={() => handleAddMeal(section.type)}
                style={styles.addButton}
                accessibilityLabel={`Add ${section.label} meal`}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={16}
                  color={appColors.primary}
                />
                <Text style={[styles.addButtonText, { color: appColors.primary }]}>
                  Log
                </Text>
              </TouchableOpacity>
            </View>

            {/* Logged Meals */}
            {sectionMeals.map(meal => (
              <View key={meal.id} style={styles.mealRow}>
                {meal.image_url && (
                  <Image
                    source={{ uri: meal.image_url }}
                    style={styles.thumbnail}
                  />
                )}
                <View style={styles.mealInfo}>
                  <Text
                    style={[styles.mealName, { color: appColors.cardText }]}
                    numberOfLines={1}
                  >
                    {meal.food_name}
                  </Text>
                  <Text style={[styles.mealCalories, { color: appColors.cardTextMuted }]}>
                    {meal.calories} cal
                  </Text>
                </View>
                <Text style={[styles.mealTime, { color: appColors.cardTextMuted }]}>
                  {formatTime(meal.logged_at)}
                </Text>
              </View>
            ))}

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
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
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
```

#### 6. HomeScreen Integration

```typescript
// mobile-app/src/screens/Home/HomeScreen.tsx

// Add import
import { DailyMealsCard } from '../../components';

// In render, after Macro Control Panel (around line 492), before Upgrade Card:
{/* Daily Meals Card */}
<View style={styles.sectionHeader}>
  <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
    Today's Meals
  </Text>
</View>
<DailyMealsCard
  meals={todayMeals}
  isAnalyzing={isAnalyzingMeal}
  analyzingMealType={analyzingMealType}
/>
```

## Acceptance Criteria

### Functional Requirements

- [ ] Daily Meals Card appears on Home Dashboard below "Daily Targets", above "Upgrade to Pro" card
- [ ] Card displays Breakfast, Lunch, and Dinner sections separated by divider lines
- [ ] Each section has "+ Log" button on the right
- [ ] Tapping "+ Log Breakfast" navigates to camera with mealType='breakfast' pre-selected
- [ ] Tapping "+ Log Lunch" navigates to camera with mealType='lunch' pre-selected
- [ ] Tapping "+ Log Dinner" navigates to camera with mealType='dinner' pre-selected
- [ ] After photo analysis, MealConfirmationScreen has meal type pre-selected based on which button was tapped
- [ ] User can still manually change meal type in confirmation screen
- [ ] Logged meals appear in correct section with: thumbnail, food name, calories, time
- [ ] "Analyzing food..." state shows with spinner when meal is being analyzed
- [ ] Card shows only today's meals (not historical)
- [ ] Multiple meals in same section display as vertical list

### Non-Functional Requirements

- [ ] Card matches existing design system (Card variant="primary", Outfit font family)
- [ ] Smooth navigation transitions
- [ ] No visual jank when returning to Home after logging

## Dependencies & Risks

### Dependencies
- Backend deployment needed for getMeals API change
- Frontend depends on backend returning `meal_type` field

### Risks
- **Risk**: API change is backward-compatible (adds field, doesn't remove)
- **Mitigation**: Deploy backend first, then mobile app update

## Edge Cases

| Case | Behavior |
|------|----------|
| No meals logged today | Sections show just header + "+ Log" button |
| Multiple meals same type | Stack vertically, most recent at bottom |
| User changes meal type after navigation | Allowed - final saved type is what user selected |
| Cancel photo/analysis mid-flow | Return to Home, no state persisted |
| Analysis fails | Show error alert, return to camera, meal type preserved for retry |
| Snack meal type | Not displayed in Daily Meals Card (only Breakfast/Lunch/Dinner) |

## References & Research

### Internal References
- HomeScreen: `mobile-app/src/screens/Home/HomeScreen.tsx`
- Card Component: `mobile-app/src/components/Card.tsx`
- FoodTrackingScreen: `mobile-app/src/screens/FoodTracking/FoodTrackingScreen.tsx`
- MealConfirmationScreen: `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx:68-69` (mealType state)
- getMeals API: `backend/functions/food/getMeals.js:111-118` (SELECT statement)
- Design System: `mobile-app/src/config/designSystem.ts`

### External References
- [React Navigation Params](https://reactnavigation.org/docs/params)
- [React Native Paper Card](https://callstack.github.io/react-native-paper/docs/components/Card)
- [Expo ImagePicker](https://docs.expo.dev/versions/latest/sdk/imagepicker/)

---

## Implementation Checklist

### Phase 1: Backend
- [ ] Modify `getMeals.js` to include `meal_type` in SELECT
- [ ] Deploy backend to staging
- [ ] Test API returns meal_type field

### Phase 2: Navigation & Params
- [ ] Update `MainTabParamList` type for FoodTracking params
- [ ] Modify `FoodTrackingScreen` to read mealType from route params
- [ ] Update `MealConfirmationScreen` to accept `initialMealType` prop

### Phase 3: UI Component
- [ ] Create `DailyMealsCard.tsx` component
- [ ] Export from `components/index.ts`
- [ ] Integrate into `HomeScreen.tsx`
- [ ] Add to component barrel export

### Phase 4: Testing
- [ ] Test all three "+ Log" buttons navigate with correct mealType
- [ ] Test meal appears in correct section after logging
- [ ] Test empty states
- [ ] Test analyzing state
- [ ] Test user can change meal type in confirmation
