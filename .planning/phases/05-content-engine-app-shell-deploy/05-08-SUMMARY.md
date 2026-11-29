---
phase: 05-content-engine-app-shell-deploy
plan: "08"
subsystem: content-validator
tags: [validator, claims, citation, data-ref, bare-number, registry, effective-date]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-03 rule contract (Issue, LessonInput.tree, RuleContext, generic fixture test); 05-06 published wyscout catalog and deny-manifest localOnlyDatasets"
provides:
  - "Optional registry field effective_date (schema, Zod mirror, fixtures, mergeSources with the all-members-agree conflict rule); src-ifab-laws-2026-27 dated 2026-07-01"
  - "scripts/lib/content/claims.ts: extractClaims(tree), stepCitationOrder(claims, aliases?), contestedSides, dataRefOf, Claim type"
  - "Rules citation, source-unlisted, rule-dates (rules/claims.ts), data-ref (rules/data.ts), bare-number and num-kind (rules/numbers.ts)"
  - "RuleContext.publishedManifests and RuleContext.localManifests, filled by loadSharedInputs"
  - "lineIn(specText, needle) exported from rules/ids.ts"
affects: [05-09, 05-10, 05-11, 05-13]

actuals:
  tokens: 20400
  tasks: 3
  commits: 3
plan_head_before: 15f2caefaffcc5006c8b2fb8f7d3352539aaa393
plan_head_after: d47d909856c0fefe3dce89716f836ae7ecccc660

tech-stack:
  added: []
  patterns:
    - "One claim list (extractClaims) read by every claim rule, the chip numbering and the verification record, so claim ids cannot disagree"
    - "File-backed facts a rule needs (dataset manifests) are read once in context.ts and passed through RuleContext; rules stay pure"
    - "Data refs resolve once per distinct ref at first use; completeness against dataRefs[] is checked per component use"

key-files:
  created:
    - scripts/lib/content/claims.ts
    - scripts/lib/content/claims.test.ts
    - scripts/lib/content/rules/claims.ts
    - scripts/lib/content/rules/claims.test.ts
    - scripts/lib/content/rules/data.ts
    - scripts/lib/content/rules/numbers.ts
    - scripts/lib/content/rules/numbers.test.ts
    - content/_fixtures/invalid/rule-dates/
    - content/_fixtures/invalid/citation/
    - content/_fixtures/invalid/source-unlisted/
    - content/_fixtures/invalid/data-ref--missing/
    - content/_fixtures/invalid/data-ref--local-only/
    - content/_fixtures/invalid/data-ref--unlisted/
    - content/_fixtures/invalid/bare-number/
    - content/_fixtures/invalid/num-kind/
  modified:
    - schemas/source.schema.json
    - schemas/fixtures/source.fixtures.json
    - src/schemas/contracts.ts
    - scripts/research/lib/registry.ts
    - scripts/research/lib/registry.test.ts
    - research/seed-sources.json
    - research/laws-of-the-game/sources.json
    - research/pitch-geometry/sources.json
    - research/SOURCE_REGISTRY.json
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/ids.ts
    - content/_fixtures/invalid/screen-words/lesson.mdx

key-decisions:
  - "effective_date is written right after as_of only when a member has it (first-seen value); a member without it counts as disagreeing, so a half-dated work shows in the merge report"
  - "The IFAB entry is also dated in research/seed-sources.json, so all three members agree and the merge reports no effective_date conflict"
  - "Data-ref resolution reads manifests through RuleContext (publishedManifests from public/data, localManifests from git-ignored data/) instead of reading files inside a rule"
  - "Local-only refs in shippable or shipped lessons report local-only before any existence check; in drafts they resolve against data/<dataset>/<version>/manifest.json"
  - "Formation lookahead accepts a sentence-ending full stop (4-4-2.) and still rejects a decimal (4-3-3.5)"
  - "bare-number and num-kind messages use straight quotes in <Num kind=\"…\"> (UI-SPEC terminal copy), so the hint can be pasted into MDX"

requirements-completed: [CONT-02, CONT-05]

coverage:
  - deliverable: "Registry effective_date, additive, 218 entries, build-registry --check green"
    human_judgment: false
    verification:
      - kind: command
        ref: "node scripts/research/build-registry.ts --check"
        status: pass
      - kind: unit
        ref: "scripts/research/lib/registry.test.ts#carries effective_date when every member agrees, right after as_of"
        status: pass
      - kind: unit
        ref: "schemas/schemas.test.ts (source fixtures regulation-with-effective-date, effective-date-not-iso)"
        status: pass
  - deliverable: "extractClaims and stepCitationOrder with deterministic claim ids"
    human_judgment: false
    verification:
      - kind: unit
        ref: "scripts/lib/content/claims.test.ts"
        status: pass
  - deliverable: "rule-dates, citation, source-unlisted, data-ref, bare-number, num-kind rules with exact fixture lines"
    human_judgment: false
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules.test.ts#invalid fixtures"
        status: pass
      - kind: unit
        ref: "scripts/lib/content/rules/claims.test.ts"
        status: pass
      - kind: unit
        ref: "scripts/lib/content/rules/numbers.test.ts"
        status: pass
      - kind: command
        ref: "node scripts/validate-content.ts"
        status: pass

duration: 13 min
completed: 2026-11-28
---

# Phase 5 Plan 08: Claim traceability rules Summary

**Registry gains `effective_date` (IFAB Laws dated 1 July 2026). One claim extractor gives deterministic claim ids. Six new validator rules (citation, source-unlisted, rule-dates, data-ref, bare-number, num-kind) stop untraceable facts, unpublished or local-only data and unsourced numbers before a lesson ships.**

## Performance

- **Duration:** about 13 min
- **Started:** 2026-11-28T17:02:34Z
- **Completed:** 2026-11-28T17:15:19Z
- **Tasks:** 3
- **Files modified:** 44 (counting fixture files one by one)

## Accomplishments

- `effective_date` is an optional `isoDate` in `schemas/source.schema.json` and in the Zod `sourceSchema`. It has a valid and an invalid fixture. `mergeSources` carries it with the same conflict rule as `as_of`. `research/SOURCE_REGISTRY.json` still holds 218 entries, and only one line changed.
- `extractClaims(tree)` lists every `<Fact>`, `<Stat>`, `<Rule>` and each `<Contested>` side in document order. Claim ids look like `{stepId}/{component}-{n}`, or `{stepId}/contested-{n}.side-{k}` for a side, which fits the verification-record regex. `stepCitationOrder` gives the per-step source order that the 05-09 chips use, and it reads aliases.
- `citation` and `source-unlisted` check `sources[]` and every claim source. Both understand aliases. `rule-dates` needs both `effective_date` and `as_of` on every `<Rule>` source.
- `data-ref` collects refs from spec `dataRefs[]`, `steps[].dataRefs`, interaction props (`scene`/`data`, at any depth), `<Stat data>` and `<Visual scene>`. It checks each ref against the catalog plus a manifest with the same version, and it blocks local-only datasets in shippable lessons. It also flags component refs that are missing from `dataRefs[]`.
- `bare-number` uses the Pattern 4 algorithm. `num-kind` holds the closed list of five kinds.
- Nine invalid fixture folders print their exact expected lines. The real tree is still clean.

## Task Commits

1. **Task 1 (tracer): effective_date, claim extractor, rule-dates**: `1a65884` (feat)
2. **Task 2: citation, source-unlisted, data-ref**: `fc3e750` (feat)
3. **Task 3: bare-number and num-kind**: `d47d909` (feat)

Tracer gate: `<verify>` was automated only and the mode was end-of-phase. I re-ran it after Task 1 (build-registry --check, vitest for schemas, research and content, and validate-content). It passed, so I moved on to Tasks 2 and 3.

## Decisions Made

See `key-decisions` in the frontmatter. The ones that matter most:
- File reads stay in `context.ts`. Rules get `publishedManifests` and `localManifests` through `RuleContext`, which is an additive change to the 05-03 contract.
- A data ref's resolution problem is reported once, at the first place the ref is used. The unlisted check runs on every component use.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] IFAB entry also dated in seed-sources.json**
- **Found during:** Task 1
- **Issue:** `src-ifab-laws-2026-27` has three members: seed, laws-of-the-game and pitch-geometry. With only the two domain files dated, the all-members-agree rule put an `effective_date` conflict (`seed=undefined`) in the merge report.
- **Fix:** Added the same `"effective_date": "2026-07-01"` to `research/seed-sources.json`. The `--report` output now shows no effective_date conflict.
- **Files modified:** research/seed-sources.json
- **Commit:** 1a65884

**2. [Rule 3 - Blocking] RuleContext extended and context.ts edited (not in files_modified)**
- **Found during:** Task 2
- **Issue:** `data-ref` has to know whether each manifest exists and what version it carries. The 05-03 contract says rules never read files.
- **Fix:** `loadSharedInputs` now reads `public/data/<dataset>/<version>/manifest.json` for each catalog dataset, and `data/<dataset>/<version>/manifest.json` for each local-only dataset. It exposes them as `publishedManifests` and `localManifests`. `lineIn` is exported from `rules/ids.ts` so the new rules can reuse it.
- **Files modified:** scripts/lib/content/context.ts, scripts/lib/content/rules/index.ts, scripts/lib/content/rules/ids.ts
- **Commit:** fc3e750

**3. [Rule 3 - Blocking] screen-words fixture lost its digits**
- **Found during:** Task 3
- **Issue:** The `screen-words` fixture padded its step with `word1` … `word52`. Under `bare-number` that would print 52 extra lines, which breaks the "only its own rule" assertion.
- **Fix:** Changed them to `filler` (the word count stays the same, so the expected line does not change).
- **Files modified:** content/_fixtures/invalid/screen-words/lesson.mdx
- **Commit:** d47d909

**4. [Rule 1 - Bug] Formation regex lookahead**
- **Found during:** Task 3
- **Issue:** The verbatim Pattern 4 lookahead `(?![\p{Nd}.])` fails on a formation that ends a sentence. In "a 3–4–2–1." the regex backtracks to "3–4–2" and reports the "1".
- **Fix:** Changed the lookahead to `(?!\p{Nd}|\.\p{Nd})`. A sentence-ending full stop is now allowed, and a decimal (`4-3-3.5`) is still rejected. A unit test covers it.
- **Files modified:** scripts/lib/content/rules/numbers.ts
- **Commit:** d47d909

**5. [Copy] Straight quotes in the `<Num kind="…">` hints**
- **Found during:** Task 3
- **Issue:** In the plan's interface block, the `bare-number` and `num-kind` messages write `kind=“…”` with curly quotes. UI-SPEC "Terminal copy" writes `kind="…"`, and curly quotes would be an invalid attribute if someone pasted the hint into MDX.
- **Fix:** Used straight quotes inside the `<Num kind="…">` code fragment. Every other quote follows the plan and UI-SPEC.
- **Commit:** d47d909

**Total deviations:** 5 (2 bugs, 2 blocking, 1 copy). **Impact:** all are small and additive. The contract changes are additive fields only.

## Issues Encountered

- A body line like `1. text` is a Markdown list marker, not text, so `bare-number` never sees that digit. This is correct behaviour, and the test uses an escaped dot to show it.

## Known Limits

- `bare-number` does not catch number words ("ten"), as Pattern 4 documents. A score such as "5-0" needs `<Fact>` or `<Stat>`. That is intended.
- In CI, where `data/` is absent, a draft lesson that cites a local-only dataset fails `data-ref` as missing. That follows the plan's design.
- A claim component with no `source` and no `data` (for example `<Fact />`) gets no claim-rule line. No message for it is specified in UI-SPEC, so it is left to 05-09 and 05-13.

## Next Phase Readiness

- 05-09 can number its chips with `stepCitationOrder` and read `effective_date` from the sources slice (`SourceSummary.effective_date` was already wired in `curriculum.ts`).
- 05-13 can compare the claim set of `verification.json` with `extractClaims`.
- When 05-13 adds the shippable gate, the `data-ref--local-only` fixture (status `shippable`) may need a verification record, or its expected lines will change.
- Next: ready for 05-09.

## Self-Check: PASSED

- Files: all files in key-files.created exist (checked with `test -e`).
- Commits: 1a65884, fc3e750 and d47d909 are ancestors of HEAD.
- Acceptance: `grep -c effective_date schemas/source.schema.json` = 1; the registry has the IFAB date once; it has 218 entries; there are 3 `data-ref--*` folders; `citation/expected.txt` and `num-kind/expected.txt` exist; `bare-number/expected.txt` contains "has no source".
- Plan verification: `build-registry --check` exit 0; `vitest run schemas scripts/research scripts/lib/content` passed 472 and skipped 11; the full `vitest run` passed 1491 and skipped 11; `validate-content` exit 0; `tsc --noEmit` exit 0; `biome ci .` clean.
