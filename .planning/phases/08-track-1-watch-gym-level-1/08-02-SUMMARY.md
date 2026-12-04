---
phase: 08-track-1-watch-gym-level-1
plan: "02"
subsystem: ci
tags: [github-actions, playwright, shards, required-checks, flaky-test]
status: complete

requires:
  - phase: 07-golden-lesson-track-0
    provides: "lesson walker (playwright.walker.config.ts, port 4174, dist-walker), ci-walker.test.ts, ADR 0007 required check names"
provides:
  - "walker matrix job in ci.yml: four Playwright shards in the pinned image, blob report per shard"
  - "build job as the required gate: needs walker, if: always(), fails unless needs.walker.result is success"
  - "ADR 0025 (walker shards behind the build gate)"
  - "legend walker spec without the 07-16 count race"
affects: [every Phase 8 lesson plan (CI time), gsd-ship phase PR]

actuals:
  tokens: 4200
  tasks: 2
  commits: 2
plan_head_before: c563a63210a58d38e228d60c5dad92a661935256
plan_head_after: 9fe78c864ce735e2c2ba48679daf6efd0767accf

tech-stack:
  added: []
  patterns:
    - "Matrix shard index reaches the run script through env (SHARD), never interpolated into the script body"
    - "Required check job keeps its key and becomes a gate over a matrix job via needs + if: always() + result check"

key-files:
  created:
    - docs/decisions/0025-walker-ci-shards.md
  modified:
    - .github/workflows/ci.yml
    - playwright.walker.config.ts
    - scripts/ci-walker.test.ts
    - scripts/design/baselines-guard.test.ts
    - tests/walker/legend.spec.ts
    - .gitignore

key-decisions:
  - "Four shards (--shard=i/4), one worker each, so wall time scales with lesson count instead of relying on runner vCPU count"
  - "build no longer runs in the Playwright image (it runs no browser); the image now appears in the walker and visual jobs, still two occurrences in ci.yml"

requirements-completed: [T1-02]

coverage:
  - id: D1
    description: "Walker runs as a matrix of four shards in the pinned Playwright image, each job within 20 minutes"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/ci-walker.test.ts#the walker job runs four shards"
        status: pass
      - kind: command
        ref: "npx playwright test -c playwright.walker.config.ts --shard=1/4 --list (Total: 69 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "build keeps its required job key, needs walker, runs with if: always() and fails unless every shard succeeded; six required check names unchanged"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/ci-walker.test.ts#the build job gates on the walker"
        status: pass
      - kind: unit
        ref: "scripts/ci-walker.test.ts#required checks keep their job keys"
        status: pass
    human_judgment: false
  - id: D3
    description: "The new topology passes on a real GitHub Actions run (four shard jobs, green build)"
    verification: []
    human_judgment: true
    rationale: "Read at the phase PR (gsd-ship); locally only the workflow shape and the shard listing can be proven"
  - id: D4
    description: "Legend collapsed-legend test waits for entries to attach before counting; no assertion removed"
    requirement: T1-02
    verification:
      - kind: e2e
        ref: "npm run e2e -- tests/walker/legend.spec.ts (3 passed)"
        status: pass
    human_judgment: false
  - id: D5
    description: "ADR 0025 records the shard topology and amends the walker-inside-build statement"
    verification:
      - kind: unit
        ref: "scripts/adr.test.ts (64 passed)"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 02: Walker CI Shards Summary

**The lesson walker now runs as a four-shard `walker` matrix in the pinned Playwright image, and the required `build` check gates on it (`needs`, `if: always()`, result must be `success`), so all six required check names of ADR 0007 are unchanged.**

## Accomplishments

- `ci.yml`: new `walker` job (`fail-fast: false`, `shard: [1, 2, 3, 4]`, `--shard="$SHARD/4"`, HOME `/root`, upload `walker-report-<shard>` with `blob-report/` and `test-results/walker/`). The `build` job now runs `npm ci`, `vite build` and `check-bundle`, then a final `if: always()` step that exits 1 unless `needs.walker.result` is `success` (T-08-03).
- `playwright.walker.config.ts`: CI reporter is list plus blob; port 4174, `dist-walker` and one worker per shard unchanged.
- `scripts/ci-walker.test.ts` rewritten around the new topology: job keys, matrix and image, gate wiring, 20-minute limit on every job, order of steps, no 5173 outside the visual job.
- `tests/walker/legend.spec.ts`: `await expect(entries.first()).toBeAttached()` before the count (closes the 07-16 race).
- ADR 0025 written; `.gitignore` gets `blob-report/`.

## Task Commits

1. Task 1 (tracer): `d34297c` ci(08-02): shard the lesson walker into four jobs behind the build gate
2. Task 2: `9fe78c8` test(08-02): wait for legend entries before counting; ADR 0025 walker shards

Tracer verified end to end: `ci-walker`, `pipeline-wiring` tests pass and `--shard=1/4 --list` lists 69 tests.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] baselines-guard test asserted the Playwright image in the `build` job**
- **Found during:** Task 1
- **Issue:** `scripts/design/baselines-guard.test.ts` ("run the visual job of ci.yml in the image...") sliced the `build` job and required the image there. With the image moved to `walker`, it would fail.
- **Fix:** The slice now reads the `walker` job; the two-occurrence count and the visual-job assertions are unchanged. No assertion weakened: the invariant (the browser-running jobs use the pinned image) is the same.
- **Files modified:** scripts/design/baselines-guard.test.ts
- **Commit:** d34297c

**2. [Rule 2 - Missing critical] `blob-report/` not git-ignored**
- **Found during:** Task 1 (`--list` under CI wrote it)
- **Fix:** added `blob-report/` to `.gitignore` (public repo, generated output). An empty ignored `blob-report/` folder remains on disk (removal was denied by the auto-mode classifier); it is harmless and ignored.
- **Commit:** d34297c

**Total deviations:** 2 auto-fixed. **Impact:** none on scope; the `build` job no longer pulls the Playwright image, which is cheaper.

## Issues Encountered

- The first draft of the rewritten test lost regex backslashes through string escaping; caught by biome and vitest, fixed before commit.

## Known Stubs

None.

## Threat Flags

None. Only SHA-pinned actions already in `ci.yml` are used; `permissions: contents: read` kept (asserted by baselines-guard); shard index passes through env (no expression in a `run:` script).

## Open

- The real GitHub run of four shards plus the gate is read at the phase PR (gsd-ship). Timing of the longest shard is unknown until then; a fifth shard is a one-line matrix change.

## Self-Check: PASSED

- docs/decisions/0025-walker-ci-shards.md present; commits d34297c and 9fe78c8 are ancestors of HEAD.
- Acceptance: `grep -c shard ci.yml` = 10, `needs.walker.result` = 1, `^  build:$` = 1, `toBeAttached` = 1.
- `npx vitest run scripts/ci-walker.test.ts scripts/pipeline-wiring.test.ts scripts/adr.test.ts scripts/design/baselines-guard.test.ts`: 99 passed. `npx biome ci .` clean.
