# Codebase Structure

**Analysis Date:** 2026-12-04

## Directory Layout

```
./
├── src/            # SPA code
│   ├── routes/     # route components (home, learn, tracks, dev-*)
│   ├── interactions/ # lesson activities + registry
│   ├── pitch/ scene/ # pitch renderer, coords, scene schema/playback
│   ├── progress/   # Dexie, FSRS, queue, export
│   ├── content/ placement/ roles/ watch-gym/ # feature logic
│   ├── schemas/    # zod contracts
│   ├── ui/ inkworks/ styles/ # UI kit, visual layer, tokens.css
├── content/        # authored lessons (tracks/), glossary, scenes, roles, pfsa, placement, watch-gym, frozen.lock.json
├── schemas/        # JSON Schemas + fixtures + schemas.test.ts
├── scripts/        # gates and tooling
│   ├── coverage/   # check.ts model.ts render.ts roadmap.ts
│   ├── content/ design/ research/ review/ verify/ lib/
├── docs/           # DESIGN.md, decisions/ (ADRs 0001-0029), coverage/, reports/
├── pipeline/       # Python package klopp_pipeline, tests, clips, sources.allow.json
├── data/ public/   # derived data (data/wyscout), public/data, public/fonts
├── deploy/         # deny-manifest.json, vercel-protection.json
├── tests/          # Playwright E2E
├── research/ .planning/ .github/ .husky/
└── vite.config.ts vitest.config.ts playwright*.ts tsconfig.json biome.json vercel.json
```

## Directory Purposes

- `src/interactions/`: one folder per activity (`arrange-shape`, `drag-player`, `order-sequence`, `loop-steps`, `pitch-explorer`, `pitch-size`, `app-replica`, `converter-probe`); register in `src/interactions/registry.ts`
- `docs/coverage/`: coverage ledger inputs (`brief-items.json`, `atoms.json`, `requirements.json`, `phases.json`, `ownership.json`, `waivers.json`) and generated `coverage-matrix.json|md` (do not hand-edit)
- `docs/decisions/`: ADRs `NNNN-slug.md`, validated by `scripts/adr.test.ts`
- `content/tracks/`: `t00-start-here`, `t01-the-game`, `t04-watch-gym`
- `scripts/lib/`: shared helpers (`content/`, `feedback/`, `bundle.ts`, `guard.ts`)

## Key File Locations

- Entry: `index.html`, `src/main.tsx`, `src/routes.ts`
- Config: `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `biome.json`, `vercel.json`, `.nvmrc`
- Tokens: `src/styles/tokens.css` (built by `scripts/design/build-tokens.ts`), `docs/DESIGN.md`
- Core logic: `src/progress/store.ts`, `src/pitch/coords.ts`, `src/scene/schema.ts`
- Gates: `scripts/validate-content.ts`, `scripts/coverage/check.ts`, `scripts/check-bundle.ts`
- Tests: `*.test.ts(x)` beside source; `tests/` (Playwright); `pipeline/tests/`; `schemas/schemas.test.ts`

## Naming Conventions

- TS files: camelCase (`dayStart.ts`), React components PascalCase (`LessonPage.tsx`), ADRs `0030-slug.md`
- Interactions: kebab-case dir, PascalCase component
- Imports use explicit `.ts`/`.tsx` extensions
- Tests co-located `name.test.ts`

## Where to Add New Code

- New route: `src/routes/<area>/Page.tsx` with `lazy` entry in `src/routes.ts`
- New interaction: `src/interactions/<kebab>/` + zod in `src/interactions/schemas.ts` + registry entry + JSON schema in `schemas/activities.schema.json`
- New lesson: `content/tracks/<track>/.../lesson.mdx` + spec; run `npm run validate` and update `docs/coverage/ownership.json`, then `npm run coverage:write`
- New primitive: `src/ui/<Name>.tsx` wrapping `@base-ui/react`
- Persisted state: add table via Dexie migration in `src/progress/db.ts` and export step (`src/progress/export.ts`)
- Pipeline recipe: `pipeline/src/klopp_pipeline/recipes/` + `pipeline/tests/`
- New gate: `scripts/<area>/` with test beside, wire in `package.json` and `.github/workflows/ci.yml`
- Decision: `docs/decisions/00NN-slug.md`

## Special Directories

- `dist/`, `dist-walker/`: build output, not committed
- `node_modules/`: symlink in this worktree, not source
- `data/wyscout/v*-<hash>/`: immutable versioned pipeline output (`pipeline/tests/test_manifest_immutable.py`)
- `feedback/`: git-ignored learner notes
- `.planning/`: GSD state, committed

---

*Structure analysis: 2026-12-04*
