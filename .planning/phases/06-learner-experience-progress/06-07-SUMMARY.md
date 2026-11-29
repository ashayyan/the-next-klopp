---
phase: 06-learner-experience-progress
plan: 07
subsystem: ui
tags: [pitch, design-tokens, palette-gate, glyphs, callouts, adr, accessibility, colour-blind]

requires:
  - phase: 06-learner-experience-progress
    provides: 06-01 phase foundation (tokens, shell, runtime) that this plan extends
provides:
  - "--answer-yours and --answer-key pitch tokens in both themes, generated from DESIGN.md"
  - "palette gate rows answer-key / pitch surface and answer key vs teams (CVD and normal), plus a DESIGN.md palette column"
  - "AnswerGlyphs: AnswerKeyGlyph, AnswerKeyZone, AnswerYoursGlyph, GapLine, CalloutGlyph, CalloutList and four legend swatches"
  - "ANSWER_GLYPHS registry (answer-yours, answer-key, gap, callout) and the Legend and SceneLegend answerGlyphs input"
  - "placeCallouts: at most three balloons in the badge order, clear of discs, answer glyphs and each other"
  - "Pitch onPitchClick and useDraggableEntity onTap (additive), on one shared client-to-canonical conversion"
  - "ADR 0014 answer notation glyphs and the DESIGN.md Answer notation table"
affects: [06-08, 06-09, 06-10, 06-14]

actuals:
  tokens: 21000
  tasks: 3
  commits: 3
plan_head_before: 6459eb94e000ad3ae75d932463dbec9337fc691a
plan_head_after: ed213632e37bc5626d64d55b73bb946db0534055

tech-stack:
  added: []
  patterns:
    - "Answer glyphs have their own registry (answerRegistry.ts); the scene registry stays derived from scene data and the Legend takes both lists"
    - "One pointer conversion (clientToCanonical / rootClientToCanonical in drag.ts) returns null on a missing or non-finite matrix; Pitch and useDraggableEntity share it"
    - "Pure screen-space callout placement mirrors placeBadge, with an epsilon so a balloon exactly on the 2 px gap counts as clear"

key-files:
  created:
    - src/pitch/glyphs/AnswerGlyphs.tsx
    - src/pitch/glyphs/answerRegistry.ts
    - src/pitch/glyphs/answer.test.tsx
    - docs/decisions/0014-answer-notation-glyphs.md
  modified:
    - docs/DESIGN.md
    - src/styles/tokens.css
    - src/index.css
    - scripts/design/tokens-schema.ts
    - scripts/design/check-palette.ts
    - scripts/design/check-palette.test.ts
    - scripts/design/design-md.test.ts
    - scripts/adr.test.ts
    - src/pitch/glyphs/placement.ts
    - src/pitch/glyphs/placement.test.ts
    - src/pitch/legend/Legend.tsx
    - src/interactions/SceneLegend.tsx
    - src/pitch/Pitch.tsx
    - src/pitch/useDraggableEntity.ts
    - src/pitch/drag.ts
    - src/pitch/drag.test.ts
    - src/pitch/pitch.test.tsx

key-decisions:
  - "--answer-yours is the alias {pitch.highlight} (the token tool resolves it inside the pitch group); --answer-key is #3DAA6E dark and #00936B light"
  - "Both tokens join REQUIRED_PITCH_KEYS, so every token document must carry them"
  - "The Legend renders answer entries after the scene entries from the answer registry, so SceneLegend only passes ids through"
  - "A tap on a draggable disc also bubbles a click to the Pitch; interactions that use both stop it in their own handler (documented on the prop)"

patterns-established:
  - "Recorded-evidence palette fixtures are extended with the new token rather than skipping the new rows; the one set whose teams cannot hold the floodlit green (notebook dark) uses its own cat-3"

requirements-completed: [LRN-05, LRN-07]

coverage:
  - id: D1
    description: "Two answer tokens exist in both themes, generated from DESIGN.md, and pass the palette gate"
    requirement: LRN-07
    verification:
      - kind: other
        ref: "npm run tokens:check; npm run palette"
        status: pass
      - kind: unit
        ref: "scripts/design/check-palette.test.ts#answer key (06-UI-SPEC D-46)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Answer glyphs differ by token and shape, the gap line is thin with no arrowhead, callouts are 20 px balloons"
    requirement: LRN-07
    verification:
      - kind: unit
        ref: "src/pitch/glyphs/answer.test.tsx"
        status: pass
    human_judgment: false
  - id: D3
    description: "Callouts never overlap discs, answer glyphs or each other, at most three, both orientations"
    verification:
      - kind: unit
        ref: "src/pitch/glyphs/placement.test.ts#numbered callouts (D-47)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The pitch reports a click and a disc tap in canonical metres in both orientations without changing existing drag behaviour"
    requirement: LRN-05
    verification:
      - kind: unit
        ref: "src/pitch/drag.test.ts#clientToCanonical; src/pitch/pitch.test.tsx#useDraggableEntity onTap"
        status: pass
      - kind: other
        ref: "CHECK_PITCH_PORT=4176 npm run check:pitch (49 ok, 0 failed)"
        status: pass
    human_judgment: false
  - id: D5
    description: "How the answer notation looks on a real lesson screen (ring, diamond, gap line, balloons) in both themes"
    verification: []
    human_judgment: true
    rationale: "No screen draws the glyphs yet; 06-08 and 06-09 build the interactions and their walker and screenshot review judge the look"

duration: 62min
completed: 2026-11-29
status: complete
---

# Phase 6 Plan 07: Answer notation glyphs and pitch inputs Summary

**A colour-blind-safe answer vocabulary for pitch answers (ring for your answer, green diamond or zone for the answer, thin gap line, three-balloon callouts) plus additive tap inputs on the Pitch and on draggable discs.**

## Performance

- **Duration:** about 62 min
- **Started:** 2026-11-29T10:00:00Z
- **Completed:** 2026-11-29T11:02:00Z
- **Tasks:** 3 (one tracer, two auto with TDD)
- **Files modified:** 21

## Accomplishments

- Task 1 (tracer): `--answer-yours` and `--answer-key` run end to end, DESIGN.md token JSON, generated `tokens.css` in both themes, two palette gate rows, regenerated DESIGN.md palette tables, and a rendered glyph that uses only those tokens.
- Task 2: `GapLine`, `CalloutGlyph`, `CalloutList`, the answer registry, `placeCallouts`, the legend extension, the DESIGN.md Answer notation table and ADR 0014 (Reversibility: costly).
- Task 3: `onPitchClick` (click, not pointerup) and `onTap` (pointer-up with no movement), both through one conversion that returns null for a missing or non-finite matrix.
- Palette values measured on 2026-11-29 match the UI-SPEC: `answer-key` on the pitch surface 5.37:1 dark and 3.34:1 light; against both team colours worst CVD delta E 9.1 (deutan) dark and 10.4 (protan) light; normal-vision delta E 18.6 and 17.0. No threshold was changed.

## Task Commits

1. **Task 1: answer tokens, palette rows, answer glyphs** - `fb9704e`
2. **Task 2: registry, callout placement, legend entries, ADR 0014** - `e800228`
3. **Task 3: onPitchClick and onTap** - `ed21363`

## Verification

- `npm run tokens:check` ok; `npm run palette` PASS both themes; `npm run typecheck` and `npm run lint` exit 0.
- `npx vitest run`: 118 files, 2158 passed, 11 skipped (pre-existing skips).
- `CHECK_PITCH_PORT=4176 npm run check:pitch`: 49 ok, 0 failed, 22 players at 60 fps (2.7 ms mean work). The server was started and stopped by the script.
- No Python ran; no 3D added.

## Decisions Made

See `key-decisions` above and ADR 0014. The cross cut: the answer notation lives beside, not inside, the scene glyph registry.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] design-md.test.ts expected one `| \`id\` |` row per scene glyph across all of section 4**
- **Found during:** Task 2 (running `scripts/design/design-md.test.ts`, named in the plan's verify command)
- **Issue:** The new Answer notation table, which the plan requires in section 4, added four backticked-id rows and failed the "one row per glyph id" test.
- **Fix:** The test now compares the scene table (before `### Answer notation`) with `GLYPH_IDS` and the answer table (up to `### Sizing`) with `ANSWER_GLYPH_IDS`, and asserts nothing else in section 4 uses that row shape. Stricter, not weaker.
- **Files modified:** scripts/design/design-md.test.ts (not in the plan's `files_modified`)
- **Commit:** e800228

**2. [Rule 3 - Blocking] Recorded palette fixtures lacked the new token**
- **Found during:** Task 1
- **Issue:** The six recorded-evidence fixtures in `check-palette.test.ts` have no `answer-key`, so the new rows threw.
- **Fix:** `asTheme` adds the floodlit answer green for the fixture's theme. Notebook dark (team B `#CF7A2E`) measured 7.6 CVD delta E against the floodlit green, so it uses its own `cat-3`. No threshold changed.
- **Commit:** fb9704e

**3. [Rule 3 - Blocking] Legend had no way to list answer entries**
- **Found during:** Task 2
- **Issue:** The plan names only `SceneLegend`, but it renders `Legend`, which filtered the scene registry by id.
- **Fix:** `Legend` gains `answerGlyphs` and lists those registry entries after the scene entries; `SceneLegend` passes it through.
- **Files modified:** src/pitch/legend/Legend.tsx
- **Commit:** e800228

**4. [Rule 3 - Blocking] Biome a11y rule on `onClick` for the top svg**
- **Found during:** Task 3
- **Issue:** `lint/a11y/useKeyWithClickEvents` fires for the svg click handler.
- **Fix:** `biome-ignore` with the reason that every interaction using `onPitchClick` offers the same placement from the keyboard with a focusable handle (the dashed "unplaced" ring built in Task 1 is that handle's look).
- **Commit:** ed21363

### Choices where the plan was open

- The tap cross is 8 px across (4 px each side of the centre). The UI-SPEC wording "8 px arms" can be read as 8 px each side; 8 px across keeps the cross inside the 22 px ring with room for the 1.5 px line.
- The gap line is drawn in user units (stroke width 1 px converted with `unitsPerPx`) rather than `vector-effect`, because its draw-in dash length is measured in user units. A `draw-line` keyframe was added to `src/index.css`; the existing global reduced-motion rule makes it instant.
- `onPitchClick` cannot be proven by static markup, which has no event listeners. Tests cover the conversion, the shared helper and the hook's tap and end outcomes by driving the handlers directly under server render. A real-browser click through the Pitch is exercised first by the walker in 06-08.

## Known Stubs

None. The glyphs are not drawn on any screen yet by design; 06-08 and 06-09 use them.

## Issues Encountered

None open. The `Dialog.tsx` lint error recorded in `deferred-items.md` by 06-06 was already fixed upstream (`6459eb9`), and `npm run lint` is clean.

## Threat Flags

None. The pointer input path is T-06-17 as planned: a missing or non-finite matrix returns null, and the hook clamps and rounds a tap before it is reported.

## Next Phase Readiness

06-08 (tap-pitch) and 06-09 (arrange-shape) can import the glyphs, `placeCallouts`, `onPitchClick`, `onTap` and the legend `answerGlyphs` input. One thing for them to remember: a click on a draggable disc bubbles to `onPitchClick`.

## Self-Check: PASSED

- FOUND: src/pitch/glyphs/AnswerGlyphs.tsx, src/pitch/glyphs/answerRegistry.ts, src/pitch/glyphs/answer.test.tsx, docs/decisions/0014-answer-notation-glyphs.md
- FOUND commits: fb9704e, e800228, ed21363
