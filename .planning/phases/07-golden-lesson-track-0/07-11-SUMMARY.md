---
phase: 07-golden-lesson-track-0
plan: "11"
subsystem: content-verification
tags: [golden-lesson, verification, opus-verifier, law-1, rule-k17, pitfall-3]
status: complete

requires:
  - phase: 07-golden-lesson-track-0
    provides: pitch-dimensions lesson (07-01, 07-07), verify-lesson helper and shippable gate
provides:
  - content/tracks/t01-the-game/part-a/pitch-dimensions/verification.json by gsd-verifier/07-11 (claude-opus-5-5), 9 claims, 9 supported
  - "first run: one Pitfall 3 issue in step props kept the lesson at draft (fixed in 85f3fa7)"
  - "re-run: verification.json re-recorded for content hash c265f825 (9 of 9 supported); pitch-dimensions status shippable"
affects: [07-13]

actuals:
  tokens: 2100
  tasks: 2
  commits: 1
plan_head_before: 85f3fa7e7d24b4887e03b58fdcda4ffc7be12f56
plan_head_after: 1c84aeed8875f1f7fb912c40f288649d6a96f3ff

tech-stack:
  added: []
  patterns:
    - "Prop narration (scene-playback phase text) is read as fact by the learner, so an intent the data cannot show blocks shippable like an unsupported claim"

key-files:
  created:
    - content/tracks/t01-the-game/part-a/pitch-dimensions/verification.json
  modified:
    - content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json
    - content/lesson-manifest.json
    - .planning/phases/07-golden-lesson-track-0/deferred-items.md

key-decisions:
  - "07-11: pitch-dimensions stays draft; every MDX claim is supported, but the Build-up phase text ('to draw the press out') states an intent no cited source or scene field shows"
  - "07-11 re-run: pitch-dimensions is shippable; a fresh Opus verifier judged all 9 claims supported, and the edited Build-up text matches the scene events"
  - "07-11: Stat verdicts cite src-nature-pappalardo-wyscout-events as sourceId with url /data/<scene>, as the fx-a-goal-in-ten-actions record does"

requirements-completed: [GOLD-02]

coverage:
  - id: D1
    description: "Separate Opus verifier record for the golden lesson"
    requirement: "GOLD-02"
    verification:
      - kind: other
        ref: "node scripts/validate-content.ts (no shippable line, lesson is draft)"
        status: pass
  - id: D2
    description: "No fetched passage stored under content/tracks"
    requirement: "GOLD-02"
    verification:
      - kind: other
        ref: "! git grep -q '\"passage\"' -- content/tracks"
        status: pass
  - id: D3
    description: "Lesson marked shippable"
    requirement: "GOLD-02"
    verification:
      - kind: other
        ref: "grep -c '\"status\": \"shippable\"' lesson.json (re-run)"
        status: pass
---

# Phase 7 Plan 11: Golden-lesson verification Summary

**A fresh Opus verifier fetched IFAB Law 1, PL Rule K.17, the Wyscout data descriptor and the published scene. It judged all 9 MDX claims supported. The record is written. One phase-text line in the step props states an intent that no source shows, so the lesson stays `draft` and goes back for an authoring fix.**

## Performance

- **Duration:** about 15 min
- **Completed:** 2026-11-30
- **Tasks:** 2 of 2 (Task 2 took the plan's "keep draft and report" branch)
- **Files modified:** 2

## Accomplishments

- Licence check came first. No cited source has `automated_access: no`. IFAB is `yes`. The PL Handbook and Nature are `unknown`. kloppy is `yes`.
- Each page was fetched once at 2026-11-29 22:31 to 22:33 UTC, with no login and no bypass:
  - IFAB Laws 2026/27 PDF (HTTP 200)
  - PL Handbook 2026/27 PDF (HTTP 200)
  - Pappalardo et al., Scientific Data (HTTP 200, cookie redirect)
  - kloppy `common.py` (HTTP 200)
- The PDFs were read with pdftotext: Law 1 on pp.45-50 and Rule K.17 on p.93.
- `verification.json` was written through `verify-content --record` as gsd-verifier/07-11, model claude-opus-5-5, content hash `c4f3d901…`. It holds 9 claims and 0 unsupported. It stores hashes and paraphrases of 25 words or fewer, and no passage.

## Claim verdicts

| Claim | Source | Verdict |
|-------|--------|---------|
| see-law-one-range/rule-1 | Law 1 s.3 p.47: touchline 90-120 m, goal line 45-90 m, touchline longer | supported |
| see-law-one-range/fact-1 | Law 1 s.3 p.47: competitions may determine the lengths within the limits | supported |
| see-international-range/rule-1 | Law 1 s.4 p.47: 100-110 m, 64-75 m | supported |
| predict-where-105-sits/fact-1 | Handbook p.93 K.17: 105 m by 68 m unless the Board permits otherwise | supported |
| reveal-where-105-sits/fact-1 | Law 1 s.3 p.47 | supported |
| do-real-goal/stat-1 | scene `#/events/0/start/x` = 40.22, shown 40.2 m | supported |
| do-real-goal/stat-2 | scene `#/events/9/start/x` = 99.5, shown 99.5 m | supported |
| do-real-goal/fact-1 | Data Records: x and y always in [0, 100], percent of the field | supported |
| do-real-goal/fact-2 | Handbook p.93 K.17: 105 m by 68 m | supported |

The scene's `teams[0].attack` is `{"2":"ltr"}` (period 2), and the shot ends at x = 105. So x = 0 is City's goal line, and "from the goal City defend" reads correctly. The Handbook prohibition holds: every PL figure the lesson shows (105, 68, Rule K.17, "unless the Board permits otherwise") is in the fetched K.17 text.

## Props, explanations and glossary

**One issue. It blocks `shippable`.**

1. **`do-real-goal` scene-playback phase 0 text (lesson.json):** "City start deep in their own half, passing back and across to draw the press out."
   - "To draw the press out" states a purpose and a press. No cited source states either. The scene holds City events only, so it cannot show a press.
   - "Deep" is loose. The five build-up passes start 34.3 m to 54.6 m from City's goal line, and da Silva's pass starts past halfway (52.5 m).
   - Suggested fix: "City start in their own half, passing back and across."
   - The same phrase sits in the fixture `content/_fixtures/fx-pitch-answers/lesson.json`. That file is not learner-facing.

**Checked and clean:**

- Quiz explanations. q-touchline-range and q-goal-line-range match Law 1 s.3 and s.4. q-premier-league-size names Rule K.17, which states 105 m by 68 m unless the Board permits otherwise.
- Predict and reveal:
  - revealText arithmetic: (90 + 120) / 2 = 105. (45 + 90) / 2 = 67.5, and 68 − 67.5 = 0.5.
  - The MDX sentence "halfway along the length range, just above halfway along the width range" matches that arithmetic.
  - All option labels are supported.
- Pitch-size bounds and readout (`src/interactions/pitch-size/model.ts`):
  - LAW1 is 90-120 by 45-90. INTERNATIONAL is 100-110 by 64-75. PREMIER_LEAGUE is 105 by 68.
  - The `length > width` test matches Law 1.
  - The limit sentences, the international line and the K.17 line state only these figures.
  - The SizeStill outline labels and titles are supported. 105 by 68 is inside both ranges.
  - The 1 m gap in the code is a whole-metre UI convention. It is not shown as a Law figure.
- Other phase texts:
  - "Mangala finds De Bruyne and City move up the pitch" matches event 5 (38.2 m to 69.7 m).
  - "City play the ball into the box and Sané shoots" matches events 7 to 9. Mendy's pass ends at (95.4, 13.84), which is on the penalty-area line, and a line belongs to its area. Sané's shot starts at (99.5, 24.84).
- Glossary `touchline`: Law 1 s.2 says the two longer boundary lines are touchlines, and s.3 says the touchline must be longer than the goal line. Supported.
- Glossary `law-1`: Law 1, "The Field of Play", covers the dimensions, the markings and the goals (s.10). Supported.
- "The app scales them to 105 m by 68 m": the scene `pitch` is 105 by 68. kloppy's Wyscout system is 0-100 and its default pitch is 105 by 68.

**Non-blocking note:** "40.2 m from the goal City defend" is the distance along the pitch from City's goal line, not the straight-line distance to the goal (about 42.8 m). "From the goal line City defend" would be exact. The verdict stays supported, because the plan's Stat rule compares the value.

## Task Commits

1. **Task 1, worksheet, fetch and judge:** no commit. The worksheet and the verdicts file are git-ignored under `test-results/verify/`.
2. **Task 2, record (lesson stays draft):** `41036af` (feat)

## Deviations from Plan

- **Process:** the plan says the verifier fixes nothing. I followed that: no content was edited, and the issue is reported for an authoring executor. The orchestrator asked me to read summaries 07-01 to 07-10. The plan bars the fresh verifier from the 07-01, 07-04 and 07-07 plans and summaries, so I read only the 07-10 summary and deferred-items.md.
- **Logged:** the open issue was added to `deferred-items.md` (07-11 section) for routing.

## Issues and open items

- **Authoring fix needed:** the `do-real-goal` phase 0 text, as described above. The edit changes the content hash, so plan 07-11 must be re-run by a fresh Opus verifier. That run re-records and sets `status: shippable`.
- GOLD-02 is not marked complete.

## Verification

- Task 1 verdict-coverage check: exit 0 (9 of 9).
- `node scripts/validate-content.ts`: 4 lessons checked, no problems. There is no shippable line, because the lesson is draft.
- `npm run e2e -- tests/walker/layers.spec.ts tests/walker/walker.spec.ts`: 36 passed, 0 "missing:" lines, exit 0. Port 4174 only. No server is left running.
- `! git grep -q '"passage"' -- content/tracks`: exit 0.
- `grep -c "gsd-verifier/07-11" verification.json` = 1.
- Status is draft, and the unsupported item is reported above.

## Self-Check: PASSED

- FOUND: content/tracks/t01-the-game/part-a/pitch-dimensions/verification.json
- FOUND: 41036af (ancestor of HEAD)

## Re-run (fresh Opus verifier, after the authoring fix)

The first run's findings above stay as written. Commit `85f3fa7` changed the Build-up phase text to "City start in their own half, passing back and across." That changed the content hash, so the first record was stale. A second fresh Opus verifier ran plan 07-11 again. It did not read the 07-01, 07-04 or 07-07 plans and summaries, and it did not edit content.

**Result: 9 of 9 claims supported, no Pitfall 3 issue. `pitch-dimensions` is now `shippable`.**

### Fetch

- Licence check first. No cited source has `automated_access: no`.
- Each source was fetched once on 2026-11-29 between 22:41:46 and 22:41:50 UTC, with no login and no bypass. All four answered HTTP 200:
  - IFAB Laws 2026/27 PDF
  - PL Handbook 2026/27 PDF
  - Pappalardo et al., Scientific Data (cookie jar)
  - kloppy `common.py`
- Law 1 (pp.45-50) and Rule K.17 (p.93) were read with pdftotext. The downloads stayed in the session scratchpad, outside the repository.
- The Law 1 s.3 and s.4 limits are a two-column table in the PDF. Each passage joins the table lines of one section in reading order. The passages are hashed and live only in the git-ignored verdicts file.

### Claim verdicts

| Claim | Decided by | Verdict |
|-------|------------|---------|
| see-law-one-range/rule-1 | Law 1 s.3: touchline 90-120 m, goal line 45-90 m, touchline longer than goal line | supported |
| see-law-one-range/fact-1 | Law 1 s.3: competitions may determine both lengths within the above dimensions | supported |
| see-international-range/rule-1 | Law 1 s.4: touchline 100-110 m, goal line 64-75 m | supported |
| predict-where-105-sits/fact-1 | Handbook K.17: 105 m length, 68 m breadth, unless otherwise permitted by the Board | supported |
| reveal-where-105-sits/fact-1 | Law 1 s.3 | supported |
| do-real-goal/stat-1 | scene `#/events/0/start/x` = 40.22, shown 40.2 m | supported |
| do-real-goal/stat-2 | scene `#/events/9/start/x` = 99.5, shown 99.5 m | supported |
| do-real-goal/fact-1 | Data Records: x and y always in [0, 100], percent of the field from the attacking team's view | supported |
| do-real-goal/fact-2 | Handbook K.17: 105 m by 68 m | supported |

- Record: `verification.json` by gsd-verifier/07-11, model claude-opus-5-5, content hash `c265f825…`, verifiedAt 2026-11-29T22:43:30Z. It stores hashes and paraphrases of 25 words or fewer, and no passage.
- Direction check: the scene clock is period 2 and `teams[0].attack` is `{"2":"ltr"}`. So x = 0 is City's goal line, and "from the goal City defend" reads correctly.
- Handbook prohibition: every PL figure the lesson shows (105, 68, Rule K.17, "unless the Board permits otherwise") is in the fetched K.17 text.

### Props, explanations and glossary (re-run)

**No issue found.**

- **Edited Build-up text** (phase 0 covers events 0 to 4): "City start in their own half, passing back and across."
  - The move starts at x = 40.22 m. That is in City's half, because halfway is 52.5 m.
  - Events 1 and 2 go back (54.6 to 39.2 m, then 39.2 to 34.3 m).
  - Events 3 and 4 go across (y 32.2 to 45.0 m, then 45.0 to 20.6 m).
  - The phase ends at x = 38.2 m, behind its start. Supported.
  - Non-blocking note: event 0 is a forward pass. It puts the ball 2.1 m past halfway (54.6 m), and the next pass brings it straight back. The text does not claim that every pass stays in City's half.
- **Other phase texts:**
  - Phase 1: Mangala passes to De Bruyne (38.2 to 69.7 m), then De Bruyne to Sané (82.6 m). This matches "Mangala finds De Bruyne and City move up the pitch".
  - Phase 2: Mendy's pass to Sané ends at (99.5, 24.84), inside the box. The shot is marked `goal: true`. Supported.
- **Quiz explanations:** q-touchline-range and q-goal-line-range match Law 1 s.3 and s.4. q-premier-league-size matches K.17.
- **Predict and reveal:**
  - (90 + 120) / 2 = 105.
  - (45 + 90) / 2 = 67.5, and 68 − 67.5 = 0.5.
  - revealText and the MDX "halfway ... just above halfway" both match.
- **Pitch-size bounds and readout** (`src/interactions/pitch-size/model.ts`):
  - LAW1 is 90-120 by 45-90. INTERNATIONAL is 100-110 by 64-75. PREMIER_LEAGUE is 105 by 68.
  - The `length > width` test, the limit sentences, the international line, the K.17 line and the SizeStill labels state only sourced figures.
- **Glossary:**
  - `touchline` matches Law 1 s.2 (the longer boundary lines) and s.3 (longer than the goal line).
  - `law-1` matches the Law 1 section list: field of play, markings, dimensions and goals (s.10).
- The first run's non-blocking note on "from the goal City defend" still applies. The figure is the distance from the goal line.

### Re-run commits

- **Task 1:** no commit. The worksheet and the verdicts file are git-ignored.
- **Task 2:** `1c84aee` (feat). The record was re-written, and status changed from `draft` to `shippable` in `lesson.json` and the manifest.

### Re-run verification

- Task 1 verdict-coverage check: exit 0 (9 of 9).
- `node scripts/validate-content.ts`: 4 lessons checked, no problems. The shippable gate passes with the new record.
- `npm run e2e -- tests/walker/layers.spec.ts tests/walker/walker.spec.ts` (REVIEW_PORT=4174): 36 passed, 0 "missing:" lines, exit 0. No server is left on 4174.
- `! git grep -q '"passage"' -- content/tracks`: exit 0.
- `grep -c "gsd-verifier/07-11" verification.json` = 1. `grep -c '"status": "shippable"' lesson.json` = 1.
- The STATE blocker for 07-11 is cleared. The deferred-items 07-11 entry is marked resolved. GOLD-02 is marked complete.
- Deviation: `node scripts/validate-content.ts --write` re-wrote the whole manifest without Biome formatting. Biome then formatted it, so the committed manifest diff is the one `status` line.

## Re-run Self-Check: PASSED

- FOUND: content/tracks/t01-the-game/part-a/pitch-dimensions/verification.json
- FOUND: 1c84aee (ancestor of HEAD)
