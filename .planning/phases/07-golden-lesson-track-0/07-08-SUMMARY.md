---
phase: 07-golden-lesson-track-0
plan: "08"
subsystem: placement
tags: [placement, start-here, map, popover, overrides, pfsa, checkbox, palette, walker]

requires:
  - phase: 07-golden-lesson-track-0
    provides: the read-only map, placement store and virtual:tnk-start (07-05), the placement row with overrides and pfsa fields (07-03), the PFSA course list (07-02)
provides:
  - concept popover on the map with "I know this", "Teach me" and "Use my answers instead" (setOverride, clearOverride)
  - src/ui/Checkbox.tsx (Checkbox, CheckboxGroup on Base UI) and the shared PfsaCourses group for the map card and the /goals editor (07-14)
  - once-only PFSA card, savePfsa and skipPfsa writing placement.pfsa, matched-track lines under the map heading
  - data-seq-4 / page palette row; Known, Shaky and New marks drawn in data-seq-4
  - walker profiles placement-one-part and placement-all, 13 new "placement map:" walker tests
affects: [07-09, 07-10, 07-14, 07-18, 07-21]

actuals:
  tokens: 52000
  tasks: 3
  commits: 3
plan_head_before: ab85b26d5003b319d0b0f964cd25c901d26365d5
plan_head_after: b57879b04b7c5ba1bca04648ec79e8ebed4789e9

tech-stack:
  added: []
  patterns:
    - "Learner overrides are a read-modify-write of the one placement row in a transaction; the derived state is never stored"
    - "A toast-only confirmation splits into a view and a saving wrapper chosen by useHasToasts, so a tree without a provider still saves"
    - "Pure answer lines (answers.ts) and PFSA rules (pfsa.ts) live outside React and the virtual module, so unit tests need no page"

key-files:
  created:
    - src/placement/answers.ts
    - src/placement/answers.test.ts
    - src/placement/pfsa.ts
    - src/placement/pfsa.test.ts
    - src/routes/start/ConceptRow.tsx
    - src/routes/start/ConceptPopover.tsx
    - src/routes/start/PfsaCard.tsx
    - src/routes/start/PfsaCourses.tsx
    - src/ui/Checkbox.tsx
    - src/ui/Checkbox.test.tsx
    - src/progress/profiles/placement-one-part.test.ts
    - src/progress/profiles/placement-all.test.ts
    - tests/walker/profiles/placement-one-part.json
    - tests/walker/profiles/placement-all.json
  modified:
    - src/placement/store.ts
    - src/placement/store.test.ts
    - src/placement/state.ts
    - src/placement/copy.ts
    - src/routes/start/PlacementMap.tsx
    - src/routes/start/StateMark.tsx
    - scripts/design/check-palette.ts
    - docs/DESIGN.md
    - tests/walker/placement-map.spec.ts

key-decisions:
  - "The PFSA card lists all eight courses of placement.json (the plan said eight; the UI-SPEC prints seven). 10 checkboxes with None and Not sure."
  - "A concept with a pitch item shows 'You marked a spot on the pitch (I’m sure).' because a pitch answer stores no option; no right or wrong is said."
  - "The override error line is not danger-coloured (D-21: no danger colour on the map); the PFSA save-error line is, as the plan says."
  - "After the PFSA card is saved or skipped, focus moves to the h1 so it is not lost when the card unmounts."

requirements-completed: [T0-02]

duration: about 25 min
completed: 2026-11-30
status: complete
---

# Phase 7 Plan 08: Map overrides and the PFSA question Summary

**The starting-point map is now the learner's to correct: pressing a concept row opens a popover with the answers given and "I know this" / "Teach me" / "Use my answers instead", and the first map after a finished part asks the once-only PFSA question with exclusive None and Not sure.**

## Accomplishments

- **Tracer (Task 1).** `setOverride` and `clearOverride` change `placement.overrides` in one transaction and never throw. `ConceptRow` is a 44 px button (mark, title, state word, " (you set this)") that opens `ConceptPopover` (raised, 288 px, flips above when below would cover the row). One line per answered item ("You chose “…” (I’m sure)." / "(Half guessing)." / "“Not sure yet”."), one calm line for a sure mistake ("You were sure about this one. Check it in the lesson."), no colour. Every change saves at once, closes the popover, returns focus to the row and announces "{concept}: {state}." politely. Pointer and keyboard-only walker paths pass.
- **PFSA card (Task 2).** `Checkbox` and `CheckboxGroup` on Base UI (row is the label, 44 px target, accent only when ticked, tick drawn as an icon). `pfsa.ts` holds the exclusivity rule and the matched-track lines (one per distinct track, at most 3, track order, names and titles from the build, unknown ids dropped: T-07-17). `savePfsa` refuses an empty selection (`reason: "empty"`, nothing written), `skipPfsa` stores asked + skipped. The card shows once, after a finished part, with "Save answer" as the one primary and "Start part n" quiet; afterwards the lines show under the heading and the normal primary returns ("Back to home" when every part is done).
- **Palette and review (Task 3).** New gate row `data-seq-4 / page` (7.3:1 dark, 4.7:1 light, threshold 3). Data tokens now resolve in contrast rows. DESIGN.md 3.1 regenerated. Known, Shaky and New marks now use `--data-seq-4` (they used `--ink` in 07-05); Not checked stays dotted `--ink-muted`.
- **Profiles.** `placement-one-part` (the-game finished, S/G/M/W/N mix, no PFSA answer) and `placement-all` (all 24 answers from placement.json, PFSA with two courses, two overrides).

## Verify results

| Check | Result |
|-------|--------|
| `npx vitest run` (whole suite) | 179 files, 2950 passed, 11 skipped, 0 failed |
| `npx vitest run src/placement src/ui src/progress/profiles` | passed (store, pfsa, answers, Checkbox, both profiles) |
| `npm run typecheck`, `npm run lint`, `npm run tokens:check`, `npm run palette` | exit 0 |
| `npm run e2e -- -g "placement map"` | 13 passed |
| `npm run e2e` (full walker, fixtures build, port 4174) | 190 passed, 0 failed |
| `review:screens /start/placement/map --fixtures` (375, 768, 1440, both themes, both profile states, and again with a concept popover opened by `--click`; port 4175) | REVIEW: PASS, 0 fail, 6 warn (card-grid, see below) |
| Shell entry JS | 210.1 KB gzip on `/` (budget 220; was 209.8), 208.6 on `/tracks` |
| Lesson route JS | 293.5 to 293.9 KB gzip (budget 300; was 293.6) |
| `git status --porcelain test-results` | empty |

## Task commits

1. Task 1 (tracer): `6d85a66` feat(07-08): tracer for map overrides
2. Task 2: `561e02b` feat(07-08): once-only PFSA card, shared course group and Checkbox wrapper
3. Task 3: `b57879b` feat(07-08): data-seq-4 palette row for the map marks

## Deviations from Plan

**1. [Rule 1 - Stale assertion] 07-05 walker test expected "Start part 2" as the primary right after finishing part 1**
- **Found during:** Task 2
- **Issue:** The plan makes "Save answer" the primary while the PFSA card shows, so the 07-05 test "finishing part 1 opens the map" failed on its primary text.
- **Fix:** The test now asserts "Save answer" is the one primary, skips the card, then asserts "Start part 2: Space and phases" is the primary. The behaviour change is the plan's; no assertion was loosened.

**2. [Rule 3 - Blocking] `src/routes/start/StateMark.tsx` changed though not in the plan's file list**
- The must-have says Known, Shaky and New use `--data-seq-4`; the marks used `--ink`. Colour swapped in Task 3.

**3. [Rule 3 - Blocking] `check-palette.ts` lookup extended to the `data` token group**
- The `data-seq-4 / page` row needs `seq-4`, which lives in `r.data`, not `r.color` or `r.pitch`. Existing rows are unchanged.

**4. Walker test wording** One planned assertion assumed a single "Take part 2" link; three tracks (2, 3 and 6) draw their concepts from part 2, so three lanes carry that link. The test now checks the link is present (first match, count at least 1).

**Copy lint note:** the Tailwind class `max-w-[45%]` tripped the placement "%" lint (it scans strings); `max-w-2/5` is used instead.

## Known Stubs

- The link "Change on your goals page" under the PFSA lines is 07-14's, with the `/goals` route.
- Nothing changes in the app because of the PFSA answer in this phase (D-26, by design).
- The "Skip to the quick check" offer that the effect line promises is 07-18.

## Deferred findings (for 07-21)

- `review:screens` warns `card-grid` on the PFSA course list (10 identical 44 px rows). It is the spec's checkbox group in a fieldset, not a card grid; same class of warning as the 07-05 radio list.
- The review tool's achromatopsia capture has no profile state, so it shows the empty map; shape-only reading of the marks (filled, half, ring, dotted) was checked in the colour screenshots and by the shapes in `StateMark`. Not machine-checked for a populated map.
- Backstops not walked as separate tests: a failed PFSA save keeps the ticks and shows the error (store tests cover the `write` reason; the card keeps its selection state), the 40-character concept title at 320 (no-overflow check passes at 320 on the map; no 40-character title exists in the build).
- 07-07 deferred item still open: one rare full-suite vitest flake (not seen in this plan; full suite green).

## Auth gates

None.

## Threat flags

None beyond the plan's register. T-07-17 (course ids rendered only when in the build; names and track titles from the build), T-07-18 (overrides are the closed enum; concept ids are drawn from the build), T-07-SC (no npm install) are implemented.

## Self-Check: PASSED

Files verified present: ConceptRow, ConceptPopover, PfsaCard, PfsaCourses, Checkbox (and test), pfsa.ts (and test), answers.ts (and test), both profile tests and JSON files, placement-map.spec.ts. Commits verified in history: 6d85a66, 561e02b, b57879b.
