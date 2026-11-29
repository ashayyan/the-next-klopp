---
phase: 05-content-engine-app-shell-deploy
plan: "20"
subsystem: deploy
tags: [vercel, deployment-protection, smoke-protection, plat-03, plat-04]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-19 vercel.json, deploy/vercel-protection.json, .vercelignore, build:vercel, smoke:protection"
provides:
  - "Vercel project the-next-klopp with Vercel Authentication, scope All Deployments, set and read back before the first deploy"
  - "Protected production deployment (CLI) and protected preview deployment, both built with build:vercel (bundle ok: 33 files)"
  - "Git integration connected (production branch main); pull requests get Git previews"
  - "docs/SETUP.md Deploy (Vercel) section with redacted smoke results; ADR 0007 public-repo status note; README deploy commands"
affects: [05-VERIFICATION, every later phase's deploy]

actuals:
  tokens: 2000
  tasks: 3
  commits: 1
plan_head_before: d4c54fdcc6b6f3c27bb67192b25dc03d32202a86
plan_head_after: c3377e72792149771dfca2b7dbc1bc649b8f8b93

key-files:
  created: []
  modified:
    - docs/SETUP.md
    - docs/decisions/0007-branch-protection.md
    - README.md

key-decisions:
  - "Smoke ran on the production deployment URL, the production domain and every production alias (not only the printed deployment URL), because Standard Protection would leave exactly the production domain public."
  - "vercel link appended `.vercel` and `.env*` to .gitignore; reverted with `git checkout -- .gitignore`, since the existing rules already cover both and `.env*` would also ignore .env.example."
  - "vercel.json `github.silent` was accepted by Vercel; no change needed."
  - "Task 3 needed no learner action: `vercel git connect --yes` answered Connected (Vercel GitHub App already installed)."

metrics:
  duration: "6 min"
  completed: 2026-11-28
---

# Phase 5 Plan 20: Live Vercel deploy with protection proof Summary

The app is live on the learner's Vercel account behind Vercel Authentication for All Deployments, set and read back before the first deploy. An unauthenticated GET to production, a deep link, `/data/catalog.json`, the production domain and a preview all get a 302 to the Vercel login.

## What was done

**Task 1 (tracer, no tracked files).** In order, stopping on failure:
1. `vercel project create the-next-klopp`: created, nothing deployed.
2. `vercel api /v9/projects/the-next-klopp -X PATCH --input deploy/vercel-protection.json`: the response showed `ssoProtection {"deploymentType":"all"}`.
3. Read-back with `vercel project protection the-next-klopp --json` and `vercel api /v9/projects/the-next-klopp`. Both showed `deploymentType` `all`, `passwordProtection` null and 0 `protectionBypass` entries. `trustedIps` and `optionsAllowlist` were null. The node assertion exited 0.
4. Node `24.x` set (was `26.x`). `HUSKY=0` added for production and preview as a non-sensitive config var.
5. `vercel link --project the-next-klopp --yes`.
6. `vercel deploy --prod --yes` reached READY. The Vercel build log shows `HUSKY=0 skip install` and `bundle ok: 33 files`, which matches the local `npm run build:vercel` dry run.
7. Smoke: "smoke:protection: 3 of 3 URLs protected." on the deployment URL plus its deep link and data file. The same 3 of 3 on the production domain. 3 of 3 on every production alias listed by `vercel inspect`.

Tracer gate (auto mode): verify re-run passed, then expanded to Task 2.

**Task 2 (c3377e7).** `vercel git connect --yes` answered "Connected". The project now shows `link.type` github, production branch `main`, and still `all`, no password, no bypass. A preview was deployed with `vercel deploy --yes`: READY, target preview, `bundle ok: 33 files`. Smoke result: "smoke:protection: 1 of 1 URLs protected." (302 to the Vercel login). The docs commit holds the SETUP.md "Deploy (Vercel)" section, the ADR 0007 status note (the first line after `## Status` is still `Accepted`) and four README command rows. The branch was not pushed.

**Task 3 (no action).** Git connected in Task 2, so the GitHub App was already installed. No learner step was needed. `vercel project ls --json` exited 0 and lists the project.

## Redacted results

| URL kind | Verdict | Status |
|----------|---------|--------|
| Production deployment `/`, `/learn/fx-a-goal-in-ten-actions`, `/data/catalog.json` | PROTECTED x3 | 302 to Vercel login |
| Production domain, same three paths | PROTECTED x3 | 302 to Vercel login |
| All 3 production aliases `/` | PROTECTED x3 | 302 to Vercel login |
| Preview deployment `/` | PROTECTED | 302 to Vercel login |

Raw outputs, URLs and project JSON live only in git-ignored `test-results/vercel/` and `test-results/smoke-protection/`.

## Verification

- Task 1 automated verify: exit 0, summary 3 of 3.
- Task 2 automated verify: preview 1 of 1. `npx vitest run scripts/adr.test.ts` passed 38 tests. `git grep -i "vercel.app" -- docs README.md` found nothing.
- `git grep` for the team slug and `prj_` in tracked files: none. Only the plan and the research text mention `vercel.app` generically.
- `npm test`: 1908 passed, 11 skipped. `npx biome ci .`: no errors. Pre-commit validate-content: clean.
- Acceptance: `grep -c "public since 2026-11-28"` ADR 0007 = 1. `grep -c "smoke:protection"` docs/SETUP.md = 2. `git status --porcelain` shows nothing under `.vercel/` or `test-results/`.
- Never run: `vercel curl`, `--verbose`, `--generate=curl`, any bypass or shareable link.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Git Bash path conversion broke `vercel api`**
- **Found during:** Task 1 step 2
- **Issue:** MSYS rewrote `/v9/projects/...` into a Windows path. The CLI answered "Invalid arguments" (exit 2) and nothing changed on Vercel.
- **Fix:** prefix `MSYS_NO_PATHCONV=1`. This is documented in docs/SETUP.md.
- **Commit:** c3377e7 (docs)

**2. [Rule 1 - Bug] `vercel link` appended `.vercel` and `.env*` to .gitignore**
- **Found during:** Task 1 step 5
- **Issue:** the CLI edit was redundant with the existing `.vercel/` and `.env.*` rules. The `.env*` line would also ignore `.env.example`, and a CLI deploy uploads the working tree.
- **Fix:** `git checkout -- .gitignore` before the deploy. `.env.local` (a short-lived OIDC token written by the CLI) stays git-ignored and vercelignored, and it was never opened. This is documented in SETUP.md.

**3. [Rule 2 - Doc accuracy] SETUP.md GitHub table said PRIVATE**
- **Fix:** it now reads "PUBLIC since 2026-11-28", pointing at the ADR 0007 note.
- **Commit:** c3377e7

**4. [Rule 2 - Coverage] Smoke widened to the production domain and all aliases**
- The plan named only the printed production URL. The production domain is the URL that Standard Protection would leave open, so it was tested as well.

Task 1 made no commit because its outputs are git-ignored by design.

## Notes

- `npm run` echoes the full argv, so the npm header line printed unredacted hostnames in the executor transcript, not in any file. SETUP.md now advises `npm run --silent smoke:protection` or calling node directly when output is shared.
- Rewrite assumption A3: the deep link and data file both get the 302 before routing, so serving can only be confirmed by an authenticated browser. That is the learner's end-of-phase check.
- Authentication gates: none. Known stubs: none. Threat flags: none beyond the plan's register. The Git connection means pushes to `main` now auto-deploy production; protection covers it.

## Self-Check: PASSED

docs/SETUP.md, docs/decisions/0007-branch-protection.md and README.md are modified in c3377e7, and c3377e7 is an ancestor of HEAD. test-results/vercel/protection.json, prod-url.txt and preview-url.txt exist and are git-ignored.
