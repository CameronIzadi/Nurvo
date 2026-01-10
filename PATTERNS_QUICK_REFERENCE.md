# Quick Reference: Implementation Patterns

Fast lookup guide for the 5 key patterns used in Project Ophem.

---

## Pattern 1: Navigation Parameter Passing

**When to use:** Pass context data from tab navigator to screen (e.g., "add lunch" button should pre-select lunch)

**Files:**
- Define: `src/navigation/MainTabNavigator.tsx` (line 15-21)
- Send: `src/components/DailyMealsCard.tsx` (line 46)
- Receive: `src/screens/FoodTracking/FoodTrackingScreen.tsx` (line 19-20)

**Quick Code:**
```typescript
// 1. MainTabNavigator.tsx
export type MainTabParamList = {
  FoodTracking: { mealType?: 'breakfast' | 'lunch' | 'dinner' } | undefined;
};

// 2. Send from parent
navigation.navigate('FoodTracking' as never, { mealType: 'breakfast' } as never);

// 3. Receive in child
const route = useRoute<RouteProp<MainTabParamList, 'FoodTracking'>>();
const initialMealType = route.params?.mealType;

// 4. Use with fallback
const [mealType, setMealType] = useState(
  initialMealType || getMealWindowForHour(new Date().getHours())
);
```

**Key Points:**
- Type-safe with RouteProp
- Always provide fallback value
- Pass down as component prop

---

## Pattern 2: Backward-Compatible API Field Addition

**When to use:** Add new data to API response without breaking existing clients

**Files:**
- Query: `backend/functions/food/getMeals.js` (line 111-119, 164-170)

**Quick Code:**
```javascript
// Before
SELECT id, food_name, calories FROM meals WHERE user_id = $1

// After - just add the field
SELECT id, food_name, calories, meal_type FROM meals WHERE user_id = $1

// Important: Add to ALL query paths!
// - Line 111-119: paginated query
// - Line 164-170: date-range query
```

**Frontend:**
```typescript
// Define type with new field
interface Meal {
  id: string;
  food_name: string;
  meal_type: MealType;  // New field
}

// Use directly - TypeScript knows it exists
const handleAddMeal = (meal: Meal) => {
  console.log(meal.meal_type);  // Type safe!
};
```

**Golden Rules:**
1. ALWAYS add to ALL query paths
2. NEVER remove existing fields
3. NEVER change field types
4. Update frontend types immediately

---

## Pattern 3: Component with Design System Integration

**When to use:** Create new reusable components that match the design language

**Files:**
- Component: `src/components/DailyMealsCard.tsx`
- Design System: `src/config/designSystem.ts`
- Barrel Export: `src/components/index.ts`

**Quick Code:**
```typescript
// 1. Use Card variant from design system
<Card variant="primary">
  {/* your content */}
</Card>

// 2. Get colors from theme hook
const { appColors, isDark } = useTheme();
style={[styles.title, { color: appColors.cardText }]}

// 3. Use design system fonts
sectionTitle: {
  fontFamily: 'Outfit_600SemiBold',  // From designSystem
  fontSize: 16,
}

// 4. Export via barrel
// components/index.ts
export { default as DailyMealsCard } from './DailyMealsCard';

// 5. Import from barrel
import { DailyMealsCard } from '../../components';
```

**Card Variants Available:**
- `hero` - One per screen, most important (padding: 24)
- `primary` - Main content (padding: 20)
- `secondary` - Supporting info (padding: 16)
- `utility` - Lists, compact (padding: 12)

**Checklist:**
- [ ] Uses Card with variant
- [ ] Uses appColors from useTheme()
- [ ] Uses Outfit fonts from designSystem
- [ ] Exported via barrel (components/index.ts)
- [ ] Works in dark AND light mode

---

## Pattern 4: Parallel API Fetch with Single Loading

**When to use:** Need data from 2+ endpoints simultaneously

**Files:**
- Example: `src/screens/Home/HomeScreen.tsx` (line 161-229)

**Quick Code:**
```typescript
// 1. Define separate states
const [dashboardData, setDashboardData] = useState(null);
const [todayMeals, setTodayMeals] = useState([]);
const [loading, setLoading] = useState(true);

// 2. Prevent duplicate fetches
const hasFetchedRef = useRef(false);

// 3. Fetch in parallel
const fetchDashboard = useCallback(async () => {
  const showLoading = !hasFetchedRef.current;
  if (showLoading) setLoading(true);

  try {
    // PARALLEL with Promise.all
    const [dashResponse, mealsResponse] = await Promise.all([
      api.getDashboard(),
      api.getMeals(),
    ]);

    // Set each independently
    if (dashResponse.success) setDashboardData(dashResponse.dashboard);
    if (mealsResponse.success) setTodayMeals(mealsResponse.meals);

  } catch (err) {
    console.error('Error:', err);
  } finally {
    if (showLoading) {
      setLoading(false);
      hasFetchedRef.current = true;
    }
  }
}, []);

// 4. Refetch on screen focus (not just mount)
useFocusEffect(
  useCallback(() => {
    fetchDashboard();
  }, [fetchDashboard])
);
```

**Benefits:**
- Both requests happen at same time (faster)
- Single loading state (no staggered spinners)
- One error handler for all
- Refetches when screen regains focus

**Avoid:**
- Sequential fetches (slow)
- Separate loading states (confusing UX)
- useEffect without useFocusEffect (stale data)

---

## Pattern 5: Props with Type-Safe Defaults

**When to use:** Create flexible components that work with partial data

**Files:**
- Example 1: `src/screens/FoodTracking/MealConfirmationScreen.tsx` (line 31-72)
- Example 2: `src/components/DailyMealsCard.tsx` (line 21-37)

**Quick Code:**
```typescript
// 1. Define interface: required vs optional
interface ComponentProps {
  meals: Meal[];                    // Required
  isAnalyzing?: boolean;            // Optional, default false
  analyzingMealType?: MealType | null;  // Nullable, default null
  onConfirm: (data: any) => void;  // Required callback
}

// 2. Destructure with defaults
export const Component: React.FC<ComponentProps> = ({
  meals,
  isAnalyzing = false,              // Default in signature
  analyzingMealType = null,         // Default in signature
  onConfirm,
}) => {

// 3. Provide fallback logic
const [state, setState] = useState(
  analyzingMealType || defaultValue  // Fallback if not provided
);

// 4. Validate before using
if (!state || !meals.length) {
  return <EmptyState />;
}

// 5. Only then use the data
return (
  <List items={meals} onItemSelect={onConfirm} />
);
```

**Type Patterns:**
```typescript
// Optional, not provided = undefined
onAction?: () => void

// Optional, can be null
value?: string | null

// Required, cannot be undefined/null
title: string

// Optional with default value
count: number = 0
```

**Parent Usage:**
```typescript
// Minimal props (all defaults)
<Component meals={meals} onConfirm={handleConfirm} />

// All props specified
<Component
  meals={meals}
  isAnalyzing={true}
  analyzingMealType="breakfast"
  onConfirm={handleConfirm}
/>
```

---

## Pattern Selection Matrix

Choose the right pattern:

| Scenario | Pattern | File |
|----------|---------|------|
| Pass data between navigator & screen | Pattern 1 | MainTabNavigator.tsx |
| Add field to existing API | Pattern 2 | getMeals.js |
| Create new UI component | Pattern 3 | DailyMealsCard.tsx |
| Fetch multiple endpoints | Pattern 4 | HomeScreen.tsx |
| Build flexible component | Pattern 5 | DailyMealsCard.tsx |

---

## Common Mistakes to Avoid

### Pattern 1 (Navigation)
- ❌ Passing complex objects as params (serialization issues)
- ✅ Pass primitive types or IDs, fetch full data in child

### Pattern 2 (API Fields)
- ❌ Adding to one query path but not others
- ✅ Search codebase, add to ALL SELECT statements

### Pattern 3 (Components)
- ❌ Hardcoding colors instead of using appColors
- ✅ `color: appColors.cardText` (automatic dark mode)

### Pattern 4 (Parallel Fetch)
- ❌ Not using useFocusEffect (stale data on screen revisit)
- ✅ useFocusEffect for screen-level refresh logic

### Pattern 5 (Props)
- ❌ Not validating required props before use
- ✅ Early return if required data missing

---

## Testing Checklist (1 min per feature)

Before submitting PR:

- [ ] **Navigation**: Test passing different param values
- [ ] **API**: Curl endpoint, verify new field present
- [ ] **Component**: Render in light AND dark mode
- [ ] **Parallel Fetch**: Check Network tab - both requests simultaneous
- [ ] **Props**: Pass component with no optional props, still works
- [ ] **Types**: `npm run tsc` passes without errors
- [ ] **Mobile**: Test on actual device (not just simulator)

---

## Copy-Paste Templates

### Navigation Setup
```typescript
// MainTabNavigator.tsx
export type MainTabParamList = {
  YourScreen: { yourParam?: string } | undefined;
};

// In parent component
navigation.navigate('YourScreen' as never, { yourParam: value } as never);

// In YourScreen
const route = useRoute<RouteProp<MainTabParamList, 'YourScreen'>>();
const param = route.params?.yourParam;
```

### Component with Design System
```typescript
import { Card } from '../../components';
import { useTheme } from '../../context/ThemeContext';

export const YourComponent = () => {
  const { appColors } = useTheme();

  return (
    <Card variant="primary">
      <Text style={{ color: appColors.cardText }}>
        Title
      </Text>
    </Card>
  );
};

// Export
// components/index.ts
export { default as YourComponent } from './YourComponent';
```

### Parallel Fetch
```typescript
const [data1, setData1] = useState(null);
const [data2, setData2] = useState(null);
const [loading, setLoading] = useState(true);
const hasFetchedRef = useRef(false);

const fetchData = useCallback(async () => {
  const showLoading = !hasFetchedRef.current;
  if (showLoading) setLoading(true);

  try {
    const [res1, res2] = await Promise.all([
      api.getData1(),
      api.getData2(),
    ]);
    if (res1.success) setData1(res1.data);
    if (res2.success) setData2(res2.data);
  } catch (err) {
    console.error(err);
  } finally {
    if (showLoading) {
      setLoading(false);
      hasFetchedRef.current = true;
    }
  }
}, []);

useFocusEffect(useCallback(() => {
  fetchData();
}, [fetchData]));
```

---

**Version:** 1.0 | **Date:** Jan 9, 2026
**Format:** Quick Reference | **Level:** Intermediate

For detailed explanations, see `IMPLEMENTATION_PATTERNS.md`
