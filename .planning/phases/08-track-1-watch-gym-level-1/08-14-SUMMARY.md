---
phase: 08-track-1-watch-gym-level-1
plan: "14"
subsystem: content-validator
tags: [activities, chapters, chapter-end, prereq-shipped, validator, track-4, watch-gym]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-10 chapters.json, its schema pair and the part page; 08-07/08-08 missions and the Watch Gym route"
provides:
  - "Per-track activities: content/tracks/<track>/activities.json read by the plugin, the rule and the track page; route enum gains /watch-gym (JSON Schema, Zod mirror, fixtures)"
  - "content/tracks/t04-watch-gym/activities.json and the Track 4 row 'Watch Gym' (Activity, one clip at a time.) to /watch-gym"
  - "Rules chapters and chapter-end (scripts/lib/content/rules/chapters.ts), loadChapters/parseChapters in context.ts, ChaptersInput in the rule context"
  - "Rule prereq-shipped beside prereq-cycle, and isStudyLesson shared by the cross-lesson rules"
  - "Invalid fixtures chapters, chapter-end, prereq-shipped; walker cases for the Track 4 page"
affects: [08-15, 08-19, 08-22, 08-26, 08-28, chapter-ship-plans]

actuals:
  tokens: 29500
  tasks: 3
  commits: 3
plan_head_before: ffd42a932a0d5b32ad98b5e4c68c2cdeea1cf423
plan_head_after: 2eba45eb38d2f150bef567e66b4dd1b7275f1f6b

tech-stack:
  added: []
  patterns:
    - "Shell activities slice keeps Track 0 as { entries, conceptOrder } and adds byTrack for other tracks, entries without their concept so no lesson id reaches the bundle"
    - "Cross-lesson rules count study lessons only: real lessons plus the lessons of an invalid-rule folder under test"
    - "Wrap-up and chapter rules read raw JSON so a problem is named by field, not as a schema failure"

key-files:
  created:
    - content/tracks/t04-watch-gym/activities.json
    - scripts/lib/content/rules/chapters.ts
    - scripts/lib/content/rules/chapters.test.ts
    - content/_fixtures/invalid/chapters/
    - content/_fixtures/invalid/chapter-end/
    - content/_fixtures/invalid/prereq-shipped/
  modified:
    - schemas/activities.schema.json
    - schemas/fixtures/activities.fixtures.json
    - src/schemas/activities.ts
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules.test.ts
    - scripts/lib/content/rules/activities.ts
    - scripts/lib/content/rules/activities.test.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/ids.ts
    - scripts/lib/content/rules/prereq.ts
    - scripts/lib/content/rules/prereq.test.ts
    - scripts/lib/content/rules/suitable.ts
    - scripts/lib/content/curriculum.test.ts
    - src/content/browse.ts
    - src/content/browse.test.ts
    - src/content/lessons.ts
    - src/mdx.d.ts
    - src/routes/tracks/TrackPage.tsx
    - src/routes/tracks/tracks.test.tsx
    - tests/walker/chapters.spec.ts

key-decisions:
  - "Track 0 keeps its slice shape; other tracks' activities travel in byTrack without the concept field, because a concept can share a lesson id (one-question-clips) and the content-leak gate would then flag it once that lesson is a draft"
  - "RuleContext.activities is a list (one input per track file); rule messages say 'Track N' from the file path, a file outside a track folder reads as Track 0 so the existing fixture is unchanged"
  - "Track 4 page shows the Watch Gym row under the part rows, or under the coming-next panel while the track has no lesson"
  - "chapter-end asks for a wrap-up only when every lesson of the chapter is shipped and every chapter concept is taught; the mission must then be shipped"
  - "source-suitable also reads the chapters file, so the unsuitable-source check of T-08-32 reuses ADR 0019 wording and rule id"
  - "prereq-shipped skips the valid test fixtures and leaves unknown prerequisites to prereq-cycle"

requirements-completed: [WG-01, T1-02]

coverage:
  - id: D1
    description: "Activities generalise to any track; /watch-gym is in the route enum of both schema files; Track 0 output unchanged"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "npx vitest run scripts/lib/content src/routes/tracks src/content schemas (activities, plugin slice, schema parity fixtures)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Track 4 page shows one Watch Gym row (Activity, one clip at a time.) that opens /watch-gym; Track 0 shows none; axe clean at 375 px"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/chapters.spec.ts (Track 4 page cases) and track-zero.spec.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "chapters and chapter-end reject a missing lesson, a concept in two lessons or chapters, an incomplete chapter list, a shippable lesson in no chapter and a bad wrap-up, with the UI-SPEC wording"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules/chapters.test.ts (30 tests) and rules.test.ts fixtures chapters, chapter-end"
        status: pass
    human_judgment: false
  - id: D4
    description: "prereq-shipped rejects a shipped or shippable lesson that waits on a lesson that is not ready"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules/prereq.test.ts and rules.test.ts fixture prereq-shipped"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 14: Activities per track, chapter rules and prereq-shipped Summary

Any track can list activities, so the Track 4 page links to the Watch Gym, and the validator now refuses a chapter with a missing concept, a duplicated concept, a bad wrap-up or an unshipped prerequisite before any chapter ships.

**Duration:** about 20 min (2026-11-30). **Tasks:** 3 (1 tracer, 2 TDD). **Files:** 39 changed.

## Accomplishments

- **Per-track activities (tracer).** `content/tracks/<track>/activities.json` is discovered for every track by the Vite plugin, the validator context and the rule. The route enum gained `/watch-gym` in the JSON Schema, the Zod mirror and the fixtures. Track 4 has one activity (`watch-gym`, concept `one-question-clips`). The shell slice keeps Track 0 as before and adds `byTrack`. `TrackPage` renders the rows after the parts, or under the coming-next panel while the track has no lesson. Line 2 reads "Activity, one clip at a time."
- **`chapters` rule.** Listed lessons exist and are Track 1 lessons; chapter ids never equal a lesson id; lesson concepts belong to their chapter; chapter concepts are Track 1 concepts; no concept is in two lessons or two chapters; every shippable or shipped Track 1 lesson sits in a chapter; once the file lists `chapterCount` chapters every Track 1 concept is in a chapter. Text that is not JSON is reported once.
- **`chapter-end` rule.** Level 1 mission that exists and shares a concept; task at most 25 words, scout prompt at most 30, 2-3 model-answer points of at most 25 words, each with registry sources; a chapter whose lessons are all shipped and whose concepts are all taught needs a wrap-up with a shipped mission. `source-suitable` now reads the chapters file too (T-08-32).
- **`prereq-shipped` rule.** A shipped lesson needs shipped prerequisites; a shippable lesson needs shippable or shipped ones.
- **Fixtures and tests.** Invalid folders `chapters`, `chapter-end`, `prereq-shipped` (the last re-hashed so the shippable lesson is otherwise valid); walker cases for the Track 4 row, its absence on Track 0, and axe at 375 px.

## Task Commits

| Task | Commit | Message |
|------|--------|---------|
| 1 | 2934141 | feat(08-14): per-track activities and the Track 4 Watch Gym row |
| 2 | 26b1094 | feat(08-14): chapters and chapter-end validator rules |
| 3 | 2eba45e | feat(08-14): prereq-shipped rule |

## Verification

- `npx vitest run scripts/lib/content src/routes/tracks schemas`: pass (793 tests after Task 1; 491 in `scripts/lib/content` after Task 3).
- `npm run e2e -- tests/walker/chapters.spec.ts tests/walker/track-zero.spec.ts`: 38 pass, and 2 more for the Track 4 axe and row cases.
- `node scripts/validate-content.ts`: 8 lessons checked, no problems. `npm run typecheck` and `npx biome check .`: clean.
- Full `npx vitest run`: 3702 pass; one failure in `src/routes.test.ts` (the known lazy-route timeout under load, deferred-items.md), which passes alone.
- `npm run build:vercel`: only the known `pitch-areas` and `pitch-markings` content-leaks; no new ids (no `one-question-clips`).
- Acceptance greps: `/watch-gym` in the schema (1), `t04-watch-gym/activities.json` present, no `t00-start-here/activities.json` in the rule (0), `chapter-end` in `rules/index.ts` (1), `loadChapters` in `context.ts` (2), `prereq-shipped` in `prereq.ts` (3).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Files outside the plan's list had to change**
- **Found during:** Task 1 and Task 2
- **Issue:** Widening the slice and the rule context broke `scripts/lib/content/curriculum.test.ts` (slice literal) and `src/content/browse.ts`, `browse.test.ts`, `lessons.ts`, `src/mdx.d.ts` (row copy and the `TrackActivity` type); `rules.test.ts` needed a `chapters` override per fixture folder; `schemas/fixtures/activities.fixtures.json` needed a valid Track 4 case; `suitable.ts` needed the chapters file for T-08-32; `ids.ts` gained `isStudyLesson`.
- **Fix:** minimal additive edits in each. **Commits:** 2934141, 26b1094, 2eba45e.

**2. [Rule 2 - Missing critical] Concept left out of the shell entries for non-Track-0 tracks**
- **Found during:** Task 1. The `concept` of the Track 4 activity equals a future lesson id, which would trip the content-leak gate once that lesson is a draft. `byTrack` entries drop it. **Commit:** 2934141.

**3. [Rule 1 - Bug] A first test edit hit the wrong assertion**
- A `isChaptersFile` expectation was flipped by mistake and restored; an `isDataFile` case now covers any track's activities file. Not a product bug.

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing-critical), 1 test slip fixed before commit. **Impact:** none on scope; all additive.

## Decisions Made

See `key-decisions` above.

## Known Stubs

None.

## Threat Flags

None. T-08-32 (unsuitable scout sources) is mitigated through `source-suitable` reading the chapters file; T-08-33 (activity routes) through the route enum in both schema files, unchanged in kind.

## Open items

- `activity concept` for `watch-gym` (`one-question-clips`) is checked against the concept map only; the intro lesson does not exist yet (a later plan).
- The Track 4 page shows the Watch Gym row under the "coming next" panel until the intro lesson ships; the panel copy is UI-SPEC text and was not changed.

## Self-Check: PASSED

- Created files exist: `content/tracks/t04-watch-gym/activities.json`, `scripts/lib/content/rules/chapters.ts`, `chapters.test.ts`, the three invalid fixture folders.
- Commits 2934141, 26b1094 and 2eba45e are ancestors of HEAD.
