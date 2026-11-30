---
phase: 08-track-1-watch-gym-level-1
plan: "15"
subsystem: watch-gym-content-trust
tags: [watch-gym, missions, verification, content-hash, frozen-ids, validator, wg-01, wg-02]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-07 mission schema, loaders and the watch-gym rule; 08-11 pick-zone and pick-player answers and the watch-gym-clip interaction"
provides:
  - "Three draft Level 1 missions on the published Sané scene: wg1-city-liverpool-flank (pick-zone), wg1-city-liverpool-shot-spot (tap-point), wg1-city-liverpool-scorer (pick-player)"
  - "Content-hash kind watch-gym and verify-content worksheet/record for watch-gym/<id> (record at content/watch-gym/level-1/<id>/verification.json)"
  - "Rule watch-gym-verified (current record, separate verifier, Opus, every claim supported) and rule watch-gym-clip (a clip step names a Level 1 mission; a shipped lesson a shipped one)"
  - "Frozen lock section missions (mission id and question ids of shipped missions), guarded by check-frozen"
affects: [08-19, 08-20, 08-21, 08-23, 08-26, 08-28]

actuals:
  tokens: 20000
  tasks: 3
  commits: 4
plan_head_before: 1053bc02b6c7e9e971f266679f8aaddf9a5a2f9f
plan_head_after: 4785049d6ec41d177340afc66b0ffa5491a08d48

tech-stack:
  added: []
  patterns:
    - "A mission is a checked content file of its own: kind watch-gym/<id>, one record beside it, claims from missionClaims"
    - "A frozen section keyed by an id with a list of child ids (missions: id to question ids), regenerated from shipped files and kept once frozen"

key-files:
  created:
    - content/watch-gym/level-1/wg1-city-liverpool-flank/mission.json
    - content/watch-gym/level-1/wg1-city-liverpool-shot-spot/mission.json
    - content/watch-gym/level-1/wg1-city-liverpool-scorer/mission.json
    - content/_fixtures/invalid/watch-gym-verified/ (lesson.json, lesson.mdx, mission.json, expected.txt)
    - content/_fixtures/invalid/watch-gym-clip/ (lesson.json, lesson.mdx, expected.txt)
  modified:
    - scripts/lib/content/contentHash.ts
    - scripts/lib/content/contentClaims.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/watch-gym.ts
    - scripts/content/verify-content.ts
    - scripts/content/freeze.ts
    - scripts/check-frozen.ts
    - src/schemas/contentVerification.ts
    - schemas/content-verification.schema.json
    - schemas/fixtures/content-verification.fixtures.json

key-decisions:
  - "Windows end on scene keyframes: flank [0, 11.48] (11.5 s), shot-spot [7.66, 18.97] (11.3 s), scorer [5.28, 18.97] (13.7 s); the plan allowed a one-frame shift"
  - "The shot-spot question asks for the penalty-area spot with a 4 m key, because the shot start (99.5, 24.84) is the goal-area corner; the reveal says only inside the penalty area and 5.5 m from the goal line, never an exact line (Pitfall 7)"
  - "The flank mission asks the lane when De Bruyne receives (y 23.62, left of centre, 6.6 m from the nearest lane line) instead of a whole-move flank claim, so the answer is one checkable event"
  - "media.local on shot-spot only (Manchester City 5-0 Liverpool, 2017-09-09, minute 76): the minute is the scene clock (period 2, offset 1852.91 s, shot at 18.37 s gives 76:11), the match and date are the scene label"
  - "Claim ids of a mission: match-facts, watch-items/<n>, <questionId>/question, <questionId>/reveal; the record file field now accepts a mission path (additive schema change)"
  - "Frozen missions section is a map of mission id to question ids; the shipped-mission-not-in-lock and removed-id checks mirror the placement and role cards sections"
  - "watch-gym-clip is a separate rule id from watch-gym-verified so each has its own invalid fixture folder (the generic fixture test needs one per rule)"

requirements-completed: [WG-01, WG-02]

coverage:
  - id: D1
    description: "three draft Level 1 missions (pick-zone, tap-point, pick-player) cut as windows of wyscout-2499754-sane-goal, every claim a City event of the scene, passing the watch-gym rule and validate"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "node scripts/validate-content.ts (8 lessons checked, no problems); scripts/lib/content/rules/watch-gym.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "verify-content worksheet and record for watch-gym/<id>: claims listed, record beside the mission, verifier equal to author and non-Opus refused"
    requirement: WG-02
    verification:
      - kind: unit
        ref: "scripts/content/verify-content.test.ts (watch-gym missions, 6 tests); scripts/lib/content/contentHash.test.ts"
        status: pass
      - kind: command
        ref: "node scripts/content/verify-content.ts --worksheet watch-gym/wg1-city-liverpool-shot-spot (5 claims)"
        status: pass
    human_judgment: false
  - id: D3
    description: "watch-gym-verified and watch-gym-clip rules with invalid fixtures; a shippable or shipped mission without a current separate-verifier Opus record cannot validate"
    requirement: WG-02
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules/watch-gym.test.ts (14 new cases); scripts/lib/content/rules.test.ts (watch-gym-verified, watch-gym-clip fixtures)"
        status: pass
    human_judgment: false
  - id: D4
    description: "frozen lock gains a missions section; check-frozen refuses a removed mission id or question id"
    requirement: WG-02
    verification:
      - kind: unit
        ref: "scripts/check-frozen.test.ts (mission ids, CLI with mission ids); scripts/content/freeze.test.ts"
        status: pass
      - kind: command
        ref: "node scripts/content/freeze.ts --check"
        status: pass
    human_judgment: false
  - id: D5
    description: "the facts the missions state are true of the scene, and the reveal and watch-item wording reads well to a learner"
    requirement: WG-01
    verification: []
    human_judgment: true
    rationale: "The separate Opus verifier checks every claim in 08-21; the wording and difficulty are judged when the learner plays the clips"
---

# Phase 8 Plan 15: Level 1 missions and the mission trust path Summary

**Three draft Level 1 missions on the published Sané scene (lane, shot spot, shooter), each with a content hash, a worksheet for a separate Opus verifier, a `watch-gym-verified` gate and frozen mission and question ids.**

## Performance

- **Tasks:** 3 (1 tracer, 1 auto, 1 TDD). **Commits:** 4 plus this SUMMARY commit.
- **Files:** 26 changed (3 missions, 2 invalid fixtures, validator, verifier, freeze, schema pair).

## Accomplishments

- **Missions** (all `draft`, author `gsd-executor/08-15`, dataset wyscout, league Premier League, fallback equal to the reconstruction, Wyscout CC BY credit):
  - `wg1-city-liverpool-flank`: `pick-zone`, window 0 to 11.48 s, "Which lane is the ball in when De Bruyne receives it from Mangala?", answer the six `r1` cells (left of centre). Concepts `one-question-clips`, `answer-on-the-pitch-panel`.
  - `wg1-city-liverpool-shot-spot`: `tap-point` (99.5, 24.84), tolerance 4 m, window 7.66 to 18.97 s, chapter `the-pitch`, concept `pitch-areas`, `media.local` with match, date and minute 76.
  - `wg1-city-liverpool-scorer`: `pick-player` Sané at 18.37 s, window 5.28 to 18.97 s, chapter `the-match-and-its-officials`, concept `scoring-a-goal`.
  - Every prompt, item and reveal states only what the scene's City events hold (no off-ball or Liverpool fact); sources are `src-wyscout-public-dataset` and `src-nature-pappalardo-wyscout-events`.
- **Record kind:** `contentFileSha256("watch-gym", mission)` ignores `status`. `verify-content.ts --worksheet watch-gym/<id>` writes `test-results/verify/watch-gym/<id>.worksheet.json` (5 claims per mission: match facts, one per watch item, question with its answer key, reveal). `--record watch-gym/<id>` writes `content/watch-gym/level-1/<id>/verification.json` with the same refusals and `read` handling as the other content files. The mission id is checked as kebab, so a path trick exits 2.
- **Gate:** `watch-gym-verified` reports no record (the UI-SPEC line), a stale hash (any edit but `status`), a verifier who is the author or shares the role, a non-Opus model, a record for another file, unverified and stale claims, unsupported or not-read claims and binding, excerpt and time problems. `watch-gym-clip` reports a clip step naming an unknown or non-Level-1 mission and a shipped lesson naming a mission that is not shipped.
- **Freeze:** `content/frozen.lock.json` gets an optional `missions` map (mission id to question ids) for shipped missions, kept once frozen (ADR 0018). `check-frozen` compares base lock to head lock, head lock to the head mission files (listed through git, fixtures never counted) and reports a shipped mission missing from the lock.

## Task Commits

1. Task 1 (tracer): `24213f9` shot-spot mission, hash kind, worksheet and record, record schema accepts a mission path
2. Task 2: `cc53f2d` flank and scorer missions
3. Task 3 RED: `2ec4cee` rule tests
4. Task 3 GREEN: `4785049` rules, fixtures, missions freeze section

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] MissionInput needs the verification record, so `rules/index.ts` and `context.ts` changed**
- **Found during:** Task 3
- **Issue:** The plan said not to edit `rules/index.ts` or `context.ts` and to use `loadVerification`. That loader reads a lesson folder's record by the lesson schema, and a mission rule has no repo root, so the rule could not read `verification.json` beside a mission.
- **Fix:** `MissionInput` gains an optional `verification` (the same shape as placement), `parseMission` takes the record text as a fourth optional argument and `loadMissionFile` reads the record beside the mission. Existing callers and tests that build a mission by hand are unchanged (the field is optional and read as none).
- **Files modified:** `scripts/lib/content/rules/index.ts`, `scripts/lib/content/context.ts`
- **Commit:** `4785049`

**2. [Rule 3 - Blocking] The record schema's `file` enum could not name a mission**
- **Found during:** Task 1
- **Issue:** `contentVerificationSchema.file` allowed three fixed paths, so a mission record failed its own schema.
- **Fix:** `file` accepts those three or a path matching `content/watch-gym/level-<1-5>/<kebab id>/mission.json` (Zod and JSON Schema, one valid and one invalid parity fixture). Additive, as the frozen schema allows.
- **Files modified:** `src/schemas/contentVerification.ts`, `schemas/content-verification.schema.json`, `schemas/fixtures/content-verification.fixtures.json`
- **Commit:** `24213f9`

**3. [Rule 2 - Missing critical] Second rule needs its own fixture folder**
- **Found during:** Task 3
- **Issue:** The generic fixture test requires a folder for every rule id, and the lesson-to-mission check is a second rule.
- **Fix:** Added `content/_fixtures/invalid/watch-gym-clip` beside the planned `watch-gym-verified`.
- **Commit:** `4785049`

**4. [Test update] Real-tree mission list**
- `watch-gym.test.ts` "prints nothing for the real tree" listed only the three fixtures; it now lists the three real missions first (commit `cc53f2d`).

**Total deviations:** 4 (2 blocking fixes, 1 missing-critical, 1 test update). **Impact:** none on scope; all additive.

## Verification

- `npx vitest run scripts schemas`: 73 files, 1857 passed, 11 skipped.
- `node scripts/validate-content.ts`: 8 lessons checked, no problems. `node scripts/content/freeze.ts --check`: current. `npx tsc --noEmit` and `npx biome check` clean.
- `npm run build:vercel`: only the known `pitch-areas` and `pitch-markings` content-leak lines; no wg1 id leaked (drafts are not in the study build).
- Acceptance greps: `watch-gym` in `contentHash.ts` (2), `missions` in `freeze.ts` (6), `watch-gym-verified` in `watch-gym.ts` (2), three mission folders, one `"status": "draft"` in the scorer mission.

## Open for the next plans

- 08-21 (Opus verifier) runs `--worksheet` and `--record` for the three missions. The shot-spot `media.local` minute (76) and date come from the scene label and clock, not a second source; the verifier should confirm them against the dataset's match table.
- The window ends are keyframe-aligned (11.48, 18.97); tests that hard-code `[0, 12]` or `[8.5, 18.97]` exist only for the fixtures, which are unchanged.
- No stubs, no threat flags. No `verification.json` was written (author plan).

## Self-Check: PASSED

- Files: the three `mission.json`, both invalid fixture folders, and the changed scripts exist.
- Commits `24213f9`, `cc53f2d`, `2ec4cee`, `4785049` are ancestors of HEAD.
