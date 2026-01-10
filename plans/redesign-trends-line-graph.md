# ✨ Redesign Trends Line Graph to Professional Aesthetic

## Overview

Transform the existing `InteractiveLineGraph` component from a basic custom SVG implementation to a polished, professional-looking weight tracking visualization matching the proposed design mockup.

**Current State**: Custom SVG with straight line segments, no gradient fills, basic tooltips
**Target State**: Smooth curved lines, gradient area fill, custom pill-shaped tooltips, minimalist aesthetic

---

## Problem Statement / Motivation

The current graph implementation looks functional but dated compared to modern fitness/health app standards. Users expect polished visualizations that:
- Feel premium and trustworthy
- Provide clear visual feedback on interaction
- Match the overall app's design language

The proposed design shows a significantly more professional look with smooth curves and gradient fills that create depth without clutter.

---

## Proposed Solution

**Approach**: Adopt `react-native-gifted-charts` library to replace the custom SVG implementation.

**Why this library**:
- Already compatible with `react-native-svg@15.12.1` (in project)
- Already compatible with `expo-linear-gradient` (in project)
- Built-in curved line support (cubic/quadratic bezier)
- Native gradient fill support for area charts
- `pointerConfig` API for interactive tooltips
- Active maintenance (78.2 benchmark score, 331 code snippets)
- Lower learning curve than Victory Native XL

**Alternative Considered**: Victory Native XL (better performance with Skia) - rejected due to additional `@shopify/react-native-skia` dependency and steeper learning curve for similar visual results.

---

## Technical Approach

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `mobile-app/package.json` | Modify | Add react-native-gifted-charts dependency |
| `mobile-app/src/components/InteractiveLineGraph.tsx` | Rewrite | Replace custom SVG with gifted-charts |
| `mobile-app/src/screens/Profile/TrendsScreen.tsx` | Modify | Update graph card header styling |
| `mobile-app/src/screens/Home/HomeScreen.tsx` | Minor | Verify compatibility (may need prop updates) |

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│ TrendsScreen / HomeScreen                               │
│  ┌───────────────────────────────────────────────────┐  │
│  │ Graph Card (LinearGradient)                       │  │
│  │  ┌─────────────────────────────────────────────┐  │  │
│  │  │ Header: "Current weight" + Value            │  │  │
│  │  └─────────────────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────────────────┐  │  │
│  │  │ InteractiveLineGraph (gifted-charts)        │  │  │
│  │  │  - LineChart with areaChart=true            │  │  │
│  │  │  - curved + curvature={0.25}                │  │  │
│  │  │  - Gradient fill (startFillColor→endFill)   │  │  │
│  │  │  - pointerConfig for tooltips               │  │  │
│  │  │  - Haptic feedback on point selection       │  │  │
│  │  └─────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## Implementation Phases

### Phase 1: Library Setup & Basic Integration

**Tasks:**
- [ ] Install `react-native-gifted-charts` and `gifted-charts-core`
- [ ] Verify Expo SDK 54 compatibility with test build
- [ ] Create minimal proof-of-concept rendering

**Files:**
```bash
# package.json - add dependencies
npm install react-native-gifted-charts gifted-charts-core
```

**Success Criteria:**
- App builds and runs without errors
- Basic LineChart renders with sample data

---

### Phase 2: Core Graph Redesign

**Tasks:**
- [ ] Rewrite `InteractiveLineGraph.tsx` using gifted-charts
- [ ] Implement smooth curved lines (`curved={true}`, `curvature={0.25}`)
- [ ] Add gradient area fill under line
- [ ] Configure minimal axes (hide gridlines, Y-axis labels)
- [ ] Preserve data transformation logic for existing prop interface

**InteractiveLineGraph.tsx (Pseudo-implementation):**

```tsx
// mobile-app/src/components/InteractiveLineGraph.tsx
import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { useAppTheme } from '../context/ThemeContext';
import * as Haptics from 'expo-haptics';

type DataPoint = {
  date: string;
  label: string;
  value: number;
};

type Props = {
  data: DataPoint[];
  width?: number;
  height?: number;
  todayIndex?: number;
  showYAxisTicks?: boolean;
  // ... preserve existing props for backward compatibility
};

export const InteractiveLineGraph: React.FC<Props> = ({
  data,
  width = 300,
  height = 200,
  todayIndex,
}) => {
  const { appColors, isDark } = useAppTheme();

  // Transform data to gifted-charts format
  const chartData = useMemo(() =>
    data.map((item, index) => ({
      value: item.value,
      label: item.label,
      date: item.date,
      // Mark today's point for special styling
      customDataPoint: index === todayIndex ? TodayPoint : undefined,
    })),
    [data, todayIndex]
  );

  // Theme-aware colors
  const lineColor = appColors.primary; // #13c8ec
  const gradientStart = isDark
    ? 'rgba(19, 200, 236, 0.3)'
    : 'rgba(19, 200, 236, 0.2)';
  const gradientEnd = 'rgba(19, 200, 236, 0.01)';

  return (
    <View style={{ width, height }}>
      <LineChart
        data={chartData}
        width={width}
        height={height}

        // Smooth curves
        curved
        curvature={0.25}

        // Gradient area fill
        areaChart
        startFillColor={gradientStart}
        endFillColor={gradientEnd}
        startOpacity={0.8}
        endOpacity={0}

        // Line styling
        color={lineColor}
        thickness={2.5}

        // Minimalist grid (hide most elements)
        hideRules
        hideYAxisText
        yAxisThickness={0}
        xAxisThickness={0}

        // Data points (hidden by default, shown on interaction)
        hideDataPoints
        dataPointsRadius={5}
        dataPointsColor={lineColor}

        // Spacing
        initialSpacing={16}
        endSpacing={16}
        spacing={(width - 32) / (data.length - 1 || 1)}

        // Animation
        isAnimated
        animationDuration={600}

        // Tooltip configuration
        pointerConfig={{
          radius: 6,
          pointerColor: lineColor,
          pointerStripHeight: height - 40,
          pointerStripColor: `${lineColor}40`,
          pointerStripWidth: 1,
          pointerLabelWidth: 100,
          pointerLabelHeight: 50,
          autoAdjustPointerLabelPosition: true,
          activatePointersOnLongPress: true, // Match existing "Hold to see"
          pointerVanishDelay: 150,

          onPointerEnter: () => {
            Haptics.selectionAsync();
          },

          pointerLabelComponent: (items) => (
            <View style={styles.tooltip}>
              <Text style={styles.tooltipLabel}>
                {items[0].date}
              </Text>
              <Text style={[styles.tooltipValue, { color: lineColor }]}>
                {items[0].value > 0 ? '+' : ''}{items[0].value.toFixed(1)} lbs
              </Text>
            </View>
          ),
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  tooltip: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    alignItems: 'center',
  },
  tooltipLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  tooltipValue: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
```

**Success Criteria:**
- Smooth curved line renders with data
- Gradient fill visible under line
- No visible gridlines or axis labels
- Animation on initial render

---

### Phase 3: Interactive Tooltips & Polish

**Tasks:**
- [ ] Implement pill-shaped tooltip with proper styling
- [ ] Add haptic feedback on data point selection
- [ ] Style "today" indicator distinctly
- [ ] Handle theme switching (light/dark gradients)
- [ ] Test ScrollView gesture conflict

**Tooltip Styling:**
```tsx
// Pill-shaped callout matching design mockup
tooltipContainer: {
  backgroundColor: 'white',
  borderRadius: 12,           // Pill shape
  paddingHorizontal: 14,
  paddingVertical: 8,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.12,
  shadowRadius: 12,
  elevation: 6,
  minWidth: 80,
  alignItems: 'center',
}
```

**Success Criteria:**
- Tooltip appears on long press (300ms)
- Haptic feedback triggers on point change
- Today's point visually distinct
- Tooltip dismisses smoothly on release

---

### Phase 4: Header Integration

**Tasks:**
- [ ] Update TrendsScreen graph card header
- [ ] Display current weight prominently (fetch from user profile or week start)
- [ ] Style header to match mockup ("Current weight" label + large value)

**TrendsScreen.tsx Header Update:**
```tsx
// mobile-app/src/screens/Profile/TrendsScreen.tsx
// Replace existing graphHeader section

<View style={styles.graphHeader}>
  <Text style={styles.graphHeaderLabel}>Current weight</Text>
  <View style={styles.graphHeaderValue}>
    <Text style={styles.weightValue}>
      {currentWeight?.toFixed(1) || '--'}
    </Text>
    <Text style={styles.weightUnit}> lbs</Text>
  </View>
</View>

// Styles
graphHeaderLabel: {
  fontSize: 13,
  color: appColors.textTertiary,
  marginBottom: 4,
},
weightValue: {
  fontSize: 32,
  fontWeight: '700',
  color: appColors.textPrimary,
  fontVariant: ['tabular-nums'],
},
weightUnit: {
  fontSize: 20,
  fontWeight: '400',
  color: appColors.textPrimary,
},
```

**Note**: This requires fetching current weight from user profile data. If not available in current API response, may need to add to dashboard endpoint or display week-start weight.

**Success Criteria:**
- Header shows "Current weight" label
- Large, bold weight value (128.5 format)
- Unit suffix styled appropriately

---

### Phase 5: Edge Cases & Testing

**Tasks:**
- [ ] Handle empty data state (no meals logged)
- [ ] Handle single data point (first day of tracking)
- [ ] Handle all-zero values (flat line)
- [ ] Test negative value display formatting
- [ ] Verify HomeScreen graph compatibility
- [ ] Test on both iOS and Android

**Edge Case Handlers:**

```tsx
// Empty state
if (!data || data.length === 0) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyText}>
        Log meals to see your weekly trend
      </Text>
    </View>
  );
}

// Single point (can't draw curve)
if (data.length === 1) {
  return (
    <View style={styles.singlePointContainer}>
      <View style={styles.singlePoint} />
      <Text style={styles.singlePointLabel}>
        {data[0].value > 0 ? '+' : ''}{data[0].value.toFixed(1)} lbs
      </Text>
      <Text style={styles.keepLogging}>
        Keep logging to see your trend
      </Text>
    </View>
  );
}
```

**Success Criteria:**
- Empty state shows helpful message
- Single point renders without crash
- All-zero line displays correctly
- Negative values show with minus sign

---

## Acceptance Criteria

### Functional Requirements
- [ ] Graph displays smooth curved line (bezier interpolation)
- [ ] Gradient fill visible under line, fading to transparent
- [ ] Tooltip appears on long press showing date and value
- [ ] Haptic feedback triggers when selecting data points
- [ ] Today's data point visually distinct from others
- [ ] Graph animates on initial render (600ms duration)
- [ ] Works correctly in both light and dark themes

### Non-Functional Requirements
- [ ] No visible jank during scroll in parent ScrollView
- [ ] Renders within 100ms after data available
- [ ] Bundle size increase < 50KB from new dependency
- [ ] Maintains existing prop interface for backward compatibility

### Quality Gates
- [ ] Manual testing on iOS simulator
- [ ] Manual testing on Android emulator
- [ ] Theme switching test (light → dark → light)
- [ ] Empty state, single point, and full week scenarios tested

---

## Dependencies & Prerequisites

**New Dependencies:**
```json
{
  "react-native-gifted-charts": "^1.4.x",
  "gifted-charts-core": "^0.1.x"
}
```

**Existing Dependencies (verified compatible):**
- `react-native-svg@15.12.1` - Required by gifted-charts
- `expo-linear-gradient@15.0.8` - May be used for gradients
- `react-native-reanimated@4.1.1` - For any custom animations
- `expo-haptics` - For haptic feedback

**Prerequisites:**
- [ ] Verify gifted-charts works with Expo SDK 54 (test build)
- [ ] Confirm `expo-linear-gradient` vs `react-native-linear-gradient` compatibility

---

## Risk Analysis & Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Library incompatible with Expo 54 | Low | High | Test in feature branch before committing |
| ScrollView gesture conflicts | Medium | Medium | Use `activatePointersOnLongPress` to differentiate from scroll |
| Bundle size increase significant | Low | Low | gifted-charts is tree-shakeable; measure before/after |
| Visual regression in dark mode | Medium | Medium | Test both themes; define separate gradient colors |
| Performance degradation | Low | Medium | Profile render times; compare with baseline |

---

## Open Questions (Require Clarification)

### Critical
1. **What should the header display?** The mockup shows "Current weight: 128.5 lbs" but the graph data is `projected_change_lbs` (delta values). Should header show:
   - User's actual current weight from profile?
   - Week-start weight?
   - Today's projected change?

2. **Should the zero reference line be preserved?** Current graph has dashed y=0 line for weight gain/loss reference. Should this remain for semantic clarity?

### Important
3. **Curve type preference?** `curvature={0.25}` (default bezier) vs monotone interpolation? Monotone prevents overshoot between points.

4. **Tooltip content?** Keep date + value, or simplify to value only?

---

## References & Research

### Internal References
- Current component: `mobile-app/src/components/InteractiveLineGraph.tsx`
- TrendsScreen usage: `mobile-app/src/screens/Profile/TrendsScreen.tsx:852-868`
- HomeScreen usage: `mobile-app/src/screens/Home/HomeScreen.tsx:687-694`
- Theme tokens: `mobile-app/src/config/designSystem.ts:11-106`

### External References
- [react-native-gifted-charts GitHub](https://github.com/Abhinandan-Kushwaha/react-native-gifted-charts)
- [gifted-charts Line Chart Props](https://github.com/Abhinandan-Kushwaha/react-native-gifted-charts/blob/master/docs/LineChart/LineChartProps.md)
- [Live Examples](https://gifted-charts.web.app/linechart)

---

## Assumptions (if questions unanswered)

1. Header displays "This Week's Pace" with today's projected change, not absolute weight
2. Zero reference line will be subtle gray dashed line (preserved for clarity)
3. Use `curvature={0.25}` (default bezier) for smooth aesthetic
4. Tooltip shows both date label and value
5. Long press (300ms) activates tooltip to avoid scroll conflicts
6. Haptic feedback on point selection (matches app patterns)
