---
phase: 08-track-1-watch-gym-level-1
plan: "32"
subsystem: watch-gym-data-model
tags: [watch-gym, fixtures, attempts, next-clip, wg-04, wg-03]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-07 mission schema, toAttemptRow, attemptRowSchema watch-gym kind"
provides:
  - "Four flat fixture missions for Levels 2-5 (sequence, condensed, half, full) that parse with the one mission schema"
  - "WG-04 test: every question of every fixture, graded and shown, maps through toAttemptRow to a row attemptRowSchema accepts"
  - "nextClip(order, lastPlayed): the one pure 'next clip' rule (D-36)"
affects: [08-11, 08-13, 08-31]

actuals:
  tokens: 18000
  tasks: 2
  commits: 3
plan_head_before: 5dbfaa043d3c84ff1107a20b07e5dbe88bb494dd
plan_head_after: db83b3200614b84bde260c594252dea573e2daf5

tech-stack:
  added: []
  patterns:
    - "Later-level fixtures are flat files beside, not inside, level-1/, so the mission loader and the build never see them"

key-files:
  created:
    - content/_fixtures/watch-gym/l2-sequence.json
    - content/_fixtures/watch-gym/l3-condensed.json
    - content/_fixtures/watch-gym/l4-half.json
    - content/_fixtures/watch-gym/l5-full.json
    - src/schemas/watchGym.test.ts
    - src/watch-gym/select.ts
    - src/watch-gym/select.test.ts
  modified: []

key-decisions:
  - "Fixture facts reuse only events of the published Sané scene (Stones to Walker, Walker to Mangala, Mendy's last pass, Sané's shot) so no fixture states an invented football fact; Levels 4 and 5 carry a placeholder local clip and the scene as fallback"
  - "nextClip breaks a played-at tie by curriculum order and ignores played ids outside the order"

requirements-completed: []

coverage:
  - id: D1
    description: "Level 2-5 fixture missions validate against the one Watch Gym schema with no schema change, and their answers store as attempts rows"
    requirement: WG-04
    verification:
      - kind: unit
        ref: "src/schemas/watchGym.test.ts (18 tests; 4 fixture cases)"
        status: pass
    human_judgment: false
  - id: D2
    description: "nextClip returns the first unplayed mission, else the least recently played, else null"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/watch-gym/select.test.ts (7 tests)"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 32: Levels 2-5 fixtures and nextClip Summary

**Four test-only fixture missions for Watch Gym Levels 2-5 parse with the 08-07 schema and store every answer kind as an existing `watch-gym` attempts row, plus the pure `nextClip` selector with one tested rule.**

## Performance

- **Tasks:** 2 (1 tracer, 1 TDD). **Commits:** 3 task commits plus this SUMMARY commit.
- **Files:** 7 created, 0 modified.

## Accomplishments

- Fixtures: `l2-sequence` (one player to watch, pick-zone and pick-player), `l3-condensed` (3-item watch card, two pause-and-predict questions at 4.5 s and 14 s: choice and tap-point), `l4-half` (three 900 s blocks, choice, pick-zone, pick-player), `l5-full` (note template, choice). Together they use all four answer kinds.
- `src/schemas/watchGym.test.ts`: per fixture it parses with `missionSchema`, maps every question graded and shown through `toAttemptRow`, and checks `attemptRowSchema.parse`. It also checks the level shapes and that `loadMissions` never returns the flat files (T-08-75).
- `nextClip`: first id with no `lastPlayed` entry, else oldest ISO instant (tie keeps curriculum order), else `null`.

## Task Commits

1. Task 1 (tracer): `29aaa96` fixtures and WG-04 test
2. Task 2 RED: `99ce579` nextClip tests (failed: module missing)
3. Task 2 GREEN: `db83b32` nextClip

Tracer gate (auto mode): re-ran `<verify>` end to end, passed, then expanded.

## Verification

- `npx vitest run src/schemas/watchGym.test.ts src/watch-gym/select.test.ts`: 2 files, 25 tests pass.
- `ls content/_fixtures/watch-gym/l*.json | wc -l` = 4; `grep -c attemptRowSchema src/schemas/watchGym.test.ts` = 5; `grep -c "export function nextClip" src/watch-gym/select.ts` = 1.
- `git diff HEAD~3 -- src/schemas/watchGym.ts src/progress/schema.ts` empty (D-24 guard).
- `npm run typecheck` exit 0. `npx biome check` clean. `node scripts/validate-content.ts`: 6 lessons, no problems (fixtures not loaded).
- No server started, no install, no budget script run (no shell code touched).

## Deviations from Plan

None - plan executed exactly as written. (Task 1 passed on first run because the schema already existed from 08-07; the fixtures and test were written together as a tracer, with no RED step required by the plan for that task.)

## Issues Encountered

None.

## Known Stubs

None. Level 4 and 5 fixtures carry a placeholder `media.local` match name and date; they are test-only and never shipped.

## Threat Flags

None. T-08-75 mitigated: flat files outside `level-1/`, tested via `loadMissions`. T-08-SC: no install.

## Self-Check: PASSED

- Files found: all seven created files exist.
- Commits found on the branch: `29aaa96`, `99ce579`, `db83b32`; measured `commits: 3` from the plan ledger.
