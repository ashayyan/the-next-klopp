---
phase: "5"
slug: "content-engine-app-shell-deploy"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-28"
audited: "2026-11-29"
---

# Phase 5 — Validation Strategy

> Completed by the Nyquist audit on 2026-11-29. Every mapped command was run on the phase branch; no new test was needed.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (unit/integration) + Playwright 1.65.1 (walker, `playwright.walker.config.ts`, port 4174) |
| **Config file** | `vitest.config.ts`; `playwright.config.ts`; `playwright.walker.config.ts` |
| **Quick run command** | `npx vitest run scripts/lib/content src/content src/interactions schemas` |
| **Full suite command** | `npx vitest run && npm run validate && npm run build && node scripts/check-bundle.ts && node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts` |
| **Estimated runtime** | ~20 s vitest, ~90 s walker |

---

## Sampling Rate

- **After every task commit:** quick run command (+ `npm run validate`)
- **After every plan wave:** full suite command
- **Before `/gsd-verify-work`:** full suite green, CI six required checks green, `npm run review:screens` on fixture build routes
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| CONT-01 | spec validates (ajv = Zod); MDX and spec step parity; fixture renders all screens | unit + e2e | `npx vitest run schemas scripts/lib/content` + walker | ✅ `schemas/schemas.test.ts`, `scripts/lib/content/steps.test.ts` | ✅ green |
| CONT-02 | each rule has a failing fixture with exact message; validate exit codes; word-count parity | unit + integration + e2e | `npx vitest run scripts/lib/content scripts/validate-content.test.ts` + `npm run validate` | ✅ `rules.test.ts`, `rules/*.test.ts`, `validate-content.test.ts` | ✅ green |
| CONT-03 | every registry id has props schema, fallback, oracle | unit | `npx vitest run src/interactions` | ✅ `registry.test.ts`, per-interaction tests, `tests/oracles/*` | ✅ green |
| CONT-04 | walker completes every manifest lesson with no per-lesson code | e2e | `npx playwright test -c playwright.walker.config.ts` | ✅ `tests/walker/walker.spec.ts` | ✅ green (20 passed) |
| CONT-05 | claim chips resolve; Rule shows effective and as-of; Stat data states; `effective_date` additive | unit (jsdom) | `npx vitest run src/content/mdx schemas scripts/research` | ✅ `claims.test.tsx`, `source.fixtures.json`, `registry.test.ts` | ✅ green |
| CONT-06 | frozen removal/rename/version change fails; additions pass | unit + integration | `npx vitest run scripts/check-frozen.test.ts scripts/content/freeze.test.ts` | ✅ | ✅ green |
| PLAT-02 | `nextAction()`; routes; home, tracks, chapter, What's new; coming-next not a link | unit | `npx vitest run src/content/nextAction.test.ts src/routes.test.ts src/routes` | ✅ `home.test.tsx`, `tracks.test.tsx`, `whats-new.test.tsx` | ✅ green |
| PLAT-03 | protection classifier on recorded responses (401/403 needs Vercel evidence; redaction) | unit | `npx vitest run scripts/smoke-protection.test.ts scripts/deploy-config.test.ts` | ✅ | ✅ green (live part: Manual-Only) |
| PLAT-04 | `build:vercel` fails on planted denied file; fixture and dev-only leak markers | integration | `npx vitest run scripts/check-bundle.test.ts scripts/deny-manifest.test.ts` + `node scripts/check-bundle.ts` | ✅ | ✅ green (bundle ok: 34 files) |
| QA-01 | missing record / verifier equals author / stale hash / unsupported / mismatch / non-Opus each fail | unit | `npx vitest run scripts/lib/content/rules/shippable.test.ts scripts/content/verify-lesson.test.ts` | ✅ | ✅ green |
| QA-03 | axe zero violations; keyboard at 3 widths; reduced motion; perf budgets | e2e | walker | ✅ `tests/walker/passes.ts`, `perf.ts`, `perf-budget.json`, `scripts/design/perf-budget.test.ts` | ✅ green |
| QA-04 | role report regenerates; `--check` drift; unknown role or competency fails | unit | `npx vitest run scripts/content/role-report.test.ts` + `npm run report:roles:check` | ✅ | ✅ green |
| QA-05 | walker runs in required `build` job (container, step, job key unchanged) | config test | `npx vitest run scripts/ci-walker.test.ts` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

Audit run (2026-11-29): vitest 107 files / 1966 passed / 11 skipped; `npm run validate` 2 lessons, no problems; `report:roles:check` current; `check-bundle` ok on `dist/`; walker 20 passed on the fixtures build. Gaps found: 0. Tests added: 0.

---

## Wave 0 Requirements

- [x] `schemas/lesson.schema.json`, `verification.schema.json`, `whats-new.schema.json` + fixtures
- [x] `content/_fixtures/invalid/<rule>/` one per validator rule id
- [x] `scripts/lib/words.ts` shared `countWords` + parity test
- [x] `playwright.walker.config.ts`, `tests/walker/*`, `tests/oracles/*`
- [x] fixtures build for `/learn/fx-…` (`build:fixtures`, `dist-walker/`)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Production and PR preview URLs refuse unauthenticated requests | PLAT-03 | needs a live Vercel deployment and a logged-in learner | `npm run smoke:protection -- --redact <prod-url> <preview-url>`. Last verified run recorded in 05-VERIFICATION.md (13 of 13 protected, local negative control reports PUBLIC and exits 1; URLs redacted). Re-run after any deploy change. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 240s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-11-29
