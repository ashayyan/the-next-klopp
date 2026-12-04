---
phase: 08-track-1-watch-gym-level-1
plan: "05"
subsystem: progress-store
tags: [progress, dexie, zod, export, watch-gym, chapter-end, settings-row]
status: complete

requires:
  - phase: 06-learner-experience-progress
    provides: "strict row schemas, export JSON Schema parity, recordStudyUnit, settings table"
  - phase: 07-golden-lesson-track-0
    provides: "settings-row pattern (goals, placement) with never-throw helpers"
provides:
  - "UnitKind and lastUnit.kind gain watch-gym and chapter-end (Zod, export JSON Schema, parity fixtures)"
  - "lastUnitOf reads both kinds; recap falls back to the saved-place cue; next action unchanged"
  - "chapterEnds settings row { version: 1, done: kebab chapter id to instant } in Zod and export JSON Schema"
  - "src/progress/chapterEnds.ts: readChapterEnds, markChapterEnd (never throw, no card written)"
affects: [08-watch-gym-player, 08-chapter-wrap-up, home-recap]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: b7efe41f7e03918a7402ab5d3cc1710bf6022b59
plan_head_after: c95fd903d892fe28550f9159ff1f56d55f777f72

tech-stack:
  added: []
  patterns:
    - "Closed-list widening is done in Zod, the export JSON Schema and a valid and an invalid parity fixture in one commit"
    - "A write that must read first (markChapterEnd) refuses when the store cannot be read, so an unseen row is never replaced by a fresh map"

key-files:
  created:
    - src/progress/chapterEnds.ts
    - src/progress/chapterEnds.test.ts
  modified:
    - src/progress/studyDays.ts
    - src/progress/studyDays.test.ts
    - src/progress/schema.ts
    - src/progress/schema.test.ts
    - src/progress/export.test.ts
    - src/progress/homeSnapshot.ts
    - src/progress/homeSnapshot.test.ts
    - src/progress/recap.ts
    - schemas/progress-export.schema.json
    - schemas/fixtures/progress-export.fixtures.json

key-decisions:
  - "markChapterEnd keeps the first instant of a chapter already done: finishing a wrap-up again changes nothing"
  - "chapterEnds.done is capped at 64 entries (same cap as the placement maps), in Zod and JSON Schema, for T-08-11"
  - "No Dexie version change, no new table; chapterEnds is a settings key like goals and placement"

requirements-completed: [WG-03]

coverage:
  - id: D1
    description: "recordStudyUnit('watch-gym' and 'chapter-end') counts the day, sets lastUnit and survives an export then import"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/progress/studyDays.test.ts, src/progress/export.test.ts (watch-gym and chapter-end units)"
        status: pass
    human_judgment: false
  - id: D2
    description: "home snapshot and recap give the same next action and cue for watch-gym and chapter-end as for lesson-screen"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/progress/homeSnapshot.test.ts (lastUnitOf with the 08-05 kinds)"
        status: pass
    human_judgment: false
  - id: D3
    description: "chapterEnds row parses in settingRowSchema and in the export schema, round-trips, and a forged row fails the whole import"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/progress/schema.test.ts, src/progress/export.test.ts, schemas/schemas.test.ts (progress-export fixtures)"
        status: pass
    human_judgment: false
  - id: D4
    description: "markChapterEnd and readChapterEnds never throw; a refused write returns false; no card, review log or study day is written"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/progress/chapterEnds.test.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "no-streak and copy-lint stay green; schema.ts gains no import of src/schemas/contracts.ts"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/progress/no-streak.test.ts, src/progress/copy-lint.test.ts, src/progress/lazy-imports.test.ts"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 05: Watch Gym and chapter-end progress units Summary

**Two new study-unit kinds (`watch-gym`, `chapter-end`) and a `chapterEnds` settings row with a never-throw helper, added to the Zod schema, the export JSON Schema and the parity fixtures with no Dexie version change.**

## Performance

- **Tasks:** 2 (1 tracer, 1 auto), **Files:** 2 created, 10 modified
- **Duration:** about 8 min
- **Commits:** 2 task commits plus this SUMMARY commit

## Accomplishments

- `UnitKind` and the `lastUnit.kind` enum now include `watch-gym` and `chapter-end`; the export JSON Schema enum matches. A unit of either kind counts the day (`units + 1`, minutes capped as before, `lowEnergy` untouched) and sets `lastUnit`.
- `lastUnitOf` (home) reads both kinds. `recap` reads them as "no lesson-screen cue" and uses the saved-place cue, so home's next action and the recap card are the same as with a `lesson-screen` unit (test builds all three and compares).
- `chapterEnds` settings row `{ version: 1, done: Record<kebab, instant> }`, capped at 64 chapters, in `settingRowSchema` and the export schema. `src/progress/chapterEnds.ts` has `readChapterEnds(db?)` (empty map on any failure) and `markChapterEnd(chapterId, at, db?)` (true when stored, false when refused or failed).
- Three valid and five invalid parity fixtures (Ajv and Zod report the same path).

## Task Commits

1. Task 1 (tracer): `5de9c8b` watch-gym and chapter-end unit kinds
2. Task 2: `c95fd90` chapterEnds settings row and helper

Tracer gate: the Task 1 `<verify>` (`npx vitest run src/progress schemas`, typecheck, lint) passed before Task 2 started.

## Verification

- `npx vitest run src/progress schemas`: 40 files, 540 tests pass (after Task 2).
- `npm run typecheck` exit 0; `npm run lint` (biome check) clean.
- Acceptance: `grep -c '"watch-gym"' studyDays.ts` = 1, `grep -c '"chapter-end"' schema.ts` = 1, `grep -c chapterEnds schema.ts` = 4, `grep -c chapterEnds progress-export.schema.json` = 1, `grep -c contracts schema.ts` = 1 (equals HEAD, no new import).

## Deviations from Plan

### Judgement calls

**1. [Rule 2 - Missing critical] markChapterEnd refuses when the store cannot be read**
- **Plan text:** "`readChapterEnds` returns the done map (empty on any failure) and `markChapterEnd` upserts it."
- **Done:** `markChapterEnd` reads through an internal reader that throws on an unreadable store and returns false, instead of reusing the never-throw reader. Otherwise a failed read would look like an empty map and the write would replace chapters it could not see. A damaged but readable row still counts as empty. First test run exposed this; fixed before the Task 2 commit.
- **Commit:** `c95fd90`

**2. [Rule 2] Extra files**
- `src/progress/homeSnapshot.test.ts` and `schemas/fixtures/progress-export.fixtures.json` are not in the plan's file list; the first holds the home parity test the plan asks for, the second keeps the Ajv and Zod parity test honest for the new enum values and the new row.

**3. Existing chapters remain unvalidated by storage**
- As the plan says, chapter ids are not checked against content here; any kebab id of at most 80 characters is stored.

**Total deviations:** 2 (Rule 2), none changing a gate or threshold.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-08-10 mitigated (strict Zod and JSON Schema, forged row fails the import with `damaged`, tested). T-08-11 mitigated (64-entry cap, kebab keys of at most 80 characters).

## Open points for later plans

- Nothing calls `recordStudyUnit('watch-gym' ...)`, `recordStudyUnit('chapter-end' ...)` or `markChapterEnd` yet; the Watch Gym player and wrap-up page plans wire them and show their own error line when `markChapterEnd` returns false.

## Self-Check: PASSED

- Files found: `src/progress/chapterEnds.ts`, `src/progress/chapterEnds.test.ts`.
- Commits on the branch: `5de9c8b`, `c95fd90`; measured `commits: 2` from the plan ledger.
- Plan-level verification re-run: vitest, typecheck and lint pass.
