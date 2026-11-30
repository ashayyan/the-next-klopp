---
phase: 08-track-1-watch-gym-level-1
plan: "18"
subsystem: watch-gym-local-clip
tags: [watch-gym, local-file, native-video, clip-source, own-clip, question-bank, walker]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-08 clip stage and player, 08-11 pitch panel and answers, 08-13 list page"
provides:
  - "src/watch-gym/clipSource.ts: the ClipSource interface (currentTime, seek, play, pause, duration, playing, ended, speed, setSpeed, subscribe) and the scene-clock adapter"
  - "src/watch-gym/localVideo.ts: createLocalVideoSource(video) over a native <video> (playbackRate for 1/4 and 1/2, infinite-duration probe, error state) and createLocalPlaybackStore(source), the store the one PlaybackBar reads"
  - "src/watch-gym/LocalClipPicker.tsx: useLocalFile (object URL, revoked on change, back and unmount), the quiet picker button, LocalFileBlock (UI-SPEC item 8 copy)"
  - "ClipStage plays a local file in a 16:9 native video with no controls under the same PlaybackBar"
  - "WatchGymPlayer offers the learner's own file when a mission declares media.local; MissionEntry carries local"
  - "src/watch-gym/questionBank.ts: six generic Level 1 questions (tap-point and pick-zone, at most 20 words, no answer key)"
  - "route /watch-gym/own-clip and OwnClipPage; PitchPanel `ungraded` and `checkLabel`; the list link 'Practise with your own clip'"
  - "tests/walker/own-clip.spec.ts: 16 cases"
affects: [08-20, 08-22, 08-31]

commits: 3
plan_head_before: 1ff43730f692c3eada78dc8682fdd79b379f99ae
plan_head_after: b40c7e60c5e364bb09efe33a6a3f50bb0bed57e2
actuals:
  tokens: 17800
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "One ClipSource interface for both clip sources; only ClipStage knows which it draws"
    - "A local <video> reaches the PlaybackBar through a playback store that follows the source, so the bar is unchanged"
    - "An ungraded panel keeps the answer as a placed spot, so no key glyph is drawn and none is hidden by CSS"

key-files:
  created:
    - src/watch-gym/clipSource.ts
    - src/watch-gym/localVideo.ts
    - src/watch-gym/localVideo.test.ts
    - src/watch-gym/LocalClipPicker.tsx
    - src/watch-gym/questionBank.ts
    - src/watch-gym/questionBank.test.ts
    - src/routes/watch-gym/OwnClipPage.tsx
    - tests/walker/own-clip.spec.ts
  modified:
    - src/watch-gym/ClipStage.tsx
    - src/watch-gym/WatchGymPlayer.tsx
    - src/watch-gym/PitchPanel.tsx
    - src/watch-gym/missions.ts
    - src/routes/watch-gym/MissionPage.tsx
    - src/routes/watch-gym/WatchGymPage.tsx
    - src/routes.ts
    - src/routes.test.ts
    - scripts/lib/content/vite-plugin.ts
    - content/_fixtures/watch-gym/level-1/fx-wg-tap/mission.json

key-decisions:
  - "ClipSource and the scene adapter live in clipSource.ts (pure, node-testable) and ClipStage re-exports the type; the plan named ClipStage"
  - "The local video reaches the PlaybackBar as a playback store (createLocalPlaybackStore) that follows the source, with a 1/25 s frame step, so PlaybackBar.tsx did not change"
  - "A recording with an infinite duration (MediaRecorder WebM, some screen recorders) is probed by seeking far past the end, then returned to 0"
  - "At the reveal a local file pauses where it is (no scene, no key event); the own-clip page tells the learner to scrub back"
  - "The own-clip page writes its attempt through recordWatchGymAttempt with the reserved id own-clip, which toAttemptRow already maps to correct false and no errorM"
  - "Own-clip pick-zone questions use a placeholder answer of the four flank rows, so the Text version lists Left wing to Right wing; the placeholder is never drawn, graded or stored"
  - "The mission page context line reads 'Your own file of this moment.' while a file plays (UI-SPEC item 1)"

requirements-completed: []

coverage:
  - id: D1
    description: "Both sources share one ClipSource interface; the same bar actions (play, pause, seek, three speeds) work on the scene clock and on a local video"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "src/watch-gym/localVideo.test.ts (14 tests, including the both-sources invariant)"
        status: pass
      - kind: e2e
        ref: "tests/walker/own-clip.spec.ts (play, pause, step, speed 0.5 on the local video)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A mission with media.local shows the hint line and 'Use your own file of this moment'; a chosen file plays with 'Playing your file: {name}. It stays on this computer and is not saved.' and 'Use the reconstruction instead' returns"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/own-clip.spec.ts (fx-wg-tap)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The file is opened by object URL only; no upload, copy or persistence; the URL is revoked on change, back and unmount; CSP unchanged"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/own-clip.spec.ts (no request leaves the page for the file)"
        status: pass
      - kind: grep
        ref: "createObjectURL and revokeObjectURL in LocalClipPicker.tsx; no video file tracked"
        status: pass
    human_judgment: false
  - id: D4
    description: "An unplayable file shows the error copy and the mission keeps its reconstruction; the own-clip page keeps its button"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/own-clip.spec.ts (a text file renamed .webm, on a mission and on the own-clip page)"
        status: pass
    human_judgment: false
  - id: D5
    description: "/watch-gym/own-clip: only the button and the stays-here line before a file; after a file the player, Select Question, 'See how to check it' and a reveal with no answer key; attempt row own-clip, correct false, no errorM"
    requirement: WG-02
    verification:
      - kind: e2e
        ref: "tests/walker/own-clip.spec.ts (before a file, after a file, zone question, IndexedDB row)"
        status: pass
      - kind: unit
        ref: "src/watch-gym/questionBank.test.ts, src/routes.test.ts"
        status: pass
    human_judgment: false
  - id: D6
    description: "A 120-character file name wraps without sideways scroll at 320 px; keyboard-only path; axe clean at 375, 768, 1440 in both themes"
    requirement: WG-02
    verification:
      - kind: e2e
        ref: "tests/walker/own-clip.spec.ts (120-character name on both pages, keyboard path, 6 axe cases)"
        status: pass
    human_judgment: false
  - id: D7
    description: "/watch-gym shows the standalone link 'Practise with your own clip'"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/own-clip.spec.ts (the list links to it); watch-gym-list.spec.ts still passes"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 18: Your own clip Summary

The learner can watch a mission's moment from a recording they own, in a native video under the one playback bar, and practise on any short clip with a self-check reveal; nothing leaves the computer.

## What was built

- **Task 1 (tracer, b1dc68e):** `ClipSource` interface, scene adapter, local `<video>` adapter and its playback store, `LocalClipPicker`, `LocalFileBlock`, `ClipStage` local stage, `WatchGymPlayer` wiring, `MissionEntry.local`, the fixture `media.local`, and the first walker cases.
- **Task 2 (ba9d81b):** question bank, `OwnClipPage`, route declared before `:missionId`, `PitchPanel` `ungraded` and `checkLabel`, the list link, `routes.test.ts`.
- **Task 3 (b40c7e6):** walker cases for every own-clip state.

## Verification

- `npx vitest run src/routes.test.ts src/watch-gym src/interactions scripts/lib/content src/routes`: 1305 passed.
- `npm run e2e -- tests/walker/own-clip.spec.ts`: 16 passed. `watch-gym.spec.ts` and `watch-gym-list.spec.ts` still pass (37).
- `npm run lint` and `npm run typecheck` exit 0. No video file is tracked (`git ls-files '*.webm' '*.mp4'` empty).
- Bundle gate (`vite build`, `check-bundle.ts`): only the known draft ids `pitch-areas` and `pitch-markings` leak; no new id; the shell and lesson budgets hold.

## Deviations from Plan

**1. [Rule 3 - Blocking] `MissionEntry` did not carry `media.local`**
- **Found during:** Task 1
- **Issue:** the mission module dropped `media.local`, so the player could not offer a file.
- **Fix:** `buildMissionEntries` copies `media.local` into an optional `local` (match, date, minute; never a path).
- **Files modified:** `scripts/lib/content/vite-plugin.ts`
- **Commit:** b1dc68e

**2. [Rule 3 - Blocking] The scene adapter needed a node-testable home**
- **Issue:** the plan put `ClipSource` in `ClipStage.tsx`, which pulls React and the scene stack into a node test.
- **Fix:** `src/watch-gym/clipSource.ts` holds the interface and `sceneClipSource`; `ClipStage` re-exports the type.
- **Commit:** b1dc68e

**3. [Rule 1 - Bug] MediaRecorder WebM reports an infinite duration**
- **Issue:** a recorded WebM has `duration` of `Infinity`, which would break the scrubber and the readout.
- **Fix:** the local source seeks far past the end once, reads the real length, and returns to 0 (unit-tested).
- **Commit:** b1dc68e

**4. Small additions beyond the file list:** `MissionPage.tsx` (context line "Your own file of this moment."), `missions.ts` (`contextLine` flag), `PitchPanel.tsx` (`ungraded`, `checkLabel`), `questionBank.test.ts`, and a `revealed` prop on `ClipStage` so a local file pauses at the check.

## Auth gates

None.

## Known Stubs

None. The own-clip question placeholder answer is documented, never drawn, graded or stored.

## Threat Flags

None. T-08-42 to T-08-44 are mitigated as planned: object URL only, revoked on change, back and unmount; the browser decodes natively and the `error` event shows the error copy; CSP unchanged. No install.

## Notes for later plans

- The walker makes its WebM with `MediaRecorder`; the first recording of a fresh page can hold only a header, so `recordWebm` records again (up to five times) until it has frames. If CI's Chromium never yields frames, the spec fails at "the test video has frames".
- `<video>` carries no captions track (the learner's own file); axe raised no `video-caption` violation. A Biome `useMediaCaption` ignore explains it in `ClipStage.tsx`.
- `contextLine` takes a third argument for the own-file sentence; 08-20 and 08-22 do not need it.

## Self-Check: PASSED

- FOUND: src/watch-gym/clipSource.ts, localVideo.ts, localVideo.test.ts, LocalClipPicker.tsx, questionBank.ts, questionBank.test.ts, src/routes/watch-gym/OwnClipPage.tsx, tests/walker/own-clip.spec.ts
- FOUND commits: b1dc68e, ba9d81b, b40c7e6
