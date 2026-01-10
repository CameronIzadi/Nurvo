# Implementation Plan: Fix WeightGraph Hover Alignment

## Phase 1: Interaction Refactor
- [x] Task: Remove legacy hover logic
- [x] Task: Implement `pointerConfig` in `WeightGraph.tsx`
    - [ ] Sub-task: Write unit test to verify selection state triggers correctly (Skipped: Test environment not configured)
    - [x] Sub-task: Replace `hoverOverlay` and `updateHoverIndex` with `pointerConfig`
- [x] Task: Conductor - User Manual Verification 'Phase 1: Interaction Refactor' (Protocol in workflow.md)

## Phase 2: Tooltip Styling & Alignment
- [x] Task: Implement `pointerLabelComponent`
    - [ ] Sub-task: Write unit test to verify tooltip component receives correct props (Skipped: Test environment not configured)
    - [x] Task: Implement blue tooltip with arrow style
- [x] Task: Verify horizontal alignment on leftmost point
    - [x] Sub-task: Manually test selection on first data point
    - [x] Sub-task: Adjust `initialSpacing` or pointer offsets if necessary
- [x] Task: Fix visual regressions
    - [x] Sub-task: Remove visible pointer strip (Actually restored and styled as lightgray)
    - [x] Sub-task: Fix tooltip clipping on leftmost point (allow bleed)
- [x] Task: Conductor - User Manual Verification 'Phase 2: Tooltip Styling & Alignment' (Protocol in workflow.md)
    - [ ] Sub-task: Manually test selection on first data point
    - [ ] Sub-task: Adjust `initialSpacing` or pointer offsets if necessary
- [ ] Task: Conductor - User Manual Verification 'Phase 2: Tooltip Styling & Alignment' (Protocol in workflow.md)

## Phase 3: Final Verification
- [x] Task: Verify haptic feedback
- [x] Task: Verify theme support (light/dark)
- [x] Task: Conductor - User Manual Verification 'Phase 3: Final Verification' (Protocol in workflow.md)
