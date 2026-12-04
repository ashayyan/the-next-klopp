---
phase: 08-track-1-watch-gym-level-1
plan: "03"
subsystem: pipeline
tags: [wyscout, recipe, moments, kloppy, pytest-in-ci, watch-gym]
status: complete

requires:
  - phase: 03-open-data-pipeline
    provides: "wyscout-goal recipe, Scene v1 model, versioned writer, publish and catalog, synthetic Wyscout test data"
provides:
  - "wyscout-moments recipe: one Scene per committed moment, resolved from checkable facts at run time"
  - "pipeline/clips/moments.json: 14 watch-gym and 5 lesson moments over six Premier League 2017/18 matches"
  - "Recipe.build_many and Recipe.resolve_extract_ids: additive many-scene path; run-all and recipe write all scenes as one immutable version"
  - "write_scenes_version in manifest.py (one manifest for several scenes)"
  - "pipeline/tests/test_recipe_wyscout_moments.py: synthetic-data tests run by the CI pipeline job"
  - "Node wiring tests for moments.json and the registry entry"
affects: [08-30 data checkpoint, every Watch Gym Level 1 mission plan, lesson do-steps that use a real PL moment]

actuals:
  tokens: 15800
  tasks: 3
  commits: 3
plan_head_before: 9f43982b99824c0e71f5b00a20b32c0c5061d1bf
plan_head_after: 7bb739c5e3379e92784ddf603282442ac6c23699

tech-stack:
  added: []
  patterns:
    - "Moments are anchored by facts a person can check (home, away, date, period, minute, kind); the recipe resolves event ids at run time and fails loudly, naming every unresolved moment in one error"
    - "Restart and shot kinds are matched on the raw Wyscout record (event id, sub-event id as int or text, tags, centre-spot and penalty-area bounds), never on kloppy classes"
    - "Many-scene recipes are additive: Recipe.build_many defaults to None, so wyscout-goal and statsbomb-shot keep their path and their bytes"

key-files:
  created:
    - pipeline/clips/moments.json
    - pipeline/src/klopp_pipeline/recipes/wyscout_moments.py
    - pipeline/tests/test_recipe_wyscout_moments.py
  modified:
    - pipeline/src/klopp_pipeline/recipes/__init__.py
    - pipeline/src/klopp_pipeline/cli.py
    - pipeline/src/klopp_pipeline/manifest.py
    - pipeline/tests/synthetic.py
    - scripts/pipeline-wiring.test.ts

key-decisions:
  - "Minute is whole minutes elapsed on the match clock (second half starts at 45), so a goal shown as 77' is minute 76; spanMin widens the search so a one-minute convention gap cannot fail a goal moment"
  - "occurrence (1-based, earliest first) is an explicit opt-in to pick among several fitting events; without it two fitting events are an error, as the plan requires"
  - "Restart and shot moments with no public minute are anchored as the first (or nth) such event of a half, which is checkable and cannot miss"
  - "A moment's kind stays in moments.json and in lesson text; the Scene schema gets no restart field (08-RESEARCH Open Question 2)"

requirements-completed: [WG-01]

coverage:
  - id: D1
    description: "Recipe resolves a moment to exactly one Wyscout event, errors name the moment on zero or two matches, and builds a credited Scene with duration equal to the window"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "pipeline/tests/test_recipe_wyscout_moments.py (runs in the CI pipeline job at the phase PR; not run by agents)"
        status: not-run
    human_judgment: true
    rationale: "Python is never run by agents. The proof is the CI pipeline job at the phase PR (a merge condition with a fix loop, 08-29) or the learner's optional npm run pipeline:test."
  - id: D2
    description: "moments.json lists 14 watch-gym and 5 lesson moments with valid enums, unique kebab ids and 10 to 30 s watch-gym windows"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "scripts/pipeline-wiring.test.ts#WG-01 (12 tests pass)"
        status: pass
      - kind: command
        ref: "node -e moments filter (watch-gym>=12, lesson>=4, unique ids) exit 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "One learner run writes every moment as its own scene in one new immutable version; the published version v1-809b8aff1fda is untouched"
    requirement: WG-01
    verification:
      - kind: command
        ref: "git diff --quiet HEAD -- public/data/wyscout/v1-809b8aff1fda (exit 0)"
        status: pass
      - kind: unit
        ref: "test_run_all_writes_every_scene_of_a_many_scene_recipe_as_one_version (CI)"
        status: not-run
    human_judgment: true
    rationale: "Real resolution of the 19 moments against the 2017/18 events happens only in the learner's data run at plan 08-30; the facts in moments.json were written from public match records, not read from the raw files."
  - id: D4
    description: "Registry entry, CI wiring and lint"
    requirement: WG-01
    verification:
      - kind: command
        ref: "npx vitest run scripts/pipeline-wiring.test.ts (12 passed); npm run lint exit 0"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 03: wyscout-moments recipe Summary

**A `wyscout-moments` pipeline recipe that turns 19 committed moments of Premier League 2017/18 (14 Watch Gym clips, 5 lesson do-steps) into one credited event Scene each, resolved at run time from checkable match facts and written as one new immutable Wyscout version.**

## Performance

- **Start:** 2026-11-30T10:56Z (approx), **End:** 2026-11-30T11:25Z
- **Tasks:** 3 (1 tracer, 2 auto), **Files:** 3 created, 5 modified
- **Commits:** 3 task commits plus this SUMMARY commit

## Accomplishments

- `pipeline/clips/moments.json`: schema v1, 14 `watch-gym` and 5 `lesson` moments over six matches (Tottenham v Manchester United, Liverpool v Manchester City, Arsenal v Leicester City, Manchester City v Liverpool, Manchester United v Manchester City, Chelsea v Manchester United). Kinds covered: goal, shot inside and outside the box, corner, throw-in, goal kick, free kick, cross, kick-off.
- `wyscout_moments.py`: pydantic-validated moments file, match resolution by home, away and date (or `matchId`), anchor resolution on the raw record, window Scene with both teams in the static home-away frame, same entity, credit and CC BY fields as `wyscout-goal`. Errors read `moment <id>: no event matches …` and `moment <id>: two events match …`; a run reports every unresolvable moment in one error.
- `Recipe.build_many` and `Recipe.resolve_extract_ids` (both default `None`); `run-all`, `recipe` and `standardise` use them. `write_scenes_version` writes several scenes under one manifest; a one-scene call yields byte-identical output to `write_scene_version`, so existing versions cannot change.
- `test_recipe_wyscout_moments.py` (17 tests, synthetic data only): resolution, zero and two matches, `occurrence`, window duration, frame times, credit and licence, scene validity rules, match lookup by date, aggregated errors, two scenes in one version, `run-all` end to end with a many-scene recipe. One gated test checks the real pinned Sané goal (event 185704194) when the 77 MB cache exists.
- `scripts/pipeline-wiring.test.ts`: 6 new Node cases (moments shape, enums, ids, window lengths, registry text, CI pytest line).

## Task Commits

1. Task 1 (tracer): `4eabdf3` recipe, registry entry, synthetic data, tests
2. Task 2: `4758b51` many-scene path, manifest writer, full moments list
3. Task 3: `7bb739c` Node wiring test

Tracer gate: the `<verify>` node check passed after Task 1 and again before expansion.

## Deviations from Plan

### Auto-fixed / additive

**1. [Rule 3 - Blocking] `write_scenes_version` added to `manifest.py`**
- **Found during:** Task 2. The plan lists `cli.py` and `recipes/__init__.py` only, but a many-scene version needs one manifest over several files and the existing writer takes one scene.
- **Fix:** new function next to `write_scene_version`, which is unchanged. A single-scene call produces identical files, manifest facts and version id.
- **Commit:** `4758b51`

**2. [Rule 2 - Missing critical] Extra moment fields `spanMin`, `occurrence`, `box`, kind `cross`, nullable `team`**
- **Found during:** Task 2. Restarts have no public minute, and a throw-in or goal kick in a given minute is rarely unique; anchoring by minute alone would fail the learner's run for most restarts.
- **Fix:** optional `spanMin` (search width), `occurrence` (explicit pick), `box` (inside or outside the penalty area for shots), `cross` as a kind (a flank-attack anchor), and `team: null` for either team. Without `occurrence`, two fitting events are still an error. The plan's enum and fields are a subset.
- **Commit:** `4eabdf3`, `4758b51`

**3. [Rule 2] `resolve_extract_ids` so `standardise` also extracts the matches resolved at run time**
- Plan text: "the extract step reads match ids from moments.json (plus resolved ids)". Implemented as an optional hook on `Recipe` used by `standardise`.

**Total deviations:** 3 additive (1 Rule 3, 2 Rule 2). **Impact:** none on existing recipes; tests for them are untouched.

## Issues Encountered

- **No Python was run (by design).** The recipe, CLI changes and tests are unexecuted. The first real pytest run is the CI `pipeline` job at the phase PR (08-29 fix loop). Expected values in the tests (frame times, ids, label) were worked out by hand against kloppy 3.19.1's Wyscout V2 deserializer and orientation code, which I read in `pipeline/.venv`.
- **Moment facts are from public records, not from the raw files.** The 2017/18 fixtures, dates and goal minutes (for example the Eriksen opening goal, the Salah goal, the Lacazette debut goal) were written from public match records; I did not read the raw zips. If one is wrong, the learner's run fails with one message that lists every unresolved moment (and, for a wrong date, the dates that fixture does have). Fixing is an edit to `moments.json`. Restarts and shots are anchored as "first/nth event of a half" so they depend only on the match fixture being right.
- Wyscout kick-offs are detected as a pass from within 1.5 units of the centre spot (50, 50); this is untested against the real file.

## Known Stubs

None.

## Threat Flags

None. The recipe only writes to `data/` and, through the existing publish step, `public/data/wyscout/<new version>`; the deny-manifest, `check-bundle` and `pipeline/uv.lock` are unchanged.

## Open points for later plans

- **08-30 (data checkpoint):** the new version holds only the moments scenes. The catalog lists versions per dataset "newest first by `generatedAt`"; any reader that picks only the newest `wyscout` version would no longer see the published scene `wyscout-2499754-sane-goal` (the moments version carries the same goal as `wyscout-2499754-city-liverpool-sane-goal`). Missions that cite scenes should resolve by scene id across all versions, or re-point to the new id.
- The learner's first run of `npm run standardise`-style extraction parses the 189 MB events file once per match (six matches), a few minutes in total.

## Self-Check: PASSED

- Files found: `pipeline/clips/moments.json`, `pipeline/src/klopp_pipeline/recipes/wyscout_moments.py`, `pipeline/tests/test_recipe_wyscout_moments.py`.
- Commits found on the branch: `4eabdf3`, `4758b51`, `7bb739c`; measured count `commits: 3` from the plan ledger.
- Acceptance: `grep -c wyscout_moments recipes/__init__.py` = 5 (>=1); `RecipeError` in the recipe = 16 (>=2); `def test_` in the new test file = 17 (>=4); `build_many` in `recipes/__init__.py` = 2 (>=1); `git diff --quiet HEAD -- public/data/wyscout/v1-809b8aff1fda` exit 0; moments verify node check exit 0; `npx vitest run scripts/pipeline-wiring.test.ts` 12 passed; `npm run lint` exit 0.

Any time before the phase PR, you may run `npm run pipeline:test` and paste the result; nothing waits for it.
