# Project Ophem - Implementation Patterns & Best Practices

**Research Date:** January 9, 2026
**Branch:** foodyfinds-overhaul
**Focus:** Daily Meals Card Feature & Reusable Patterns

---

## Executive Summary

This document extracts five key implementation patterns discovered from the Daily Meals Card feature and associated codebase. These patterns are production-tested and should serve as templates for future feature development.

---

## Pattern 1: Navigation Parameter Passing

### Overview
Passing contextual parameters from parent navigators to child screens for pre-configuration.

### Key Files
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/navigation/MainTabNavigator.tsx` (Lines 15-21)
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/screens/FoodTracking/FoodTrackingScreen.tsx` (Lines 19-20)
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx` (Lines 44, 64-72)

### Pattern Details

**Step 1: Extend Navigation Type**
```typescript
// MainTabNavigator.tsx
export type MainTabParamList = {
  Home: { toast?: string } | undefined;
  FoodTracking: { mealType?: 'breakfast' | 'lunch' | 'dinner' } | undefined;
  // ... other screens
};
```

**Step 2: Parent Navigation Passes Parameter**
```typescript
// DailyMealsCard.tsx (Line 46)
const handleAddMeal = (mealType: MealType) => {
  haptics.tap();
  navigation.navigate('FoodTracking' as never, { mealType } as never);
};
```

**Step 3: Child Screen Reads Parameter**
```typescript
// FoodTrackingScreen.tsx (Lines 19-20)
const route = useRoute<RouteProp<MainTabParamList, 'FoodTracking'>>();
const initialMealType = route.params?.mealType;
```

**Step 4: Pass Down as Component Prop**
```typescript
// FoodTrackingScreen.tsx passes to MealConfirmationScreen
<MealConfirmationScreen
  initialMealType={initialMealType}
  // ... other props
/>
```

**Step 5: Component Uses Parameter with Fallback**
```typescript
// MealConfirmationScreen.tsx (Lines 70-72)
const [mealType, setMealType] = useState<MealType>(
  initialMealType || getMealWindowForHour(new Date().getHours())
);
```

### Benefits
- Type-safe parameter passing (TypeScript validation)
- Decouples parent from child implementation details
- Graceful fallbacks (time-based default if parameter not provided)
- Reusable across all navigation-triggered flows

### Usage Template
```typescript
// 1. Define in ParamList type
YourScreen: { yourParam?: string } | undefined;

// 2. Parent navigates with param
navigation.navigate('YourScreen' as never, { yourParam: value } as never);

// 3. Child reads with route hook
const route = useRoute<RouteProp<ParamListType, 'YourScreen'>>();
const param = route.params?.yourParam;

// 4. Use with fallback
const [state, setState] = useState(param || defaultValue);
```

---

## Pattern 2: Backend API Field Addition (Backward Compatibility)

### Overview
Adding new fields to API responses without breaking existing clients.

### Key Files
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/backend/functions/food/getMeals.js` (Lines 111-119, 164-170)

### Pattern Details

**The Change:**
Added `meal_type` field to SELECT queries in two places (limit-based and date-based queries):

```javascript
// Before (conceptual)
SELECT id, food_name, calories, protein_g, carbs_g, fat_g,
       saturated_fat_g, fiber_g, sodium_mg, portion_size,
       confidence, notes, image_url, logged_at
FROM meals ...

// After (actual)
SELECT id, food_name, calories, protein_g, carbs_g, fat_g,
       saturated_fat_g, fiber_g, sodium_mg, portion_size,
       confidence, notes, image_url, logged_at, meal_type
FROM meals ...
```

**Why This Works:**
1. **Additive Only** - No fields removed, no field types changed
2. **Null-Safe in Old Clients** - If client doesn't use the field, it's ignored
3. **Consistent Addition** - Field added to ALL query paths (lines 113 & 166)
4. **Response Wrapper Unchanged** - Same `success: true` and `meals` array structure

**Frontend Usage:**
```typescript
// HomeScreen.tsx (Lines 162, 212-214)
const [todayMeals, setTodayMeals] = useState<TodayMeal[]>([]);

interface TodayMeal {
  id: string;
  food_name: string;
  calories: number;
  image_url?: string;
  logged_at: string;
  meal_type: MealType;  // New field, safely typed
}

if (mealsResponse.success && mealsResponse.meals) {
  setTodayMeals(mealsResponse.meals);  // Includes meal_type
}
```

### Critical Rules for Field Additions
1. Always add to ALL relevant queries (don't miss codepaths)
2. Never remove or rename existing fields
3. Never change field types
4. Update frontend types to include new optional/required field
5. Test with both old and new field values

### Usage Template
```javascript
// SQL: Add field to SELECT
SELECT existing_fields, new_field FROM table ...

// Response stays same structure
{ success: true, meals: [...], totals: {...} }
```

---

## Pattern 3: Component Integration with Design System

### Overview
Creating composable components that integrate seamlessly with design system tokens and use barrel exports.

### Key Files
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/components/DailyMealsCard.tsx` (Lines 1-146)
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/components/index.ts` (Lines 1-18)
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/components/Card.tsx` (Lines 53-110)
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/config/designSystem.ts` (Full file)

### Pattern Details

**Step 1: Use Existing Design System Component (Card)**
```typescript
// DailyMealsCard.tsx (Line 59)
return (
  <Card variant="primary">  // Reuses established Card with variant system
    {/* Content */}
  </Card>
);
```

**Step 2: Apply Design Tokens from Context**
```typescript
// DailyMealsCard.tsx (Lines 39, 70-71)
const { appColors, isDark } = useTheme();

<Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
  {section.label}
</Text>
```

**Step 3: Use Consistent Font Family**
```typescript
// styles.sectionTitle (Line 156)
sectionTitle: {
  fontFamily: 'Outfit_600SemiBold',  // From designSystem.ts typography
  fontSize: 16,
},
```

**Step 4: Export via Barrel File**
```typescript
// components/index.ts (Line 10)
export { default as DailyMealsCard } from './DailyMealsCard';
```

**Step 5: Import from Barrel in Parent**
```typescript
// HomeScreen.tsx (Line 15)
import { Card, DataValue, MacroValue, AnimatedProgressBar, DailyMealsCard } from '../../components';

// Usage (Line 518)
<DailyMealsCard meals={todayMeals} />
```

### Design System Integration Points

| Element | Source | Benefit |
|---------|--------|---------|
| Card variants | `Card.tsx` VARIANT_CONFIG | Consistent shadows, borders, padding |
| Colors | `designSystem.ts` → `appTheme.ts` → `ThemeContext.ts` | Automatic dark/light mode |
| Typography | `designSystem.ts` typography object | Font weights, sizes aligned |
| Spacing | Card padding from variant config | No hardcoded spacing values |
| Gradients | `appColors.elevatedGradient` for primary cards | Cohesive visual language |

### Component Props Pattern
```typescript
// DailyMealsCard.tsx (Lines 21-25)
interface DailyMealsCardProps {
  meals: Meal[];
  isAnalyzing?: boolean;              // Optional state
  analyzingMealType?: MealType | null; // Nullable optional
}

// Provide sensible defaults
export const DailyMealsCard: React.FC<DailyMealsCardProps> = ({
  meals,
  isAnalyzing = false,
  analyzingMealType = null,
}) => {
```

### Usage Template
```typescript
// 1. Create component using existing Card variant
<Card variant="primary">
  {/* Your content */}
</Card>

// 2. Apply colors from useTheme hook
const { appColors, isDark } = useTheme();
style={[baseStyle, { color: appColors.cardText }]}

// 3. Use design system fonts
fontFamily: 'Outfit_600SemiBold'  // From typography.fonts

// 4. Export via barrel
// components/index.ts
export { default as YourComponent } from './YourComponent';

// 5. Import from barrel
import { YourComponent } from '../../components';
```

---

## Pattern 4: Parallel Data Fetching with Unified Loading State

### Overview
Fetch independent API endpoints simultaneously with single loading state and error handling.

### Key Files
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/screens/Home/HomeScreen.tsx` (Lines 161-229)
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/services/api.ts` (getMeals method)

### Pattern Details

**Step 1: Define Separate State Variables**
```typescript
// HomeScreen.tsx (Lines 161-164)
const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
const [todayMeals, setTodayMeals] = useState<TodayMeal[]>([]);
const [loading, setLoading] = useState(true);
const hasFetchedRef = useRef(false);  // Prevent duplicate fetches on focus
```

**Step 2: Use Promise.all for Parallel Fetching**
```typescript
// HomeScreen.tsx (Lines 188-191)
const [dashboardResponse, mealsResponse] = await Promise.all([
  api.getDashboard(),
  api.getMeals(), // Gets today's meals by default
]);
```

**Step 3: Process Each Response Independently**
```typescript
// HomeScreen.tsx (Lines 193-214)
if (dashboardResponse.success && dashboardResponse.dashboard) {
  const d = dashboardResponse.dashboard;
  setDashboardData({
    projected_weight_change: d.projection?.projected_change_lbs || 0,
    avg_daily_calories: d.today?.calories || 0,
    // ... more fields
  });
}

if (mealsResponse.success && mealsResponse.meals) {
  setTodayMeals(mealsResponse.meals);
}
```

**Step 4: Unified Loading and Error Handling**
```typescript
// HomeScreen.tsx (Lines 183-223)
const fetchDashboard = useCallback(async () => {
  const showLoading = !hasFetchedRef.current;
  if (showLoading) setLoading(true);

  try {
    // Both API calls here
  } catch (err) {
    console.error('Dashboard fetch error:', err);
    // Single error handler for both
  } finally {
    if (showLoading) {
      setLoading(false);
      hasFetchedRef.current = true;
    }
  }
}, []);
```

**Step 5: Attach to Focus Effect (Not Just Mount)**
```typescript
// HomeScreen.tsx (Lines 225-229)
useFocusEffect(
  useCallback(() => {
    fetchDashboard();
  }, [fetchDashboard])
);
```

### Performance Optimization
```typescript
// Skip re-fetch on initial mount if already loaded
const showLoading = !hasFetchedRef.current;  // Only show spinner first time
if (showLoading) setLoading(true);

// ... fetch happens ...

if (showLoading) {
  setLoading(false);
  hasFetchedRef.current = true;
}
```

### Usage Template
```typescript
// 1. Define state for each piece of data
const [data1, setData1] = useState(null);
const [data2, setData2] = useState(null);
const [loading, setLoading] = useState(true);

// 2. Parallel fetch with Promise.all
const [response1, response2] = await Promise.all([
  api.getData1(),
  api.getData2(),
]);

// 3. Set each independently
if (response1.success) setData1(response1.data);
if (response2.success) setData2(response2.data);

// 4. Single finally block
finally {
  setLoading(false);
}

// 5. Attach to useFocusEffect, not just useEffect
useFocusEffect(useCallback(() => {
  fetchData();
}, [fetchData]));
```

### Why This Approach
- **Network Efficient**: Both requests happen simultaneously
- **UX Consistent**: Single loading state, not staggered spinners
- **Error Isolated**: One API failure doesn't prevent showing partial data
- **Focus-Aware**: Refetches when screen regains focus (important for stale data)

---

## Pattern 5: Props with Sensible Defaults and Optional Parameters

### Overview
Component props that gracefully handle missing values with type-safe fallbacks.

### Key Files
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx` (Lines 31-45, 59-72)
- `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/components/DailyMealsCard.tsx` (Lines 21-37)

### Pattern Details

**Example 1: MealConfirmationScreen Props**
```typescript
// MealConfirmationScreen.tsx (Lines 31-45)
interface MealConfirmationScreenProps {
  imageUri: string;                    // Required
  analysisResult: {...};               // Required
  onRetake: () => void;                // Required
  onConfirm: (mealData: any) => void;  // Required
  initialMealType?: MealType;          // Optional
}

// Usage with default (Lines 70-72)
const [mealType, setMealType] = useState<MealType>(
  initialMealType || getMealWindowForHour(new Date().getHours())
);
```

**Example 2: DailyMealsCard Props**
```typescript
// DailyMealsCard.tsx (Lines 21-25)
interface DailyMealsCardProps {
  meals: Meal[];                       // Required
  isAnalyzing?: boolean;               // Optional with default
  analyzingMealType?: MealType | null; // Optional with null default
}

// Destructure with defaults (Lines 33-37)
export const DailyMealsCard: React.FC<DailyMealsCardProps> = ({
  meals,
  isAnalyzing = false,
  analyzingMealType = null,
}) => {
```

### Key Principles

1. **Required vs Optional**
   - Use required for data absolutely needed to render
   - Use optional (`?`) for enhancements or state

2. **Default Values in Destructuring**
   - Cleaner than null-checks throughout component
   - Documented in one place

3. **Fallback Logic Order**
   ```typescript
   // Order of precedence:
   // 1. Prop value (if provided)
   // 2. Derived/computed value (based on current state)
   // 3. System default (current time, user settings, etc.)

   const mealType = initialMealType || getMealWindowForHour(new Date().getHours());
   ```

4. **Nullable Types for UI State**
   ```typescript
   analyzingMealType?: MealType | null;  // Can be undefined (not passed) or null (explicitly)
   ```

5. **Type-Safe Optional Chains**
   ```typescript
   // TypeScript prevents accessing undefined properties
   image_url?: string;     // Typed as optional
   meal.image_url          // Won't cause type errors
   ```

### Usage in Parent Components

```typescript
// HomeScreen.tsx (Line 518)
// Minimal props - uses all defaults
<DailyMealsCard meals={todayMeals} />

// With all props
<DailyMealsCard
  meals={todayMeals}
  isAnalyzing={analyzeInProgress}
  analyzingMealType={currentMealType}
/>
```

### Validation Pattern
```typescript
// MealConfirmationScreen.tsx (Lines 133-145)
const handleConfirm = async () => {
  const trimmedName = mealName.trim();
  const caloriesValue = normalizedMacros.calories;

  // Validate required values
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

  // Only proceed if valid
  setIsSubmitting(true);
  try {
    await onConfirm({...});
    haptics.success();
  } finally {
    setIsSubmitting(false);
  }
};
```

### Usage Template
```typescript
// 1. Define interface with clear required vs optional
interface ComponentProps {
  requiredData: string;
  onAction: () => void;
  optionalEnhancement?: boolean;
  nullableState?: Type | null;
}

// 2. Destructure with defaults in function signature
export const Component: React.FC<ComponentProps> = ({
  requiredData,
  onAction,
  optionalEnhancement = false,
  nullableState = null,
}) => {

// 3. Use with fallback logic
const value = optionalEnhancement || computeDefault();

// 4. Return early for validation
if (!requiredData.trim()) {
  Alert.alert('Missing data');
  return;
}

// 5. Proceed with type-safe values
await onAction(requiredData);
```

---

## Architectural Decisions Summary

### State Management
- **React Context** for shared state (Theme, User, FoodyFinds)
- **Component State** for local UI (loading, errors, form inputs)
- **useRef** for tracking state across re-renders without causing renders

### Navigation
- **React Navigation** with typed param lists
- **useRoute** + **RouteProp** for type-safe param access
- **useFocusEffect** for screen-level refresh logic

### API Integration
- **Promise.all** for parallel, independent requests
- **Single loading state** for multiple endpoints
- **Per-response validation** before state updates

### Styling
- **Design system tokens** via ThemeContext
- **StyleSheet.create** for performance
- **Gradient backgrounds** with LinearGradient component
- **Dark/Light mode support** through theme variables

### Components
- **Composition over inheritance** (Card variants, not subclasses)
- **Barrel exports** for cleaner imports
- **TypeScript interfaces** for prop validation
- **React.memo** for performance on list items

---

## File Structure Reference

```
mobile-app/src/
├── screens/
│   ├── Home/HomeScreen.tsx              # Parallel fetch pattern
│   ├── FoodTracking/
│   │   ├── FoodTrackingScreen.tsx       # Navigation param consumption
│   │   └── MealConfirmationScreen.tsx   # Props with defaults
│   └── ...
├── components/
│   ├── DailyMealsCard.tsx               # Component integration pattern
│   ├── Card.tsx                         # Design system component
│   ├── index.ts                         # Barrel exports
│   └── ...
├── context/
│   ├── ThemeContext.tsx                 # Theme tokens + animations
│   ├── UserContext.tsx                  # User data + usage
│   └── ...
├── config/
│   ├── designSystem.ts                  # Complete design tokens
│   ├── appTheme.ts                      # Theme token generation
│   └── theme.ts                         # React Native Paper config
├── services/
│   └── api.ts                           # API client
├── navigation/
│   └── MainTabNavigator.tsx             # Navigation types
└── types/
    └── foodyFinds.ts                    # Domain types

backend/functions/
├── food/
│   └── getMeals.js                      # Backward-compatible field addition
└── ...
```

---

## Testing Checklist for Future Patterns

When implementing similar features:

- [ ] **Navigation**: Test passing params from different screens
- [ ] **API Fields**: Verify old clients still work with new fields
- [ ] **Components**: Check component renders correctly in dark/light mode
- [ ] **Parallel Fetching**: Simulate network failures for one endpoint
- [ ] **Props**: Test component with minimal and maximal props
- [ ] **Type Safety**: Run TypeScript compiler, check for errors
- [ ] **Performance**: Profile with React DevTools Profiler
- [ ] **Accessibility**: Test with accessibility inspector

---

## Next Steps for Implementation

When creating new features using these patterns:

1. **Define navigation types first** - Ensures type safety upstream
2. **Create component with barrel export** - Plan integration early
3. **Design API responses for extensibility** - Add fields, not remove
4. **Build parallel fetch orchestration** - If multiple endpoints needed
5. **Apply design tokens systematically** - No hardcoded colors
6. **Add prop validation** - Prevent undefined errors
7. **Test on both light/dark modes** - Required before merge

---

## References

### Pattern Documentation
- React Navigation: https://reactnavigation.org/docs/typescript/
- React Context: https://react.dev/reference/react/useContext
- React Hooks: https://react.dev/reference/react/hooks
- TypeScript Handbook: https://www.typescriptlang.org/docs/

### Codebase Locations
- Design System: `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/config/designSystem.ts`
- Navigation Types: `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/navigation/MainTabNavigator.tsx`
- Component Examples: `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/components/`
- Theme Context: `/mnt/c/Users/Cameron/Claude Code/Project Ophem/mobile-app/src/context/ThemeContext.tsx`

---

**Document Version:** 1.0
**Last Updated:** January 9, 2026
**Author:** Repository Research Analysis
**Status:** Production Reference
