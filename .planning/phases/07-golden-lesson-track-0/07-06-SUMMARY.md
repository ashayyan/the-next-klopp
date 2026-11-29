---
phase: 07-golden-lesson-track-0
plan: "06"
subsystem: content
tags: [role-cards, role-map, content-validator, verification-record, zod, json-schema]

requires:
  - phase: 07-golden-lesson-track-0
    provides: plan 02 content-verification record, contentFileSha256, verify-content helper, placement rule pattern
provides:
  - content/roles/role-cards.json, 15 role cards (8 full senior, 7 short supporting), status draft
  - role-cards schema trio (JSON Schema, Zod mirror, parity fixtures) with SENIOR_ROLE_IDS and ROLE_GROUP_IDS
  - validator rules role-cards and role-cards-verified, with loadRoleCards / parseRoleCards and ctx.roleCards
  - verify-content kind role-cards (worksheet and record), claims roleCardsClaims
affects: [07-10, 07-12]

actuals:
  tokens: 95000
  tasks: 2
  commits: 2
plan_head_before: 92d39c98bc53c20e7ffde68927d40282811070c5
plan_head_after: 3538869fa967721f2acc4425bfca21b85a542132

tech-stack:
  added: []
  patterns:
    - "A line is { text, sources, stated } or { notStated: true }; stated:false with sources means typical, varies by club"
    - "Claim ids of a checked content file are kebab-case paths, so reportsTo reads reports-to inside a claim id"

key-files:
  created:
    - content/roles/role-cards.json
    - schemas/role-cards.schema.json
    - schemas/fixtures/role-cards.fixtures.json
    - src/schemas/roleCards.ts
    - src/schemas/roleCards.test.ts
    - scripts/lib/content/rules/role-cards.ts
    - scripts/lib/content/rules/role-cards.test.ts
    - content/_fixtures/invalid/role-cards--role-id/
    - content/_fixtures/invalid/role-cards-verified/
  modified:
    - src/schemas/contracts.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/contentClaims.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules.test.ts
    - scripts/content/verify-content.ts
    - scripts/content/verify-content.test.ts

key-decisions:
  - "Reporting lines: only sporting-director and head-coach are stated. Seven are typical (dashed): head-of-performance-analysis, head-of-data-science, head-of-recruitment and academy-director under the sporting director (source: the sporting director builds scouting, analytics and the academy link), club-ceo to the board, assistant-coach to head-coach, chief-scout to head-of-recruitment. Six are notStated: head-of-performance, set-piece-coach, loan-manager, first-team-analyst, recruitment-analyst, data-engineer."
  - "sporting-director reports to the board as a stated line whose text names the CEO-led variant, because the contested CEO question has no single source-backed target."
  - "A field with nothing to say holds [{ notStated: true }] (a lines array of one notStated line); reports: [] reads as not stated."
  - "Group assignment kept as the plan set it, including recruitment-analyst in the recruitment column although the concept map lists it only under data-roles; findings.md does not contradict it."
  - "Claim ids use reports-to (kebab) for the reportsTo field, because the content claim id pattern forbids capitals."

patterns-established:
  - "role-cards rule also keeps each card's reports list equal to the cards whose reportsTo.to points at it"

requirements-completed: [T0-04]

duration: 40min
completed: 2026-11-29
status: complete
---

# Phase 7 Plan 06: Role cards data and validator Summary

**15 role cards (8 senior with full fields, 7 short) as validated content, where every line cites registry sources and six reporting lines honestly say "not stated", plus a separate-verifier gate and a role-cards kind in the verifier helper.**

## Accomplishments

- `content/roles/role-cards.json`, status `draft`, author `gsd-executor/07-06`. Each of the 15 ids of `research/roles.json` appears once. Lines are paraphrased from `research/role-definitions/findings.md` within the word limits; all 25 source ids exist in the registry. No person or club employee is named.
- Reporting lines: 2 stated (solid), 7 typical (dashed), 6 notStated. `reports` lists are derived from the lines and checked by the validator.
- Schema trio with ajv/Zod parity (18 role-cards cases); `SENIOR_ROLE_IDS` and `ROLE_GROUP_IDS` pinned by a constants test, also checked against roles.json and concept-map.json.
- Rule `role-cards` (UI-SPEC wording): role id, senior fields, source, coverage (missing or repeated), tier, reporting target, reports list, word limits, one line for a schema break. Rule `role-cards-verified`: no record, invalid record, author as verifier, stale hash, non-Opus, wrong file, unsupported or contested claim, missing or stale claim, source or URL binding, excerpt hash.
- `verify-content --worksheet role-cards` writes 64 claims (`<roleId>/<field>/<n>`, none for notStated); `--record role-cards` writes `content/roles/verification.json` with the plan-02 refusals.

## Task Commits

1. **Task 1 (tracer):** `c66b7b3` - schema trio, loader, both rules, role-cards.json, one invalid fixture per rule id
2. **Task 2:** `3538869` - role-cards verifier kind, 22-case table test, verifier CLI tests

Tracer gate: `<verify>` (validate-content, vitest src/schemas schemas) re-run clean after Task 1, then expansion.

## Verification

- `node scripts/validate-content.ts`: no problems. `npx vitest run scripts/lib/content scripts/content src/schemas schemas`: 563 passed. Full `npx vitest run`: 173 files, 2914 passed, 11 skipped (no flake seen).
- `npm run typecheck` and `npm run lint`: clean. `node scripts/content/verify-content.ts --worksheet role-cards`: exit 0, 64 claims. 2 `role-cards` fixture folders. No python ran. No bundle code touched (shell and lesson-route budgets unchanged).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Both fixtures and both rules landed in Task 1**
- **Issue:** the generic fixture test fails while a rule id has no fixture folder, so the `role-cards-verified` rule and its fixture could not wait for Task 2 (same as 07-02).
- **Commit:** c66b7b3

**2. [Rule 1 - Bug] Claim id for `reportsTo` was not a valid claim id**
- **Found during:** Task 2 (record CLI exit 2 on the verdicts shape)
- **Issue:** `contentClaimId` allows only kebab-case segments, so `sporting-director/reportsTo/1` was rejected.
- **Fix:** the field reads `reports-to` inside claim ids (`ROLE_CARD_CLAIM_FIELD_IDS`); JSON field names unchanged.
- **Commit:** 3538869

**3. [Rule 2 - Missing critical] `reports` consistency case added to `role-cards`**
- The plan says `reports` lists the cards whose `reportsTo.to` is this role, but gave no rule to keep it true. Two messages (extra entry, missing entry) added, with table rows.

**4. Notes**
- `reportsTo` is allowed to be `notStated` (6 roles), so 07-12 must place those nodes itself (suggested: directly under their group column head, no line drawn).
- A `contested` verdict on a plain line prints two lines (contested plus the lesson-binding "not a Contested side" line), as for lessons; the table row asserts both.
- An empty `sources` list is a schema break (one line), as in 07-02; an unknown registry id prints the UI-SPEC "has no source" line.
- Tier case is one added message not in UI-SPEC copy, worded in its style.

**Total deviations:** 3 (1 Rule 3, 1 Rule 1, 1 Rule 2). **Impact:** none on scope.

## Open for the 07-10 verifier (not blockers)

- Typical lines rest on a pattern, not a stated line: the four "sits under the sporting director" lines cite `src-jobsinfootball-sporting-director-role` (SD builds scouting, analytics, video) and, for the academy, `src-pl-sporting-directors-explained` (aligns academy and first team). If the verifier finds this too weak, set the line to `notStated`.
- `academy-director` rests on one women's academy manager ad; men's reporting is unevidenced. `chief-scout` rests on no ad (purpose says so, `stated: false`).
- `findings.md` open questions: no men's Premier League Academy Director, chief scout or head of data science ad was read.
- Source hosts that block plain fetches (see 07-02) may again need the verifier's own read.

## Known Stubs

None. Status stays `draft`; 07-10 verifies and ships it, and the Role Map (07-12) must not read a draft file in study or Vercel builds.

## Threat Flags

None. The helper writes only `test-results/verify/` (git-ignored) and the record; no copied job-ad text, lines are paraphrases.

## Self-Check: PASSED

All created files exist; commits c66b7b3 and 3538869 are on the branch.
