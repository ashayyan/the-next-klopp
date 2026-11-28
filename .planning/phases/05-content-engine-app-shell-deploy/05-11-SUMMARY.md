---
phase: 05-content-engine-app-shell-deploy
plan: "11"
subsystem: interactions
tags: [interaction-registry, quiz-choice, predict-then-reveal, interaction-slot, oracles, validator, walker, cont-03]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-03 validator rule contract and RuleContext.interactions; 05-04 walker, drivers, Oracle, QuizKey, ORACLES; 05-05 LessonFrame context (markStepDone, fallback, headingId, visualTarget); 05-07 StatusPanel; Phase 4 QuizOption, Switch, Surface, Button, icons, Pitch, ZoneGlyph"
provides:
  - "src/interactions/schemas.ts: pure Zod INTERACTION_PROPS (quiz-choice, predict-then-reveal), firstIssue, pitchZone [x0, y0, x1, y1]"
  - "src/interactions/registry.ts: INTERACTIONS (id, props, lazy component, fallback or \"same\", oracle path), findInteraction, LazyInteraction"
  - "src/interactions/types.ts: InteractionComponentProps { props, stepId, quiz, steps, onDone, headingId, visit }"
  - "src/content/runtime/InteractionSlot.tsx: slot group, Text version switch, loading line, SlotErrorBoundary, dev notices, interactionProblem"
  - "LessonFrameContext.visit (lesson-visit memory); the frame renders the slot in the visual region after the <Visual> target"
  - "quiz-choice (QuizChoice, QuizChoiceView, pure state functions) and predict-then-reveal (main + PredictFallback)"
  - "tests/oracles/quiz-choice.ts and tests/oracles/predict-then-reveal.ts registered in ORACLES"
  - "validator rules interaction-unknown, interaction-props (schema, quiz/predict/order word limits, reveal from), quiz-ref"
  - "manifest quiz keys carry answerLabel"
  - "QuizOption exports quizOptionClassName and QuizOptionFace (unchanged markup)"
affects: [05-12, 05-14, 05-15, 05-18, 06, 07, 08]

actuals:
  tokens: 31600
  tasks: 3
  commits: 5
plan_head_before: fef83dc3b19dd12696868dc15a4f169092c882cb
plan_head_after: 283e541d2bbabc8a7289f8edb8686e2c3fe2278e

tech-stack:
  added: []
  patterns:
    - "Interaction = registry entry (id, pure Zod schema, lazy component, fallback or \"same\", oracle path); a registry test enforces all of them plus the ORACLES entry"
    - "Props schemas live in a file with no UI imports, so the Node validator and the app check the same settings"
    - "Interaction state as pure functions (select, check, lock) plus a presentational view, tested through static HTML; the walker drives the real clicks and keys"
    - "Cross-screen interaction state goes in the frame's visit Map (nothing stored or sent)"

key-files:
  created:
    - src/interactions/schemas.ts
    - src/interactions/types.ts
    - src/interactions/registry.ts
    - src/interactions/registry.test.ts
    - src/interactions/quiz-choice/QuizChoice.tsx
    - src/interactions/quiz-choice/QuizChoice.test.tsx
    - src/interactions/predict-then-reveal/PredictThenReveal.tsx
    - src/interactions/predict-then-reveal/PredictFallback.tsx
    - src/interactions/predict-then-reveal/PredictThenReveal.test.tsx
    - src/content/runtime/InteractionSlot.tsx
    - src/content/runtime/InteractionSlot.test.tsx
    - tests/oracles/quiz-choice.ts
    - tests/oracles/predict-then-reveal.ts
    - scripts/lib/content/rules/interactions.ts
    - scripts/lib/content/rules/interactions.test.ts
    - content/_fixtures/invalid/interaction-unknown/
    - content/_fixtures/invalid/interaction-props/
    - content/_fixtures/invalid/interaction-props--reveal-from/
    - content/_fixtures/invalid/quiz-ref/
  modified:
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/context.ts
    - src/ui/lesson/QuizOption.tsx
    - src/index.css
    - src/routes/learn/LessonPage.test.tsx
    - tests/oracles/index.ts
    - tests/walker/walker.spec.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/manifest.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/structure.ts
    - content/_fixtures/fx-a-goal-in-ten-actions/lesson.json
    - content/lesson-manifest.json

key-decisions:
  - "quiz-choice options are Base UI Radio.Root rows wearing the QuizOption look (QuizOption now exports quizOptionClassName and QuizOptionFace; its own markup is unchanged), so the group has radio semantics and arrow-key selection"
  - "The visual region holds a display:contents <Visual> target followed by the slot, so the slot always sits after any visual regardless of mount order"
  - "Pitch zones are [x0, y0, x1, y1] in canonical metres, the same shape 05-12 uses for the drag-player target zone; the planned optional `scene` prop is left out (the step's own <Visual scene> draws a scene)"
  - "Pitch zones are a pointer shortcut (aria-hidden pitch, click on the zone); the radio list under the pitch is the keyboard and screen-reader path"
  - "Interaction components also receive the lesson steps, so the reveal step reads its predict step's settings (deep link with no guess still shows the answer)"
  - "The Text version switch state lives in the visit Map, so it holds from screen to screen; ?fallback=1 sets it on"
  - "The frame shows the step CTA when the interaction cannot render (unknown id or invalid props), and the slot's error boundary marks the step done when the interaction throws"
  - "interaction-props reports one issue per step: the first schema issue, else the first word-limit or reveal-from problem"
  - "Manifest quiz keys carry answerLabel (the answer option's label) for the oracles"
  - "Reveal marker motion: a draw-in opacity keyframe over --duration-draw; the global reduced-motion rule makes it instant"

requirements-completed: []

coverage:
  - id: D1
    description: "Registry: one entry per id with props schema, lazy component, fallback and oracle; registry.test.ts fails a missing schema, fallback, oracle file or ORACLES entry; registry and INTERACTION_PROPS name the same ids"
    requirement: CONT-03
    verification:
      - kind: unit
        ref: "src/interactions/registry.test.ts"
        status: pass
  - id: D2
    description: "Slot: group named by the step heading, Text version switch first and only for a separate fallback, ?fallback=1, loading line, error panel with CTA, dev notices for unknown id and invalid props"
    requirement: CONT-03
    verification:
      - kind: unit
        ref: "src/content/runtime/InteractionSlot.test.tsx"
        status: pass
      - kind: e2e
        ref: "throwaway walker spec (not committed): Text version switch present only on predict screens, checked by ?fallback=1, text version keeps the visit"
        status: pass
  - id: D3
    description: "quiz-choice: question as group label, Pick an answer first. linked by aria-describedby, Correct / Not quite with icon and words, focused explanation panel, polite readout, Check answer removed before the CTA"
    requirement: CONT-03
    verification:
      - kind: unit
        ref: "src/interactions/quiz-choice/QuizChoice.test.tsx"
        status: pass
      - kind: e2e
        ref: "tests/walker/walker.spec.ts pointer pass with tests/oracles/quiz-choice.ts on do-the-goal-rule, lock-in-quiz, lock-in-recall; axe before and after"
        status: pass
  - id: D4
    description: "predict-then-reveal: lock in a guess (Pick a guess first.), Your guess on the locked option, reveal rows with Correct / Not quite, no-guess line, pitch zones and drawn answer zone, text version without pitch"
    requirement: CONT-03
    verification:
      - kind: unit
        ref: "src/interactions/predict-then-reveal/PredictThenReveal.test.tsx"
        status: pass
      - kind: e2e
        ref: "tests/walker/walker.spec.ts pointer pass with tests/oracles/predict-then-reveal.ts on predict-the-shooter and reveal-the-shooter"
        status: pass
  - id: D5
    description: "One accent fill at a time: at most one visible primary before an interaction is answered, exactly one after"
    requirement: QA-03
    verification:
      - kind: e2e
        ref: "tests/walker/walker.spec.ts visiblePrimaries checks"
        status: pass
  - id: D6
    description: "Validator rules interaction-unknown, interaction-props and quiz-ref with fixture folders and word-limit tests"
    requirement: CONT-04
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules.test.ts (invalid fixtures); scripts/lib/content/rules/interactions.test.ts"
        status: pass
  - id: D7
    description: "Machine review of the predict, reveal and quiz screens on the fixtures build"
    requirement: QA-03
    verification:
      - kind: manual
        ref: "npm run review:screens -- /learn/fx-a-goal-in-ten-actions --fixtures --port 4175 --states step=predict-the-shooter,step=reveal-the-shooter,step=lock-in-quiz: REVIEW: PASS — 0 fail, 13 warn"
        status: pass
    human_judgment: true
    rationale: "13 review warnings (card-grid on the option lists, one copy-stat-strip) are judgment calls for the UI review"

duration: 23min
completed: 2026-11-28
---

# Phase 5 Plan 11: Interaction registry and question interactions Summary

**A registry where every interaction carries a pure Zod props schema, a text version and a walker oracle, a slot with a Text version switch and safe loading and error states, and the quiz-choice and predict-then-reveal screens the walker now completes from the lesson spec alone.**

## Performance

- **Duration:** about 23 min (2026-11-28, 18:08 to 18:31 UTC)
- **Tasks:** 3 (tracer, TDD, TDD)
- **Files:** 40 changed or created

## Accomplishments

- **Registry:** `INTERACTIONS` holds `quiz-choice` (fallback `"same"`) and `predict-then-reveal` (fallback `PredictFallback`). `registry.test.ts` fails an entry that has no props schema, no fallback, no oracle file exporting `complete` and `assertDone`, or no `ORACLES` entry. It also fails when the registry and `INTERACTION_PROPS` list different ids.
- **Pure schemas:** `src/interactions/schemas.ts` imports only Zod. The validator loads it under Node through `loadSharedInputs`, so the app and `npm run validate` check the same settings.
- **Slot:** `<div data-interaction role="group" aria-labelledby={step heading}>` sits in the visual region after the `<Visual>` target. It holds the Text version switch (first, only for a separate fallback, `?fallback=1` or the visit memory turns it on), the "Loading the activity…" line, and an error boundary. The boundary shows "This activity didn’t load" and marks the step done. Dev builds show notices for an unknown id or invalid props; the frame shows the CTA in both cases.
- **quiz-choice:** Base UI radio rows in the QuizOption look and "Check answer". An empty check shows "Pick an answer first." under the options, linked by `aria-describedby`. After checking, the feedback uses icon plus words, the explanation panel takes focus, a polite readout speaks, and "Check answer" is removed before the CTA appears.
- **predict-then-reveal:** "Lock in my guess" locks the options and labels the guess "Your guess". The guess is kept in the visit memory under the predict step id. The reveal shows "Your guess: …" with Correct or Not quite, then "What happened: …" and the reveal text. With no guess it shows the no-guess line. On `target: "pitch"` a tap on a zone picks the option, and the reveal draws the answer zone in over `--duration-draw`. The text version shows the same screens with no pitch.
- **Validator:** `interaction-unknown`, `interaction-props` and `quiz-ref` each have a fixture folder. `interaction-props` checks the Zod schema, the word limits for quiz, predict and order-sequence copy, and whether a reveal's `from` names the predict step right before it.
- **Walker:** axe runs again after each interaction. A screen may show at most one visible primary before the answer and exactly one after it.

## Task Commits

1. **Task 1 (tracer): registry, slot and quiz-choice end to end:** `dbed5ea` (feat)
2. **Task 2 (TDD): registry test, slot states, rules, quiz screens:** RED `16c2571` (test), GREEN `7756ccd` (feat)
3. **Task 3 (TDD): predict-then-reveal, fallback, oracle, fixture screens:** RED `1f978bd` (test), GREEN `283e541` (feat)

## TDD Gate Compliance

- Task 2 RED `16c2571`: 13 slot tests failed (no `SlotErrorBoundary` or `interactionProblem`, no `entries` prop), and the three new fixture folders failed. `interactions.test.ts` could not import its module. GREEN `7756ccd`: 264 of 264 in `src/interactions src/content scripts/lib/content`.
- Task 3 RED `1f978bd`: `PredictThenReveal.test.tsx` failed to import its missing modules. The `interaction-props--reveal-from` folder failed because the id was not registered yet. GREEN `283e541`: 149 of 149 in `src/interactions src/content`, and the full suite passed 1649.
- Tracer gate: auto mode is on. Task 1's verify ran again end to end (vitest, validate, tsc, build-fixtures, walker 3 passed) before the expansion tasks began.

## Verification

- `npx vitest run`: 1649 passed, 11 skipped. `npx tsc --noEmit`: exit 0. `npx biome ci .`: no errors (only the existing info in `src/ui/Dialog.tsx`).
- `node scripts/validate-content.ts`: 1 lesson checked, no problems.
- `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts`: 3 passed. The pointer pass completes `predict-the-shooter`, `reveal-the-shooter`, `do-the-goal-rule`, `lock-in-quiz` and `lock-in-recall` through the oracles.
- A throwaway walker spec (deleted, never committed) drove both oracles by keyboard with and without `?fallback=1`, with axe clean afterwards. It also checked the no-guess reveal under reduced motion, and that switching to the text version keeps the guess for the reveal. All 4 passed. The committed keyboard pass is 05-14's.
- `npx vite build && node scripts/check-bundle.ts`: bundle ok. New lazy chunks: QuizChoice 2.6 kB, PredictThenReveal 5.4 kB, PredictFallback 0.2 kB.
- **Review report first line:** `REVIEW: PASS — 0 fail, 13 warn`. Command: `npm run review:screens -- /learn/fx-a-goal-in-ten-actions --fixtures --port 4175 --states step=predict-the-shooter,step=reveal-the-shooter,step=lock-in-quiz`. The warnings are `card-grid` on the stacked option rows (12) and one `copy-stat-strip`.
- Acceptance greps: `"quiz-choice"` in `tests/oracles/index.ts` 1; `Pick an answer first.` in `QuizChoice.tsx` 1; `react` in `schemas.ts` 0; `interaction-props/expected.txt` present; `"q-goal-line"` in the fixture 2; `Lock in my guess` in `PredictThenReveal.tsx` 1; `"predict-then-reveal"` in `tests/oracles/index.ts` 1.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] No jsdom in the repo**
- **Found during:** Tasks 1 to 3
- **Issue:** The plan asks for jsdom tests. The repo has no DOM test environment, and installing a package is out of bounds.
- **Fix:** As in 05-05 and 05-07, the interaction rules are pure functions tested directly, and each state is checked through static HTML. Error-boundary methods are called directly. Clicks, keys, focus and live readouts are asserted in a real browser by the walker and its oracles.
- **Commits:** `dbed5ea`, `16c2571`, `1f978bd`

**2. [Rule 3 - Blocking] Oracles need the answer's label**
- **Issue:** The manifest gave the walker only the answer option id. The oracle must pick the option by its visible label.
- **Fix:** `scripts/lib/content/manifest.ts` adds `answerLabel` to each quiz key. This is additive; the walker already read `answerLabel ?? answer`.
- **Commit:** `dbed5ea`

**3. [Rule 2 - Missing critical] A broken interaction must not strand the learner**
- **Issue:** The frame hid the CTA for every step that has an interaction. An unknown id or invalid props would leave no way forward.
- **Fix:** The frame also shows the CTA when `interactionProblem()` is not null.
- **Commit:** `7756ccd`

**4. [Rule 3 - Blocking] Reveal needs its predict settings**
- **Issue:** The reveal props are only `{ phase, from }`. On a deep link with no guess, the reveal still has to show the answer.
- **Fix:** Interaction components receive `steps` (the lesson's steps), and the reveal reads its predict step's props.
- **Commit:** `283e541`

**5. [Rule 1 - Bug] Outdated LessonPage test**
- **Issue:** `LessonPage.test.tsx` expected the predict screen's CTA "See the answer" at load. With the interaction in place, that CTA is hidden until the guess is locked.
- **Fix:** The test now expects the slot and "Lock in my guess", and no CTA yet.
- **Commit:** `283e541`

**6. Scope choices**
- `predict-then-reveal` has no `scene` prop. A scene comes from the step's `<Visual scene>`, which keeps one way to draw a scene. Zones use `[x0, y0, x1, y1]` to match 05-12's drag-player zone.
- The switch state uses the visit memory, so it carries from screen to screen. The plan said "for this lesson visit", and the visit memory is that.
- `stepLineInSpec` is now exported from `rules/structure.ts`, so the interaction rules point at the same step line.
- `src/index.css` gains the `draw-in` keyframes for the reveal marker.
- An extra invalid fixture, `interaction-props--reveal-from`, covers the reveal `from` rule.

**Total deviations:** 5 auto-fixed (2 Rule 3, 1 Rule 2, 1 Rule 3, 1 Rule 1) plus the scope choices above. **Impact:** contracts as planned; no new package; additive changes to the manifest, the frame context and QuizOption.

## Deferred Issues

- None new. The primary-button hover contrast item in `deferred-items.md` still stands.

## Known Stubs

None. The pitch-target predict path is covered by unit tests only. No fixture uses it until 05-12's `fx-pitch-tools`, and the oracle already clicks zones when they exist.

## Threat Flags

None. T-05-35: every props object is checked against the registry schema by the validator, and again at render in a dev notice. All text renders as React text. T-05-36: the per-slot error boundary shows the fixed panel and reveals the CTA. T-05-37: guesses and answers stay in the frame's in-memory Map. No package was installed (T-05-SC).

## Next Phase Readiness

- 05-12: add registry entries with schemas in `schemas.ts`, an oracle per id and an `ORACLES` line. `registry.test.ts` then holds each one to the contract. The `order-sequence` word limits are already in `interaction-props`. Pitch zones use `[x0, y0, x1, y1]`.
- 05-14: both oracles have keyboard paths, checked with and without `?fallback=1` by a throwaway spec. The Text version switch is the first control in the slot.

## Self-Check: PASSED
