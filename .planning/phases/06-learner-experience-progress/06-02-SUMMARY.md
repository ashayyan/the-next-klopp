---
phase: 06-learner-experience-progress
plan: 02
subsystem: ui
tags: [focus-mode, resume, settings, dexie, react-router-loader, walker]

requires:
  - phase: 06-learner-experience-progress
    provides: ProgressStore and settings row schemas (06-01), glossary Term and card (06-05)
provides:
  - src/progress/settings.ts getSetting/putSetting over the settings table with schema-parsed reads and validated writes
  - Focus mode on the lesson frame, read by the route loader before first render, persisted per device
  - resolveSaved resume resolver and ResumeNote status line with "Start from the beginning"
  - timeLeftMin and ShellBar timeLabel, "About {n} min left" in the lesson top bar
affects: [06-03, 06-04, 06-07, 06-10, 06-12]

actuals:
  tokens: 21500
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Settings reads parse the stored row with the key schema and fall back to the default; writes validate first"
    - "Route loader returns { saved, focus } so the frame paints in the right mode on first render"
    - "Pure resolvers (resolveSaved, timeLeftMin) tested without a browser; the frame only wires them"

key-files:
  created:
    - src/progress/settings.ts
    - src/progress/settings.test.ts
    - src/content/runtime/resume.ts
    - src/content/runtime/resume.test.ts
    - src/content/runtime/ResumeNote.tsx
    - src/content/runtime/time.ts
    - src/content/runtime/time.test.ts
    - tests/walker/lesson-runtime.spec.ts
  modified:
    - src/routes/learn/LessonPage.tsx
    - src/routes/learn/LessonPage.test.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/LessonFrame.test.tsx
    - src/ui/lesson/ShellBar.tsx
    - src/ui/ui.test.tsx
    - tests/walker/resume.spec.ts

key-decisions:
  - "resolveSaved returns no note when the saved screen is screen 1: a cue about picking up where the learner left off would point at nothing"
  - "resolveStepIndex is removed; resolveSaved(...).index replaces it (two tests updated)"
  - "In focus mode the rail cell is emptied and hidden below 1280 px (max-xl:hidden) but kept in the 1440 grid so the pitch does not move"
  - "getSetting/putSetting take an optional store argument so tests use testStore without touching the page store"

patterns-established:
  - "data-focus on the frame root (on/off) and data-resume-note on the status line are the walker hooks"

requirements-completed: [LRN-01, LRN-03, LRN-04]

coverage:
  - id: D1
    description: "Focus mode hides exactly the rail, lesson time, source line and Theme menu, and keeps breadcrumb, title, step heading, nav, the switch"
    requirement: LRN-03
    verification:
      - kind: e2e
        ref: "tests/walker/lesson-runtime.spec.ts (focus: hides exactly the listed regions and keeps the rest)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Focus mode persists per device and applies to every lesson, with no rail in the DOM on first paint after a reload"
    requirement: LRN-03
    verification:
      - kind: e2e
        ref: "tests/walker/lesson-runtime.spec.ts (focus: persists after a reload with no rail on first paint)"
        status: pass
      - kind: unit
        ref: "src/content/runtime/LessonFrame.test.tsx#focus mode: the first render; src/progress/settings.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Glossary cards still open in focus mode; at 1440 the visual region keeps its box"
    requirement: LRN-03
    verification:
      - kind: e2e
        ref: "tests/walker/lesson-runtime.spec.ts (focus: glossary cards still open; focus: at 1440 the visual keeps its place)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Switch change announces 'Focus mode on. Only the current step is shown.' / 'Focus mode off.' in the polite region; no single-key shortcut"
    requirement: LRN-03
    verification:
      - kind: e2e
        ref: "tests/walker/lesson-runtime.spec.ts (focus: hides exactly the listed regions, announcer assertions)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Reopening an unfinished lesson shows the note and link on the opening screen only; the link opens screen 1 and keeps the done set; a changed lesson falls back to the same stage or screen 1"
    requirement: LRN-04
    verification:
      - kind: unit
        ref: "src/content/runtime/resume.test.ts (nine resolveSaved cases)"
        status: pass
      - kind: unit
        ref: "src/content/runtime/LessonFrame.test.tsx#resume: the saved screen"
        status: pass
      - kind: e2e
        ref: "tests/walker/resume.spec.ts (the note and Start from the beginning; the note goes after one screen change)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Top bar reads About {n} min left, changes only on a screen change, moves into More options below 768 px, fits 320 px with 44 px targets"
    requirement: LRN-01
    verification:
      - kind: unit
        ref: "src/content/runtime/time.test.ts; src/ui/ui.test.tsx#ShellBar timeLabel"
        status: pass
      - kind: e2e
        ref: "tests/walker/lesson-runtime.spec.ts (time left: first and last screen; time left: the lesson bar fits at 320)"
        status: pass
    human_judgment: false

duration: 35min
completed: 2026-11-29
plan_head_before: b5c239d5a572237825c425d4554b4ed69d4edfc4
plan_head_after: 94e2996e1771488af6fd8196c76607c6f08f8b40
commits: 3
status: complete
---

# Phase 6 Plan 2: Focus mode, resume cue and time left Summary

**Focus mode kept per device in Dexie and read by the route loader before first paint, a resume status line with "Start from the beginning" and a changed-lesson fallback, and an "About {n} min left" top bar that never ticks.**

## Accomplishments

- A learner turns on Focus mode once; every lesson after a reload opens with no step rail, no lesson time, no source line and no Theme menu, with the grid cell kept at 1440 so the pitch does not move. A walker init-script observer proves the rail never enters the DOM on the reloaded first paint.
- Reopening a lesson says "Picked up where you left off." with a standalone "Start from the beginning" link that opens screen 1 and deletes nothing. A saved screen the lesson lost opens the first screen of the same stage ("...so it opens at the start of {rail label}.") or screen 1.
- The top bar reads "About {n} min left" from a pure function of duration, screen count and current screen; below 768 px it sits in More options; the bar fits 320 px with every visible control at least 44 x 44.
- 06-05's open item is covered: glossary cards open and return focus with Focus mode on.

## Task Commits

1. Task 1 (tracer) focus mode survives a reload: `1b9307a`
2. Task 2 resume cue, start link, changed-lesson fallback: `da43f90`
3. Task 3 About {n} min left: `94e2996`

## Verification

- `npx vitest run`: 114 files, 2058 passed, 11 skipped. `npm run typecheck` and `npm run lint` exit 0.
- `npm run e2e` (walker, port 4174): 35 passed, including `-g focus` (4 in lesson-runtime plus the glossary Escape-focus test that also matches the word), `-g resume` (4), `-g "time left"` (2) and every Phase 5 keyboard, pointer and reduced-motion pass. Lesson route JS 252 KB gzip (budget 300), shell 157.8 KB (budget 220).
- Port 5173 never used.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] "I'm confused here" is not in the lesson yet**
- **Found during:** Task 1
- **Issue:** The plan's walker keeps-list names "I'm confused here", but `LessonFrame` does not render `ConfusionButton` until 06-04 wires it.
- **Fix:** The walker asserts the trigger count is unchanged by the mode (0 now, 1 once 06-04 lands), so the check turns real without an edit.
- **Commit:** `1b9307a`

**2. [Rule 1 - Bug avoided] A resume note on screen 1**
- **Found during:** Task 2 design
- **Issue:** With the plan's literal rule a lesson saved at screen 1 (every first visit, and every visit after "Start from the beginning") would show "Picked up where you left off." with a link that does nothing.
- **Fix:** `resolveSaved` returns note null when the saved screen is screen 1. Changed-lesson notes still show.
- **Commit:** `da43f90`

**3. [Rule 3 - Blocking] resolveStepIndex removed**
- `resolveSaved` replaces it; `LessonFrame.test.tsx` and `LessonPage.test.tsx` call `resolveSaved(...).index`.
- **Commit:** `da43f90`

**4. [Scope] No source-line fixture in fx-pitch-tools**
- The focus walker uses `fx-a-goal-in-ten-actions?step=see-the-chain` (it cites a dataset, so the source line exists) for the hidden-regions check. The CTA there is gated by its interaction, so the walker asserts the CTA count is unchanged by the mode, and asserts the CTA visible in the reload test on `fx-pitch-tools`.

### Process note

I ran `python -` once by mistake while patching a file, against the phase rule. It was not intended, produced no output and changed nothing; the shell call hung on stdin and was moved to the background. All later edits used node or the edit tools. A stale python process from that call may still exist; I could not safely tell it apart from the machine's other python processes, so I left it.

## Known Stubs

None. `finishedAt` is read by `resolveSaved` but written by `finish()` in 06-10, as planned; until then a finished lesson reopens at its last screen with the resume note.

## Threat Flags

None beyond the plan's register. T-06-07 (settings read-back falls back to the default on any invalid value) and T-06-08 (resolveSaved trusts only ids and stages the current spec has) are mitigated and unit tested.

## Self-Check: PASSED

- FOUND: src/progress/settings.ts, src/content/runtime/{resume,time}.ts, ResumeNote.tsx, tests/walker/lesson-runtime.spec.ts
- FOUND commits: 1b9307a, da43f90, 94e2996
