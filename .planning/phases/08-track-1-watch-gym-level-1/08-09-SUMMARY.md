---
phase: 08-track-1-watch-gym-level-1
plan: "09"
subsystem: pitch-explorer-interaction
tags: [pitch-explorer, law-1, interaction, inkworks, dimension-glyph, oracle, walker, T1-02]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-04 dimension glyph and ADR 0023, 08-06 pitch and scene groundwork"
provides:
  - "pitch-explorer registered interaction: Zod props (markings, start, prompt), lazy component, Text version (radio list), oracle"
  - "src/interactions/pitch-explorer/model.ts: pure marking order, readout, dimension segments, trace outline, nearest-marking hit test, probe points"
  - "LAW1.goalHeight (2.44 m, law1-goal-size) and a LAW1-to-registry test"
  - "touch-explore-markings step in fx-pitch-tools, so the walker drives the interaction by pointer, keyboard and reduced motion"
affects: [08-12, 08-26, pitch-markings, pitch-areas]

actuals:
  tokens: 12600
  tasks: 3
  commits: 4
plan_head_before: ae990c9c001c53f1a2b3f22f878d20b9ebed447e
plan_head_after: 605bfab550d047d0ea8fcfe9b7851e3c819063c8

tech-stack:
  added: []
  patterns:
    - "A tap is hit-tested in the pure model (nearest drawn marking within a 12 px reach converted to metres), not by overlapping SVG strokes, so the oracle and the unit tests tap the same probe points"
    - "The Text version shares the stage, readout and state hook with the main version through exports of the main file, as tap-pitch does"

key-files:
  created:
    - src/interactions/pitch-explorer/model.ts
    - src/interactions/pitch-explorer/model.test.ts
    - src/interactions/pitch-explorer/PitchExplorer.tsx
    - src/interactions/pitch-explorer/PitchExplorerFallback.tsx
    - tests/oracles/pitch-explorer.ts
  modified:
    - src/interactions/schemas.ts
    - src/interactions/registry.ts
    - tests/oracles/index.ts
    - src/pitch/geometry.ts
    - src/pitch/geometry.test.ts
    - src/pitch/glyphs/SizeGlyphs.tsx
    - scripts/lib/content/rules/interactions.ts
    - scripts/lib/content/rules/interactions.test.ts
    - content/_fixtures/fx-pitch-tools/lesson.json
    - content/_fixtures/fx-pitch-tools/lesson.mdx
    - content/lesson-manifest.json
    - tests/walker/home.spec.ts
    - tests/walker/profiles/{all-done,low-lesson,no-session,reviews-due}.json

key-decisions:
  - "Law 1 figures come from LAW1 (planner reading of D-11 per 08-RESEARCH Pattern 7); goalHeight 2.44 was added because the law1-goal-size excerpt states it; the drawing-only goal depth is never read"
  - "The halfway line has no Law 1 length, so its readout is the name plus one paraphrased note and no dimension glyph; every marking has a one-line note paraphrased from its registry excerpt"
  - "Trace and dimension glyphs sit on the right-hand end (both ends are traced where a marking comes in pairs); hit testing covers both ends, and a box counts only its three inner sides, not the goal line"
  - "Text version is a separate fallback component (radio list), so the keyboard walker pass, which forces ?fallback=1, drives the radio list; the oracle also has a slider branch for the main version"

requirements-completed: []

coverage:
  - "ROADMAP Phase 8 success criterion 2, interaction half (T1-02): explore pitch geometry and markings on the Pitch Standard"
---

# Phase 8 Plan 09: pitch-explorer Summary

**The learner taps a Law 1 marking on the Pitch Standard, or steps through all eight in Law 1 order, and reads its name and sizes in a Rule; every figure is LAW1 and is tested equal to its registry excerpt.**

## What was built

- **Model** (`model.ts`, pure): the eight markings in Law 1 order, `readout(id)` with `{measure, value}` lines and a note, `segments(id)` for the dimension glyphs, `traceD(id)`, `nearestMarking(p, reach, order)`, `probe(id)`, `step(id, +-1, order)` with no wrap, and `markingPosition` for the "{i} of {n}" text.
- **Component** (`PitchExplorer.tsx`): one driver value (`data-marking`). It opens on the first marking with trace and readout shown. `InkTrace` (lazy chunk) on the selected marking, `DimensionGlyph` chips, Previous marking, Next marking, Slider "Marking", a Rule citing `src-ifab-laws-2026-27` Law 1, a polite live region, `data-done` after every marking was selected. Vertical pitch below 480 px.
- **Text version** (`PitchExplorerFallback.tsx`): a `QuizOption` radio list of the marking names driving the same value.
- **Registry and props**: `pitchExplorerProps` (strict Zod; markings subset in a lesson's order, no repeats, start inside the list), registry entry, oracle registered.
- **Oracle**: pointer taps each marking at its probe point through the pitch's own view; keyboard walks the radio list (the walker's `?fallback=1`) or, on the main version, the slider with End, ArrowLeft and Home. `assertDone` compares the readout name and lines with the model.
- **Walker**: `touch-explore-markings` step in `fx-pitch-tools`; manifest and the four affected walker profiles refreshed.

## Verification

- `npx vitest run src/interactions/pitch-explorer src/pitch/geometry.test.ts src/interactions/registry.test.ts`: pass (model 26, geometry 21, registry).
- Full `npx vitest run`: 211 files, 3541 tests pass.
- `node scripts/validate-content.ts`: no problems. `npm run typecheck` and `npm run lint`: clean.
- `npm run e2e -- -g "fx-pitch-tools"`: 7 pass (perf, pointer, reduced motion, keyboard at 375, 768 and 1440, deep link). Full walker `npm run e2e`: 282 pass.
- `node scripts/check-bundle.ts` after `vite build`: bundle ok. The PitchExplorer chunk is 3.7 KB gzip; shell and lesson-route budgets unchanged.
- Eyeballed all eight markings at 375 and 768 and the penalty area and goal at 1440 (screenshots kept out of the repo).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] home.spec.ts hard-coded "screen 4 of 9" for fx-pitch-tools**
- **Found during:** Task 3 (the wider walker run after adding the step)
- **Issue:** the new step moves predict-the-area to screen 5 of 10, so three `home` cases failed.
- **Fix:** the spec reads the predict screen number and the screen count from the manifest instead of fixed numbers. No assertion was weakened.
- **Files modified:** tests/walker/home.spec.ts
- **Commit:** a5b5f48

**2. [Rule 3 - Blocking] Walker profiles are generated from the manifest**
- **Found during:** Task 3 (`src/progress/profiles` tests failed)
- **Fix:** regenerated with `UPDATE_PROFILES=1`, then formatted with Biome; only the one new step id was added to four profiles.
- **Files modified:** tests/walker/profiles/{all-done,low-lesson,no-session,reviews-due}.json
- **Commit:** a5b5f48

**3. [Rule 2 - Missing critical] Prompt word cap not enforced for pitch-explorer**
- **Found during:** Task 3 (threat T-08-20 names the cap; the interactions rule only knew pitch-size)
- **Fix:** the rule applies the 25-word prompt limit to `pitch-explorer` too, with a test.
- **Files modified:** scripts/lib/content/rules/interactions.ts, interactions.test.ts
- **Commit:** a5b5f48

**4. [Rule 3 - Blocking] DimensionGlyph could not move its chip off the line middle**
- **Found during:** Task 1 (the penalty mark and arc lie under the middle of their own dimension lines)
- **Fix:** an optional `chipAt` prop, additive; default behaviour unchanged (size.test passes).
- **Files modified:** src/pitch/glyphs/SizeGlyphs.tsx
- **Commit:** 24284cf

**5. [Rule 1 - Bug] Chip drawn under the ink trace**
- **Found during:** visual check after Task 3
- **Fix:** trace first, dimension chips over it.
- **Commit:** 605bfab

Other notes:
- The plan lists `fallback: "same"` only if the radio list is in the component; a separate fallback component was chosen so the keyboard walker pass exercises the radio list.
- `goalHeight` was added to `LAW1` because `law1-goal-size` states 2.44 m; it appears in the readout only (a height cannot be drawn from above).

## Known Stubs

None.

## Threat Flags

None. No new network, auth or file surface. T-08-20 (strict enum props, word cap) and T-08-21 (LAW1 figures tested against the registry excerpts) are mitigated.

## Left open

- `SceneLegend` still does not pass `lawGlyphs` / `boardGlyphs` (08-04 note): this plan draws only the `dimension` size glyph, which the legend already lists. The first plan that draws `offside-line`, `arm-zone` or `start-ghost` must add the pass-through.
- Dimension chips for the penalty arc, penalty mark and goal sit over their own short lines at 375 px. `review:screens` and the independent reviewer (QA-02) judge this at the lesson plans 08-12 and 08-26.
- Lessons that use the explorer (`pitch-markings`, `pitch-areas`, 08-12) must list `src-ifab-laws-2026-27` in their `sources` so the readout's Rule resolves its date line and link.

## Self-Check: PASSED
