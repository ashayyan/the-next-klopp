---
phase: 06-learner-experience-progress
plan: 10
subsystem: progress
tags: [fsrs, ts-fsrs, learner-day, dexie, attempts, cards, study-days, answers, lesson-complete, walker]
status: complete
requires:
  - phase: 06-learner-experience-progress
    provides: 06-01 store, strict row schemas, lazy-imports guard, ts-fsrs install
  - phase: 06-learner-experience-progress
    provides: 06-02 lessonProgress rows, resume, finishedAt reader
  - phase: 06-learner-experience-progress
    provides: 06-08 and 06-09 tap-pitch and arrange-shape interactions
provides:
  - "days.ts: dayKey (04:00 rollover, wall-clock hours, learner's time zone), learnerDayDate (noon UTC), monthKey, daysBetween"
  - "fsrs.ts (import() only): FSRS-6 scheduler, answerCard, retrievability, toStored/fromStored in learner-day space, modelVersion on every card and log"
  - "answers.ts: recordAnswer, one transaction over attempts, cards, reviewLogs, studyDays and settings"
  - "studyDays.ts: recordStudyUnit (inside a transaction) and recordStudyUnitNow, lastUnit setting, minutes stored never shown"
  - "AnswerReport and onAnswer on every interaction; useAnswerTimer"
  - "quiz-choice, predict-then-reveal, tap-pitch and arrange-shape (main and text versions) report their first check"
  - "finishedAt written on finish; cardsBefore from the route loader; reviewLineFor and the muted complete-view line"
  - "tests/walker/answers.spec.ts"
affects: [06-11, 06-12, 06-13, 06-14, 06-15, 06-16]

actuals:
  tokens: 17400
  tasks: 3
  commits: 3
plan_head_before: ccd86c784fc0946d8a5dc5076a94eed657fb8c39
plan_head_after: 4de529a4bde0fa5e5a112fbf9cad5e7febaa447d

tech-stack:
  added: []
  patterns:
    - "The scheduler is resolved (await import, DefaultScheduler) before any Dexie transaction opens; the transaction then holds only Dexie awaits"
    - "The scheduler only sees learner-day dates (noon UTC of the day key); real instants live in reviewLogs.reviewedAt and attempts.at"
    - "Interactions report one AnswerReport on the first check; the frame binds lesson, step and stage and stores it fire and forget"
    - "Task hooks (useTapTask, useShapeTask) call onAnswer from the same layout effect that calls onDone, so both versions of an interaction report once"
    - "Frame finish awaits the answers still being written, so the complete view names its cards at first paint (no layout shift)"

key-files:
  created:
    - src/progress/days.ts
    - src/progress/days.test.ts
    - src/progress/fsrs.ts
    - src/progress/fsrs.test.ts
    - src/progress/answers.ts
    - src/progress/answers.test.ts
    - src/progress/studyDays.ts
    - src/interactions/answerTimer.ts
    - tests/walker/answers.spec.ts
  modified:
    - src/interactions/types.ts
    - src/content/runtime/InteractionSlot.tsx
    - src/interactions/quiz-choice/QuizChoice.tsx
    - src/interactions/predict-then-reveal/PredictThenReveal.tsx
    - src/interactions/tap-pitch/TapPitch.tsx
    - src/interactions/tap-pitch/TapPitchFallback.tsx
    - src/interactions/arrange-shape/ArrangeShape.tsx
    - src/interactions/arrange-shape/ArrangeShapeFallback.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/LessonComplete.tsx
    - src/routes/learn/LessonPage.tsx
    - src/progress/lessonProgress.ts

key-decisions:
  - "The learner day is read from wall-clock hours (before 04:00 local means the day before), not by subtracting four hours from the instant, so a daylight-saving change cannot move the boundary (a unit test on New York's spring-forward day caught the first version)"
  - "FSRS-6 measured on a new card with fuzz on and no learning steps: Good is due in 3 days, Again in 1 day (matches the research)"
  - "A review card is created only for an item referenced by a lock-in step with no card yet; a replayed lesson records the attempt and leaves the card alone (card write is re-checked inside the transaction)"
  - "An answer is also the study unit of its screen (one unit, recorded in the answer's transaction); the frame counts a screen it was not answered on when the learner leaves it, once per visit, and never a hook screen"
  - "The complete-view line uses the cards made this visit for k, and the cardsBefore count only for the reminder; so a lesson answered across two visits still names the cards the second visit added"
  - "saveLessonProgress now reads and writes in one transaction, so a checkpoint started earlier cannot overwrite finishedAt with a row read before it was written"

patterns-established:
  - "recordAnswer(input, store?) takes the store as an optional argument so tests run on fake-indexeddb"

requirements-completed: [PROG-02, PROG-06]

duration: 70min
completed: 2026-11-29
---

# Phase 6 Plan 10: Answers, attempts and FSRS cards Summary

**Every prediction and answer is stored per skill, and each lock-in answer becomes an FSRS-6 card with its first review, all in one Dexie transaction.**

## What was built

- Learner-day module, lazy ts-fsrs adapter and `recordAnswer` (Task 1, `959965b`), with quiz-choice reporting, the study unit, `finishedAt`, `cardsBefore` and the complete-view line.
- Tests for the day boundary, the adapter and the atomic write (Task 2, `763d765`).
- Predictions, tap-pitch and arrange-shape report attempts; screens past the hook count the day (Task 3, `4de529a`).

## Measured

- New card, FSRS-6, no learning steps, fuzz on: Good gives `scheduledDays` 3 (due D+3), Again gives 1 (due D+1).
- Day boundary (Asia/Riyadh): 23:30 and 03:30 the next calendar day are one learner day; 03:59 is the old day, 04:00 the new one.
- Shell budget: `/` 170.3 KB gzip (budget 220); lesson route 265.0 KB (budget 300). ts-fsrs is not in the shell (`lazy-imports.test.ts` passes).
- Full `npm run e2e`: 69 passed. `npx vitest run`: 2352 passed, 11 skipped. `npm run typecheck` and `npm run lint` exit 0.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] dayKey drifted on a daylight-saving day**
- **Found during:** Task 2 (the New York spring-forward case)
- **Issue:** subtracting four absolute hours from the instant put the boundary at 05:00 local on a spring-forward day.
- **Fix:** read the local hour with Intl and step back one calendar day when it is before 04:00.
- **Files modified:** src/progress/days.ts
- **Commit:** 763d765

**2. [Rule 1 - Bug] A late checkpoint could erase finishedAt**
- **Found during:** Task 1 (finish writes `finishedAt` while screen checkpoints still read-then-write)
- **Issue:** `saveLessonProgress` read the row and wrote it in two separate steps, so an earlier read could overwrite a newer `finishedAt`.
- **Fix:** one `store.transaction` around the read and the write.
- **Files modified:** src/progress/lessonProgress.ts
- **Commit:** 959965b

**3. [Plan wording] Complete-view line counts**
- The plan chose "already in your reviews" whenever `cardsBefore` is above 0. A lesson answered across two visits would then hide the cards the second visit made. The line now shows the cards made this visit when there are any, and the reminder only when there are none and cards existed before. Singular copy ("1 question ... joins") added for k = 1. Same output as the plan for a first finish and for a replay.

**4. [Plan wording] Second walk in the walker**
- A replayed lesson keeps the step CTA on answered screens (06-02), so `pointerPass` (which asserts one primary before the answer) cannot walk it twice. The spec's `replay()` answers each interaction again and presses the step nav's own button, and also asserts the lesson reopens at screen 1 with no resume note, which proves `finishedAt` works.

**Total deviations:** 4 (2 bugs auto-fixed, 2 wording adjustments). **Impact:** none on scope.

## Known limits

- The memory store (browser without IndexedDB) does not roll back a failed transaction; a failed card write there would leave the attempt behind. The memory store is a fallback and has no await gaps, so only a thrown write can do this.
- `studyDays.minutes` rounds each unit to whole minutes, so short units add 0. Stored, never shown (plan).

## Known Stubs

None.

## Threat Flags

None. No network write added; the rows stay in local IndexedDB (T-06-31 accepted).

## Self-Check: PASSED

- Files created exist: src/progress/days.ts, fsrs.ts, answers.ts, studyDays.ts, their tests, src/interactions/answerTimer.ts, tests/walker/answers.spec.ts.
- Commits `959965b`, `763d765`, `4de529a` are on `gsd/phase-06-learner-experience-progress`.
