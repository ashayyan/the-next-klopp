---
phase: 05-content-engine-app-shell-deploy
plan: "14"
subsystem: walker-qa
tags: [walker, keyboard, reduced-motion, axe, color-contrast, tab-order, wcag-1-3-2, wcag-2-4-3, qa-03, qa-05, cont-04]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-04 walker and drivers; 05-12 six oracles; 05-17 lesson frame"
provides:
  - "tests/walker/passes.ts: pointerPass, keyboardPass (?fallback=1 at 375, 768, 1440), reducedMotionPass, axe helper with color-contrast enforcement"
  - "tests/walker/motion.ts: runningAnimations and runningAnimationNames over document.getAnimations()"
  - "KeyboardDriver.tabTo checks visual order on every Tab or Shift+Tab inside main (1 px tolerance, column change allowed at 1280+)"
  - "spec test that no walker or oracle source disables color-contrast"
  - "lesson frame DOM order equals visual order below 1280 px (heading, body, visual and interaction, legend, source, nav)"
affects: [05-15, 05-16, 06, 07, 08]

actuals:
  tokens: 120000
  tasks: 2
  commits: 3
plan_head_before: 9e2f14aabd3f37cd2ff58d881dd991ab0c3b37b2
plan_head_after: e76ec0fb3c62190f5db1b1da688246cc4f6aa099

key-files:
  created:
    - tests/walker/passes.ts
    - tests/walker/motion.ts
  modified:
    - tests/walker/walker.spec.ts
    - tests/walker/drivers.ts
    - tests/oracles/quiz-choice.ts
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/layout.ts
    - src/content/runtime/LessonFrame.test.tsx
    - src/content/runtime/InteractionSlot.test.tsx
    - src/interactions/scene-playback/ScenePlayback.tsx
    - .planning/phases/05-content-engine-app-shell-deploy/05-UI-SPEC.md

key-decisions:
  - "Narrow order is heading, body, visual, legend, source, nav in DOM order (no CSS order); the 1440 grid places regions by explicit column and row (learner delegation, option 1)"
  - "At 1280+ a focus change between the centre and reading columns is allowed either way, because the step now precedes the visual in the DOM"
  - "SVG text is exempt from the undecided color-contrast check; npm run palette gates those pairs"

metrics:
  duration: "about 2 sessions"
  completed: 2026-11-29
---

# Phase 5 Plan 14: keyboard and reduced-motion passes Summary

The walker now proves every walked lesson usable with the keyboard alone at 375, 768 and 1440 px, calm under reduced motion, and free of axe violations (contrast included) in every state a learner can reach; getting there exposed and fixed a real tab-order defect in the lesson frame.

## What was built

- **Passes** (`tests/walker/passes.ts`): the pointer pass moved over unchanged in behaviour; `keyboardPass` opens `?fallback=1`, finishes each interaction through its oracle's keyboard branch with a `KeyboardDriver` (no click method, T-05-41), runs axe, Tabs to the CTA and presses Enter, and ends on the complete view; `reducedMotionPass` runs in a `reducedMotion: "reduce"` context and expects zero running animations on load, after each interaction, with a source popover open and after it closes, and a Stepped scene clock.
- **Order check** (`tests/walker/drivers.ts`): `tabTo` reads the focused element's document-relative top and column before and after each key press inside `<main>`, fails on a move more than 1 px up (Tab) or down (Shift+Tab), and presses Shift+Tab when the target precedes the focus.
- **Contrast** (QA-03): every axe call runs the WCAG 2.2 AA tags, which include `color-contrast`; it fails on any violation, on a run where the rule never ran, and on an undecided result for an HTML text node (the node is named). A spec test reads every walker and oracle source and fails on `disableRules(... color-contrast ...)` or `"color-contrast": { enabled: false }`. `npm run palette` passes.
- **Motion probe** (`tests/walker/motion.ts`): `document.getAnimations()` filtered to running and duration above 0.

## Real defect found and fixed (keyboard order)

Below 1280 px the frame used `display: contents` plus CSS `order`, so the DOM put the interaction before the step heading while the eye saw heading first. After Continue, focus lands on the heading (UI-SPEC), and Tab then skipped the interaction (Shift+Tab reached it, moving down the page). That breaks WCAG 1.3.2 and 2.4.3 and the UI-SPEC rule that tab order follows visual order. Decided by the orchestrator under the learner's delegation (option 1):

- `LessonFrame.tsx`: the reading wrapper now holds, in DOM order, the step region, the visual region (visual target and interaction slot), then a new `tail` wrapper (legend, source line, nav).
- `layout.ts`: all `order-*` classes removed; step, centre and tail are placed by explicit column and row at `xl` (grid rows `auto auto 1fr`, centre spans rows 2-3, nav pinned to the foot with `mt-auto`); text-only screens place step and tail by row span as before. `TemplateLayout` gained `tail` and `textTail` (replacing `textSource` and `textNav`).
- 1440 layout checked by screenshot (two columns unchanged); 375 and 768 reviewed with `review:screens --fixtures` (both fixtures PASS, 0 fail; the one warn is the existing taste-copy warning on fx-a-goal).
- `05-UI-SPEC.md` carries the dated amendment line "2026-11-29: narrow order is heading, body, visual for WCAG 1.3.2/2.4.3; supersedes 'visual first at 768' and 'heading, visual, body at 375'", with the layout table rows and the tab-order sentence updated.
- Visual baselines: `tests/visual` covers only `/dev/gallery` (no lesson route), so no committed baseline changes; nothing was regenerated.

## Deviations from Plan

### Auto-fixed and decided issues

**1. [Rule 4 - Architectural, decided by orchestrator] Narrow-width DOM order**
- **Found during:** Task 1 (keyboard pass red at 375 and 768)
- **Fix:** option 1 above. **Files:** LessonFrame.tsx, layout.ts, LessonFrame.test.tsx (order assertions replaced by "no CSS order" and grid-row assertions), InteractionSlot.test.tsx (tail instead of reading after the slot), 05-UI-SPEC.md. **Commit:** e76ec0f

**2. [Rule 1 - Bug] quiz-choice keyboard branch could not find the answer**
- Radio text sits in its label, so `allTextContents` was empty; the oracle now finds the answer by accessible name, then its index. **File:** tests/oracles/quiz-choice.ts. **Commit:** 826b5db

**3. [Rule 2 - Missing] scene-playback exposed no motion mode**
- The plan asks for a "playback mode readout" that does not exist in the lesson UI; the scene-playback root now carries `data-motion` (`stepped` or `smooth`). **File:** ScenePlayback.tsx. **Commit:** 494a4fc

**4. [Plan wording adjusted] Contrast edge cases**
- SVG text (glyph labels, jersey numerals) gives axe "too short" and "overlapped" incomplete results it cannot resolve; those nodes are exempt from the undecided check and covered by `npm run palette`. HTML text stays strict.
- With a source popover open, text under it is "overlapped"; those nodes are skipped for that state only, and the popover's own text is measured from computed colours (4.5:1, 3:1 for large text) by `expectDialogContrast`.
- The column-jump exception is generalised from "centre to reading" to either direction at 1280+, and Shift+Tab is used by `tabTo` when the target is above the focus.

## Verification

- `npx tsc --noEmit` clean; `npx biome ci .` clean (one pre-existing info); `npm run palette` PASS (both themes); `npx vitest run` 99 files, 1800 passed, 11 skipped.
- `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts`: 14 of 14 passed, including six keyboard tests (two fixtures at 375, 768, 1440), two reduced-motion passes, two pointer passes, two deep-link tests, the contrast-source test and the manifest test.
- `npm run review:screens -- /learn/<fixture> --fixtures --widths 375,768`: PASS for both fixtures.

## Known Stubs

None.

## Deferred Issues

The primary button hover contrast item in `deferred-items.md` is unchanged; the walker still parks the pointer and keeps `color-contrast` enabled.

## Threat Flags

None. T-05-41 mitigated: the keyboard driver type has no click.

## Self-Check: PASSED

- FOUND: tests/walker/passes.ts, tests/walker/motion.ts
- FOUND commits: 826b5db, 494a4fc, e76ec0f
