---
phase: 07-golden-lesson-track-0
plan: "04"
subsystem: pitch-size
tags: [pitch-size, drag, pitch-frame, glyphs, adr-0016, size-still, palette, walker]

requires:
  - phase: 07-golden-lesson-track-0
    provides: pitch-size steppers and pure model (07-01), golden lesson draft with the touch step
  - phase: 03-pitch-standard
    provides: Pitch, makeView, useDraggableEntity, nudgeTracker, glyph registries, placeChip
provides:
  - optional frame input on makeView and Pitch (fixed stage, origin at the pitch corner)
  - optional constrain input on useDraggableEntity
  - full pitch-size interaction (drag, arrows, steppers, zones, chips, readout, display mode) and PitchSizeBoard
  - corner-handle and size-bound glyphs in sizeRegistry.ts, legend sizeGlyphs, ADR 0016
  - MDX component SizeStill show=standard|law1|international|ranges|answer with closed presets and a validator check
  - palette row corner-handle edge (highlight) / pitch surface, DESIGN.md 3.1 row and section 4 size notation
affects: [07-07, 07-17, 07-21]

actuals:
  tokens: 20000
  tasks: 3
  commits: 3
plan_head_before: b0d7cda56f8b284b36e4ba427a7ba72b860710a5
plan_head_after: 71973936a871b7f5a44d372cd57ab7aa5b7ae0e3

tech-stack:
  added: []
  patterns:
    - "A fixed frame prop on Pitch keeps the stage still while the field changes size inside it"
    - "constrain(p) on the drag hook maps every drag and nudge result onto the legal positions before the nudge tracker records it"
    - "Closed preset list in model.ts, checked by the validator and again by the component (SizeStill)"
    - "Visible readout plus a separate sr-only live region that is set only on release, a settled nudge run or a stepper commit"

key-files:
  created:
    - src/pitch/glyphs/SizeGlyphs.tsx
    - src/pitch/glyphs/sizeRegistry.ts
    - src/pitch/glyphs/size.test.tsx
    - src/content/mdx/SizeStill.tsx
    - src/content/mdx/SizeStill.test.tsx
    - tests/walker/pitch-size.spec.ts
    - docs/decisions/0016-pitch-size-glyphs.md
    - content/_fixtures/invalid/unknown-component--size-still/
    - .planning/phases/07-golden-lesson-track-0/deferred-items.md
  modified:
    - src/pitch/view.ts
    - src/pitch/view.test.ts
    - src/pitch/Pitch.tsx
    - src/pitch/useDraggableEntity.ts
    - src/pitch/legend/Legend.tsx
    - src/interactions/SceneLegend.tsx
    - src/interactions/pitch-size/PitchSize.tsx
    - src/interactions/pitch-size/model.ts
    - src/interactions/pitch-size/model.test.ts
    - src/content/mdx/components.tsx
    - scripts/lib/content/rules/safety.ts
    - content/_fixtures/invalid/unknown-component/expected.txt
    - tests/oracles/pitch-size.ts
    - scripts/adr.test.ts
    - scripts/design/check-palette.ts
    - scripts/design/check-palette.test.ts
    - scripts/design/design-md.test.ts
    - docs/DESIGN.md
    - content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.mdx
    - content/lesson-manifest.json

key-decisions:
  - "Arrow keys follow the screen (the Phase 3 nudge mapping): on a horizontal pitch Right grows the touchline and Down grows the goal line; on a vertical pitch Up grows the touchline and Right grows the goal line. The plan text said ArrowUp 23 times; that would shrink the goal line on a horizontal pitch."
  - "useDraggableEntity gained an optional constrain input so the Law 1 polygon applies before the nudge tracker records a position (otherwise a clamped nudge left a stale pending point and swallowed the next key press)."
  - "The visible readout is a plain block (data-interaction-readout); the spoken one is a separate sr-only role=status set only on release, a settled arrow run or a stepper commit."
  - "Interactive legend lists only what is drawn (Pitch corner, Zone); Law 1 limit appears when size-bound outlines are drawn (display mode and the stills)."
  - "Chip placement: the Law 1 chip sits inward of the zone's far corner and the international chip outward of the rectangle's near corner, so the start handle and the 105 by 68 point are never covered."

patterns-established:
  - "Display mode of an interaction reports done on mount; its oracle returns at once and asserts no handle and no readout"

requirements-completed: [GOLD-01, GOLD-02]

duration: 26min
completed: 2026-11-29
status: complete
---

# Phase 7 Plan 04: pitch-size touch interaction Summary

**The golden touch step is the real D-05 interaction: drag or arrow-nudge the corner of a real pitch inside a fixed 120 by 90 m frame, with Law 1 and international zones, two new glyphs under ADR 0016, a display mode, and a `<SizeStill>` MDX still for the see, predict and reveal screens.**

## Performance

- **Duration:** about 26 min (22:50 to 23:16 local)
- **Tasks:** 3 of 3, one commit each, plus this summary

## Accomplishments

- `makeView` and `Pitch` take an optional `frame`; the viewBox covers the frame, the canonical origin stays at the pitch corner (top-left horizontal, bottom-left vertical). With no frame every number is as before. `view.test.ts` pins both orientations, that the stage does not rescale as the field grows, the round trip, and the no-frame case.
- `PitchSize`: corner handle (22 px square, 44 px hit area) driven by `useDraggableEntity` and the nudge tracker, 1 m per arrow and 5 m with Shift, no other key acts, Escape cancels a drag. Drag, arrows and the two steppers drive one value. The Law 1 polygon (90,45), (120,45), (120,90), (91,90), (90,89) clamps every result: 91 by 90 allowed, 90 by 90 becomes 90 by 89.
- Readout lines switch at the real values (the existing pinned model); `limitSentence`, `nextSize` (non-finite input keeps the previous value, T-07-07), `constrainCorner`, `announcement`, `handleName` and the still presets are pure and unit-tested (33 model tests).
- Two zones (Law 1 polygon, international rectangle) with chips placed by the chip rule; the answer diamond for `show="answer"` draws in over `--duration-draw` (the `draw-in` keyframe, instant under reduced motion).
- `corner-handle` and `size-bound` glyphs in `sizeRegistry.ts`, `Legend` and `SceneLegend` take `sizeGlyphs`; `size.test.tsx` pins words, token colours and shapes. ADR 0016 records them with the Pitch `frame` prop and the hook `constrain` input.
- `<SizeStill show>` renders `PitchSizeBoard` through `<Visual>`; the validator refuses an unknown or missing `show` as `unknown-component` (fixture `unknown-component--size-still`), and the component draws nothing for one (T-07-08).
- Palette gate row `corner-handle edge (highlight) / pitch surface` (13.3 dark, 15.2 light, gate 3:1); DESIGN.md 3.1 table regenerated, section 4 gains the size notation table.
- Oracle: pointer drags the handle to the screen point of (105, 68) through `makeView`; keyboard presses the arrows (orientation-aware); `completeWithSteppers` keeps the 07-01 path; display mode is a no-op.
- `tests/walker/pitch-size.spec.ts`: 15 tests (start state, clamps and limit sentences, 100/99 by 64 and 110/111 by 75 switches, drag, far-outside clamp, quiet live region mid-drag, frame never rescales, arrows, no other key, zones and legend, handle and chips inside the pitch at 375, 768 and 1440, axe).

## Verify results

| Check | Result |
|-------|--------|
| `npx vitest run src/pitch src/interactions src/content/mdx scripts/adr.test.ts scripts/lib/content/rules.test.ts` | pass |
| `npx vitest run` (whole suite) | 166 files, 2814 tests pass in three runs; one earlier run had 2 failures, not reproduced (see deferred-items.md) |
| `npm run e2e` (full walker, fixtures build, port 4174) | 153 passed, 0 failed; layers spec prints ok for all ten layers |
| `npm run e2e -- -g "pitch-size"` | 15 passed |
| `npm run lint`, `npm run typecheck`, `npm run palette`, `npm run tokens:check` | exit 0 |
| `npm run review:screens -- "/learn/pitch-dimensions?step=touch-drag-corner" --fixtures --widths 375,768,1440 --theme both` (port 4175) | REVIEW: PASS, 0 fail, 0 warn |
| PitchSize interaction chunk | 3.65 KB gzip (budget 60) |
| Lesson route JS (perf test) | 289.7 KB gzip, budget 300; it was 275.9 KB before this plan (PitchSize now pulls the legend and glyph code into the lesson route) |
| Shell entry | index chunk 167.9 KB gzip, perf test passes (budget 220) |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Plan oracle path would shrink the goal line**
- **Found during:** Task 1 (oracle)
- **Issue:** The plan says the keyboard path presses ArrowUp 23 times. The hook maps arrows through the screen, so on a horizontal pitch ArrowUp moves the handle up and shrinks the goal line.
- **Fix:** The oracle reads `data-orientation` and presses ArrowRight then ArrowDown (horizontal) or ArrowUp then ArrowRight (vertical, the 375 px keyboard pass).
- **Files modified:** tests/oracles/pitch-size.ts

**2. [Rule 2 - Missing functionality] `constrain` input on the drag hook**
- **Found during:** Task 1
- **Issue:** Clamping to the Law 1 polygon in the component only left an unclamped pending point in the nudge tracker, so the first key press back from an edge was lost.
- **Fix:** Optional `constrain(p)` on `useDraggableEntity`, applied before `onMove` and before the tracker records the position. Additive; no existing caller changes. Listed in ADR 0016.
- **Files modified:** src/pitch/useDraggableEntity.ts (not in the plan's file list)

**3. [Rule 1 - Bug] Walker drag was off by one metre**
- **Found during:** Task 1 (first e2e run)
- **Issue:** The test helper scrolled the pitch into view after reading the handle box, so the grab offset included the scroll distance (105 by 67). The first assertion also passed on the K.17 line text.
- **Fix:** Target first, handle box second; the heading has `data-readout-size` and the tests assert it exactly.

**4. [Rule 3 - Blocking] design-md test and palette test fixtures knew only the old tables**
- **Found during:** Task 3
- **Issue:** `design-md.test.ts` expected nothing between "Answer notation" and "Sizing"; the recorded palette fixtures had no `highlight` token.
- **Fix:** The test now checks the size notation rows against `SIZE_GLYPH_IDS`; recorded fixtures use the theme ink as the highlight (the app value in both themes). No threshold changed.
- **Files modified:** scripts/design/design-md.test.ts, scripts/design/check-palette.test.ts

**5. Plan wording kept as written where it was loose**
- The unknown-component message now lists SizeStill, so the existing `unknown-component` fixture's `expected.txt` changed by that one word.
- The interactive legend lists Pitch corner and Zone but not Law 1 limit, because no size-bound outline is drawn there; the legend is generated from what is drawn (DESIGN.md 4).

**Walker assertions:** none weakened. The generic walker stayed green; the golden lesson's touch-step copy changed (22 to 29 words) and the manifest was regenerated.

## Auth gates

None.

## Known Stubs

None. `<SizeStill>` is built and tested but not yet used in the golden lesson MDX; 07-07 places it on the see, predict and reveal screens and 07-17 on the loop thumbnails.

## Deferred findings (for 07-21)

None from the taste review at 375, 768 and 1440 in both themes. The review tool cannot type into the steppers, so the 105 by 68 and clamp-edge states were not captured by `review:screens`; the start state was reviewed and the walker spec covers the other states (functional, axe and bounds, not taste).

## Threat flags

None beyond the plan's register. T-07-07 (nextSize and clampSize on every value; the shared screen conversion returns null for a non-finite matrix) and T-07-08 (closed show list, validator and component) are implemented and tested.

## Self-Check: PASSED

Files verified present: SizeGlyphs.tsx, sizeRegistry.ts, size.test.tsx, SizeStill.tsx, SizeStill.test.tsx, pitch-size.spec.ts, 0016-pitch-size-glyphs.md, the unknown-component--size-still fixture, deferred-items.md. Commits verified in history: 97938e2, 243a120, 7197393.
