# 0025. Walker shards behind the build gate

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation (08-02, 08-RESEARCH Pattern 2 and Pitfall 3). It amends the statement, in the `ci.yml` comment and `scripts/ci-walker.test.ts`, that the lesson walker runs inside the `build` job; ADR 0007 itself, the six required check names, is unchanged.

## Context

- The last `build` job ran 12 min 10 s with one worker against a 20-minute limit. It ran `vite build`, the bundle gate, the fixtures build and the whole lesson walker in one sequence.
- The walker runs about 7 tests per walked lesson. Phase 7 walked a handful of lessons; Phase 8 reaches about 25 walked lessons by 8.2, plus missions and specs. One worker cannot stay under 20 minutes.
- ADR 0007 requires six checks by job key (`lint`, `typecheck`, `test`, `build`, `guards`, `windows-smoke`). Branch protection reads those names, so a renamed or removed `build` would silently drop a gate.

## Decision

1. **A `walker` matrix job with four shards.** `strategy.matrix.shard: [1, 2, 3, 4]`, `fail-fast: false`, each job runs `npx playwright test -c playwright.walker.config.ts --shard=$SHARD/4` in the Playwright image whose tag equals the `@playwright/test` pin, with `timeout-minutes: 20`. The shard number reaches the script through `env`, never interpolated into the script body. Each shard keeps one worker, port 4174 and `dist-walker`.
2. **Blob reports per shard.** Under CI the walker config writes the list and blob reporters; each shard uploads `blob-report/` and `test-results/walker/` as `walker-report-<shard>`. `blob-report/` is git-ignored.
3. **`build` stays the required check and becomes the gate.** It `needs: [walker]`, runs with `if: always()`, runs `npm ci`, `npx vite build` and `node scripts/check-bundle.ts`, and its last step fails unless `needs.walker.result` is `success`. A failed, skipped or cancelled shard cannot pass the required check (T-08-03). It no longer needs the Playwright image, so the image now appears in the `walker` and `visual` jobs.
4. **Tests follow.** `scripts/ci-walker.test.ts` asserts the matrix, the pinned image, the gate wiring and the 20-minute limit on every job; `scripts/design/baselines-guard.test.ts` now expects the image in the `walker` job instead of `build` (still two occurrences in `ci.yml`).

Reversibility: reversible. Folding the shards back is a revert of `ci.yml` and the two tests; no required check name changes either way.

## Consequences

- The six required checks of ADR 0007 are unchanged. Shards appear as `walker (1)` to `walker (4)` in the checks list and are not required by name; `build` carries them.
- Wall time falls to about the longest shard plus install and fixtures build. Shards scale with the lesson count: a fifth shard is a one-line matrix change plus `/5`.
- Each shard pays its own `npm ci` and fixtures build, which costs minutes of runner time, not wall time.
- The first CI run of this topology is read at the phase PR (gsd-ship). Until then the proof is the config test and `playwright test --shard=1/4 --list`, which lists 69 tests locally.
- The 07-16 legend race (deferred in Phase 7) is closed in the same plan: the collapsed-legend test waits for the legend entries to attach before counting them.

## Alternatives

- **`workers: 2` in one job with a 40-minute limit.** Needs the 20-minute limit raised, assumes two vCPUs on the runner, and still grows linearly with lessons.
- **One job per spec file.** Parallel, but the job list grows with every spec, spec sizes are uneven, and the check list becomes noisy; Playwright shards balance by test count.
- **Move the walker out of the required checks.** Rejected: the walker is the lesson ship gate; it must block a merge.

Sources: 08-RESEARCH Pattern 2 and Pitfall 3, 07 deferred items (07-16 legend race), ADR 0007, `.github/workflows/ci.yml`.
