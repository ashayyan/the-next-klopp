---
phase: 08-track-1-watch-gym-level-1
plan: "06"
subsystem: scene-playback
tags: [playback, clock, window, scene-playback, zod, oracle, watch-gym]
status: complete

requires:
  - phase: 03-pitch-scene-standard
    provides: "createPlaybackStore, PlaybackBar, keyframe sampler (state = f(t))"
  - phase: 05-first-interactions
    provides: "scene-playback interaction, its props schema and walker oracle"
provides:
  - "createPlaybackStore(scene, { motion, window }) with window { from, to }: starts at from, clamps to the window, ends at to"
  - "PlaybackState gains from and to; duration stays the whole scene length"
  - "resolveWindow(duration, requested): clamps to the scene and ignores a window that is empty after clamping"
  - "scene-playback optional prop window: [from, to] (Zod tuple, from < to, 0..3600 s)"
  - "PlaybackBar scrubber and readout span the window; walker oracle checks start and end of a windowed clip"
affects: [08-watch-gym-player, 08-offside, 08.2-morph-timeline]

actuals:
  tokens: 11000
  tasks: 2
  commits: 2
plan_head_before: db60f4d278f6077395357b191b4c715177260ef9
plan_head_after: f9d02b7fb5ad04501d668a8895576475a5b55a2e

tech-stack:
  added: []
  patterns:
    - "A played part of a scene is two state fields (from, to) in the same factory store; every transport action reads them instead of 0 and duration"
    - "An unusable window falls back to the whole scene, never to a clock that cannot play"

key-files:
  created: []
  modified:
    - src/scene/playback/store.ts
    - src/scene/playback/store.test.ts
    - src/scene/playback/PlaybackBar.tsx
    - src/interactions/schemas.ts
    - src/interactions/scene-playback/ScenePlayback.tsx
    - src/interactions/scene-playback/ScenePlayback.test.tsx
    - tests/oracles/scene-playback.ts

key-decisions:
  - "The readout shows absolute scene seconds ('6.0 s / 19.0 s'), so a confusion note's clock time (getSceneT) and the readout agree"
  - "duration keeps meaning the whole scene; the played part is from and to. reachedEnd now reads from and to"
  - "A window that is empty after clamping to the scene plays the whole scene (T-08-12), instead of a dead clock"
  - "The generic createClock factor-out stays for 8.2, as the plan says"

requirements-completed: [WG-01]

coverage:
  - id: D1
    description: "a windowed store starts at from, plays to to and stops, replays from from, and step, seek, first, last and jumpBy never leave the window"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "src/scene/playback/store.test.ts (playback store: window)"
        status: pass
    human_judgment: false
  - id: D2
    description: "under reduced motion the stepped mode holds only window keyframes and nothing plays before Play; no window behaves as before"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "src/scene/playback/store.test.ts (stepped window test, without-a-window test, the 79 earlier tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "the bar scrubber (min, max) and the readout span the window; done fires at the window end"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "src/interactions/scene-playback/ScenePlayback.test.tsx (window)"
        status: pass
    human_judgment: false
  - id: D4
    description: "scene-playback accepts window [from, to] with from < to and rejects equal, reversed, negative, wrong-length and non-number values"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "src/interactions/scene-playback/ScenePlayback.test.tsx (window schema test)"
        status: pass
    human_judgment: false
  - id: D5
    description: "golden lesson and caption walker specs pass unchanged; the windowed oracle branch type-checks and lints"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "npm run e2e -- tests/walker/golden.spec.ts tests/walker/captions.spec.ts (7 passed)"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 06: Windowed scene clock Summary

**The scene clock can play only a part of a scene: `createPlaybackStore` takes `window { from, to }`, the playback bar spans only that part, and `scene-playback` gains an optional `window: [from, to]` prop with a walker oracle check for both ends.**

## Performance

- **Tasks:** 2 (1 tracer, 1 auto), **Files:** 7 modified, none created
- **Duration:** about 10 min
- **Commits:** 2 task commits plus this SUMMARY commit

## Accomplishments

- Store: `from` and `to` state fields. `t` starts at `from`; `moveTo` clamps to `[from, to]`; `keyframes` is `[from, ...frames strictly inside, to]`; `tick` finishes at `to` in smooth and stepped mode; Replay, Play after the end and First go to `from`; Last goes to `to`; `load()` keeps the window. No window gives `from = 0`, `to = duration`, the same behaviour as before (the 79 earlier tests pass unchanged).
- `resolveWindow` clamps a window to the scene and drops one that is empty after clamping (T-08-12).
- `PlaybackBar`: slider `min`/`max` and the `{t} s / {to} s` readout and `aria-valuetext` use `from` and `to`.
- `scenePlaybackProps.window`: `z.tuple([seconds, seconds])`, each 0..3600, refine `from < to`, optional. `ScenePlayback` passes it to `useSceneClock(scene, motion, window)`, which builds the store from the two numbers so a new array each render does not reset the clock.
- `reachedEnd` reads `from` and `to`, so a windowed clip is done at the window end.
- Oracle: with `props.window` it reads the readout before acting (must equal `from` at one decimal), then after the right end (pointer click or keyboard End) it must be within 0.1 s of `to` (one readout decimal plus one 0.04 s scrubber step). Without `window` the old path is unchanged.

## Task Commits

1. Task 1 (tracer): `6c3719f` windowed scene clock and scene-playback window prop
2. Task 2: `f9d02b7` oracle and component tests for the window

Tracer gate (auto mode): the Task 1 verify (`npx vitest run src/scene/playback src/interactions/scene-playback`, typecheck) passed before Task 2 started. Tracer verified end-to-end, expanded.

## Verification

- `npx vitest run src/scene src/interactions`: 26 files, 457 tests pass.
- `npm run typecheck` exit 0; `npm run lint` (biome check, 862 files) clean.
- `npm run e2e -- tests/walker/golden.spec.ts tests/walker/captions.spec.ts`: 7 passed (the e2e script builds `dist-walker`; no server was left running).
- Acceptance: `grep -c window src/scene/playback/store.ts` = 7, `src/interactions/schemas.ts` = 3, `tests/oracles/scene-playback.ts` = 6.
- Lesson-route and shell budgets: no dependency added, a few lines in the store and bar; not re-measured (no budget script run).

## Deviations from Plan

### Judgement calls

**1. [Rule 2] Window with no playable range falls back to the whole scene**
- Plan: "the store also clamps to the scene duration". Done as `resolveWindow`; when clamping leaves `from >= to` (for example `[7, 9]` on a 4 s scene) the whole scene plays. A dead clock would strand a learner on a step that waits for the end.

**2. [Rule 3] `reachedEnd` signature**
- Its `Pick` changed from `t | duration | ended` to `t | from | to | ended`, since the end is now `to`. Its only callers are `ScenePlayback.tsx` and its test.

**3. Published scene fixture**
- The component test uses `src/scene/fixtures/reconstruction.json` (the Sané goal, 18.97 s, the same scene as the published data file) instead of the `data/` copy, so the test does not depend on pipeline output.

**Total deviations:** 3, none changing a gate or threshold.

## Issues Encountered

- A first batch edit through a shell heredoc lost backslashes in two regular expressions (oracle readout pattern, option-stripping pattern in the test). Biome and tsc caught both; fixed by hand with the Edit tool before the Task 2 commit.

## Known Stubs

None.

## Threat Flags

None. T-08-12 mitigated (Zod tuple with `from < to`, bounds 0..3600; store clamps to the scene). T-08-SC: no install.

## Open points for later plans

- No shipped lesson uses `window` yet, so the oracle's windowed branch is covered by typecheck and lint only; the first Watch Gym or lesson step that sets `window` exercises it in the walker.
- The text version (`SceneEventList`, `?fallback=1`) lists every event of the scene and ignores `window`. A windowed lesson needs its own text-version choice (list only events inside the window); not in this plan's scope.
- The generic `createClock` factor-out is left to 8.2 as planned.

## Self-Check: PASSED

- Files found: all 7 modified files.
- Commits on the branch: `6c3719f`, `f9d02b7`; measured `commits: 2` from the plan ledger (`plan_head_before` db60f4d).
- Plan-level verification re-run: vitest, typecheck, lint and the two walker specs pass.
