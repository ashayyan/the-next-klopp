---
phase: 08-track-1-watch-gym-level-1
plan: "01"
subsystem: build
tags: [vite-plugin, virtual-module, code-splitting, bundle-budget, lazy-loading]

requires:
  - phase: 07-golden-lesson-track-0
    provides: "per-lesson spec split (virtual:tnk-lesson-spec/<id>, 07-19), walker perf budgets, StartScope claim-scope pattern"
provides:
  - "virtual:tnk-lesson-meta/<id>: one lazy meta module per included lesson (step headings, citations, rule source, sources, datasets, glossary terms, concept summary, linked lessons' headings)"
  - "src/content/lessonMeta.ts: loadLessonMeta (never throws), useLessonMeta, lessonMetaNow, headingIn, citationsIn, linkedHeadingIn"
  - "metaScope(meta, citations) claim scope; <Term> reads glossary through the scope"
  - "O(1) shell lesson index (summaryOf) and the growth test scripts/content/shell-growth.test.ts"
  - "ADR 0026"
affects: [every Phase 8 lesson plan, home, review, lesson runtime, 08.1, 08.2]

actuals:
  tokens: 23200
  tasks: 3
  commits: 3
plan_head_before: c8e66a34ea084af5b9449aac4138ef61acfecd06
plan_head_after: 32958f84a0f961b2795973fbcc1881ce1dfaed36

tech-stack:
  added: []
  patterns:
    - "Per-lesson lazy meta virtual module next to the per-lesson spec module; load throws for any id not in the build"
    - "Route loaders await a lesson's meta before first render; components read the cache via useLessonMeta"
    - "Claim chips, rule date lines and glossary cards read a claim scope built from the meta, never the shell"

key-files:
  created:
    - src/content/lessonMeta.ts
    - scripts/content/shell-growth.test.ts
    - docs/decisions/0026-shell-o1-lesson-index.md
  modified:
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - scripts/lib/content/curriculum.ts
    - src/mdx.d.ts
    - src/content/lessons.ts
    - src/content/mdx/claimContext.ts
    - src/content/mdx/Term.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/context.ts
    - src/interactions/loop-steps/StageCard.tsx
    - src/routes/learn/LessonPage.tsx
    - src/routes/home.tsx
    - src/routes/review/ReviewCard.tsx

key-decisions:
  - "Shell index keeps the step and quiz index (ids, stages, itemId, review flag) plus concepts, status and fixture: home resume, review queue, progress rings and quick-check read them synchronously. Measured cost about 104 B gzip per real lesson (62 B for a structural clone)."
  - "A lesson's meta carries the headings of the included lessons its interactions link to (loop-steps source), so the loop lesson route never loads the golden lesson's full meta."
  - "Cited datasets and the first rule's source moved into the meta too; the default claim scope resolves nothing outside a lesson or review card."

patterns-established:
  - "New per-lesson field goes into the meta module unless a page needs it before any lesson opens; the growth test measures anything that joins the index."

requirements-completed: [T1-02]

coverage:
  - id: D1
    description: "Each lesson's step headings, citations, sources, glossary terms and concept summary load from virtual:tnk-lesson-meta/<id>; the shell module holds only the index and loaders"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/lib/content/vite-plugin.test.ts#shell holds only the index: no source title, glossary definition or step heading"
        status: pass
      - kind: unit
        ref: "scripts/lib/content/vite-plugin.test.ts#refuses the meta of a lesson the build leaves out, so it never gets a chunk (T-08-01)"
        status: pass
      - kind: unit
        ref: "src/content/lessons.test.ts#loads a lesson's meta as its own module: headings, sources and terms (08-01)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every lesson page still shows its step headings, source chips, glossary terms and rule date lines; review cards, home recap and stage cards unchanged"
    requirement: T1-02
    verification:
      - kind: e2e
        ref: "npm run e2e (271 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Growth test: / and every lesson route grow at most 80 B gzip per added lesson (measured 62 B)"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/content/shell-growth.test.ts#adds at most 80 B gzip per lesson to / and to every lesson route"
        status: pass
    human_judgment: false
  - id: D4
    description: "Headroom: tightest lesson route 286.2 KB of 300 (13.8 KB), / 208.8 KB of 220 (11.2 KB); perf-budget.json unchanged"
    verification:
      - kind: e2e
        ref: "tests/walker/walker.spec.ts performance budget (perf) + shell entry (perf)"
        status: pass
      - kind: other
        ref: "git diff --quiet HEAD -- tests/walker/perf-budget.json"
        status: pass
    human_judgment: false
  - id: D5
    description: "ADR 0026 records the O(1) shell index; budgets unchanged"
    verification:
      - kind: unit
        ref: "scripts/adr.test.ts"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-11-30
status: complete
---

# Phase 8 Plan 01: O(1) shell lesson index Summary

**Per-lesson lazy `virtual:tnk-lesson-meta/<id>` modules take every lesson's headings, citations, sources, glossary terms and concept summary out of the shell; a temp-tree growth test proves 62 B gzip per added lesson, and the tightest lesson route now measures 286.2 KB of 300.**

## Performance

- **Duration:** about 25 min
- **Started:** 2026-11-30T10:37:21Z
- **Completed:** 2026-11-30T11:02:39Z
- **Tasks:** 3
- **Files modified:** 21 (3 created)

## Accomplishments

- Plugin emits `virtual:tnk-lesson-meta/<id>` per included lesson (resolveId, load, dev invalidation like the spec prefix). `load` throws for an id not in the build (T-08-01). The shell module now exports `lessons` (index), `loaders`, `specs`, `metas`, `curriculum`, `order`, `whatsNew`, `buildDate`, `activities`, `appTour`. It no longer exports `sources`, `conceptSummaries`, `citations`, `ruleSources`, `datasets`, `glossary` or `stepHeadings`.
- The index entry (`summaryOf`) drops author, version, roles, competencies, template, sources, dataRefs, shippedAt, reference and dir.
- The lesson route loader awaits `loadLessonMeta` before the first render. `LessonFrame` builds its claim scope with `metaScope` (chips, source line, rule date lines, `<Term>`). Home's loader reads the metas of the recap, resume and next lessons. Review cards wrap their content in their lesson's meta scope. Stage cards read linked headings from the frame's meta.
- `scripts/content/shell-growth.test.ts` builds a temp copy of the app (node_modules as a junction, removed after) with 1 and 25 shipped clones of `fx-pitch-tools`. Each clone has its own title and headings. Measured: `/` and every lesson route grow by 61.9 to 62.2 B gzip per lesson (limit 80).
- ADR 0026 "Shell lesson index is O(1)".

## Measured sizes

| Route | Walker after (KB gzip) | Budget | Headroom |
|-------|------------------------|--------|----------|
| `/` | 208.8 | 220 | 11.2 KB |
| `/tracks` | 207.2 | 220 | 12.8 KB |
| pitch-dimensions (tightest lesson route) | 286.2 | 300 | 13.8 KB |
| how-the-app-works | 286.1 | 300 | 13.9 KB |
| the-lesson-loop / fx-* | 284.8 to 285.6 | 300 | at least 14.4 KB |

Same-method static closure (manifest import closure, gzip 9) before and after this plan: `/` 215.2 to 212.0 KB; how-the-app-works 292.0 to 289.4; the-lesson-loop 292.8 to 290.9; pitch-dimensions 292.9 to 291.3. The shell chunk (`ShellFooter`) shrank from 7.1 KB to 3.9 KB gzip. The 299.9 KB figure in 08-RESEARCH is the 07-21 state: ADR 0021's board split had already freed most of that room before this plan. The fallback (move `RecapCard` or `ReplicaFrame`) was not needed.

## Task Commits

1. **Task 1: lesson route reads headings and citations from its own lazy module** - `14d37f9` (feat)
2. **Task 2: move sources, glossary and concept-summary slices out of the shell** - `38f0e2d` (feat)
3. **Task 3: growth test, walker perf proof and ADR 0026** - `32958f8` (test)

## Verification

- `npx vitest run` (whole suite, after Task 2): 204 files, 3336 passed, 11 skipped
- `npx vitest run scripts/lib/content/vite-plugin.test.ts -t "shell holds only the index"`: 1 passed
- `npx vitest run scripts/content/shell-growth.test.ts scripts/adr.test.ts`: 63 passed
- `npm run e2e`: 271 passed, every performance-budget test green
- `npm run build:vercel`: validate-content ok, `bundle ok: 130 files` (content-leak gate green)
- `npm run typecheck` 0, `npm run lint` 0; `git diff --quiet HEAD -- tests/walker/perf-budget.json` exits 0

## Decisions Made

- The index keeps the step and quiz index, concepts, status and fixture beyond Pattern 1's list. Home, the review queue, the progress rings, browse pages and the quick-check offer read them synchronously (Task 2: "keep LessonSummary field names that shell consumers use"). Cost: 62 B gzip per lesson for a clone that shares its step and quiz ids. An uncommitted experiment gave each clone its own step and quiz ids and measured about 104 B per lesson, so about 22 real lessons add about 2.3 KB to every route, well inside the headroom. ADR 0026 records this and the "move the index out too" alternative.
- Linked headings: the loop lesson's meta carries the golden lesson's screen headings (`linkedHeadings`). Loading the golden lesson's whole meta on that route cost 1.4 KB.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Consumers outside the plan's file list**
- **Found during:** Tasks 1 and 2
- **Issue:** Home's recap and next-lesson summary, and the loop lesson's stage cards, read `stepHeading` and `conceptSummaries` from the shell.
- **Fix:** `src/routes/home.tsx` loader preloads the needed metas (`homeMetaIds`). `StageCard.tsx` reads the frame's meta. `curriculum.ts` `buildConceptSummaries` now accepts `Pick<LessonLike, "concepts">`. `lessons.ts` keeps `stepHeading` and `conceptSummaries`, now backed by the meta cache, so home, review and session code is otherwise unchanged.
- **Commits:** 14d37f9, 38f0e2d

**2. [Rule 1 - Bug] Tests cast the index entry to a full spec**
- **Found during:** Task 2
- **Issue:** `claims.test.tsx` and `states.test.tsx` used `findLesson(id) as LessonEntry`. That only worked while the summary still carried `template` and `version`.
- **Fix:** they now load the full spec through `loadLesson`. The claims test also loads the fixture's meta first, as the route loader does. `LessonPage.test.tsx` no longer reads `dir` from the index.
- **Commit:** 38f0e2d

**3. [Scope] Datasets and the first rule's source also moved into the meta**
- Both are per lesson. Leaving them would have kept per-lesson growth in the shell.

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug), 1 scope clarification. **Impact:** there is no visible change (full walker green). Every file outside the list is a direct consumer of the moved data.

## Issues Encountered

None. Every verify command passed on its first full run.

## Deferred to 8.1/8.2

As listed in the plan's "Deferred to 8.1/8.2 (UI-SPEC UI Considerations rows out of this phase)" section. This plan made no change there.

## Known Stubs

None.

## Next Phase Readiness

- Every Phase 8 lesson adds about 0.1 KB to each route, and the budgets have 11 KB (shell) and 13.8 KB (lesson route) of room. No budget change is needed.
- A new per-lesson field goes into `LessonMeta` (scripts/lib/content/vite-plugin.ts) and is read through `loadLessonMeta`/`metaScope`. Chapter plans (08-04 onward) must not add per-lesson payload to `summaryOf`.

## Self-Check: PASSED
