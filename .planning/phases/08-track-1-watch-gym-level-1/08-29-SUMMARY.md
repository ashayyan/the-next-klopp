---
phase: 08-track-1-watch-gym-level-1
plan: "29"
subsystem: phase-gate
tags: [gate, validation, budgets, open-axis, deferred-items, t1-02, wg-01, wg-02, wg-03, wg-04]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-28 shipped Chapter 2; every earlier Phase 8 plan on the branch"
provides:
  - "Every local gate green on the phase branch, numbers recorded below"
  - "08-VALIDATION.md filled: 80 rows green, 2 deferred (learner data run), no pending row; wave_0_complete true"
  - "deferred-items.md: carried findings with owners, flakes that fired, data checkpoint status"
  - "PR merge conditions and the CI fix loop"
affects: [08-30]

actuals:
  tokens: 16000
  tasks: 2
  commits: 2
plan_head_before: 391bee5
plan_head_after: see git log (the final docs(08-29) commit)

tech-stack:
  added: []
  patterns:
    - "Run full npm test at every ship plan: shipping a lesson can stale unit fixtures that the walker never touches"

key-decisions:
  - "nyquist_compliant stays false: rows 8-30-02 and 8-30-03 (learner data run) cannot be green in an unattended run; the plan's rule is 'true only if every row is green'"
  - "Two stale unit rows fixed at the gate by updating their fixtures, no assertion removed"

duration: one session
completed: 2026-12-04
---

# Phase 8 Plan 29: Phase Gate Summary

Every local gate passes on `claude/elastic-heisenberg-72fb58` after two stale unit fixtures were repaired. Budgets hold and `tests/walker/perf-budget.json` is unchanged against `origin/main`. One walker load flake fired and passed alone 21 of 21.

## Gate results

`git fetch origin main` exited 0 first. Ports used: 4174 (walker, started and stopped by Playwright), 4175 (review runs in 08-28); 5173 untouched.

| Gate | Result | Summary line |
|------|--------|--------------|
| `git diff --quiet origin/main -- tests/walker/perf-budget.json` | exit 0 | budget file unchanged since the phase began |
| `npm test` | exit 0 (after fix e9b4dc3) | 228 files passed, 3914 tests passed, 11 skipped, 0 failed (46 s) |
| `npm run validate` | exit 0 | `validate-content: 13 lessons checked, no problems.` |
| `npm run typecheck` | exit 0 | `tsc --noEmit` clean |
| `npm run lint` | exit 0 | `Checked 994 files. No fixes applied.` |
| `npm run e2e` | 425 passed, 1 failed (load flake) | `walker.spec.ts:168` fx-pitch-answers keyboard pass at 1440 px; alone with `--workers=1 --repeat-each=7`: 21 of 21 passed |
| `npm run build:vercel` | exit 0 | `bundle ok: 177 files`, no content-leak or fixture-leak line |
| `npm run palette` | exit 0 | both floodlit themes PASS |
| `npm run tokens:check` | exit 0 | `tokens ok: 1 file(s)` |
| `npm run report:roles:check` | exit 0 | role-coverage report is current |
| `node scripts/content/freeze.ts --check` | exit 0 | current, 10 shipped lessons |
| `node scripts/research/build-registry.ts --check` | exit 0 | registry up to date (220 entries) |
| `npm run guard:frozen` | exit 0 | 221 frozen entries unchanged |
| `npm run guard` | exit 0 | 1893 tracked files ok |
| `npm run guard:immutable` | exit 0 | ok against `origin/main` |

First `npm test` run had 4 real failures (not flakes), caused by Chapter 2 shipping in 08-28 and not caught there because that plan ran the walker, not the full unit suite:

- `scripts/lib/content/rules/chapters.test.ts` "accepts a whole wrap-up" and "leaves the unsuitable-source check to source-suitable…": the synthetic Chapter 1 doc left the four newly shipped Chapter 2 lessons in no chapter. The two rows now add the real Chapter 2 entry (with its real wrap-up and the real missions); they still assert an empty result.
- `scripts/lib/content/vite-plugin.test.ts` "shell holds only the index…" and "keeps every step heading out of the shell module": the referee-team step heading "Who runs a match?" equals its lesson title, which the shell index carries by design. Both rows skip a heading that equals a lesson title; every other heading must still stay out of the shell.

Commit `e9b4dc3`. Both files pass (130 of 130) and the full suite then passed. No assertion was removed or weakened.

## Budgets (measured by the walker, gzip)

| Surface | Measured | Budget |
|---------|----------|--------|
| shell `/` | 213.5 KB | 220 KB |
| shell `/tracks` | 211.2 KB | 220 KB |
| tightest lesson route: `one-question-clips` | 294.3 KB | 300 KB |
| second: `referee-team` | 294.0 KB | 300 KB |
| third: `pitch-dimensions` | 293.8 KB | 300 KB |
| other shipped lessons | 292.7 to 293.7 KB | 300 KB |

Largest MDX chunk 2.0 KB (referee-team, budget 20 KB). LCP at most 500 ms, long tasks 0 ms, CLS at most 0.034 (budget 0.1). `perf-budget.json` is byte-identical to `origin/main`: no budget was raised.

## Open-axis sweep (08-UI-SPEC, this phase's slice)

| Check | Evidence | Result |
|-------|----------|--------|
| Reduced motion: nothing moves before input, InkTrace and reveal glyphs instant | walker "reduced-motion pass" for every shipped lesson (pitch-markings, players-and-substitutions, referee-team, ball-in-and-out-of-play, kick-off-and-dropped-ball, one-question-clips and the fixtures); `watch-gym.spec.ts` "reduced motion: nothing moves before Play"; `accessibility.spec.ts` "motion: … show in 0 ms"; `golden.spec.ts` reduced-motion draw | pass |
| Keyboard-only: pitch-markings | `walker.spec.ts` "pitch-markings keyboard pass" at 375, 768, 1440 | pass |
| Keyboard-only: a Watch Gym mission through the Text version | `watch-gym.spec.ts` "fx-wg-player with the keyboard only: Play, the Text version, …"; `own-clip.spec.ts` keyboard only | pass |
| Keyboard-only: a wrap-up page | `wrap.spec.ts` "keyboard only, from the first field to the finished state" | pass |
| Both themes captured | `review:screens` 08-26 and 08-28 (both themes at 375, 768, 1440 and 320); axe at three widths in light and dark for wrap-up and part page | pass |
| Taste: no card grid, one accent fill, no emoji | every review run `REVIEW: PASS` with 0 fail; the only warns are `copy-stat-strip` (clip player copy) and `copy-rhythm` (part page), recorded in `deferred-items.md` | pass with two recorded WARNs |

Not part of this phase's slice (offside, formations, board, history timeline) and so not swept: they belong to 8.1. The Phase 8 shipped slice reads: Chapter 1 and 2 lessons, the Watch Gym Level 1 list and player, the wrap-ups.

## Validation map

`08-VALIDATION.md`: 80 rows green, 2 rows deferred (8-30-02 learner data run, 8-30-03 artifact check that follows it), 0 pending. Wave 0 list ticked (every listed file exists), `wave_0_complete: true`, `status: validated`. **`nyquist_compliant` stays `false`**: the plan allows `true` only when every row is green, and the learner data run cannot be green unattended. It flips to true when 8.1 records the run. This is the one item for the orchestrator or the phase verifier to read.

## PR merge conditions

Before the phase PR merges to `main`:

1. The CI **`pipeline`** job is green: `pytest pipeline/tests`, including `test_recipe_wyscout_moments.py` (17 tests), written without any agent running python. It is the first execution of that recipe's tests (ROADMAP criterion 5, the recipe and its pytest are in the tree).
2. The CI **`build`** gate is green with its four `walker` shards (shard 1 to 4 of `npx playwright test -c playwright.walker.config.ts`).
3. `guard:frozen` and `guard:immutable` pass at the PR against its base (they ran green locally against `origin/main`).

CI fix loop on a red `pipeline` job: `gh run view <run> --log-failed`, fix the Python or its test without running python, push, re-run; at most three loops, then ask the learner to run `npm run pipeline:test` and paste the output. On a red walker shard, read the shard report artifact; re-run the failed shard once if the failure is a known load flake, recording its name, never mark a real failure as a flake.

## Flakes that fired

- `walker.spec.ts:168` fx-pitch-answers keyboard pass at 1440 px (tap-pitch Select showed "right wing" late), full run only; 21 of 21 alone.
- In 08-28's full run: `own-clip.spec.ts:445` and `review-pitch.spec.ts:277`; 20 of 20 alone.

All listed in `deferred-items.md` with an owner.

## Deviations from Plan

**1. [Rule 1 - Bug] Four stale unit rows after Chapter 2 shipped** — found by `npm test`; fixed as described above (commit `e9b4dc3`). Two test files changed; larger than a one-line wait but a fixture update within the plan's own failure, not a gap item.

## Known Stubs

None.

## Threat Flags

None. T-08-69 (no gate loosened, no budget raised: diff check on `perf-budget.json` passes, flakes recorded) and T-08-70 (`npm run guard` green, no screenshot or `test-results` tracked) hold.

## Self-Check: PASSED

- `deferred-items.md` and `08-VALIDATION.md` exist; the pending-row check `node -e "…/⬜ pending/…"` exits 0.
- `e9b4dc3` is an ancestor of HEAD.
