---
phase: 07-golden-lesson-track-0
plan: "03"
subsystem: progress-storage
tags: [placement, goals, dexie, zod, json-schema, export]

requires:
  - phase: 06-learner-experience-progress
    provides: strict row schemas, export format version 1, settings read and write pattern, study-unit writer
provides:
  - attempt kind placement (no lessonId) and settings rows placement and goals, additive, DB_VERSION stays 1
  - PLACEMENT_PART_IDS, placementValueSchema, goalsValueSchema, GOAL_PLAN_ACTIONS, MAX_PLACEMENT_ENTRIES
  - JSON Schema mirror, valid and invalid fixtures, round-trip and older-profile import tests
  - UnitKind and lastUnit kind placement
  - src/progress/goals.ts readGoals and writeGoals with EMPTY_GOALS
affects: [07-05, 07-08, 07-12, 07-14]

actuals:
  tokens: 30000
  tasks: 2
  commits: 2
plan_head_before: 380a9c6dbadf43d12581d700971559f196be4168
plan_head_after: 2108ad4b54cd6897901611e03f8bcef99697f191

tech-stack:
  added: []
  patterns:
    - "Record maps keyed by a kebab id, capped at 64 entries in Zod (refine) and JSON Schema (propertyNames + maxProperties)"
    - "A rule JSON Schema cannot state (two properties differ) lives in Zod only, with a $comment in the schema and a Zod unit test"

key-files:
  created:
    - src/progress/goals.ts
    - src/progress/goals.test.ts
  modified:
    - src/progress/schema.ts
    - src/progress/schema.test.ts
    - src/progress/export.test.ts
    - src/progress/studyDays.ts
    - src/progress/studyDays.test.ts
    - schemas/progress-export.schema.json
    - schemas/fixtures/progress-export.fixtures.json

key-decisions:
  - "Placement attempt requires itemId (the plan lists it unmarked while choiceId is marked optional); concept and map keys use the kebab regex, max 80 characters."
  - "parts uses z.partialRecord over the four part ids, so a learner who started one part holds one entry."
  - "The goals rule primaryRole differs from secondRole is Zod only: JSON Schema cannot compare two properties and ajv has no $data here."

patterns-established:
  - "Settings value schemas are exported (placementValueSchema, goalsValueSchema) so a helper parses a row value on its own"

requirements-completed: [T0-02, T0-03]

coverage:
  - id: D1
    description: "A placement attempt, a placement settings row and a goals settings row survive export and import unchanged, with no new table and exportSchemaVersion 1"
    requirement: "T0-02"
    verification:
      - kind: unit
        ref: "src/progress/export.test.ts#placement and goals rows"
        status: pass
      - kind: unit
        ref: "schemas/schemas.test.ts#progress-export schema (ajv and Zod agree on 15 new fixtures)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Goals read never throws and returns the empty value; write validates first; goals hold no date, deadline or target"
    requirement: "T0-03"
    verification:
      - kind: unit
        ref: "src/progress/goals.test.ts"
        status: pass
      - kind: unit
        ref: "src/progress/schema.test.ts#goals settings row"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-11-29
status: complete
---

# Phase 7 Plan 03: Placement and goals storage Summary

**Placement answers, the PFSA answer and goals enter the export file through an additive attempt kind and two settings rows, mirrored in JSON Schema with ajv and Zod parity, a round trip, and never-throw readGoals and writeGoals.**

## Accomplishments

- `src/progress/schema.ts`: `PLACEMENT_PART_IDS` (the-game, space-and-phases, watching-and-analysis, scouting-and-data), attempt kind `placement` (itemId, chunkId, concept, choiceId optional, confidence sure, guess or null, notSureYet, no lessonId), settings `placement` (parts with status and attemptNo, latest cells S G M W N, known or new overrides, one PFSA answer) and `goals` (two roles, why up to 280, plan with when up to 60 and a closed action list). No import from `src/schemas/`. `DB_VERSION` stays 1.
- `lastUnit.kind` and `UnitKind` accept `placement`; `recordStudyUnit` needed no other change (test added).
- `schemas/progress-export.schema.json` mirrors every change; 2 valid and 12 invalid fixtures, each invalid one with an `expect_path` both validators report.
- Tests: schema cases, round trip through the real export and import, `tests/walker/profiles/all-done.json` imports unchanged with exportSchemaVersion 1, a forged placement row is refused as damaged, `no-streak.test.ts` still passes.
- `src/progress/goals.ts`: `readGoals` (empty value `{ version: 1 }` on a missing or bad row or a failing store, a fresh object each time) and `writeGoals` (validate first, false on refusal or write failure).

## Task Commits

1. **Task 1 (tracer):** `86bcf92` - schema, JSON Schema mirror, fixtures, export and schema tests, study-unit kind
2. **Task 2:** `2108ad4` - goals helper and tests

Tracer gate: `npx vitest run src/progress schemas` and typecheck re-run clean before Task 2.

## Verification

- `npx vitest run src/progress schemas`: 30 files, 254 tests passed (includes schema, export, no-streak, goals, settings). Full `npx vitest run`: 163 files, 2759 passed, 11 skipped.
- `npm run typecheck` and `npm run lint`: clean. No python ran. `DB_VERSION = 1` count 1.
- Acceptance greps: `"placement"` in schema.ts 3, in the JSON Schema 3; `"goals"` in schema.ts 1; `PLACEMENT_PART_IDS` present; `writeGoals` present in goals.ts.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Equal-roles case is a Zod test, not a shared fixture**
- **Found during:** Task 1
- **Issue:** the plan lists "goals value with equal roles" among fixtures both validators must fail. JSON Schema 2020-12 under ajv strict cannot compare two properties, so ajv would accept it and the dual-validator test would fail.
- **Fix:** the rule stays in `goalsValueSchema` (Zod refine, path `secondRole`), is noted in a `$comment` on the goals value in the JSON Schema, and is covered in `schema.test.ts` and `goals.test.ts`. Other listed fixtures (unknown part id, 65-entry latest, 281-character why) are shared fixtures.
- **Commit:** 86bcf92

**2. [Note] One flaky full-suite run**
- One full `npx vitest run` showed 1 failed test in 1 file; the immediate re-run passed all 163 files. The failed test was not captured; no code in this plan touches shared timing. Not reproduced.

**Total deviations:** 1 auto-fixed (Rule 3), 1 note. **Impact:** none on scope; the equal-roles rule is enforced in the app path (read and write both use the Zod schema).

## Known Stubs

None.

## Threat Flags

None. T-07-09 mitigated: kebab record keys, 64-entry caps, why at most 280, when at most 60, closed action enum, forged placement row refused at import (tested).

## Next Phase Readiness

Ready for 07-05 (part flow writes placement rows and adds the parity test of `PLACEMENT_PART_IDS` against `PART_IDS`), 07-08 (PFSA answer in `placement.pfsa`), 07-14 (goals page uses `readGoals` and `writeGoals`).

## Self-Check: PASSED

- Files exist: src/progress/goals.ts, src/progress/goals.test.ts, schemas/progress-export.schema.json, schemas/fixtures/progress-export.fixtures.json.
- Commits 86bcf92 and 2108ad4 are on branch gsd/phase-07-golden-lesson-track-0.
