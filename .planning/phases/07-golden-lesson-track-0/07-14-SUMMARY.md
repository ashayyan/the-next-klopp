---
phase: 07-golden-lesson-track-0
plan: "14"
subsystem: goals-page
tags: [goals, autosave, select, textarea, if-then-plan, pfsa, role-map, walker, zod]

requires:
  - phase: 07-golden-lesson-track-0
    provides: the goals settings row and readGoals/writeGoals (07-03), the shared PfsaCourses group, savePfsa and the once-only PFSA card (07-08), the roles slice and "Your target" on the Role Map (07-12)
provides:
  - the /goals route and GoalsPage: target role, second role, why, optional study plan, PFSA editor, no primary button
  - useAutosave and a pure createAutosave scheduler (600 ms idle or blur for text, at once for choices, one toast per visit)
  - IfThenPlan and WhyField, pure form model (src/routes/goals/model.ts), copy module
  - the two study-plan evidence sources in the virtual:tnk-start sources slice
  - the map's "Change on your goals page" link and the goals-filled walker profile
affects: [07-15, 07-16, 07-18, 07-21]

actuals:
  tokens: 62000
  tasks: 3
  commits: 3
plan_head_before: 12371c657d9f8cb01626c97f099fc25a2a7cb26c
plan_head_after: 020bfad50def0b0a754fcb47d80658eca98b0b5a

tech-stack:
  added: []
  patterns:
    - "A pure scheduler takes its clock as an argument and serialises saves, so autosave is tested with a fake clock and never overlaps"
    - "A view plus a saving wrapper chosen by useHasToasts (same as PfsaCard) so a tree without a toast provider still saves"
    - "A form model (formOf / goalsOf) keeps the strings in the fields apart from the stored value: empty is absent, unknown role ids are dropped on read"

key-files:
  created:
    - src/routes/goals/GoalsPage.tsx
    - src/routes/goals/IfThenPlan.tsx
    - src/routes/goals/WhyField.tsx
    - src/routes/goals/autosave.ts
    - src/routes/goals/autosave.test.ts
    - src/routes/goals/model.ts
    - src/routes/goals/copy.ts
    - src/routes/goals/goals.test.tsx
    - src/progress/profiles/goals-filled.test.ts
    - tests/walker/profiles/goals-filled.json
    - tests/walker/goals.spec.ts
  modified:
    - src/routes.ts
    - src/routes.test.ts
    - src/roles/content.ts
    - src/placement/sourceIds.ts
    - scripts/lib/content/start.ts
    - scripts/lib/content/start.test.ts
    - src/routes/start/PlacementMap.tsx
    - src/ui/Field.tsx
    - src/ui/Select.tsx

key-decisions:
  - "The page reads the goals row and the placement row in an effect and keeps every field disabled with 'Loading…' until both are read (UI-SPEC E9 loading says the h1 renders at once). The plan text said 'loader'; a loader would block the h1."
  - "A study plan is stored once its action is chosen (the stored plan needs an action); 'When or where' may be empty then. Text typed with no action chosen stays on screen but is not stored, and the preview needs both fields."
  - "The 'I will' Select has a first empty choice 'Not chosen yet' so a learner can take the plan back out; it clears the stored plan."
  - "The map link shows under the PFSA lines (only when a line shows, as the UI-SPEC says: None, Not sure and a skip show nothing)."
  - "Unticking the last PFSA box saves nothing (savePfsa refuses an empty answer) and says 'Tick at least one box. Your last saved answer stays until you do.' Skip is not offered on /goals."
  - "'1 character left' is singular; the spec's '{n} characters left' is kept for every other n."

requirements-completed: [T0-03]

coverage:
  - id: D1
    description: "The learner chooses a target role and an optional second role (never the same), it saves on change with one toast per visit, and the Role Map marks the target"
    requirement: "T0-03"
    verification:
      - kind: e2e
        ref: "tests/walker/goals.spec.ts#goals: choosing a target role saves it, toasts once, and the Role Map marks it"
        status: pass
      - kind: unit
        ref: "src/routes/goals/goals.test.tsx#the role lists"
        status: pass
    human_judgment: false
  - id: D2
    description: "Why this matters (280 limit, counter from 240, empty is absent) and the if-then plan (60 limit, preview only with both fields, honest evidence line with two source chips)"
    requirement: "T0-03"
    verification:
      - kind: unit
        ref: "src/routes/goals/goals.test.tsx#why this matters to me, #the study plan, #what is stored"
        status: pass
      - kind: e2e
        ref: "tests/walker/goals.spec.ts#goals: why and the study plan"
        status: pass
    human_judgment: false
  - id: D3
    description: "PFSA answer is edited on /goals (placement.pfsa), the map line updates and links back, and the goals-filled profile prefills every field"
    requirement: "T0-03"
    verification:
      - kind: e2e
        ref: "tests/walker/goals.spec.ts#goals: PFSA, the map link and a filled page"
        status: pass
      - kind: automated_ui
        ref: "npm run review:screens -- /goals --fixtures --widths 375,768,1440 --theme both --states ?tnk-profile=goals-filled (REVIEW: PASS, 0 fail, 12 warn)"
        status: pass
    human_judgment: false

duration: about 1 h 40 min
completed: 2026-11-30
status: complete
---

# Phase 7 Plan 14: Goals page Summary

**/goals is one calm column with no primary button: a grouped target and second role, a 280-character why, an optional "When or where / I will" plan with its honest evidence line, and the PFSA answer, all saved on change with "Saved on this computer." shown once per visit.**

## Accomplishments

- **Route and tracer.** `/goals` (lazy, effect-read) with grouped Selects ("Senior roles" then "Supporting roles", the empty choices "Not chosen yet" and "None" first, the second list without the target, a new target equal to the second clears it). The Role Map marks the target and opens its card first (walker-proved).
- **Autosave.** `createAutosave` (pure, fake-clock tested, 10 cases) and `useAutosave`: text saves after 600 ms of quiet or on blur, choices save at once, saves run one after another, a failed save shows the danger line "Your goals couldn’t be saved…" and keeps the text, a waiting save is flushed when the page closes.
- **Why and plan.** `WhyField` (4 rows, `maxLength` 280, polite counter from 240) and `IfThenPlan` (60-character "When or where" with no hint text, "I will" Select, preview only when both are set, the two source chips, one line from 768 and stacked below).
- **PFSA.** The shared `PfsaCourses` group, prefilled from `placement.pfsa`, "Not answered yet." above the boxes while absent, each change saved at once through `savePfsa`; the map's PFSA lines end with the link "Change on your goals page".
- **Build slice.** `GOALS_SOURCE_IDS` (src/placement/sourceIds.ts) puts both evidence sources in the `virtual:tnk-start` sources slice, with or without placement.
- **Profile.** `goals-filled` (synthetic text, both roles, a full plan, two PFSA courses).

## Task Commits

1. Task 1 (tracer): `7e2d9bc` feat(07-14): goals page at /goals with role selects, autosave and one toast per visit
2. Task 2: `c03f635` feat(07-14): why field, study plan checks and walker coverage for the goals page
3. Task 3: `020bfad` feat(07-14): PFSA link on the map, goals-filled profile and walker checks

Tracer gate: `npm run e2e -- -g "goals"` passed end to end before Task 2 started.

## Verification

| Check | Result |
|-------|--------|
| `npx vitest run` (whole suite) | 186 files, 3023 passed, 11 skipped |
| `npm run typecheck`, `npm run lint` | exit 0 |
| `npm run e2e -- -g "goals"` | 11 passed |
| `npm run e2e` (full walker, fixtures build, port 4174) | 217 passed, 0 failed (includes "role map" and the perf budgets) |
| `REVIEW_PORT=4175 npm run review:screens -- /goals --fixtures --widths 375,768,1440 --theme both --states "?tnk-profile=goals-filled"` | REVIEW: PASS, 0 fail, 12 warn (all card-grid on the PFSA checkbox list, see below); 320 no-overflow pass |
| `npm run build:vercel` | `bundle ok: 104 files` |
| Lesson route JS (walker perf) | 294.7 KB gzip (budget 300; was 294.0) |
| `git status --porcelain test-results` | empty |
| python | never run |

## Deviations from Plan

**1. [Rule 3 - Blocking] Task 1's commit holds the whole page**
- The page imports `IfThenPlan` and the PFSA editor, so the tracer commit could not leave them out. Tasks 2 and 3 became the tests, `WhyField` split, the map link, the profile and walker checks. No behaviour changed from the plan.

**2. [Rule 1 - Conflict in the plan] Effect instead of loader**
- The plan says the loader reads the goals row; UI-SPEC E9 (loading) says the h1 renders at once and fields are disabled until read. The page reads in an effect (same as /roles) to satisfy the stricter, explicit state.

**3. [Rule 3 - Blocking] Shared primitives extended (additive)**
- `TextInput` takes `maxLength` and `onBlur`; `Select` renders no group label for a group with an empty title (the empty choice sits first, outside "Senior roles"). `src/roles/content.ts` exports `ROLES`. No existing behaviour changed.

**4. [Rule 1 - Stale expectation] `start.test.ts` empty-build case**
- The "empty build" test asserted `sources: {}`. The goals page cites two sources whether or not placement is in the build, so the test now asserts the rest is empty and the sources are exactly `GOALS_SOURCE_IDS`. Nothing was loosened: a second test checks the slice holds both ids.

**5. Interpretation to confirm.** The stored plan needs an action, so text typed in "When or where" with no action chosen is not stored (it stays on screen until the page is left). The action may be stored with an empty "When or where". Changing the stored shape would touch 07-03's schema and fixtures, so it was left.

## Known Stubs

None.

## Deferred findings (for 07-21)

- `review:screens` warns `card-grid` on the PFSA checkbox list (9 identical 44 px rows) at every width. Same class as the 07-08 map card; a fieldset checkbox group, not a card grid.
- On /goals the PFSA fieldset legend ("Have you started any PFSA course beyond Level 1?") is styled as a Heading directly under the h2 "PFSA courses", so the two headings read at the same size. Both are specified; a smaller legend on this page would need a `PfsaCourses` prop and a UI-SPEC decision.
- Not walked as its own test: the failed-save danger line (the store write failure is not reachable from the walker; the scheduler tests cover the error path).
- The footer link "Your goals" (UI-SPEC shell footer) belongs to a later plan; today /goals is reached from the map's PFSA link and by URL.

## Threat Flags

None beyond the plan's register. T-07-31: goals text is rendered only as React text (a unit test renders `<b>` text escaped); caps 280 and 60 are in Zod and in the inputs. T-07-32: unknown role ids are dropped on read and equal roles fail Zod. T-07-33: nothing leaves the device; the walker profile holds synthetic text. T-07-SC: no npm install.

## Self-Check: PASSED

Files present: src/routes/goals/{GoalsPage,IfThenPlan,WhyField}.tsx, autosave.ts and test, model.ts, copy.ts, goals.test.tsx, src/progress/profiles/goals-filled.test.ts, tests/walker/profiles/goals-filled.json, tests/walker/goals.spec.ts. Commits 7e2d9bc, c03f635 and 020bfad are on branch gsd/phase-07-golden-lesson-track-0.
