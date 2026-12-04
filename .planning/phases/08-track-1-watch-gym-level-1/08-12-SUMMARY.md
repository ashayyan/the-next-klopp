---
phase: 08-track-1-watch-gym-level-1
plan: "12"
subsystem: chapter-1-lessons
tags: [lesson, pitch-markings, pitch-areas, law-1, regulation-template, pitch-explorer, glossary, T1-02]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-09 pitch-explorer interaction, 08-06 scene window, golden lesson pitch-dimensions"
provides:
  - "content/tracks/t01-the-game/part-a/pitch-markings: draft Regulation lesson, 11 steps, 7 min"
  - "content/tracks/t01-the-game/part-a/pitch-areas: draft Regulation lesson, 13 steps, 8 min"
  - "Six glossary entries: halfway line, centre circle, corner arc, penalty mark, goal area, penalty arc"
affects: [08-24, 08-26]

actuals:
  tokens: 9100
  tasks: 3
  commits: 2
plan_head_before: 8733082fbd92e8af80881060f7986adf00dc0e1a
plan_head_after: 577322b9d5ab620973a4882a43a4cfd9f9c9b336

tech-stack:
  added: []
  patterns:
    - "A Regulation lesson keeps one <Rule> panel per step; other Law figures sit in <Fact source> so the edition card is not repeated"
    - "A do step on the Sane scene claims only what the data holds: the halfway pass starts more than 14 m before the line and ends more than 17 m past it, and the shot is said to start inside the penalty area, never in the goal area"

key-files:
  created:
    - content/tracks/t01-the-game/part-a/pitch-markings/lesson.json
    - content/tracks/t01-the-game/part-a/pitch-markings/lesson.mdx
    - content/tracks/t01-the-game/part-a/pitch-areas/lesson.json
    - content/tracks/t01-the-game/part-a/pitch-areas/lesson.mdx
  modified:
    - content/glossary.json
    - content/lesson-manifest.json

key-decisions:
  - "Both lessons stay status draft; the committed status was never shippable. Review ran in the working tree with shippable and was restored before any commit"
  - "pitch-markings predict uses a pitch-zone predict (three zones in front of the right-hand goal, answer: the middle zone holding the 11 m mark); the pitch-explorer touch step lists halfway line, centre circle, corner arc and goal as the plan says, and the penalty mark is met in the predict and reveal, then explored in pitch-areas"
  - "pitch-areas predict is a three-option choice on which area opponents stay outside at a goal kick; the Law 16 Fact sits in the reveal step, not the see steps, so the learner still predicts"

requirements-completed: []

coverage:
  - "ROADMAP Phase 8 success criterion 2 (Chapter 1 content), authoring half: pitch-markings and pitch-areas drafted and screen-reviewed, ready for the Opus verifier (08-24)"
---

# Phase 8 Plan 12: pitch-markings and pitch-areas lessons Summary

**Two draft Regulation lessons on Law 1: the learner explores the halfway line, centre circle, corner arc, goal, penalty area, goal area, penalty mark and penalty arc with the pitch-explorer, then applies them to the Sane goal.**

## What was built

- **pitch-markings** ("What do the lines on a pitch mean?", 7 min, prerequisite pitch-dimensions). Hook on the Sane scene still; see steps for "a line belongs to its area" and the halfway line with the centre circle (both in `<Rule Law 1>`); touch with `pitch-explorer` on halfway line, centre circle, corner arc and goal; predict on the pitch (three zones, the penalty mark) and reveal; do on the scene with `window` 9 to 12.5 s (the pass that crosses the halfway line, two `<Stat>` pointers, data credit); three lock-in items; connect to pitch-areas and ball-in-and-out-of-play.
- **pitch-areas** ("What are the boxes on a pitch for?", 8 min, prerequisite pitch-markings). Hook; see steps for the goal and penalty area sizes (`<Rule Law 1>`) and the penalty arc with the Law 14 distance (`<Fact>`); touch with `pitch-explorer` on penalty area, goal area, penalty mark and penalty arc; predict (which area opponents stay outside at a goal kick) and reveal with the Law 16 `<Fact>`; do on the scene with `window` 15.9 to 18.97 s (the shot, two `<Stat>` pointers, data credit); four lock-in items; connect to goal-kick-and-corner-kick and ball-in-and-out-of-play.
- **Glossary**: halfway-line, centre-circle, corner-arc, penalty-mark (concept pitch-markings); goal-area, penalty-arc (concept pitch-areas). Each has an `src-ifab-laws-2026-27` source and a definition of at most 30 words. `penalty-area` already existed.
- No lesson text types the edition date: every Law 1 figure is in `<Rule source="src-ifab-laws-2026-27" law="Law 1">`, and the "Effective from 1 July 2026 · As of {date}" line comes from the registry entry.

## Verification

- `node scripts/validate-content.ts`: 8 lessons checked, no problems (both new lessons draft; every step at or under 60 words, headings at or under 8).
- `npx vitest run src/content scripts/lib/content`: 49 files, 655 tests pass. Full `npx vitest run`: 215 files, 3636 passed, 11 skipped.
- `npx biome check content`: clean (manifest formatted with Biome after `--write`).
- Screen review (Task 3): fixtures build, preview on port 4175 (started and stopped by this agent, 5173 never used), `npm run review:screens -- "/learn/<id>?step=<step>" --fixtures --port 4175 --widths 375,768,1440 --theme both` for every step, with both lessons set to `shippable` in the working tree only. Every report starts with `REVIEW: PASS`. The only warnings are the generic `copy-stat-strip` taste warning on steps that carry a `<Stat>` or a legend (hook, touch and do steps), which the golden lesson also shows. Committed status is `draft`; nothing from `test-results/` is staged.

### Step ids with `REVIEW: PASS`

pitch-markings: hook-lines-everywhere, see-lines-belong, see-halfway-centre, touch-explore-markings, predict-penalty-mark, reveal-penalty-mark, do-pass-over-halfway, lock-in-line-belongs, lock-in-halfway-line, lock-in-penalty-mark, connect-areas.

pitch-areas: hook-box-inside-box, see-box-sizes, see-penalty-kick-rules, touch-explore-areas, predict-goal-kick-area, reveal-goal-kick-area, do-shot-from-the-box, lock-in-goal-area-depth, lock-in-penalty-area-depth, lock-in-penalty-arc, lock-in-goal-kick, connect-restarts.

## Notes for the verifier (08-24)

- Figures in step props, reveal text and quiz explanations are not claim-checked by the validator. Read: the `revealText` of `predict-penalty-mark` (11 m) and `predict-goal-kick-area` (16.5 m), the phase text of both do steps, every quiz explanation, and the six new glossary definitions. Each figure is repeated in a body claim.
- Pitfall 7 on the Sane scene: the shot starts at (99.5, 24.84) m, exactly the corner of the goal area, and event 7 ends and event 8 starts at y = 13.84 m, exactly on the penalty area side line. Neither lesson claims anything about the goal area or a point on a line. The lessons claim only that the shot starts inside the penalty area, and that the pass of event 5 (38.2 m to 69.7 m along the pitch) crosses the halfway line (52.5 m on a 105 m pitch), starting more than 14 m before it and ending more than 17 m past it.
- The `penalty-mark` glossary line and the corner-arc line say a penalty kick and a corner kick are taken from them; Law 14 and Law 17 carry that text, but the registry has no excerpt for it.
- "inside the penalty area" in both do steps and the phase text is a reading of the scene data against Law 1 geometry, not a quoted field.

## Deviations from Plan

None - plan executed as written. Task 3 changed no files (all steps passed first time), so it has no commit; the SUMMARY carries its evidence.

## Known Stubs

None.

## Threat Flags

None. T-08-27: every claim is wrapped and sourced and no verification record was written. T-08-28: status stays `draft`. T-08-29: review output stays in git-ignored `test-results/`, nothing staged. T-08-SC: no install.

## Left open

- The Law 1 technical area (`law1-technical-area`) is in the pitch-areas concept summary but not in the plan's step list, so the lesson does not teach it. A later content plan can add it.
- The registry has no excerpts for Law 14 "the kick is taken from the penalty mark" or Law 17 "the corner kick is taken from the corner area". A research plan could add them before 08-24.
- `penalty-area` glossary entry (existing) says the goalkeeper may handle the ball there; it has no excerpt either. Not changed here.
- `SceneLegend` still has no `lawGlyphs` or `boardGlyphs` pass-through; neither lesson draws those marks.

## Self-Check: PASSED

- All four lesson files exist and both specs say `"status": "draft"`.
- Commits `474ed7e` and `577322b` are on the branch; `commits: 2` is measured from the plan ledger (`8733082..HEAD`).
