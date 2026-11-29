---
phase: 06-learner-experience-progress
plan: 13
subsystem: progress
tags: [review, queue, overflow, fsrs, tap-pitch, arrange-shape, review-mode, day-start, walker, away-8-days]
status: complete
requires:
  - phase: 06-learner-experience-progress
    provides: 06-12 queue.ts, recordReview, /review, InteractionSlot mode, quiz-choice review mode
  - phase: 06-learner-experience-progress
    provides: 06-11 tap-pitch and arrange-shape and their text versions
provides:
  - "tap-pitch and arrange-shape (and both text versions) review mode: no repeated question, check button beside the quiet Show the answer, neutral Here is the answer. panel, no step CTA"
  - "ReviewButtons shared row and reviewCopy.ts (SHOW_ANSWER, HERE_IS_THE_ANSWER) with no imports"
  - "queue.ts spreadOverflow: pure, idempotent, returns changed rows only"
  - "dayStart.ts runDayStart: once per learner day, before the first queue build, one transaction, returns nothing"
  - "reviews-pitch and away-8-days walker profiles; tests/walker/review-pitch.spec.ts (4 tests)"
affects: [06-14, 06-15, 06-16]

actuals:
  tokens: 36000
  tasks: 3
  commits: 3
plan_head_before: c0ba35fa9e03e04926589354df2c99a574abf93a
plan_head_after: f31241ca2e3652849fc46a141ce26e81b9dfb4cf

tech-stack:
  added: []
  patterns:
    - "A pitch interaction in review mode drops its own question line (the page h2 names the group), shows ReviewButtons, and never calls onDone; its first check or Show the answer reports once through onAnswer"
    - "Show the answer on a pitch card reuses the checked state with a shown flag: the answer glyphs and any gap line draw, the panel opens with Here is the answer. and no verdict icon"
    - "The learner day's queue snapshot is the day-start marker: runDayStart is a no-op when queue.day is today, idempotent when it is not, and writes only moved cards"

key-files:
  created:
    - src/interactions/ReviewButtons.tsx
    - src/interactions/reviewCopy.ts
    - src/interactions/review-mode.test.tsx
    - src/progress/dayStart.ts
    - src/progress/dayStart.test.ts
    - src/progress/profiles/reviews-pitch.test.ts
    - src/progress/profiles/away-8-days.test.ts
    - tests/walker/profiles/reviews-pitch.json
    - tests/walker/profiles/away-8-days.json
    - tests/walker/review-pitch.spec.ts
  modified:
    - src/interactions/tap-pitch/TapPitch.tsx
    - src/interactions/tap-pitch/TapPitchFallback.tsx
    - src/interactions/arrange-shape/ArrangeShape.tsx
    - src/interactions/arrange-shape/ArrangeShapeFallback.tsx
    - src/interactions/quiz-choice/QuizChoice.tsx
    - src/progress/queue.ts
    - src/progress/queue.test.ts
    - tests/oracles/tap-pitch.ts

key-decisions:
  - "runDayStart keeps no marker of its own: it returns early when the queue setting's day is today, and todayQueue stores the snapshot right after it. A day with an empty queue re-runs it, which is idempotent and cheap (nothing exceeds the cap). This keeps the plan's no new key rule and means no field names the gap"
  - "Cards of a lesson or item outside this build neither count toward the cap nor move (they cannot be shown), and a card whose retrievability cannot be read stays where it is"
  - "The rewrite checks inside its transaction that a card still has the lastReviewAt and reps it was read with, so a card reviewed in another tab keeps its new schedule (T-06-36)"
  - "With Show the answer on a tap card and nothing placed, only the answer glyph (or zone) is drawn and the panel has no gap line; a placed spot keeps its gap line"
  - "ReviewCard needed no change: 06-12 already renders the registered component for each item type with mode review, and the components own their review look"

requirements-completed: [PROG-02, LRN-05]

duration: 75min
completed: 2026-11-29
---

# Phase 6 Plan 13: Pitch review cards and the quiet overflow Summary

**Pitch questions come back as review cards answered on the pitch again, and after a long break the due cards beyond the cap quietly move to later days with nothing on screen counting them.**

## What was built

- Tracer (Task 1, `c64595f`): review mode in `TapPitch`, `ArrangeShape` and both text versions. The question line is left to the page's `h2`, the check button ("Check answer" or "Check shape") and the quiet "Show the answer" share one row 8 px apart (stacked full width below 480 px) through `ReviewButtons`, "Show the answer" draws the answer glyphs and any gap line and opens the panel with "Here is the answer." and no verdict icon, and `onDone` is never called. `reviews-pitch` profile (one tap-pitch and one arrange-shape card from fx-pitch-answers built through the real adapter) and two walker tests.
- Overflow (Task 2, `b20ffb4`): `spreadOverflow(cards, todayKey, cap, retr)` keeps the cap most forgotten cards due today and gives the rest later due days, most forgotten first, at most the cap a day counting cards already due there; only `dueDay` and `fsrs.dueAt` (noon UTC) change. `runDayStart` applies it in one transaction at the first queue build of a learner day, and `todayQueue` calls it before building the snapshot.
- Profile and walker (Task 3, `f31241c`): `away-8-days` (seven due cards, cap 5, last study day 2026-12-02, unfinished fx-pitch-tools) and walker tests for "Card 1 of 5 today", no count or backlog words in visible text or accessible names on `/review`, `/progress` and the import dialog, the same n on reopen, and a keyboard-only pass through the text version.

## Measured

- `npx vitest run`: 2446 passed, 11 skipped (140 files). `npm run typecheck` and `npm run lint` exit 0.
- Full `npm run e2e`: 85 passed (81 before; four new `review pitch` tests, axe clean on the pitch card before and after the check).
- Pages show only i and n outside the card (`pageNumbers` returns `[1, 5]` on the away-8-days `/review`); no text or accessible name matches `\d+ (more|left|remaining|later|moved|waiting|extra)` or overdue, backlog, missed, behind.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The tap-pitch keyboard oracle skipped an option about 1 run in 6**
- **Found during:** Task 3 (keyboard-only walker test failed intermittently with "right wing" for "right of centre").
- **Issue:** `pickWithKeyboard` read the Select's highlighted option right after an arrow key and could read the old mark, so it pressed again and overshot. The shared oracle has the same weakness in the lesson walker.
- **Fix:** read the mark until it exists, and after each arrow key until it has moved. 20 of 20 consecutive runs pass afterwards.
- **Files modified:** tests/oracles/tap-pitch.ts
- **Commit:** f31241c

**2. [Plan wording] No change to ReviewCard**
- 06-12 already renders the registered component through `InteractionSlot` with `mode="review"`, `quiz` and the shared `visit`, and the 720 px width and legend are the components' own. `ReviewCard.tsx` is listed in the plan but needed no edit.

**3. [Plan wording] New shared files**
- `ReviewButtons.tsx` and `reviewCopy.ts` hold the button row and the two phrases so the pitch chunks do not import the quiz component; `QuizChoice.tsx` re-exports the two constants. `review-mode.test.tsx` covers the four components' review markup. None was in the plan's file list.

**Total deviations:** 3 (1 blocking fix, 2 wording). **Impact:** none on scope.

## Open for the learner and later plans

- The learner confirms the default cap of 15 and the overflow behaviour at the Phase 6 UAT (manual-only row in 06-VALIDATION.md).
- Home (06-15) and `/session` call `todayQueue`, so they run the day start for free.
- The regenerated formatting of `mid-lesson.json` and `reviews-due.json` by `UPDATE_PROFILES=1` (Biome formatting only, same data) was reverted and left alone.

## Known Stubs

None.

## Threat Flags

None. No network surface added. T-06-36 mitigated: only `dueDay` and `fsrs.dueAt` are rewritten, in one transaction, for cards unchanged since they were read; `dayStart.test.ts` asserts every other field is identical. T-06-37 mitigated: `runDayStart` returns nothing and no exported function returns the moved count; the walker scans visible text and accessible names on `/review`, `/progress` and the import dialog.

## Self-Check: PASSED

- Files exist: src/interactions/ReviewButtons.tsx, src/interactions/reviewCopy.ts, src/interactions/review-mode.test.tsx, src/progress/dayStart.ts, src/progress/dayStart.test.ts, src/progress/profiles/reviews-pitch.test.ts, src/progress/profiles/away-8-days.test.ts, tests/walker/profiles/reviews-pitch.json, tests/walker/profiles/away-8-days.json, tests/walker/review-pitch.spec.ts.
- Commits `c64595f`, `b20ffb4`, `f31241c` are on `gsd/phase-06-learner-experience-progress`.
