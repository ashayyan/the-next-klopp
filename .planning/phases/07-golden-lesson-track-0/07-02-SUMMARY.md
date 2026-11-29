---
phase: 07-golden-lesson-track-0
plan: "02"
subsystem: content
tags: [placement, content-validator, verification-record, pfsa, zod, json-schema]

requires:
  - phase: 05-lesson-engine
    provides: validator rule contract, verification record pattern, shippable gate, glossary loader pattern
  - phase: 07-golden-lesson-track-0
    provides: plan 01 draft golden lesson and the pitch-dimensions concept it teaches
provides:
  - content/placement/placement.json, 24 single-response items in 4 parts plus the PFSA course list (status draft)
  - placement schema trio (JSON Schema, Zod mirror, parity fixtures) and loadPlacement / parsePlacement
  - validator rules placement-items, placement-concepts, placement-verified with one invalid fixture per rule id
  - content-verification record schema, contentFileSha256 and the verify-content helper (worksheet and record)
  - registry source src-pfsa-course-list
affects: [07-05, 07-06, 07-08, 07-09]

actuals:
  tokens: 69000
  tasks: 3
  commits: 3
plan_head_before: 53d488528899cca07e20da7a98fd82d15df92cc5
plan_head_after: 748774eaa317727acbb24dd2dc80f64a62bb61b7

tech-stack:
  added: []
  patterns:
    - "A checked content file carries a record beside it; the hash ignores status so shipping does not stale the record"
    - "Rules that read one content file run once (runOnce) and skip a case another rule already reports"
    - "Table-driven rule test: clone a valid fixture file, break one thing, assert the exact printed lines"

key-files:
  created:
    - content/placement/placement.json
    - schemas/placement.schema.json
    - schemas/fixtures/placement.fixtures.json
    - src/schemas/placement.ts
    - schemas/content-verification.schema.json
    - schemas/fixtures/content-verification.fixtures.json
    - src/schemas/contentVerification.ts
    - scripts/lib/content/rules/placement.ts
    - scripts/lib/content/rules/placement.test.ts
    - scripts/lib/content/contentHash.ts
    - scripts/lib/content/contentHash.test.ts
    - scripts/lib/content/contentClaims.ts
    - scripts/content/verify-content.ts
    - scripts/content/verify-content.test.ts
    - content/_fixtures/invalid/placement-items--count/
    - content/_fixtures/invalid/placement-concepts/
    - content/_fixtures/invalid/placement-verified/
  modified:
    - src/schemas/contracts.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules.test.ts
    - research/jit-seed-sources.json
    - research/SOURCE_REGISTRY.json

key-decisions:
  - "Placement exact counts are validator rules, not schema bounds, so the terminal copy explains them."
  - "contentFileSha256 hashes the file minus status with the tag tnk-content-v1; the verifier helper requires an Opus model for every checked content file."
  - "placement-verified also checks source and URL binding and registry excerpt hashes on the record, reusing the lesson binding function."
  - "Two extra placement-items cases beyond the plan list: pitch items (at most one, only in the-game and space-and-phases, 2 to 4 in all) and answer-position spread (at most 10 per position), because both are must_haves."
  - "Half-space tap zone is y 13.84 to 24.84 m, the overlap of the equal-fifths and penalty-area lane conventions, so a tap inside is right under either."

patterns-established:
  - "verify-content EXTRACTORS table: 07-06 adds role-cards with one entry; claim ids are item ids or roleId/field/n"
  - "A fixture folder may hold its own placement.json (and verification.json); without one the fixture test passes no placement file"

requirements-completed: [T0-02]

duration: 25min
completed: 2026-11-29
status: complete
---

# Phase 7 Plan 02: Placement content and verifier tooling Summary

**24 placement items as validated content (4 parts, 12 concepts, 2 pitch items, answers spread over 3 positions), a separate-verifier record format with an Opus-only helper, and a PFSA course list of 8 names citing a new registry source.**

## Performance

- **Duration:** about 25 min
- **Tasks:** 3 (tracer, TDD helper, rules and fixtures)
- **Files:** 32 changed across 3 commits

## Accomplishments

- `content/placement/placement.json`: status `draft`, author `gsd-executor/07-02`. Parts the-game, space-and-phases, watching-and-analysis, scouting-and-data, each with 6 items on 3 concepts with 2 items each (the 12 slate concepts). 22 choice items with exactly 3 options and 2 tap-pitch items (offside position zone, half-space zone). Correct options sit 7, 8 and 7 times in positions 1, 2 and 3. Every item cites registry ids; copy passes the placement banned-phrase list.
- Schema trio with ajv/Zod parity (placement and content-verification suites in `npm run validate:schemas`).
- Rules `placement-items` (count, options, concept, source, words, pitch items, key spread, PFSA source, schema break reported once), `placement-concepts`, `placement-verified`, in the 07-UI-SPEC terminal wording.
- `verify-content --worksheet placement` lists 25 claims (24 items plus `pfsa/courses`); `--record` refuses author-as-verifier, non-Opus, wrong claim set, source or URL mismatch, contested verdicts, over-long or licence-forbidden excerpts and excerptId hash mismatch.
- PFSA list: the seven D-26 courses plus "Analysis and Recruitment In Women's Football" (flagged deviation, RESEARCH Open Question 3, confirmed on the live page). Names and later track only: t21-scouting-1, t13-performance-analysis, t15-football-data (all exist in `src/content/tracks.ts`).

## Task Commits

1. **Task 1 (tracer):** `c59b585` - schema trio, loader, placement-items, registry source, placement.json, count fixture
2. **Task 2:** `56561b0` - content-verification schema, content hash, verify-content helper
3. **Task 3:** `748774e` - placement-concepts and placement-verified, two more fixtures, 26-row case table

Tracer gate: `<verify>` (validate, validate:schemas, registry check) re-run clean, then expansion.

## Verification

- `node scripts/validate-content.ts`: no problems. `npm run validate:schemas`: 166 passed. `npx vitest run scripts/lib/content scripts/content schemas`: 489 passed.
- `npm run research:check`: 241 passed. `node scripts/research/build-registry.ts --check`: up to date (219 entries).
- `npm run typecheck` and `npm run lint`: clean. No python ran.
- Acceptance: worksheet exits 0 with 25 claims; `--record placement` with no arguments exits 2; 3 `placement-` fixture folders.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `placement-items--count` fixture and rules.test.ts change moved into Task 1**
- **Found during:** Task 1 (the generic test `has a folder for every rule` fails once a rule id exists without a fixture)
- **Fix:** added the count fixture and the per-folder placement loading in Task 1; Task 3 adds the other two.
- **Commit:** c59b585

**2. [Rule 2 - Missing critical] Pitch-item and key-spread cases added to `placement-items`**
- **Issue:** two must_have truths (2 to 4 pitch items, only in parts 1 and 2; no answer position over 10) had no rule behind them.
- **Fix:** two more cases with their own wording and table rows (not in UI-SPEC copy, so worded to match its style).
- **Commit:** c59b585, 748774e

**3. [Rule 3 - Blocking] Shared claim extractor `scripts/lib/content/contentClaims.ts`**
- **Issue:** the validator and the helper must agree on the claim set; not in `files_modified`.
- **Fix:** one small shared module (`placementClaims`, `PFSA_CLAIM_ID`, `asLessonClaim`).
- **Commit:** 56561b0

**4. [Rule 3 - Blocking] Registry regenerated file needed biome formatting**
- **Fix:** `biome format` on SOURCE_REGISTRY.json; the diff is the one added entry. `gaps.json` needed no change.

**5. Empty-source-list case prints the schema-break line**
- `sources` has `min(1)` in the schema, so an empty list is rejected before the rule runs; the table row asserts that single line. A non-empty list with an unknown id prints the UI-SPEC "has no source" line.

**Total deviations:** 5 (2 Rule 3 structure, 1 Rule 2, 2 notes). **Impact:** none on scope; the plan's artifacts all exist.

## Open for the 07-09 verifier (not blockers)

- Weakly sourced items: `half-space-where` and `half-space-tap` cite `src-spielverlagerung` (unverified, home page) and `src-coaches-voice` (home page); the concept map lists no better source. The zone convention (lane edges) is the author's. If the verifier cannot find the claim, retarget or replace those two items.
- `hot-debrief` and `post-match-work` cite a rugby source (`src-worldrugby-postmatch-analysis`, sport-neutral workflow); `dossier-job` cites a 2021 job ad and `dossier-contents` a US college analyst.
- `src-pfsa-course-list` licence fields are `unknown`; the verifier reads the page before the file ships. The course page shows the eight names as of 2026-11-29.
- `src-theanalyst-what-is-xg` returned 403 to a plain fetch; the two xG items rest on the verifier's read.
- Registry excerpts exist only for IFAB, the Handbook, offside and the StatsBomb spec; other claims are verified from the live page.

## Known Stubs

None. The status stays `draft`, so `placement.json` is not a stub, and 07-05 keeps a draft file out of the study and Vercel builds.

## Threat Flags

None. The helper writes only `test-results/verify/` (git-ignored) and the record; fetched PFSA text was read as data, and only names entered the repo.

## Self-Check: PASSED

All 17 listed created files exist; commits c59b585, 56561b0 and 748774e are on the branch.
