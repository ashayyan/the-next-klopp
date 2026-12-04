# External Integrations

**Analysis Date:** 2026-12-04

## APIs & External Services

**Football data (offline, pipeline only):**
- Wyscout open data - goals and moments; committed derived output in `data/wyscout/v1-809b8aff1fda/` and published to `public/data/wyscout/`, catalog `public/data/catalog.json`
- StatsBomb open data - recipe `pipeline/src/klopp_pipeline/recipes/statsbomb_shot.py` (attribution required)
- Allow-list of sources: `pipeline/sources.allow.json`; recipes in `pipeline/src/klopp_pipeline/recipes/`; clip moments `pipeline/clips/moments.json`
- Client: `kloppy` 3.19.1. Fetch runs through `pipeline/src/klopp_pipeline/net.py`. No keys.

**Video:**
- YouTube via `youtube-nocookie.com` iframe (CSP `frame-src` in `vercel.json`); learner local clips via file picker (`src/watch-gym/LocalClipPicker.tsx`). No API keys.

## Data Storage

- IndexedDB (Dexie) database `tnk`, 8 tables, `src/progress/db.ts`, only opened by `src/progress/store.ts`
- Backup: JSON export/import `src/progress/export.ts`, `src/progress/backup.ts`, schema `schemas/progress-export.schema.json`
- Static data: `public/data/**`, validated by manifest (`pipeline/src/klopp_pipeline/manifest.py`)
- Content files: `content/` (lessons, glossary, scenes, roles, PFSA, placement, watch-gym), frozen ids `content/frozen.lock.json`
- Feedback: dev/preview middleware `POST /__tnk/feedback` writes `feedback/*.jsonl` (`scripts/lib/feedback/plugin.ts`); never in a production build
- Caching: none

## Authentication & Identity

None in-app (single local learner). Vercel Authentication on All Deployments (ADR 0004, `deploy/vercel-protection.json`, `scripts/smoke-protection.ts`).

## Monitoring & Observability

- Errors: none external; route `ErrorBoundary` (`src/routes/route-error.tsx`)
- Logs: console only

## CI/CD & Deployment

- Hosting: Vercel (`vercel.json`, CSP + security headers)
- CI: GitHub Actions `.github/workflows/ci.yml` jobs lint, typecheck, test, walker (sharded), build, coverage, guards, windows-smoke, pipeline, visual; `.github/workflows/update-snapshots.yml` for Linux baselines
- Local gates: `.husky/pre-commit`, `commit-msg`, `pre-push` (runs coverage gate at push level)
- Secret scan: `.gitleaks.toml`, `.gitleaksignore`
- Coverage gate: `scripts/coverage/check.ts`, level `push` (pre-push) and `ship` (CI on PRs to main); data in `docs/coverage/` (`atoms.json`, `brief-items.json`, `requirements.json`, `phases.json`, `ownership.json`, `waivers.json`, generated `coverage-matrix.json|md`); reads `NEW_PROJECT_INPUT.md` hash locally; compares to `origin/main` via git

## Environment Configuration

- `.env.example` present; `.env.local` and `LOCAL_MEDIA_DIR`-style paths stay local
- No secrets in repo

## Webhooks & Callbacks

None incoming or outgoing.

---

*Integration audit: 2026-12-04*
