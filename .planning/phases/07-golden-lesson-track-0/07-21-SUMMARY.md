---
phase: 07-golden-lesson-track-0
plan: "21"
subsystem: phase-gate
tags: [gate, review-sweep, axe, validation, deferred-findings]

requires:
  - phase: 07-golden-lesson-track-0
    provides: golden lesson, placement, goals, Role Map, Track 0 lessons all shipped and frozen (07-01 to 07-20)
provides:
  - the full phase gate green on the phase branch (eleven commands, e2e 271 passed)
  - a taste review sweep of every UI-SPEC review-list screen at 375, 768, 1440 in both themes, 320 overflow, no FAIL left
  - an axe matrix of 16 new screen states at 3 widths in both themes, each with at most one visible [data-primary]
  - 07-VALIDATION.md complete (every row tied to a plan task and green, nyquist_compliant true)
  - every earlier deferred finding fixed or carried with a reason (deferred-items.md)
affects: [verify-work, ui-review, track-0]

actuals:
  tokens: 70000
  tasks: 3
  commits: 3
plan_head_before: 8f4baa9ff51765e2cc3b618a2535ba72481e2573
plan_head_after: 309acf26e10c2bdb4b9c25099e5b56fe5521b27a

tech-stack:
  added: []
  patterns:
    - "A swatch beside its words is its own legend: the placement row marks carry data-legend, so the review's legend-present check holds without a pitch"
    - "A refused store write is tested in the walker by patching IDBObjectStore put and add after load, never by loosening a check"

key-files:
  created: []
  modified:
    - src/content/mdx/SceneStill.tsx
    - src/routes/start/PfsaCourses.tsx
    - src/routes/goals/GoalsPage.tsx
    - src/routes/start/PlacementPart.tsx
    - src/ui/Slider.tsx
    - src/interactions/loop-steps/LoopSteps.tsx
    - tests/walker/accessibility.spec.ts
    - tests/walker/start-here.spec.ts
    - .planning/phases/07-golden-lesson-track-0/07-VALIDATION.md
    - .planning/phases/07-golden-lesson-track-0/deferred-items.md

key-decisions:
  - "The Play button of loop-steps became the quiet button: DESIGN.md allows an accent Play fill, but on touch-step-around it sat beside Continue as a second big accent button; one accent button per screen reads cleaner and the shared Button is smaller than the hand-rolled one"
  - "card-grid warnings on option lists are carried, not fixed: they are rows of one choice, the fix touches every shipped lesson, and the review rule stays as it is"
  - "No content was changed: nothing in the sweep needed a lesson, placement or role-card text edit"

requirements-completed: [GOLD-01, GOLD-02, T0-01, T0-02, T0-03, T0-04, T0-05]

status: complete
---

# Phase 7 Plan 21: Phase gate, taste sweep, axe matrix, validation map Summary

**Every Phase 7 gate is green on one branch: 271 walker tests, 16 new axe states, a clean taste sweep after one real finding (legend-present on the placement choice feedback) and five small fixes.**

## Task 1: gate table (phase branch, measured twice: at 8f4baa9 and after the fixes at eee7a17)

| # | Command | Exit | Result |
|---|---------|------|--------|
| 1 | `npm test` | 0 | 197 files, 3200 passed, 11 skipped |
| 2 | `node scripts/validate-content.ts` | 0 | 6 lessons checked, no problems |
| 3 | `npm run e2e` | 0 | 264 passed at 8f4baa9; 271 passed after 07-21 (6 new axe tests, 1 refused-save test) |
| 4 | `npm run build:vercel` | 0 | bundle ok: 125 files |
| 5 | `npm run palette` | 0 | floodlit dark and light PASS |
| 6 | `npm run tokens:check` | 0 | tokens ok |
| 7 | `npm run report:roles:check` | 0 | role-coverage report current |
| 8 | `npm run research:check` | 0 | pass |
| 9 | `npm run guard` | 0 | 1608 files ok |
| 10 | `npm run typecheck` | 0 | pass |
| 11 | `npm run lint` | 0 | pass |

Measured budgets (gzip, walker perf pass), before then after the fixes:

| Route | Before | After | Budget |
|-------|--------|-------|--------|
| shell `/` | 211.3 KB | 211.3 KB | 220 |
| shell `/tracks` | 209.5 KB | 209.5 KB | 220 |
| how-the-app-works | 299.7 KB | 299.9 KB | 300 (0.1 KB left) |
| pitch-dimensions | 298.4 KB | 298.5 KB | 300 |
| the-lesson-loop | 298.3 KB | 298.4 KB | 300 |
| fx-pitch-answers | 298.5 KB | 298.6 KB | 300 |
| fx-a-goal-in-ten-actions | 298.2 KB | 298.4 KB | 300 |
| fx-pitch-tools | 297.7 KB | 297.8 KB | 300 |

MDX chunks stay at 1.0 to 1.5 KB (limit 20); no interaction chunk is near 60 KB. No budget, threshold, word limit or walker check was changed. `git status --porcelain test-results` prints nothing. Known flakes (`legend.spec.ts:36`, `routes.test.ts` timeout, `answers.spec.ts:107`, `pitch-size.spec.ts:192`) did not fire in three full runs; they stay logged in deferred-items.md and are not hidden.

## Task 1: review sweep (`npm run review:screens -- <route> --fixtures --widths 375,768,1440 --theme both`, 320 overflow in every report)

First line of each report.md. States are listed per run; the tool writes one report per route, with every state in it.

| Route and states | Line |
|------------------|------|
| `/learn/pitch-dimensions`, all 11 steps (touch step at its start state; reveal) | PASS, 0 fail, 24 warn |
| `/learn/how-the-app-works`, all 9 steps | PASS, 0 fail, 19 warn |
| `/learn/the-lesson-loop`, all 9 steps | PASS, 0 fail, 24 warn |
| `/start/placement` fresh and `placement-mid` | PASS, 0 fail, 0 warn |
| `/start/placement/the-game` (a choice item, fresh) | PASS, 0 fail, 6 warn |
| `/start/placement/the-game` after two "Not sure yet" (a pitch item) | PASS, 0 fail, 0 warn |
| feedback, right and sure; wrong and sure; right and guessing; "Not sure yet" (4 runs) | FAIL, 6 fail each, then PASS, 0 fail, 6 warn each after the fix |
| `/start/placement/map` empty, `placement-one-part` (PFSA card), `placement-all` | PASS, 0 fail, 6 warn |
| `/start/placement/map` `placement-all` with a concept popover open | PASS, 0 fail, 0 warn |
| `/goals` empty and `goals-filled` | PASS, 0 fail, 12 warn |
| `/roles` and `goals-set` (chart at 1440 with the full Sporting Director card) | PASS, 0 fail, 0 warn |
| `/roles?role=head-of-data-science` (list at 375, short card) | PASS, 0 fail, 0 warn |
| `/tracks/t00-start-here` and `placement-all` | PASS, 0 fail, 0 warn |
| `/` fresh and `tour-done` | PASS, 0 fail, 0 warn |

After the fixes the affected routes were reviewed again (map, goals, loop, pitch-dimensions, tour, placement choice, the four feedback cases): all PASS, 0 fail. The only warnings left are `card-grid` (option lists) and, on the lesson routes, the one `copy-stat-strip` on `do-real-goal` that D-03 intends.

Not reachable by the tool (it clicks and does not type): the touch screen at exactly 105 x 68 and at a clamp edge. They stay covered by the 07-04 review and `tests/walker/pitch-size.spec.ts`.

## Findings table (every "Deferred findings" entry of 07-04 to 07-20, plus the sweep)

| Source | Finding | Outcome |
|--------|---------|---------|
| sweep (new) | `legend-present` FAIL on the four placement choice-feedback cases: the row-mark swatches are glyphs and no `[data-legend]` was on the page | **fixed**, `src/routes/start/PlacementPart.tsx` (row marks carry `data-legend`) |
| 07-07 | Legend glyphs moved 115.6 px once at 768 dark (reduced motion); `useStageWidth` measured after paint | **fixed**, `src/content/mdx/SceneStill.tsx` (layout effect plus an immediate read); the pitch-dimensions review no longer shows it |
| 07-07 | `SourcePopover` re-opens when the chip regains focus after Escape | **follow-up**: it is the shared Tooltip around every Popover trigger; a fix changes tooltip focus behaviour app-wide; the walker already works around it |
| 07-07, 07-08, 07-05, 07-14, 07-20 | `card-grid` WARN on quiz-choice, placement radio and PFSA checkbox lists | **follow-up**: rows of one choice, not cards; changing shared quiz-choice markup restyles every shipped lesson; needs a decision (review-tool exemption for radio and checkbox rows, or a segmented-list look). Review rule not changed |
| 07-07 | `copy-stat-strip` on `do-real-goal` | **kept**: intended by D-03 |
| 07-07 | No "Your answer" ring swatch in the choice reveal | **follow-up**: a swatch is a pitch mark; a choice guess has none; the guess line already has the check or cross icon and the verdict word |
| 07-14 | PFSA legend reads the same size as the h2 on /goals | **fixed**, `src/routes/start/PfsaCourses.tsx` (`legendSize`), `src/routes/goals/GoalsPage.tsx` (body size, semibold); the map card keeps the heading-size question |
| 07-14 | Failed-save line not walked | **fixed**, `tests/walker/start-here.spec.ts` (store writes refused after load; the error line, the kept choice, axe at 375 and 1440) |
| 07-14 | Footer link "Your goals" belongs to a later plan | **closed**: 07-16 added the footer; walked in `track-zero.spec.ts` |
| 07-16 | Footer visual review not run | **done** in this sweep (every shell page above carries the footer) |
| 07-16 | Five-row Track 0 list with real lessons proven only with mocks | **closed** by 07-20; reviewed here |
| 07-17 | Stage slider speaks a bare number | **fixed**, `src/ui/Slider.tsx` (`valueText`), `src/interactions/loop-steps/LoopSteps.tsx` ("3 of 8") |
| 07-17 | Walker geometry and `review:screens` for loop steps not run | **closed** by 07-19, 07-20 and this sweep (all 9 steps PASS) |
| 07-19 | LoopSteps Play keeps an accent fill beside Continue | **fixed**, `src/interactions/loop-steps/LoopSteps.tsx` (quiet button; one accent button per screen) |
| 07-18 | Home placement and tour proofs wait for the tour | **closed** by 07-20 (`start-here.spec.ts`) |
| 07-18 | Recap card still points at the next lesson, not placement | **follow-up**: a product decision |
| 07-08, 07-12 | Achromatopsia capture of a populated map or chart | **follow-up**: the tool seeds no profile for that capture; shapes are tested in `StateMark` tests |
| 07-12 | 1280 to 1439 px Role Map band is the tightest | **kept**: titles fit; no change |
| 07-12 | No lesson shipped, so no card shows a lesson link in a real build | **closed**: lessons shipped in 07-13 and 07-20 |
| 07-05 | Feedback panel and finished map not captured by the tool | **done**: the four feedback cases and the map states are in this sweep |
| 07-04 | 105 x 68 and clamp-edge states not capturable | **follow-up**: covered by walker `pitch-size.spec.ts` |
| 07-16, 07-19, 07-20 | Flakes: `legend.spec.ts:36`, `routes.test.ts`, `answers.spec.ts:107`, `pitch-size.spec.ts:192` | **open, logged**: none fired in three full runs; not hidden, not fixed here (a fix would wait for the entries before counting) |

## Task 3: axe matrix and validation map

`tests/walker/accessibility.spec.ts` gains "accessibility: axe on the Phase 7 screens": 16 states at 375, 768 and 1440 in both themes (6 tests), each waiting for Base UI starting styles to settle, each asserting at most one visible `[data-primary]`: `/start/placement` fresh and `placement-mid`; a choice item, the same with its feedback, a pitch item; `/start/placement/map` empty, `placement-one-part` (PFSA card), `placement-all`, and with a concept popover open; `/goals` fresh and `goals-filled`; `/roles` (`goals-set`) in chart and list view; `/tracks/t00-start-here` fresh and `placement-all`; `/` with `tour-done`. `placement-all` appears in the matrix. `07-VALIDATION.md` now ties every requirement row to a plan and task, all green, with `nyquist_compliant: true` and `wave_0_complete: true`.

## For the independent QA-02 judgement (`/gsd-ui-review`): screenshot set

Regenerate with `npm run review:screens -- <route> --fixtures --widths 375,768,1440 --theme both` (artefacts live in git-ignored `test-results/review/`; none is committed):

- `/learn/pitch-dimensions` with `?step=` touch-drag-corner, predict-where-105-sits, reveal-where-105-sits, do-real-goal
- `/learn/how-the-app-works` and `/learn/the-lesson-loop`, every step (in particular `touch-step-around` for the quiet Play button next to Continue)
- `/start/placement`, `/start/placement/the-game` (choice, pitch after two skips, the four feedback cases), `/start/placement/map` (empty, `placement-one-part`, `placement-all`, popover)
- `/goals` (empty, `goals-filled`: the PFSA question now reads smaller than its h2), `/roles` (1440 chart with a card, 375 list with a short card), `/tracks/t00-start-here`, `/` (fresh, `tour-done`)

## Learner UAT items (D-10, learner only)

1. Play the golden lesson (`pitch-dimensions`) start to finish in one short session.
2. Take one placement part and read the feedback after a sure miss.
3. Set a goal on `/goals` (a target role and one sentence of why).
4. Open the Role Map, pick a role, and follow one lesson link from its card.

## Deviations from Plan

**1. [Rule 1 - Bug] `legend-present` FAIL on the placement choice feedback** — found by the sweep. The row-mark swatches are SVG glyphs; the review requires a `[data-legend]` when a glyph is on the page. The span holding each swatch beside its words now carries `data-legend`. Files: `src/routes/start/PlacementPart.tsx`. Commit eee7a17. Re-reviewed: four cases FAIL to PASS.

**2. [Plan wording] the QA review tool has one report per route**, with each state inside it, so the review table has one row per run, not one per state. Every state of the UI-SPEC list is named in its row.

**3. [Process] Task 1 changes no file by itself**; the tracer's results are in this SUMMARY. Fixes, the axe matrix and the validation map are three commits (eee7a17, dbed817, 309acf2).

No content, budget, gate or threshold was changed. No python ran. Ports 4174 and 4175 only; every server was started and stopped by the tools themselves.

## Commits

- eee7a17 fix(07-21): sweep findings (stage width, quiet Play, PFSA legend size, slider value text, row-mark legend, refused-save walker test)
- dbed817 test(07-21): axe matrix for every Phase 7 screen state
- 309acf2 docs(07-21): validation map complete and the carried findings

## Known Stubs

None.

## Threat Flags

None. T-07-48: nothing under `test-results/` is staged (`git status --porcelain test-results` is empty). T-07-49: no threshold, budget, word limit or walker check was loosened. T-07-SC: no npm install.

## Self-Check: PASSED

- Files present: `tests/walker/accessibility.spec.ts`, `tests/walker/start-here.spec.ts`, `07-VALIDATION.md` (one `nyquist_compliant: true`), `deferred-items.md`.
- Commits eee7a17, dbed817 and 309acf2 are ancestors of HEAD.
