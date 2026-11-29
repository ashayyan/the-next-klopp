---
phase: 05-content-engine-app-shell-deploy
plan: "12"
subsystem: interactions
tags: [interaction-registry, order-sequence, scene-playback, drag-player, converter-probe, dnd-kit, oracles, walker, fixture, cont-03, cont-04]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-11 interaction registry, schemas, InteractionSlot, quiz-choice and predict-then-reveal; 05-05 LessonFrame context (legendTarget, markStepDone, visit); 05-04 walker, drivers, ORACLES; Phase 3 playback store and loop, PlaybackBar, SceneLayer, DraggableHandle, ConverterProbe, Legend, NumberInput"
provides:
  - "order-sequence: sortable list with dnd-kit drag, Move up and Move down buttons, seeded shuffle, Text version (OrderFallback), oracle"
  - "scene-playback: registry wrapper over the Phase 3 playback store and loop with a playback bar and a SceneEventList text version, oracle"
  - "drag-player: pointer drag and arrow-key nudges of one player into a target zone, Text version table (DragTable) with x and y inputs, oracle"
  - "converter-probe: registry wrapper over the Phase 3 probe, fallback same, oracle"
  - "src/interactions/SceneLegend.tsx: puts the notation legend in the lesson frame's legend slot (portal), falls back to inline outside a frame"
  - "second fixture lesson content/_fixtures/fx-pitch-tools (8 screens) walked by the unchanged walker spec"
  - "five oracles registered in ORACLES; registry.test.ts enforces schema, fallback and oracle for every entry"
affects: [05-14, 05-15, 05-18, 06, 07, 08]

actuals:
  tokens: 29200
  tasks: 3
  commits: 3
plan_head_before: 6ac66a6c17048a9ceffc7e12b5a7bc8f474f9278
plan_head_after: 1a0d3e7ac437299d86c9cc257ab9f22252df7558

tech-stack:
  added: []
  patterns:
    - "Every interaction root sets data-done=\"true\" when done; the oracle reads that attribute, not private state"
    - "Pitch interactions place their notation through SceneLegend so the lesson frame owns where the legend sits and review:screens legend-present passes"
    - "A tracer first: order-sequence was proven end to end in the fixture walker before the other three wrappers were built"
    - "dnd-kit sortable with the Accessibility plugin removed so the aria-hidden handle stays unfocusable; the Move buttons are the keyboard path"

key-files:
  created:
    - src/interactions/order-sequence/OrderSequence.tsx
    - src/interactions/order-sequence/OrderFallback.tsx
    - src/interactions/order-sequence/shuffle.ts
    - src/interactions/scene-playback/ScenePlayback.tsx
    - src/interactions/scene-playback/SceneEventList.tsx
    - src/interactions/drag-player/DragPlayer.tsx
    - src/interactions/drag-player/DragTable.tsx
    - src/interactions/converter-probe/ConverterProbeInteraction.tsx
    - src/interactions/SceneLegend.tsx
    - tests/oracles/order-sequence.ts
    - tests/oracles/scene-playback.ts
    - tests/oracles/drag-player.ts
    - tests/oracles/converter-probe.ts
    - content/_fixtures/fx-pitch-tools/lesson.mdx
    - content/_fixtures/fx-pitch-tools/lesson.json
  modified:
    - src/interactions/registry.ts
    - src/interactions/schemas.ts
    - src/interactions/predict-then-reveal/PredictThenReveal.tsx
    - src/content/mdx/SceneStill.tsx
    - tests/oracles/index.ts
    - tests/oracles/predict-then-reveal.ts
    - tests/walker/drivers.ts
    - content/_fixtures/fx-a-goal-in-ten-actions/lesson.json
    - content/lesson-manifest.json
    - scripts/lib/content/vite-plugin.test.ts
    - src/routes/learn/LessonPage.test.tsx

key-decisions:
  - "Props schemas for all four interactions stay in src/interactions/schemas.ts (Zod only) so the Node validator and the app read the same settings"
  - "converter-probe uses fallback \"same\": its two number inputs and readout already are the keyboard and text path"
  - "SceneLegend is one shared component rather than a per-interaction legend, so predict-then-reveal pitch screens and the new pitch interactions place the notation the same way"
  - "The second fixture lesson tests the new interactions without editing walker.spec.ts; the walker takes its work from the manifest"

patterns-established:
  - "New interaction checklist: schema entry, registry entry, wrapper, fallback or same, oracle with complete and assertDone, ORACLES entry, fixture step, unit test through static HTML"

requirements-completed: [CONT-03, CONT-04]

duration: not recorded
completed: 2026-11-28
---

# Phase 5 Plan 12: The remaining interactions Summary

Sortable order-sequence, scene-playback, drag-player and converter-probe are registered with a Text version (or "same") and a walker oracle each, and a second fixture lesson, fx-pitch-tools, walks them through the unchanged walker spec.

## What was built

- **Task 1 (tracer), commit 4211214.** `order-sequence`: items start in a seeded shuffle (FNV-1a plus mulberry32) so a screen shows the same order on reload. Drag with dnd-kit 0.5.3 (`DragDropProvider`, `useSortable`, `PointerSensor`), or use the Move up and Move down buttons. The check runs when the learner presses the check button; done sets `data-done`. The Text version (`OrderFallback`) is a numbered list with the same buttons and no motion. Oracle: pointer drags rows, keyboard presses the Move buttons. The walker drives it in fx-a-goal-in-ten-actions.
- **Task 2, commit 91e0aec.** `scene-playback`: loads a scene through `useDataRef`, plays it with the Phase 3 playback store and loop, shows the playback bar, and offers the event list as the Text version. Oracle presses play and drags or keys the scrubber to the end (0.05 s end tolerance, because the scrubber step is 0.04 s).
- **Task 3, commit 1a0d3e7.** `drag-player` and `converter-probe`, `SceneLegend`, and the fx-pitch-tools fixture. The drag-player main version drags with the pointer (pointer capture, metres through the pitch transform) and nudges with the arrow keys; the Text version is a table of x and y number inputs. Oracle: pointer drags the hit circle to the zone centre; keyboard on the main version presses the arrows; keyboard on the table types the centre coordinates.

## Verification

- `npx vitest run`: 96 files, 1751 passed, 11 skipped.
- `npx tsc --noEmit`: clean.
- `npx biome ci .`: no errors (one existing info on `src/ui/Dialog.tsx`, not touched by this plan).
- `node scripts/validate-content.ts`: 2 lessons checked, no problems.
- Walker (`playwright.walker.config.ts`, port 4174): 5 passed (manifest, then pointer pass and deep link for each of the two fixture lessons). `git diff --quiet HEAD -- tests/walker/walker.spec.ts` exits 0, so the spec is unchanged.
- Throwaway keyboard checks (deleted, not committed): all four oracles pass with the keyboard driver, with and without `?fallback=1`, and axe (WCAG 2.2 AA) reports no violations on those screens.
- `MSYS_NO_PATHCONV=1 npm run review:screens -- /learn/fx-pitch-tools --fixtures --port 4175 --states step=see-the-pitch,step=touch-the-striker,step=predict-the-area,step=reveal-the-area,step=do-the-probe` returned "REVIEW: PASS — 0 fail, 6 warn". The six warnings are card-grid warnings on the Phase 4 notation surface. Screenshots were reviewed at 1440 and 375 in light and dark and are not committed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Registry fallback import did not typecheck**
- **Found during:** Task 1
- **Issue:** `import().then((m) => ({ default: m.OrderSequenceText }))` in the registry failed `tsc`.
- **Fix:** Standalone `OrderFallback.tsx` default export.
- **Files modified:** src/interactions/order-sequence/OrderFallback.tsx, src/interactions/registry.ts
- **Commit:** 4211214

**2. [Rule 1 - Bug] Order oracle read a duplicated row during the drop animation**
- **Found during:** Task 1
- **Issue:** dnd-kit leaves a row clone for about 250 ms after a drop, so the oracle saw a repeated id.
- **Fix:** The oracle waits for the row count to equal the item count before it reads, and waits for the first row because the chunk is lazy.
- **Files modified:** tests/oracles/order-sequence.ts
- **Commit:** 4211214

**3. [Rule 1 - Bug] Predict-then-reveal pitch zone could not be clicked by the oracle**
- **Found during:** Task 3 (new fixture)
- **Issue:** The zone group's bounding box includes the label chip, which can extend past the pitch edge, so the centre click hit the lesson template instead of the zone.
- **Fix:** The oracle clicks the zone polygon, and the fixture zone labels are short.
- **Files modified:** tests/oracles/predict-then-reveal.ts, content/_fixtures/fx-pitch-tools/lesson.json
- **Commit:** 1a0d3e7

**4. [Rule 2 - Missing critical] Pitch-target predict and reveal screens had no legend**
- **Found during:** Task 3 (`review:screens` legend-present FAIL, 12 fails)
- **Issue:** Pitch screens drawing zones showed no notation, which the design rules require.
- **Fix:** New `SceneLegend` (zone glyph) rendered after the predict pitch and the reveal pitch; scene-playback uses it too.
- **Files modified:** src/interactions/SceneLegend.tsx, PredictThenReveal.tsx, ScenePlayback.tsx
- **Commit:** 1a0d3e7

**5. [Rule 1 - Bug] Two existing tests assumed a single fixture lesson and a non-lazy second step**
- **Found during:** Task 3 full-suite run
- **Issue:** `vite-plugin.test.ts` compared the study order to discovery order, which differs once a second fixture exists. `LessonPage.test.tsx` counted `data-lesson-step`, which also matched the Suspense fallback that scene-playback (Task 2) leaves in the prerendered HTML.
- **Fix:** The first test compares sorted ids; the second counts `data-lesson-step="true"` only.
- **Files modified:** scripts/lib/content/vite-plugin.test.ts, src/routes/learn/LessonPage.test.tsx
- **Commit:** 1a0d3e7

**Total deviations:** 5 auto-fixed, no architectural changes.

## Authentication gates

None.

## Known Stubs

None. No placeholder data, no empty values flowing to the UI.

## Deferred Issues

- The zone label chip is not clamped to the pitch edge when a label is long (Phase 3 `ZoneGlyph` limitation). The fixture uses short labels; a later pitch-polish plan can clamp the chip.
- dnd-kit is used through `@dnd-kit/react` with `@dnd-kit/dom` imported for the sensor and plugin types; if the package split changes in a later release the import is in one file (`OrderSequence.tsx`).
- `src/ui/Dialog.tsx` has a biome info (`noUselessTernary`) that predates this plan; left alone as out of scope.

## Threat Flags

None. No new network surface, auth path or storage; the interactions read lesson props and the already-registered scene data only.

## Self-Check: PASSED

- All created files above exist (checked with `git diff --name-only 6ac66a6..HEAD`).
- Commits 4211214, 91e0aec and 1a0d3e7 are on the branch; `git rev-list --count 6ac66a6..HEAD` is 3.
