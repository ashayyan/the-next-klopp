---
phase: 08-track-1-watch-gym-level-1
plan: "04"
subsystem: pitch-glyphs
tags: [glyphs, legend, pitch-crop, palette, adr-0023, inkworks]
status: complete

requires:
  - phase: 07-golden-lesson-track-0
    provides: "ADR 0016 size registry pattern, Pitch frame prop, Legend with per-registry lists, palette gate"
provides:
  - "dimension glyph (legend Measurement) in sizeRegistry.ts / SizeGlyphs.tsx"
  - "lawRegistry.ts + LawGlyphs.tsx: offside-line (Offside line), arm-zone (Arms and hands: never count)"
  - "boardRegistry.ts + BoardGlyphs.tsx: start-ghost (Start spot)"
  - "Legend props lawGlyphs and boardGlyphs; NotationGlyphId union and ADR_0023_GLYPH_IDS in legend/glyphIds.ts"
  - "Pitch / makeView additive crop { from, to } prop"
  - "Palette gate row ink-muted / pitch surface (3:1, both themes); DESIGN.md 3.1 table regenerated"
  - "docs/decisions/0023-law-board-and-measure-glyphs.md"
affects: [08-pitch-explorer, 08-offside-line, 08-tactics-board, 08-tactics-timeline, SceneLegend pass-through]

actuals:
  tokens: 15000
  tasks: 3
  commits: 3
plan_head_before: a0d9871648acbf47e0fbd41df00812b4ec850bbf
plan_head_after: 24b12cf7a42be0d61efb2bf872dde70cfcc6ba85

tech-stack:
  added: []
  patterns:
    - "Each glyph family keeps its own registry (id union, list in legend order, 32 x 20 swatch sample); a test asserts no id and no legend word is shared across all registries"
    - "Glyph shapes are pure functions of user units (Shape) with a thin pitch-aware wrapper (Glyph), so insets can draw them without a Pitch"
    - "crop narrows only the viewBox and the translation part of the view matrix, so the pointer inverse and useDraggableEntity are untouched"

key-files:
  created:
    - docs/decisions/0023-law-board-and-measure-glyphs.md
    - src/pitch/glyphs/lawRegistry.ts
    - src/pitch/glyphs/LawGlyphs.tsx
    - src/pitch/glyphs/boardRegistry.ts
    - src/pitch/glyphs/BoardGlyphs.tsx
    - src/pitch/glyphs/law.test.tsx
  modified:
    - src/pitch/glyphs/sizeRegistry.ts
    - src/pitch/glyphs/SizeGlyphs.tsx
    - src/pitch/glyphs/size.test.tsx
    - src/pitch/legend/glyphIds.ts
    - src/pitch/legend/Legend.tsx
    - src/pitch/Pitch.tsx
    - src/pitch/view.ts
    - src/pitch/view.test.ts
    - src/pitch/pitch.test.tsx
    - scripts/design/check-palette.ts
    - scripts/design/check-palette.test.ts
    - docs/DESIGN.md

key-decisions:
  - "A cut crop end has no run-off margin (canonical from sits on the start edge); a crop end at a real end of the stage keeps its run-off, so the offside board keeps its goal and goal line whole"
  - "An invalid crop (outside 0..stage length, or from >= to) throws in makeView rather than clamping silently"
  - "No colour token added; dimension, arm-zone and start-ghost use --ink-muted, offside-line uses --pitch-line"

requirements-completed: [T1-02]

coverage:
  - id: D1
    description: "dimension glyph draws a 1 px --ink-muted line, 6 px end ticks and a value chip; legend word Measurement; text passed in, never computed"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "src/pitch/glyphs/size.test.tsx (dimension, legend)"
        status: pass
    human_judgment: false
  - id: D2
    description: "offside-line, arm-zone and start-ghost have their own registries, ids and legend words; the Legend lists each only when drawn"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "src/pitch/glyphs/law.test.tsx (registries, glyph markup, legend order)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Pitch crop narrows the viewBox in both orientations, round-trips through the inverse, and no crop leaves every existing view number unchanged"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "src/pitch/view.test.ts, src/pitch/pitch.test.tsx (crop, pinned no-crop numbers)"
        status: pass
      - kind: e2e
        ref: "npm run e2e -- tests/walker/pitch-size.spec.ts tests/walker/legend.spec.ts (18 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Palette gate checks ink-muted on the pitch surface at 3:1 or more in both themes; thresholds unchanged; DESIGN.md 3.1 table regenerated"
    requirement: T1-02
    verification:
      - kind: command
        ref: "npm run palette (PASS dark and light); scripts/design tests (design-md table equality)"
        status: pass
    human_judgment: false
  - id: D5
    description: "ADR 0023 records the four glyphs, legend words, the crop prop and the Reversibility line"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/adr.test.ts"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 04: Law, board and measure glyphs and Pitch crop Summary

**Four new pitch marks, each with its own id and legend word (Measurement, Offside line, Arms and hands: never count, Start spot), an additive `Pitch` `crop` prop for the offside board, one palette row for `--ink-muted` on the pitch, and ADR 0023.**

## Performance

- **Tasks:** 3 (1 tracer, 2 auto), **Files:** 6 created, 12 modified
- **Commits:** 3 task commits plus this SUMMARY commit

## Accomplishments

- `dimension` (Measurement): `DimensionShape` (pure, user units) and `DimensionGlyph` (middle-of-line chip placed by the existing chip rule, inside the pitch in both orientations). Value is text passed in.
- `lawRegistry.ts` / `LawGlyphs.tsx`: `offside-line` (2 px `--pitch-line`, dashes `8 4`, touchline to touchline, optional chip) and `arm-zone` (1.5 px dashed `--ink-muted` capsule outline, no fill, needs no Pitch so the close-up inset can reuse it).
- `boardRegistry.ts` / `BoardGlyphs.tsx`: `start-ghost`, a ring the size of a player disc (`discDiameter`).
- `Legend` takes `lawGlyphs` and `boardGlyphs` after the size list; `glyphIds.ts` exports `NotationGlyphId` and `ADR_0023_GLYPH_IDS`.
- `Pitch` `crop`: `makeView` narrows the viewBox on the length axis; horizontal and vertical; frame-aware; throws on an impossible range.
- Palette row `ink-muted / pitch surface` at 3:1, tests for the pass and for a failing case; DESIGN.md 3.1 table regenerated by the script output; DESIGN.md section 4 gets a `dimension` row and a "Law, board and measure notation" subsection.

## Task Commits

1. Task 1 (tracer): `652252a` dimension glyph, legend word, palette row
2. Task 2: `b998559` law and board registries, Legend lists
3. Task 3: `24b12cf` Pitch crop and ADR 0023

Tracer gate: the Task 1 `<verify>` commands (vitest on glyphs, legend, design scripts, and `npm run palette`) passed before Task 2 started.

## Verification

- `npx vitest run src/pitch scripts/design scripts/adr.test.ts`: 22 files, 568 tests pass.
- `npm run palette`: PASS floodlit dark and light.
- `npm run e2e -- tests/walker/pitch-size.spec.ts tests/walker/legend.spec.ts`: 18 passed.
- `npm run typecheck` and `npx biome check .` clean. `npm run build` and `node scripts/check-bundle.ts` clean; shell entry about 163.7 KB gzip (budget 220); no new lesson-route code.

## Deviations from Plan

### Judgement calls

**1. [Rule 2 - Missing critical] Crop run-off at a real stage end**
- **Plan text:** "crop 40-105 maps x 40 to the left edge and 105 to the right".
- **Done:** x 40 (a cut end) sits exactly on the left edge (bottom edge when vertical). x 105 is the real goal-line end, so it keeps the 3 m run-off behind it instead of landing on the very edge; otherwise the goal and the goal line would be cut in half on the offside board. A crop that cuts both ends has no run-off at either. Recorded in ADR 0023 and DESIGN.md. If a later plan needs the literal edge, `crop` with a run-off of 0 on the Pitch gives it.
- **Commit:** `24b12cf`

**2. [Rule 3 - Blocking] The plan's "legend id union in glyphIds.ts" has no existing union there**
- The legend takes one list per registry (ADR 0014, ADR 0016), and `glyphIds.ts` only holds scene logic. Added `NotationGlyphId` (union of the four non-scene registries) and `ADR_0023_GLYPH_IDS` in `glyphIds.ts` to satisfy the key link, and `lawGlyphs` / `boardGlyphs` props on `Legend`.
- **Commit:** `b998559`

**3. [Rule 2] Extra tests and docs**
- `check-palette.test.ts` gets two cases for the new row (not in the plan's file list). `docs/DESIGN.md` gets a bullet subsection for law and board notation (bullets, not table rows, because `design-md.test.ts` pins the table rows per registry). `pitch.test.tsx` gets a crop markup test.

**Total deviations:** 3, none changing a gate or threshold.

## Issues Encountered

None blocking. `scripts/adr.test.ts` was not edited (its required-keyword list has no entry for 0023, as the plan intended).

## Known Stubs

None.

## Threat Flags

None. T-08-08 mitigated (row added, thresholds untouched, palette passes both themes). T-08-09 mitigated (a test asserts unique ids and unique legend words across all five registries).

## Open points for later plans

- `SceneLegend` (src/interactions) does not yet pass `lawGlyphs` / `boardGlyphs` through to `Legend`; the plan that first draws these marks in an interaction adds the two props there.
- Screen rules in ADR 0023 (`offside-line` and `size-bound` never on one screen) are documented, not enforced in code; the interaction plans own them.

## Self-Check: PASSED

- Files found: `docs/decisions/0023-law-board-and-measure-glyphs.md`, `src/pitch/glyphs/lawRegistry.ts`, `LawGlyphs.tsx`, `boardRegistry.ts`, `BoardGlyphs.tsx`, `law.test.tsx`.
- Commits on the branch: `652252a`, `b998559`, `24b12cf`; measured `commits: 3` from the plan ledger.
- Acceptance: `grep -c "dimension" sizeRegistry.ts` = 2, `grep -c "Measurement"` = 1, `grep -c "offside-line" glyphIds.ts` = 2, `grep -c "Start spot" boardRegistry.ts` = 1, `grep -c "Arms and hands: never count" lawRegistry.ts` = 1, `grep -c crop Pitch.tsx` >= 1, ADR file present, typecheck exit 0.
