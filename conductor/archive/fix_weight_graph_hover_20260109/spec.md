# Track Specification: Fix WeightGraph Hover Alignment

## Overview
This track addresses a bug in the `WeightGraph.tsx` component where the hover tooltip does not properly align with the data points. This is specifically noticeable on the leftmost data point, where the tooltip appears offset significantly to the right (closer to the second point) rather than sitting directly on top of the selected point.

## Problem Description
- **Tooltip Misalignment:** When hovering over data points, the tooltip is not centered.
- **Leftmost Point Issue:** When the first data point is selected, the tooltip is positioned incorrectly to the right, appearing closer to the second data point.
- **Root Cause:** Likely issues with the custom coordinate math in the current `hoverOverlay` implementation.

## Functional Requirements
- **Refactor Interaction Logic:** Replace the custom `hoverOverlay` and manual coordinate calculations with the `react-native-gifted-charts` built-in `pointerConfig` to handle tooltip positioning natively and accurately.
- **Accurate Tooltip Positioning:** Ensure the tooltip sits perfectly centered above *every* selected data point, including the first and last ones.
- **Edge Point Handling:** Ensure the interaction area for the first and last points is sufficient and results in the correct visual alignment.
- **Maintain Tooltip Style:** Replicate the existing blue tooltip with white text and a bottom arrow using the `pointerLabelComponent`.

## Technical Requirements
- Use `pointerConfig` in the `LineChart` component.
- Configure `pointerLabelComponent` to render the custom blue tooltip.
- Leverage `pointerConfig.autoAdjustPointerLabelPosition` or manual logic to prevent tooltip clipping if necessary (though centering is the priority).
- Ensure `Haptics.selectionAsync()` triggers on every point change.
- Remove legacy `hoverOverlay`, `updateHoverIndex`, and related code.

## Acceptance Criteria
- [ ] Tooltip is centered directly above the leftmost data point when selected.
- [ ] Tooltip is centered directly above all other data points when selected.
- [ ] Haptic feedback occurs when the selected point changes.
- [ ] Tooltip styling (blue background, arrow) matches the current design.
