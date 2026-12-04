---
phase: 08-track-1-watch-gym-level-1
plan: "31"
subsystem: watch-gym-session
tags: [watch-gym, short-session, low-energy, wg-03, walker]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-11 player session mode, 08-13 list and One clip entry, 08-32 nextClip"
provides:
  - "sessionContent clip step (due, clip, low-effort lesson, early) with an optional nextClip input"
  - "/session plays one clip in session mode; ?low=1 does the same on /watch-gym/:id"
  - "A clip in session mode counts a short-session unit (studyDays.lowEnergy); any other clip counts watch-gym"
  - "Walker profile low-energy-clip and walker cases for the clip session"
  - "Walker hook ?tnk-clips=none|all so the Phase 6 session kinds stay walkable"
affects: [08-23, 08-29]

actuals:
  tokens: 16600
  tasks: 2
  commits: 3
plan_head_before: ad00b3bb5a7ec54c08e025908e67b8cde736e5e5
plan_head_after: 6861c505b086ab55f969dc42ac0d901b172f0675

tech-stack:
  added: []
  patterns:
    - "Home reads the clip choice by hand: shell mission ids plus the latest watch-gym attempt per clip, no zod, no mission chunk"
    - "A walker hook flag (tnk-clips) lives in the shell like setNowForWalker; only the fixtures-build hook module sets it"

key-files:
  created:
    - src/routes/session/EnoughLink.tsx
    - src/progress/profiles/low-energy-clip.test.ts
    - tests/walker/profiles/low-energy-clip.json
  modified:
    - src/progress/session.ts
    - src/progress/session.test.ts
    - src/progress/homeSnapshot.ts
    - src/progress/homeSnapshot.test.ts
    - src/routes/session/SessionPage.tsx
    - src/routes/watch-gym/MissionPage.tsx
    - src/watch-gym/record.ts
    - src/watch-gym/record.test.ts
    - src/watch-gym/WatchGymPlayer.tsx
    - src/watch-gym/missions.ts
    - src/progress/walker-hooks.ts
    - src/progress/walker-hooks.test.ts
    - src/routes/home.test.tsx
    - tests/walker/session.spec.ts
    - tests/walker/home.spec.ts

key-decisions:
  - "A clip is offered whenever the build has a mission and nothing is due, because nextClip falls back to the clip played longest ago; the picker falls through to the Phase 6 order only with no mission in the build"
  - "One more clip in a session opens /watch-gym/<next>?low=1 (the same session mode), so the session loader needs no clip parameter"
  - "The player counts the unit: short-session when mode is session, else watch-gym; record.ts takes the unit as an optional meta field"

requirements-completed: [WG-03]

coverage:
  - id: D1
    description: "sessionContent returns due, then a clip, then the low-effort lesson, then early; no mission falls through as in Phase 6"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/progress/session.test.ts (4 clip cases)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Home passes nextClip from the shell mission ids and the latest watch-gym attempt per clip, read by hand"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/progress/homeSnapshot.test.ts (4 nextClip cases)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A clip in session mode or with ?low=1 counts a short-session unit and sets lowEnergy; any other clip counts watch-gym"
    requirement: WG-03
    verification:
      - kind: unit
        ref: "src/watch-gym/record.test.ts (3 unit-kind cases)"
        status: pass
      - kind: e2e
        ref: "tests/walker/session.spec.ts 'One clip, about 2 min plays in session mode...' and 'any other clip counts a watch-gym unit...'"
        status: pass
    human_judgment: false
  - id: D4
    description: "/session shows one clip, Finish the session leads to Short session done / That counts as a full day; That's enough stays on screen and ends it as a full day"
    requirement: WG-03
    verification:
      - kind: e2e
        ref: "tests/walker/session.spec.ts 'short session: one clip' (6 cases)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The clip stage reserves its box and no clock appears"
    requirement: WG-03
    human_judgment: true
    rationale: "UI-SPEC marks it backstop. The walker asserts no timer, progress bar or N-of-M text outside the clip stage; the stage's own scene-time readout is a design question for the 08-23 screen review"
---

# Phase 8 Plan 31: One clip as a low-energy session Summary

**On a day with nothing due, the short session is one Watch Gym clip: the picker offers `{ kind: "clip" }` after due reviews, `/session` and `?low=1` play it in the player's session mode, and the answer counts a `short-session` unit that sets `studyDays.lowEnergy`.**

## Performance

- **Duration:** about 40 min. **Tasks:** 2 (1 tracer, 1 auto). **Commits:** 3 task commits plus this SUMMARY commit.
- **Files:** 3 created, 15 modified (the plan listed 11; see deviations).

## Accomplishments

- `sessionContent` order is now due, clip, low-effort lesson, early. `SessionInput.nextClip` is optional, so existing callers behave as before. Home builds it with `nextClip(missionIds, lastPlayed)` from the shell mission ids and a by-hand read of the latest `watch-gym` attempt per clip (`lastPlayedOf`, no zod, no mission chunk).
- `/session` loads the mission chunk only when the picker chose a clip and renders `WatchGymPlayer` in session mode inside the "Short session" frame, with "That’s enough" on screen all the time. After the reveal, primary "Finish the session" goes to `/session?end=1`; quiet "One more clip" opens the next clip with `?low=1` (hidden when no other clip exists).
- `/watch-gym/:missionId?low=1` (from "One clip, about 2 min") runs the same session mode, with the same two actions and "That’s enough". Any other `low` value is ignored (T-08-30).
- `record.ts` takes an optional `unit`; the player passes `short-session` in session mode and `watch-gym` otherwise. A clip session counts two units (the answer, then the end view); no card and no review log is ever written.
- Profile `low-energy-clip` (five finished lessons, no card) with a generator test; six new walker cases for the clip session and one home case.

## Task Commits

1. **Task 1 (tracer): picker, home input, session page, ?low=1, unit kind** - `015c5af` (feat)
2. **Rule 3: walker hook `?tnk-clips=none`** - `9cc811e` (test)
3. **Task 2: profile and walker expectations** - `6861c50` (test)

## Walker expectations changed (Task 2)

- `session.spec.ts` "a low-effort lesson", "nothing to offer" and "no time on the pages and no axe violations": the lesson and empty states can no longer be reached by profile alone, because every build with a mission offers a clip when nothing is due. These cases now open home through `openHome(page, profile, "none")`, which adds `tnk-clips=none`. Every assertion is unchanged; `openHome` defaults to `tnk-clips=all` so no case inherits the setting from an earlier one.
- `session.spec.ts` gains "short session: one clip" with six cases: the whole session and Finish; That’s enough through the clip; One more clip; One clip, about 2 min (`?low=1`) counts `lowEnergy` on the answer; any other clip counts `watch-gym` and leaves `lowEnergy` false (and `?low=0` stays page mode); no clock, count or axe violation at 375, 768 and 1440.
- `home.spec.ts` "one primary": added the row `["low-energy-clip", DEC_10, true]`. No existing row changed: `fresh`, `mid-lesson` and `away-8-days` still hide the button because no lesson is finished.
- `home.test.tsx`: the two session-kind loops now also run with `"clip"`.

## Decisions Made

See key-decisions above. The clip session is two units on the day (answer plus end view) while a card session is the answers plus one; both count the day in full (D-37).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The Phase 6 lesson and nothing-to-offer session cases were unreachable by profile**
- **Found during:** Task 2
- **Issue:** The fixtures build always holds missions, and with no card due `nextClip` always returns one, so `low-lesson` and `no-session` now get a clip. Without a change those existing cases would fail or need an assertion removed.
- **Fix:** Added a fixtures-only walker hook `?tnk-clips=none|all` (kept per tab in `sessionStorage` like `tnk-now`, walker ports only), backed by `setClipIdsForWalker` / `sessionClipIds` in `src/watch-gym/missions.ts`. Home and the session loader read `sessionClipIds()`. Unit test in `walker-hooks.test.ts`.
- **Files modified:** `src/watch-gym/missions.ts`, `src/progress/walker-hooks.ts`, `src/progress/walker-hooks.test.ts`, `src/progress/homeSnapshot.ts`, `src/routes/session/SessionPage.tsx`
- **Verification:** `session.spec.ts` 11 of 11 pass; study build bundle check shows no new finding
- **Commit:** `9cc811e`

**2. [Rule 3 - Blocking] New file `src/routes/session/EnoughLink.tsx`**
- **Found during:** Task 1
- **Issue:** `/watch-gym/:id?low=1` needs the same "That’s enough" link as `/session`; importing it from `SessionPage` would pull the session route into the Watch Gym route chunk (route budget 300 KB, already tight).
- **Fix:** Moved the existing link into its own small file used by both pages.
- **Commit:** `015c5af`

**3. [Rule 2 - Missing] `WatchGymPlayer.onAnother` now receives the next clip id**
- The 08-11 prop was `() => void` with no id to open. It is now `(next: string) => void`; the button hides when no other clip exists (`anotherAfter`). No earlier caller existed.
- **Commit:** `015c5af`

**Total deviations:** 3 auto-fixed (2 blocking, 1 missing). The plan listed 11 files; 18 were touched.

## Verification

- `npx vitest run src/progress src/watch-gym src/routes`: 73 files, 757 tests, pass. Full `npx vitest run`: 3912 pass, 1 fail (see below).
- `npm run lint` and `npm run typecheck`: clean.
- `npm run e2e` (full, 2 workers): 362 pass, 9 fail. `session.spec.ts` 11 of 11 and `home.spec.ts` 9 of 9 pass.
- `npm run build:vercel`: shell entry 169.7 KB gzip, no budget finding. `check-bundle` reports only the five known `content-leak` lines (`pitch-areas`, `pitch-markings`, `one-question-clips`), none new.
- Acceptance greps: `"clip"` in `session.ts` 3, `nextClip` 3, `short-session` in `record.ts` 6; `tests/walker/profiles/low-energy-clip.json` present.

## Failing results that come from the 08-23 state, not from this plan

Commits `d747014` and `ad00b3b` set the three real missions shippable before 08-23 ran, so the fixtures build now lists six missions (first is `wg1-city-liverpool-shot-spot`). Nothing was reverted. 08-23 reconciles these:

- `tests/walker/watch-gym-list.spec.ts` (6 cases: rows in curriculum order, a row opens its mission, One clip with `?low=1`, `wg-fresh`, `wg-some-played`, `wg-all-played`) and `tests/walker/watch-gym.spec.ts` "after each reveal: Next clip opens the next unplayed clip". All expect the three fixture ids; the profiles hold fixture ids only.
- `scripts/lib/content/vite-plugin.test.ts` "leaves every fixture mission out of the study build's module and shell id list": expects the walker `missionIds` to be exactly the three fixture ids.
- Two other full-run failures (`own-clip.spec.ts` 768 px light axe, `walker.spec.ts` fx-pitch-tools pointer pass) passed on re-run alone; load flakes with two workers.

## Known Stubs

None.

## Threat Flags

None. `?low=1` only changes the unit kind of the learner's own local day record (T-08-30, accepted). `nextClip` stays optional and the picker falls through with no mission (T-08-74, covered by `session.test.ts` and `homeSnapshot.test.ts`). No install (T-08-SC).

## Issues Encountered

- The clip stage's scene-time readout shows on `/session`; the walker excludes the stage from its "no clock" text check. Noted in deferred-items for the 08-23 screen review.
- A `python3 --version` call was made once by mistake (no code run). No python was executed.

## Next Phase Readiness

Ready for 08-23 (ship the missions): reconcile the walker, list and plugin expectations above, and run the screen review for `/session` with a clip.

## Self-Check: PASSED

- Created files exist: `src/routes/session/EnoughLink.tsx`, `src/progress/profiles/low-energy-clip.test.ts`, `tests/walker/profiles/low-energy-clip.json`.
- Commits `015c5af`, `9cc811e`, `6861c50` are ancestors of HEAD.
