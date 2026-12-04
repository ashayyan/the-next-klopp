<!-- refreshed: 2026-12-04 -->
# Architecture

**Analysis Date:** 2026-12-04

## System Overview

```text
┌─────────────────────────────────────────────────────────────┐
│ Build-time content layer (Node scripts)                     │
│ content/ + schemas/ → `scripts/validate-content.ts`,        │
│ `scripts/lib/content/*`, `scripts/coverage/*`               │
└───────────────┬─────────────────────────────────────────────┘
                │ virtual:tnk-lessons (`scripts/lib/content/vite-plugin.ts`)
                ▼
┌─────────────────────────────────────────────────────────────┐
│ SPA (Vite + React 19 + react-router data router)            │
│ `src/main.tsx` → `src/routes.ts` → `src/routes/*`           │
├──────────────┬──────────────┬───────────────┬───────────────┤
│ interactions │ pitch/scene  │ progress      │ ui primitives │
│ `src/interactions` │ `src/pitch`, `src/scene` │ `src/progress` │ `src/ui` │
└──────┬───────┴──────┬───────┴───────┬───────┴───────────────┘
       ▼              ▼               ▼
  lesson MDX     public/data/*   IndexedDB `tnk` (Dexie)
                       ▲
        Python pipeline `pipeline/` (offline) → `data/`, `public/data/`
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Router | lazy route table, dev-only routes | `src/routes.ts` |
| Entry | mounts router and toasts, walker hooks in fixtures build | `src/main.tsx` |
| Lesson shell | runs a lesson (steps, quiz, saved screen) | `src/routes/learn/LessonPage.tsx` |
| Content index | chapters, lessons, browse, home action | `src/content/*.ts` |
| Pitch | SVG metre-based pitch, coord converters, drag | `src/pitch/Pitch.tsx`, `coords.ts`, `drag.ts` |
| Scene | authored/pipeline scene schema, playback | `src/scene/schema.ts`, `src/scene/playback/` |
| Interactions | registry of lesson activities | `src/interactions/registry.ts` |
| Progress | Dexie store, FSRS, queue, export | `src/progress/store.ts`, `db.ts`, `fsrs.ts`, `queue.ts`, `export.ts` |
| Placement / PFSA / Roles / Watch Gym | feature modules | `src/placement/`, `src/roles/`, `src/watch-gym/` |
| UI kit | styled Base UI wrappers | `src/ui/*.tsx` |
| Inkworks | hand-drawn visual layer | `src/inkworks/InkTrace.tsx` (ADR 0012) |
| Content plugin | virtual module of lessons | `scripts/lib/content/vite-plugin.ts` |
| Feedback plugin | dev POST endpoint | `scripts/lib/feedback/plugin.ts` |
| Coverage gate | ledger vs content/phases | `scripts/coverage/check.ts`, `model.ts`, `render.ts`, `roadmap.ts` |
| Pipeline | fetch, recipes, manifest, publish | `pipeline/src/klopp_pipeline/cli.py` |

## Pattern Overview

**Overall:** Static Vite SPA, lessons as data (ADR 0011), local-first progress, offline data pipeline.

**Key Characteristics:**
- Every route is `lazy`; dev routes (`/dev/*`) only when `includeDev` (`import.meta.env.DEV`)
- Contracts defined twice: JSON Schema in `schemas/*.schema.json`, zod in `src/schemas/`; tests keep them aligned
- Study build includes only chosen lessons (build-time selection); fixtures build (`VITE_INCLUDE_FIXTURES=1`, `dist-walker`) feeds the E2E walker
- Dexie only behind the `ProgressStore` interface

## Layers

**Content:** `content/`, `schemas/` - authored JSON/MDX, frozen ids. Used by scripts and the virtual module.
**Contracts:** `src/schemas/`, `src/scene/schema.ts`, `src/interactions/schemas.ts` - zod.
**Domain:** `src/progress`, `src/placement`, `src/roles`, `src/watch-gym`, `src/content` - pure logic, `*.test.ts` beside.
**Presentation:** `src/routes`, `src/interactions`, `src/pitch`, `src/ui`, `src/inkworks`.
**Tooling:** `scripts/` - validation, guards, design tokens, coverage, research gate.

## Data Flow

### Lesson open

1. `/learn/:lessonId` loader reads saved screen (`src/routes/learn/LessonPage.tsx`)
2. Lazy MDX chunk from `virtual:tnk-lessons`; interactions resolved via `src/interactions/registry.ts`
3. Answers/attempts persisted via `src/progress/store.ts`; cards scheduled by `src/progress/fsrs.ts`

### Pipeline to scene

1. `npm run data` → `klopp-pipeline run-all` (`pipeline/src/klopp_pipeline/`)
2. Recipes write `data/wyscout/v<n>-<hash>/` plus manifest; publish copies to `public/data/`
3. `src/scene/pipeline-output.test.ts` checks parity; scenes in `content/scenes/`

### Coverage gate

1. `scripts/coverage/model.ts` `loadCoverage` reads `docs/coverage/*.json` and the content tree
2. `check.ts` `runCheck` computes matrix, enforces ownership, no regress vs `origin/main`, current generated matrix
3. `--write` regenerates `coverage-matrix.*`; `roadmap.ts` regenerates the roadmap

**State Management:** ephemeral UI in component state/zustand; durable in Dexie; clock abstraction `src/progress/clock.ts`.

## Entry Points

- `index.html` → `src/main.tsx`
- `scripts/validate-content.ts` (`npm run validate`), `scripts/coverage/check.ts`, `scripts/check-bundle.ts`, `scripts/guard-files.ts`
- `pipeline` CLI `klopp-pipeline` (`pipeline/src/klopp_pipeline/cli.py`)

## Architectural Constraints

- **Threading:** main thread only; no workers yet (no DuckDB/Pyodide installed)
- **Global state:** Dexie `tnk` db singleton in `src/progress/db.ts`; walker hooks in `src/progress/walker-hooks.ts`
- **Frozen content:** ids in `content/frozen.lock.json` cannot change (ADR 0018, `scripts/check-frozen.ts`); shipped files immutable (`scripts/check-immutable.ts`)
- **Bundle budget:** `scripts/check-bundle.ts`
- **Scripts:** erasable TS only, run by plain `node`
- **CSP:** no external scripts/connect (`vercel.json`)

## Anti-Patterns

### Opening Dexie directly
**What happens:** code imports `src/progress/db.ts` outside the store.
**Do this instead:** go through `ProgressStore` in `src/progress/store.ts`.

### Streak or overdue counters
**What happens:** guilt UI. **Do this instead:** respect `src/progress/no-streak.test.ts`.

### Editing generated coverage files by hand
**Do this instead:** `npm run coverage:write`.

## Error Handling

Route `ErrorBoundary` on every route (`src/routes/route-error.tsx`); gates print one-line `FAIL` messages and exit 1.

## Cross-Cutting Concerns

**Logging:** console. **Validation:** zod at load plus `npm run validate`. **Auth:** none in-app; Vercel Authentication.

---

*Architecture analysis: 2026-12-04*
