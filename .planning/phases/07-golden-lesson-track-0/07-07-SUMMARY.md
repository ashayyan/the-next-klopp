---
phase: 07-golden-lesson-track-0
plan: "07"
subsystem: golden-lesson
tags: [golden-lesson, pitch-dimensions, regulation, glossary, connect-row, walker, taste-review, inkworks]

requires:
  - phase: 07-golden-lesson-track-0
    provides: pitch-size interaction and SizeStill (07-04), lesson tracer and layers spec (07-01), validator and glossary rules
provides:
  - the complete pitch-dimensions lesson (11 screens, draft, reference) with the D-03 step plan
  - glossary entries touchline and law-1, marked with Term on the Law 1 screen
  - ConnectRow MDX flow component with the unknown-ids check and fixture unknown-ids--connect
  - tests/walker/golden.spec.ts (date lines, reveal notation, connect rows, reduced-motion draw)
  - taste review of every step at 375, 768 and 1440 in both themes, and the Inkworks V1-V3 checklist
affects: [07-11, 07-13, 07-17, 07-21]

actuals:
  tokens: 90000
  tasks: 3
  commits: 2
plan_head_before: b686a0064d81b7ea9f83e649c4432a8638b1586c
plan_head_after: 204f2374aa1059351db133b88ef443591e8c8185

tech-stack:
  added: []
  patterns:
    - "A Rule card (or any claim chip followed by text) sits only on a screen with no interaction: after the chip walk the focused chip's popover re-opens and covers what is below it, so axe cannot decide the contrast there"
    - "Chrome in a flow component (the Coming next badge) carries data-claim-meta so the DOM word count equals the validator's"

key-files:
  created:
    - src/content/mdx/ConnectRow.tsx
    - src/content/mdx/ConnectRow.test.tsx
    - tests/walker/golden.spec.ts
    - content/_fixtures/invalid/unknown-ids--connect/
  modified:
    - content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json
    - content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.mdx
    - content/lesson-manifest.json
    - content/glossary.json
    - src/content/mdx/components.tsx
    - scripts/lib/content/rules/safety.ts
    - scripts/lib/content/rules/ids.ts
    - content/_fixtures/invalid/unknown-component/expected.txt

key-decisions:
  - "The two see screens and the hook use <SizeStill> (law1, international, standard), not the pitch-size interaction in display mode; the predict and reveal screens use SizeStill ranges and answer. The plan named the interaction for the see screens, but a Rule card plus an interaction on one screen fails the walker's axe pass (see Deviations)."
  - "ConnectRow is a block component: the tag on its own line, the title as a paragraph inside, because the validator's block-component rule forbids a flow component inside a sentence and a row renders a list."
  - "The scaling line cites K.17 for 105 m by 68 m and the Nature paper (CC BY 4.0) for the 0 to 100 positions; no registry excerpt says the app scales, so only the two figures are claims."

requirements-completed: [GOLD-02]

duration: 70min
completed: 2026-11-29
status: complete
---

# Phase 7 Plan 07: Golden lesson polish Summary

**The pitch-dimensions lesson now plays all D-03 screens on the Regulation template: SizeStill pictures on hook, see, predict and reveal, Law 1 and international ranges in Rule cards with date lines, a captioned Wyscout goal with two data-bound metres, three lock-in items, and a connect screen with two "Coming next" rows. It is still draft and `reference: true`.**

## Accomplishments

- Step plan: hook, see-law-one-range, see-international-range (new), touch, predict, reveal, do, three lock-in, connect. Predict question "Where does 105 m by 68 m sit in the Law 1 ranges?"; reveal text names the gap in words; MDX says "halfway" and "just above halfway" with no derived figure (105 is exactly the midpoint of 90 and 120, 68 is 0.5 m above 67.5; both figures live in the reveal text prop and the K.17 Fact on the predict screen).
- Do screen: scene-playback with three caption phases (events 0, 5, 7), two `<Stat>` values (first pass x and shot x in metres), "Wyscout records positions from 0 to 100 on each axis; the app scales them to 105 m by 68 m." as two `<Fact>`s (Nature paper, CC BY credit; K.17).
- Roles and competencies are the concept node's (academy-director, first-team-analyst, head-coach, head-of-performance-analysis; match-reading, regulatory-compliance). Nothing added.
- Glossary: `touchline` and `law-1` (21 words each at most, source `src-ifab-laws-2026-27`), both marked with `<Term>` inside the first Rule.
- `ConnectRow`: link only when an included lesson with status `shipped` lists the concept, else muted row with the neutral badge. Validator: `ConnectRow` is a known flow component; an id outside the concept map is an `unknown-ids` problem (fixture `unknown-ids--connect`, unit tests in `ConnectRow.test.tsx`).
- `tests/walker/golden.spec.ts`: 4 tests (date line on every rule card and the title, one answer diamond plus the guess row on the reveal, two Coming next rows with no link, reduced motion draws the diamond with duration 0 while normal motion is above 0).

## Verify results

| Check | Result |
|-------|--------|
| `node scripts/validate-content.ts` | no problems |
| `npx vitest run` (whole suite) | 174 files, 2921 passed, 11 skipped |
| `npm run lint`, `npm run typecheck` | clean |
| `npm run e2e` (full walker, fixtures build, port 4174) | 177 passed, 0 failed; layers print ok for all ten layers |
| `review:screens` per step, 3 widths, both themes (port 4175) | PASS for all 11 step ids; see the table below |
| Shell entry (perf test) | 209.8 KB gzip, budget 220 |
| Lesson route JS (`lessonRouteKbGzip`) | 293.6 KB gzip, budget 300 (292.6 before this plan; +1.0 KB for ConnectRow and the new screens) |
| `mdxChunkKbGzip` | 1.5 KB, budget 20 |
| `interactionChunkKbGzip` (PitchSize chunk) | 3.66 KB, budget 60 |
| Perf of pitch-dimensions | LCP 420 ms, no long tasks, CLS 0.034 (budget 0.1), slowest input 24 ms |

Taste review reports (artefacts under `test-results/review/`, not committed), first line "REVIEW: PASS" for each:

| Step id | Result | Warnings |
|---------|--------|----------|
| hook-same-size | PASS | 0 |
| see-law-one-range | PASS | 0 |
| see-international-range | PASS | 0 |
| touch-drag-corner | PASS | 0 |
| predict-where-105-sits | PASS | 6 (card-grid, shared choice list) |
| reveal-where-105-sits | PASS on rerun (see Deferred findings) | 0 |
| do-real-goal | PASS | 1 (copy-stat-strip) |
| lock-in-touchline | PASS | 6 (card-grid) |
| lock-in-goal-line | PASS | 6 (card-grid) |
| lock-in-pl-size | PASS | 6 (card-grid) |
| connect-markings | PASS | 0 |

The 320 no-overflow column is in every report and passes. The touch screen at 105 by 68 and at a clamp edge cannot be reached by `--states` or `--click` (they click, they do not type), so those states stay covered by the 07-04 review and `tests/walker/pitch-size.spec.ts` (handle and chips inside the pitch at all three widths, clamps, thresholds).

## Inkworks checklist (ADR 0012, UI-SPEC V1-V3)

V1 `pitch-size` (touch screen; the stills reuse its board)
1. One driver: `{ length, width }`; `model.test.ts` and `tests/oracles/pitch-size.ts` set it and assert the readout at 105 x 68, 100 x 64 and 120 x 89.
2. Step, scrub, slow: steppers are the 1 m step, drag is the scrub, nothing moves on its own (walker `pitch-size.spec.ts` "frame never rescales").
3. Honest phases: readout lines switch at 90, 100, 105, 110, 120 and 45, 64, 68, 75, 90; the model test pins each threshold.
4. One meaning per colour: zone yellow = where the corner may sit, dashed = a rule's limit, `answer-key` only on the reveal (ADR 0016, palette gate row).
5. Callouts: none; two chips at most, placed by `placeChip` (golden review: `taste-layout` pass at 375, 768, 1440).
6. Show the inside: zones are translucent over the field and the 105 x 68 diamond sits under them on the reveal (review screenshot 768 dark of `reveal-where-105-sits`).
7. Real behaviour: whole metres, steppers say "(m)", no rounding beyond the snap.
8. 3D: none.

V2 golden predict and reveal
1. Driver: the predict step's answer state; the reveal is a step pressed with "See the answer" (`golden.spec.ts` guesses, then presses it).
2. Step and scrub: the diamond draws over `--duration-draw` (computed animation duration above 0 in `golden.spec.ts`), at once under reduced motion (duration 0, same test).
3. Honest phases: the reveal is triggered by the learner, not a time.
4. `answer-key` = the answer; the guess row keeps a check or cross icon plus the word (ADR 0014 shape plus words).
5. Callouts: none.
6. The corner zones stay visible under the diamond (`SizeStill show="answer"`, `zones: true`).
7. "half a metre above the middle" is the real 68 - 67.5, stated only in the reveal text prop.
8. 3D: none.

V3 do screen (Wyscout scene)
1. Driver: scene clock `t` (Phase 3 store).
2. `PlaybackBar` play, pause, step, scrub, speeds (walker scene-playback oracle).
3. Honest phases: caption phases anchor on event indices 0, 5, 7 (`phases[].fromEvent`).
4. Team A blue, team B orange, event line styles; no answer glyphs on this screen.
5. Sequence badges from the Phase 4 placer, no callouts.
6. Past events stay at 0.4 opacity (Phase 3 scene renderer).
7. Metres in `<Stat>` come from the scaled data and print one decimal.
8. 3D: none.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] See screens use SizeStill, not the `pitch-size` interaction**
- **Found during:** Task 1 (first walker run)
- **Issue:** with `pitch-size` in display mode plus a `<Rule>` on the same screen, the walker's pointer and reduced-motion passes failed: after the chip walk the focused chip re-opens its popover (`data-instant="focus"`), which covers the Rule's "Read the official text" link, and axe reports "background color could not be determined because it is overlapped" (`.self-start`). The same happened on the reveal screen with a Rule.
- **Fix:** see screens carry `<SizeStill show="law1" | "international">` and no interaction (they were display-only anyway); the reveal restates the Law 1 ranges in a `<Fact>` placed last in the paragraph instead of a Rule. Every Rule left in the lesson shows the date line. No test or gate was changed.
- **Files modified:** lesson.json, lesson.mdx
- **Commit:** bdbcebc

**2. [Rule 1 - Bug] Heading "Law 1 gives a range, not one size" fails bare-number**
- **Issue:** the UI-SPEC string has the digit 1 in a heading, which no claim wrapper covers. The 07-01 heading "The Laws give a range, not one size" was kept.
- **Commit:** bdbcebc

**3. [Rule 2 - Missing critical] "105 m by 68 m" in the do-screen scaling line needed a claim**
- **Issue:** `bare-number` needs a source; no excerpt says the app scales. The two figures are `<Fact>`s (Nature paper for 0 to 100, K.17 for 105 by 68); the verb "scales" is the app's own description.
- **Restored from 07-01's drop:** the kloppy 105 by 68 scaling Fact and the glossary Fact were not restored (the generic walker covers the last chip's popover over text below it). The two Facts sit last in the Visual line, after the Stat. `src-kloppy-coordinate-systems-source` stays in `lesson.json` `sources` but is no longer cited in the MDX; the Nature paper (CC BY 4.0) carries the dataset credit.
- **Commit:** bdbcebc

**4. Plan wording kept loose**
- The reveal screen shows "Your guess: {option}" with the check or cross icon and a verdict word, not a "Your answer" ring swatch: the choice reveal of `predict-then-reveal` (Phase 6, shared) draws no ring. `golden.spec.ts` pins what exists. Listed below for 07-21.
- ConnectRow is written as a block (title as a paragraph inside the tag), not one line; the validator's `block-component` rule rejects a flow component on a line with its text.
- The "Coming next" badge is wrapped in `data-claim-meta` so the walker's DOM word count equals the manifest's.

## Deferred findings (for 07-21; none edited, all outside this plan's files)

| Route | Width | Rule | Finding |
|-------|-------|------|---------|
| `/learn/pitch-dimensions?step=reveal-where-105-sits` | 768 dark | reduced-motion | Seen once (two reruns and the full set passed): legend glyphs moved 115.6 px within 500 ms. `useStageWidth` (SceneStill.tsx) measures in `useEffect`, so the board lays out at its 720 default and then at the real width. A `useLayoutEffect` measure would remove the shift (CLS 0.034 today). |
| walker, any step with a Rule or chip plus an interaction | all | axe color-contrast | `SourcePopover` re-opens when the chip regains focus after Escape and covers the text under it; the walker's "after the interaction" axe run then reports undecided contrast. Worked around by keeping chips last and Rules off interaction screens. |
| predict, lock-in x3 | 375, 768, 1440 | card-grid (warn) | The choice options are three identical 44 px rows; shared `quiz-choice` and `predict-then-reveal` markup. |
| do-real-goal | all | copy-stat-strip (warn) | The two Stat chips read as a stat strip; intended by D-03. |
| reveal | all | none (UI-SPEC V2) | No "Your answer" swatch for a choice guess in the reveal (see Deviation 4). |

## Known Stubs

None.

## Threat Flags

None. `ConnectRow` takes its `concept` only from the concept map (validator-closed) and links only through the router to included, shipped lessons (T-07-16). Every figure in props and explanations is also stated in an MDX claim (T-07-15): 90, 120, 45, 90 (see 1 Rule and reveal Fact), 100, 110, 64, 75 (see 2 Rule), 105 and 68 (predict Fact).

## Self-Check: PASSED

- Files: lesson.json, lesson.mdx, ConnectRow.tsx, ConnectRow.test.tsx, golden.spec.ts, unknown-ids--connect fixture all present.
- Commits: bdbcebc and 204f237 are ancestors of HEAD.
