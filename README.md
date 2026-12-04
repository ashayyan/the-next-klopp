# The Next Klopp

A local, interactive web app that teaches football from A to Z, one short visual lesson at a time, using Premier League examples. It covers the game, tactics, coaching, watching and analysing matches, scouting, data and AI, transfers, money and club strategy.

Every concept is **shown, then touched, then practised**, and every fact traces back to a free, legal source.

## Status

Built phase by phase with [GSD](https://github.com/open-gsd/gsd-core). See `.planning/ROADMAP.md`.

| Phase | What | State |
| ----- | ---- | ----- |
| 1-2 | Toolchain, guarded repo, contracts; Research Wave 1 (source registry, concept map) | Done |
| 3-4 | Pitch Standard and open-data pipeline; design direction and system | Done |
| 5-6 | Content engine, app shell and Vercel deploy; learner runtime and progress | Done |
| 7 | Golden lesson and Track 0 (Start Here) | Done |
| 8 | Track 1 Chapters 1-2 and Watch Gym Level 1 | Done, tagged v0.8.0 |
| 9 | Coverage ledger (1,502 rows), 438 atoms and the coverage gate | Done |
| 10-14 | Rebrand direction and design documents, re-skin, screens and motion, phone and touch, build feed | Current focus: Phase 10, rebrand direction and design documents |
| 8.1-8.2, 15-458 | Offside and Chapters 3-6, then every remaining atom | Planned (see `.planning/ROADMAP.md` and `docs/coverage/coverage-matrix.md`) |

## Start studying

- First time only: `npm ci` (needs Node 24, see `.nvmrc`).
- Study: `npm run study`, then open http://localhost:4173
- Your progress lives on this address, so the port never changes. Always use 4173 for studying.

## Build and dev loop

- `npm run dev`, then open http://localhost:5173
- Dev routes under `/dev` exist here only. The study build leaves them out.

## Stop the server

- Press Ctrl+C in the terminal.
- If a port stays busy: `netstat -ano | findstr :4173`, then `taskkill /PID <pid> /T /F` (PID from the last column). For the dev server use `:5173`.

## npm scripts

| Script | What it does |
| ------ | ------------ |
| `npm run study` | Build, then serve the study build on port 4173 |
| `npm run dev` | Dev server on port 5173, includes `/dev` routes |
| `npm run build` | Production build into `dist/` |
| `npm run typecheck` | Type check with `tsc` 7 |
| `npm run lint` | Lint and format check with Biome |
| `npm test` | Unit tests with Vitest |
| `npm run validate` | Check every lesson against the content rules and confirm the lesson manifest is current |
| `npm run e2e` | Build the fixtures preview and run the Playwright lesson walker |
| `npm run build:vercel` | Content validation, production build and the bundle gate (deny manifest, unlisted data, drafts, fixtures, dev strings); Vercel runs this |
| `npm run smoke:protection -- <url>…` | Unauthenticated check that each Vercel URL refuses access (PROTECTED, PUBLIC or NOT PROVEN); see [docs/SETUP.md](docs/SETUP.md#deploy-vercel) |
| `npm run guard` | Check tracked files for raw data, oversized files and secrets |
| `npm run smoke` | Serve the study build and fetch the home page |
| `npm run verify:setup` | Verify the local toolchain |
| `npm run data:coverage` | Rebuild the open-data coverage matrix |
| `npm run coverage:check` | Coverage gate over the brief ledger (`-- --level ship` for the pull-request level); runs in pre-push and CI |
| `npm run coverage:write` | Regenerate the coverage matrix, the generated ROADMAP and REQUIREMENTS blocks and the build position for What's new |
| `npm run preview:push` | Check the coverage gate, then force-push the current branch to the long-lived `preview` branch (see Stable URLs). Refuses on `main` or a dirty tree; `-- --dry-run` only checks |

## Stable URLs

Both sit behind Vercel Authentication (log in to Vercel to open them).

| URL | Serves |
| --- | ------ |
| https://the-next-klopp.vercel.app | Production: merged work only (`main`). The stable address for what is finished. |
| https://the-next-klopp-git-preview-ashayyans-projects.vercel.app | The latest build you chose to preview: whatever `npm run preview:push` last pushed to the `preview` branch. The address never changes. |

`npm run preview:push` runs the coverage gate, then force-pushes your current branch to `refs/heads/preview`. It refuses on `main`, with a detached HEAD or with uncommitted files. Vercel builds the branch and moves the alias. There are no share links and no bypass tokens. `/whats-new` on either URL shows the build feed and how far the build has got. Decision record: `.planning/phases/14-build-feed-and-stable-preview/14-CONTEXT.md`.

## Repo layout

- `src/` app (Vite 8, React 19, TypeScript 7, Tailwind 4)
- `schemas/` JSON Schema contracts (source, concept, competency, role)
- `research/` research findings, sources and the source registry
- `pipeline/` Python 3.12 data pipeline (uv)
- `scripts/` guards, checks and generators
- `docs/` setup notes and decision records (`docs/decisions/`)

## Data and licences

- No raw or licensed data is committed. Download scripts fetch it locally.
- StatsBomb open data is used locally only, with attribution, and never enters the deployed bundle.
- Wyscout (Pappalardo et al.) and DFL/Sportec open data are CC BY 4.0 and credited where used.
- Paid books and courses are summarised in our own words and linked, never copied.
