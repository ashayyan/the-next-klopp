---
phase: 07-golden-lesson-track-0
plan: "01"
subsystem: content
tags: [golden-lesson, tracer, walker, pitch-size, lesson-spec, wyscout]

requires:
  - phase: 05-lesson-engine
    provides: lesson spec v1, validator rules, interaction registry, generic walker, fixtures build
  - phase: 06-progress-and-reviews
    provides: Dexie progress store, FSRS cards from lock-in items, confusion-note mirror
provides:
  - reference spec field and select clause (fixtures build keeps the one reference draft)
  - reference-unique validator rule with invalid fixture
  - pitch-size interaction (steppers, readout, pure model, props schema, walker oracle)
  - draft golden lesson pitch-dimensions (eight stages, Law 1, K.17 and Wyscout claims)
  - tests/walker/layers.spec.ts, the ten-layer proof
affects: [07-04, 07-07, 07-11, 07-13, 07-17, phase-08-pitch-markings]

actuals:
  tokens: 21000
  tasks: 3
  commits: 3
plan_head_before: a0c06649b330626ca6b939ab3ab875fb38912559
plan_head_after: 3ee7bc2aa4c7995555ab8b1fd0b92eb13cf4a7be

tech-stack:
  added: []
  patterns:
    - "reference: true marks the golden lesson; one cross-lesson runOnce rule caps it at one"
    - "pure interaction core (model.ts) imported by component, oracle and unit tests"
    - "layers spec prints one line per layer and fails at the end listing every missing line"

key-files:
  created:
    - src/interactions/pitch-size/model.ts
    - src/interactions/pitch-size/model.test.ts
    - src/interactions/pitch-size/PitchSize.tsx
    - tests/oracles/pitch-size.ts
    - tests/walker/layers.spec.ts
    - scripts/lib/content/rules/reference.test.ts
    - content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json
    - content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.mdx
    - content/_fixtures/invalid/reference-unique/
  modified:
    - src/schemas/lesson.ts
    - schemas/lesson.schema.json
    - schemas/fixtures/lesson.fixtures.json
    - scripts/lib/content/select.ts
    - scripts/lib/content/manifest.ts
    - scripts/lib/content/rules/structure.ts
    - scripts/lib/content/rules/interactions.ts
    - src/interactions/schemas.ts
    - src/interactions/registry.ts
    - src/ui/Field.tsx
    - tests/oracles/index.ts
    - tests/walker/manifest.ts
    - content/lesson-manifest.json

key-decisions:
  - "Chapter id for pitch-dimensions is part-a (concept part A)."
  - "NumberInput gained an optional onValueCommit prop so typed out-of-range values stay in the box until blur or Enter."
  - "reference-unique orders lessons by folder path; the first is the reference, each later one is reported."
  - "Lesson headings carry no digits (bare-number rule reads headings), so UI-SPEC headings with Law 1 and 105 m by 68 m are reworded."

patterns-established:
  - "Golden lesson claim layout: at most one source chip in the text column per step; further chips go in the visual region."
  - "Layers probe: chips opened, oracles run and scene-slider movement are counted so no layer passes vacuously."

requirements-completed: [GOLD-01]

duration: 28min
completed: 2026-11-29
status: complete
---

# Phase 7 Plan 01: Golden lesson tracer Summary

**The draft lesson `pitch-dimensions` is walked through ten layers in CI: reference spec clause, a pitch-size stepper interaction with a pure Law 1 / K.17 model, Law 1 and Wyscout claims, and a layers spec that prints one `ok` line per layer.**

## Performance

- **Duration:** about 28 min from the plan commit (21:57) to the last task commit (22:24), local time
- **Tasks:** 3 of 3
- **Commits:** 3 task commits plus this summary

## Accomplishments

- `reference` is an optional boolean on the lesson spec (Zod and JSON Schema, parity fixtures). `selectLessons` keeps a reference draft in the fixtures build only; the serve branch and the study/Vercel branch are unchanged. `selection.test.ts` builds both targets and proves the study build holds no draft and the fixtures build holds only the reference draft.
- `reference-unique` (cross-lesson `runOnce` rule in `structure.ts`) refuses a second reference lesson, with an invalid fixture folder and unit cases for none, one and two.
- `pitch-size` is registered with props schema, lazy component, oracle and `fallback: "same"`. Its pure model pins the thresholds 90, 120, 45, 90, 100, 110, 64, 75, 105, 68 and the Law 1 polygon; the readout switches exactly at them.
- The draft lesson has eight stages in order, ten steps, three lock-in items (FSRS cards `pitch-dimensions/<itemId>`), `<Rule>` for Law 1, `<Fact>` for K.17 (no effective date stated), two data-bound `<Stat>` values from the published Wyscout scene and one Wyscout `<Fact>`.
- `tests/walker/layers.spec.ts` prints `layers: pitch-dimensions <layer> ok` for spec, mdx, data, scene, interactions, claims, event, srs, feedback, manifest. With no reference lesson it fails with the exact message; verified by temporarily removing the flag from the manifest.

## Verify results

| Check | Result |
|-------|--------|
| `node scripts/validate-content.ts` | 4 lessons checked, no problems |
| `npx vitest run` on select, selection, rules, pitch-size, schemas | all pass (228 tests) |
| `npm run typecheck`, `npm run lint` | exit 0 |
| `npm run e2e` (full walker, fixtures build) | 138 passed, 0 failed, layers tests included |
| Shell entry gzip (perf pass) | 209.1 KB on `/`, 207.7 KB on `/tracks`; budget 220 |
| PitchSize interaction chunk | 1.6 KB gzip (budget 60) |
| Lesson route JS / MDX chunk | 275.1 KB / 1.3 KB gzip (budgets 300 / 20) |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Do-step claim layout failed the generic walker**
- **Found during:** Task 3 (full walker run; first run 136 passed, 2 failed)
- **Issue:** Four chips in the do step. The popover of the first chip covers later one-digit chips, which axe reports as `color-contrast could not be decided` ("Element content is too short"); the tooltip of one chip also intercepted the click on the next chip below it.
- **Fix:** One `<Stat>` chip stays in the text column; the second `<Stat>` and the Wyscout `<Fact>` sit in a `<Visual>` block on one line. The kloppy 105 by 68 scaling Fact and the glossary Fact were dropped from the do step (the plan listed both). The do step now cites `src-kloppy-coordinate-systems-source` once ("Wyscout runs 0 to 100 on each axis; the app scales that to the pitch"). `src-wyscout-data-glossary-pitch-coordinates` was removed from the lesson `sources`.
- **Files modified:** lesson.mdx, lesson.json, content/lesson-manifest.json
- **Commit:** 3ee7bc2

**2. [Rule 3 - Blocking] Digits are not allowed in step headings**
- **Found during:** Task 1 (validator)
- **Issue:** The `bare-number` rule reads `##` headings, so "Law 1 gives a range, not one size" and "Where does 105 m by 68 m sit in the Law 1 ranges?" fail.
- **Fix:** Headings reworded without digits: "The Laws give a range, not one size" and "Where does the Premier League size sit?". Digit-free phrasing is also used in step body text outside claim wrappers. 07-07 polish should keep this constraint, or wrap a heading number in a claim.
- **Files modified:** lesson.mdx

**3. [Rule 2 - Missing functionality] `NumberInput` commit hook**
- **Issue:** A controlled number box clamped on every keystroke would rewrite "1" to "90" while typing "105".
- **Fix:** Added optional `onValueCommit` to `src/ui/Field.tsx` (additive). `PitchSize` keeps an out-of-range draft until blur or Enter.

**4. [Rule 3] Plan said `reference-unique` joins an existing runOnce list**
- `structureRules` had no `runOnce` entry yet; the rule is the first one there, registered in the same list. No `index.ts` change was needed.

**Walker assertions:** none changed. `tests/walker/lists.spec.ts` and `tests/walker/home.spec.ts` were not touched; the full run passed without edits.

## Issues Encountered

- The scene-slider probe first read `aria-valuenow`, which a native range input does not set; it now compares `inputValue()` before and after.
- Port 5173 was held by the learner's dev server; it was not used or stopped. The walker ran on 4174 only.

## Known Stubs

None. The touch step uses the two steppers only by plan; the draggable corner, fixed 120 by 90 m frame, zones and glyphs are 07-04 (the driver value and props shape stay as they are).

## Notes for later plans

- 07-04 / 07-07: keep headings digit-free, keep at most one chip in the right-hand text column of a step, and keep chips that follow each other on one line or far apart (popover covers one-digit chips below it; tooltip covers the next chip below).
- 07-07 adds `see-international-range` after `see-law-one-range`; `dataRefs` for the do step are in both the step and the lesson list.
- The golden lesson is not yet verified (`verification.json`, Opus verifier) and has no glossary terms (`touchline`, `law-1`); both are 07-07 / 07-11.

## Self-Check: PASSED

Files verified present: pitch-size model, component, oracle, layers spec, lesson.json, lesson.mdx, reference-unique fixture. Commits verified in history: a92232c, 431bb21, 3ee7bc2.
