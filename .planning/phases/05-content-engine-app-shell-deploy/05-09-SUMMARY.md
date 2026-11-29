---
phase: 05-content-engine-app-shell-deploy
plan: "09"
subsystem: claim-components
tags: [claims, source-chip, popover, source-line, rule, contested, stat, data-ref, scene, cont-05]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-08 extractClaims and stepCitationOrder, registry effective_date; 05-05 LessonFrame, source region, Visual portal; 05-07 frame states; 05-02 virtual module sources slice and buildDate; 05-06 published wyscout catalog"
provides:
  - "Virtual-module exports citations (per lesson and step, registry ids plus data:<dataset>/<version> keys), ruleSources (first Rule per lesson) and datasets (catalog credits)"
  - "src/content/mdx: SourceChip, SourcePopover, Fact, Rule (+ RuleDateLine), Contested, Num, Stat (+ StatView, statProblem), SceneStill; Visual gains scene and at"
  - "src/content/mdx/claimContext.ts: ClaimScope (citations, source, dataset, buildDate, dev), citationKey, citationNumber, datasetOf, dataCitationKey"
  - "src/content/mdx/claimFormat.ts: formatIsoDate, typeInWords, isRecheckDue, formatStatValue, withMinusSign"
  - "src/content/runtime/SourceLine.tsx; frame legend region (legendTarget) and classes.legend"
  - "src/content/data.ts: loadDataRef(ref, fetch), resolvePointer, splitDataRef, useDataRef (one request per file per page load)"
  - "scripts/lib/content/contested.ts (contestedSides, shared by claims and steps); stepCitationOrder(claims, aliases, { data })"
  - "Fixture fx-a-goal-in-ten-actions uses every claim component"
affects: [05-10, 05-11, 05-12, 05-13, 05-14, 05-17, 05-18]

actuals:
  tokens: 28500
  tasks: 3
  commits: 5
plan_head_before: 8cc21fc988a4bad6b8f5a2678b9d3e718a0e7d41
plan_head_after: 5d17c1e569c8e51491488db510158a7e241722d6

tech-stack:
  added: []
  patterns:
    - "Chip numbers come from one build-time list per screen (citations), the same list the source line prints, so a chip and its item cannot disagree"
    - "Claim components read a ClaimScope context (frame-provided, test-injectable) instead of the virtual module directly"
    - "Data-bound UI loads through useDataRef: loading first, then a settled status; never throws"
    - "Validator word count mirrors what the step renders: Contested side claims and each Stat value and unit count"

key-files:
  created:
    - src/content/mdx/SourceChip.tsx
    - src/content/mdx/SourcePopover.tsx
    - src/content/mdx/Fact.tsx
    - src/content/mdx/Rule.tsx
    - src/content/mdx/Contested.tsx
    - src/content/mdx/Num.tsx
    - src/content/mdx/Stat.tsx
    - src/content/mdx/SceneStill.tsx
    - src/content/mdx/claimContext.ts
    - src/content/mdx/claimFormat.ts
    - src/content/mdx/claims.test.tsx
    - src/content/runtime/SourceLine.tsx
    - src/content/data.ts
    - src/content/data.test.ts
    - scripts/lib/content/contested.ts
  modified:
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - scripts/lib/content/claims.ts
    - scripts/lib/content/claims.test.ts
    - scripts/lib/content/steps.ts
    - scripts/lib/content/steps.test.ts
    - scripts/lib/content/curriculum.test.ts
    - scripts/validate-content.test.ts
    - src/mdx.d.ts
    - src/content/lessons.ts
    - src/content/mdx/components.tsx
    - src/content/mdx/Visual.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/context.ts
    - src/content/runtime/layout.ts
    - src/ui/data/StatCard.tsx
    - tests/walker/walker.spec.ts
    - content/_fixtures/fx-a-goal-in-ten-actions/lesson.mdx
    - content/_fixtures/fx-a-goal-in-ten-actions/lesson.json
    - content/lesson-manifest.json

key-decisions:
  - "A data-bound Stat cites its dataset as data:<dataset>/<version>; its chip opens a data credit (title = catalog attribution, publisher line = dataset and version, Type Dataset, Licence, Checked = generatedAt, Data row, Open the source = the DOI in the attribution)"
  - "Catalog SPDX ids are written in words for credits (CC-BY-4.0 as CC BY 4.0); the scene still keeps the Phase 3 scene.source line as written"
  - "The Rule chip sits at the end of the date line (inline flow, not flex), so it stays a 24 px inline target under the review's WCAG 2.5.8 exception; the law prop is kept as data-law, the paraphrase names the law in words"
  - "The figure Stat chip is a full 44 px target (it is not inside a sentence); StatCard gains an optional caption node, label stays the key"
  - "A Stat value that loads but is not a number counts as invalid and shows the dash, never a wrong figure"
  - "Step word count adds each Contested side claim and each Stat value plus unit, so the validator matches review:screens step-words; step text itself is unchanged"
  - "Claim components outside a frame (MDX on its own) show ? as the chip numeral; inside the frame every chip resolves from the build-time list"
  - "contestedSides moved to scripts/lib/content/contested.ts (claims.ts re-exports it) so steps.ts can use it without an import cycle; the app never imports scripts/lib/content/claims.ts (it would bundle the MDX parser), so dataCitationKey is mirrored in claimContext.ts"

requirements-completed: []

coverage:
  - id: D1
    description: "Chips numbered from the screen's citations (one source twice keeps its number), accessible name, aria-haspopup and aria-expanded, data-claim-meta, Source missing dev-only; popover rows and Open the source in a new tab with noopener noreferrer"
    requirement: CONT-05
    verification:
      - kind: unit
        ref: "src/content/mdx/claims.test.tsx#SourceChip and Fact, SourcePopover, SourceLine"
        status: pass
      - kind: e2e
        ref: "tests/walker/walker.spec.ts checkSourceChips: chip k names item k, dialog with Open the source, Escape closes, focus back on the chip, axe with a popover open"
        status: pass
  - id: D2
    description: "Rule card with Effective from / As of, Recheck due after 12 months, Read the official text; regulation title date line"
    requirement: CONT-05
    verification:
      - kind: unit
        ref: "src/content/mdx/claims.test.tsx#Rule, regulation template title"
        status: pass
  - id: D3
    description: "Contested panel: badge, topic, two stacked sides with their own chips; Num span"
    requirement: CONT-05
    verification:
      - kind: unit
        ref: "src/content/mdx/claims.test.tsx#Contested, Num; scripts/lib/content/steps.test.ts (side words)"
        status: pass
  - id: D4
    description: "loadDataRef (pointer, 404 missing, HTML invalid, bad pointer invalid, refs outside the pattern never fetched); Stat inline, figure, loading, missing, minus sign; data credits in the source line"
    requirement: CONT-05
    verification:
      - kind: unit
        ref: "src/content/data.test.ts; src/content/mdx/claims.test.tsx#Stat, SourceLine data items; scripts/lib/content/vite-plugin.test.ts#data credits"
        status: pass
      - kind: e2e
        ref: "tests/walker/walker.spec.ts: every data-bound stat settles to ready and every scene still is drawn"
        status: pass
  - id: D5
    description: "Visual scene still at the last frame with the Notation legend in the legend region; fixture uses every claim component and passes validate"
    requirement: CONT-05
    verification:
      - kind: unit
        ref: "src/content/mdx/claims.test.tsx#Visual scene still"
        status: pass
      - kind: command
        ref: "node scripts/validate-content.ts"
        status: pass
      - kind: manual
        ref: "npm run review:screens -- /learn/fx-a-goal-in-ten-actions --fixtures --port 4175 --states step=hook-ten-actions,step=see-the-chain,step=do-the-goal-rule,step=connect-shapes: REVIEW: PASS — 0 fail, 1 warn"
        status: pass

duration: 25min
completed: 2026-11-28
---

# Phase 5 Plan 09: Claim components Summary

**Every claim in a lesson now shows where it came from: numbered inline source chips that open the registry entry, a matching source line per screen, a dated rule card with Recheck due, a two-sided Contested panel, data-bound stats read from versioned pipeline outputs with honest loading and failure states, and a scene still with its legend. The fixture lesson uses all of them.**

## Performance

- **Duration:** about 25 min (2026-11-28, 20:24 to 20:49 local)
- **Tasks:** 3 (tracer, TDD, TDD)
- **Files:** 35 changed, 15 created

## Accomplishments

- **Numbering at build time:** the lessons plugin parses each included lesson.mdx with the validator's parser, runs `extractClaims` and `stepCitationOrder(…, { data: true })`, and emits `citations`, `ruleSources` and `datasets`. Resolved citation ids are added to the `sources` slice, so an alias and its registry id share one chip number.
- **Chip and popover:** `SourceChip` is an inline-block button (24 px, 2 px radius, control border, Label 600 ink numeral, never accent) wrapping the Base UI `Popover` with the tooltip "Source: {publisher}". `SourcePopover` shows the problem row (when given), the publisher, Type, Licence or "Not stated", Checked, Effective from (regulations), Data (data-bound stats), and "Open the source".
- **Source line:** `<ol data-source-line>` in the frame's source region, "{n} {publisher}, “{title}”" with a new-tab title link, or "{n} Data: {dataset} {version}. Licence: {licence name}." Each item carries `data-cite`, so the walker checks chip k against item k.
- **Rule, Contested, Num:** the rule card with its date line and Recheck due badge, and the regulation template's title date line. The Contested panel with stacked sides. `Num` as a plain span.
- **Data:** `loadDataRef` fetches only refs that match the lesson spec's `dataRef` pattern (and no `.`/`..` segment), under `/data/`, needs a JSON content type and applies an RFC 6901 pointer. `useDataRef` shares one request per file. `Stat` shows "18.4 s" in mono tabular-nums, "…" while loading and "—" plus the "Value unavailable" popover row when the data is missing.
- **Scene still:** `<Visual scene=… at="end">` checks the scene with `parseScene`, then draws `Pitch` and `SceneLayer` at the last frame (18.97 s) with the Phase 3 source line. The Notation legend goes into a new `[data-region="legend"]` in the reading column.
- **Fixture:** hook gets the scene still and `<Num kind="count-on-screen">10</Num>`. see-the-chain gets the data-bound 18.4 s stat. do-the-goal-rule gets the Law 10 rule. connect-shapes gets the telephone-numbers Contested (Coaches' Voice and Planet Football) and a Planet Football Fact. `sources[]` lists the four registry ids and `dataRefs[]` the scene file. The largest step is 52 words.

## Task Commits

1. **Task 1 (tracer): chip, popover, source line, one Fact:** `f59058c` (feat)
2. **Task 2 (TDD): Rule, Contested, Num:** RED `b3c79de` (test), GREEN `40fdff7` (feat)
3. **Task 3 (TDD): Stat, Visual scene, data credits:** RED `c58bcbd` (test), GREEN `5d17c1e` (feat)

Tracer gate: auto mode, and `<verify>` was automated only. Task 1's full verify ran end to end and passed: vitest, validate, tsc, build-fixtures, then the walker (3 passed). Expansion went ahead after that.

## TDD Gate Compliance

- Task 2 RED `b3c79de`: claims.test.tsx failed to import Rule, Contested and Num. The steps test for Contested side words failed (9 expected). GREEN `40fdff7`: 187 tests pass in src/content and scripts/lib/content.
- Task 3 RED `c58bcbd`: data.test.ts and claims.test.tsx failed to import data.ts, Stat and SceneStill. The claims.test.ts data-key case failed. GREEN `5d17c1e`: the full vitest run passes 1556 and skips 11.

## Verification

- `npx vitest run`: 78 files, 1556 passed, 11 skipped.
- `node scripts/validate-content.ts`: 1 lesson checked, no problems. `npx tsc --noEmit`: clean. `npx biome ci .`: clean (one pre-existing info).
- `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts`: 3 passed. This covers the chip checks, axe with a popover open, data-bound stats settled and scene stills drawn.
- `npx vite build && node scripts/check-bundle.ts`: bundle ok, 12 files. The LessonPage chunk grew from about 178 kB to 354 kB raw (113 kB gzip) because it now carries the pitch, scene layer, legend and scene schema for `<Visual scene>`.
- **Review report first line:** `REVIEW: PASS — 0 fail, 1 warn`. The command was `npm run review:screens -- /learn/fx-a-goal-in-ten-actions --fixtures --port 4175 --states step=hook-ten-actions,step=see-the-chain,step=do-the-goal-rule,step=connect-shapes`, run with `MSYS_NO_PATHCONV=1`. The warning is taste-copy `copy-stat-strip`, a heuristic hit, most likely on the "18.4 s" figure.
- Acceptance greps: `data-claim-meta` in SourceChip.tsx 3; `noopener noreferrer` in SourcePopover.tsx 1; `<Fact source=` 1; `<Contested` 1; `<Rule source="src-ifab-laws-2026-27"` 1; `#/events/9/t` 1; `Value unavailable` in Stat.tsx 1.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] No jsdom in the repo**
- **Found during:** Task 1
- **Issue:** The plan's tests are "jsdom". The repo has no DOM test environment (05-05, 05-07), and installing one is out of bounds.
- **Fix:** Static parts are tested with `renderToStaticMarkup` and an injected `ClaimScope`. The walker checks opening, Escape, focus return and axe with a popover open in a real browser.
- **Commits:** `f59058c`, `b3c79de`, `c58bcbd`

**2. [Rule 2 - Correctness] Word-count parity for Contested and Stat**
- **Found during:** Task 2 and Task 3
- **Issue:** Contested side claims are attribute strings and a Stat value comes from data. The validator counted neither, but the step renders both, so `review:screens` step-words would count more than `screen-words`.
- **Fix:** `steps.ts` now adds each side claim as a block and adds each Stat's value and unit to the word count. `step.text` is not changed, so the bare-number and claim text are untouched. Tests cover both.
- **Files:** scripts/lib/content/steps.ts, scripts/lib/content/contested.ts (new, so there is no import cycle), scripts/lib/content/claims.ts
- **Commits:** `40fdff7`, `5d17c1e`

**3. [Rule 1 - Bug] The rule chip would fail tap-size**
- **Found during:** Task 2 design
- **Issue:** UI-SPEC puts the chip beside "Read the official text". Outside a sentence the 24 px chip is held to 44 px. A flex parent also blockifies the chip, which breaks the inline exception.
- **Fix:** The chip ends the date line paragraph, which uses inline flow. The link stands on its own line as a 44 px target.
- **Commit:** `40fdff7`

**4. [Rule 3 - Blocking] Legend region**
- **Found during:** Task 3
- **Issue:** The plan says "the Notation legend in the legend region", but the frame had no legend region.
- **Fix:** Added `[data-region="legend"]` (order 6, `empty:hidden`) to the reading column, `legendTarget` to the frame context and `legend` to `screenClasses`.
- **Files:** src/content/runtime/LessonFrame.tsx, context.ts, layout.ts
- **Commit:** `5d17c1e`

**5. [Rule 3 - Blocking] validate-content CLI test tree**
- **Found during:** Task 3 (full vitest run)
- **Issue:** The `--write` test copies the fixture into a temp root that has no registry and no `public/data`. Once the fixture cited sources and a data ref, the citation and data-ref rules failed there.
- **Fix:** `withResearch` also copies `SOURCE_REGISTRY.json`, `SOURCE_ALIASES.json` and `public/data`.
- **File:** scripts/validate-content.test.ts
- **Commit:** `5d17c1e`

**6. StatCard caption (additive)**
- **Why:** The figure Stat needs its chip after the caption, inside StatCard. `StatFigure` gains an optional `caption` node, and `label` stays the key. The Phase 4 gallery does not change.
- **Commit:** `5d17c1e`

**Total deviations:** 6 (1 bug, 1 correctness, 3 blocking, 1 additive). **Impact:** all additive or test-only. No contract was removed.

## Issues Encountered

- Base UI orders the trigger's attributes after the props passed in. The chip test reads attributes from the button tag instead of assuming an order.

## Known Limits

- The "Recheck due" badge and the regulation title date line are unit-tested only. The fixture is `data-lab` and its IFAB entry was checked this month, so neither appears in the walked build.
- If the scene file fails to load, `<Visual scene>` shows "The scene didn’t load: the data file is missing or invalid. Run npm run data, then reload this page." The plan's copy contract has no scene-still error string, so this one is built from the data-bound stat copy.
- The figure variant of `<Stat>` is not in the fixture. It is covered by unit tests only.

## Next Phase Readiness

- 05-12 (`scene-playback`) can reuse `loadDataRef`/`useDataRef`, `SceneStill`'s pieces and the legend region.
- 05-13 can compare `verification.json` claim ids with `extractClaims`. The chips number from the same list.
- 05-18 (verifier) has a fixture with every claim type.

## Self-Check: PASSED

- Files: every file in key-files.created exists.
- Commits: f59058c, b3c79de, 40fdff7, c58bcbd and 5d17c1e are ancestors of HEAD (5 commits since 8cc21fc).
