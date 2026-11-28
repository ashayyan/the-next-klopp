---
phase: 05-content-engine-app-shell-deploy
plan: "16"
subsystem: content-guards
tags: [frozen-ids, check-frozen, content-freeze, role-coverage, guards, cont-06, qa-04, qa-05]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-13 shippable gate and lesson statuses; 05-03 content context loader; 03 check-immutable idiom"
provides:
  - "npm run content:freeze writes content/frozen.lock.json (shipped lessons only: step ids, quiz item ids, data refs)"
  - "scripts/check-frozen.ts: dependency-free guard with --base <ref> and --staged"
  - "guards job step 'Shipped ids are frozen' and pre-commit hook line"
  - "npm run report:roles and report:roles:check: docs/reports/role-coverage.md and .json"
affects: [06, 07, 08]

actuals:
  tokens: 40000
  tasks: 2
  commits: 2
plan_head_before: 7a72bb0833c5633e981773fadb1b53f8f636843d
plan_head_after: d69a23a657c9ed4e5f96aa2439f2ebb1a1712076

key-files:
  created:
    - scripts/check-frozen.ts
    - scripts/check-frozen.test.ts
    - scripts/content/freeze.ts
    - scripts/content/freeze.test.ts
    - scripts/content/role-report.ts
    - scripts/content/role-report.test.ts
    - content/frozen.lock.json
    - docs/reports/role-coverage.md
    - docs/reports/role-coverage.json
  modified:
    - package.json
    - .husky/pre-commit
    - .github/workflows/ci.yml
    - biome.json

key-decisions:
  - "check-frozen compares three things: base lock vs head lock, head lock vs head specs, head specs vs head lock. Deleting an id from both lock and spec still fails against the base lock."
  - "Base is the merge base of <ref> and HEAD (as check-immutable's three-dot diff), so a branch behind main is not blamed for main's freezes. Falls back to <ref> when no merge base exists."
  - "Head side in --base mode is read from the HEAD commit through git, in --staged mode from the index; the work tree is never read."
  - "A base without a lock passes the base comparison, but the head consistency checks still run."
  - "freeze.ts imports specLite from check-frozen.ts so the frozen-entry shape has one definition; check-frozen.ts itself imports only node: modules."
  - "Generated lock and role-coverage.json are excluded from Biome so freeze --check and report --check compare stable text that lint-staged cannot reformat."

metrics:
  duration: "about 1 session"
  completed: 2026-11-29
---

# Phase 5 Plan 16: Frozen ids and role coverage Summary

Frozen-id lock plus a dependency-free guard in the required guards job and pre-commit, and a generated role and competency coverage report checked in the test job.

## What was built

**Task 1 (tracer, commit c1da5d4).** `content/frozen.lock.json` is empty (no lesson has shipped). `scripts/content/freeze.ts` builds it from `content/tracks/**/lesson.json` with `JSON.parse` only; fixtures and non-shipped lessons are never frozen; `--check` exits 1 on drift. `scripts/check-frozen.ts` fails with the UI-SPEC wording on a removed or renamed lesson, step, quiz item or data ref, and on a data version change ("changed from v1-aaa to v2-bbb"). It also fails on a lock entry whose spec no longer has it, and on a shipped lesson missing from the lock (planner wording). Additions pass. A ZERO_SHA base passes, an unknown ref exits 2, and `--staged` with no commit yet passes. Wired as a guards-job step with `BASE` passed through `env:` (same expression as check-immutable) and as `node scripts/check-frozen.ts --staged` in `.husky/pre-commit`. npm scripts `content:freeze` and `guard:frozen`.

**Task 2 (commit d69a23a).** `scripts/content/role-report.ts` reads lessons through `loadContext` and writes `docs/reports/role-coverage.json` and `.md`: 15 roles and 49 competencies, each with the lessons that serve it grouped by shipped, shippable, review, draft; fixtures excluded and counted (2 now). `--check` exits 1 on drift in either file. `npm run report:roles:check` runs in the test job after `validate`. Today every role and competency shows "none" because Phase 5 ships no lesson.

## Verification

- `npx vitest run scripts/check-frozen.test.ts scripts/content scripts/design/baselines-guard.test.ts scripts/pipeline-wiring.test.ts` passes (6 files, 63 tests).
- `node scripts/check-frozen.ts --staged`, `node scripts/content/freeze.ts --check`, `node scripts/content/role-report.ts --check` exit 0; `npx tsc --noEmit` clean; `npx biome ci .` clean (one pre-existing info).
- Acceptance greps: `check-frozen.ts --base` in ci.yml = 1, `check-frozen.ts --staged` in pre-commit = 1, `from "zod"` in check-frozen.ts = 0, `report:roles:check` in ci.yml = 1.
- Tracer gate: the verify command was re-run end to end after the commit's changes and passed before Task 2 started.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Biome would reformat the generated JSON**
- **Found during:** Task 1
- **Issue:** lint-staged runs `biome check --write` on staged json; a reformatted lock or report would differ from the generator output and break the `--check` modes.
- **Fix:** added `!!content/frozen.lock.json` and `!!docs/reports/role-coverage.json` to Biome `files.includes`, like the generated tokens.css.
- **Files modified:** biome.json
- **Commit:** c1da5d4

**2. [Rule 2 - Missing critical] Merge-base for --base and head consistency without a base lock**
- **Issue:** comparing straight against a moved `origin/main` would blame a branch for freezes made on main, and "base without lock passes" must not skip the lock-vs-spec checks.
- **Fix:** base is `git merge-base <ref> HEAD`; head consistency checks always run.
- **Commit:** c1da5d4

Otherwise plan executed as written.

## Known Stubs

None. The empty lock and the "none" cells are correct for a phase with no shipped lesson, not stubs.

## Threat Flags

None. T-05-09 and T-05-45 mitigated as planned: the ref reaches git as a single argument-array element and the workflow passes it only through `env:`.

## Self-Check: PASSED

- FOUND: scripts/check-frozen.ts, scripts/content/freeze.ts, scripts/content/role-report.ts, content/frozen.lock.json, docs/reports/role-coverage.md
- FOUND commits: c1da5d4, d69a23a
