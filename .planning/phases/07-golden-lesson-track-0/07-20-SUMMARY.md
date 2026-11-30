---
phase: 07-golden-lesson-track-0
plan: "20"
subsystem: track-0-ship
tags: [track-0, ship, frozen-ids, placement, walker, home]

requires:
  - phase: 07-golden-lesson-track-0
    provides: shippable tour and loop lesson with valid Opus records (07-19), placement and role cards shipped (07-09, 07-10), home placement case (07-18), Track 0 page and footer (07-16)
provides:
  - how-the-app-works and the-lesson-loop shipped (status shipped, shippedAt 2026-11-30) with a What's new entry "Start here is ready"
  - content/frozen.lock.json with lesson, placement part and item, and role card ids; check-frozen and freeze extended
  - the tour-done walker profile and tests/walker/start-here.spec.ts (D-14, D-37)
  - Track 0 page, placement status, /progress and badge walker tests
affects: [07-21, track-0, walker, frozen-ids]

actuals:
  tokens: 60000
  tasks: 3
  commits: 5
plan_head_before: faf55f5c12271be2b7f07c0669631b0cbba188a2
plan_head_after: a55568e9a41817869808d2e99ef208b65e033032

tech-stack:
  added: []
  patterns:
    - "The frozen lock gains optional placement { parts, items } and roleCards sections, written only for shipped files; findFrozenViolations takes an optional head-content argument, so every old call keeps working"
    - "A profile that means 'everything is done' lists every shipped lesson of the walker build as finished; a new shipped lesson means regenerating those profiles, not loosening their specs"

key-files:
  created:
    - src/progress/profiles/tour-done.test.ts
    - tests/walker/profiles/tour-done.json
    - tests/walker/start-here.spec.ts
  modified:
    - scripts/check-frozen.ts
    - scripts/check-frozen.test.ts
    - scripts/content/freeze.ts
    - scripts/content/freeze.test.ts
    - content/frozen.lock.json
    - content/lesson-manifest.json
    - content/whats-new.json
    - content/tracks/t00-start-here/part-a/how-the-app-works/lesson.json
    - content/tracks/t00-start-here/part-a/the-lesson-loop/lesson.json
    - src/routes/home/RecapCard.tsx
    - src/interactions/app-replica/replicas.tsx
    - src/interactions/app-replica/replicas.test.tsx
    - src/progress/profiles/all-done.test.ts
    - src/progress/profiles/low-lesson.test.ts
    - tests/walker/profiles/all-done.json
    - tests/walker/profiles/low-lesson.json
    - tests/walker/profiles/no-session.json
    - tests/walker/track-zero.spec.ts
    - tests/walker/home.spec.ts
    - tests/walker/review.spec.ts
    - tests/walker/accessibility.spec.ts

key-decisions:
  - "Task 3 ran first: the ship step's content:freeze needed the extended freeze, and the pre-commit hook runs freeze --check, so the code and the regenerated lock went into one commit"
  - "A shipped tour (effort low) is the next lesson of every profile that has not finished it, so all-done, low-lesson and no-session now hold both Track 0 lessons finished (the 07-13 precedent for the golden lesson); home and review specs expect the tour by profile"
  - "The practice recap copy shows its heading as a plain line (RecapCard headingAs), because the lesson page already has its own h1"

requirements-completed: [T0-01, T0-02, T0-04, T0-05]

duration: about 3 h
completed: 2026-11-30
status: complete
---

# Phase 7 Plan 20: Ship Track 0 Summary

**The tour and the loop lesson are shipped and frozen, placement item ids and role card ids can only grow, and the walker proves a new learner starts at the tour and is offered placement once after it.**

## What was done

**Review (Task 1).** `npm run review:screens` ran on all 18 steps (9 per lesson) at 375, 768 and 1440 in both themes, with the 320 overflow column. 17 passed first time. `how-the-app-works` `reveal-welcome-back` failed `heading-order`: two `h1` on the page, the lesson's and the real recap card's inside the practice copy. `RecapCard` got an additive `headingAs` prop; the replica passes `"p"`; home keeps `h1`. A unit test asserts the replica holds no `<h1`. The re-run passed. The only warnings are `card-grid` on quiz-option and order lists, the same the golden lesson gives. No lesson content changed, so both Opus records stay valid.

**Ship (Task 1).** Both lessons: `status: "shipped"`, `shippedAt: "2026-11-30"`, nothing else edited. `validate --write`, `content:freeze` and `report:roles` ran (roles report unchanged, the two lessons list no role). What's new has the entry "Start here is ready" naming both lesson ids.

**Walker, Task 1.** `track-zero.spec.ts` now walks the five rows in order (tour, goals, placement, Role Map, loop), the placement row with no status, "In progress" (`placement-mid`) and "Finished" (`placement-all`), `/progress` listing the same two lessons ("0 of 2", "1 of 2", "2 of 2"), no badge when activities are done and none or one lesson is finished, and "Track finished" once both lessons are finished. The footer tour link test already existed (07-16) and passes.

**Home proofs (Task 2).** Profile `tour-done` (tour finished, nothing else) with its test. `start-here.spec.ts`: a fresh profile shows h1 "How this app works", the "About 5 min." context and the one primary "Start here: how this app works"; `tour-done` shows "Find your starting point", "4 short parts, about 3 min each. No score." and the primary "Start part 1: The game" opening `/start/placement/the-game`; after one answer home shows The Lesson Loop by the Phase 6 order. One `[data-primary]` per state; axe at 375 and 1440. `tour-done` joins the home profile list in `accessibility.spec.ts`.

**Frozen ids (Task 3).** `freeze` writes `placement` (4 parts, 24 items) and `roleCards` (15 ids) for shipped files only; `check-frozen` compares base lock to head lock, head lock to head files, and flags shipped files missing from the lock, with the line `frozen: {kind} id “{id}” was removed or renamed. Shipped ids only grow; restore it.` Tests cover add, remove, rename, a dropped section, a draft file and the CLI (`--base`, `--staged`). Second freeze run: no diff.

## Verification

- `npm run e2e`: 264 passed. `npm run build:vercel`: "bundle ok: 125 files" (the plan's note said 121; the two shipped lessons add their spec and MDX chunks).
- `npx vitest run`: 3199 passed, 11 skipped, 1 failed once (`src/routes.test.ts`, a timeout under parallel load, passes alone 8 of 8; logged in `deferred-items.md`).
- `npm run validate`, `freeze --check`, `report:roles:check`, `npm run typecheck`, `npm run lint`: clean.
- Budget (walker perf spec, median): shell `/` 211.3 KB of 220; `how-the-app-works` 299.7 KB of 300 (0.3 KB left); other lesson routes 297.7 to 298.5 KB. No budget changed.
- Known flake (legend spec "a collapsed legend still names every swatch"): did not fire in the three full runs.

## Open items handed to this plan, closed

- Five-row Track 0 list with the real lessons: walked (track-zero.spec.ts).
- Home placement case and fresh-profile tour primary in the walker: `start-here.spec.ts`.
- Loop lesson geometry at 375, 768 and 1440: `review:screens` on all 9 steps (including the stage card still and the order-stages step) plus the walker's keyboard pass at the three widths, no overflow, all pass. No separate geometry spec was added.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Two h1 on the tour's reveal-welcome-back step**
- **Found during:** Task 1 review
- **Issue:** the practice recap copy rendered the real `RecapCard`, whose heading is an `h1`, inside a lesson page that has its own.
- **Fix:** additive `headingAs` prop on `RecapCard` (home unchanged), replica passes `"p"`; test added.
- **Files modified:** `src/routes/home/RecapCard.tsx`, `src/interactions/app-replica/replicas.tsx`, `replicas.test.tsx`
- **Commit:** be91e31
- **Note:** `RecapCard` is outside the "fixes stay in app-replica and loop-steps" list; the change is 3 lines of shell code (shell +0.1 KB).

**2. [Rule 3 - Blocking] Profiles and specs that assumed the golden lesson is a fresh profile's next action**
- **Found during:** Task 2 first full e2e (8 failures after shipping)
- **Fix:** `all-done`, `low-lesson`, `no-session` hold both Track 0 lessons finished (profile tests and JSON regenerated, the 07-13 precedent); `home.spec.ts` words the next-lesson button by track and expects the Short session button where the low-effort tour is next; `review.spec.ts` expects "Start: How this app works". No assertion removed. These profile files were not in the plan's file list.
- **Commit:** a55568e

**3. Task order.** Task 3 was done first (reason in key-decisions). The TDD red step was not observed separately: tests and implementation went in together and the committed tests exercise every behaviour in the plan's `<behavior>` block.

## Known Stubs

None.

## Threat Flags

None. T-07-46 mitigated (placement and role card ids frozen and guarded), T-07-47 mitigated (only status and shippedAt changed; the shippable gate passes on every validate).

## Self-Check: PASSED

- FOUND: content/frozen.lock.json holds how-the-app-works, the-lesson-loop, placement and roleCards
- FOUND: tests/walker/profiles/tour-done.json, tests/walker/start-here.spec.ts, src/progress/profiles/tour-done.test.ts
- FOUND: commits b523c9d, be91e31, 8d3296e, 115bd93, a55568e
