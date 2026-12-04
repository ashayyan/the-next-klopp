# Technology Stack

**Analysis Date:** 2026-12-04

Source of truth is `package.json` and `pipeline/pyproject.toml`. `.claude/CLAUDE.md` lists packages that are NOT installed: `@duckdb/duckdb-wasm`, Pyodide, `hyparquet`, Comlink, `@visx/*`, `d3-scale`/`d3-shape`/`d3-array`/`d3-delaunay`/`d3-contour`/`d3-color`/`d3-zoom`, `tsx`, `@tanstack/react-virtual`, `react-hotkeys-hook`. Only `d3-ease` and `d3-interpolate` are present. Do not import the missing ones without adding them via an ADR.

## Languages

**Primary:**
- TypeScript 7.0.2 - app, scripts, tests (typecheck only, `tsc --noEmit`)
- Erasable TypeScript run directly by `node` (Node 24 type stripping): `node scripts/validate-content.ts`. No `tsx`.

**Secondary:**
- Python 3.12 - `pipeline/` (`pipeline/pyproject.toml`)
- MDX - lessons under `content/tracks/**/lesson.mdx`
- CSS (Tailwind 4 `@theme`) - `src/index.css`, `src/styles/tokens.css`

## Runtime

- Node >=24 (`engines`, `.nvmrc` = 24)
- npm, lockfile `package-lock.json` present
- uv for Python, lockfile `pipeline/uv.lock`

## Frameworks

**Core:**
- React 19.3.1 + react-dom - UI
- Vite 8.4.0 SPA, `@vitejs/plugin-react` 6.3.0 - `vite.config.ts`
- react-router 8.5.3 - data router (library mode, lazy routes) `src/routes.ts`
- Tailwind 4.3.5 via `@tailwindcss/vite`
- `@mdx-js/rollup` 3.1.1, `@mdx-js/react`, `remark-frontmatter`
- `@base-ui/react` 1.9.0 - headless primitives wrapped in `src/ui/`
- `motion` 14.14.0, `d3-ease`, `d3-interpolate`
- `@dnd-kit/react` + `@dnd-kit/dom` 0.5.3 - ordering interactions
- `zustand` 5.1.0, `dexie` 4.4.7 (+ `dexie-react-hooks`, `dexie-export-import`), `ts-fsrs` 6.0.1, `zod` 4.6.7
- `@dagrejs/dagre` 3.1.4 - graph layout (curriculum/role maps)

**Testing:**
- Vitest 5.1.2 (`vitest.config.ts`), `fake-indexeddb` 6.2.8
- Playwright 1.65.1 (`playwright.config.ts`, `playwright.walker.config.ts`), `@axe-core/playwright` 4.14.1
- `ajv` 8.20.0 + `ajv-formats` for JSON Schema tests (`schemas/schemas.test.ts`)
- pytest 9.2.0 (`pipeline/tests/`)

**Build/Dev:**
- Biome 2.6.9 (`biome.json`) lint + format; husky 9.1.7 + lint-staged (`.husky/`)
- Python: kloppy 3.19.1, pydantic 2.14.4, typer 0.29.3 (only these three; no pandas, pyarrow, duckdb, mplsoccer, socceraction, statsbombpy yet)

## Key Dependencies

- `dexie` - one IndexedDB `tnk`, `src/progress/db.ts`
- `ts-fsrs` - wrapped in `src/progress/fsrs.ts`
- `zod` - runtime schemas in `src/schemas/`, `src/scene/schema.ts`, `src/interactions/schemas.ts`
- `ajv` - validates `schemas/*.schema.json` in tests and scripts

## Configuration

- Env: `.env.example` only; `.env.local` git-ignored. Walker build sets `VITE_INCLUDE_FIXTURES=1`; `TNK_FEEDBACK_DIR` moves the feedback folder.
- Build: `vite.config.ts` (injects `__APP_VERSION__`, plugins `lessonsPlugin`, `feedbackPlugin`), `tsconfig.json`, `biome.json`, `vercel.json`, `deploy/deny-manifest.json`, `deploy/vercel-protection.json`
- Ports: study/preview fixed; walker preview on 4174 (`playwright.walker.config.ts`)

## Key scripts (`package.json`)

`dev`, `study` (build + preview), `build`, `build:vercel` (validate, build, bundle check), `typecheck`, `lint`, `test`, `validate`, `e2e` (fixtures build + walker), `coverage:check`, `coverage:write`, `coverage:roadmap`, `guard*`, `tokens`, `palette`, `data`, `data:fetch`, `pipeline:test`, `research:*`, `smoke*`, `review:screens`.

## Platform Requirements

- Development: Windows 11, Node 24, uv, Python 3.12; project path contains spaces (ADR 0006)
- Production: Vercel static (framework `vite`, output `dist`, `npm run build:vercel`), SPA rewrite excluding `assets/`, `data/`, `fonts/`

---

*Stack analysis: 2026-12-04*
