---
phase: 08-track-1-watch-gym-level-1
plan: "23"
subsystem: watch-gym-ship
tags: [watch-gym, ship, freeze, walker, review-screens, wg-01, wg-02, wg-03, wg-04, app-bar]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-21 verifier records, 08-13 list and profiles, 08-18 own-clip, 08-31 one clip as a low-energy session"
provides:
  - "Three Level 1 missions (shot-spot, flank, scorer) at status shipped, in the study build's Watch Gym chunk, no fixture in dist"
  - "content/frozen.lock.json missions section: three mission ids and their question ids"
  - "Walker profiles wg-some-played and wg-all-played regenerated for the six missions of the fixtures build"
  - "A passing screen review of every Watch Gym state at 375, 768 and 1440 in both themes"
  - "App bar fix: nav no longer overlaps the wordmark at 768 px"
affects: [08-24, 08-26, 08-29]

actuals:
  tokens: 40000
  tasks: 2
  commits: 9
plan_head_before: daf18bd5c7cb2431405e8e7bb0fb4b4c2bcfca8a
plan_head_after: 90a47320d068e787c916416e3807d8b4ac22b30d

tech-stack:
  added: []
  patterns:
    - "Profile generators take the build's whole mission list (BUILD_MISSIONS) instead of the fixture trio"
    - "review:screens answer states by --click sequences: Play, Pause, then the answer controls"

key-files:
  created: []
  modified:
    - content/watch-gym/level-1/wg1-city-liverpool-flank/mission.json
    - content/watch-gym/level-1/wg1-city-liverpool-shot-spot/mission.json
    - content/watch-gym/level-1/wg1-city-liverpool-scorer/mission.json
    - content/frozen.lock.json
    - src/progress/profiles/watchGym.ts
    - src/progress/profiles/wg-some-played.test.ts
    - src/progress/profiles/wg-all-played.test.ts
    - src/progress/profiles/low-energy-clip.test.ts
    - tests/walker/profiles/wg-some-played.json
    - tests/walker/profiles/wg-all-played.json
    - tests/walker/watch-gym-list.spec.ts
    - tests/walker/watch-gym.spec.ts
    - scripts/lib/content/vite-plugin.test.ts
    - src/ui/lesson/ConfusionButton.tsx
    - src/ui/shell/AppBar.tsx
    - src/ui/shell/AppBar.test.tsx

key-decisions:
  - "The scene-time readout on /session stays. It is the clip's own playback position (PlaybackBar, UI-SPEC clip stage item 3), also the slider's value; it is not a clock or a count of the session. The session page shows no timer, progress bar or N-of-M text (walker, 08-31). Hiding it only in session mode would split the PlaybackBar spec for no learner gain"
  - "The 768 px app bar overlap is fixed in the shell (icon-only confusion button until 1024 px) rather than only recorded, because it made every route fail review:screens tap-size at 768 px and was caused by this phase (08-13 added the fourth nav link)"
  - "profile wg-some-played now means four of six played (the first four in list order), so the list still has an unplayed row, a played row and an unplayed primary target"

requirements-completed: [WG-01, WG-02, WG-03, WG-04]

coverage:
  - id: D1
    description: "Three missions shipped; ids frozen; freeze --check passes"
    requirement: WG-01
    verification:
      - kind: command
        ref: "node scripts/content/freeze.ts --check (exit 0, 3 shipped); grep -c wg1-city-liverpool content/frozen.lock.json = 3"
        status: pass
    human_judgment: false
  - id: D2
    description: "Full walker passes with the real missions in the fixtures build"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "npm run e2e: 372 passed, 0 failed (final run at 90a4732)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Study build holds the three missions and no fixture"
    requirement: WG-04
    verification:
      - kind: command
        ref: "npm run build:vercel: dist has no fx-wg or _fixtures text; chunk _virtual_tnk-watch-gym lists the three wg1-city-liverpool ids; check-bundle exits 1 only for known draft lesson ids (see Deferred)"
        status: partial
    human_judgment: false
  - id: D4
    description: "Every Watch Gym state passes review:screens at 375, 768, 1440, both themes"
    requirement: WG-02
    verification:
      - kind: command
        ref: "23 runs below, each REVIEW: PASS"
        status: pass
    human_judgment: true
    rationale: "A local file playing and own-clip after a file cannot be driven by review:screens (no file chooser); the walker axe cases cover them at three widths in both themes"
---

# Phase 8 Plan 23: ship Watch Gym Level 1 Summary

**The three verified Level 1 missions are shipped and frozen, the walker is green with them in the fixtures build (372 of 372), and every Watch Gym screen state passes `review:screens`; the review also found and fixed a 768 px app bar overlap that every route shared.**

## Performance

- **Tasks:** 2 (1 tracer, 1 auto). **Commits:** 9 measured from the ledger (`daf18bd..90a4732`), of which 5 are 08-23's own and 4 are 08-31's (`015c5af`, `9cc811e`, `6861c50`, `0f2b335`) that landed between its commits.
- 08-23's own: `d747014` (fresh separate-verifier scorer record), `ad00b3b` (shippable), `ac83539` (expectations), `212e749` (shipped and frozen), `90a4732` (app bar fix).

## Gate results

| Gate | Result |
|------|--------|
| `node scripts/validate-content.ts` | 11 lessons checked, no problems |
| `node scripts/content/freeze.ts --check` | exit 0, current (3 shipped lessons; missions section holds the 3 missions) |
| `npm run e2e` at `ad00b3b` plus 08-31 (before any edit) | 363 pass, 8 fail |
| `npm run e2e` shippable, targeted (list, player, own-clip, session, home) | 73 pass |
| `npm run e2e` shipped, first run | 370 pass, 1 fail (own-clip axe, flake, see below) |
| `npm run e2e` final, at `90a4732` | 372 pass, 0 fail |
| `npx vitest run` | 228 files, 3913 pass, 11 skipped |
| `npm run lint` (biome), `npm run typecheck` | clean |
| `npm run build:vercel` | exit 1, from `check-bundle` only: 7 `content-leak` lines for draft lesson ids (see Deferred). No fixture text in `dist`; entry chunk 169.75 KB gzip, no budget finding |
| Mission diff | Only three `"status": "draft"` to `"shipped"` lines in `mission.json` across `ad00b3b^..HEAD` |

## Failures from 08-31's full run, each confirmed at the cause `ad00b3b`

The first full run (12 workers) showed 8 failures. Each of the 7 expectation failures showed the three real missions in the fixtures build (`wg1-city-liverpool-shot-spot` first, then the fixtures, then flank and scorer) and nothing else wrong. The list orders by chapter order then id, and a mission whose chapter is not in the build comes last; shot-spot's chapter `the-pitch` is in the build, the chapters of flank and scorer are not.

| Failure | Observed cause | Confirmed |
|---------|----------------|-----------|
| `watch-gym-list.spec.ts` rows in curriculum order | rows were the six ids, expected three | yes |
| a row opens its mission | row 1 was `fx-wg-player`, not `fx-wg-tap` | yes |
| One clip with `?low=1` | opened `wg1-city-liverpool-shot-spot?low=1` | yes |
| `wg-fresh` | same primary URL | yes |
| `wg-some-played`, `wg-all-played` | profile held fixture ids only, so the rows and primary target moved | yes |
| `watch-gym.spec.ts` Next clip | `data-next-clip` was `wg1-city-liverpool-shot-spot` | yes |
| `vite-plugin.test.ts` fixture mission leak | walker `missionIds` listed six, expected three | yes |
| `own-clip.spec.ts` keyboard only (file chooser timeout, 12 workers) | load flake; passed on re-run; a second full run flaked a different own-clip axe case ("color-contrast rule ran", 375 dark); `own-clip.spec.ts --repeat-each=4` alone: 64 of 64 pass; the final full run passed | yes |

The two other 08-31 flakes (`own-clip` 768 light axe, `walker.spec.ts` fx-pitch-tools pointer) did not fail in any of the three full runs here (12 workers).

## Expectations changed (none removed)

Generators: `src/progress/profiles/watchGym.ts` gains `BUILD_MISSIONS` (the six ids in list order) and finds a mission file in either the fixtures folder or `content/watch-gym/level-1`. Profiles regenerated with `UPDATE_PROFILES=1` and biome-formatted; the other 11 profile files that the run re-wrote were only reformatted and were restored.

- `wg-some-played` profile and test: played shot-spot, player, tap, zone (four attempts, `studyDays` 4 units, 8 min) instead of player and tap; `nextClip(BUILD_MISSIONS, ...)` is `wg1-city-liverpool-flank` instead of `fx-wg-zone`. Reason: the profile's meaning (some played, one row unplayed) needs the six-mission list.
- `wg-all-played` profile and test: six attempts (tap oldest, 2026-12-02), `studyDays` 6 units, 12 min; `played.size` equals `BUILD_MISSIONS.length` (6); `nextClip` still `fx-wg-tap`.
- `wg-fresh`: profile file unchanged; only the spec expectation moved.
- `low-energy-clip.test.ts`: `nextClip(BUILD_MISSIONS, new Map())` and the session content are `wg1-city-liverpool-shot-spot`, not `fx-wg-player` (the profile file is unchanged).
- `watch-gym-list.spec.ts`:
  - `ORDER` and `TITLES` hold the six ids and titles; the header comment says why shot-spot is first.
  - rows-in-order: the "Manchester City 5-0 Liverpool. About 10 s." line moved from row 1 to row 2 (that is `fx-wg-tap`).
  - a row opens its mission: row index 1 became 2 (`fx-wg-tap`).
  - One clip with `?low=1` and `wg-fresh`: `fx-wg-player` became `wg1-city-liverpool-shot-spot`.
  - `wg-some-played`: "two Played badges" became four (all four rows asserted by index), rows 4 and 5 assert no badge and the "Not played yet" description, primary opens `wg1-city-liverpool-flank`.
  - `wg-all-played`: three badges became six; primary still `fx-wg-tap`.
  - "playing a clip in the page marks its row": row index 1 became 2 (`fx-wg-tap`).
- `watch-gym.spec.ts` Next clip: now walks six clips (tap, shot-spot, player, zone, flank, scorer); each `data-next-clip` is the first unplayed in list order; the last still shows "Back to Watch Gym" and the every-clip-played line. All original assertions stay in the loop.
- `scripts/lib/content/vite-plugin.test.ts` fixture mission leak: the walker `missionIds` is the six ids in list order. Added, not replaced: the study build's `missionIds` is exactly the three real ids and its Watch Gym module contains shot-spot.
- `AppBar.test.tsx` (from the app bar fix below): the confusion button's words span class is `max-lg:sr-only` (was `max-md:sr-only`) and `lg:px-3` is asserted; test name now says 1024 px.

`session.spec.ts` and `home.spec.ts` needed no change: 08-31's clip cases name no mission id.

## Screen review (Task 2)

Fixtures build, preview on port 4175 (started and stopped by the tool; 4174, 4175, 4176, 5173 hold no listener now), `--fixtures --port 4175 --widths 375,768,1440 --theme both`. Every run starts `REVIEW: PASS — 0 fail, 1 warn`; the one warn is the `taste-copy` `copy-stat-strip` note present on every route. Player states use `--click` sequences: Play, Pause (the clip is at rest, so the reduced-motion check holds), then the answer controls. The 320 px overflow check runs in every report (`no-overflow` at 320 passes).

| Route and state | Result |
|-----------------|--------|
| `/watch-gym` plain, `wg-fresh`, `wg-some-played` (`--states`, `tnk-now` 2026-12-10) | PASS |
| `/watch-gym`, `wg-all-played` | PASS |
| `/watch-gym` at 320 | PASS |
| `/watch-gym/wg1-city-liverpool-shot-spot` (tap-point): before answering; after Play and Pause; answer placed; after a miss; correct (Text version cells); after Show the answer | PASS (6 runs) |
| `/watch-gym/wg1-city-liverpool-flank` (pick-zone): before answering; after Play and Pause; answer placed; correct; miss; after Show the answer | PASS (6 runs) |
| `/watch-gym/wg1-city-liverpool-scorer` (pick-player): before answering; after Play and Pause; answer placed; correct; miss; after Show the answer | PASS (6 runs) |
| `/watch-gym/own-clip` before a file | PASS |
| `/session` plain and `low-energy-clip` (a clip) | PASS |
| `/session` `low-energy-clip` after Show the answer | PASS |

Not driven by the CLI: "a local file playing" and "own-clip after a file" (review:screens cannot answer a file chooser). The walker covers both with axe at 375, 768 and 1440 in both themes (`own-clip.spec.ts` "a11y: axe before a file, with a file and after the check"), and all 16 own-clip cases pass. The empty-list state (`/watch-gym` with no mission) cannot occur in a build that holds missions; `list.test.ts` covers it. No screenshot or `test-results` file is staged; `git status` shows none.

First review run (before the fix below): `REVIEW: FAIL`, `tap-size` at 768 px in both themes, from the app bar, on every route.

## Decisions Made

- **Scene-time readout on `/session` stays** (08-31 question). The "7.7 s / 19.0 s" text is the clip playback position, the same PlaybackBar readout as on the page (UI-SPEC clip stage item 3) and the slider's value text. It is not a session clock, count or progress; the session frame shows none. Hiding it only in session mode would split one control into two for no benefit, and a learner scrubbing the clip needs it.
- See key-decisions for the app bar fix and the profile meaning.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] App bar nav overlapped the wordmark at 768 px**
- **Found during:** Task 2 (first review run)
- **Issue:** Since 08-13 added "Watch Gym" the bar needs about 800 px at 768 px: the nav drew over "The Next Klopp" (see the 768 screenshot) and review:screens `tap-size` failed on every route. The walker checked the bar at 320 and 1024 only. The plan limits fixes to `src/watch-gym/**`; this one is in the shell, but it was caused by this phase, blocked the gate and is a few lines.
- **Fix:** `ConfusionButton` takes `labelFrom` ("md" default, "lg"); the app bar passes "lg", so from 768 to 1023 px the button is icon-only with the same accessible name. The lesson bar and every other caller are unchanged. New walker case "nav: at 768 px the wordmark, the four links, the confusion button and Theme do not overlap and keep 8 px apart"; one AppBar unit expectation updated (above).
- **Files modified:** `src/ui/lesson/ConfusionButton.tsx`, `src/ui/shell/AppBar.tsx`, `src/ui/shell/AppBar.test.tsx`, `tests/walker/watch-gym-list.spec.ts`
- **Verification:** `src/ui` 104 unit tests pass; review at 768 PASS on every route; full walker 372 of 372
- **Commit:** `90a4732`

**2. [Rule 3 - Blocking] Profile generators and the shell id list assertion**
- The generators are used by three profile tests and the profile helper; `BUILD_MISSIONS` added beside `FIXTURE_MISSIONS` (still exported). **Commit:** `ac83539`.

**3. `python` was invoked once by mistake** (`python -` with empty input, while editing a file with a one-off script). No code ran and nothing was written. No other python call.

**Total deviations:** 2 auto-fixed, 1 slip noted.

## Deferred / Known issues

- **`npm run build:vercel` exits 1** (`check-bundle` `content-leak`, 7 lines). Five are the known lines (`pitch-areas`, `pitch-markings` in `lesson-*` and `t01-the-game-*`, and `one-question-clips` in `WatchGymPage-*`). Two are new and come from shipping the missions: the mission module `_virtual_tnk-watch-gym-*` carries the mission `concepts` `pitch-areas` (shot-spot) and `one-question-clips` (flank), which are draft lessons. The plan forbids editing mission text, so this cannot be cleared here. It clears when `pitch-areas` and `one-question-clips` ship (08-24, 08-26), or the check gets an allow rule for mission concept ids. The ship gate (08-29) must see `build:vercel` green.
- The "Watch Gym Level 1 is ready" What's new entry waits for 08-26 (Pitfall 9), as planned.
- own-clip axe and file-chooser cases flake under 12-worker load (two different cases in two runs); alone they pass 64 of 64. Not a Watch Gym defect; a lower `--workers` is the workaround.
- Review gap: "a local file playing" (see above).

## Known Stubs

None.

## Threat Flags

None. T-08-56: only status lines changed (diff above). T-08-57: no fixture text in `dist` (`grep` for `fx-wg` and `_fixtures` over `dist`: 0 files). T-08-58: review output stays in git-ignored `test-results/`, none staged. T-08-SC: no install.

## Issues Encountered

- `review:screens --click` takes CSS only and picks the first match even when hidden: the cell Selects of the Text version needed `:nth-child(3)` (a hidden input sits between the two Selects) and `[role="option"]:nth-child(2):nth-last-child(3)` (the closed Area list stays in the DOM).

## Next Phase Readiness

Ready for 08-24 and 08-26 (lessons): once `pitch-areas` and `one-question-clips` ship, `build:vercel` should be green and the Watch Gym entry can be announced. 08-29 should re-run `build:vercel` and a fresh full walker.

## Self-Check: PASSED

- Created and modified files exist (the SUMMARY is new; all listed source files are in `git show --stat` of the five commits).
- Commits `d747014`, `ad00b3b`, `ac83539`, `212e749`, `90a4732` are ancestors of HEAD.
