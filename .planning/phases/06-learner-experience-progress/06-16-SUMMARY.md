---
phase: 06-learner-experience-progress
plan: 16
subsystem: ui
tags: [short-session, low-energy, home, review, lesson-frame, walker, a11y]
requires:
  - phase: 06-learner-experience-progress
    provides: study-day units with lowEnergy (06-10), ReviewCard and review answers (06-12, 06-13), home snapshot, homeAction and recap (06-15), seeded walker profiles (06-03, 06-14)
provides:
  - "One tap from home to /session: a short session of about 4 minutes that counts as a full day however it ends (PROG-04, D-35 to D-37)"
  - "src/progress/session.ts: sessionContent picks exactly one of due (up to 6), low-effort lesson (effort low, 5 minutes or less), early (up to 4), else null"
  - "src/progress/sessionRunner.ts: ephemeral zustand store for the running session"
  - "src/routes/session/SessionPage.tsx and SessionEnd.tsx: cards through ReviewCard, lesson intro, empty state, end view that records the short-session unit"
  - "?session=short lesson mode: status line Short session. with That's enough, in focus mode too"
  - "low-lesson and no-session walker profiles; tests/walker/session.spec.ts (5 tests)"
affects: [06-17]

plan_head_before: b4e8448e647dafca2cbb7b0f45c02bff8660ec7e
plan_head_after: be71602927165cccf8312f7795387e3e4e4a5f27
status: complete
actuals:
  tokens: 20000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "One end path: finishing the cards, finishing a short-session lesson and That's enough all navigate (replace) to /session?end=1, so the day is counted by one component"
    - "Home decides whether to show the button from the same cards with no retrievability (r: 0); the scheduler loads only on /session"
    - "The /session loader starts the zustand runner, so the page has no empty first render and ?end=1 starts nothing"

key-files:
  created:
    - src/progress/session.ts
    - src/progress/session.test.ts
    - src/progress/sessionRunner.ts
    - src/routes/session/SessionPage.tsx
    - src/routes/session/SessionEnd.tsx
    - src/progress/profiles/low-lesson.test.ts
    - tests/walker/profiles/low-lesson.json
    - tests/walker/profiles/no-session.json
    - tests/walker/session.spec.ts
  modified:
    - src/progress/homeSnapshot.ts
    - src/routes.ts
    - src/routes.test.ts
    - src/routes/home.tsx
    - src/routes/home.test.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/ResumeNote.tsx
    - tests/walker/home.spec.ts

key-decisions:
  - "The short session reuses ReviewCard, so an answer is a normal review; the last card still reads Next card and leads to the end view"
  - "The end view stores one short-session unit with the answered count, so the recap line Last time: you reviewed N cards also works after a short session"
  - "Home snapshot carries session as a kind (due, lesson, early) or null, not the ids"

patterns-established:
  - "Short-session parameter compared with the literal short (T-06-43); it only adds the status line and the end navigation"

requirements-completed: [PROG-04]

duration: 40min
completed: 2026-11-29
---

# Phase 6 Plan 16: Short session Summary

**One-tap low-energy session: home button, /session with due cards, a low-effort lesson or early reviews, and one calm end that counts the day in full with lowEnergy set.**

## Performance

- **Tasks:** 3 of 3 (plus one test fix)
- **Verify:** `npx vitest run` 2554 passed; `npm run typecheck` and `npm run lint` exit 0; `npm run e2e` 104 of 104 passed after the home.spec fix (5 short session tests, zero axe violations at 375, 768 and 1440)
- **Shell budget:** `/` entry 207.7 KB gzip of 220 (was 206.9); `/session` is its own lazy chunk (about 2.4 KB gzip) and the scheduler stays behind `import()`

## Accomplishments

- D-36 order as a pure function with tests for every case and both caps
- `/session` shows "Card i of n" and the standalone link "That's enough" on every card, an intro for a low-effort lesson ("One short lesson: ..., about 5 min.") and a calm empty page
- The end view is identical whichever way the session ended and records the short-session unit even when no card was answered
- Short-session lesson mode shows "Short session." and "That's enough" under the breadcrumb, also in focus mode, and ends on the same view
- Home hides the quiet button (never disabled) when nothing qualifies

## Task Commits

1. Task 1 tracer, one tap from home to the counted day: `1f350b1`
2. Task 2 D-36 content order tests: `af1bd18`
3. Task 3 lesson mode, intro, empty state, profiles, walker passes: `71d5526`
4. Fix: home one-primary walker pass allows the quiet button: `be71602`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Extra `no-session` walker profile**
- **Found during:** Task 3
- **Issue:** The fixtures build orders fx-pitch-answers (effort low, 5 min) first, so the `fresh` profile always offers that lesson as a short session. The planned "nothing to offer: fresh profile" pass could never see the button hidden.
- **Fix:** Added a second profile `no-session` (all three fixture lessons finished, no card) next to `low-lesson`, generated and checked by the same `low-lesson.test.ts`.
- **Files modified:** src/progress/profiles/low-lesson.test.ts, tests/walker/profiles/no-session.json
- **Commit:** 71d5526

**2. [Rule 1 - Bug] home.spec "one primary" counted every `main button`**
- **Found during:** full e2e run
- **Issue:** The new quiet button is a second button in main by design; the old assertion expected exactly one.
- **Fix:** The pass now excludes `[data-session-button]` from the one-button count and asserts it is a quiet variant.
- **Files modified:** tests/walker/home.spec.ts
- **Commit:** be71602

**Note:** `UPDATE_PROFILES=1` also rewrote the five existing profiles (line-ending churn only); those were restored with `git checkout -- <file>`, so no existing profile changed.

**Total deviations:** 2 auto-fixed. **Impact:** none on scope; both keep the plan's walker passes honest.

## Known Stubs

None.

## Threat Flags

None. `?end=1` and `?session=short` are the two URL parameters in the plan's threat register (T-06-42 accepted, T-06-43 mitigated by the literal comparison).

## Self-Check: PASSED

- Files found: session.ts, session.test.ts, sessionRunner.ts, SessionPage.tsx, SessionEnd.tsx, low-lesson.test.ts, low-lesson.json, no-session.json, session.spec.ts
- Commits found: 1f350b1, af1bd18, 71d5526, be71602
