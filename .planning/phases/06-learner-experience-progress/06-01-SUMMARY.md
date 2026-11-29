---
phase: 06-learner-experience-progress
plan: 01
subsystem: database
tags: [dexie, indexeddb, zod, react-router, resume, adr]

requires:
  - phase: 05-lesson-runtime
    provides: LessonFrame, lazy /learn/:lessonId route, walker and perf budget
provides:
  - tnk IndexedDB database version 1 with the eight D-02 tables behind a ProgressStore
  - memory fallback (status unavailable) and blocked status for another-tab upgrades
  - strict Zod row schemas for all eight tables, settings key union, attempts discriminated union
  - route loader that reads the saved screen before first render (LRN-04)
  - ADR 0013 and the 220 KB gzip shell budget, with a lazy-import guard
affects: [06-02, 06-03, 06-04, 06-05, 06-06, 06-07, 06-08, 06-09, 06-10, 06-11, 06-12, 06-13, 06-14, 06-15, 06-16, 06-17]

actuals:
  tokens: 15800
  tasks: 3
  commits: 3

tech-stack:
  added: [dexie 4.4.7, dexie-react-hooks 4.4.0, dexie-export-import 4.4.2, ts-fsrs 6.0.1 (with srs-kit 1.0.1), fake-indexeddb 6.2.8 (dev)]
  patterns:
    - "ProgressStore interface is the only storage entry; Dexie and memory implementations"
    - "Route loader reads saved state before first render; shouldRevalidate only on lesson change"
    - "clock.now() is the only time source of progress code"

key-files:
  created:
    - src/progress/clock.ts
    - src/progress/db.ts
    - src/progress/store.ts
    - src/progress/schema.ts
    - src/progress/lessonProgress.ts
    - src/progress/no-streak.ts
    - src/progress/testing.ts
    - src/progress/schema.test.ts
    - src/progress/db.test.ts
    - src/progress/no-streak.test.ts
    - src/progress/lazy-imports.test.ts
    - tests/walker/resume.spec.ts
    - docs/decisions/0013-shell-budget-local-progress.md
  modified:
    - package.json
    - package-lock.json
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/LessonFrame.test.tsx
    - src/routes/learn/LessonPage.tsx
    - src/routes.ts
    - src/routes.test.ts
    - docs/DESIGN.md
    - tests/walker/perf-budget.json
    - scripts/design/perf-budget.test.ts
    - scripts/design/design-md.test.ts
    - scripts/adr.test.ts

key-decisions:
  - "Schema version 1 is complete from the first release (one-way, D-01); settings has a closed key set with per-key value schemas"
  - "Every rendered screen writes lessonProgress (D-09); markStepDone also writes the new done set"
  - "Loader revalidates only when the lesson id changes, so a screen change adds no storage read"
  - "A review attempt requires lessonId and itemType; watch-gym requires payload with optional lessonId"
  - "Only `import type` counts as a safe static import in the lazy-imports guard (inline `type` specifiers keep a side-effect import under verbatimModuleSyntax)"

patterns-established:
  - "Storage failure never breaks a lesson: reads resolve null, writes are fire and forget"
  - "Test helper src/progress/testing.ts (fake-indexeddb) is refused in app code by a guard test"

requirements-completed: [PROG-01, LRN-04]

coverage:
  - id: D1
    description: "A reopened lesson without ?step= opens the screen the learner last saw; an explicit ?step= still wins"
    requirement: LRN-04
    verification:
      - kind: e2e
        ref: "tests/walker/resume.spec.ts (resume: a reopened lesson opens the saved screen; resume: an explicit ?step= wins)"
        status: pass
      - kind: unit
        ref: "src/content/runtime/LessonFrame.test.tsx#resume: the saved screen"
        status: pass
    human_judgment: false
  - id: D2
    description: "IndexedDB database tnk at version 1 with exactly eight tables, surviving a reload"
    requirement: PROG-01
    verification:
      - kind: unit
        ref: "src/progress/db.test.ts#opens database tnk at version 1 with the eight tables and the exact index strings"
        status: pass
      - kind: e2e
        ref: "tests/walker/resume.spec.ts (polls IndexedDB tnk lessonProgress)"
        status: pass
    human_judgment: false
  - id: D3
    description: "No streak, consecutive, missed, overdue or backlog key in any table or Zod row type"
    requirement: PROG-01
    verification:
      - kind: unit
        ref: "src/progress/no-streak.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Lessons run and progress lasts for the window when IndexedDB is missing or fails; blocked on versionchange"
    requirement: PROG-01
    verification:
      - kind: unit
        ref: "src/progress/db.test.ts (unavailable, failed open, blocked, persist cases)"
        status: pass
    human_judgment: false
  - id: D5
    description: "220 KB shell budget in JSON, DESIGN.md and ADR 0013; ts-fsrs and dexie-export-import only via import()"
    verification:
      - kind: unit
        ref: "scripts/adr.test.ts, scripts/design/perf-budget.test.ts, scripts/design/design-md.test.ts, src/progress/lazy-imports.test.ts"
        status: pass
      - kind: e2e
        ref: "npx playwright test -c playwright.walker.config.ts -g perf (shell / 157.6 KB, lesson route 249.6 KB)"
        status: pass
    human_judgment: false

duration: 18min
completed: 2026-11-29
plan_head_before: db091bcaf85378364a05ebcd64a15f976e71fdb5
plan_head_after: d9c8b07b250b51e63b53aef5949a40a08fe9a3ea
commits: 3
status: complete
---

# Phase 6 Plan 1: Local progress spine and resume Summary

**Dexie database `tnk` v1 (eight tables, memory fallback, blocked status) behind one ProgressStore, a route loader that reopens a lesson at the saved screen, and ADR 0013 lifting the shell budget to 220 KB gzip.**

## Performance

- **Duration:** about 18 min
- **Tasks:** 3 of 3
- **Files:** 25 changed in 3 commits (1709 insertions, 26 deletions, lockfile included)

## Accomplishments

- A learner who advances one screen and reopens `/learn/<id>` lands on that screen; the row is in IndexedDB `tnk.lessonProgress`. A `?step=` deep link still wins, and a saved id the lesson no longer has opens screen 1 (T-06-01).
- Schema version 1 is complete: eight tables with the D-02 index strings, strict Zod row schemas, and a closed settings key set so the export format in 06-03 needs no change.
- Storage never blocks a lesson: no IndexedDB or a failed open gives the memory store (status `unavailable`); another tab upgrading gives `blocked`; the first write asks `navigator.storage.persist()` once.
- The no-streak test reads keys from the Dexie index strings and from `z.toJSONSchema` of every row schema, with a planted-key self-test; the collector in `src/progress/no-streak.ts` is reusable by the export schema check in 06-03.
- ADR 0013 raises `shellEntryKbGzip` to 220 in the JSON, DESIGN.md section 8 and the lock tests. A guard fails a static `ts-fsrs` or `dexie-export-import` import (mutation checked by planting an import in `src/routes/home.tsx`).

## Task Commits

1. **Task 1: tracer, reopen a lesson at the saved screen** - `1eb75c7` (feat)
2. **Task 2: ADR 0013, 220 KB budget, lazy-import guard** - `d669974` (docs)
3. **Task 3: row schemas, no-streak guard, memory fallback, blocked status** - `d9c8b07` (feat)

Task 3 is TDD: the three test files were written first and run red (missing modules), then the implementation made them green; they landed in one commit with the code.

## Package legitimacy audit

All checked with `npm view <pkg>@<ver> repository.url dist.integrity scripts maintainers --json` before install. No package has a `preinstall`, `install` or `postinstall` script; `npm query ":attr(scripts, [postinstall])"` lists none after install. (fake-indexeddb has a repository-development `prepare` script, which npm does not run for a registry dependency.)

| Package | Version | Repository | Maintainers | Integrity prefix | Install scripts |
|---------|---------|------------|-------------|------------------|-----------------|
| dexie | 4.4.7 | github.com/dexie/Dexie.js | anders.ekdahl, dfahlander | sha512-wemFiCl3DTCn | none |
| dexie-react-hooks | 4.4.0 | github.com/dexie/Dexie.js | dfahlander | sha512-ObLXBS5+4BJU | none |
| dexie-export-import | 4.4.2 | github.com/dexie/Dexie.js | dfahlander | sha512-bvDkLkgvo1ZD | none |
| ts-fsrs | 6.0.1 | github.com/open-spaced-repetition/ts-fsrs | ishiko732 | sha512-0p24HPUDf1TH | none |
| @open-spaced-repetition/srs-kit | 1.0.1 (transitive of ts-fsrs) | github.com/open-spaced-repetition/ts-fsrs | joshdavham, jarrett-ye, ishiko732 | sha512-3lByXcLQjnso | none |
| fake-indexeddb (dev) | 6.2.8 | github.com/dumbmatter/fakeIndexedDB | dumbmatter | sha512-mpVW/HLUqwKX | none |

`npm ls ts-fsrs @open-spaced-repetition/srs-kit` prints `ts-fsrs@6.0.1` and `srs-kit@1.0.1`.

## ts-fsrs field names (confirmed)

Run against the installed 6.0.1 (`DefaultScheduler({ version: "FSRS-6", enableShortTerm: false })`). Card: `stability, difficulty, state, scheduleStatus, dueAt, lastReviewAt, cardId, reps, lapses, scheduledDays, learningStep`. Revlog: `stability, difficulty, dueAt, lastReviewAt, reviewTime, scheduleStatus, rating, state, cardId, scheduledDays, learningStep`. No difference from 06-RESEARCH. The stored `fsrs` object in the `cards` row omits `cardId` (it is the row key); the stored `revlog` omits it too (the row has `cardId`). `scheduleStatus` is a free string up to 20 characters because only `new` and `review` were observed.

## Decisions Made

- `LessonProgressRow.stage` is typed as the Lesson Loop stage union, so the frame passes the step's own stage.
- Review attempts require `lessonId` and `itemType`; the plan only said "lesson kinds require lessonId", so review is treated as one.
- `src/progress/schema.ts` carries its own small helpers (ISO instant, day, stage list) instead of importing `src/schemas/contracts.ts`, which pulls in the scene schema; a test keeps `LOOP_STAGES` equal to `LESSON_STAGES`.
- The loader's `shouldRevalidate` is exported from `LessonPage.tsx` and returned by the lazy route, so a `?step=` change does not run the loader.
- `LessonPage` splits into `LessonPage` (unknown id) and `KnownLesson` (`useLoaderData`), so the unknown-lesson tests still render under a plain `MemoryRouter`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `lazy` route result and `useLoaderData` outside a data router**
- **Found during:** Task 1
- **Issue:** `useLoaderData` throws under a plain `MemoryRouter`, which `states.test.tsx` uses for unknown lesson ids.
- **Fix:** hook moved into a `KnownLesson` child so the unknown-id branch never calls it.
- **Files modified:** `src/routes/learn/LessonPage.tsx`
- **Commit:** `1eb75c7`

**2. [Rule 2 - Missing critical] Loader revalidation on every screen change**
- **Found during:** Task 1
- **Issue:** React Router reruns loaders on search-param changes, which would put an IndexedDB read in front of every `?step=` navigation that the frame relies on being synchronous (`flushSync`).
- **Fix:** `shouldRevalidate` returns true only when `lessonId` changes; covered in `src/routes.test.ts`.
- **Commit:** `1eb75c7`

**3. [Rule 3 - Blocking] Added `src/progress/no-streak.ts`**
- **Issue:** Biome forbids exports from a test file, and the plan wants one collector shared with 06-03.
- **Fix:** collector lives in a small non-test module (test support, not imported by app code).
- **Commit:** `d9c8b07`

Other plan points were met as written. The LessonFrame static-markup test renders through a memory data router with a stub loader (the repo has no DOM test environment).

## Issues Encountered

- `npm run e2e -- -g "resume|perf"` fails under cmd because `|` is read as a pipe; the combined run used `npx playwright test -c playwright.walker.config.ts -g "resume|perf"` directly after the fixtures build. `npm run e2e -- -g "resume"` (the plan's command) passes.

## Verification

- `npx vitest run`: 111 files, 2010 passed, 11 skipped.
- `npm run typecheck` and `npm run lint`: exit 0.
- Walker, full run (`npx playwright test -c playwright.walker.config.ts`): 22 passed, including 2 resume tests. Perf: shell `/` 157.6 KB, `/tracks` 158.2 KB (budget 220); lesson route 249.6 KB (budget 300).
- Port 4174 only; port 5173 not used; no Python ran.

## Known Stubs

None. `src/progress/clock.ts` `setNowForWalker` has no caller yet by design (the fixtures-build hook arrives in 06-03).

## Threat Flags

None beyond the plan's register. No network write was added.

## Next Phase Readiness

Later plans can read and write through `getProgressStore()`. The memory fallback and the `onStoreStatus` subscription are ready for the "updated in another tab" panel. The changed-lesson same-stage fallback and notes arrive in 06-02, as planned.

## Self-Check: PASSED

- FOUND: src/progress/{clock,db,store,schema,lessonProgress,no-streak,testing}.ts, the four test files, tests/walker/resume.spec.ts, docs/decisions/0013-shell-budget-local-progress.md
- FOUND commits: 1eb75c7, d669974, d9c8b07
