---
phase: 07-golden-lesson-track-0
plan: "17"
subsystem: lesson-loop-diagram
tags: [loop-steps, interaction, oracle, order-sequence, learning-science, draft-lesson, stage-card]

requires:
  - phase: 07-golden-lesson-track-0
    provides: the shipped golden lesson pitch-dimensions (stage cards read its steps), the pitch-size board and its presets (07-04), the tour lesson folder and ReplicaFrame (07-15)
provides:
  - the registered interaction loop-steps (diagram, controls, stage card), its props schema, validator checks and walker oracle
  - order-sequence takes 3 to 8 items (schema, validator limit and messages)
  - the draft lesson the-lesson-loop (T0-05) with three cited Fact claims and two review:false lock-in items
affects: [07-18, 07-19, 07-20, 07-21]

actuals:
  tokens: 14000
  tasks: 3
  commits: 4
plan_head_before: 7745a20069d3aa45acd98ee6154a69572fab93dc
plan_head_after: 1e327f9

tech-stack:
  added: []
  patterns:
    - "One driver value (stage index 0-7) in a pure model with a reducer; the drawing, the current mark, the live region and the stage card are functions of it"
    - "Stage names come from the runtime (stageName over LESSON_STAGES and railStepFor), so the diagram cannot disagree with the real Lesson Loop"
    - "A layout function returns every text box, and a unit test checks no two overlap, none crosses the ring and all stay in the drawing at 343, 720 and 1000 px"
    - "Stage-card thumbnails reuse the shipped pitch-size presets and a compact scene still; the step heading comes from build data (stepHeading)"

key-files:
  created:
    - src/interactions/loop-steps/LoopSteps.tsx
    - src/interactions/loop-steps/StageCard.tsx
    - src/interactions/loop-steps/model.ts
    - src/interactions/loop-steps/model.test.ts
    - src/interactions/loop-steps/stages.test.ts
    - tests/oracles/loop-steps.ts
    - content/tracks/t00-start-here/part-a/the-lesson-loop/lesson.json
    - content/tracks/t00-start-here/part-a/the-lesson-loop/lesson.mdx
  modified:
    - src/interactions/schemas.ts
    - src/interactions/registry.ts
    - src/interactions/order-sequence/OrderSequence.tsx
    - src/interactions/order-sequence/OrderSequence.test.tsx
    - scripts/lib/content/rules/interactions.ts
    - scripts/lib/content/rules/interactions.test.ts
    - tests/oracles/index.ts
    - content/lesson-manifest.json

key-decisions:
  - "The driver is a useReducer over pure model transitions (goTo, play, tick, pause) instead of a zustand store: nothing outside the component subscribes to it, and it adds no bytes to the shared chunk"
  - "Play at Connect it is disabled rather than replaying: Play never wraps to Hook (UI-SPEC E4 partial); Previous stage and the slider go back"
  - "The Reviews branch and its note sit inside the ring and the Predict-Reveal bracket sits just outside it with its note under the ring, so no label crosses the circle; layout width has a floor of 360 and the SVG scales below it"
  - "The diagram's accessible name reads \"Lesson Loop diagram\", not the lesson title: check-bundle's content-leak rule reads \"The Lesson Loop\" in a shipped chunk as a leak while the lesson is a draft"
  - "loopStepsProps carries an optional scene data ref (the Do thumbnail); the dataRefs rule then requires the lesson to list it, which it does"
  - "The loop-steps step-order and 20-word line limits are validator checks (loopStepsIssue) as for the other interactions; the stepId-to-golden-step pairing is a unit test (stages.test.ts), as the plan decided"

requirements-completed: [T0-05]

coverage:
  - id: D1
    description: "loop-steps draws eight stages clockwise from Hook from the runtime's list, with the Predict-Reveal bracket, the dashed Next-lesson arc and the dotted Reviews branch; one stage-index driver; Play stops at Connect it and never wraps"
    requirement: "T0-05"
    verification:
      - kind: unit
        ref: "src/interactions/loop-steps/model.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every stage card names a step of pitch-dimensions with that stage, lines at most 20 words, and the Do scene is a listed data ref"
    requirement: "T0-05"
    verification:
      - kind: unit
        ref: "src/interactions/loop-steps/stages.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "order-sequence accepts 8 items and refuses 9; the validator range reads 3 to 8; the real tree validates"
    requirement: "T0-05"
    verification:
      - kind: unit
        ref: "src/interactions/order-sequence/OrderSequence.test.tsx#props schema"
        status: pass
      - kind: unit
        ref: "scripts/lib/content/rules/interactions.test.ts#order-sequence item limits"
        status: pass
    human_judgment: false
  - id: D4
    description: "Retrieval practice, spacing and pretesting are cited Fact claims worded to their sources; no ADHD claim; both lock-in items are review:false"
    requirement: "T0-05"
    verification:
      - kind: unit
        ref: "scripts/lib/content: validate-content (claims, citations, numbers, words rules)"
        status: pass
    human_judgment: true
  - id: D5
    description: "Walker geometry check of the stage names at 375, 768 and 1440 and the Loading state of the stage card's still"
    requirement: "T0-05"
    verification:
      - kind: e2e
        ref: "07-20 walks the-lesson-loop once 07-19 makes it shippable; the layout unit test covers 343, 720, 1000 now"
        status: pending
    human_judgment: false

duration: about 1.5 h
completed: 2026-11-30
status: complete
---

# Phase 7 Plan 17: The Lesson Loop diagram and lesson Summary

**The registered `loop-steps` interaction draws the eight Lesson Loop stages from the runtime's own list, with one stage-index driver (step, scrub, play), a stage card that shows the golden lesson's real step, an 8-item order task, and a draft lesson `the-lesson-loop` with three cited learning-science claims.**

## Accomplishments

- **Diagram (Task 1, tracer).** `model.ts` is pure: `stageLayout(width)` returns the eight marks clockwise from 12 o'clock, every label on the outer side, the arcs with 8 px arrowheads, the Predict-Reveal bracket ("One step on the rail: Predict", derived from `railStepFor`), the dashed "Next lesson starts here" arc and the dotted "Reviews" branch with "Comes back on later days"; `goTo`, `play`, `tick`, `pause`, `nextStage`, `previousStage` give the driver (Play stops at Connect it, never wraps); play interval 3000 ms (1x) or 6000 ms (1/2). `LoopSteps.tsx` renders it: current mark is a filled 16 px ink disc moved over `--duration-ui` (0 ms under reduced motion, checked in Chrome with `reducedMotion: reduce`), others 10 px muted rings; Previous stage, Next stage, Play/Pause, 1/2 and 1x, the 8-stop Stage slider; a polite live region after a step, a rested scrub or a pause. Done once all eight stages have been on show. Registered as `loop-steps` (lazy, fallback `same`), oracle `tests/oracles/loop-steps.ts` (pointer: Next stage seven times; keyboard: slider End, six arrows back, End).
- **Stage card and 8-item order (Task 2).** `StageCard.tsx`: the golden step's heading from `stepHeading`, the prop line, and a static thumbnail: the pitch-size board in display mode for See it (`law1`), Touch it (`ranges`) and Reveal (`answer`), a compact scene still for Do it, "Loading…" while the scene loads, none for the other stages. Beside the diagram from a 40 rem container (right column at 1440), under the controls below it. `order-sequence` takes 3 to 8 items (Zod, `LIMITS.orderMax` 8, validator message "3 to 8"); checked at 375 with 8 rows: no overflow, no spacing change needed. `stages.test.ts` pins each stepId to a pitch-dimensions step with that stage.
- **Copy (Task 3).** `the-lesson-loop` (concept template, 5 min, effort low, prerequisite `how-the-app-works`, draft, 9 steps). Three `<Fact>`s: practice testing and rereading (Dunlosky 2013), spacing in verbal recall experiments (Cepeda 2006), pretesting in five laboratory experiments (Richland 2009), each worded no stronger than its registry note. No ADHD-specific claim. `q-why-guess` and `q-why-spacing` are football-free, three options, `review: false`.

## Verification

| Check | Result |
|-------|--------|
| `npx vitest run src/interactions src/interactions/registry.test.ts scripts/lib/content` | pass (model.test.ts and stages.test.ts in the summary) |
| `npx vitest run` (whole suite) | 194 files, 3143 passed, 11 skipped |
| `node scripts/validate-content.ts` | 6 lessons checked, no problems |
| `npm run typecheck`, `npm run lint` | exit 0 |
| `npm run e2e` (fixtures build, port 4174) | 235 passed, 0 failed (the draft lesson is not walked until 07-19) |
| `npm run build:vercel` | `bundle ok: 117 files` (110 reported before this plan; the extra files are the new lazy chunks and shared chunk splits) |
| Behaviour in Chrome (scratch script, dev server on 4176, stopped) | slider End then arrows then End reaches Connect it with done set; Play moved Hook to See it after 3.4 s, Pause kept it; Play disabled at Connect it; reduced motion transition 0 s |
| Shell entry JS (walker perf) | 211.4 KB gzip on `/` (before 211.1), 210.1 on `/tracks` (before 209.9); budget 220 |
| Lesson route JS (walker perf) | 298.6 KB gzip on pitch-dimensions (before 298.1); budget 300 |
| Interaction chunk | `LoopSteps.tsx` 11.8 KB gzip (budget 60) |
| python | never run |

Budget: the plan added 0.5 KB to the lesson route and 0.3 KB to the shell (the props schema, the registry entry and one shared-chunk split). **1.4 KB of the lesson route budget is left for 07-18..07-20.** No budget was changed.

## Deviations from Plan

**1. [Rule 3 - Blocking] The diagram's accessible name leaked the draft lesson title into the study bundle**
- **Found during:** final `build:vercel`
- **Issue:** `check-bundle` content-leak: `LoopSteps-*.js` contained "The Lesson Loop", the title of a lesson that is not shipped.
- **Fix:** the SVG name reads "Lesson Loop diagram, stage n of 8: {name}". The gate was not touched.
- **Commit:** 1e327f9

**2. Driver is a reducer, not a zustand store**
- The plan said "a small zustand store on the clock pattern". Nothing outside the component reads the driver, so `useReducer` over the pure model transitions does the same with fewer bytes. Behaviour and the model API are as planned.

**3. Task boundary**
- The `order-sequence` widening to 8 and the validator's `loopStepsIssue` landed in the Task 1 commit (d3e8ecf), because the draft lesson from Task 1 already holds the 8-item order step and would not validate without them. Task 2 holds the stage card, `stages.test.ts` and the scene data ref.

**4. Existing tests adjusted for the wider limit (assertions kept)**
- `interactions.test.ts`: the "too long" case now uses 9 items and says "3 to 8"; an 8-item pass was added. `OrderSequence.test.tsx` schema test: accepts 8, refuses 9.

## Known Stubs

None. The lesson is a draft by design until 07-19.

## Deferred findings (for 07-19 and 07-21)

- The walker geometry check at 375, 768 and 1440 and the stage card's Loading state have no browser test yet: the lesson is not in the walked set until 07-19. A layout unit test (343, 720, 1000) and a Chrome look at 375 and 1440 stand in; `npm run review:screens` for the lesson steps was not run.
- The 07-19 verifier should read the three `<Fact>` lines, the two quiz explanations and the stage lines in `lesson.json` (props are not claim-checked). Dunlosky's "high utility" rating was read in secondary summaries per the registry note.
- The Stage slider shows its value as a bare number (1 to 8); the live region and the diagram name the stage. A `valueText` on the shared Slider would be a small additive change if a reviewer wants it.

## Threat Flags

None beyond the plan's register. T-07-39: claims are `<Fact>`s with registry ids, no ADHD claim. T-07-40: `stages.test.ts` pins each stepId; a step the build lacks renders its line alone. T-07-SC: no npm install.

## Self-Check: PASSED

Files present: src/interactions/loop-steps/{LoopSteps.tsx,StageCard.tsx,model.ts,model.test.ts,stages.test.ts}, tests/oracles/loop-steps.ts, content/tracks/t00-start-here/part-a/the-lesson-loop/{lesson.json,lesson.mdx}. Commits d3e8ecf, 81eff1e, 6c80f7b and 1e327f9 are on branch gsd/phase-07-golden-lesson-track-0.
