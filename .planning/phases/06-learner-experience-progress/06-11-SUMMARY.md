---
phase: 06-learner-experience-progress
plan: 11
subsystem: ui
tags: [captions, accessibility, aria-live, scene-playback, tap-pitch, arrange-shape, validator, walker, inkworks]
status: complete
requires:
  - phase: 06-learner-experience-progress
    provides: 06-02 captions setting (default on) in settings.ts
  - phase: 06-learner-experience-progress
    provides: 06-06 scenePhases schema on pitch quiz items
  - phase: 06-learner-experience-progress
    provides: 06-10 answers and the onAnswer reports on tap-pitch and arrange-shape
provides:
  - "caption.ts: eventIndexAt, phaseAt, captionText, contextCaption, longestCaption, describeEvent and eventsInOrder (pure, no JSX, Node-safe)"
  - "SceneCaption: visible line selected as an integer event index, plus a separate polite live region that speaks only after Step, a rested scrub or Pause"
  - "CaptionLine: the same line style for a paused context scene and for a checked pitch answer (no live region of its own)"
  - "scene-playback takes optional phases[]; tap-pitch and arrange-shape show a caption under the pitch"
  - "Captions setting read by the route loader and carried in the lesson frame (LessonFrameValue.captions)"
  - "Validator: phase fromEvent bounded by the scene's event count and the 20-word caption limit, in interaction-props"
  - "captions-off walker profile and tests/walker/captions.spec.ts (3 tests)"
affects: [06-12, 06-13, 06-14, 06-15, 06-16]

actuals:
  tokens: 14800
  tasks: 3
  commits: 3
plan_head_before: 5cde11580873fd817d60d924c920992278e3e26f
plan_head_after: 69a1dd47bf62b6deb3827eae614599e5e3292a07

tech-stack:
  added: []
  patterns:
    - "A caption is a function of one driver value, the scene time t, selected as an integer event index so React re-renders only at event boundaries"
    - "The live region is a separate element fed from a store subscription: silent while playing, a 300 ms rest timer after a discrete move, immediate trigger on pause or end"
    - "Pure caption words live in a .ts file the content validator imports under Node; SceneEventList re-exports them so the list and the caption share one sentence"
    - "RuleContext.scenes (optional) lets a pure rule check phases against the real events of a published scene file"

key-files:
  created:
    - src/scene/playback/caption.ts
    - src/scene/playback/caption.test.ts
    - src/scene/playback/SceneCaption.tsx
    - src/progress/profiles/captions-off.test.ts
    - tests/walker/profiles/captions-off.json
    - tests/walker/captions.spec.ts
  modified:
    - src/interactions/scene-playback/ScenePlayback.tsx
    - src/interactions/scene-playback/SceneEventList.tsx
    - src/interactions/schemas.ts
    - src/interactions/tap-pitch/TapPitch.tsx
    - src/interactions/arrange-shape/ArrangeShape.tsx
    - src/content/runtime/context.ts
    - src/content/runtime/LessonFrame.tsx
    - src/routes/learn/LessonPage.tsx
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/interactions.ts
    - content/_fixtures/fx-pitch-answers/lesson.json
    - content/lesson-manifest.json

key-decisions:
  - "A context-scene caption names the latest event the learner can see (index atEvent minus 1), never the hidden decision event, so it cannot give the answer away"
  - "A paused context scene with no event yet shows no caption (the 'press Play' line would be wrong where nothing moves)"
  - "The visible line reserves two lines of height below 768 px and one from 768 px up, so the legend does not jump when a caption wraps"
  - "The live region speaks after a 300 ms rest (SPEAK_AFTER_MS) so a scrub speaks once on release, not per event it crosses"
  - "The 20-word check runs over the real events of the scene file (loaded into RuleContext.scenes), not a guessed bound"

requirements-completed: [LRN-07]

coverage:
  - id: D1
    description: "scene-playback shows a caption under the bar that changes only at event boundaries"
    requirement: LRN-07
    verification:
      - kind: e2e
        ref: "tests/walker/captions.spec.ts#captions: change only at event boundaries and stay silent during play"
        status: pass
      - kind: unit
        ref: "src/scene/playback/caption.test.ts#eventIndexAt"
        status: pass
    human_judgment: false
  - id: D2
    description: "The live region is silent during play and speaks after Step forward or Pause"
    requirement: LRN-07
    verification:
      - kind: e2e
        ref: "tests/walker/captions.spec.ts#captions: step forward speaks the line on show"
        status: pass
    human_judgment: false
  - id: D3
    description: "Pitch answers carry a caption: the paused scene names its phase, the checked answer the gap line"
    requirement: LRN-07
    verification:
      - kind: e2e
        ref: "tests/walker/tap-pitch.spec.ts#fx-pitch-answers caption (06-11)"
        status: pass
      - kind: unit
        ref: "src/interactions/tap-pitch/TapPitch.test.tsx#the caption under the board (06-11)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Phases anchored on scene events and captions over 20 words fail content validation"
    requirement: LRN-07
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules/interactions.test.ts#scene phases and captions (06-11)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The Captions setting is read before the first render; off removes the line and the live region and the text version still lists every event"
    requirement: LRN-07
    verification:
      - kind: e2e
        ref: "tests/walker/captions.spec.ts#captions: the setting turns them off and the text version still lists every event"
        status: pass
    human_judgment: false
  - id: D6
    description: "A caption reads as a calm, useful signal on the real pitch at the three widths (taste, no screenshot oracle)"
    verification: []
    human_judgment: true
    rationale: "Whether the line is calm and helpful rather than noisy is a judgment; the walker checks only words, line counts and silence"

duration: 40min
completed: 2026-11-29
---

# Phase 6 Plan 11: Captions on moving visuals Summary

**Every moving visual now states its phase of play in one line under the pitch, driven by the scene time alone and anchored on real events, and a separate polite region speaks it only after a step, a rested scrub or a pause.**

## Performance

- **Duration:** about 40 min
- **Completed:** 2026-11-29
- **Tasks:** 3
- **Files modified:** 23 (6 created, 17 modified including the walker profile and manifest)

## Accomplishments

- `scene-playback` shows `{phase name}: {sentence}` (or the sentence alone without `phases`) directly under the playback bar, before the legend. The line is selected as an integer event index, so React re-renders it only when an event passes, never per frame.
- A separate visually hidden `aria-live="polite"` element speaks the caption after Step forward or back, after a scrub has rested for 300 ms, and on Pause or the end. It never speaks during play. The walker samples both texts every 100 ms for 3 s of play and finds the live region empty throughout.
- `tap-pitch` captions a paused context scene with the phase and the latest event the learner can see (`Progression: Eliaquim Mangala passes to Kevin De Bruyne` for the fixture), and the checked answer with the gap line. `arrange-shape` shows its count line once checked. Neither has a live region of its own, since the feedback panel already speaks those words.
- The Captions setting is read by the route loader with `focus`, carried in the lesson frame, and read before the first render. Off removes the caption and its live region; the text version still lists every event.
- The validator checks, inside the existing `interaction-props` rule, that each phase starts at an event the scene has and that no caption the phases can make is over 20 words, using the real scene file.
- `fx-pitch-answers` gained three phases (Build-up from event 0, Progression from 5, Final third from 6) anchored on the Sané-goal scene's events. `fx-a-goal-in-ten-actions` keeps event sentences only, so its verified content hash is untouched.

## Task Commits

1. **Task 1 (tracer): caption under the scene-playback bar, spoken only on step, scrub or pause** - `43d8588` (feat)
2. **Task 2: phases on scene-playback and pitch answers, the 20-word check and the fixture phases** - `f39ec4e` (feat)
3. **Task 3: captions-off walker profile and the setting check** - `69a1dd4` (test)

**Plan metadata:** the docs commit that holds this file, STATE.md and ROADMAP.md.

## Files Created/Modified

- `src/scene/playback/caption.ts` - pure selection: event index at t, phase at index, caption text, context caption, longest caption, word count; also owns `describeEvent` and `eventsInOrder`
- `src/scene/playback/SceneCaption.tsx` - `SceneCaption` (visible line plus discrete-trigger live region) and `CaptionLine`
- `src/interactions/scene-playback/ScenePlayback.tsx` - renders the caption under the bar when the Captions flag is on; `phases` prop
- `src/interactions/tap-pitch/TapPitch.tsx`, `src/interactions/arrange-shape/ArrangeShape.tsx` - caption line under the board
- `src/content/runtime/{context.ts,LessonFrame.tsx}`, `src/routes/learn/LessonPage.tsx` - the `captions` flag from loader to frame
- `scripts/lib/content/{context.ts,rules/index.ts,rules/interactions.ts}` - scene files into `RuleContext.scenes`, `captionIssue`
- `tests/walker/captions.spec.ts`, `tests/walker/profiles/captions-off.json`, `src/progress/profiles/captions-off.test.ts` - walker checks and the profile
- `content/_fixtures/fx-pitch-answers/lesson.json`, `content/lesson-manifest.json` - fixture phases and regenerated manifest

## Decisions Made

See `key-decisions`. The main one: a context caption names the latest visible event rather than the "paused event" of the plan text, because the event the scene is paused at is the decision itself and naming it would reveal the answer.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The captions flag plumbing landed in Task 1, not Task 3**
- **Found during:** Task 1
- **Issue:** `ScenePlayback` reads `LessonFrameValue.captions`; without the field in `context.ts`, `LessonFrame.tsx` and the loader, Task 1 would not typecheck.
- **Fix:** Moved the context field, the frame prop and the loader read into the Task 1 commit. Task 3 then held the profile, its test and the walker check.
- **Files modified:** `src/content/runtime/context.ts`, `src/content/runtime/LessonFrame.tsx`, `src/routes/learn/LessonPage.tsx`
- **Commit:** `43d8588`

**2. [Rule 2 - Missing critical] The validator needed the scene files**
- **Found during:** Task 2
- **Issue:** The plan says the 20-word check and the `fromEvent` bound belong in `interaction-props`, but rules are pure and the context held only manifests, so event sentences and event counts were unavailable.
- **Fix:** Added an optional `RuleContext.scenes`, filled by `loadContext` from the `scene-*.json` data refs of the lessons. A missing scene leaves nothing to check (the data rule already reports an unresolved ref).
- **Files modified:** `scripts/lib/content/context.ts`, `scripts/lib/content/rules/index.ts`, `scripts/lib/content/rules/interactions.ts`
- **Commit:** `f39ec4e`

**3. [Plan clarification] Context caption uses the latest visible event, and `describeEvent` moved**
- `describeEvent` and `eventsInOrder` now live in `caption.ts` (a `.ts` file the validator can import under Node); `SceneEventList.tsx` re-exports them, so the list and the caption share one sentence.
- At the start of the fixture scene the first event is at t = 0, so its caption is already that event; the "Before the first action" line is covered by unit test only.

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing critical), 1 clarification. **Impact:** none on scope.

## Verification

- `npx vitest run`: 132 files, 2373 passed, 11 skipped
- `npm run validate`: 3 lessons checked, no problems
- `npm run typecheck` and `npm run lint`: exit 0
- `npm run e2e`: 73 passed, including `-g captions` (3 passed) and `-g fx-pitch-answers`

## Known Stubs

None.

## Open items

- `arrange-shape` still draws no context scene (opponents, ball), so it has no phase caption before checking. Recorded in `deferred-items.md` (06-09 entry resolved for the caption half only).
- Human judgment: whether the caption reads as calm and useful at 375, 768 and 1440 (D6). No screenshots were committed.

## Threat Flags

None. T-06-32 (re-render per frame) is mitigated by the integer selector and the discrete live-region triggers; T-06-33 by schema-capped strings rendered as React text and the validator's `fromEvent` bound.

## Self-Check: PASSED
