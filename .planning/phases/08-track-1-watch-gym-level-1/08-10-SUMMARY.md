---
phase: 08-track-1-watch-gym-level-1
plan: "10"
subsystem: track-chapters
tags: [chapters, part-page, virtual-module, schema-parity, rolling-release, adr]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-08 lazy virtual module pattern and the chapters.json order reader for missions"
provides:
  - "schemas/chapters.schema.json + src/schemas/chapters.ts (Zod mirror, registered in contracts) + parity fixtures"
  - "content/tracks/t01-the-game/chapters.json: chapterCount 6, Chapter 1 'The pitch'"
  - "virtual:tnk-chapters/<track> lazy module and the shell's chapterModules loader table"
  - "src/content/chapters.ts loadChapters(trackId): null | loaded | failed"
  - "ChapterSection and the chaptered part page (groupByChapter, error panel)"
  - "ADR 0022 two meanings of chapter"
  - "tests/walker/chapters.spec.ts (11 cases)"
affects: [08-14, 08-19, 08-22, chapter-wrap-up, chapter-coverage-rules]

actuals:
  tokens: 17500
  tasks: 3
  commits: 3
plan_head_before: 3d47fe66dde41f924ff30c49d95f5eaef1b9880b
plan_head_after: 6ac614e82ad51aba1d7554e69156a8b6ee35d912

tech-stack:
  added: []
  patterns:
    - "One lazy virtual module per track with a chapters file; the shell holds only a loader table"
    - "Rolling release in the build: included lessons only, the first empty chapter by title alone, later empty chapters dropped"
    - "Rules JSON Schema cannot state (unique chapter ids, a lesson in one chapter) live in the Zod mirror with a Zod-only test"

key-files:
  created:
    - content/tracks/t01-the-game/chapters.json
    - schemas/chapters.schema.json
    - schemas/fixtures/chapters.fixtures.json
    - src/schemas/chapters.ts
    - src/content/chapters.ts
    - src/routes/tracks/ChapterSection.tsx
    - docs/decisions/0022-two-meanings-of-chapter.md
    - tests/walker/chapters.spec.ts
  modified:
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - scripts/lib/content/curriculum.test.ts
    - src/mdx.d.ts
    - src/schemas/contracts.ts
    - src/routes/tracks/ChapterPage.tsx
    - src/routes/tracks/tracks.test.tsx
    - schemas/schemas.test.ts

key-decisions:
  - "The chapters module carries each chapter's number from the file, so dropping later empty chapters never renumbers a shipped one"
  - "The 'Coming next' chapter is kept by id, number and title only (no concepts, no lessons), so no unshipped text reaches a chunk"
  - "A chapter whose lessons all sit in another part is left out of this part's page; only the title-only placeholder shows on any part"
  - "loadChapters returns null for a track without a file and { kind: 'failed' } for a chunk that does not load; it never throws"
  - "h2 uses min-w-0 and overflow-wrap:anywhere so a 32-character title beside its badge wraps at 320 px"

requirements-completed: []

coverage:
  - id: D1
    description: "chapters.json validates against the JSON Schema and the Zod mirror with parity; unique chapter ids and a lesson in one chapter are Zod-only rules"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "npm run validate:schemas (290 pass; 9 chapters fixtures and 3 Zod-only cases)"
        status: pass
    human_judgment: false
  - id: D2
    description: "virtual:tnk-chapters/<track> lists included lessons only, keeps the first empty chapter by title, drops later ones, stops the build on a bad file and on an unknown track"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/lib/content/vite-plugin.test.ts (Track chapters, 9 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "the Track 1 part page shows 'Chapter 1: The pitch' with '1 lesson, about 7 min.' and the pitch-dimensions row; a track without a file is unchanged; the error panel names npm run validate"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "src/routes/tracks/tracks.test.tsx (ChapterPage with chapters, 9 tests)"
        status: pass
      - kind: e2e
        ref: "tests/walker/chapters.spec.ts and track-zero.spec.ts (36 pass)"
        status: pass
    human_judgment: false
  - id: D4
    description: "axe clean at 375, 768 and 1440 in both themes; a 32-character title with its badge wraps without sideways scroll at 320"
    requirement: T1-02
    verification:
      - kind: e2e
        ref: "tests/walker/chapters.spec.ts (6 axe cases, 320 backstop)"
        status: pass
    human_judgment: false

duration: 60min
completed: 2026-11-30
---

# Phase 8 Plan 10: Track 1 chapters on the part page Summary

**Track 1's part page is now a list of chapter sections ("Chapter 1: The pitch") built from a validated `chapters.json` through a lazy `virtual:tnk-chapters/t01-the-game` module, with rolling release (the first unshipped chapter shows a neutral "Coming next"), and ADR 0022 records the two meanings of "chapter".**

## Performance

- **Tasks:** 3 (1 tracer, 2 auto). **Commits:** 3 task commits plus this SUMMARY commit.
- **Files:** 8 created, 8 modified.

## Accomplishments

- Schema pair with 9 parity fixtures (title of 33 characters, empty lessons, wrong track, one model answer, extra key, non-kebab id and more) and Zod-only tests for a repeated chapter id and a lesson in two chapters.
- Plugin: `discoverChapterTracks`, `readChaptersFile` (build stops naming the file and first issue), `buildChaptersModule`, `renderChaptersModule`; the shell gets `chapterModules` (one loader per track with a file). Edits to a chapters file reload in dev.
- `ChapterSection` (h2, label line via `plural()`, rows in file order, rule and 32 px between sections) and `ChapterPage` (`groupByChapter`; lessons of the part in no chapter follow as plain rows; failed load shows "The chapter list didn’t load").
- ADR 0022 (`Reversibility: costly`).

## Task Commits

1. Task 1 (tracer): `dd22eea` part page as chapter sections from a lazy chapters module
2. Task 2: `a90db50` chapters parity rules and part-page states
3. Task 3: `6ac614e` ADR 0022

Tracer gate (auto mode): Task 1 verify (plugin and tracks tests, walker spec) passed before Task 2. Tracer verified end-to-end, expanded.

## Verification

- `npx vitest run scripts/lib/content/vite-plugin.test.ts src/routes/tracks`, `npm run validate:schemas` (290), `npx vitest run scripts/adr.test.ts` (68), plus `src/progress/copy-lint.test.ts`, `src/routes.test.ts`, `scripts/lib/content`: pass.
- `npm run e2e -- tests/walker/chapters.spec.ts tests/walker/track-zero.spec.ts`: 36 passed. Full `npm run e2e`: 293 passed (6.0 min).
- `npm run typecheck`, `npx biome check`, `npm run validate`: clean. `npm run build:vercel`: `bundle ok: 137 files`; shell entry 167 KB gzip (budget 220).
- Ports: walker 4174 (Playwright started and stopped it). 5173 untouched.

## Deviations from Plan

**1. [Rule 1 - Bug] 320 px overflow** — the backstop case failed on first run (401 px sideways scroll): a long unbreakable title in a flex item kept its min-content width. Fixed with `min-w-0 [overflow-wrap:anywhere]` on the h2 in `ChapterSection.tsx` (commit `dd22eea`).

**2. [Rule 3] Test literals** — `ModuleData` gained `chapterTracks`, so the `ModuleData` literals in `curriculum.test.ts` and `vite-plugin.test.ts` and the "empty exports" expectation gained it too.

**3. Judgement calls** — (a) The plan's "fixture lessons render after the chapter sections" does not apply as worded: `chapterLessons` already leaves fixtures out of every part page, so the trailing rows are the non-fixture lessons of the part that sit in no chapter (same code path, fixtures stay on the Tracks page). (b) The plugin tests for Task 2 were written in the Task 1 commit with the module they cover; Task 2's commit holds the schema and component tests. (c) Added a `number` field to each module chapter so a dropped chapter never renumbers a later one. (d) `chapterCount` and the schema's `track` literal are `t01-the-game` only, as the plan says.

**Total deviations:** 3, none changing a gate or threshold.

## Known Stubs

None. The chapters module omits each chapter's `end` block on purpose until the wrap-up page (08-22) reads it.

## Threat Flags

None beyond the plan's register. T-08-22 (module lists included lessons and only the first empty chapter's title; unit-tested for no unshipped text), T-08-23 (strict Zod and JSON Schema, build stops naming the file), T-08-24 (track id looked up with `Object.hasOwn` in the build's own table; part ids unchanged), T-08-SC (no install) mitigated.

## Open points for later plans

- 08-14: coverage and `end`-completeness rules, frozen chapter ids (`content/frozen.lock.json`), chapter id never equal to a lesson id.
- 08-19 writes Chapter 1's `end`; 08-22 adds the wrap-up row and page (the section already has room after its rows).

## Self-Check: PASSED

- Files found: all created files above exist.
- Commits on the branch: `dd22eea`, `a90db50`, `6ac614e`; measured `commits: 3` from the plan ledger (`plan_head_before` 3d47fe6).
