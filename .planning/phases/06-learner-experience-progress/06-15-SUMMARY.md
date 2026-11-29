---
phase: 06-learner-experience-progress
plan: 15
subsystem: ui
tags: [home, recap, resume, reviews, progress-summary, storage-errors, walker, a11y]
requires:
  - phase: 06-learner-experience-progress
    provides: ProgressStore and row schemas (06-01), study-day units and lastUnit (06-10), review queue, cap and once-a-day start (06-12, 06-13), days counts and settings (06-14), seeded walker profiles (06-03, 06-11, 06-14)
provides:
  - "Home shows exactly one primary action from real progress: Resume, today's reviews, Start next lesson, else Browse the tracks"
  - "A warm recap after a gap (Picking up from last time, Welcome back from 7 learner days) with a cue naming the lesson, rail label, screen and step heading, and one easy first step; the gap is never returned, stored or shown"
  - "src/content/homeAction.ts, src/progress/recap.ts, src/progress/homeSnapshot.ts, src/progress/homeReviews.ts, src/progress/dueCards.ts, src/routes/home/RecapCard.tsx"
  - "stepHeadings slice of virtual:tnk-lessons and stepHeading() in src/content/lessons.ts"
  - "Home days line under the links, the unavailable storage line and the blocked-upgrade panel"
  - "tests/walker/home.spec.ts (9 tests)"
affects: [06-16, 06-17]

plan_head_before: a8779c90ce7bef55b97b5bec13bf55b56cf5f437
plan_head_after: 747a5aee9cb10faa8b0086f70570d9109dc1f505
status: complete
actuals:
  tokens: 20500
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Home route loader returns a plain snapshot; HomeView renders from it, so the view is unit-testable without a data router"
    - "The review-queue machinery (queue, settings, zod schemas, once-a-day start) loads through import() only when a card is due, keeping the home shell under 220 KB gzip"
    - "Recap and homeAction are pure functions over the snapshot and build content; titles and headings always come from the build (T-06-40)"

key-files:
  created:
    - src/content/homeAction.ts
    - src/content/homeAction.test.ts
    - src/progress/recap.ts
    - src/progress/recap.test.ts
    - src/progress/homeSnapshot.ts
    - src/progress/homeReviews.ts
    - src/progress/dueCards.ts
    - src/routes/home/RecapCard.tsx
    - tests/walker/home.spec.ts
  modified:
    - src/routes/home.tsx
    - src/routes/home.test.tsx
    - src/routes.ts
    - src/routes.test.ts
    - src/content/nextAction.ts
    - src/content/nextAction.test.ts
    - src/content/lessons.ts
    - src/mdx.d.ts
    - src/progress/queue.ts
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - scripts/lib/content/curriculum.test.ts
    - .planning/phases/06-learner-experience-progress/deferred-items.md

key-decisions:
  - "nextAction() skips lessons already in the completed set, so a finished lesson is never its own next step (it also fixes the review-done next step)"
  - "homeAction adds a browse case (lessons exist but none can start) with the heading Choose your next lesson, because the spec's four cases leave that state undefined"
  - "The home loader reads store, study days and the lastUnit by hand; the queue, settings and zod schemas load through homeReviews.ts only when a card is due, so a fresh first load stays at 207 KB gzip against the 220 KB budget"
  - "The recap shows on every visit of a learner day until one study unit exists that day (stateless: last study day before today), not only on the first visit"
  - "The cue prefers the stored lastUnit when it is from the last study day, and otherwise reads the saved places (an unfinished lesson, else the latest finished one); a recap with no cue is not shown"
  - "The home primary carries data-primary so the one-primary check is real (Button had no such attribute)"

patterns-established:
  - "dueCards.ts holds the pure due-card and in-build tests, re-exported by queue.ts, so callers that only need them do not load the settings schemas"

requirements-completed: [PROG-05, PROG-03]

coverage:
  - id: D1
    description: "Home shows exactly one primary action chosen in order: resume an unfinished lesson, today's reviews, the next lesson, else browse the tracks"
    requirement: PROG-05
    verification:
      - kind: unit
        ref: "src/content/homeAction.test.ts (resume over reviews over next, all-done, empty, browse, fixtures fallback) and src/routes/home.test.tsx (one primary per case)"
        status: pass
      - kind: e2e
        ref: "tests/walker/home.spec.ts (home: resume, reviews due, next lesson, nothing due, one primary)"
        status: pass
    human_judgment: false
  - id: D2
    description: "After a gap the first visit of a new learner day shows a recap, Picking up from last time or Welcome back from 7 days, with one cue naming the exact screen and one easy first step; the number of days away is never shown or stored"
    requirement: PROG-05
    verification:
      - kind: unit
        ref: "src/progress/recap.test.ts (6 versus 7 days, no gap field, three cue variants, three first steps)"
        status: pass
      - kind: e2e
        ref: "tests/walker/home.spec.ts (home: welcome back after a week and home: picking up after two days: cue text, no banned phrase, no day count)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The overflow rescheduling runs before the queue is built, so the day's count is the capped queue"
    requirement: PROG-05
    verification:
      - kind: e2e
        ref: "tests/walker/home.spec.ts (welcome back: seven cards due, five due after the home load, seven kept)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Home shows Days learned this month and in total with the Your progress link, hidden while no day is learned"
    requirement: PROG-03
    verification:
      - kind: unit
        ref: "src/routes/home.test.tsx (days summary hidden and shown)"
        status: pass
      - kind: e2e
        ref: "tests/walker/home.spec.ts (home: nothing due reads 2 and 16, link opens /progress; home: next lesson shows none)"
        status: pass
    human_judgment: false
  - id: D5
    description: "With IndexedDB blocked a status line says progress lasts until the window closes and lessons still run; a blocked upgrade shows The app was updated in another tab with Reload page"
    verification:
      - kind: unit
        ref: "src/routes/home.test.tsx (storage errors: unavailable line, blocked danger panel with one primary)"
        status: pass
      - kind: e2e
        ref: "tests/walker/home.spec.ts (home: private window: indexedDB removed, line shown, lesson opens)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Home and the recap pass axe at 375, 768 and 1440 and do not scroll sideways at 320; review:screens passes both themes for the recap and the plain case"
    verification:
      - kind: e2e
        ref: "tests/walker/home.spec.ts (home: axe, layout and long text)"
        status: pass
      - kind: command
        ref: "npm run review:screens -- (away-8-days recap, all-done plain) --fixtures --theme both: REVIEW: PASS, 0 fail, 0 warn"
        status: pass
    human_judgment: true
  - id: D7
    description: "The home route stays under the 220 KB shell budget"
    verification:
      - kind: e2e
        ref: "tests/walker/walker.spec.ts shell entry JavaScript on / (perf): 206.9 KB gzip"
        status: pass
    human_judgment: false
---

# Phase 6 Plan 15: Home with real progress, recap and storage errors Summary

**Home now offers exactly one next action from real progress and, after a gap, a warm recap that names the exact screen the learner left and one easy first step, without ever counting the days away.**

## Performance

- **Duration:** about 35 minutes
- **Started:** 2026-11-29T13:25Z
- **Completed:** 2026-11-29T14:00Z
- **Tasks:** 3 (1 tracer, 2 auto)
- **Files modified:** 22

## Accomplishments

- Tracer: a route loader reads a progress snapshot before the first render; the mid-lesson profile shows the lesson title, "Predict, screen 4 of 9. About N min left." and one "Resume: ..." button that opens the saved screen.
- `homeAction` chooses resume, reviews, next, all-done, browse or empty; `nextAction` keeps its signature and now skips finished lessons.
- `recap` returns a heading, one cue and one first step. The gap is read once for the heading and goes no further; a test asserts the result has exactly the keys `heading`, `cue` and `primary`.
- `stepHeadings` joins the virtual module (parsed from each lesson's MDX with the validator's own step extractor), so the cue names the current heading of the saved screen.
- The days line, the unavailable storage line and the blocked-upgrade panel are on home; nine walker tests cover every case.

## Task Commits

1. **Task 1: home offers Resume for the unfinished lesson from storage** - `501552b` (feat, tracer)
2. **Task 2: recap, homeAction cases and the step-heading slice** - `243e8a6` (feat)
3. **Task 3: recap card, days summary, storage errors and the walker home passes** - `747a5ae` (feat)

## Verification

- `npm test`: 147 files, 2538 passed, 11 skipped.
- `npm run e2e` in full: 99 passed (9 are the home tests). Shell entry JavaScript on `/`: 206.9 KB gzip (budget 220), `/tracks` 171.9 KB.
- `npm run typecheck`, `npm run lint`, `npm run validate` exit 0; `npm run build:vercel` bundle ok (71 files).
- Tracer gate: `home: resume` was re-run end to end before Tasks 2 and 3 expanded the page, and again in the full run.
- `npm run review:screens` on the fixtures build, both themes, for the Welcome back recap (`away-8-days`) and the plain "Nothing due today" case (`all-done`): `REVIEW: PASS`, 0 fail, 0 warn. Captures were looked at by the tool's checks only; none are committed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Home was over the shell budget with the store loaded (233.7 KB against 220 KB)**
- **Found during:** Task 1 (perf pass after the tracer)
- **Issue:** The loader reads Dexie, and the queue, settings and zod schemas rode along in the same chunk (58 KB gzip).
- **Fix:** Added `dueCards.ts` (pure due-card tests, re-exported by `queue.ts`), `homeReviews.ts` (loaded by `import()` only when a card is due) and a hand-written `lastUnit` reader, so a first load carries no zod and no queue code. Home is at 206.9 KB.
- **Files modified:** `src/progress/dueCards.ts`, `src/progress/homeReviews.ts`, `src/progress/homeSnapshot.ts`, `src/progress/queue.ts`
- **Commit:** `501552b`

**2. [Rule 1 - Bug] `nextAction` could offer a finished lesson again**
- **Found during:** Task 1 (real progress now feeds the completed set)
- **Issue:** It checked only prerequisites, so with `fx-a` finished and no later lesson it still returned `fx-a`.
- **Fix:** It skips ids in the completed set; one test added. The same fix applies to the review-done next step.
- **Files modified:** `src/content/nextAction.ts`, `src/content/nextAction.test.ts`
- **Commit:** `501552b`

### Plan-shape choices (not bugs)

- A `browse` case ("Choose your next lesson", "The tracks page shows every lesson and where it sits.") covers lessons that exist but cannot start; the spec's four cases leave it open.
- The existing home test "a fixtures-only build shows the empty state" changed on purpose: the plan's fixtures fallback now offers the first unfinished fixture lesson there.
- `home.tsx` exports `HomeView` and a `loader`; the default export reads loader data. This lets the unit test render without a data router.
- Added `data-primary` to the home button; `Button` had no such attribute, so the plan's "exactly one `[data-primary]`" check needed it.

**Total deviations:** 2 auto-fixed. **Impact:** none on the plan's goal.

## Known Stubs

None.

## Deferred

- The UI-SPEC also lists the two storage-error states on `/progress`; 06-15's file list covers home only. Recorded in `deferred-items.md` ("From 06-15").
- No 40-character lesson exists in the fixtures build, so the long-title wrap is covered by a rendered unit test (`break-words`, `min-w-0`) and the walker's 320 px overflow check on fixture titles. Also in `deferred-items.md`.
- 06-17 owns the repo-wide banned-phrase scan; the walker home tests already assert none of those phrases appear on home.

## Threat Flags

None. T-06-40 (stored ids not in the build): `homeSnapshot` keeps only rows whose lesson is in the build and titles and headings come from build data. T-06-41 (blocked or unavailable IndexedDB): the status line and the blocked panel replace a broken home, and lessons run on the memory store (walker `home: private window`).

## Self-Check: PASSED
