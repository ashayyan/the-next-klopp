---
phase: 08-track-1-watch-gym-level-1
plan: "07"
subsystem: watch-gym-data-model
tags: [watch-gym, schema, zod, validator, attempts, fixtures, wg-04]
status: complete

requires:
  - phase: 05-first-interactions
    provides: "content validator (rules, runOnce, invalid-fixture runner), dual-validator schema test"
  - phase: 06-tracks-and-progress
    provides: "attemptRowSchema with the watch-gym kind (no change needed)"
provides:
  - "schemas/watch-gym.schema.json + src/schemas/watchGym.ts: one mission shape for Levels 1-5 (tap-point, pick-player, pick-zone, choice), parity-tested"
  - "toAttemptRow / ownClipAttemptRow (src/watch-gym/attempt.ts): every answer kind stored as an existing watch-gym attempts row"
  - "watch-gym validator rule with the Level 1 limits, fallback, scene, league, own-clip, unique-id and registry-source checks"
  - "loadMissions / loadMissionFile / parseMission in context.ts; RuleContext.missions and RuleContext.catalogScenes"
  - "three Level 1 fixture missions on the published Sané scene (zone, tap, player)"
affects: [08-08, 08-11, 08-32, watch-gym-player, watch-gym-list]

actuals:
  tokens: 27000
  tasks: 3
  commits: 3
plan_head_before: 5bfa02b2b0b4e8d21103f607c41a4ff84b740f48
plan_head_after: f96b18f7688ca9249265eda758719aa40cd35ec2

tech-stack:
  added: []
  patterns:
    - "Level limits are validator rules over the raw JSON, so a missing fallback is named, not a schema failure; a schema-broken file is reported once"
    - "A content-kind input on RuleContext (missions) plus the per-scene facts a rule needs (catalogScenes), both built by loadSharedInputs"

key-files:
  created:
    - schemas/watch-gym.schema.json
    - src/schemas/watchGym.ts
    - schemas/fixtures/watch-gym.fixtures.json
    - src/watch-gym/attempt.ts
    - src/watch-gym/attempt.test.ts
    - src/watch-gym/ids.ts
    - scripts/lib/content/rules/watch-gym.ts
    - scripts/lib/content/rules/watch-gym.test.ts
    - content/_fixtures/watch-gym/level-1/fx-wg-zone/mission.json
    - content/_fixtures/watch-gym/level-1/fx-wg-tap/mission.json
    - content/_fixtures/watch-gym/level-1/fx-wg-player/mission.json
    - content/_fixtures/invalid/watch-gym--level-1/ (lesson.json, lesson.mdx, mission.json, expected.txt)
  modified:
    - src/schemas/contracts.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/suitable.ts
    - scripts/lib/content/rules.test.ts
    - scripts/lib/content/rules/lock-in.test.ts

key-decisions:
  - "Reconstruction `scene` is the catalog scene id (wyscout-2499754-sane-goal); the file path comes from the catalog entry"
  - "The Level 1 dataset limit (wyscout or dfl) applies at Level 1 only; league wording applies at every level"
  - "OWN_CLIP_ID lives in src/watch-gym/ids.ts (no imports) so the pure attempt module never pulls in zod"
  - "toAttemptRow takes the instant and elapsed ms as a fourth argument, because the module is pure and attemptShared needs both"

requirements-completed: []

coverage:
  - id: D1
    description: "the schema pair describes one mission shape for Levels 1-5 and ajv and Zod agree on 4 valid and 12 invalid fixtures (incl. a Level 3 sequence with a choice question)"
    requirement: WG-04
    verification:
      - kind: unit
        ref: "npm run validate:schemas (watch-gym schema: 19 cases)"
        status: pass
    human_judgment: false
  - id: D2
    description: "every answer kind (tap-point, pick-zone, pick-player, choice, shown, own-clip) maps to an attempts row that attemptRowSchema.parse accepts, with src/progress/schema.ts unchanged"
    requirement: WG-04
    verification:
      - kind: unit
        ref: "src/watch-gym/attempt.test.ts (9 tests); git diff HEAD -- src/progress/schema.ts is empty"
        status: pass
    human_judgment: false
  - id: D3
    description: "each Level 1 limit fails with the UI-SPEC terminal copy, including the exact no-fallback line; Level 3 passes the same rule"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules/watch-gym.test.ts (24 tests), rules.test.ts watch-gym--level-1"
        status: pass
    human_judgment: false
  - id: D4
    description: "npm run validate checks the three Level 1 fixture missions on every run and reports nothing"
    requirement: WG-02
    verification:
      - kind: unit
        ref: "node scripts/validate-content.ts: 6 lessons checked, no problems"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 07: Watch Gym data model and Level 1 rules Summary

**One Watch Gym mission schema (JSON Schema 2020-12 plus a Zod mirror) holds Levels 1-5, Level 1 limits are checked by a `watch-gym` validator rule over the published Sané scene, and every answer kind maps to an existing `watch-gym` attempt row with no change to the progress schema.**

## Performance

- **Tasks:** 3 (1 tracer, 1 TDD, 1 auto). **Commits:** 3 task commits plus this SUMMARY commit.
- **Files:** 13 created and 6 modified outside the invalid-fixture folder.

## Accomplishments

- Schema pair: `schemaVersion 1`, level 1-5, five formats, `answer` union on `kind` (`tap-point`, `pick-player`, `pick-zone` cells `c<col>-r<row>`, `choice`), required `fallback`, optional `blocks`, `noteTemplate`, `media.local`. 19 parity cases pass.
- Rule `watch-gym` (`runOnce`, reads raw JSON): Level 1 needs one question asked before play, a 10-30 s window inside the scene duration, format clip, answer kind tap-point, pick-zone or pick-player, question at most 20 words, watch items at most 10 words (1-3), reveal at most 40 words, title at most 60 characters, wyscout or dfl data, tap tolerance at least 3 m. Every level: fallback present, scene in the catalog, no PL wording on non-PL data, id not `own-clip`, unique mission and question ids, `pick-player` entity in the scene and `at` inside the window, sources in the registry. `source-suitable` now also reads mission sources (ADR 0019).
- `toAttemptRow` / `ownClipAttemptRow`: clipId = mission id, itemId = question id, tap + errorM for tap-point, `choiceId` for zone, player and choice, "shown" with neither, own-clip ungraded. A mismatched outcome kind throws `RangeError`.
- Fixtures: `fx-wg-zone` (window 0-12, pick-zone), `fx-wg-tap` (8.5-18.97, tap-point 4 m), `fx-wg-player` (6-18.97, pick-player `mendy` at 18 s). All facts come from the scene's City events; no Liverpool or off-ball question.

## Task Commits

1. Task 1 (tracer): `f15b07f` schema pair, loader, rule, invalid fixture
2. Task 2: `f8c1b1a` attempt mapping and its test
3. Task 3: `f96b18f` rule unit tests

Tracer gate (auto mode): `npm run validate:schemas` and `node scripts/validate-content.ts` passed before Task 2. Tracer verified end-to-end, expanded.

## Verification

- `npm run validate:schemas`: 254 pass. `node scripts/validate-content.ts`: no problems.
- `npx vitest run src/schemas src/watch-gym scripts/lib/content`: 27 files, 437 tests pass.
- `npm run typecheck` exit 0. `npx biome check .` clean (875 files).
- `git diff HEAD -- src/progress/schema.ts` empty (D-25 guard).
- Acceptance: `schemas/watch-gym.schema.json` present; `grep -c watch-gym rules/index.ts` = 3; `grep -c loadMissions context.ts` = 2; `ls content/_fixtures/watch-gym/level-1 | wc -l` = 3; `grep -c "has no reconstruction fallback" watch-gym.test.ts` = 1; `grep -c attemptRowSchema attempt.test.ts` = 10.
- No server started. No budget script run (no shell code touched; `src/watch-gym/*` is not imported by the shell yet).

## Deviations from Plan

**1. [Rule 3] Invalid fixture folder is `watch-gym--level-1`, not `watch-gym-level-1`**
- `rules.test.ts` maps a folder to its rule by the text before `--`, and requires one folder per rule id. A single `watch-gym` rule therefore needs `watch-gym--<case>`. The folder also needs a `lesson.json` and `lesson.mdx` (the runner loads lessons), copied from `activities--route`.

**2. [Rule 3] Generic runner edited**
- `scripts/lib/content/rules.test.ts` now loads an optional `mission.json` from each invalid folder (and gives other folders no missions), like `activities.json`. `scripts/lib/content/rules/lock-in.test.ts` listed every folder of `content/_fixtures/` as a lesson; it now lists only folders with `lesson.json`, since `content/_fixtures/watch-gym/` holds missions.
- `rules/suitable.ts` also reads mission sources (the plan said to reuse `source-suitable`).

**3. Commit grouping**
- The invalid fixture and runner edit landed in Task 1 (the folder-per-rule test fails without them). `fx-wg-tap` and `fx-wg-player` landed in Task 2 because `attempt.test.ts` reads them; Task 3 holds the rule unit tests.
- `schemas/schemas.test.ts` needed no edit: it discovers `schemas/*.schema.json` by itself, so adding `"watch-gym"` to `contractSchemas` and the fixtures file is enough.

**4. Judgement calls**
- The dataset limit (wyscout or dfl) is Level 1 only, so a later local-only StatsBomb mission is not refused by this rule; T-08-13 holds for everything this phase ships. League wording, fallback, scene and own-clip checks run at every level.
- Rule messages not covered by the UI-SPEC table (own-clip, shared id, source id, pick-player entity and frame, league) are plain-language lines in the same voice.

**Total deviations:** 4, none changing a gate or threshold.

## Issues Encountered

None beyond the lock-in fixture listing, fixed as deviation 2.

## Known Stubs

None.

## Threat Flags

None. T-08-13 (dataset), T-08-14 (strict schema, unique ids, one schema-broken report), T-08-15 (league wording) and T-08-16 (`source-suitable` over mission sources) are mitigated and tested. T-08-SC: no install.

## Open points for later plans

- 08-32 proves Levels 2-5 and `nextClip`; `loadMissions` scans only `level-1` folders so far.
- `pick-zone` panels and `pick-player` frozen frames (08-11) read `cells`, `zoneName`, `attack` and `at` as defined here. The validator checks `at` against the window and the entity against the scene.
- The verification record (`verification.json`, `watch-gym-verified` rule) is a later plan's work.

## Self-Check: PASSED

- Files found: all created files above exist.
- Commits found on the branch: `f15b07f`, `f8c1b1a`, `f96b18f`; measured `commits: 3` from the plan ledger (`plan_head_before` 5bfa02b).
