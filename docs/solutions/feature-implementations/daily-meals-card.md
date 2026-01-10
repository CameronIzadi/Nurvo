---
title: Daily Meals Card - Home Dashboard Feature
category: feature-implementation
tags:
  - ui-component
  - navigation
  - react-native
  - typescript
  - meal-tracking
  - home-screen
components_affected:
  - backend/functions/food/getMeals.js
  - mobile-app/src/navigation/MainTabNavigator.tsx
  - mobile-app/src/screens/FoodTracking/FoodTrackingScreen.tsx
  - mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx
  - mobile-app/src/components/DailyMealsCard.tsx
  - mobile-app/src/components/index.ts
  - mobile-app/src/screens/Home/HomeScreen.tsx
date: 2026-01-09
branch: foodyfinds-overhaul
---

# Daily Meals Card - Home Dashboard Feature

## Problem Statement

Users logging meals via the "Snap" tab had friction points:
1. Meal type determined automatically by time-of-day heuristics
2. No visibility into logged meals from the main dashboard
3. Required navigating away from Home to log meals

## Solution

Added a "Daily Meals Card" to the Home Dashboard that:
- Shows Breakfast, Lunch, Dinner sections with "+ Add" buttons
- Navigates to camera with meal type pre-selected
- Displays logged meals with thumbnail, name, calories, and time
- Shows "Analyzing food..." state during AI processing

## Implementation

### Backend: Add meal_type to API Response

**File:** `backend/functions/food/getMeals.js`

```javascript
// Line 111-113 (paginated query)
// Line 164-166 (date range query)
SELECT
  id, food_name, calories, protein_g, carbs_g, fat_g,
  saturated_fat_g, fiber_g, sodium_mg, portion_size,
  confidence, notes, image_url, logged_at, meal_type  // Added meal_type
FROM meals
```

**Key:** Update BOTH SELECT statements for backward compatibility.

### Navigation: Type-Safe Param Passing

**File:** `mobile-app/src/navigation/MainTabNavigator.tsx`

```typescript
export type MainTabParamList = {
  Home: { toast?: string } | undefined;
  FoodTracking: { mealType?: 'breakfast' | 'lunch' | 'dinner' } | undefined;  // Added
  // ...
};
```

### Screen: Read and Pass mealType

**File:** `mobile-app/src/screens/FoodTracking/FoodTrackingScreen.tsx`

```typescript
import { useRoute, RouteProp } from '@react-navigation/native';
import { MainTabParamList } from '../../navigation/MainTabNavigator';

export default function FoodTrackingScreen() {
  const route = useRoute<RouteProp<MainTabParamList, 'FoodTracking'>>();
  const initialMealType = route.params?.mealType;

  // Pass to MealConfirmationScreen
  <MealConfirmationScreen
    // ...existing props
    initialMealType={initialMealType}
  />
}
```

### Props: Graceful Fallback

**File:** `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx`

```typescript
interface MealConfirmationScreenProps {
  // ...existing
  initialMealType?: 'breakfast' | 'lunch' | 'dinner';
}

const [mealType, setMealType] = useState<MealType>(
  initialMealType || getMealWindowForHour(new Date().getHours())
);
```

### New Component: DailyMealsCard

**File:** `mobile-app/src/components/DailyMealsCard.tsx`

```typescript
type MealType = 'breakfast' | 'lunch' | 'dinner';

interface DailyMealsCardProps {
  meals: Meal[];
  isAnalyzing?: boolean;
  analyzingMealType?: MealType | null;
}

const MEAL_SECTIONS = [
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

  const handleAddMeal = (mealType: MealType) => {
    haptics.tap();
    navigation.navigate('FoodTracking', { mealType });
  };

  // Render sections with "+ Add" buttons and logged meals
};
```

### HomeScreen: Parallel Data Fetching

**File:** `mobile-app/src/screens/Home/HomeScreen.tsx`

```typescript
const [todayMeals, setTodayMeals] = useState<TodayMeal[]>([]);

const fetchDashboard = useCallback(async () => {
  const [dashboardResponse, mealsResponse] = await Promise.all([
    api.getDashboard(),
    api.getMeals(),  // Fetch today's meals in parallel
  ]);

  if (mealsResponse.success && mealsResponse.meals) {
    setTodayMeals(mealsResponse.meals);
  }
}, []);

// In render:
<DailyMealsCard meals={todayMeals} />
```

## Key Patterns

### 1. Navigation Parameter Passing
Pass optional params through React Navigation for pre-selection without modifying component contract.

### 2. Graceful Fallback
Always provide sensible defaults when params are optional.

### 3. Parallel API Fetching
Use `Promise.all()` for independent requests to reduce load time.

### 4. Composition
Wrap existing `Card` component instead of creating new styled container.

### 5. Barrel Exports
Export new components from `components/index.ts` for clean imports.

## Deployment Order

1. **Backend first** - Deploy getMeals.js with meal_type field
2. **Verify API** - Confirm meal_type in response
3. **Mobile app** - Deploy frontend changes

## Testing Checklist

- [ ] "+ Add Breakfast" navigates with mealType='breakfast'
- [ ] "+ Add Lunch" navigates with mealType='lunch'
- [ ] "+ Add Dinner" navigates with mealType='dinner'
- [ ] Logged meals appear in correct section
- [ ] Meal shows thumbnail, name, calories, time
- [ ] "Analyzing food..." state displays during processing
- [ ] User can still change meal type in confirmation
- [ ] Empty sections show only "+ Add" button
- [ ] Dark/light theme works correctly
