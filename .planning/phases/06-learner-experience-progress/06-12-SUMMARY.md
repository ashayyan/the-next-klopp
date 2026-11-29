---
phase: 06-learner-experience-progress
plan: 12
subsystem: progress
tags: [review, queue, fsrs, interleave, snapshot, quiz-choice, review-mode, walker, reviews-due]
status: complete
requires:
  - phase: 06-learner-experience-progress
    provides: 06-03 profiles, seed and clock hooks, export/import
  - phase: 06-learner-experience-progress
    provides: 06-10 days.ts, fsrs.ts, answers.ts, studyDays.ts, settings reviewCap
provides:
  - "queue.ts: dueToday, buildQueue (retrievability order, cap, interleave), interleave, clampLimit, inBuild, todayQueue (learner-day snapshot in the queue setting)"
  - "answers.ts recordReview: FSRS review (Good only when correct and not shown), review log with shown, attempt kind review with itemType, study unit review, queue.answered"
  - "quiz-choice review mode: optional mode on every interaction, AnswerReport.shown, quiet Show the answer, neutral Here is the answer. panel"
  - "/review route (lazy chunk): ReviewPage, ReviewCard, ReviewDone; Card i of n today, Stop for today, Next card or Finish for today, done, stopped and empty views"
  - "reviews-due walker profile and tests/walker/review.spec.ts (8 tests)"
affects: [06-13, 06-14, 06-15, 06-16]

actuals:
  tokens: 20200
  tasks: 3
  commits: 3
plan_head_before: 6ea78e444a41f4c0fd0f777bdac065ee36d27cee
plan_head_after: 4d32fc1f18b9655cd145f55c864fee82790158a1

tech-stack:
  added: []
  patterns:
    - "The day's queue is stored once per learner day as { day, ids, answered } and every later read reuses it, so n never shrinks; an empty queue is not stored"
    - "No exported queue function returns a count of cards the cap left out (checked by the returned keys: answered, cards, day, ids)"
    - "A card is rendered by the registered interaction through InteractionSlot with mode review; the page owns the question h2, the radio group is named by it, and Next card"
    - "Inside a Dexie transaction a store read goes through a synchronous helper (queueOf); a nested async helper around the read ended the transaction early"

key-files:
  created:
    - src/progress/queue.ts
    - src/progress/queue.test.ts
    - src/routes/review/ReviewPage.tsx
    - src/routes/review/ReviewCard.tsx
    - src/routes/review/ReviewDone.tsx
    - src/routes/review/review.test.tsx
    - src/progress/profiles/reviews-due.test.ts
    - tests/walker/profiles/reviews-due.json
    - tests/walker/review.spec.ts
  modified:
    - src/progress/answers.ts
    - src/progress/answers.test.ts
    - src/progress/schema.ts
    - src/progress/settings.ts
    - src/progress/lessonProgress.ts
    - src/interactions/types.ts
    - src/interactions/quiz-choice/QuizChoice.tsx
    - src/interactions/quiz-choice/QuizChoice.test.tsx
    - src/content/runtime/InteractionSlot.tsx
    - src/routes.ts
    - src/routes.test.ts

key-decisions:
  - "Ties in the queue order are broken by due day then card id (plan and Pattern 12); card ids start with the lesson id, so tied cards of one lesson sort together before the interleave separates them"
  - "ReviewCard renders any card through InteractionSlot using the registry id of its item type; tap-pitch and arrange-shape cards therefore already open in lesson mode and report through onAnswer, and 06-13 adds their review mode (Show the answer, the review look)"
  - "A card whose activity fails to load calls onDone, which shows Next card without recording, so the learner is never stuck"
  - "Done and stopped copy is singular for one card (1 card today. It comes back on the day it helps most. / You stopped after 1 card.)"
  - "An empty queue is not written to the queue setting, so a card that becomes due later the same day (an import) still appears"
  - "recordReview checks the stored card's lastReviewAt against the card it was given; if another tab reviewed it meanwhile the schedule is kept and only the attempt, the study unit and the queue are written"
  - "The reviews-due profile holds four cards all answered Good on 2026-12-07 (FSRS-6 with fuzz gives due 2026-12-10 for each); the walker sets timezoneId Asia/Riyadh so the learner day does not depend on the machine"

patterns-established:
  - "queueOf(row) and readQueue(store) in settings.ts read the queue row through queueValueSchema"
  - "Walker review helpers: seed with tnk-profile and tnk-now, then goto /review; the card carries data-review-card=<lessonId>/<itemId> so a test finds its answer key in the manifest"

requirements-completed: [PROG-02]

duration: 55min
completed: 2026-11-29
---

# Phase 6 Plan 12: Review queue and /review Summary

**A capped, interleaved FSRS queue and a `/review` route that shows one card and one decision at a time, with Stop for today always on screen and a calm end in every case.**

## What was built

- Tracer (Task 1, `5d202e4`): the queue module, `recordReview`, review mode on `quiz-choice`, the lazy `/review` route (loader reads the `reviewCap` setting and `?limit=`), `ReviewPage`, `ReviewCard`, `ReviewDone`, the `reviews-due` profile and the first walker test (answer card 1, see the feedback, press Next card, see Card 2 of 4).
- Queue and answer tests (Task 2, `ee6e6e8`): cap of 15 from 20 due cards, interleave by lesson then track, the learner-day snapshot, limit clamp, not-in-build cards left out before the cap, no overflow field; `recordReview` grading (Good, Again, shown), attempt kind review, queue answered, second-tab guard, all-or-nothing.
- Endings and the walker pass (Task 3, `4d32fc1`): review-mode tests for `quiz-choice`, ending-copy tests, and the walker tests finish the queue, stop after one card (through Show the answer), stop before any card, nothing due, limit 3, keyboard only, and axe plus layout at 375, 768 and 1440.

## Measured

- `npx vitest run`: 2415 passed, 11 skipped. `npm run typecheck` and `npm run lint` exit 0.
- Full `npm run e2e`: 81 passed (73 before; eight new review tests, zero axe violations at the three widths).
- Build: shell chunk 167.3 KB gzip (budget 220); `/review` is its own lazy chunk (`ReviewPage`); `lazy-imports.test.ts` passes, so ts-fsrs stays out of the shell.
- Walker pages show only i and n on a card, n on the done view and k on the stopped view (test `pageNumbers` outside the card content).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `recordReview` ended its own Dexie transaction early**
- **Found during:** Task 2 (the new answers tests failed with `PrematureCommitError`).
- **Issue:** the queue row was read through a helper `async` function (`withAnswered`, which awaited `readQueue`, which awaited the store). Two async layers around a store read inside a transaction let it commit before the next write.
- **Fix:** read the row with `await tx.settings.get("queue")` in the transaction body and pass it to synchronous helpers (`queueOf`, `withAnswered`). `readQueue` stays for reads outside a transaction.
- **Files modified:** src/progress/answers.ts, src/progress/settings.ts
- **Commit:** ee6e6e8

**2. [Plan wording] Singular copy and the stored empty queue**
- Done and stopped lines read "1 card" and "It comes back" for one card; an empty queue is not stored. Same output as the plan for two or more cards.

**3. [Plan wording] Task file lists**
- `ReviewDone.tsx` with the done and empty views went into Task 1 (the page imports it); Task 3 added the review-mode and ending tests and the walker pass. `InteractionSlot.tsx` also gained a `mode` prop and `settings.ts`, `schema.ts` and `lessonProgress.ts` small readers (`queueOf`, `queueValueSchema`, `finishedLessonIds`), none of which the plan listed.

**Total deviations:** 3 (1 bug auto-fixed, 2 wording). **Impact:** none on scope.

## Open for the learner and later plans

- The cap of 15 is a deliberate trade when intake exceeds it. The learner confirms the default at the Phase 6 UAT (manual-only row in 06-VALIDATION.md).
- Pitch cards (`tap-pitch`, `arrange-shape`) already appear in the queue and render through the registry in lesson mode; their review mode (Check shape, Show the answer, the review look) and the overflow spreading are 06-13.
- The page has no loading skeleton: the route loader reads local storage before the first render (a few milliseconds), and a failed read gives an empty queue, which shows "No reviews today". Long question and lesson titles wrap (`break-words`); the walker checks no horizontal scroll at 375.

## Known Stubs

None.

## Threat Flags

None. No network surface added. T-06-34 mitigated: a card whose retrievability is not a finite number (or throws) is left out of the queue (`buildQueue`); T-06-35 mitigated: the queue is computed once per learner day and stored as at most 30 ids.

## Self-Check: PASSED

- Files exist: src/progress/queue.ts, src/progress/queue.test.ts, src/routes/review/ReviewPage.tsx, ReviewCard.tsx, ReviewDone.tsx, review.test.tsx, src/progress/profiles/reviews-due.test.ts, tests/walker/profiles/reviews-due.json, tests/walker/review.spec.ts.
- Commits `5d202e4`, `ee6e6e8`, `4d32fc1` are on `gsd/phase-06-learner-experience-progress`.
