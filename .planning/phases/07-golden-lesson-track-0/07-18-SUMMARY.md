---
phase: 07-golden-lesson-track-0
plan: "18"
subsystem: placement-home-integration
tags: [placement, skip-link, quick-check, home, homeAction, tour, track-zero]

requires:
  - phase: 07-golden-lesson-track-0
    provides: placement store and states (07-05, 07-08), the app tour build data `appTour` (07-16), the shipped golden lesson pitch-dimensions (07-13)
provides:
  - quickCheckOffer (pure) and the loader check that offers "Skip to the quick check" on a not-started lesson whose concepts are all Known
  - the `?skip=quick` path in LessonFrame (finish at the last lock-in screen, exact word only)
  - the `placement` case in homeAction (once, after the tour) and the hand-read `placementStarted` field of the home snapshot
  - the walker profile placement-known and tests/walker/skip-link.spec.ts
affects: [07-19, 07-20, 07-21]

actuals:
  tokens: 36000
  tasks: 2
  commits: 2
plan_head_before: 4604fd071c0a5263cff543452188ed20dfafe0ff
plan_head_after: 8c622a2

tech-stack:
  added: []
  patterns:
    - "The lesson loader reads the raw `placement` settings row and imports the placement code only when the learner has answers or overrides, so a lesson visit without placement pays one row read and no bytes"
    - "Home reads the placement row by hand (placementStartedOf); a guard test forbids a static import of src/placement or src/progress/schema.ts from home.tsx and homeSnapshot.ts"
    - "The tour is identified from build data (`appTour`), never by a literal id in the shell (content-leak gate)"

key-files:
  created:
    - src/placement/quickCheck.ts
    - src/placement/quickCheck.test.ts
    - src/placement/offer.ts
    - src/progress/profiles/placement-known.test.ts
    - tests/walker/profiles/placement-known.json
    - tests/walker/skip-link.spec.ts
  modified:
    - src/routes/learn/LessonPage.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/LessonFrame.test.tsx
    - src/content/runtime/ResumeNote.tsx
    - src/content/runtime/stages.ts
    - src/content/homeAction.ts
    - src/content/homeAction.test.ts
    - src/content/nextAction.test.ts
    - src/progress/homeSnapshot.ts
    - src/progress/homeSnapshot.test.ts
    - src/progress/lazy-imports.test.ts
    - src/routes/home.tsx
    - src/routes/home.test.tsx

key-decisions:
  - "The offer ends when any placement part is opened or another Track 0 lesson (the Lesson Loop) is finished. The rule reads the track id of the build's lessons, not the loop lesson's id: that lesson is still a draft and its id in the shell would trip the content-leak gate"
  - "homeAction takes `tourId` (from build data) and `placementStarted` as optional inputs; absent means no placement case, so every existing caller keeps its Phase 6 order"
  - "An unreadable store gives placementStarted true, so home falls back to the Phase 6 order and shows the storage line"
  - "A Track 0 next lesson reads \"Start here: {title with a lower-case first letter}\"; the existing home tests that expected \"Start: What is football?\" for a Track 0 fixture now expect the D-14 label (a changed requirement, not a weakened check)"

requirements-completed: [T0-01, T0-02]

coverage:
  - id: D1
    description: "Skip offer on screen 1 of a not-started lesson whose concepts are all Known; resume note wins the slot; no offer without placement; link wraps below the sentence at 375"
    requirement: "T0-02"
    verification:
      - kind: e2e
        ref: "tests/walker/skip-link.spec.ts"
        status: pass
      - kind: unit
        ref: "src/placement/quickCheck.test.ts, src/content/runtime/LessonFrame.test.tsx#skip to the quick check"
        status: pass
    human_judgment: false
  - id: D2
    description: "skip=quick opens the first lock-in screen with the status line; answering the three lock-in items finishes the lesson, writes finishedAt, makes three cards and no doneStepIds for skipped screens; any other word changes nothing"
    requirement: "T0-02"
    verification:
      - kind: e2e
        ref: "tests/walker/skip-link.spec.ts"
        status: pass
      - kind: unit
        ref: "src/content/runtime/LessonFrame.test.tsx (finishIndex, exact word)"
        status: pass
    human_judgment: false
  - id: D3
    description: "homeAction placement case: tour not finished, tour finished and placement untouched, a part opened, the loop lesson finished, resume and reviews first"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "src/content/homeAction.test.ts#Find your starting point, once"
        status: pass
    human_judgment: false
  - id: D4
    description: "Home reads the placement row by hand, never throws on a malformed row, and imports no placement module or schema; shell entry stays under budget"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "src/progress/homeSnapshot.test.ts, src/progress/lazy-imports.test.ts"
        status: pass
      - kind: e2e
        ref: "walker perf pass: shell / 211.8 KB gzip (budget 220)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Walker proof that a fresh profile's home primary is Start here: how this app works and that it becomes Start part 1: The game after the tour, at 320 wrap"
    requirement: "T0-01"
    verification:
      - kind: e2e
        ref: "07-20 walks both once the tour lesson is in the fixtures build; unit tests with a mocked build cover the strings now"
        status: pending
    human_judgment: false

duration: about 1.5 h
completed: 2026-11-30
status: complete
---

# Phase 7 Plan 18: Skip to the quick check and the home first visit Summary

**A learner whose placement map says a lesson's ideas are all Known gets a quiet "Skip to the quick check" link on screen 1 that lands on the lock-in questions and finishes the lesson from there; home starts a new learner on the tour and offers "Find your starting point" once after it, all through pure, tested selectors.**

## Accomplishments

- **Skip link (Task 1, tracer).** `quickCheckOffer(lesson, stateOf, started)` is pure: all concepts Known (an override counts), not started, and a lock-in screen to land on, else null. The lesson loader reads the raw `placement` settings row and imports `src/placement/offer.ts` only when the row holds answers or overrides, and only for a lesson with no saved progress. `LessonFrame` shows the sentence "Your starting-point map says you know this." and, 8 px later, the standalone link "Skip to the quick check" (wraps below 480 px) on screen 1; a resume note wins the slot. With `?skip=quick` (exact word) the slot reads "Quick check: answer these to finish the lesson." and the last lock-in screen's button finishes the lesson through the existing `finish()` (`finishIndex` in `stages.ts`). Lock-in answers record and make cards as without the flag; skipped screens write no `doneStepIds`. Nothing is hidden or marked finished by placement.
- **Home (Task 2).** `homeAction` gains `{ kind: "placement" }` after resume and reviews and before next, offered while the tour is finished, no placement part was opened and no other Track 0 lesson is finished. `homeSnapshot` reads the placement row by hand (`placementStartedOf`), never throws, and says started when the store is unreadable. `home.tsx` renders h1 "Find your starting point", context "4 short parts, about 3 min each. No score.", the one primary "Start part 1: The game" to `/start/placement/the-game`, and labels a Track 0 next lesson "Start here: {title, first letter lower-cased}". The tour's context line reads "About 5 min." from its `durationMin` 5.
- **Guard.** `lazy-imports.test.ts` fails a static import of `src/placement/*` or `src/progress/schema.ts` (type-only and `import()` allowed) from `home.tsx` or `homeSnapshot.ts`.
- **Profile and walker.** `placement-known` (the-game finished, pitch-dimensions Known, no lesson progress, synthetic dates). `skip-link.spec.ts` has five tests: offer on screen 1 with axe, link to the lock-in screens with the status line and three cards and a finished row, resume note instead of the link, no offer without placement, wrap below the sentence at 375.

## Verification

| Check | Result |
|-------|--------|
| `npx vitest run` (whole suite) | 196 files, 3173 passed, 11 skipped |
| `npm run typecheck`, `npm run lint` | exit 0 |
| `node scripts/validate-content.ts` | 6 lessons checked, no problems |
| `npm run e2e` (fixtures build, port 4174) | 240 passed, 0 failed (235 before, +5 skip-link) |
| `npm run e2e -- -g "skip link"` / `-g "home"` | 5 passed / 13 passed |
| `npm run build:vercel` | `bundle ok: 119 files` (117 before; one new lazy chunk and a chunk split) |
| Shell entry JS (walker perf) | **211.8 KB gzip on `/`** (before 211.4), 210.1 on `/tracks` (unchanged); budget 220 |
| Lesson route JS (walker perf) | **299.3 KB gzip on pitch-dimensions** (before 298.6); budget 300 |
| python | never run |

Budget: this plan took 0.7 KB of the lesson route (the loader's raw-row check, the note component and the finish point) and 0.4 KB of the shell (the placement case strings and the snapshot field). **0.7 KB of the lesson route budget is left for 07-19 and 07-20.** No budget was changed. The note component was not made lazy because its arrival would shift the title on a lesson that offers it (CLS).

## Deviations from Plan

**1. [Rule 3 - Blocking] The "loop lesson finished" exit reads the track, not the lesson id**
- **Found during:** Task 2 design, against the content-leak gate (07-17 hit it with a draft title).
- **Issue:** `the-lesson-loop` is a draft; its id in `homeAction.ts` would be a literal in the shell bundle.
- **Fix:** the offer ends when any other lesson of track `t00-start-here` than the tour is finished; the tour id comes from `appTour` build data. Today that other lesson is the Lesson Loop, so behaviour is as D-37 states. Unit tests pin each boundary.

**2. `src/placement/offer.ts` added (not in the plan's file list)**
- The loader's lazy side: reads the placement value and the build's items and calls `quickCheckOffer`. Needed so the loader imports the content slice only when the learner has placement data.

**3. `finishIndex` in `stages.ts`**
- The finish point (last screen, or last lock-in screen under `skip=quick`) is a pure function so it is unit-tested; the button itself waits for the answer, so static markup cannot show its label.

**4. Existing home tests updated for D-14**
- Three assertions expected "Start: What is football?" for a Track 0 lesson; they now expect "Start here: what is football?". The plan sets this label; no check was loosened.

## Known Stubs

None.

## Deferred findings (for 07-20 and 07-21)

- The home placement case and the fresh-profile tour primary are proven by unit tests with a mocked build; the walker proof waits until the tour lesson is in the fixtures build (07-20), as the plan says. The 320 px wrap of "Start part 1: The game" and the context line rides on the existing home overflow pass, which has no placement state yet.
- With the store blocked, home falls back to the Phase 6 order and the storage line (unit tested); no walker test seeds that state with a finished tour.
- The recap card (after a gap) still points at the next lesson, not at placement: the placement offer shows on a plain home only.

## Threat Flags

None beyond the plan's register. T-07-41: exact-word `skip=quick`; the lock-in answers are still required. T-07-42: `placementStartedOf` checks types and never throws. T-07-43: guard test and the walker perf pass hold the shell at 211.8 KB. T-07-SC: no npm install.

## Self-Check: PASSED

Files present: src/placement/{quickCheck.ts,quickCheck.test.ts,offer.ts}, src/progress/profiles/placement-known.test.ts, tests/walker/profiles/placement-known.json, tests/walker/skip-link.spec.ts. Commits 8e742ff and 8c622a2 are on branch gsd/phase-07-golden-lesson-track-0.
