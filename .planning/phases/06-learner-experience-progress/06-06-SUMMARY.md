---
phase: 06-learner-experience-progress
plan: 06
subsystem: content
tags: [lesson-spec, zod, json-schema, quiz, validator, lock-in, manifest, walker]

requires:
  - phase: 05-lesson-runtime
    provides: lesson spec v1, content validator rules, lesson manifest, walker
  - phase: 06-learner-experience-progress
    provides: glossary and backup plans (06-03, 06-05) that left the fixtures and manifest in their current shape
provides:
  - quiz items as a union of choice, tap-pitch and arrange-shape with answer keys in canonical metres
  - scenePhaseSchema and optional skills[] tags (additive, no defaults, content hashes unchanged)
  - JSON Schema parity and dual-validator fixtures for the new item types
  - manifest quiz entries with type and the pitch answer key for the walker
  - quiz-ref item-type check and pitch geometry checks inside quiz-item
  - lock-in-count rule (2 to 4 lock-in questions for review, shippable and shipped lessons) on the shared lockInQuestions helper
affects: [06-08, 06-09, 06-10, 06-14]

actuals:
  tokens: 36000
  tasks: 3
  commits: 4
plan_head_before: 7c3ac65
plan_head_after: 80d22ccf8d14b140f93a3865c5e9ac1066dc9409

tech-stack:
  added: []
  patterns:
    - "Spec rules JSON Schema cannot state (targets match players, shape lines name players, phases rise by fromEvent, item type matches interaction) live in the validator, not in a Zod refine, so the two validators keep agreeing"
    - "lockInQuestions(spec) in src/content/lockIn.ts is the one definition of a lock-in question, shared by validator and app"

key-files:
  created:
    - src/content/lockIn.ts
    - scripts/lib/content/rules/lock-in.ts
    - scripts/lib/content/rules/lock-in.test.ts
    - content/_fixtures/invalid/lock-in-count/
  modified:
    - src/schemas/lesson.ts
    - schemas/lesson.schema.json
    - schemas/fixtures/lesson.fixtures.json
    - scripts/lib/content/manifest.ts
    - scripts/lib/content/rules/interactions.ts
    - scripts/lib/content/rules/interactions.test.ts
    - scripts/lib/content/rules/index.ts
    - src/interactions/quiz-choice/QuizChoice.tsx
    - tests/walker/manifest.ts
    - tests/walker/passes.ts
    - content/lesson-manifest.json
    - content/_fixtures/fx-pitch-tools/
    - content/_fixtures/invalid/ (twelve ready-status folders)

key-decisions:
  - "Targets-equal-players, shapeLines-name-players, phases-rise-by-fromEvent and item-type-matches-interaction are validator rules, not Zod refines: JSON Schema cannot express them and the dual-validator harness requires both to give one verdict"
  - "lockInQuestions counts only item ids that exist in quiz[]; a dangling id is quiz-ref's to report, so rings and review cards never count a ghost"
  - "An interaction not registered yet (tap-pitch, arrange-shape until 06-08 and 06-09) is read raw for its itemId so quiz-ref can already check the type"

patterns-established:
  - "Manifest quiz entries are a discriminated union on type: choice keeps answer and answerLabel, pitch items carry the full parsed item"
  - "A new ready-status rule migrates the existing ready-status invalid fixtures in the same plan, recomputing contentSha256 with the repo's own function"

requirements-completed: [LRN-01, LRN-05, PROG-06]

status: complete
---

# Phase 6 Plan 06: Pitch quiz items, skills and the lock-in gate Summary

**Lesson spec v1 now takes tap-pitch and arrange-shape quiz items with metre answer keys and skill tags, and `npm run validate` refuses a ready lesson whose lock-in asks fewer than 2 or more than 4 questions.**

## Performance

- **Tasks:** 3 (tracer, fixture migration, TDD rule)
- **Commits:** 4 (the TDD RED test commit is separate)
- **Files:** about 60 changed, most of them the twelve migrated invalid fixtures

## Accomplishments

- `quizItemSchema` is a discriminated union on `type`. `tap-pitch` carries a point (tolerance 1 to 20 m, runtime default 5) or zone answer, optional named zones, scene ref, `atEvent`, phases and skills. `arrange-shape` carries 3 to 11 players, matching targets, optional tolerance, shape lines, scene, phases and skills. All geometry is bounded to the 105 by 68 m pitch.
- JSON Schema mirror (`$defs` `choiceItem`, `tapPitchItem`, `arrangeShapeItem`, `scenePhase`, `skills`) with three valid and three invalid fixtures; `npm run validate:schemas` passes 135 cases.
- New fields are optional with no `.default()`: fx-a-goal-in-ten-actions is not edited and its record stays valid.
- `quiz-ref` now names an item of the wrong type ("... but quiz-choice needs a choice item. Fix the item type or the interaction."), and `quiz-item` checks pitch geometry (target count, unique player and zone ids, shape lines, phase order). Word limits apply to every item type.
- Manifest quiz entries carry `type`; pitch entries carry `answer` of `point`, `zone` or `shape` plus the full parsed item. The walker reads choice keys only in `quizKeys`.
- `lock-in-count` rule on `src/content/lockIn.ts`, with the UI-SPEC terminal line and an invalid fixture. `fx-pitch-tools` gained `lock-in-width`; twelve ready-status invalid fixtures gained two lock-in questions each and kept their own-rule-only output.

## Task Commits

1. Task 1 tracer, pitch quiz items reach the walker manifest: `5c6971f`
2. Task 2 two lock-in questions on fx-pitch-tools and the invalid fixtures: `b8545c5`
3. Task 3 RED, failing lock-in-count cases: `d3a06f5`
4. Task 3 GREEN, rule and helper: `80d22cc`

## Verification

- `npm run validate:schemas`: 135 passed. `npm run validate`: 2 lessons checked, no problems.
- `npx vitest run` (full): 117 files, 2117 passed, 11 skipped. `npm run typecheck` clean.
- `npm run e2e` (walker, port 4174): 43 passed, both fixtures through pointer, reduced-motion and keyboard passes at 375, 768 and 1440.
- `npm run lint`: one pre-existing error in `src/ui/Dialog.tsx` (see deferred-items.md); nothing in files this plan touched.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Equal-length and reference checks moved from Zod refine to the validator**
- **Found during:** Task 1
- **Issue:** the plan asked for Zod refines (targets length equals players length, shapeLines name existing players) and an invalid fixture for the mismatch. JSON Schema cannot express either, so a refine would make Zod reject what ajv accepts and break the SETUP-07 dual-validator agreement.
- **Fix:** both checks, plus phase ordering, live in `quiz-item` (`pitchItemIssues`) with unit cases. The invalid schema fixture uses a target count outside 3 to 11, which both validators reject at `/quiz/0/targets`. The schema `$comment` lists the validator-only rules.
- **Files modified:** scripts/lib/content/rules/interactions.ts, schemas/fixtures/lesson.fixtures.json
- **Commit:** 5c6971f

**2. [Rule 3 - Blocking] Manifest formatting**
- `content/lesson-manifest.json` is checked by Biome, so it is formatted after `--write`; `manifestMatches` compares parsed JSON, so this is safe.

## Known Stubs

None. `tap-pitch` and `arrange-shape` are spec and validator support only; the interactions are registered in 06-08 and 06-09, and no lesson uses a pitch item yet.

## Threat Flags

None. T-06-14 is mitigated by strict bounds in Zod and JSON Schema plus the validator's type match; T-06-15 by additive-only fields (fx-a-goal-in-ten-actions unchanged, `npm run validate` clean).

## Open Items

- `src/ui/Dialog.tsx:73` Biome `noUselessTernary` fails `npm run lint` at HEAD from an earlier plan; recorded in deferred-items.md, not fixed here.
- The fixture conformance case will pick up `fx-pitch-answers` (06-08) automatically.

## Self-Check: PASSED

- Files found: src/content/lockIn.ts, scripts/lib/content/rules/lock-in.ts, scripts/lib/content/rules/lock-in.test.ts, content/_fixtures/invalid/lock-in-count/expected.txt.
- Commits found: 5c6971f, b8545c5, d3a06f5, 80d22cc.
