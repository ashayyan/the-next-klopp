---
phase: 08-track-1-watch-gym-level-1
plan: "30"
subsystem: data-checkpoint
tags: [checkpoint, pipeline, wyscout, learner-data-run, non-blocking, wg-01]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-03 wyscout-moments recipe, moments list (19 moments) and Node wiring test; 08-29 phase gate"
provides:
  - "Pre-flight proof that the wyscout-moments recipe is wired and its moments list is valid"
  - "The learner's two exact commands, recorded in deferred-items.md"
  - "Data run recorded as later / pending for 8.1 (the plan's allowed non-blocking outcome, D-29)"
affects: [8.1]

actuals:
  tokens: 4000
  tasks: 1
  commits: 1
plan_head_before: aea335c
plan_head_after: see git log (the final docs(08-30) commit)

key-decisions:
  - "The learner data run was not done in this unattended run: recorded as 'later', Phase 8 ships on the published scene v1-809b8aff1fda (D-29)"

duration: one session
completed: 2026-12-04
---

# Phase 8 Plan 30: Learner Data Checkpoint Summary

The data run is **later / pending for 8.1**. The learner was asleep during this unattended run and cannot run the two uv-backed commands, and no agent runs python (D-28). This is the allowed non-blocking outcome of the plan (D-29): no other plan depends on it, and Phase 8 ships on the published scene `wyscout/v1-809b8aff1fda`.

## Task 1: pre-flight (done)

- `npx vitest run scripts/pipeline-wiring.test.ts`: 1 file, 12 tests passed. The `wyscout-moments` recipe is registered for the wyscout source and dataset, and `pipeline/clips/moments.json` (19 moments) is valid.
- `git diff --quiet HEAD -- public/data` exits 0 (nothing changed under `public/data`). `git status --porcelain -- pipeline/data` is empty.

## Task 2: learner checkpoint (recorded as "later")

The two exact commands for the learner, from a terminal at the repo root, in this order:

1. `npm run pipeline:test` — success: a pytest summary with no failures. Paste the last five lines.
2. `npm run data` — success: `run-all` ends without a RecipeError. Paste the last five lines.

If a RecipeError names a moment, 8.1 records the moment id and its message. Recorded as pending in `deferred-items.md` (section "From 08-30"). The CI `pipeline` job at the phase PR also runs the recipe's pytest, a merge condition listed in `08-29-SUMMARY.md`.

## Task 3: artifact checks (skipped, run did not happen)

Skipped with the pending note. Nothing was staged: no new `public/data/wyscout/<version>/`, no `catalog.json` change, `v1-809b8aff1fda` untouched, no raw data. When the run happens, the checks are `npm run guard:immutable`, `npm run validate`, `npm run build:vercel`, then stage only the new version directory and `catalog.json`.

## Deviations from Plan

None - the plan's allowed "later" outcome applies. `08-VALIDATION.md` rows 8-30-02 and 8-30-03 stay `deferred`, and `nyquist_compliant` stays false until the run is recorded.

## Known Stubs

None.

## Threat Flags

None. T-08-71 to T-08-73: no data staged, no existing dataset version touched, no agent ran python.

## Self-Check: PASSED

- `deferred-items.md` holds the 08-30 pending entry; `public/data` and `pipeline/data` are clean.
