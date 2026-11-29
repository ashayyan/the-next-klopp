---
phase: 06-learner-experience-progress
plan: 05
subsystem: ui
tags: [glossary, mdx, validator, zod, json-schema, base-ui-popover, walker]

requires:
  - phase: 05-lesson-runtime
    provides: virtual:tnk-lessons build module, content validator rules, SourceChip registry slice, walker
provides:
  - content/glossary.json (schema v1, three seed entries) with a JSON Schema and a Zod mirror in contractSchemas
  - glossary slice of virtual:tnk-lessons holding only terms an included lesson marks
  - "<Term id> lesson component rendering GlossaryTerm with definition, visual and source lines"
  - validator rules glossary-term, glossary-definition, glossary-sources with four invalid fixtures
  - walker glossary spec (open, Escape focus return, outside click, order, no-visual, 320 px fit, axe)
affects: [06-02, 06-08, phase-07-concept-map]

actuals:
  tokens: 12200
  tasks: 3
  commits: 3
plan_head_before: 954fc83630579efeb0cea246e498de1a671582a5
plan_head_after: 62cc069a8867a6cda847cbf94399d07125e3d483

tech-stack:
  added: []
  patterns:
    - "Glossary ids are frozen after this phase (D-13, additive only); lessons never hold definition text"
    - "Glossary-wide validator rules run once (runOnce) against an optional per-folder glossary.json in rules.test.ts"
    - "A card never links to another lesson; the concept field is kept for the Phase 7 concept map"

key-files:
  created:
    - content/glossary.json
    - src/schemas/glossary.ts
    - schemas/glossary.schema.json
    - schemas/fixtures/glossary.fixtures.json
    - src/content/mdx/Term.tsx
    - scripts/lib/content/rules/glossary.ts
    - content/_fixtures/invalid/glossary-term/
    - content/_fixtures/invalid/glossary-term--density/
    - content/_fixtures/invalid/glossary-definition/
    - content/_fixtures/invalid/glossary-sources/
    - tests/walker/glossary.spec.ts
  modified:
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/safety.ts
    - scripts/lib/bundle.ts
    - src/schemas/contracts.ts
    - src/mdx.d.ts
    - src/content/lessons.ts
    - src/content/mdx/components.tsx
    - src/content/mdx/SceneStill.tsx
    - src/ui/lesson/GlossaryCard.tsx
    - content/_fixtures/fx-pitch-tools/lesson.mdx

key-decisions:
  - "A repeated Term id in one step counts against the density message (n is the step's total Term count), so only the first use of a term is marked"
  - "An unreadable glossary file is reported once by glossary-definition; glossary-term then skips its id check instead of flagging every Term"
  - "glossary-sources treats an unknown registry id the same as an empty list (one message, UI-SPEC copy)"
  - "SceneStill gains optional t and compact props for the card; compact forces a horizontal 240 px pitch and a collapsed one-column legend"
  - "fx-pitch-tools marks penalty-area (predict-the-area) and goal-line (reveal-the-area); fx-a-goal-in-ten-actions stays untouched because its verification record would go stale"

patterns-established:
  - "Empty visual slot is hidden with empty:hidden so a loading or failed scene leaves no gap and no spinner"
  - "Dev-only chip strings are armed in DEV_ONLY_MARKERS in the same commit that adds them"

requirements-completed: [LRN-02]

status: complete
---

# Phase 6 Plan 05: Glossary term and card Summary

**Tap a marked term in a lesson and a Base UI card opens beside it with the definition, an optional glyph or scene still with its legend, and one linked source line per registry source, all checked by three validator rules.**

## Performance

- **Tasks:** 3 (tracer, validator parity, card contents)
- **Commits:** 3 task commits
- **Files:** 39 changed (1530 insertions, 21 deletions)

## Accomplishments

- `content/glossary.json` (schemaVersion 1) with `penalty-area` (glyph `zone`), `goal-line` (no visual) and `back-four` (scene still); each definition is a paraphrase of at most 30 words with a registry source.
- `virtual:tnk-lessons` exports `glossary`: only ids an included lesson marks, plus those entries' sources joined to the cited-sources slice. The study build ships an empty record.
- `<Term>` in `lessonComponents` and `TEXT_COMPONENTS`; unknown id renders the words, plus a danger "Glossary term missing" chip in dev only (armed in `DEV_ONLY_MARKERS`).
- `GlossaryCard`: definition, visual (empty slot hidden), source lines with the title as a new-tab link whose name ends "(opens in a new tab)". The nowrap class is gone from the trigger.
- Validator: `glossary-term` (unknown id, more than 3 per step, repeats), `glossary-definition` (30 words, schema failure), `glossary-sources` (empty or unregistered ids), UI-SPEC copy verbatim.

## Task Commits

1. Task 1 tracer, tap a term and see its card: `c686914`
2. Task 2 schema parity and validator rules: `9122df0`
3. Task 3 card contents, dev chip, 320 px wrapping: `62cc069`

## Verification

- `npx vitest run` full run: 2033 passed, 11 skipped. `npm run typecheck`, `npm run lint`, `npm run validate` clean.
- `npm run e2e` (walker, port 4174): 27 passed, including the 5 glossary tests (open and Escape focus return, outside click, order definition then visual then source, no-visual entry, 320 px fit with a 40-character term and axe).
- `npm run build:vercel`: `bundle ok: 34 files`.
- The scene-visual path was checked once by temporarily marking `back-four` in the fixture: 240 px pitch (235 x 157), collapsed legend, scene source line. The mark was then reverted, since no shipped fixture hosts that term yet (06-08 `fx-pitch-answers` is the natural host).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] curriculum.test.ts typed a ModuleData literal**
- **Found during:** Task 1 typecheck
- **Issue:** adding `glossary` to `ModuleData` broke a hand-built literal in `scripts/lib/content/curriculum.test.ts`
- **Fix:** added `glossary: {}` and the export name to its list
- **Commit:** c686914

**2. [Rule 2 - Missing critical] unknown-component message and fixture**
- **Found during:** Task 1
- **Issue:** the message listed the allowed components without `Term`, which would mislead an author
- **Fix:** "Contested, Num or Term." in the rule and in `unknown-component/expected.txt`
- **Commit:** c686914

**3. [Rule 2 - Missing critical] SceneStill props**
- **Found during:** Task 3
- **Issue:** SceneStill had no frame-time override and always rendered an expanded two-column legend at md and up, which does not fit a 288 px card
- **Fix:** optional `t` and `compact` props (compact: horizontal 240 px pitch, collapsed one-column legend)
- **Commit:** 62cc069

**4. [Scope] goal-line marked in fx-pitch-tools**
- The plan marks only penalty area there; `goal-line` is also marked in `reveal-the-area` so the no-visual card state has a walker host. The manifest did not change.

## Known Stubs

None. The `back-four` entry is seed data that no lesson marks yet, so it is in no build slice until 06-08 or a shipped lesson marks it.

## Threat Flags

None. Glossary strings render as React text, links come from registry URLs with `rel="noopener noreferrer"`, and the dev chip string cannot reach a study build (T-06-04, T-06-05, T-06-06 mitigations in place).

## Open Items

- The focus-mode case for glossary cards is added by 06-02.
- `GlossarySource` urls are registry `url` values; a registry entry with a non-https URL would link as written (all current entries are https).

## Self-Check: PASSED

- Files: content/glossary.json, src/schemas/glossary.ts, schemas/glossary.schema.json, src/content/mdx/Term.tsx, scripts/lib/content/rules/glossary.ts, tests/walker/glossary.spec.ts all present.
- Commits c686914, 9122df0, 62cc069 are on the branch.
