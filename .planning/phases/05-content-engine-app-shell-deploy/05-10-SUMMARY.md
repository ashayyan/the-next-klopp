---
phase: 05-content-engine-app-shell-deploy
plan: "10"
subsystem: app-shell
tags: [app-bar, home, next-action, not-found, route-error, accessibility, plat-02]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-07 StatusPanel, Breadcrumb, usePageTitle, frame states; 05-02 virtual module lessons, order, conceptSummaries; Phase 4 RadioMenu, ShellBar THEME_OPTIONS, theme helpers"
provides:
  - "src/ui/shell/AppBar.tsx: AppBar({ current }) with skip link, wordmark, nav Main, Theme menu, narrow Menu, dev-only Drafts visible badge"
  - "src/content/nextAction.ts: nextAction(lessons, order, completed, conceptSummaries?) and trimSummary"
  - "src/routes/home.tsx: one primary action, populated and empty states"
  - "src/routes/route-error.tsx: RouteError (default) and errorMessage"
  - "src/routes/not-found.tsx rebuilt with AppBar and StatusPanel"
  - "src/routes.ts: ErrorBoundary on every route"
  - "RadioMenu optional links prop; StatusPanel optional children"
affects: [05-11, 05-17, 05-18, 05-19, 06]

actuals:
  tokens: 9200
  tasks: 2
  commits: 3
plan_head_before: 272a2b372014c016e4dd7b340a6e526715f06ea9
plan_head_after: 9d634f67324d8791255784e14e84924e62eb60b3

tech-stack:
  added: []
  patterns:
    - "Shell pages render <AppBar> and their own main#content (tabIndex -1) so the route list stays flat"
    - "Next-action selector is a pure function over the lesson list, study order and a completed set; Phase 6 passes real progress"
    - "One ErrorBoundary added by mapping over the finished route list, so routes added later (05-17) get it automatically"

key-files:
  created:
    - src/ui/shell/AppBar.tsx
    - src/ui/shell/AppBar.test.tsx
    - src/content/nextAction.ts
    - src/content/nextAction.test.ts
    - src/routes/route-error.tsx
    - src/routes/route-error.test.tsx
    - src/routes/home.test.tsx
  modified:
    - src/routes/home.tsx
    - src/routes/not-found.tsx
    - src/routes.ts
    - src/ui/Menu.tsx
    - src/ui/shell/StatusPanel.tsx

key-decisions:
  - "nextAction takes an optional fourth argument, conceptSummaries, because the specified three-argument signature has no source for the summary; home passes the virtual module's map"
  - "Track title comes from TRACKS (pure module) and the part letter from the chapter id, so the selector imports no build module"
  - "A summary with no sentence end inside 30 words is cut at 30 words and closed with a full stop"
  - "The narrow Menu is RadioMenu with a new optional links prop (Menu.LinkItem items, a separator, then the theme radios); existing RadioMenu output is unchanged without it"
  - "The skip link is a plain #content anchor that sits offscreen as a 44 px target (not sr-only) so review tap-size passes; the browser moves focus to main#content (tabIndex -1)"
  - "Current nav link: aria-current=page, font-semibold and decoration-2! in ink, never accent"
  - "The dev-only Dev routes link stays on home, after the secondary links, in the dev build only"
  - "ErrorBoundary is attached with a final map over the route list rather than per route object"
  - "Tests render through renderToStaticMarkup and prerenderToNodeStream in the node environment (the repo has no jsdom); route errors are produced by a throwing loader, since React error boundaries do not run on the server"

requirements-completed: []

coverage:
  - id: D1
    description: "App bar: skip link first, wordmark link, nav Main with Tracks and What's new, aria-current on the current page, Theme menu from 768 px, Menu below, Drafts visible in the dev build only"
    requirement: PLAT-02
    verification:
      - kind: unit
        ref: "src/ui/shell/AppBar.test.tsx"
        status: pass
      - kind: review
        ref: "npm run review:screens -- / --fixtures --port 4175 (tap-size, control-names, no-overflow at 320/375/768/1440)"
        status: pass
  - id: D2
    description: "nextAction returns the first shipped non-fixture lesson in study order with prerequisites completed, else null; summary cut at a sentence end within 30 words"
    requirement: PLAT-02
    verification:
      - kind: unit
        ref: "src/content/nextAction.test.ts"
        status: pass
  - id: D3
    description: "Home: one primary button in both states, Start: {title} with context line, summary and both secondary links; empty state with Browse the tracks; no pitch"
    requirement: PLAT-02
    verification:
      - kind: unit
        ref: "src/routes/home.test.tsx"
        status: pass
      - kind: review
        ref: "REVIEW: PASS — 0 fail, 0 warn (/ on the fixtures build, empty state)"
        status: pass
  - id: D4
    description: "Not-found names the path as escaped text with Back to home and Browse the tracks; route error shows This page hit an error, Reload page and a closed Error details with the message only; every route has an ErrorBoundary"
    requirement: PLAT-02
    verification:
      - kind: unit
        ref: "src/routes/route-error.test.tsx"
        status: pass
      - kind: review
        ref: "REVIEW: PASS — 0 fail, 0 warn (/no-such-page on the fixtures build)"
        status: pass
---

# Phase 5 Plan 10: App bar, home and error screens Summary

**Shell app bar on every shell page, a home with one next action (or an honest empty state), and a not-found page and route error boundary that always lead home.**

## What was built

- **AppBar** with a skip link, wordmark, "Tracks" and "What’s new" nav links, the Theme menu from 768 px, and one "Menu" button below it (Home, Tracks, What’s new, then the theme radios). The dev build shows a "Drafts visible" badge from 768 px.
- **nextAction()** returns the first shipped, non-fixture lesson in study order whose prerequisites are all in `completed`, with track title, part letter, minutes and a summary of at most 30 words.
- **Home** shows the lesson title, the context line, the summary, one primary "Start: {title}" button and the two secondary links. With no shipped lesson (the Phase 5 production state) it shows "The first lesson is on its way" and "Browse the tracks".
- **Not-found** and **RouteError** use StatusPanel with the app bar. `ErrorBoundary` is attached to every route.

## Review results (fixtures build, port 4175)

- `/`: `REVIEW: PASS — 0 fail, 0 warn` (the empty home, since fixtures never ship)
- `/no-such-page`: `REVIEW: PASS — 0 fail, 0 warn`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Skip link failed tap-size in review**
- **Found during:** Task 2 review run
- **Issue:** the first version used `sr-only` plus padding classes; the padding overrode the 1 px box, so the unfocused link measured 34 x 26 px and sat 0 px from the wordmark. Six tap-size failures.
- **Fix:** the link is a 44 px target translated off the top of the page until it takes focus.
- **Files modified:** src/ui/shell/AppBar.tsx
- **Commit:** 6e20a2f

**2. [Rule 3 - Blocking] nextAction signature lacked a summary source**
- **Issue:** the specified `nextAction(lessons, order, completed)` cannot return a concept summary without the summaries map.
- **Fix:** optional fourth argument `conceptSummaries` (defaults to empty, summary then empty string).
- **Files modified:** src/content/nextAction.ts
- **Commit:** 1dec6df

**3. Test environment.** The plan names jsdom for home and AppBar tests, but the repo has none and adding a package is out of scope. Tests use static markup and the data-router prerender in the node environment, like the existing LessonPage tests. Focus-on-route-change and the skip link's focus move are browser behaviours left to the walker and the review.

**4. routes.test.ts not edited.** The "ErrorBoundary on every route" test lives in route-error.test.tsx; the existing path-list assertions in routes.test.ts still hold unchanged.

## Known Stubs

None. "Tracks" and "What’s new" links point at `/tracks` and `/whats-new`, which land on the not-found page until 05-17 adds them (planned).

## Deferred Issues

None from this plan. `biome ci` reports one pre-existing info in src/ui/Dialog.tsx (noUselessTernary), unrelated.

## Threat Flags

None. T-05-33 (message only, closed details, no stack) and T-05-34 (path as escaped text) are covered by tests.

## Self-Check: PASSED

- Files exist: AppBar.tsx, nextAction.ts, route-error.tsx, home.tsx, not-found.tsx, this SUMMARY.
- Commits found: 1dec6df, 6e20a2f, 9d634f6.
- `npx vitest run` 82 files pass, `npx tsc --noEmit` clean, `npx biome ci .` no errors.
