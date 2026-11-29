---
phase: 05-content-engine-app-shell-deploy
plan: "06"
subsystem: testing
tags: [content-validator, rules, lesson-loop, prerequisites, fixtures, cont-02, qa-04]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-03 rule contract (RULES, runRules, Issue, LessonInput), generic fixture test, step extraction; 05-02 lesson schema and LESSON_STAGES"
provides:
  - "rules screen-words and heading-words (60 and 8 word limits, same countWords as review step-words)"
  - "rule loop-stage (missing stage at lesson.json line 1, backwards stage at the later step)"
  - "rules unknown-ids (track, concept, role, competency, chapter consistency) and duration (5 to 12)"
  - "rule prereq-cycle (unknown prerequisite, then each cycle once at the lesson that sorts first)"
  - "rule template-unbuilt (case-study, review, capstone blocked in shippable and shipped lessons)"
  - "scripts/lib/content/graph.ts findCycles(edges), iterative DFS"
  - "nine failing fixture folders under content/_fixtures/invalid/"
affects: [05-07, 05-13, 05-16]

actuals:
  tokens: 21000
  tasks: 3
  commits: 3
plan_head_before: 2d15ffdccc0a7e93412316adcde1d6cd8ebc8d4c
plan_head_after: 67631e4e294df243107e0494c6e11e9c761fe7da

tech-stack:
  added: []
  patterns:
    - "One rule module per concern, appended to RULES in index.ts; a new failing folder under _fixtures/invalid/ needs no test edit"
    - "Cross-lesson rule caches its graph per RuleContext in a WeakMap, so the prerequisite graph is built once per run"
    - "Spec-level issues sit on the line of the offending id or key in lesson.json, else line 1"

key-files:
  created:
    - scripts/lib/content/graph.ts
    - scripts/lib/content/graph.test.ts
    - scripts/lib/content/rules/words.ts
    - scripts/lib/content/rules/loop.ts
    - scripts/lib/content/rules/ids.ts
    - scripts/lib/content/rules/ids.test.ts
    - scripts/lib/content/rules/prereq.ts
    - scripts/lib/content/rules/prereq.test.ts
    - scripts/lib/content/rules/template.ts
    - "content/_fixtures/invalid/{screen-words,heading-words,loop-stage--missing,loop-stage--backwards,duration,unknown-ids--role,unknown-ids--chapter,prereq-cycle--cycle,prereq-cycle--unknown,template-unbuilt}/"
  modified:
    - scripts/lib/content/rules/index.ts
    - scripts/validate-content.test.ts

key-decisions:
  - "findCycles reports one cycle per DFS back edge (each once, rotated to the smallest id), not every simple cycle; any cyclic graph yields at least one, which is all the validator needs and avoids exponential output"
  - "With an unknown track, unknown-ids reports only the Track line and skips the chapter check, since every concept would otherwise mismatch for the same reason"
  - "Backwards loop-stage names the deepest stage seen so far as {later}; the issue sits on the step's MDX line"
  - "Chapter mismatch and duration issues sit on the line of the chapter and durationMin keys in lesson.json"

patterns-established:
  - "Messages are verbatim from UI-SPEC Terminal copy, including curly quotes and the can’t apostrophe"

requirements-completed: []

duration: 6min
completed: 2026-11-28
---

# Phase 5 Plan 06: Lesson shape rules Summary

**Seven content-validator rules (screen-words, heading-words, loop-stage, unknown-ids, duration, prereq-cycle, template-unbuilt) with an iterative cycle finder and ten failing fixture folders.**

## Performance

- **Tasks:** 3 of 3, 3 commits
- **Verification:** `npx vitest run` 67 files pass (1419 tests), `node scripts/validate-content.ts` clean, `npx tsc --noEmit` clean, `npx biome ci .` no errors (one pre-existing info in `src/` outside this plan)

## Accomplishments

- A step over 60 visible words, a heading over 8 words, a missing or backwards Lesson Loop stage, a duration outside 5 to 12, unknown ids, a chapter that does not match its concepts, a prerequisite cycle or dangling prerequisite, and an unbuilt template on a shippable lesson each fail with the exact UI-SPEC line.
- `findCycles` walks a 50,000-long chain without recursion (T-05-24).
- `unknown-ids` resolves tracks, concepts, roles and competencies against the frozen research files, so the role report (05-16) cannot count invented roles (T-05-23, QA-04).
- Every rule has a fixture folder whose `expected.txt` is proven by the unchanged generic `rules.test.ts`.

## Task Commits

1. Task 1 (tracer): screen-words, heading-words, loop-stage and fixtures - `fd9615c`
2. Task 2: unknown-ids and duration with fixtures - `376bb4a`
3. Task 3: prereq-cycle, findCycles, template-unbuilt with fixtures - `67631e4`

Tracer gate: the slice (rule, fixture, generic test, real tree) re-ran green before the expansion tasks; no `blocking-human` gate was set.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] validate-content CLI temp-tree tests broke once unknown-ids existed**
- **Found during:** Task 3 full-suite run
- **Issue:** `scripts/validate-content.test.ts` builds temp roots with no `research/` folder, so every concept, role and competency read as unknown and two tests failed (6 problems instead of 3; exit 1 instead of 0).
- **Fix:** Added a `withResearch(root)` helper that copies `concept-map.json`, `roles.json` and `competencies.json` into the temp tree. The rule itself stays strict: a tree without the research files is a broken tree.
- **Files modified:** `scripts/validate-content.test.ts`
- **Commit:** `67631e4`

**2. [Rule 2 - Missing critical] Unit tests for rule edges the fixtures do not reach**
- **Issue:** the plan's behaviour lists (4 and 13 fail, 5 and 12 pass; self-reference; three-cycle; draft case-study passes) are not expressible as single-failure fixtures.
- **Fix:** added `ids.test.ts` and `prereq.test.ts` next to the rules.
- **Commits:** `376bb4a`, `67631e4`

Otherwise the plan ran as written. Fixture expected lines were generated from the validator after Biome reformatted the JSON (line numbers shift when arrays are compacted) and each was checked against the plan's message text and numbers (62 words, 9-word heading, "Cut 2 words").

## Known Stubs

None.

## Threat Flags

None. No new network, auth, file-access or schema surface.

## Issues Encountered

- A `python3` call in one shell command hung (Windows store stub) and was left running in the background; it changed nothing. Subsequent edits used the Edit tool.

## Self-Check: PASSED

- Files: graph.ts, graph.test.ts, rules/{words,loop,ids,prereq,template}.ts, ids.test.ts, prereq.test.ts present; ten fixture folders (screen-words, heading-words, loop-stage--missing, loop-stage--backwards, duration, unknown-ids--role, unknown-ids--chapter, prereq-cycle--cycle, prereq-cycle--unknown, template-unbuilt) each with `expected.txt`.
- Commits `fd9615c`, `376bb4a`, `67631e4` are on the branch.
