---
phase: 07-golden-lesson-track-0
plan: "05"
subsystem: placement
tags: [placement, start-here, classification, map, tap-pitch, virtual-module, copy-lint, walker]

requires:
  - phase: 07-golden-lesson-track-0
    provides: placement schema and the draft placement.json (07-02), the placement row, attempt kind and settings schema (07-03), the TapPitch zone answer and glyphs (07-04)
  - phase: 06-progress-and-review
    provides: ProgressStore transactions, recordStudyUnit, the D-40 copy lint, walker profiles
provides:
  - virtual:tnk-start, a second virtual module read only by the lazy /start chunks (placement questions, PFSA list, concept words, lesson to meet each concept in, registry slice)
  - src/placement/ (classify, state, store, content, copy) with the one cell rule and one-transaction answer storage that never makes a card
  - /start/placement (intro), /start/placement/:partId (one question at a time, confidence row, three-line feedback, resume) and /start/placement/map (read-only map)
  - TapPitch placement mode (render slot, no Check button) and its text-version twin
  - placement copy lint (second banned list) and the placement-mid walker profile
affects: [07-06, 07-07, 07-09, 07-10, 07-21]

actuals:
  tokens: 36500
  tasks: 3
  commits: 3
plan_head_before: 4c24457df361cd56c5bcb411ce2a53feaa5dda52
plan_head_after: b2973d92ab37894d17e086cf29fb56140d2ff044

tech-stack:
  added: []
  patterns:
    - "A second Vite virtual module (virtual:tnk-start) holds a whole feature's content, so the shell chunk grows by none of its strings"
    - "Stored state is the latest cell per item plus overrides; the concept state is derived on every read and never stored"
    - "A render-slot prop (placement) lets a page own confidence, feedback and the primary while the interaction owns only the board"
    - "A scan-only copy lint for a feature folder: module specifiers are blanked and kebab-case ids in JSON are skipped, so only words are read"

key-files:
  created:
    - scripts/lib/content/start.ts
    - scripts/lib/content/start.test.ts
    - src/placement/sourceIds.ts
    - src/placement/classify.ts
    - src/placement/classify.test.ts
    - src/placement/copy.ts
    - src/placement/state.ts
    - src/placement/state.test.ts
    - src/placement/store.ts
    - src/placement/store.test.ts
    - src/placement/content.ts
    - src/routes/start/StartScope.tsx
    - src/routes/start/ConfidenceRow.tsx
    - src/routes/start/PlacementFeedback.tsx
    - src/routes/start/PlacementPart.tsx
    - src/routes/start/PlacementIntro.tsx
    - src/routes/start/PlacementMap.tsx
    - src/routes/start/StateMark.tsx
    - src/progress/profiles/placement-mid.test.ts
    - tests/walker/profiles/placement-mid.json
    - tests/walker/placement.spec.ts
    - tests/walker/placement-map.spec.ts
  modified:
    - scripts/lib/content/select.ts
    - scripts/lib/content/select.test.ts
    - scripts/lib/content/vite-plugin.ts
    - src/mdx.d.ts
    - src/interactions/types.ts
    - src/interactions/tap-pitch/TapPitch.tsx
    - src/interactions/tap-pitch/TapPitchFallback.tsx
    - src/interactions/quiz-choice/QuizChoice.tsx
    - src/progress/copy-lint.test.ts
    - src/routes.ts
    - src/routes.test.ts

key-decisions:
  - "The placement questions live in virtual:tnk-start, not in virtual:tnk-content, and src/placement/content.ts is its only importer. selectContent(status, mode) keeps a draft placement.json out of study and Vercel builds, so this build says 'coming next' until the file ships."
  - "A concept 'meets in' the first shipped, shippable or reference non-fixture lesson that teaches it, else its track title; computed in the build, not at runtime."
  - "The intro and the map read the placement row in an effect and show 'Loading…' until Dexie answers; the primary appears only after that so it never names a part that is already finished. The part page uses a loader so it never shows a question before the resume point is known."
  - "The map is read-only in this plan. The PFSA card, the concept popover and the 'I know this' and 'Teach me' overrides are 07-06; the stored overrides are already read and shown with '(you set this)'."
  - "The placement copy lint skips module specifiers (a path such as grade.ts is not copy) and kebab-case JSON strings (concept ids such as grading-and-scouting-reports); every sentence of copy.ts, the routes and placement.json is still read."

patterns-established:
  - "One transaction per answer: attempts row, placement settings row and the study day are written together or not at all"
  - "Feedback panel takes focus and a polite sr-only live region speaks the same three lines; no danger colour marks a miss"

requirements-completed: [T0-02]

duration: about 70 min
completed: 2026-11-29
status: complete
---

# Phase 7 Plan 05: Start here placement Summary

**A learner can open Find your starting point, take any of the four 6-question parts (choice questions and a tap-the-pitch question, each with "How sure are you?" and a three-line answer), stop and resume, finish a part and see a provisional known/shaky/new map with no score anywhere.**

## Accomplishments

- **Tracer (Task 1).** `virtual:tnk-start` is built by `buildStartData` (pure, tested against the real placement file, concept map and registry). One answer is one Dexie transaction (attempt of kind `placement`, the `placement` settings row, the study day); a failed write leaves nothing, and no card or review log is ever made (D-22). `classify.ts` is the single cell rule (S, G, M, W, N) and the concept rule (known only for S,S; new only for W or N pairs; the rest shaky), tested for every pair. `readPlacement` rebuilds a damaged row from the attempts log and never throws.
- **Part page.** One question at a time, a 3-option radio list plus an equal-size "Not sure yet" row, the confidence row once an option is chosen, then the feedback panel (icon and words, the answer, "You’ll meet this in: …") with the "Your answer" ring and "The answer" diamond. The page owns the one primary: none before an answer, "Next question" or "Finish this part" after. A miss never uses the danger colour.
- **TapPitch placement mode (Task 1 and 3).** A `placement` render slot replaces the question, the Check button and the feedback; the page puts the confidence row, "Not sure yet" and the reveal under the board. The text version (Area and Side selects, or named zones) keeps working with the same slot.
- **Intro and resume (Task 2).** The four parts with "In progress" and "Finished" badges, one primary that starts or resumes, "See your map" once a part is finished, and the all-done line without a primary. Leaving after question 3 and reopening lands on question 4 with "Picked up where you left off."; "Stop for now" is always in the header. An unknown part id returns to the intro with the plain line.
- **Placement copy lint (Task 2).** A second banned list (score except "no score", %, grade, passed, failed, wrong answers) reads `src/placement`, `src/routes/start` and the strings of `placement.json`, with the terminal line "…is a banned placement phrase. Describe what the learner knows, never a score." and self-tests (no score passes, your score fails). The D-40 guilt list also runs over both folders.
- **Map (Task 3).** `/start/placement/map`: provisional line, legend (filled disc known, half disc shaky, ring in `--data-seq-4` new, dotted ring in `--ink-muted` not checked), one lane per track with the concept rows, effect line, and the primary "Start part {n}" or "Back to home". The empty map offers part 1. No number appears beside a state (the walker checks the row text and the lanes for digits and counts). Finishing a part navigates here with "Part {n} done. Your map now includes it."
- **Profile.** `placement-mid` is part 1 with three answers stored (two choices and a "Not sure yet" pitch item), written through the real export; the walker opens it at question 4.

## Verify results

| Check | Result |
|-------|--------|
| `npx vitest run` (whole suite) | 171 files, 2863 passed, 11 skipped, 0 failed |
| `npx vitest run src/placement src/progress src/routes.test.ts schemas scripts/lib/content` | 55 files, 764 passed |
| `npm run typecheck`, `npm run lint`, `node scripts/validate-content.ts` | exit 0 |
| `npm run e2e -- -g "placement"` | 20 placement tests passed (9 question, 4 intro and resume, 7 pitch, finish, map and axe) plus the legend test the filter also matches |
| `npm run e2e` (full walker, fixtures build, port 4174) | 173 passed, 0 failed |
| `npm run review:screens` on `/start/placement` and `/start/placement/map` (`--fixtures`, 375, 768, 1440, both themes, port 4175) | REVIEW: PASS, 0 fail, 0 warn |
| `npm run review:screens` on `/start/placement/the-game` | REVIEW: PASS, 0 fail, 6 warn (see Deferred findings) |
| Shell entry JS (perf pass) | 209.7 KB gzip on `/`, 208.3 KB on `/tracks`, budget 220 (was about 209); the placement strings are not in it |
| Lesson route JS (perf pass) | 292.6 KB gzip, budget 300 (was 289.7; +2.9 KB from the shared TapPitch types and slot code in the lesson route) |
| Placement chunks | PlacementPart 9.7 KB gzip, TapPitch 3.8 KB, TapPitchFallback 1.7 KB, all lazy |
| Acceptance greps | PLACEMENT_PART_IDS in store.test.ts (3), virtual:tnk-start in vite-plugin.ts (1), /start/placement in routes.ts (3), DB_VERSION = 1 in db.ts (1) |

## Task commits

1. Task 1 (tracer): `773787f` feat(07-05): tracer for Start Here placement
2. Task 2: `1f6a14a` feat(07-05): Start here intro, resume flow and the placement copy lint
3. Task 3: `b2973d9` feat(07-05): read-only starting-point map, pitch items by pointer and keyboard, placement-mid profile

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The page, TapPitch slot and storage landed in Task 1, not Task 3**
- **Found during:** Task 1
- **Issue:** The tracer (a question answered, classified and stored, shown with feedback) needs the classification, the storage, the page and, for the pitch item, the TapPitch placement mode. The plan listed the pitch mode and the Finish handler under Task 3.
- **Fix:** Built them with the tracer; Task 3 added the map, the profile and the pitch and finish tests on top. No behaviour changed from the plan.

**2. [Rule 2 - Missing functionality] `start.test.ts` for the new virtual module data**
- **Issue:** The plan listed no unit test for `buildStartData` and `renderStartModule`, the code that decides what ships in the study build.
- **Fix:** `scripts/lib/content/start.test.ts` (5 tests: empty when not selected, one entry per placement concept, meet-in rule including fixtures and drafts, every cited source present, five named exports).

**3. [Rule 1 - Bug] Copy lint read concept ids and import paths as copy**
- **Found during:** Task 2
- **Issue:** The first version of the placement scan flagged `grade.ts` in an import and the concept id `grading-and-scouting-reports` in placement.json.
- **Fix:** Module specifiers are blanked and kebab-case JSON strings are skipped. A planted "Your grade" in JSX text or "a 90% result" in JSON still fails (self-tests).

**4. Walker spec split in two**
- Tests are in `tests/walker/placement.spec.ts` (question, intro, resume) and `tests/walker/placement-map.spec.ts` (pitch, finish, map, profile, axe); the plan named only the first. Every title starts "placement:" so `-g "placement"` runs both.

**Walker assertions:** none weakened; the generic walker is green.

## Auth gates

None.

## Known Stubs

- The map is read-only: no PFSA card, no concept popover, no "I know this" or "Teach me" (07-06). The stored overrides are read and shown as "(you set this)".
- Not built here by design: the "Skip to the quick check" link in lessons and the home first-visit card (07-09 and 07-10). The map's effect line already promises the link.
- `placement.json` is still `status: draft`, so the study and Vercel builds say "This part of Start here is coming next." until it ships; the fixtures and dev builds carry the questions.

## Deferred findings (for 07-21)

- `review:screens` on `/start/placement/the-game` warns `card-grid` (all six widths and themes) on the three-option list, `banned-eyebrow` and `arrow-suffix` at one width, and `taste-copy` once. They are warnings, the list is the spec's radio list (not a card grid), and the review tool cannot answer a question, so the confidence row, the feedback panel and the finished map were not captured; the walker covers them functionally and for axe.
- The map review runs the empty state only: the tool cannot seed a profile where a part is finished, so the lanes were not captured by `review:screens`.

## Threat flags

None beyond the plan's register. T-07-50 (ids not in the build are ignored in `latestCells` and `conceptStates`, the lanes read `conceptOf`), T-07-10 (unknown `:partId` returns to the intro with the plain line, walker-tested), T-07-12 (`selectContent`, unit-tested) and the shell-chunk rule (placement strings only in lazy chunks, shell 209.7 KB) are implemented and tested.

## Self-Check: PASSED

Files verified present: start.ts, start.test.ts, src/placement/*.ts (classify, copy, state, store, content, sourceIds and their tests), src/routes/start/*.tsx (StartScope, ConfidenceRow, PlacementFeedback, PlacementPart, PlacementIntro, PlacementMap, StateMark), placement-mid.test.ts, placement-mid.json, placement.spec.ts, placement-map.spec.ts. Commits verified in history: 773787f, 1f6a14a, b2973d9.
