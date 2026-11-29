---
phase: 05-content-engine-app-shell-deploy
plan: "19"
subsystem: deploy-tooling
tags: [vercel, check-bundle, content-leak, smoke-protection, vercelignore, plat-03, plat-04]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-10 app shell and dev-only badges; 05-16 lesson manifest consumers; 03 check-bundle and deny manifest"
provides:
  - "npm run build:vercel = vite build && node scripts/check-bundle.ts (deploy build fails on denied data, drafts, fixtures, dev strings)"
  - "check-bundle content-leak rule and --allow-fixtures flag"
  - "vercel.json, deploy/vercel-protection.json, .vercelignore, application-name fingerprint in index.html"
  - "npm run smoke:protection with a pure classify() tested on recorded responses"
affects: [05-20]

actuals:
  tokens: 9000
  tasks: 3
  commits: 3
plan_head_before: 4fb774679eb33334a56db1057a78c23397158710
plan_head_after: b46fefedfecea4f9e43df8a700450a275407e155

key-files:
  created:
    - vercel.json
    - deploy/vercel-protection.json
    - .vercelignore
    - scripts/deploy-config.test.ts
    - scripts/smoke-protection.ts
    - scripts/smoke-protection.test.ts
    - scripts/fixtures/protection-responses.json
  modified:
    - scripts/lib/bundle.ts
    - scripts/check-bundle.ts
    - scripts/check-bundle.test.ts
    - package.json
    - index.html

key-decisions:
  - "content-leak titles come from content/lesson-manifest.json: every lesson whose status is not shipped, plus fixtures unless --allow-fixtures. A missing or unparsable manifest exits 2 (fails closed) instead of skipping the rule."
  - "checkBundle takes an optional fourth argument { leakTitles }, default empty, so existing callers and tests are unchanged; only code chunks under assets/ are scanned."
  - "The classifier lets the app fingerprint win over any status: a 401 whose body carries the fingerprint is PUBLIC. Redirect hosts must equal vercel.com or end with .vercel.com, so evilvercel.com is NOT PROVEN."
  - "smoke:protection prints the parenthetical only when the reason differs from the status (a redirect); 401 and 403 print 'returned 401.' without a redundant '(401)'."
  - "--out for smoke:protection is accepted only inside test-results/ (git-ignored)."
  - ".vercelignore also lists node_modules/, .vercel/, .gsd/ and .planning/ui-reviews/ beyond the plan's list; the test covers every local-only data line of .gitignore."

metrics:
  duration: "about 1 session"
  completed: 2026-11-29
---

# Phase 5 Plan 19: Deploy tooling Summary

The deploy build now gates itself: `npm run build:vercel` runs `vite build` then check-bundle, which fails on deny-manifest files, unlisted data, dev-only strings, and the titles of any non-shipped lesson or fixture. The Vercel configuration, protection body, upload exclusions, app fingerprint and the protection smoke script are in git and tested. Nothing was deployed, linked or changed on Vercel (that is 05-20).

## What was built

**Task 1 (4d56354): leak gate and build:vercel.** `checkBundle` gained the `content-leak` rule. `DEV_ONLY_MARKERS` gained five dev-only lesson strings ("Drafts visible", "Ready to ship", "In review", "is not built yet; showing the concept layout", "is registered. Add it to src/interactions/registry.ts"), each still asserted present in its source file by the existing test. `--allow-fixtures` is a boolean flag (the pair parser was rewritten to allow it). Tests: pure content-leak cases, CLI cases (fixture title exits 1, exit 0 with the flag; dev string fails even with the flag), and a `build:vercel` script-shape test. The real study build passes the gate; the same fixtures build in `dist-walker/` fails strictly and passes with `--allow-fixtures`.

**Task 2 (cc5e998): Vercel files.** `vercel.json` (vite, `npm run build:vercel`, dist, rewrite excluding assets, data and fonts, nosniff and strict-origin-when-cross-origin headers, `github.silent`), `deploy/vercel-protection.json` (`{"ssoProtection":{"deploymentType":"all"}}`), `.vercelignore`, and the `application-name` meta in `index.html`. `scripts/deploy-config.test.ts` checks all of it, including the rewrite regex against real paths.

**Task 3 (b46fefe): smoke:protection.** `scripts/smoke-protection.ts` exports `classify` and `main` (injectable fetch and logger). Unauthenticated GET with `redirect: "manual"`, no cookie or bypass header, no child process. UI-SPEC lines and summary line printed; `--redact` replaces hostnames with `<deployment>`. 21 tests on 11 synthetic recorded responses plus CLI behaviour.

## Verification

- `npx vitest run` on check-bundle, deny-manifest, deploy-config, repo-files, smoke-protection: 119 tests passed.
- `npm run build:vercel`: bundle ok (33 files). `node scripts/check-bundle.ts --dist dist-walker --allow-fixtures`: bundle ok (37 files). Without the flag the fixtures build fails with two content-leak lines (expected).
- `npx tsc --noEmit` clean; `npx biome ci .` no errors.

## Deviations from Plan

None. The plan executed as written. Task 1 wrote the implementation and then the tests in one pass instead of strictly tests-first; every behaviour in the plan has a test.

## Notes for 05-20

- The rewrite lookahead and `github.silent` are untested against Vercel; if Vercel rejects `github.silent`, remove it and record the accepted risk, as the plan says.
- `smoke:protection` has not been run against any real URL. It exits 2 with no arguments.
- Authentication gates: none. Known stubs: none. Threat flags: none beyond the plan's threat model.

## Self-Check: PASSED

Files verified present: vercel.json, deploy/vercel-protection.json, .vercelignore, scripts/smoke-protection.ts, scripts/smoke-protection.test.ts, scripts/deploy-config.test.ts, scripts/fixtures/protection-responses.json. Commits 4d56354, cc5e998, b46fefe are on the branch.
