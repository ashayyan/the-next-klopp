---
phase: 05-content-engine-app-shell-deploy
plan: "07"
subsystem: ui
tags: [lesson-frame, status-panel, error-states, dev-badges, cont-01, plat-02]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-05 LessonFrame, Breadcrumb, usePageTitle, LessonPage; Phase 4 Surface, Button, Link, Badge"
provides:
  - "StatusPanel (plain and danger tone, h1 or h2, one primary, standalone links)"
  - "load.ts: LessonLoad union, settleLessonLoad, peekLessonLoad, useLessonContent"
  - "LessonStepRegion: loading line, failed-chunk panel, ready content"
  - "devBadgeFor(status, { dev, fixture }) with dev labels behind import.meta.env.DEV"
  - "not-found layout for an unknown lesson id, unknown-screen status line, dev unbuilt-template notice"
affects: [05-10, 05-11, 05-17, 05-19]

actuals:
  tokens: 14000
  tasks: 2
  commits: 3
plan_head_before: d2d101ef2a87d8bae230f3a1140e9b61d3904d02
plan_head_after: 918e774fe881bb078057ed0fb35e4b0d102c7476

tech-stack:
  added: []
  patterns:
    - "Chunk state via React use(): the Suspense fallback is the loading state, useLessonContent returns a settled ready or error value and never throws"
    - "Dev-only strings sit in a module-level import.meta.env.DEV ternary so the production bundle drops them"

key-files:
  created:
    - src/ui/shell/StatusPanel.tsx
    - src/ui/shell/StatusPanel.test.tsx
    - src/content/runtime/load.ts
    - src/content/runtime/badges.ts
    - src/content/runtime/badges.test.ts
    - src/content/runtime/states.test.tsx
  modified:
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/layout.ts
    - src/routes/learn/LessonPage.tsx

key-decisions:
  - "Kept Suspense plus use() for the chunk instead of a useEffect hook: the existing LessonPage prerender tests need the settled MDX in server HTML. useLessonContent still returns the LessonLoad union, with loading being the Suspense fallback"
  - "No jsdom or testing-library is installed and the plan installs nothing, so state tests use renderToStaticMarkup with an injected stalled or rejected chunk promise, matching the repo's existing node-environment tests"
  - "A failed chunk hides the step nav, so Reload page is the only primary on the screen; the frame re-reads the chunk state through peekLessonLoad after the child reports it settled"
  - "A fixture lesson shows Test fixture in every build that has it and never a second status badge"

patterns-established:
  - "Not-found style pages are a StatusPanel with headingLevel 1 and a heading ref passed to usePageTitle"

requirements-completed: []
---

# Phase 5 Plan 07: Lesson frame states Summary

Every non-happy state of the lesson frame now shows the UI-SPEC copy with one way forward: a calm loading line, a danger panel with "Reload page" for a failed chunk, a not-found page with "Browse the tracks", a polite line for an unknown screen, and dev-only status badges plus an unbuilt-template notice.

## What was built

- `StatusPanel`: panel surface, tokens only, 4 px `border-danger border-l-4` only for `tone="danger"`, heading level 1 or 2, at most one primary (button, onClick or in-app `to`), standalone links.
- `load.ts`: `settleLessonLoad` turns the chunk promise into `ready` or `error` (never rejects); `useLessonContent` suspends until settled. The error message is kept for logs only and never rendered.
- `LessonFrame`: `LessonStepRegion` renders loading (`role="status"`, `aria-busy="true"` on the step wrapper, no spinner or animation), failed chunk (fixed copy, "Reload page" calls `window.location.reload`) or the MDX. Unknown `?step=` adds the polite Label line under the breadcrumb. The dev build adds the badge after the context line and the notice "Template “{template}” is not built yet; showing the concept layout."
- `LessonPage`: unknown lesson id renders `h1` "No lesson called “{id}”" with the body and primary "Browse the tracks" (to `/tracks`), sets the title "Page not found – The Next Klopp" and focuses the `h1`.
- `badges.ts`: `devBadgeFor`; Draft, In review and Ready to ship exist only inside an `import.meta.env.DEV` ternary.

## Verification

- `npx vitest run`: 76 files, 1512 tests pass (new: StatusPanel 5, badges 3, states 13).
- `npx tsc --noEmit` clean; `npx biome ci .` exit 0 (one pre-existing info in `Dialog.tsx`).
- Fixtures build bundle check: `dist-walker` contains no "Ready to ship", "In review" or "is not built yet"; "Test fixture" is present once.
- `npm run review:screens -- /learn/no-such-lesson --fixtures --port 4175`: first line `REVIEW: PASS — 0 fail, 0 warn`.
- `npm run review:screens -- /learn/fx-a-goal-in-ten-actions --fixtures --port 4175 --states step=nope`: first line `REVIEW: PASS — 0 fail, 0 warn`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] jsdom and testing-library are not installed**
- **Found during:** Task 1 (tests first)
- **Issue:** The plan says "Tests first (jsdom)", but the repo has no DOM environment and the plan forbids installing packages.
- **Fix:** Tests render static HTML in the node environment with an injected stalled or rejected chunk promise; the click on "Reload page" is not exercised (walker territory).
- **Files modified:** src/content/runtime/states.test.tsx, src/ui/shell/StatusPanel.test.tsx

**2. [Rule 1 - Bug] Two primary buttons on the failed-chunk screen**
- **Found during:** Task 2 test run
- **Issue:** The step nav's "Continue" primary stayed beside "Reload page".
- **Fix:** The frame hides the step nav when the chunk failed (`peekLessonLoad`).
- **Files modified:** src/content/runtime/load.ts, src/content/runtime/LessonFrame.tsx

**3. [Process] `useLessonContent` returns the settled state, not an effect-driven loading state**
- The plan interface shows `useLessonContent(loader)` with `loading` in the union. The union keeps `loading`, but the hook suspends instead (loading = Suspense fallback), because an effect-based hook would leave the prerender-based LessonPage tests with only the loading line.

**4. [Process] Tasks committed as two commits split by file, not strictly per task**
- Both tasks edit `LessonFrame.tsx`, which was edited once. Commit 1 holds StatusPanel and load.ts; commit 2 holds the frame, page, badges and tests.

## Known Stubs

None.

## Threat Flags

None. T-05-25: the panel shows fixed copy, the import error is never rendered (tested), the unknown id is rendered as escaped text (tested). T-05-26: dev strings are absent from the fixtures production bundle (checked); 05-19 adds them to the leak markers.

## Commits

- f046037: feat(05-07): StatusPanel and the lesson chunk load state
- 918e774: feat(05-07): lesson frame states, unknown-id page and dev status badges
