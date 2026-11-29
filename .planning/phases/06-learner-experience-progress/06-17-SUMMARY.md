---
phase: 06-learner-experience-progress
plan: 17
subsystem: ui
tags: [list-progress, copy-lint, review-screens, accessibility, axe, reduced-motion, walker, storage-errors]
requires:
  - phase: 06-learner-experience-progress
    provides: progress store and cards (06-04, 06-10), mastery and track badges (06-14), compact ProgressRing (06-14), storage-error states on home (06-15), short session (06-16), seeded walker profiles (06-03, 06-14, 06-16), review queue (06-12, 06-13), glossary card and confusion popover (06-05, 06-06)
provides:
  - "Lesson rows on the chapter page and the Tracks fixtures group show Finished or In progress and, with review cards, the compact ring with '{s} of {c} cards secure'; Tracks ready rows read 'Track {n}. {k} lessons ready. {f} finished.' plus 'Track finished' when earned (PROG-03)"
  - "src/progress/listProgress.ts: lessonRowProgress (pure), readListProgress (never throws)"
  - "src/progress/copy-lint.test.ts: repo-owned D-40 scan of string literals, template text and JSX text for the eight banned progress phrases (PROG-05)"
  - "review:screens --click <css selector> (repeatable, in order): open popover, dialog and checked states reviewed with the real tool"
  - "tests/walker/accessibility.spec.ts: axe, keyboard-only, reduced-motion and achromatopsia sweep of every Phase 6 screen (LRN-07, D-42)"
  - "src/routes/storageStatus.tsx: the unavailable line and blocked panel shared by home and /progress"
affects: []

plan_head_before: 9a9524182ad9388fe7bc6a1dc9582c6ff5c61c35
plan_head_after: a11174f
status: complete
commits: 9
actuals:
  tokens: 16000
  tasks: 3
  commits: 9

tech-stack:
  added: []
  patterns:
    - "List routes export a loader plus a named view that takes the loader data as a prop, so static-markup tests render the view without a data router"
    - "Row progress: the visible words are aria-hidden and the ring's Meter name carries the same words, so assistive technology reads them once"
    - "review:screens --click applies to each --states capture and leaves the plain capture as the unclicked baseline; with no --states the plain capture is clicked"

key-files:
  created:
    - src/progress/listProgress.ts
    - src/progress/listProgress.test.ts
    - src/progress/copy-lint.test.ts
    - src/routes/tracks/rowProgress.tsx
    - src/routes/storageStatus.tsx
    - src/routes/storageStatus.test.tsx
    - tests/walker/lists.spec.ts
    - tests/walker/accessibility.spec.ts
  modified:
    - src/routes/tracks/ChapterPage.tsx
    - src/routes/tracks/TracksPage.tsx
    - src/routes/tracks/tracks.test.tsx
    - src/routes.ts
    - src/ui/shell/ListRow.tsx
    - src/routes/home.tsx
    - src/routes/progress/ProgressPage.tsx
    - src/routes/progress/BackupSection.tsx
    - src/progress/progressView.ts
    - scripts/review-screens.ts
    - scripts/review/browser.ts
    - scripts/review/lib.ts
    - scripts/review/review.test.ts
    - tests/walker/passes.ts
    - tests/walker/progress.spec.ts
    - content/_fixtures/fx-pitch-answers/lesson.json
    - content/lesson-manifest.json
    - .planning/phases/06-learner-experience-progress/deferred-items.md

key-decisions:
  - "Counts show only for a started lesson that has at least one review card and asks at least one lock-in question; a lesson without cards shows its badge and no ring"
  - "The copy lint skips test files, src/routes/dev*, and src/progress/no-streak.ts (the key collector that holds the pattern), and reads only string, template and JSX text, so identifiers like missedCount are not hits"
  - "--click selectors run through Playwright's css= engine inside the page only; a selector that matches nothing visible exits 2 with a plain message"
  - "The import dialog is covered by the walker axe sweep, not review:screens, because --click cannot supply a file"

patterns-established:
  - "Review tool: a control under an open popover or dialog, and a fixed element parked outside the viewport, are not tap targets of that state"

requirements-completed: [LRN-07, PROG-03, PROG-05]

duration: 3h 15min
completed: 2026-11-29
---

# Phase 6 Plan 17: Lists, copy lint and the accessibility sweep Summary

**Finished and in-progress badges with compact mastery rings on the chapter and tracks lists, a repo-owned lint that fails on any streak or guilt phrase in the app's own strings, and a phase-wide axe, keyboard, reduced-motion and achromatopsia sweep with `review:screens --click` for open states.**

## Performance

- **Tasks:** 3 of 3 (Task 3 in four commits)
- **Verify:** `npm test` 152 files, 2582 passed; `npm run validate`, `typecheck`, `lint`, `palette`, `tokens:check` pass; `npm run e2e` 119 of 119 passed (including 12 new accessibility tests and 2 lists tests); `npm run build:vercel` prints `bundle ok: 81 files` (home perf budget in the walker passes, shell not grown)
- **Commits:** 9, measured `9a95241..a11174f`

## Accomplishments

- PROG-03: chapter page and Tracks fixtures rows add the done Badge "Finished" or neutral Badge "In progress" after "About {n} min"; with review cards the compact ring sits at the row end and "{s} of {c} cards secure" shows on line 2 (also the ring's Meter name). Unstarted lessons add nothing. Tracks ready rows read "Track {n}. {k} lessons ready. {f} finished." with "Track finished" when earned (stored badge or every lesson finished). Rows wrap with no sideways scroll at 320 px.
- PROG-05, D-40: `copy-lint.test.ts` scans `src/routes` (not `dev*`), `src/ui`, `src/progress`, `src/content/runtime` and `src/interactions`. Guard mutation checked by hand: adding `<p>Don't break your streak</p>` to `src/routes/home.tsx` made the real-folder case print `copy-lint: “streak” in src/routes/home.tsx:211 is a banned progress phrase. Say what the learner can do next instead.`; reverted.
- LRN-07, D-42: `tests/walker/accessibility.spec.ts` runs axe WCAG 2.2 AA at 375, 768 and 1440 in both themes on `/` (five profiles), `/progress` (fresh, all-done), `/review` (card, checked card, nothing due), `/session` (card, nothing to offer), the open import dialog, an open glossary card and an open confusion popover, with a check that the theme paints the right ground. Keyboard-only: fx-pitch-answers (`?fallback=1`, `keyboardPass`), a pitch review queue, a short session. Reduced motion: revealed pitch cards, gap lines, popovers, a toast and no rAF loop. Colour: achromatopsia captures of a revealed tap-pitch and arrange-shape (looked at: the ring "Your answer" and the diamond "The answer" differ by shape, both named in the notation) plus a shape-signature assertion.
- `review:screens --click`: repeatable, runs in order after load and before measuring, waits for glyph boxes to hold still, exits 2 on an unmatched selector. 75 review unit tests pass.
- Deferred items closed or re-deferred with reasons (see Deviations and `deferred-items.md`).

## Review results (`npm run review:screens`, fixtures build, port 4175, 375/768/1440, both themes)

First report line of every run, on the final code:

| Route and state | Line |
| --- | --- |
| `/` fresh, mid-lesson, reviews-due, away-8-days, all-done (before and after due) | REVIEW: PASS, 0 fail, 0 warn |
| `/progress` fresh and all-done (also plain, after the fix) | REVIEW: PASS, 0 fail, 0 warn |
| `/review` card (reviews-due) | REVIEW: PASS, 0 fail, 6 warn |
| `/review` `--click` Show the answer | REVIEW: PASS, 0 fail, 6 warn |
| `/review` `--click` Stop for today (done) | REVIEW: PASS, 0 fail, 0 warn |
| `/review` nothing due; reviews-pitch cards | REVIEW: PASS, 0 fail, 0 warn |
| `/session` card (6 warn), nothing to offer, low-lesson intro | REVIEW: PASS, 0 fail (warn 6, 0, 0) |
| `/learn/fx-pitch-answers?step=` hook-the-answer, see-the-spots, touch-the-centre, reveal-the-pass, do-the-box, lock-in-mark, connect-the-answers | REVIEW: PASS, 0 fail, 0 warn |
| same, predict-the-pass; lock-in-shape | REVIEW: PASS, 0 fail, 1 warn |
| same, touch-the-line (after the fixture spacing fix) | REVIEW: PASS, 0 fail, 1 warn |
| same, lock-in-depth | REVIEW: PASS, 0 fail, 6 warn |
| lock-in-mark `--click [data-tap-board] --click Check answer` (checked tap-pitch) | REVIEW: PASS, 0 fail, 0 warn |
| lock-in-shape `--click Check shape` (checked arrange-shape) | REVIEW: PASS, 0 fail, 1 warn |
| `/learn/fx-pitch-tools` see-the-pitch `--click` confusion trigger | REVIEW: PASS, 0 fail, 0 warn |
| predict-the-area `--click` glossary term | REVIEW: PASS, 0 fail, 6 warn |
| see-the-pitch with the captions-off profile; `--click` Focus switch | REVIEW: PASS, 0 fail, 0 warn |

All warnings are `card-grid` (the three stacked quiz-choice answer rows, not a grid) or `taste-copy` on fixture lesson prose. taste-layout passes everywhere. The achromatopsia and deuteranopia captures of the plain routes are produced by the tool. Reports stay in git-ignored `test-results/review/`; nothing was committed from a run.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `/progress` tap-size FAIL from the file input** (06-14 deferred item)
- **Found during:** Task 3 review run
- **Fix:** the import input is `hidden` (no box); `tests/walker/backup.spec.ts` 8 of 8 still pass; `/progress` passes.
- **Files:** `src/routes/progress/BackupSection.tsx`
- **Commit:** f8faeea

**2. [Rule 2 - Missing critical functionality] `/progress` storage-error states** (06-15 deferred item)
- **Fix:** lifted the unavailable line and blocked panel into `src/routes/storageStatus.tsx`, added `status` to `ProgressView`, used both on home and `/progress`; unit test plus a walker private-window test.
- **Commit:** f8faeea

**3. [Rule 1 - Bug] Review tool counted covered and parked controls as tap targets**
- **Found during:** Task 3 (`--click` runs)
- **Issue:** with a popover open, the breadcrumb link it covers was measured as a neighbour of the note field; after a scroll, the fixed "Skip to content" link parked above the viewport looked adjacent to the header in page coordinates. `--click` also read glyph boxes before the page reflowed after a click (a flaky reduced-motion FAIL).
- **Fix:** controls covered by an open dialog and fixed elements outside the viewport are not targets; `--click` waits for glyph boxes to hold still (up to 3 s) before measuring, so a glyph that never stops still fails the check. No check was weakened for a screen at rest.
- **Files:** `scripts/review/browser.ts`
- **Commit:** 0a2b8cc

**4. [Rule 1 - Bug] touch-the-line start discs too close at 375 px**
- **Found during:** Task 3 (`/learn/fx-pitch-answers?step=touch-the-line`, 6 tap-size FAILs)
- **Issue:** two of the four start discs sat 10 m apart, so their 44 px hit areas touched at 375 px.
- **Fix:** `lcb` of `q-arrange-line` moved from (52, 23) to (50, 27) in the fixture, 12 m from `lb`; manifest regenerated (`npm run validate -- --write`). Fixture only, no shipped lesson.
- **Commit:** a11174f

**5. [Rule 3 - Blocking] `--click` semantics with `--states`**
- The plain capture has no profile, so a control that exists only under a profile made the baseline exit 2. `--click` therefore clicks each given state and leaves the plain capture as the unclicked baseline; and it became repeatable so a checked tap-pitch (tap, then Check answer) can be reviewed. Commits a0779ad, 8c9883f.

**6. [Scope note] Chapter and Tracks pages export a named view**
- `ChapterPageView` and `TracksPageView` take the loader data as a prop so the existing static-markup tests keep working; the default exports read `useLoaderData`.

**Total deviations:** 6 (2 Rule 1 app fixes plus 2 Rule 1 tool and fixture fixes, 1 Rule 2, 1 Rule 3). **Impact:** no scope growth beyond closing the deferred items the orchestrator named.

## Deferred Issues

See `deferred-items.md` "From 06-17": the `card-grid` and `taste-copy` warnings (warn severity, quiz answer rows and fixture prose) and the import dialog being reviewed by the walker only. Re-deferred from earlier plans with reasons: the ArrangeShape context scene (06-09/06-11) and the 40-character title look (06-15).

## Known Stubs

None.

## Threat Flags

None. `--click` input runs only inside the page through Playwright's selector engine; captures and reports stay in git-ignored `test-results/`; the plan installed no package; `npm run build:vercel` passes the bundle check with the fixture-leak rule.

## Self-Check: PASSED

- Files present: `src/progress/listProgress.ts`, `src/progress/copy-lint.test.ts`, `src/routes/storageStatus.tsx`, `tests/walker/lists.spec.ts`, `tests/walker/accessibility.spec.ts`.
- Commits present: f4b5a72, c7226a6, d84f893, f8faeea, ff39e3c, a0779ad, 8c9883f, 0a2b8cc, a11174f.
- Acceptance: `TracksPage.tsx` contains "lessons ready." and "finished."; `lists:` e2e 2 passed; `grep -c -- "--click" scripts/review/lib.ts` is above 1; `npm run e2e` 119 of 119; `npm run palette`, `npm run tokens:check`, `npm run build:vercel` pass.
- No Python ran, no 3D was added, port 5173 was not used, no screenshot or `test-results` file was committed.
