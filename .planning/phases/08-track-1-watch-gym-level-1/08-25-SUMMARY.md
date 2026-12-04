---
phase: 08-track-1-watch-gym-level-1
plan: "25"
subsystem: content-authoring
tags: [authoring, chapter-2, the-match-and-its-officials, laws-8-9-10-15-16-17, authored-scenes, restarts, t1-02, wg-01]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-12 pitch-markings and pitch-areas; 08-19 Chapter 1; the Sane scene; the authored-scene format (ADR 0024); 08-24 verifier findings on authoring errors"
provides:
  - "Lesson ball-in-and-out-of-play (draft, 12 steps): the whole ball over the line, a line is in, what a goal needs"
  - "Lesson kick-off-and-dropped-ball (draft, 15 steps): kick-off, dropped ball, throw-in, goal kick, corner kick, five-second countdown"
  - "Authored scenes throw-in-positions, goal-kick-positions and corner-kick-positions"
  - "Chapter 2 the-match-and-its-officials in chapters.json with its wrap-up block (draft chapter, lessons draft)"
  - "Six glossary terms: out-of-play, kick-off, dropped-ball, throw-in, goal-kick, corner-kick"
affects: [08-26, 08-27, 08-28]

actuals:
  tokens: 120000
  tasks: 3
  commits: 5
plan_head_before: e8af4359e13f7e38b597b48337b09e7dfc4090aa
plan_head_after: 07650d96633c1da6334178d741eb50575a00e4a4

tech-stack:
  added: []
  patterns:
    - "A restart-positions scene is authored: two identical frames, one unlabelled zone plus one note with a leader line placed in open space, and generator asserts on every opponent distance"
    - "A countdown that is the same rule in the Premier League and in the Laws carries no premierLeague badge"

key-files:
  created:
    - content/tracks/t01-the-game/part-a/ball-in-and-out-of-play/lesson.json
    - content/tracks/t01-the-game/part-a/ball-in-and-out-of-play/lesson.mdx
    - content/tracks/t01-the-game/part-a/kick-off-and-dropped-ball/lesson.json
    - content/tracks/t01-the-game/part-a/kick-off-and-dropped-ball/lesson.mdx
    - content/scenes/throw-in-positions.json
    - content/scenes/goal-kick-positions.json
    - content/scenes/corner-kick-positions.json
  modified:
    - content/tracks/t01-the-game/chapters.json
    - content/glossary.json
    - content/lesson-manifest.json
    - scripts/lib/content/rules/chapters.test.ts
    - scripts/lib/content/vite-plugin.test.ts
    - src/progress/profiles/watchGym.ts
    - src/progress/profiles/wg-some-played.test.ts
    - tests/walker/watch-gym-list.spec.ts
    - tests/walker/watch-gym.spec.ts
    - .planning/phases/08-track-1-watch-gym-level-1/deferred-items.md

key-decisions:
  - "Chapter 2 lesson order follows D-03: players-and-substitutions, referee-team, ball-in-and-out-of-play, kick-off-and-dropped-ball. The chapter holds eight concepts, none shared with another chapter."
  - "The wrap-up mission is wg1-city-liverpool-scorer. This puts the scorer mission second in the Level 1 list (chapter order), so the walker list order, the profile mission order and the plan's mission-order tests changed with it."
  - "Opponents' distances in the three restart scenes are asserted in the generator: at least 2 m (throw-in), outside the penalty area (goal kick), at least 9.15 m from the corner arc, which is 10.15 m from the corner point (corner kick)."
  - "see-five-second carries no premierLeague badge: the Laws and the Premier League apply the same countdown. A Fact cites src-ifab-law-changes-2026-27 for 'a 2026/27 change' and src-pl-laws-2026-27 for 'the Premier League uses it'."
  - "All lessons stay draft. The shippable flag was set only in the working tree for review:screens and restored before the commit."

requirements-completed: [T1-02]

coverage:
  - id: D1
    description: "Two Law lessons in the Lesson Loop with named Law sources, one authored scene per restart, a Chapter 2 wrap-up"
    requirement: T1-02
    verification:
      - kind: command
        ref: "node scripts/validate-content.ts (13 lessons, no problems); npx biome check (990 files, clean)"
        status: pass
      - kind: command
        ref: "npm run review:screens, every step of both lessons at 375, 768 and 1440 px in both themes: REVIEW: PASS for 27 of 27 steps (0 fail)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Law claims, scene geometry, quiz explanations and wrap-up answers are verified by a separate Opus verifier before any lesson ships"
    requirement: T1-02
    verification: []
    human_judgment: true
    rationale: "Playbook 6.4: the author does not verify. 08-27 and 08-28 record both lessons and the chapter."
---

# Phase 8 Plan 25: Chapter 2 restarts lessons, three authored scenes and the wrap-up Summary

**Two draft lessons on when the ball is out, what a goal needs and how play restarts, three authored restart scenes with asserted distances, and Chapter 2 with its wrap-up. All 27 steps pass the screen review at three widths in both themes. Both lessons stay draft until a separate verifier records them.**

## Performance

- **Start:** 2026-11-30T18:45Z (approx). **End:** 2026-11-30T19:50Z. **Duration:** about 65 min.
- **Tasks:** 3 (1 tracer, 2 auto). **Commits:** 5 plus this SUMMARY commit. **Files:** 7 created, 10 modified.

## Commits

| Commit | Task | What |
|--------|------|------|
| `2bad84e` | 1 (tracer) | ball-in-and-out-of-play lesson, draft, 12 steps |
| `04d8a06` | 2 | kick-off-and-dropped-ball lesson and the three authored scenes, draft, 15 steps |
| `03964a6` | 3 | Chapter 2 and its wrap-up block in `chapters.json`, glossary terms, manifest |
| `1052c26` | 3 (review fix) | Scene labels cleared after screenshot review; the dropped-ball goalkeeper claim reworded |
| `07650d9` | 3 (ripple) | Tests and profile follow the new Level 1 mission order |

## What was authored

**ball-in-and-out-of-play** (Law 9, Law 1, Law 10; 7 min; template regulation). Steps: `hook-over-the-line`, `see-whole-ball`, `see-line-is-in`, `see-goal-needs`, `touch-tap-the-goal` (tap-pitch on the right-hand goal), `predict-bar-rebound`, `reveal-bar-rebound`, `do-sane-shot` (scene-playback of Sane's shot), three lock-ins, `connect-restarts`. Sources: the Laws 2026/27 and the Wyscout events paper.

**kick-off-and-dropped-ball** (Laws 8, 15, 16, 17; 10 min). Steps: `hook-goal-just-scored`, `see-kick-off`, `see-dropped-ball`, `see-throw-in`, `see-goal-kick`, `see-corner-kick`, `see-five-second`, `touch-tap-goal-kick-opponents` (tap-pitch outside the penalty area), `predict-throw-in-goal`, `reveal-throw-in-goal`, `do-kick-off-after-goal` (scene-playback of the Sane goal), three lock-ins, `connect-fouls`. Sources: the Laws, the 2026/27 law-change summary, the Premier League Laws page and the Wyscout paper.

**Authored scenes** (`content/scenes/`): `throw-in-positions` (opponents at least 2 m from the point on the touchline), `goal-kick-positions` (opponents outside the penalty area), `corner-kick-positions` (opponents at least 9.15 m from the corner arc). Each is labelled "Illustration, not match data." with licence project-authored.

**Chapter 2** `the-match-and-its-officials`: eight concepts (players-and-substitutions, referee-team, var-basics, ball-in-and-out-of-play, scoring-a-goal, kick-off-and-dropped-ball, throw-in, goal-kick-and-corner-kick), four lessons in D-03 order, end block with mission `wg1-city-liverpool-scorer`. Task prompt 24 words, scout prompt 25 words, three model-answer points of 24, 21 and 21 words, each sourced to the Laws.

## Gate results

| Gate | Result |
|------|--------|
| `node scripts/validate-content.ts` (at HEAD, both lessons draft) | 13 lessons checked, no problems |
| `npx biome check` | 990 files, clean |
| `npx vitest run` (full, last run) | 3911 pass, 11 skipped, 2 fail; both failures are 5000 ms timeouts under full-suite load (`src/routes.test.ts` lazy routes, `scripts/content/verify-content.test.ts` WR-C-01) and pass alone (52 of 52) |
| `npm run e2e` (full walker, 12 workers, port 4174) | 370 pass, 2 fail (see below) |
| Walker `watch-gym-list.spec.ts` plus `watch-gym.spec.ts` | 38 of 38 pass |
| `own-clip.spec.ts` alone, 1 worker | 16 of 16 pass (the full-run failure was the known file-chooser timeout under load) |
| `walker.spec.ts` fx-pitch-tools | 6 pass, 1 fail ("pointer pass", source chip with no number at step 4); it fails the same way at the pre-plan commit `e8af435`, checked in a throwaway worktree (removed), so it is not caused by this plan |
| `npm run review:screens` with both lessons set shippable in the working tree (port 4175, `--fixtures`, widths 375,768,1440, `--theme both`) | `REVIEW: PASS` for 27 of 27 steps, 0 fail |

Every step with `REVIEW: PASS`:

- ball-in-and-out-of-play (12): hook-over-the-line, see-whole-ball, see-line-is-in, see-goal-needs, touch-tap-the-goal, predict-bar-rebound, reveal-bar-rebound, do-sane-shot, lock-in-whole-ball, lock-in-ball-on-line, lock-in-goal-needs, connect-restarts.
- kick-off-and-dropped-ball (15): hook-goal-just-scored, see-kick-off, see-dropped-ball, see-throw-in, see-goal-kick, see-corner-kick, see-five-second, touch-tap-goal-kick-opponents, predict-throw-in-goal, reveal-throw-in-goal, do-kick-off-after-goal, lock-in-kick-off-taker, lock-in-kick-off-distance, lock-in-corner-or-goal-kick, connect-fouls.

Warnings are the generic taste-copy warn and the older banned-eyebrow, card-grid and arrow-suffix warns, none from content added here beyond one warn each on `hook-over-the-line` and `do-sane-shot`. Two review quirks, both re-run without change: `lock-in-corner-or-goal-kick` printed an empty line in the loop and passed on re-run; `see-goal-kick` failed `reduced-motion` once at 375 dark (glyphs moved 12.7 px) and passed twice on re-run, so it is treated as a transient flake.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Scene labels and point marks cluttered the pitch**
- **Found during:** Task 3 (review:screens screenshots)
- **Issue:** Zone-label chips and point-mark labels sat on top of players and clipped at the pitch edge.
- **Fix:** The three scenes now have an unlabelled zone and one note with a leader line placed in open space. The throw-in thrower and one opponent moved a little. The generator still asserts every opponent distance.
- **Files modified:** the three scene files. **Commit:** `1052c26`.

**2. [Rule 1 - Bug] Dropped-ball goalkeeper claim stated more than the Laws page did**
- **Found during:** Task 3 (review of the see-dropped-ball text)
- **Fix:** Reworded as a Fact: if play stopped with the ball in the penalty area, it is dropped for the defending goalkeeper. **Commit:** `1052c26`.

**3. [Rule 3 - Blocking] Adding Chapter 2 changed the Level 1 mission order and chapter counts**
- **Found during:** Task 3 (full vitest and walker runs)
- **Issue:** `wg1-city-liverpool-scorer` ends Chapter 2, so it sorts second. `chapters.test.ts` (2 tests), `vite-plugin.test.ts`, `wg-some-played.test.ts`, `watch-gym-list.spec.ts` and `watch-gym.spec.ts` assumed the old order and the old chapter count.
- **Fix:** Updated expectations and `BUILD_MISSIONS` in `src/progress/profiles/watchGym.ts` to the new order; `chapters.test.ts` now counts all chapters and uses `offside-position` as its unheld concept. No assertion was removed or weakened. Two index slips in the list spec (row to click, first clip left) were found by the walker run and fixed.
- **Files modified:** the six files in `key-files.modified` under tests and profiles. **Commit:** `07650d9`.

**4. [Rule 3 - Blocking] Quiz and prop length limits and a tap-pitch rule**
- **Found during:** Tasks 1 and 2 (validator)
- **Issue:** One `revealText` had 34 words (limit 30), one option 14 words (limit 12), and two tap-pitch items had no named zones.
- **Fix:** Shortened the text, shortened the option, added named zones. **Commits:** `2bad84e`, `04d8a06`.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. No new network endpoint, auth path or file-access pattern.

## Deferred Issues

Recorded in `deferred-items.md`: the pre-existing fx-pitch-tools pointer-pass failure, the full-suite load flakes, and the missing separate-verifier records for both lessons, the three scenes and the Chapter 2 wrap-up.

## Notes for the 08-27 and 08-28 verifier

- **Figures in props are not claim-checked by the automated verifier.** Read the `revealText` of `predict-bar-rebound`, the scene-playback phase texts in `do-sane-shot` and `do-kick-off-after-goal`, and all quiz explanations by hand against the Laws PDF.
- **Law 8.1 and "City's opponents".** `do-kick-off-after-goal` says the kick-off after a goal is taken by the scorers' opponents, and that City's opponents would take it. Law 8.1 says the kick-off after a goal is taken by the opponents of the team that scored. The lesson claims nothing about who actually restarted the match on the day.
- **Authored-scene geometry.** The corner zone is a quarter-annulus from 1 m to 10.15 m from the corner point. The Law measures 9.15 m from the corner arc (radius 1 m), so 10.15 m from the corner point. The goal-kick zone is the whole penalty area (16.5 m by 40.32 m).
- **see-five-second has no premierLeague badge** because the countdown is the same in the Laws and in the Premier League. "A 2026/27 change" cites the law-change summary and "the Premier League uses it" cites the PL Laws page; both sources are undated in the registry, so they are Facts, not Rules.
- **Pronouns.** No person in either lesson or the wrap-up has a gendered pronoun.
- **Model-answer points and the wrap-up** have no Opus record yet; the chapter verify kind needs one.

## Self-Check

- Files: all seven created files and all ten modified files exist at HEAD.
- Commits `2bad84e`, `04d8a06`, `03964a6`, `1052c26`, `07650d9` are ancestors of HEAD.
- Both lessons are `draft` at HEAD; no `.png` or `test-results` is staged; no server is left running.

## Self-Check: PASSED
