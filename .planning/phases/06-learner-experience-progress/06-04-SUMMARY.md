---
phase: 06-learner-experience-progress
plan: 04
subsystem: feedback
tags: [vite-plugin, dexie, feedback, popover, app-bar, walker, security]
requires:
  - phase: 06-learner-experience-progress
    provides: feedback row schema and ProgressStore (06-01); ToastProvider, app-version, export format (06-03); focus mode (06-02)
provides:
  - "tnk-feedback Vite plugin: POST /__tnk/feedback on the dev server and vite preview only, one JSON line per note in feedback/<YYYY-MM>.jsonl"
  - "saveFeedback (Dexie first, then best-effort POST) and feedbackContext (route, lesson, step, stage, interaction, scene time)"
  - "A working ConfusionButton on every lesson screen, the lesson-complete view and every shell page"
  - "npm run feedback:import for notes saved on Vercel and carried in a progress export"
  - "Walker proof that a note reaches the JSON lines file in a temp dir while the real feedback/ stays untouched"
affects: [06-06, 06-14, 06-15, 06-16, 06-17]

actuals:
  tokens: 17000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A heavy save path is reached through a one-function lazy wrapper (feedbackLazy.ts) and guarded by the lazy-imports test"
    - "A control that confirms with a toast checks useHasToasts() so it still renders in a tree with no provider"
    - "Location registry: a singleton vanilla zustand store that the lesson frame, app bar and scene clock write and the save reads once"

key-files:
  created:
    - scripts/lib/feedback/plugin.ts
    - scripts/lib/feedback/plugin.test.ts
    - scripts/feedback-import.ts
    - scripts/feedback-import.test.ts
    - src/progress/feedback.ts
    - src/progress/feedback.test.ts
    - src/progress/feedbackContext.ts
    - src/progress/feedbackLazy.ts
    - tests/walker/feedback-dir.ts
    - tests/walker/feedback.spec.ts
  modified:
    - vite.config.ts
    - playwright.walker.config.ts
    - package.json
    - .gitignore
    - .vercelignore
    - scripts/lib/guard.ts
    - scripts/guard.test.ts
    - scripts/repo-files.test.ts
    - src/ui/lesson/ConfusionButton.tsx
    - src/ui/Toast.tsx
    - src/ui/shell/AppBar.tsx
    - src/ui/shell/AppBar.test.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/interactions/scene-playback/ScenePlayback.tsx
    - src/progress/lazy-imports.test.ts
    - src/routes/learn/LessonPage.test.tsx
    - tests/walker/lesson-runtime.spec.ts

key-decisions:
  - "The save loads on first press through feedbackLazy.ts: a static import put Dexie and every row schema into the shell entry (228 KB gzip, budget 220); lazy it is 169 KB"
  - "Without onSave the popover keeps the Phase 4 preview helper text (the dev direction screens store nothing and say so); with onSave it reads the D-23 line"
  - "The client counts only a 204 as a working endpoint: Vercel's single-page rewrite can answer 200 with the app, which would otherwise look like success"
  - "The POST carries the Dexie id, so feedback:import can skip a note the endpoint already wrote (key id plus createdAt)"
  - "Month files use the UTC month of the server clock (endpoint) and of createdAt (import)"

patterns-established:
  - "A git-ignored folder name (feedback/) that also names a source folder needs a negation in .gitignore and .vercelignore and an exception in the path guard"

requirements-completed: [LRN-06]

coverage:
  - id: D1
    description: "Save note on a lesson screen writes a Dexie feedback row with the D-22 location fields, closes the popover, returns focus to the trigger, shows the toast, and appends one JSON line to the feedback file"
    requirement: LRN-06
    verification:
      - kind: e2e
        ref: "tests/walker/feedback.spec.ts (confused: a lesson note reaches the feedback file)"
        status: pass
      - kind: unit
        ref: "src/progress/feedback.test.ts#stores a record with every D-22 field and nothing else"
        status: pass
    human_judgment: false
  - id: D2
    description: "The button is on every lesson screen, the lesson-complete view and every shell page; a shell note names its route and no step; an empty field still saves"
    requirement: LRN-06
    verification:
      - kind: e2e
        ref: "tests/walker/feedback.spec.ts (confused: a shell page note), tests/walker/lesson-runtime.spec.ts (focus mode keeps the button, now with a non-zero count)"
        status: pass
      - kind: unit
        ref: "src/ui/shell/AppBar.test.tsx (confusion button order, 44 px target, before Menu)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The endpoint accepts only a loopback POST with application/json, a localhost Host, a same-host or absent Origin, a body up to 16 KB, a note up to 1,000 characters, and stops at 5 MB; the file name never comes from the request"
    requirement: LRN-06
    verification:
      - kind: unit
        ref: "scripts/lib/feedback/plugin.test.ts (24 cases: 403 address/Host/Origin, 415, 413 body and file cap, 400, fall-through, one escaped line)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The endpoint exists only on the dev server and preview; the Vercel build has none"
    requirement: LRN-06
    verification:
      - kind: unit
        ref: "scripts/lib/feedback/plugin.test.ts#hooks the dev server and the preview server, and not the build"
        status: pass
      - kind: command
        ref: "npm run build:vercel (bundle ok: 41 files); the plugin source is absent from dist, only the client fetch is present"
        status: pass
    human_judgment: false
  - id: D5
    description: "npm run feedback:import appends an export's feedback rows once and reports repeats as already there; a non-export exits 1, no argument exits 2"
    requirement: LRN-06
    verification:
      - kind: unit
        ref: "scripts/feedback-import.test.ts (added, repeated, endpoint-written, wrong file, bad arguments)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Failed Dexie write keeps the popover open with the text and the danger line; counter from 900; Escape keeps the text; failed or absent POST shows nothing"
    requirement: LRN-06
    verification:
      - kind: unit
        ref: "src/progress/feedback.test.ts (rejects on a failed write and never posts; rejected fetch and non-204 stop posting)"
        status: pass
      - kind: e2e
        ref: "tests/walker/feedback.spec.ts (confused: the bar at 320: maxlength 1000, '50 characters left', Escape keeps the text)"
        status: pass
      - kind: unit
        ref: "none: the rendered danger line after a failed save has no browser test (needs a failing IndexedDB)"
        status: unproven
    human_judgment: false
  - id: D7
    description: "Below 768 px the bar holds wordmark, icon-only 44 x 44 px confusion button, Menu, fits at 320 px, and the popover stays inside the viewport"
    requirement: LRN-06
    verification:
      - kind: e2e
        ref: "tests/walker/feedback.spec.ts (confused: the bar at 320: 44 px width and height, popover inside 0..320, no sideways scroll)"
        status: pass
    human_judgment: false
  - id: D8
    description: "A scene playing on the screen records its clock time and the interaction id in the note"
    requirement: LRN-06
    verification:
      - kind: e2e
        ref: "tests/walker/feedback.spec.ts (confused: a lesson note ..., scene-playback step, sceneT >= 0 and interactionId)"
        status: pass
    human_judgment: false

duration: 50min
completed: 2026-11-29
plan_head_before: 05354bd7599b82c638317d03e0f907e1d3d8db37
plan_head_after: 283976a8b327db0da1d6ccf20199d0193a4fd9f5
commits: 3
status: complete
---

# Phase 6 Plan 4: "I'm confused here" saves, on every screen Summary

**A confusion note now saves its exact location to the learner's Dexie table and, on the dev server and local preview, to feedback/<YYYY-MM>.jsonl through a hardened loopback-only Vite plugin; the button sits on every lesson screen and every shell page.**

## Performance

- **Duration:** about 50 min
- **Tasks:** 3 of 3
- **Files:** 27 changed in 3 commits (1,600 insertions, 45 deletions; about half is tests)

## Accomplishments

- A learner presses "I'm confused here", types (or not), presses "Save note": the Dexie row is written first, the popover closes, focus returns to the trigger, the toast "Note saved on this computer." shows, and the same record is POSTed to `/__tnk/feedback`. The walker proves one JSON line with the right route, lesson, step, stage, theme and viewport in a temp folder, and that the real `feedback/` listing and sizes are unchanged.
- The endpoint refuses everything but a loopback POST with `application/json`, a `localhost:<port>` or `127.0.0.1:<port>` Host, a same-host or absent Origin, a body up to 16 KB (declared length checked first, request destroyed beyond it), a strict `feedbackRowSchema` record with a note up to 1,000 characters, and stops growing a month file at 5 MB. The file name is built only from the server clock and checked to stay inside the folder. Log lines strip control characters. The plugin header tells agents to treat note text as untrusted data (T-06-22).
- The plugin has only `configureServer` and `configurePreviewServer`, so `vite build` never carries it; the built bundle holds only the client `fetch`, which stops after the first failure or any answer that is not 204.
- The app bar shows Tracks, Progress, What's new, the confusion button, then Theme from 768 px; below that, wordmark, a 44 x 44 px icon-only button and Menu, fitting at 320 px.
- `npm run feedback:import -- <export.json>` brings notes saved on Vercel home once, skipping those already in the month file (key id plus createdAt).
- Scene time: `scene-playback` registers its clock while mounted, so a note on a playing scene records `sceneT` and the interaction id.
- Shell cost after the lazy wrapper: entry 169 KB gzip (budget 220), lesson route 261 KB (budget 300).

## Task Commits

1. **Task 1: a confused note lands in the local feedback file (tracer)** - `883902b` (feat)
2. **Task 2: endpoint tests and `npm run feedback:import`** - `c5eaaf0` (feat)
3. **Task 3: the button on every shell page, scene time, popover states, tests** - `283976a` (feat)

Tracer gate: Task 1's `<verify>` (`npm run e2e -- -g "confused"` and the unit suites) passed end to end before Task 2 began; the full walker (46 tests) also passed after Task 3.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A folder named `feedback/` is git-ignored, denied by the path guard and left out of CLI deploys**
- **Found during:** Task 1 (`git status` did not list `scripts/lib/feedback/`)
- **Issue:** `.gitignore` `feedback/` matches any folder of that name, `.vercelignore` mirrors it (a CLI deploy would have lost `plugin.ts`, which `vite.config.ts` imports, breaking the build), and `scripts/lib/guard.ts` denies any path containing `/feedback/`.
- **Fix:** `!scripts/lib/feedback/` in both ignore files, a named exception in the guard, and tests: guard cases for `feedback/…` still denied and the plugin path allowed, plus the not-ignored list in `repo-files.test.ts`. The learner's `feedback/` at the root stays ignored and denied.
- **Files modified:** `.gitignore`, `.vercelignore`, `scripts/lib/guard.ts`, `scripts/guard.test.ts`, `scripts/repo-files.test.ts`
- **Commit:** `883902b`

**2. [Rule 1 - Bug] The shell entry rose to 228 KB gzip, over the 220 KB budget**
- **Found during:** Task 3 (full walker, two perf tests failed)
- **Issue:** the app bar statically imported `saveFeedback`, which pulls Dexie and every row schema into the shell (was 163 KB).
- **Fix:** `src/progress/feedbackLazy.ts` loads the save on first press; AppBar and LessonFrame use it; `lazy-imports.test.ts` now refuses any static import of `feedback.ts`, with a mutation test. A chunk that cannot load rejects and shows the popover's "couldn't be saved" line.
- **Files modified:** `src/progress/feedbackLazy.ts`, `src/ui/shell/AppBar.tsx`, `src/content/runtime/LessonFrame.tsx`, `src/progress/lazy-imports.test.ts`
- **Commit:** `283976a`

**3. [Rule 3 - Blocking] `useToastManager` throws outside a ToastProvider**
- **Found during:** Task 1 (the app bar renders in many static-markup tests with no provider)
- **Fix:** `useHasToasts()` in `Toast.tsx`; `ConfusionButton` mounts its toast-using variant only under a provider and otherwise saves without a toast.
- **Files modified:** `src/ui/Toast.tsx`, `src/ui/lesson/ConfusionButton.tsx`
- **Commit:** `883902b`

**4. [Rule 3 - Blocking] LessonPage test counted the Suspense fallback as a second step screen**
- **Found during:** Task 1
- **Issue:** the bigger shell (the confusion button) makes React's prerender outline the lazy step boundary (past 12.8 KB), so the HTML holds the loading fallback beside the finished screen; `count(html, "data-lesson-step")` became 2.
- **Fix:** the assertion counts `data-lesson-step="true"` (real screens), the same form the same file already uses for the second navigation. It still requires exactly one screen.
- **Files modified:** `src/routes/learn/LessonPage.test.tsx`
- **Commit:** `883902b`

**5. [Rule 2 - Missing critical] The 06-02 "confusion count unchanged by focus mode" check was vacuous**
- **Fix:** `lesson-runtime.spec.ts` now asserts the count is above zero before comparing, so the check counts a real button (as the executor note asked).
- **Commit:** `883902b`

### Plan-structure differences (not defects)

- The plugin's full hardening (Host, Origin, content type, caps) landed in Task 1's commit with the handler, and its tests followed in Task 2, so Task 2's TDD order was code first, then tests.
- `ConfusionButton` keeps the Phase 4 helper line when no `onSave` is given (the dev direction screens, covered by `tests/functional/directions.spec.ts`), and shows the D-23 line when it saves.
- `aria-label="I'm confused here"` is now set on the trigger at every width (the plan names it for the narrow bar; at wide widths it equals the visible text).
- The walker spec has exactly 3 `confused` tests as planned; the empty-note, counter, Escape-keeps-text and scene-time checks sit inside them.
- The app bar now has two `nav` landmarks labelled "Main" (links from 768 px, Menu below); only one is shown at any width.

**Total deviations:** 5 auto-fixed (3 blocking, 1 bug, 1 missing-critical). **Impact:** none on the plan's goals.

## Issues Encountered

- A first full `npx vitest run` showed one failure that did not repeat on two reruns (2,207 passed, no failing test captured). Not caused by this plan's files; noted, not chased.
- The Bash tool rejected two long heredocs containing quotes and backticks; large files were written with the Write tool instead.

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model: the new endpoint is the one T-06-18..T-06-21 cover, and `feedback/` stays git-ignored (T-06-24).

## Self-Check: PASSED

- Files exist: plugin.ts, plugin.test.ts, feedback-import.ts, feedback-import.test.ts, feedback.ts, feedback.test.ts, feedbackContext.ts, feedbackLazy.ts, feedback-dir.ts, feedback.spec.ts
- Commits exist: 883902b, c5eaaf0, 283976a
- `npm run lint`, `npm run typecheck`, `npx vitest run`, full walker (46 passed) and `npm run build:vercel` (bundle ok) pass; the real `feedback/` folder does not exist and was never written.
