---
phase: 05-content-engine-app-shell-deploy
plan: "15"
subsystem: walker-qa
tags: [walker, performance-budget, lcp, cls, long-task, gzip, word-parity, review-screens, qa-03, cont-02, qa-05]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-14 pointer, keyboard and reduced-motion passes; 05-03 manifest steps[].words; 05-01 fixtures build with .vite/manifest.json"
provides:
  - "tests/walker/perf-budget.json: the DESIGN.md section 8 budget numbers the walker enforces"
  - "tests/walker/perf.ts: observers registered before navigation, measureColdLoad, medianOf3, gzip sum of every loaded .js file, per-chunk sizes from the fixtures manifest"
  - "walker perf tests: shell entry on / and /tracks, route JavaScript, MDX chunk, LCP, long-task total and CLS per lesson, every interaction chunk; interaction latency warns only"
  - "tests/walker/words.ts: domStepWords and expectStepWords, called on every screen of the pointer pass"
  - "DESIGN.md section 8 rows for lesson route JavaScript, MDX chunk, interaction chunk, LCP, long-task total and interaction latency"
  - "scripts/design/perf-budget.test.ts: DESIGN.md rows and perf-budget.json cannot disagree"
affects: [05-16, 05-18, 06, 07, 08]

actuals:
  tokens: 6100
  tasks: 3
  commits: 2
plan_head_before: c7244bdc4b9e69f5fb7729d867e2c514e0a2d227
plan_head_after: 43704dc0df217d85e95962286bdf62fe0e34d17b

key-files:
  created:
    - tests/walker/perf-budget.json
    - tests/walker/perf.ts
    - tests/walker/words.ts
    - scripts/design/perf-budget.test.ts
  modified:
    - tests/walker/walker.spec.ts
    - tests/walker/passes.ts
    - tests/walker/manifest.ts
    - docs/DESIGN.md

key-decisions:
  - "Byte budgets are the strict gate (gzip level 9 of the files the page loaded, read back from dist-walker/); vitals use the median of three cold loads in fresh contexts with the generous research limits"
  - "Interaction chunk size is the gzip size of the chunk file the manifest names for each src/interactions/ entry; shared vendor already sits in separate chunks, so the file is own code"
  - "Interaction latency (slowest event entry in the pointer pass) adds an annotation and a console warning only, switchable to fail through perf-budget.json"
  - "Word parity is checked on each screen at rest, before its interaction runs"

metrics:
  duration: "one session"
  completed: 2026-11-29
---

# Phase 5 Plan 15: performance budget, word parity and full fixture review Summary

The walker now fails a lesson that is too heavy, too slow or shifts too much, fails a screen whose word count differs from the validator's, and every fixture screen passes the machine review at three widths in both themes.

## What was built

- **Budget file and probe** (`tests/walker/perf-budget.json`, `tests/walker/perf.ts`): the numbers from DESIGN.md section 8 (180 / 300 / 20 / 60 KB gzip, LCP 2,500 ms, long-task total 200 ms, CLS below 0.1, interaction latency 200 ms warn). `installPerfObservers` registers the LCP, long-task, layout-shift and event observers with `page.addInitScript` before `goto`; `measureColdLoad` opens a new context, waits for the route's content and network idle, reads the vitals before any input, and sums the gzip size of every `.js` Resource Timing entry from `dist-walker/`. `measureMedian` runs three and keeps the medians.
- **Walker tests** (`tests/walker/walker.spec.ts`): "shell entry JavaScript on `/` and `/tracks`", "every interaction chunk is within budget", and per lesson "performance budget" (route JavaScript, the lesson's MDX chunk from `.vite/manifest.json`, LCP, long tasks, CLS). `pointerPass` registers the observers too and reports the slowest input event.
- **Word parity** (`tests/walker/words.ts`): `domStepWords` hides `[data-claim-meta]`, `pre` and `code`, reads `innerText`, restores, and counts with the shared `countWords`; `expectStepWords` fails with the step id, the manifest count and the screen count. `WalkerStep` gained `words`.
- **DESIGN.md section 8**: six new rows (no backticked id, so the review `CHECKS` row rule is untouched); `scripts/design/perf-budget.test.ts` ties every row to the JSON and keeps `200 KB`, `180 KB gzip`, `CLS below 0.1` and `60 fps`.

## Measured numbers (fixtures build, local Chrome, median of 3)

| Route | LCP | Long-task total | CLS | JavaScript gzip | MDX chunk gzip |
|-------|-----|-----------------|-----|-----------------|----------------|
| `/` (shell entry) | 104-124 ms | 0 ms | 0.000 | 157.4 KB | n/a |
| `/tracks` (shell entry) | 116-124 ms | 0 ms | 0.000 | 157.9 KB | n/a |
| `/learn/fx-a-goal-in-ten-actions` | 260-400 ms | 0 ms | 0.005-0.035 | 217.0 KB | 1.4 KB |
| `/learn/fx-pitch-tools` | 144-400 ms | 0 ms | 0.000 | 216.6 KB | 1.0 KB |

(The two figures per cell are the first run and the final full run; the byte sums are identical in both.)

Lesson route JavaScript is index 151.4 KB, `LessonPage` 59.8 KB, `lessons` 4.1 KB, the lesson chunk 1.0-1.4 KB and two tiny shared chunks. Largest interaction chunks: `OrderSequence` 38.0 KB (limit 60), `DragTable` 8.4 KB, `ScenePlayback` 3.5 KB; the rest are under 3.1 KB. Headroom: route JavaScript has 83 KB to spare under 300, shell entry 22 KB under 180.

Interaction latency (warn only): `fx-a-goal-in-ten-actions` 128-304 ms across runs (over 200 ms on two of three runs, so a warning was printed); `fx-pitch-tools` 16 ms. The slow event is in the goal fixture's ordering interaction while Playwright drives a drag; it is the number to watch when latency starts to fail in Phase 7.

## Machine review of every fixture screen (Task 3)

Run on the fixtures build, port 4175, all step ids, widths 375, 768, 1440, both themes:

- `/learn/fx-a-goal-in-ten-actions` (9 steps): `REVIEW: PASS — 0 fail, 31 warn`
- `/learn/fx-pitch-tools` (8 steps): `REVIEW: PASS — 0 fail, 12 warn`

No FAIL, so no runtime component changed and no lesson file changed; 05-18 verifies the fixtures as they stand. Warnings, all looked at:

- `card-grid` (30 on the goal fixture, 12 on the pitch fixture): three or four identical stacked rows on the ordering, predict, quiz and recall screens (for example 4 boxes of 343 x 66 px at 375 px). They are the learner's option and sequence lists, a control pattern, not a decorative card grid. Accepted; the check is a warn by design.
- `taste-copy` (1, goal fixture): one stat-strip finding, the existing warning noted in 05-14.

## Task commits

1. Task 1 (tracer): `3dcf5ae` performance budget measured on every walked lesson and the shell entry routes. The tracer gate (re-run the perf tests end to end before expanding) passed: 5 perf tests green, and a temporary lesson-route limit of 100 KB made the test fail with the file list, as it should.
2. Task 2: `43704dc` word-count parity and the DESIGN.md budget rows. Test first (3 of 5 parity tests failed before the rows existed); a manifest `words` value raised by 1 made the pointer pass fail naming step `hook-ten-actions`, manifest 30, screen 29.
3. Task 3: no commit. The review passed with no FAIL, so there were no fixes to make.

## Verification

- `npx vitest run scripts/design`: 8 files, 188 tests pass. Whole `npx vitest run`: one run had a 5 s timeout in `verify-lesson.test.ts` (exits 2 test) while the machine was busy; the file passes alone (10 of 10).
- `npx tsc --noEmit` and `npx biome check .` clean.
- `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts`: 19 passed.

## Deviations from Plan

None. The plan executed as written. Two small choices inside its latitude: the word-parity call sits at the start of each screen (before its interaction), and the budget is read from the JSON inside `passes.ts` for the latency warning.

## Known Stubs

None.

## Threat Flags

None. No new network surface; the probe only reads `dist-walker/`.

## Self-Check: PASSED

- FOUND: tests/walker/perf-budget.json, tests/walker/perf.ts, tests/walker/words.ts, scripts/design/perf-budget.test.ts
- FOUND commits 3dcf5ae and 43704dc
