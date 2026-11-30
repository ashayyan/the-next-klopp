---
phase: 07-golden-lesson-track-0
plan: "15"
subsystem: app-tour
tags: [app-tour, track-0, practice-copy, quiz-review-flag, shippable-gate, mdx, interaction, oracle]

requires:
  - phase: 07-golden-lesson-track-0
    provides: the Lesson Loop runtime and registry pattern (05), RecapCard and the short session (06), SizeStill and Visual region pattern (07-04), the golden lesson and playbook (07-11, 07-13)
provides:
  - additive quiz field review: false (both schemas, fixtures), no FSRS card for an opted-out lock-in answer
  - reviewQuestions beside lockInQuestions, used by the progress ring, track rows and progress blocks
  - the review-free lesson-complete line
  - the app-meta exemption in the shippable roles check (concept map decides)
  - app-replica interaction (frame, task), replicas.tsx practice copies, oracle
  - ReplicaFrame MDX frame for static screens, validator rule with closed values
  - the draft Track 0 lesson how-the-app-works
affects: [07-16, 07-18, 07-19, 07-20, 07-21]

actuals:
  tokens: 20500
  tasks: 3
  commits: 3
plan_head_before: e9d2b14bbfe572d5e3ae9ebd4574a7ddda55b63c
plan_head_after: 04a31bfcad4207db6ca2c764a6b9a1ba378c6431

tech-stack:
  added: []
  patterns:
    - "A practice copy is real components in a demo state from props, with non-live parts wrapped in inert siblings (never an inert ancestor), so exactly one control stays focusable"
    - "Callout balloons sit in the flow beside their control, never over it; the numbered list (ol data-callouts) sits under the frame"
    - "Closed attribute values live in one pure frames.ts read by the Zod schema, the validator and the components"

key-files:
  created:
    - src/interactions/app-replica/frames.ts
    - src/interactions/app-replica/replicas.tsx
    - src/interactions/app-replica/replicas.test.tsx
    - src/interactions/app-replica/AppReplica.tsx
    - src/content/mdx/ReplicaFrame.tsx
    - src/content/mdx/ReplicaFrame.test.tsx
    - src/content/lockIn.test.ts
    - src/content/runtime/reviewLine.test.ts
    - tests/oracles/app-replica.ts
    - content/tracks/t00-start-here/part-a/how-the-app-works/lesson.json
    - content/tracks/t00-start-here/part-a/how-the-app-works/lesson.mdx
    - content/_fixtures/invalid/unknown-component--replica-frame/
    - content/_fixtures/invalid/unknown-component--replica-callouts/
  modified:
    - schemas/lesson.schema.json
    - src/schemas/lesson.ts
    - schemas/fixtures/lesson.fixtures.json
    - src/progress/answers.ts
    - src/progress/answers.test.ts
    - src/content/lockIn.ts
    - src/progress/mastery.ts
    - src/routes/progress/blocks.ts
    - src/routes/tracks/rowProgress.tsx
    - src/content/runtime/LessonComplete.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/ui/lesson/ConfusionButton.tsx
    - scripts/lib/content/rules/shippable.ts
    - scripts/lib/content/rules/shippable.test.ts
    - scripts/lib/content/curriculum.ts
    - scripts/lib/content/rules/safety.ts
    - src/interactions/schemas.ts
    - src/interactions/registry.ts
    - tests/oracles/index.ts
    - src/content/mdx/components.tsx
    - content/lesson-manifest.json
    - content/_fixtures/invalid/unknown-component/expected.txt

key-decisions:
  - "The practice bar is a small own strip (wordmark plus the real ConfusionButton), not the real ShellBar: two [data-shell-bar] headers on a lesson page would break the walker's strict locators in lesson-runtime.spec."
  - "ConfusionButton gained two optional props, helperText and onOpenChange (additive). The practice popover is the real component with no onSave, so it can never write; helperText swaps in the not-saved line."
  - "The home copy puts the lesson-bar confusion strip last so callouts 1, 2, 3 read top to bottom; callout 3 points at it."
  - "ReplicaFrame has a second closed attribute callouts (on, off): the see screen shows the same home copy without the balloons the hook already explained."
  - "app-replica props refuse a mismatched task and frame (tap-short-session needs home, open-confusion needs app-bar)."
  - "The app-meta exemption is decided by the concept map: every concept of the lesson must be listed with empty roles and competencies; a concept the map does not list keeps the check."

requirements-completed: [T0-01]

coverage:
  - id: D1
    description: "A quiz item with review: false never creates an FSRS card; the same answer to an item without the field still does; both validators agree on the field"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "src/progress/answers.test.ts#a lock-in answer to an item with review false writes an attempt and no card (D-13)"
        status: pass
      - kind: unit
        ref: "schemas/schemas.test.ts (quiz-item-interaction-step-and-shipped-at valid, quiz-item-review-not-boolean invalid)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Progress ring, track rows and progress blocks count reviewQuestions; the validator keeps lockInQuestions; lesson complete reads the review-free line"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "src/content/lockIn.test.ts, src/content/runtime/reviewLine.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "An app-meta lesson passes the roles check; a football lesson, a mixed lesson and an unlisted concept still fail it"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules/shippable.test.ts#app-meta exemption from the roles check"
        status: pass
    human_judgment: false
  - id: D4
    description: "Practice copies: Surface panel at most 400 px, first line the practice line, no data-primary, quiet buttons, at most 3 callouts with the list under, inert except the one live control, nothing reaches the progress store"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "src/interactions/app-replica/replicas.test.tsx, src/content/mdx/ReplicaFrame.test.tsx"
        status: pass
      - kind: e2e
        ref: "tests/oracles/app-replica.ts (walked in 07-19 once the lesson is shippable; drafts are not walked, D-07)"
        status: not_run
    human_judgment: false
  - id: D5
    description: "The tour lesson validates as a draft; ReplicaFrame values are closed (unknown frame and unknown callouts mode are unknown-component problems)"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules.test.ts (unknown-component--replica-frame, unknown-component--replica-callouts)"
        status: pass
      - kind: automated_ui
        ref: "node scripts/validate-content.ts (5 lessons, no problems)"
        status: pass
    human_judgment: false

duration: about 1 h 15 min
completed: 2026-11-30
status: complete
---

# Phase 7 Plan 15: App tour Summary

**The app tour exists as the draft Track 0 lesson `how-the-app-works`: it teaches the home screen, the short session, the welcome-back recap and "I'm confused here" on inert practice copies of the real components, and its two lock-in questions carry `review: false` so they never become review cards.**

## Accomplishments

- **Review flag (D-13).** Optional boolean `review` on choice items in the Zod and JSON schemas, a valid and an invalid dual-validator fixture, the card guard `item.review !== false` in `recordAnswer`, `reviewQuestions` (rings, track rows, progress blocks) beside `lockInQuestions` (validator), and the lesson-complete line "These questions stay in this lesson; they don’t join your reviews." when every lock-in item opts out.
- **Practice copies.** `HomeReplica`, `ShortSessionReplica`, `RecapReplica` (the real `RecapCard`), `AppBarReplica` (the real `ConfusionButton`). Each is a Surface panel at most 400 px wide whose first line is the practice line; every button is quiet, no `data-primary`; non-live parts sit in `inert` wrappers; callout balloons are 20 px circles beside their control; the `ol data-callouts` list sits under the frame.
- **`app-replica` interaction.** Pure Zod props `{frame, task}` (task and frame must match), lazy component, `fallback: "same"`, oracle: `tap-short-session` swaps the home copy for the short-session start screen, `open-confusion` opens the practice popover (Phase 6 field, "Practice copy: this note is not saved.", nothing written).
- **`ReplicaFrame`.** Static copies for the hook, see and reveal screens; closed `frame` and `callouts` values enforced by the validator and the component.
- **Shippable gate.** `needsRoles`: the roles and competencies check is skipped only when every concept of the lesson is in the concept map with empty roles and competencies. The tour carries no roles or competencies, so the role-coverage report is not inflated.
- **Lesson.** `how-the-app-works`, draft, concept template, effort low, durationMin 5, nine steps in Lesson Loop order, UI-SPEC copy, every digit in `<Num>`, `sources: []`.

## Task Commits

1. Task 1 (tracer): `0bc4e60` feat(07-15): quiz review flag, app-replica practice copies and the draft app tour lesson
2. Task 2: `c4b92d8` feat(07-15): reviewQuestions for the progress views and the app-meta shippable exemption
3. Task 3: `04a31bf` feat(07-15): ReplicaFrame for the tour's static screens and the finished app tour copy

Tracer gate: the Task 1 verify (vitest on the listed paths, `validate-content`) passed again before Task 2 started; the draft is not walked (D-07).

## Verification

| Check | Result |
|-------|--------|
| `npx vitest run` (whole suite) | 190 files, 3056 passed, 11 skipped |
| `node scripts/validate-content.ts` | 5 lessons checked, no problems |
| `npm run typecheck`, `npm run lint` | exit 0 |
| `npm run e2e` (fixtures build, walker port 4174) | 217 passed, 0 failed |
| `npm run build:vercel` | `bundle ok: 108 files` (was 104: AppReplica, replicas and RecapCard lazy chunks, plus two more) |
| Lesson route JS (walker perf) | 297.6 KB gzip (budget 300; was 294.7) |
| `git status --porcelain test-results` | empty |
| python | never run |

## Deviations from Plan

**1. [Rule 3 - Blocking] ReplicaFrame lines held back from Task 1's commit.** The plan lets the hook, see and reveal screens be text-only until Task 3. The Task 1 commit therefore carries a text-only `lesson.mdx`, and Task 3 restores the finished one. No behaviour differs from the plan.

**2. [Rule 3 - Blocking] Own practice bar instead of the real `ShellBar`.** `ShellBar` renders `[data-shell-bar]`; a second one on a lesson page breaks the strict locators in `tests/walker/lesson-runtime.spec.ts`. The copy uses the real `ConfusionButton` inside a small own strip.

**3. [Rule 3 - Blocking] `ConfusionButton` gets `helperText` and `onOpenChange` (additive).** The plan needs the "Practice copy: this note is not saved." line in the real popover and the step needs to know when it opens. Existing callers are unchanged.

**4. [Rule 1 - Stale expectation] `unknown-component/expected.txt`.** The message lists the lesson components, so it now names `ReplicaFrame` (the same edit 07-04 made for `SizeStill`). Two new invalid fixtures cover an unknown frame and an unknown callouts mode.

**5. Additions beyond the plan text.** `ReplicaFrame callouts="on|off"`; a refine on `appReplicaProps` that refuses a task with the wrong frame; `allLockInReviewFree` helper.

## Known Stubs

None.

## Issues for later plans

- **Lesson-route JS is at 297.6 KB gzip of 300.** The walker (fixtures) build includes the draft tour spec, which accounts for most of the +2.9 KB; once 07-19 ships the lesson the study build carries it too. About 2.4 KB is left for 07-16 to 07-20 on that route. A later plan may need to trim or lazy-load.
- Walker coverage of the tour (oracle, two lock-in items, no new feedback row from the practice popover, 320 px overflow, axe) belongs to 07-19, when the lesson becomes shippable. The unit tests cover static markup only: this repo has no DOM test library, so the press-to-swap and press-to-open paths are proved by the oracle in a real browser then.
- 07-18's home context line for this lesson should read "About 5 min." (durationMin 5, UI-SPEC says "About 4 min", the validator floor wins).
- The tour needs a fresh verifier (`status: shippable`) and `verification.json`; with `sources: []` there are no claims to check, so the verifier judges the props and quiz text.

## Threat Flags

None beyond the register. T-07-34: replicas import no store (a unit test reads the import lines and checks `getProgressStore` is never called), the practice popover has no `onSave`, and only one control per copy is outside an `inert` wrapper. T-07-35: the exemption needs every concept app-meta in the map; mixed, football and unlisted cases are tested. T-07-36: `frame` and `callouts` are closed lists checked by the validator and again by the component. T-07-SC: no npm install.

## Self-Check: PASSED

Files present: src/interactions/app-replica/{frames.ts,replicas.tsx,replicas.test.tsx,AppReplica.tsx}, src/content/mdx/{ReplicaFrame.tsx,ReplicaFrame.test.tsx}, src/content/lockIn.test.ts, src/content/runtime/reviewLine.test.ts, tests/oracles/app-replica.ts, content/tracks/t00-start-here/part-a/how-the-app-works/{lesson.json,lesson.mdx}. Commits 0bc4e60, c4b92d8 and 04a31bf are on branch gsd/phase-07-golden-lesson-track-0.
