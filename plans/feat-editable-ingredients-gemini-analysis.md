# feat: Editable Ingredients for Gemini Food Analysis

**Created:** 2026-01-10
**Status:** Draft
**Type:** Enhancement
**Detail Level:** MORE (Standard Issue)

---

## Overview

Add editable ingredients feature to the Gemini food analysis confirmation screen. The feature extends AI analysis to include ingredient detection with confidence scores, allows users to edit both macros and ingredients inline, and persists only macros to the backend (ingredients remain UI-only for display purposes).

---

## Problem Statement / Motivation

Currently, the MealConfirmationScreen displays:
1. AI-detected macros (calories, protein, carbs, fat) - **not editable**
2. Mock-generated ingredients split from total calories (60/30/10%) - **not editable**

**User Pain Points:**
- Cannot correct AI misidentifications (e.g., "grilled chicken" detected as "fried chicken")
- Cannot adjust portion sizes or macro estimates
- Mock ingredients don't reflect actual food composition
- No way to add missing ingredients the AI didn't detect

**Business Value:**
- Improved user trust in AI analysis through transparency and control
- Better nutrition tracking accuracy via user corrections
- Reduced support requests about "wrong calorie counts"

---

## Proposed Solution

### Phase 1: Backend - Extend Gemini Analysis Contract

Update `backend/shared/ai/geminiClient.js:19-38` to request ingredients in the JSON response:

```javascript
// Add to prompt JSON schema (after fat_g field)
"ingredients": [
  {
    "name": "string (ingredient name, e.g., 'Grilled Chicken Breast')",
    "amount": "string (portion, e.g., '6 oz', '1 cup')",
    "calories": <number>,
    "confidence": <number between 0 and 1>
  }
]
```

**Key Decisions:**
- Allow empty array `[]` when ingredients unclear (don't force hallucination)
- Maximum 8 ingredients per analysis (token budget constraint)
- No icon/iconColor from Gemini - derived in frontend

### Phase 2: Mobile UI - Editable State Management

Update `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx` with local editable state:

**State Structure:**
```typescript
// Editable macros (initialized from analysisResult)
const [editableMacros, setEditableMacros] = useState<EditableMacros>({
  calories: normalizedMacros.calories,
  protein: normalizedMacros.protein,
  carbs: normalizedMacros.carbs,
  fat: normalizedMacros.fat,
});

// Editable ingredients (initialized from analysisResult.ingredients or empty)
const [editableIngredients, setEditableIngredients] = useState<Ingredient[]>(
  analysisResult.ingredients?.map(ing => ({
    id: generateId(),
    ...ing,
    icon: 'food',
    iconColor: getConfidenceColor(ing.confidence),
  })) || []
);
```

### Phase 3: Editable Macros UI

Replace static Text displays with TextInput fields:

```tsx
<TextInput
  value={String(editableMacros.calories ?? '')}
  onChangeText={(text) => handleMacroChange('calories', text)}
  keyboardType="decimal-pad"
  style={styles.macroInput}
/>
```

**Validation Rules:**
| Rule | Behavior |
|------|----------|
| Empty input | Displays empty, submits as null |
| Non-numeric | Reject keystroke, keep previous |
| Negative | Reject keystroke |
| > 10000 kcal | Allow but show warning |
| Decimals | Allow 1 decimal place |

### Phase 4: Editable Ingredients UI

Transform ingredient list from read-only to fully editable:

| Action | Trigger | Behavior |
|--------|---------|----------|
| Edit ingredient | Tap row | Opens inline edit mode for name/amount/calories |
| Add ingredient | Tap "ADD ITEM" | Appends blank row, focuses name field |
| Remove ingredient | Tap delete icon | Removes row with animation |
| Reset to AI | Tap reset icon (if modified) | Restores original AI values |

### Phase 5: Confirm Payload Update

Wire edited macros into confirmation:

```typescript
// handleConfirm - use edited values instead of analysis defaults
await onConfirm({
  food_name: trimmedName,
  meal_type: mealType,
  calories: editableMacros.calories,      // Edited value
  protein_g: editableMacros.protein,       // Edited value
  carbs_g: editableMacros.carbs,           // Edited value
  fat_g: editableMacros.fat,               // Edited value
  confidence: analysisResult.confidence,
  // ingredients NOT sent to backend (UI-only)
});
```

---

## Technical Approach

### File Changes Summary

| File | Lines | Change |
|------|-------|--------|
| `backend/shared/ai/geminiClient.js` | 24-36 | Add ingredients to prompt schema |
| `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx` | 22-29 | Extend Ingredient interface with `id`, `isUserModified` |
| `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx` | 69-73 | Add editable state hooks |
| `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx` | 107-131 | Remove mock fallback, use real ingredients |
| `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx` | 148-156 | Wire edited macros into confirm payload |
| `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx` | 462-536 | Add edit/remove/add functionality to list |

### TypeScript Types

```typescript
// Update Ingredient interface
interface Ingredient {
  id: string;                    // Unique identifier for list operations
  name: string;
  amount: string;
  calories: number;
  confidence?: number;           // 0-1 from Gemini (undefined for user-added)
  icon: string;                  // Default: 'food'
  iconColor: string;             // Derived from confidence
  isUserModified?: boolean;      // Track if user edited this
  isUserAdded?: boolean;         // Track if user manually added
  originalData?: {               // Preserve AI original for reset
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
```

### Confidence Badge Thresholds

| Level | Confidence Range | Color | Badge Text |
|-------|-----------------|-------|------------|
| HIGH | >= 0.85 | #22c55e (green) | "Verified" |
| MEDIUM | 0.60 - 0.84 | #f59e0b (amber) | "Review" |
| LOW | < 0.60 | #ef4444 (red) | "Uncertain" |

### State Management Pattern

Use local `useState` (not useReducer) for simplicity - the component is already complex and we're adding minimal operations:

```typescript
// Add ingredient
const addIngredient = () => {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  setEditableIngredients(prev => [...prev, {
    id: Date.now().toString(),
    name: '',
    amount: '1 serving',
    calories: 0,
    icon: 'food-variant',
    iconColor: '#9ca3af',
    isUserAdded: true,
  }]);
};

// Update ingredient
const updateIngredient = (id: string, field: keyof Ingredient, value: any) => {
  setEditableIngredients(prev => prev.map(ing =>
    ing.id === id
      ? { ...ing, [field]: value, isUserModified: true }
      : ing
  ));
};

// Remove ingredient
const removeIngredient = (id: string) => {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
  haptics.tap();
  setEditableIngredients(prev => prev.filter(ing => ing.id !== id));
};
```

---

## Technical Considerations

### Data Model Decision: Independent Macros & Ingredients

**Chosen Approach:** Ingredient calories and total macro calories are **completely independent**.

**Rationale:**
- Gemini's ingredient calorie estimates are approximations, not definitive
- Users may want to log the total they trust (from a nutrition label) while seeing ingredient breakdown
- Synchronization adds significant complexity with unclear UX benefit
- Backend only stores macros anyway - ingredients are informational

**Tradeoff Accepted:**
- User may see "Ingredients: 450 kcal total" but "Total Calories: 500"
- This is intentional - they can edit either to match

### Performance Implications

- Gemini response slightly larger (+200-400 tokens for ingredients)
- No additional API calls
- FlatList with stable keys for efficient re-renders
- LayoutAnimation for smooth add/remove (already enabled in app)

### Security Considerations

- No new attack surface (ingredients are UI-only, never persisted)
- Existing macro validation applies to edited values
- No user input goes to backend that doesn't already

---

## Acceptance Criteria

### Functional Requirements

- [ ] Gemini analysis returns ingredients array with name, amount, calories, confidence
- [ ] Empty ingredients array returned when food items unclear
- [ ] Macro values displayed in editable TextInput fields
- [ ] Macro inputs accept only valid numeric values with decimal-pad keyboard
- [ ] Each ingredient row displays name, amount, calories, and confidence badge
- [ ] Tapping ingredient row enables inline editing of name/amount/calories
- [ ] "ADD ITEM" button appends new blank ingredient to list
- [ ] Delete icon removes ingredient from list with animation
- [ ] Confidence badge shows color-coded label (Verified/Review/Uncertain)
- [ ] Confirm button uses edited macro values (not original analysis)
- [ ] Ingredients are NOT sent to backend on confirm

### Non-Functional Requirements

- [ ] Ingredient list supports up to 20 items without performance degradation
- [ ] Keyboard handling: Next/Done navigation between fields
- [ ] All interactive elements have accessibility labels
- [ ] Animations run at 60fps (use native driver where possible)

### Quality Gates

- [ ] All existing MealConfirmationScreen tests pass
- [ ] New unit tests for macro validation functions
- [ ] Manual QA on iOS and Android simulators
- [ ] Screen reader testing for ingredient list interactions

---

## Dependencies & Prerequisites

| Dependency | Status | Notes |
|------------|--------|-------|
| Gemini model access | Ready | Already using gemini-2.5-flash-lite |
| React Native Paper | Installed | v5.x - has TextInput, IconButton |
| Haptics util | Ready | `haptics.tap()`, `haptics.selection()` |
| LayoutAnimation | Available | Enabled in existing codebase |

---

## Risk Analysis & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Gemini returns malformed ingredients | Medium | Low | Defensive parsing with defaults |
| Users confused by independent macros/ingredients | Low | Medium | Consider adding tooltip/info icon |
| Token budget exceeded with ingredients | Low | Low | Cap at 8 ingredients in prompt |
| Performance on long ingredient lists | Low | Medium | Virtualization already via FlatList |

---

## MVP Implementation Outline

### `backend/shared/ai/geminiClient.js`

```javascript
// Lines 24-36: Add ingredients to JSON schema in prompt
const prompt = `... existing prompt ...
  "ingredients": [
    {
      "name": "string (ingredient name)",
      "amount": "string (portion estimate)",
      "calories": number,
      "confidence": number (0-1)
    }
  ]
  // Note: Return empty array [] if ingredients cannot be identified
...`;
```

### `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx`

```typescript
// Lines 22-35: Extended Ingredient interface
interface Ingredient {
  id: string;
  name: string;
  amount: string;
  calories: number;
  confidence?: number;
  icon: string;
  iconColor: string;
  isUserModified?: boolean;
  isUserAdded?: boolean;
  originalData?: { name: string; amount: string; calories: number };
}

// Lines 69-90: Add editable state
const [editableMacros, setEditableMacros] = useState({
  calories: normalizedMacros.calories,
  protein: normalizedMacros.protein,
  carbs: normalizedMacros.carbs,
  fat: normalizedMacros.fat,
});

const [editableIngredients, setEditableIngredients] = useState<Ingredient[]>([]);

useEffect(() => {
  const ingredients = analysisResult.ingredients?.map((ing, index) => ({
    id: `${Date.now()}-${index}`,
    name: ing.name ?? 'Unknown',
    amount: ing.amount ?? '1 serving',
    calories: ing.calories ?? 0,
    confidence: ing.confidence,
    icon: 'food',
    iconColor: getConfidenceColor(ing.confidence),
    originalData: { name: ing.name, amount: ing.amount, calories: ing.calories },
  })) ?? [];
  setEditableIngredients(ingredients);
}, [analysisResult]);

// Confidence color helper
const getConfidenceColor = (confidence?: number): string => {
  if (!confidence) return '#9ca3af';
  if (confidence >= 0.85) return '#22c55e';
  if (confidence >= 0.60) return '#f59e0b';
  return '#ef4444';
};

// Lines 148-162: Update handleConfirm
const handleConfirm = async () => {
  // ... existing validation ...
  await onConfirm({
    food_name: trimmedName,
    meal_type: mealType,
    calories: editableMacros.calories,   // Use edited value
    protein_g: editableMacros.protein,    // Use edited value
    carbs_g: editableMacros.carbs,        // Use edited value
    fat_g: editableMacros.fat,            // Use edited value
    confidence: analysisResult.confidence,
  });
};
```

### `mobile-app/src/components/EditableIngredientRow.tsx` (New File)

```typescript
import React, { useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Text, IconButton } from 'react-native-paper';

interface Props {
  ingredient: Ingredient;
  onUpdate: (id: string, field: keyof Ingredient, value: any) => void;
  onRemove: (id: string) => void;
  theme: any;
}

export function EditableIngredientRow({ ingredient, onUpdate, onRemove, theme }: Props) {
  const [isEditing, setIsEditing] = useState(false);

  const confidenceBadge = ingredient.confidence ? (
    <View style={[styles.badge, { backgroundColor: ingredient.iconColor + '20' }]}>
      <Text style={{ color: ingredient.iconColor, fontSize: 10 }}>
        {ingredient.confidence >= 0.85 ? 'Verified' :
         ingredient.confidence >= 0.60 ? 'Review' : 'Uncertain'}
      </Text>
    </View>
  ) : null;

  return (
    <View style={styles.row}>
      <View style={[styles.iconContainer, { backgroundColor: ingredient.iconColor + '20' }]}>
        <IconButton icon={ingredient.icon} iconColor={ingredient.iconColor} size={20} />
      </View>

      <View style={styles.content}>
        {isEditing ? (
          <>
            <TextInput
              value={ingredient.name}
              onChangeText={(text) => onUpdate(ingredient.id, 'name', text)}
              style={styles.nameInput}
              placeholder="Ingredient name"
            />
            <TextInput
              value={ingredient.amount}
              onChangeText={(text) => onUpdate(ingredient.id, 'amount', text)}
              style={styles.amountInput}
              placeholder="Amount"
            />
            <TextInput
              value={String(ingredient.calories)}
              onChangeText={(text) => {
                const num = parseInt(text) || 0;
                onUpdate(ingredient.id, 'calories', num);
              }}
              keyboardType="number-pad"
              style={styles.caloriesInput}
              placeholder="Cal"
            />
          </>
        ) : (
          <>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{ingredient.name}</Text>
              {confidenceBadge}
            </View>
            <Text style={styles.details}>
              {ingredient.amount} · ~{ingredient.calories} kcal
            </Text>
          </>
        )}
      </View>

      <IconButton
        icon={isEditing ? 'check' : 'pencil'}
        size={18}
        onPress={() => setIsEditing(!isEditing)}
      />
      <IconButton
        icon="delete"
        iconColor="#ef4444"
        size={18}
        onPress={() => onRemove(ingredient.id)}
      />
    </View>
  );
}
```

---

## References & Research

### Internal References

- Current implementation: `mobile-app/src/screens/FoodTracking/MealConfirmationScreen.tsx:462-536`
- Gemini client: `backend/shared/ai/geminiClient.js:16-61`
- Editable list pattern: `mobile-app/src/screens/Onboarding/AllergiesScreen.tsx:36-60`
- API flow: `backend/functions/food/analyzeFoodOrchestrator.js:50-145`

### External References

- [React Native TextInput Docs](https://reactnative.dev/docs/textinput)
- [React Native Paper Components](https://callstack.github.io/react-native-paper/)
- [AI UX Confidence Patterns](https://www.aiuxplayground.com/pattern/confidence-score)
- [Accessibility Best Practices](https://reactnative.dev/docs/accessibility)

---

## Open Questions Resolved

| Question | Decision |
|----------|----------|
| Should ingredient calories sync with total? | No - independent (simplest, users can manually match) |
| What if user adds blank ingredient? | Allow - name defaults to "Ingredient", 0 calories |
| Modal or inline editing? | Inline - matches existing UI patterns |
| Mock fallback if empty ingredients? | No mock - show empty state with "Add Item" CTA |
| Warn on retake with edits? | No - ingredients don't persist anyway |

---

## Implementation Checklist

### Backend
- [ ] Update `geminiClient.js` prompt to request ingredients array
- [ ] Test Gemini returns valid ingredients JSON
- [ ] Verify empty array returned for unclear foods
- [ ] No changes to `/food/analyze` endpoint (pass-through)
- [ ] No changes to `logMeal.js` (ignore ingredients)

### Mobile UI
- [ ] Extend Ingredient interface with id, isUserModified, originalData
- [ ] Add editableMacros state hook
- [ ] Add editableIngredients state hook
- [ ] Create getConfidenceColor helper
- [ ] Replace static macro Text with TextInput
- [ ] Add numeric validation for macro inputs
- [ ] Create EditableIngredientRow component
- [ ] Implement addIngredient function
- [ ] Implement updateIngredient function
- [ ] Implement removeIngredient function
- [ ] Add LayoutAnimation to add/remove
- [ ] Add confidence badge to ingredient rows
- [ ] Wire "ADD ITEM" button to addIngredient
- [ ] Update handleConfirm to use editableMacros
- [ ] Add accessibility labels to all inputs

### Testing
- [ ] Unit test: macro validation (empty, negative, non-numeric)
- [ ] Unit test: getConfidenceColor thresholds
- [ ] Integration test: full flow from photo to confirm
- [ ] Manual test: iOS and Android
- [ ] Manual test: screen reader navigation
