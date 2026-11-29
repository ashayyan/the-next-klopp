---
phase: 06-learner-experience-progress
plan: 08
subsystem: ui
tags: [tap-pitch, interaction, pitch, grading, accessibility, keyboard, text-version, walker, fixture]
requires:
  - phase: 06-learner-experience-progress
    provides: 06-07 answer glyphs, onPitchClick, useDraggableEntity onTap, legend answerGlyphs input
  - phase: 06-learner-experience-progress
    provides: 06-05 glossary terms (penalty-area, goal-line, back-four) and the Term component
provides:
  - "tap-pitch registered interaction: props schema { itemId }, lazy component, text version and walker oracle"
  - "grade.ts: gradeTap, gradeCell, gradeZone, describeGap and polygon helpers (pure, canonical metres)"
  - "cells.ts: the 6 x 4 named grid for both attack directions"
  - "context.ts: the context scene cut at atEvent so the decision is not drawn"
  - "fx-pitch-answers fixture lesson (third fixture, effort low, 5 min) and the regenerated manifest"
  - "tests/oracles/tap-pitch.ts answering with the component's own grade.ts and cells.ts"
affects: [06-09, 06-10, 06-11, 06-14]

actuals:
  tokens: 25000
  tasks: 3
  commits: 3
plan_head_before: 9290dd9955550ca6cb60510bc7cbebd323924d87
plan_head_after: 6299b9fdaf5891609a6f562c4970685213cedd9b

tech-stack:
  added: []
  patterns:
    - "One task hook (useTapTask) serves both versions: the answer state, the graded result, panel focus and one onDone from a layout effect"
    - "The screen is drawn from one driver value { answerState, tap, t }, written to the root as data-tap-pitch and data-answer-state"
    - "The oracle imports grade.ts and cells.ts and picks a correct cell by searching all 24, so it cannot drift from the component"
    - "A Base UI Select is driven by keyboard by reading the highlighted option from the popup, not by counting arrow presses"

key-files:
  created:
    - src/interactions/tap-pitch/TapPitch.tsx
    - src/interactions/tap-pitch/TapPitchFallback.tsx
    - src/interactions/tap-pitch/grade.ts
    - src/interactions/tap-pitch/cells.ts
    - src/interactions/tap-pitch/context.ts
    - src/interactions/tap-pitch/TapPitch.test.tsx
    - src/interactions/tap-pitch/grade.test.ts
    - src/interactions/tap-pitch/cells.test.ts
    - src/interactions/tap-pitch/context.test.ts
    - tests/oracles/tap-pitch.ts
    - tests/walker/tap-pitch.spec.ts
    - content/_fixtures/fx-pitch-answers/lesson.json
    - content/_fixtures/fx-pitch-answers/lesson.mdx
  modified:
    - src/interactions/schemas.ts
    - src/interactions/registry.ts
    - tests/oracles/index.ts
    - scripts/lib/content/rules/interactions.ts
    - scripts/lib/content/rules/interactions.test.ts
    - tests/walker/glossary.spec.ts
    - content/lesson-manifest.json

key-decisions:
  - "Item questions carry no direction word. The component adds one line under the prompt, 'Your team attacks towards the right / left / top of the pitch / bottom of the pitch', from the orientation on screen, so the wording is right at 375 px (vertical) as well as at 1440"
  - "The context scene hides the decision event and every later one (events cut at atEvent); drawing events[atEvent] would show the very pass line the learner is asked to predict"
  - "A text-version answer that is correct by cell or by named zone says 'That area holds the spot.' or 'That zone holds the spot.', not 'Within N m of the spot.', because the cell centre can be far from the spot"
  - "The answer handle keeps to the field (runoff 0) and its click does not bubble to the pitch, so one tap places once"

patterns-established:
  - "A walker spec beside the generic one (tests/walker/tap-pitch.spec.ts) holds what the oracle passes cannot reach: the main-version keyboard, the error line, the paused scene and a vertical click"

requirements-completed: [LRN-05, LRN-07]

coverage:
  - id: D1
    description: "A learner taps a spot on the pitch, checks it and reads the gap in words (pointer pass of fx-pitch-answers)"
    requirement: LRN-05
    verification:
      - kind: e2e
        ref: "npm run e2e: fx-pitch-answers pointer pass and reduced-motion pass"
        status: pass
    human_judgment: false
  - id: D2
    description: "The same questions are answerable by keyboard only: the main version's Your answer handle, and the text version (two lists or a radio list), zero axe violations"
    requirement: LRN-07
    verification:
      - kind: e2e
        ref: "fx-pitch-answers keyboard pass at 375, 768, 1440; tests/walker/tap-pitch.spec.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Gap wording and grid names are exact in both attack directions"
    requirement: LRN-05
    verification:
      - kind: unit
        ref: "src/interactions/tap-pitch/grade.test.ts; cells.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "The context scene is paused at the event before the decision and does not draw it"
    requirement: LRN-05
    verification:
      - kind: unit
        ref: "src/interactions/tap-pitch/context.test.ts"
        status: pass
      - kind: e2e
        ref: "tests/walker/tap-pitch.spec.ts#is paused at the event before the decision"
        status: pass
    human_judgment: false
  - id: D5
    description: "How the ring, diamond, tolerance circle and gap line look on the real screens in the dark theme"
    verification: []
    human_judgment: true
    rationale: "Light theme was checked in screenshots at 375 and 1440 (scratchpad, not committed); the review:screens collector for the checked states belongs to 06-14"

duration: 70min
completed: 2026-11-29
status: complete
---

# Phase 6 Plan 08: tap-pitch Summary

**Answer a football question by tapping the pitch: a ring for your answer, a green diamond for the right one, a thin gap line, and the miss named in whole metres, with a keyboard handle and a text version that grade by the same code.**

## Performance

- **Duration:** about 70 min
- **Completed:** 2026-11-29
- **Tasks:** 3 (one tracer, two auto; Task 2 with TDD)
- **Commits:** 3, measured from the plan ledger

## Accomplishments

- Task 1 (tracer): `tap-pitch` goes end to end. Registry entry, `{ itemId }` props, `TapPitch` (click places the ring, "Check answer" grades, reveal draws the key and gap line, feedback panel takes focus, one `onDone` from a layout effect), `TapPitchFallback` (two Selects "Area along the pitch" and "Side", or a radio list when the item names `zones[]`), the walker oracle, `quiz-ref` and word limits for `tap-pitch` steps, and the third fixture `fx-pitch-answers` (hook, see with two `<Term>` uses, touch, predict on the published Wyscout goal scene, reveal, do with a named-zone item, two lock-in questions, connect with `<Term id="back-four">`).
- Task 2: `grade.test.ts` and `cells.test.ts` cover every case of the behaviour list in both attack directions (plus-x and mirrored minus-x), zone grading, the 10 x 10 half-area rule, 24 distinct names and the centre round trip.
- Task 3: the keyboard handle named "Your answer, not placed yet. Use the arrow keys to move it." (dashed outline on the centre spot, arrows 1 m, Shift+arrow 5 m, no other key acts), "Pick a spot first." linked by `aria-describedby` with focus left where it was, the context scene cut at `atEvent`, and `TapPitch.test.tsx`.
- The walker's click path is proven: the pointer pass clicks the answer point, `assertDone` checks the recorded tap is within 1.5 m of it, and a separate spec clicks a vertical pitch at 375 px and reads the tap back in canonical metres. The 06-05 note is closed: a new walker test opens the `back-four` card from `fx-pitch-answers` and checks its still pitch, legend and axe.

## Task Commits

1. **Task 1: tap-pitch end to end, fixture and oracle** - `f936f5e`
2. **Task 2: gap wording and grid naming tests** - `c84c46b`
3. **Task 3: keyboard handle, error line, paused context scene** - `6299b9f`

## Verification

- `npx vitest run`: 125 files, 2280 passed, 11 skipped (pre-existing skips).
- `npm run validate`: 3 lessons, no problems. `npm run typecheck` and `npm run lint` exit 0.
- `npm run e2e` (fixtures build, port 4174): 59 passed. `fx-pitch-answers` passes the performance, pointer, reduced-motion, keyboard (375, 768, 1440) and deep-link tests, all with zero axe violations. Shell entry and interaction chunk budgets pass.
- No Python ran. The walker server I started for screenshots was stopped.

## Decisions Made

See `key-decisions`. The cross cut: grading, naming and gap words live in two pure files that the component, the text version and the oracle all import (T-06-26).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Drawing the frame at events[atEvent].t would reveal the answer**
- **Found during:** Task 3 (reading `eventState` and `SceneLayer`)
- **Issue:** At `t === event.t` an event is "active" and its whole pass line is drawn, so a predict screen paused "at" the decision event would already show where the pass goes.
- **Fix:** `contextFrame` pauses at `events[atEvent].t` but keeps only the events before it (`context.ts`). `atEvent` past the end holds the last frame; without it the first frame shows no events.
- **Files modified:** src/interactions/tap-pitch/context.ts (not in the plan's list), context.test.ts
- **Commit:** 6299b9f

**2. [Rule 2 - Missing critical functionality] Named zones needed their own grading, and a cell answer needed its own words**
- **Found during:** Task 1
- **Issue:** The plan names `gradeTap`, `gradeCell` and `describeGap`; the radio list of named zones has no cell, and "Within 3 m of the spot." would be false for a correct cell whose centre is 9 m from the spot.
- **Fix:** Added `gradeZone` and a `via` field on the result; `describeGap` says "That area holds the spot." / "That zone holds the spot." for those answers. The oracle searches for a correct cell or zone with the same functions.
- **Commit:** f936f5e

**3. [Rule 1 - Bug] The direction word would be wrong on a phone**
- **Found during:** Task 1 (UI-SPEC says the prompt names the direction, "towards the top of the pitch" vertical, "towards the right" horizontal)
- **Issue:** A fixed "towards the right" in the item question is false at 375 px, where the pitch is vertical.
- **Fix:** Questions carry no direction; `attackLine` writes one line from the orientation on screen. The walker asserts "towards the top of the pitch" at 375 px.
- **Commit:** f936f5e

### Choices where the plan was open

- Task 1 already includes the error line, the attack line and the answer legend (they sit in the same JSX); Task 3 added the handle, the context scene and the tests.
- The oracle drives a Base UI Select by reading the highlighted option in the open popup. An arrow count drifted by one in the first try.
- Extra files beyond the plan's list: `context.ts`, `context.test.ts`, `tests/walker/tap-pitch.spec.ts`, a back-four test in `glossary.spec.ts`. No new glossary entry was needed: `penalty-area`, `goal-line` and `back-four` already existed.
- Zone fallback labels: "Pick an area and a side first." for the two Selects (UI-SPEC string) and "Pick a zone first." for the radio list (the UI-SPEC gives no string for it).
- I ran `python3 --version` once by mistake at the start; the harness blocked it and nothing ran.

## Known Stubs

None.

## Issues Encountered

- `tests/walker/glossary.spec.ts` "the open card fits 320 px ... passes axe" failed once in 3 runs on an `aria-hidden-focus` violation from Base UI focus guards (06-05's test, not touched here); it passed on rerun and in the full e2e. Recorded in `deferred-items.md`.

## Threat Flags

None. The context scene is fetched through the existing `useDataRef` path (pattern-checked `/data/` refs, JSON only, schema-parsed); a failed load leaves the plain pitch (T-06-25). A bad item throws inside the slot's error boundary, which marks the step done.

## Next Phase Readiness

- 06-09 (`arrange-shape`) can reuse `useContextFrame`, `contextFrame`, the answer layer pattern in `TapBoard`, `cells.ts` and the oracle's keyboard Select helper.
- Attempts (D-41: the tap or cell centre, correct, error in metres, time) are not recorded: no recorder exists yet in the lesson runtime. The result object (`TapResult`: `at`, `correct`, `errorM`, `via`) and the driver value carry the data a recorder needs.
- The caption line under the checked pitch is 06-11's. The `phases[]` prop of the item is parsed by the schema and unused here.
- A click on a draggable disc bubbles to `onPitchClick`: the handle stops it in its `onClick` (`AnswerHandle`); arrange-shape will need the same.

## Self-Check: PASSED

- FOUND: src/interactions/tap-pitch/TapPitch.tsx, TapPitchFallback.tsx, grade.ts, cells.ts, context.ts and the four test files; tests/oracles/tap-pitch.ts; tests/walker/tap-pitch.spec.ts; content/_fixtures/fx-pitch-answers/lesson.json and lesson.mdx
- FOUND commits: f936f5e, c84c46b, 6299b9f
