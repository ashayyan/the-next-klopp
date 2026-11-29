---
phase: 06-learner-experience-progress
plan: 14
subsystem: ui
tags: [progress, mastery, fsrs-stability, badges, settings, dexie-live-query, walker, a11y]
requires:
  - phase: 06-learner-experience-progress
    provides: ProgressStore and row schemas (06-01), /progress with Your data (06-03), study-day units (06-10), review queue and cap (06-12, 06-13), lockInQuestions (06-06)
provides:
  - "/progress shows Days learned (this month and in total), Tracks with static mastery rings and badges, Your data and Settings"
  - "src/progress/mastery.ts: cardState, partCounts (spec denominator), ringPercent, trackBadges, badgeUpdates, persistBadges"
  - "daysThisMonth, daysTotal, countStudyDays, readStudyDayCounts in src/progress/studyDays.ts"
  - "ProgressRing with a learning arc, a compact size and a hidden-label form"
  - "Settings: Reviews a day, Captions, Focus mode; dropTodayQueueIfUnanswered"
  - "all-done walker profile and tests/walker/progress.spec.ts (5 tests)"
affects: [06-15, 06-16, 06-17]

plan_head_before: a7a0b8205756538a21b99c1db5972d53a96c04e4
plan_head_after: 02e43ab89ec00d8fc96715323a30dd33cc3d1d2d
status: complete
actuals:
  tokens: 22500
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "One read-only ProgressView snapshot serves the route loader and a Dexie live query (useLiveQuery); the memory store keeps the loader data"
    - "Badges are earned facts stored once under badge:<trackId>; the loader (and a page effect for later changes) writes them, persistBadges never replaces a stored row"
    - "Ring denominator is the lock-in questions of the part's lessons in this build, so rings do not shrink while away (stability, not due date)"

key-files:
  created:
    - src/progress/mastery.ts
    - src/progress/mastery.test.ts
    - src/progress/progressView.ts
    - src/progress/studyDays.test.ts
    - src/progress/profiles/all-done.test.ts
    - src/routes/progress/DaysPanel.tsx
    - src/routes/progress/TrackProgressRow.tsx
    - src/routes/progress/SettingsSection.tsx
    - src/routes/progress/blocks.ts
    - src/routes/progress/blocks.test.tsx
    - src/routes/progress/BackupSection.test.tsx
    - src/routes/progress/useProgressView.ts
    - tests/walker/progress.spec.ts
    - tests/walker/profiles/all-done.json
  modified:
    - src/progress/studyDays.ts
    - src/progress/settings.ts
    - src/progress/settings.test.ts
    - src/ui/lesson/ProgressRing.tsx
    - src/ui/ui.test.tsx
    - src/routes/progress/ProgressPage.tsx
    - src/routes/progress/BackupSection.tsx
    - .planning/phases/06-learner-experience-progress/deferred-items.md

key-decisions:
  - "DaysPanel draws its two figures itself (a dl, figure above caption, two equal columns) instead of two StatCard figures: StatCard puts the caption beside the figure and wraps at 320 px, which breaks 'side by side at every width'"
  - "Centre percent sits in an inner span on the page tone so axe can decide its contrast; an absolutely positioned span over the SVG arcs was reported as undecidable"
  - "Ring strokes are set in CSS pixels at every size (secure 4, learning 2, track 4), so the viewBox scale never changes them"
  - "A badge's new-lesson count excludes lessons the learner already finished, so a lesson finished after the badge is no longer called new"
  - "Counts use singular nouns for one (1 of 1 lesson finished, 1 of 1 card secure), as in 05-17 and 06-03"
  - "The Test fixtures group earns its own badge under badge:fixtures in the fixtures build; fixtures never count toward a real track"

patterns-established:
  - "Pure block builder (blocks.ts) takes lessons, curriculum, order, finished ids, cards and stored badges, so the page logic is unit-tested without the virtual content module"

requirements-completed: [PROG-03]

coverage:
  - id: D1
    description: "/progress shows days learned this month and in total from study-day rows, with the empty line for a fresh profile, no calendar and no run of days"
    requirement: PROG-03
    verification:
      - kind: unit
        ref: "src/progress/studyDays.test.ts (month count, zero units, 04:00 rollover, new month starts at 0)"
        status: pass
      - kind: e2e
        ref: "tests/walker/progress.spec.ts (progress: a lesson screen counts the day; progress: rings, badges and no primary shows 4 and 16)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Mastery rings come from FSRS stability (secure at 21 days or more) over the spec's lock-in questions; the centre percent rounds down, shows at least 1 for any secure card and 100 only when all are secure"
    requirement: PROG-03
    verification:
      - kind: unit
        ref: "src/progress/mastery.test.ts (cardState, partCounts, ringPercent 0/1 of 300/299 of 300/5 of 5) and src/ui/ui.test.tsx (ProgressRing mastery form)"
        status: pass
      - kind: e2e
        ref: "tests/walker/progress.spec.ts (progress: rings, badges and no primary: 4 of 7 cards secure, 2 learning, 57%, Meter name matches, no animation)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Track finished is earned once, stored under badge:<trackId> and never removed; a lesson shipped later shows a neutral new-lesson badge"
    requirement: PROG-03
    verification:
      - kind: unit
        ref: "src/progress/mastery.test.ts (trackBadges, persistBadges) and src/routes/progress/blocks.test.tsx"
        status: pass
      - kind: e2e
        ref: "tests/walker/progress.spec.ts (rings, badges and no primary: badge shown and stored; fresh profile: nothing stored)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Settings hold Reviews a day (5 to 30, default 15), Captions and Focus mode, each stored at once and used by /review and the lesson runtime; a new cap applies at once when no card of today's queue was answered"
    requirement: PROG-03
    verification:
      - kind: unit
        ref: "src/progress/settings.test.ts (dropTodayQueueIfUnanswered: dropped, kept after an answer, other day, throwing store)"
        status: pass
      - kind: e2e
        ref: "tests/walker/progress.spec.ts (reviews a day changes the queue: Card 1 of 7 today; captions and focus switches persist)"
        status: pass
    human_judgment: false
  - id: D5
    description: "/progress has no primary button and no banned progress phrase, passes axe at 375, 768 and 1440, and does not scroll sideways at 320"
    requirement: PROG-03
    verification:
      - kind: e2e
        ref: "tests/walker/progress.spec.ts (rings, badges and no primary; fresh profile)"
        status: pass
    human_judgment: false
  - id: D6
    description: "The 14-day backup line and the persist-refused line render only under their rules"
    verification:
      - kind: unit
        ref: "src/routes/progress/BackupSection.test.tsx"
        status: pass
      - kind: e2e
        ref: "tests/walker/progress.spec.ts (backup line present with a 20-day-old export, absent on a fresh profile)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Rings, answer-style marks and the Tracks block read correctly in the dark theme and under achromatopsia and deuteranopia"
    verification:
      - kind: command
        ref: "npm run review:screens -- /progress --fixtures --theme both (text-contrast, focus-visible, no-overflow, heading-order, control-names pass at 375, 768, 1440; captures looked at, not committed)"
        status: pass
    human_judgment: true
---

# Phase 6 Plan 14: Progress days, mastery rings, badges and settings Summary

**`/progress` now shows days learned this month and in total, static mastery rings from FSRS stability over each part's lock-in questions, a "Track finished" badge that is stored once and never removed, and the settings for reviews a day, captions and focus mode.**

## Performance

- **Duration:** about 20 minutes
- **Started:** 2026-11-29T13:20Z
- **Completed:** 2026-11-29T13:40Z
- **Tasks:** 3 (1 tracer, 2 auto)
- **Files modified:** 22

## Accomplishments

- Tracer: a lesson screen left with the primary button writes a study-day row, and `/progress` reads it through one `ProgressView` snapshot (loader plus Dexie live query) and shows "1" and "1".
- Mastery: `cardState` (secure from stability 21), `partCounts` over `lockInQuestions`, `ringPercent`, `trackBadges` and `persistBadges`; `ProgressRing` gained the thinner learning arc, a compact size and a hidden-label form, all static.
- Tracks section built from a pure block builder, with a "Test fixtures" block in the fixtures build; part rows read exact counts or "Not started.".
- Settings with Select and two Switches; `dropTodayQueueIfUnanswered` lets a new cap apply at once when nothing was answered today.
- `all-done` profile built through the real FSRS adapter (four secure cards after repeated spaced reviews, two learning, one never asked) and five walker tests.

## Task Commits

1. **Task 1: days learned this month and in total** - `a231872` (feat, tracer)
2. **Task 2: mastery rings, part rows and track badges** - `6c59f78` (feat)
3. **Task 3: settings, the all-done profile and the walker progress pass** - `02e43ab` (feat)

## Verification

- `npx vitest run`: 145 files, 2492 passed, 11 skipped.
- `npm run e2e` in full: 90 passed (5 are the progress tests).
- `npm run typecheck`, `npm run lint` exit 0; `npm run build:vercel` bundle ok (67 files).
- Tracer gate: the tracer test was re-run after the commit and passed before Tasks 2 and 3 expanded it.
- Dark theme and colour-vision captures of `/progress` (fixtures build, `all-done` profile) were taken with `review:screens` and looked at; none were committed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Ring centre number was undecidable for axe**
- **Found during:** Task 3 (axe on `/progress` at 375)
- **Issue:** The percent text was an absolutely positioned span over the SVG arcs; axe reported "background color could not be determined because element contains an image node".
- **Fix:** The number sits in an inner span on `bg-surface-page`, inside the ring's hole, so its own background decides contrast.
- **Files modified:** `src/ui/lesson/ProgressRing.tsx`
- **Commit:** `02e43ab`

**2. [Rule 2 - Missing critical] Rendered tests for the two backup lines**
- **Found during:** Task 3 (06-09/06-03 notes left them as human judgment for 06-17)
- **Fix:** Added `data-backup-persist` on the persist line and `BackupSection.test.tsx` for the 14-day reminder and the refused-persist line.
- **Commit:** `02e43ab`

### Plan-shape choices (not bugs)

- `DaysPanel` draws its own two-column `dl` rather than two `StatCard` figures (see key-decisions).
- A new `progressView.ts`, `blocks.ts` and `useProgressView.ts` hold the read snapshot, the pure block builder and the live-query hook; they are listed in key-files though the plan's file list did not name them.
- Singular nouns for one lesson or card.

**Total deviations:** 2 auto-fixed. **Impact:** none on the plan's goal.

## Deferred Issues

- `review:screens` reports 12 `tap-size` FAILs on `/progress`, all from the visually hidden file input added in 06-03 (`input.sr-only`, 1 x 1 px). None of this plan's controls fail. Logged in `deferred-items.md`.

## Known Stubs

None.

## Threat Flags

None. T-06-38 (reviewCap outside 5 to 30) holds: the key schema allows only 5, 10, 15, 20, 25, 30 and `getSetting` and `settingsOf` fall back to 15.

## Self-Check: PASSED

- Files exist: `src/progress/mastery.ts`, `src/routes/progress/DaysPanel.tsx`, `TrackProgressRow.tsx`, `SettingsSection.tsx`, `tests/walker/progress.spec.ts`, `tests/walker/profiles/all-done.json`.
- Commits found in history: `a231872`, `6c59f78`, `02e43ab`.
