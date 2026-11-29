---
phase: 06-learner-experience-progress
plan: 09
subsystem: ui
tags: [arrange-shape, interaction, pitch, matching, grading, accessibility, keyboard, tap-then-tap, callouts, text-version, walker, fixture]
requires:
  - phase: 06-learner-experience-progress
    provides: 06-07 answer glyphs, placeCallouts, CalloutList, onPitchClick, useDraggableEntity onTap
  - phase: 06-learner-experience-progress
    provides: 06-08 tap-pitch cells.ts, the oracle's Select helper, fx-pitch-answers
provides:
  - "arrange-shape registered interaction: props schema { itemId }, lazy component, text version and walker oracle"
  - "match.ts: feasibleWithin (perfect matching within tolerance decides correctness) and minSumAssignment (bitmask DP, tie-broken by the smaller maximum, optional within-limit)"
  - "grade.ts: gradeShape, gradeShapeCells, calloutsOf, startsSolved, count line and the text-version note (pure, canonical metres)"
  - "Tap then tap on discs (WCAG 2.5.7), a keyboard handle per disc, live shape lines, numbered callouts through placeCallouts"
  - "quiz-item validator check: an arrange-shape item may not start already solved, in the main or the text version"
  - "fx-pitch-answers gains touch-the-line (q-arrange-line) and lock-in-shape (q-back-four); three lock-in questions: tap-pitch, arrange-shape, choice"
  - "Select gains hideLabel and groups; DraggableHandle and SceneLayer gain onTap"
affects: [06-10, 06-11, 06-14]

actuals:
  tokens: 23000
  tasks: 3
  commits: 3
plan_head_before: 144885da4f2b83667aad9ad88857566375040215
plan_head_after: ab4340bfcfbf0f05f24b0312f37df36ba5c33f62

tech-stack:
  added: []
  patterns:
    - "Correctness and display are two functions: feasibleWithin decides, minSumAssignment draws; a correct shape is drawn with an assignment limited to the tolerance so Correct never sits above a gap line"
    - "One task hook (useShapeTask) serves both versions: positions, the graded result, the picked-up disc, panel focus and one onDone from a layout effect"
    - "The screen is drawn from one driver value { answerState, positions, t }, written to the root as data-arrange-shape and data-answer-state"
    - "The board is a Scene (kind board): discs as entities, one shape annotation per shapeLines pair, so the lines follow the discs through SceneLayer positions"
    - "Callout balloons are placed inside the Pitch (they need the live view) from the pure calloutsOf list; the words live in the panel's ordered list"

key-files:
  created:
    - src/interactions/arrange-shape/ArrangeShape.tsx
    - src/interactions/arrange-shape/ArrangeShapeFallback.tsx
    - src/interactions/arrange-shape/match.ts
    - src/interactions/arrange-shape/grade.ts
    - src/interactions/arrange-shape/ArrangeShape.test.tsx
    - src/interactions/arrange-shape/match.test.ts
    - src/interactions/arrange-shape/grade.test.ts
    - tests/oracles/arrange-shape.ts
    - tests/walker/pitch-answers.spec.ts
  modified:
    - src/interactions/schemas.ts
    - src/interactions/registry.ts
    - src/pitch/glyphs/PlayerGlyph.tsx
    - src/pitch/glyphs/SceneLayer.tsx
    - src/ui/Select.tsx
    - scripts/lib/content/rules/interactions.ts
    - scripts/lib/content/rules/interactions.test.ts
    - tests/oracles/index.ts
    - tests/oracles/tap-pitch.ts
    - tests/walker/glossary.spec.ts
    - content/_fixtures/fx-pitch-answers/lesson.json
    - content/_fixtures/fx-pitch-answers/lesson.mdx
    - content/lesson-manifest.json

key-decisions:
  - "A correct shape is drawn with the minimum-total assignment restricted to pairs inside the tolerance; an incorrect one with the unrestricted minimum-total assignment. Otherwise a valid shape could show 'Correct' over '3 of 4 players within 4 m'"
  - "Start positions must be unsolved in both versions: the validator checks the start in metres (4 m) and the start cells at the widened tolerance (12.2 m), because an untouched text version grades each player at the cell its start stands in"
  - "A tap that places a disc keeps it picked up (another tap moves it again); a tap on another disc switches the pick; checking clears the pick. The pitch click only acts while a disc is picked up"
  - "The callout words sit in an ordered list inside the feedback panel (UI-SPEC item 5), under the pitch at every width; the pitch carries numbers only"
  - "Disc text is the shirt number when the label is 1 to 99 and the label itself otherwise (RB, CM); the handle name is then 'Team A, number 3, x ..., y ...' or 'Team A, RB, x ..., y ...'"

patterns-established:
  - "Select takes titled groups (the 24 cells grouped by column) and a hidden visible label for a select inside a table row"
  - "A click on a draggable handle that offers onTap never reaches the pitch's own click handler"

requirements-completed: [LRN-05, LRN-07]

coverage:
  - id: D1
    description: "A learner drags four discs into a back four, checks it, and reads how many players are within tolerance (pointer pass of fx-pitch-answers)"
    requirement: LRN-05
    verification:
      - kind: e2e
        ref: "npm run e2e: fx-pitch-answers pointer pass and reduced-motion pass"
        status: pass
    human_judgment: false
  - id: D2
    description: "A valid shape is never marked wrong: correctness is a perfect matching within tolerance, not the minimum-total assignment"
    requirement: LRN-05
    verification:
      - kind: unit
        ref: "src/interactions/arrange-shape/match.test.ts#is true when a valid pairing exists that the minimum-sum assignment would not pick; grade.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The same shape is made by taps only (no drag), and by keyboard on the disc handles; both read out and pass axe"
    requirement: LRN-07
    verification:
      - kind: e2e
        ref: "tests/walker/pitch-answers.spec.ts (tap then tap at 375 and 1440; handles by keyboard; Check shape before any move)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The text version answers the same item with one grid-cell Select per player, by keyboard only, and says how it counts"
    requirement: LRN-07
    verification:
      - kind: e2e
        ref: "fx-pitch-answers keyboard pass at 375, 768, 1440"
        status: pass
    human_judgment: false
  - id: D5
    description: "No callout balloon overlaps a disc, an answer glyph or another balloon at 375, 768 and 1440; at most three balloons, words in the list"
    requirement: LRN-05
    verification:
      - kind: e2e
        ref: "tests/walker/pitch-answers.spec.ts#never overlap a disc, an answer glyph or each other"
        status: pass
    human_judgment: false
  - id: D6
    description: "An arrange-shape item that starts already solved is refused by the validator"
    requirement: LRN-05
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules/interactions.test.ts#quiz-item checks what JSON Schema cannot say about a pitch item"
        status: pass
    human_judgment: false
  - id: D7
    description: "How the rings, diamonds, gap lines and balloons look on the real screens in the dark theme, and the achromatopsia capture"
    verification: []
    human_judgment: true
    rationale: "Light theme was checked in screenshots at 375 and 1440 (scratchpad, not committed); the review:screens collector for the checked states belongs to 06-14"

duration: 85min
completed: 2026-11-29
status: complete
---

# Phase 6 Plan 09: arrange-shape Summary

**Answer a tactics question by moving discs into a shape: drag, tap then tap, or arrow keys, graded by a perfect one-to-one matching so a valid shape is never marked wrong, with a ring and a green diamond per player, a gap line only where a player is off, and at most three numbered callouts that never pile up.**

## Performance

- **Duration:** about 85 min
- **Completed:** 2026-11-29
- **Tasks:** 3 (one tracer, one TDD auto, one auto)
- **Commits:** 3, measured from the plan ledger

## Accomplishments

- Task 1 (tracer): `arrange-shape` goes end to end. Registry entry, `{ itemId }` props, `ArrangeShape` (discs on a board Scene with live shape lines, drag with pointer capture clamped to the pitch, "Check shape" allowed before any move, reveal of rings, diamonds and gap lines, feedback panel with focus, one `onDone` from a layout effect), `ArrangeShapeFallback` (a table, one grouped 24-cell Select per player), the walker oracle, and the two new `fx-pitch-answers` steps with the `back-four` term first used on the touch step.
- Task 2: `match.test.ts` proves the feasible-but-not-minimum-sum case (6.47 m against 7.21 m, one pair 4.47 m over), the brute-force optimum at n = 3 and 4, n = 11 under 200 ms, and the tie-break. `grade.ts` gains `calloutsOf` and `startsSolved`; the `quiz-item` rule refuses an item whose start is already solved in either version.
- Task 3: tap then tap (a tap picks a disc up with a dashed highlight ring and "Number {label} selected. Tap the pitch to place it.", a tap on the pitch places it, a second tap on the disc puts it down), a readout after each settle, numbered callouts through `placeCallouts` with the words in an ordered list in the panel, and `tests/walker/pitch-answers.spec.ts` (taps only, handles by keyboard, Check shape before any move, balloon geometry at three widths, axe at each).

## Task Commits

1. **Task 1: arrange-shape end to end, fixture and oracle** - `947c222`
2. **Task 2: matching, display pairs, callouts, start-position check** - `bc190fc`
3. **Task 3: tap then tap, selection ring, callouts, walker geometry check** - `ab4340b`

## Verification

- `npx vitest run`: 128 files, 2327 passed, 11 skipped (pre-existing skips).
- `npm run validate`: 3 lessons, no problems. `npm run typecheck` and `npm run lint` exit 0.
- `npm run e2e` (fixtures build, port 4174): 66 passed, 1 failed in the full run. The failure was `glossary.spec.ts` "scene visual", which read the `back-four` term on the step that no longer marks it; fixed in Task 3 (the spec now opens `touch-the-line`) and the file passes. `pitch-answers.spec.ts`: 8 passed. `fx-pitch-answers` passes performance, pointer, reduced-motion, keyboard (375, 768, 1440) and deep-link tests with zero axe violations.
- No Python ran. No server was left running (the walker's preview is started and stopped by Playwright).

## Decisions Made

See `key-decisions`. The cross cut: matching, wording and the start check live in pure files that the component, the text version, the validator and the oracle all import (T-06-26, T-06-27).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The display assignment must not contradict a Correct verdict**
- **Found during:** Task 1 (writing `gradeShape`)
- **Issue:** The plan draws the minimum-total assignment. For a shape that `feasibleWithin` accepts, that assignment can leave one pair over the tolerance, so the panel would read "Correct" above "3 of 4 players within 4 m" and a gap line.
- **Fix:** `minSumAssignment` takes an optional `within` limit; a correct shape is drawn with the minimum-total assignment among pairs inside the tolerance (falls back to the unrestricted one when none exists). The unrestricted function is unchanged and tested as the plan says.
- **Files modified:** match.ts, grade.ts, match.test.ts, grade.test.ts
- **Commit:** 947c222, bc190fc

**2. [Rule 1 - Bug] Fixture starts were already solved in the text version**
- **Found during:** Task 2 (writing `startsSolved`)
- **Issue:** The Task 1 starts were more than 4 m from every spot, but each start cell's centre was within 12.2 m of its spot, so pressing "Check shape" in the text version with nothing chosen read "Correct". The plan's validator wording only names the main-version start.
- **Fix:** `startsSolved` checks both versions; the validator message is the plan's. The `fx-pitch-answers` starts and the interactions test item moved to x of 50 or more.
- **Files modified:** grade.ts, interactions.ts, interactions.test.ts, lesson.json, lesson-manifest.json
- **Commit:** bc190fc

**3. [Rule 3 - Blocking] Shared pitch and UI code needed small additive hooks**
- **Found during:** Tasks 1 and 3
- **Issue:** `DraggableHandle` and `SceneLayer` had no way to pass a tap to the caller (the hook had `onTap`, the handle did not), a handle's click reached the pitch's click handler, and `Select` could neither hide its visible label in a table row nor group options.
- **Fix:** `onTap` on `DraggableHandle` and `onEntityTap` on `SceneLayer` (the handle stops the click only when `onTap` is given, so drag-player is unchanged); `hideLabel` and `groups` on `Select`.
- **Files modified (not in the plan's list):** src/pitch/glyphs/PlayerGlyph.tsx, src/pitch/glyphs/SceneLayer.tsx, src/ui/Select.tsx, tests/oracles/tap-pitch.ts (exports `pickWithKeyboard`)
- **Commit:** 947c222

**4. [Rule 3 - Blocking] A 06-08 walker test read the term on a step that no longer marks it**
- **Found during:** full e2e run
- **Issue:** The plan moves the `back-four` mark to its first use, so `glossary.spec.ts` (06-08) no longer found a term on `connect-the-answers`.
- **Fix:** the spec opens `touch-the-line`; the connect step keeps the words unmarked.
- **Files modified:** tests/walker/glossary.spec.ts
- **Commit:** ab4340b

### Choices where the plan was open

- A placing tap keeps the disc picked up, so it can be moved again by tapping elsewhere; checking clears the pick.
- Item-level `scene`, `atEvent` and `phases` are parsed and not drawn (see Known Stubs).
- The legend lists "Highlighted" for the pick ring from the first screen until the shape is checked, so the layout does not jump when the first disc is picked up.

## Known Stubs

None in the screens. The optional `scene`, `atEvent` and `phases` fields of an `arrange-shape` item are parsed by the schema and not rendered (no context scene, no phase caption); `fx-pitch-answers` uses none. Recorded in `deferred-items.md`; the caption line is 06-11's.

## Issues Encountered

- The 06-05 glossary flake (`aria-hidden-focus` from Base UI focus guards) failed again in 2 of 4 isolated runs of `glossary.spec.ts`; it passed in the full e2e. Recorded in `deferred-items.md`, not touched.
- Two shell commands failed to parse (a long heredoc); nothing had been applied, and the edits were redone with the Edit and Write tools.

## Threat Flags

None. T-06-27: `players` is bounded to 3 to 11 by the schema, `minSumAssignment` also throws above 11, and the n = 11 case is timed in `match.test.ts`. T-06-28: labels are schema-capped strings rendered as React text, and callout words are built from numbers and labels only. No package was installed.

## Next Phase Readiness

- 06-10 and later can render `ArrangeShape` for a review card through the same registry entry; `useShapeTask` exposes the graded result (`pairs` with distance and within per player) a recorder needs (D-41). No recorder exists yet in the lesson runtime.
- The caption line under the checked pitch, and any context scene for an item, are open (06-11 and the deferred item).
- 06-14's `review:screens` should capture the checked and picked-up states of `touch-the-line` and `lock-in-shape` in both themes, plus the achromatopsia capture.

## Self-Check: PASSED

- FOUND: src/interactions/arrange-shape/ArrangeShape.tsx, ArrangeShapeFallback.tsx, match.ts, grade.ts and the three test files; tests/oracles/arrange-shape.ts; tests/walker/pitch-answers.spec.ts
- FOUND commits: 947c222, bc190fc, ab4340b
