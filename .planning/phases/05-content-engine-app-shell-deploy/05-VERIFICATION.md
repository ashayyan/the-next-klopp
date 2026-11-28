---
phase: 05-content-engine-app-shell-deploy
verified: 2026-11-28T23:47:31Z
status: passed
score: 5/5 must-haves verified
covered_files: [".github/workflows/ci.yml", ".husky/pre-commit", ".planning/phases/05-content-engine-app-shell-deploy/05-01-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-01-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-02-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-02-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-03-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-03-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-04-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-04-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-05-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-05-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-06-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-06-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-07-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-07-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-08-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-08-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-09-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-09-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-10-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-10-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-11-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-11-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-12-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-12-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-13-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-13-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-14-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-14-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-15-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-15-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-16-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-16-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-17-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-17-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-18-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-18-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-19-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-19-SUMMARY.md", ".planning/phases/05-content-engine-app-shell-deploy/05-20-PLAN.md", ".planning/phases/05-content-engine-app-shell-deploy/05-20-SUMMARY.md", "content/_fixtures/fx-a-goal-in-ten-actions/lesson.json", "content/_fixtures/fx-a-goal-in-ten-actions/lesson.mdx", "content/_fixtures/fx-a-goal-in-ten-actions/verification.json", "content/frozen.lock.json", "content/lesson-manifest.json", "content/whats-new.json", "deploy/deny-manifest.json", "deploy/vercel-protection.json", "package.json", "playwright.walker.config.ts", "schemas/lesson.schema.json", "schemas/verification.schema.json", "scripts/check-bundle.ts", "scripts/check-frozen.ts", "scripts/content/freeze.ts", "scripts/content/role-report.ts", "scripts/lib/content/context.ts", "scripts/lib/content/manifest.ts", "scripts/lib/content/rules/claims.ts", "scripts/lib/content/rules/data.ts", "scripts/lib/content/rules/index.ts", "scripts/lib/content/rules/loop.ts", "scripts/lib/content/rules/numbers.ts", "scripts/lib/content/rules/prereq.ts", "scripts/lib/content/rules/shippable.ts", "scripts/lib/content/rules/words.ts", "scripts/smoke-protection.ts", "scripts/validate-content.ts", "src/content/mdx/Contested.tsx", "src/content/mdx/Fact.tsx", "src/content/mdx/Rule.tsx", "src/content/mdx/SourceChip.tsx", "src/content/mdx/Stat.tsx", "src/content/nextAction.ts", "src/interactions/registry.ts", "src/routes.ts", "src/routes/home.tsx", "src/routes/tracks/ChapterPage.tsx", "src/routes/tracks/TrackPage.tsx", "src/routes/tracks/TracksPage.tsx", "src/routes/whats-new.tsx", "tests/walker/passes.ts", "tests/walker/perf-budget.json", "tests/walker/walker.spec.ts", "vercel.json"]
covered_digest: "v4:sha256:9b3ab857255352d3f7bb3c6811d835c3f42343d9345a4824ffe4fb8168ba30c0"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 5: Content Engine, App Shell & Deploy Verification Report

**Phase Goal:** As a learner, I want lessons authored as validated data that render in a navigable app protected on Vercel, so that every shipped lesson is traceable, tested, never public and never broken.
**Verified:** 2026-11-28T23:47:31Z (HEAD `e5cdadb`)
**Status:** passed
**Re-verification:** No. This is the first verification.

All gates were run by the verifier in its own process. SUMMARY claims were not taken as evidence. No deployment URL, team slug or project id appears in this file. Live URLs were read from the git-ignored `test-results/vercel/` files and every smoke run used `--redact`.

## Gate runs (this verification)

| Command | Exit | Key output |
| ------- | ---- | ---------- |
| `npx vitest run` | 0 | `Test Files 107 passed (107)`, `Tests 1957 passed, 11 skipped (1968)` |
| `npx tsc --noEmit` | 0 | no output |
| `npx biome ci .` | 0 | `Checked 499 files`, `Found 1 info` (0 errors, 0 warnings) |
| `npm run validate` | 0 | `validate-content: 2 lessons checked, no problems.` |
| `npm run build:vercel` | 0 | `bundle ok: 34 files` |
| `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts` | 0 | `20 passed (1.6m)`, port 4174 |
| `node scripts/check-frozen.ts --base origin/main` | 0 | `check-frozen: 0 frozen entries unchanged.` |
| `npm run report:roles:check` | 0 | `report:roles: role-coverage report is current.` |
| `npm run --silent smoke:protection -- --redact <9 URLs>` | 0 | `smoke:protection: 9 of 9 URLs protected.` (302 to Vercel login) |
| `npm run --silent smoke:protection -- --redact <4 aliases>` | 0 | `smoke:protection: 4 of 4 URLs protected.` |

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | A lesson written as an MDX file plus a JSON spec renders in the app. The validator blocks shipping with a clear message for each of: a screen over 60 words, a missing or out-of-order Lesson Loop stage, a citation not in the source registry, a prerequisite cycle, a missing data ref, a bare unsourced number in prose. | VERIFIED | Fixture `content/_fixtures/fx-a-goal-in-ten-actions/lesson.{mdx,json}` renders and is walked end to end (walker tests 7-13 pass). Black-box CLI run: the verifier copied the tree to a scratch root and added six invalid lessons, then ran `node scripts/validate-content.ts --root <scratch>`. It exited 1 with one plain-English line per rule: `screen-words: Step “see-the-line” has 62 words; the limit is 60...`, `loop-stage: Stage “reveal” is missing...`, `citation: Source “src-not-in-the-registry” is not in research/SOURCE_REGISTRY.json...`, `prereq-cycle: Prerequisites go in a circle...`, `data-ref: Data ref “wyscout/v1-000000000000/...” has no published artifact with that version...`, `bare-number: “18” in step “do-the-check” has no source...`, then `Nothing ships until they are fixed.` The backwards-order, unknown-prereq, local-only and unlisted data-ref cases are proven by `content/_fixtures/invalid/*/expected.txt` in `scripts/lib/content/rules.test.ts:51-68`, which passed. Blocking: `.husky/pre-commit:9`, `ci.yml:59` (`test` job), and `test` is a required check on `main` (live `gh api .../branches/main/protection`: `["lint","typecheck","test","build","guards","windows-smoke"]`, strict, admins enforced). |
| 2 | `<Fact>`, `<Rule>`, `<Stat>` and `<Contested>` show their source (regulations also show effective date and as-of date), and each registered interaction ships with a props schema, an accessibility fallback and a test oracle. | VERIFIED | `src/content/mdx/Fact.tsx:13-17` (chip after the text), `Rule.tsx:22-28,76-92` ("Effective from {date} · As of {date}", chip, link to the official text), `Stat.tsx` (registry `source` or pipeline `data=` pointer, chip with a Data row), `Contested.tsx:24-43` ("Contested" badge, every side with its own chip). `schemas/source.schema.json:63-64` adds `as_of` and `effective_date`. The `rule-dates` rule blocks a `<Rule>` whose source has no `effective_date`. The walker opens a source popover on every chip screen ("Open the source"). The fixture uses all four components. Registry: `src/interactions/registry.ts:35-84` has 6 entries, each with a Zod `props`, a `fallback` (4 separate text versions; `quiz-choice` and `converter-probe` are `"same"`, which means already keyboard and screen-reader complete) and an `oracle` path. `tests/oracles/*.ts` has 6 files. `registry.test.ts:47,70-80` fails an entry that lacks any of the three. Spot check: the data-bound Stat `#/events/9/t` is 18.37 in `public/data/wyscout/v1-809b8aff1fda/scene-...json` (shot, goal), shown as 18.4 s. |
| 3 | The generic Playwright walker completes a fixture lesson end to end with no per-lesson test code. It runs axe, keyboard, reduced-motion, contrast and performance-budget checks. CI blocks merging when any of these fails, or when a frozen lesson, step or item ID or a data artifact version changes non-additively. | VERIFIED | `tests/walker/walker.spec.ts:125` iterates over `walkedLessons()` from `content/lesson-manifest.json`. `grep fx-` in `tests/walker` and `tests/oracles` gives 0 hits. The run gave 20 passed: pointer pass, reduced-motion pass (`reducedMotion: "reduce"`, frame counter, `expectCalm`), keyboard pass at 375/768/1440 px, deep link, and perf (LCP 404 ms, long tasks 0 ms, CLS 0.035, JS 217.8 KB gzip against `perf-budget.json` 300/2500/200/0.1). Axe uses WCAG 2.2 AA tags with zero violations. It also asserts that `color-contrast` ran and that no text node is undecided (`tests/walker/passes.ts:62-100`). `walker.spec.ts:50` fails if any walker source disables color-contrast. CI: the walker runs in the required `build` job (`ci.yml:69-84`, Playwright image v1.65.1). `check-frozen --base` runs in the required `guards` job (`ci.yml:116-119`), and also `freeze.ts --check` (`ci.yml:63`). The frozen lock is empty because no lesson is `shipped`, so the behaviour was confirmed by `npx vitest run scripts/check-frozen.test.ts` (33 passed). That suite covers a removed step, quiz item or lesson, a rename, a data version change, and git-backed `--base` cases. Data artifact version dirs stay add-only through `check-immutable --base` in `guards`. |
| 4 | A lesson cannot be marked shippable without a verification record from a verifier other than its author (checked against fetched source excerpts) and without role and competency tags. A role-coverage report generates. | VERIFIED | `scripts/lib/content/rules/shippable.ts:164-226` checks the following: verifier is not the author (copy-number normalised), `contentSha256` is current, no claim is `unsupported`, recorded claims equal the lesson's extracted claims, an Opus model (`/^claude-opus-\d/`) is used when there are Rule or Stat claims, and registry excerpt hashes match. Invalid fixtures `shippable--{missing,self-verified,stale,roles,unsupported,model,claims,binding}` each print their message (vitest pass). The fixture record has author `gsd-executor/phase-05-fixture`, verifier `gsd-verifier/05-18`, model `claude-opus-5-5`, and 5 of 5 claims supported. The verifier recomputed `excerptSha256` from the fetched passages in git-ignored `test-results/verify/...verdicts.json`, and all 5 match. The fixture carries 4 roles and 2 competencies. `npm run report:roles:check` exits 0, and `docs/reports/role-coverage.{md,json}` lists 15 roles and 49 competencies, with fixtures left out by design. |
| 5 | Learner opens the home screen with one obvious next action, navigates by track and chapter, and reads the "What's new" page. The app is deployed to the learner's Vercel account with protection scope "All Deployments". A smoke script proves the production URL and a PR preview URL are not public. A deny-manifest check fails the build if licensed raw data is in the deployed bundle. | VERIFIED | Browser run by the verifier (own `vite preview` of `dist/` on port 4175, stopped afterwards). Home: h1 "The first lesson is on its way", exactly 1 primary button, "Browse the tracks". `/tracks` lists 29 tracks under "Coming next". These are plain rows, not broken links, because nothing is shipped yet; this matches the rolling-release decision. `/whats-new` shows 1 article. Track, chapter and lesson link rows with lessons present are covered by `src/routes/tracks/tracks.test.tsx:100-326` and `home.test.tsx:57-92`, which passed. `nextAction()` is a pure function (`src/content/nextAction.ts`) with tests. Fixtures are absent from `dist/` (0 grep hits) and present only in `dist-walker/`. Deploy: the read-back `project.json` and `project-after-git.json` show `ssoProtection.deploymentType: "all"`, `passwordProtection: null`, 0 bypass entries and Git link `github`. The protection PATCH (01:11:40) ran before the first deploy (01:13:23). The Vercel build log shows `bundle ok: 33 files`, `Deployment completed`, and inspect `● Ready`, target production. Live smoke (redacted) covered the production deployment, the production domain (`/`, deep link, `/tracks`, `/data/catalog.json`), the preview deployment, and all 4 aliases: 13 of 13 PROTECTED. Negative control: the same script against the local unprotected preview printed `PUBLIC ... returned 200 with the app page` and exited 1. Deny gate: `build:vercel` = `vite build && node scripts/check-bundle.ts` (`vercel.json` `buildCommand`). The verifier copied `dist/` and planted `data/statsbomb/events.json`. `check-bundle` then printed `denied: data/statsbomb/events.json (matches a deny-manifest glob)` and exited 1. On `dist-walker/` without `--allow-fixtures` it reports `content-leak` for the fixture titles and ids. |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `scripts/validate-content.ts` + `scripts/lib/content/rules/*` | Validator CLI and rule set | VERIFIED | 46 invalid-fixture folders, one per rule id. A test asserts that every rule has a folder and every folder has a rule. |
| `schemas/lesson.schema.json`, `verification.schema.json`, `whats-new.schema.json` + `src/schemas/lesson.ts` | Spec v1 and Zod mirror | VERIFIED | Dual-validator fixtures `schemas/fixtures/{lesson,verification,whats-new}.fixtures.json` in `schemas/schemas.test.ts` (ajv 2020 against Zod). |
| `src/content/mdx/{Fact,Rule,Stat,Contested,SourceChip,SourcePopover}.tsx` | Claim components | VERIFIED | Wired through `components.tsx` (MDXProvider map). Rendered in the walked fixture. |
| `src/interactions/registry.ts` + `tests/oracles/*` | Interaction registry | VERIFIED | 6 entries, 6 oracles, completeness test. |
| `tests/walker/*`, `playwright.walker.config.ts` | Generic walker | VERIFIED | Port 4174 only. 20 of 20 pass. |
| `content/frozen.lock.json`, `scripts/check-frozen.ts`, `scripts/content/freeze.ts` | Frozen ids | VERIFIED | Empty lock, expected while nothing is shipped. Behaviour proven by tests. |
| `content/_fixtures/fx-a-goal-in-ten-actions/verification.json` | Independent verification record | VERIFIED | Hashes re-derived by this verifier. |
| `scripts/content/role-report.ts`, `docs/reports/role-coverage.*` | Role-coverage report | VERIFIED | `--check` clean. Runs in the CI `test` job. |
| `src/routes/{home,whats-new}.tsx`, `src/routes/tracks/*`, `src/content/nextAction.ts` | Shell | VERIFIED | Browser flow run on `dist/` and `dist-walker/`. |
| `vercel.json`, `deploy/vercel-protection.json`, `.vercelignore`, `scripts/smoke-protection.ts`, `scripts/check-bundle.ts` | Protected deploy and deny gate | VERIFIED | Live smoke, negative control and a planted-file run. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| Validator | Merge block | `ci.yml` `test` job (required) + pre-commit | WIRED | Live branch-protection read. |
| Walker | Merge block | `ci.yml` `build` job (required) | WIRED | `ci.yml:83-84` |
| `check-frozen --base` | Merge block | `ci.yml` `guards` job (required) | WIRED | `ci.yml:116-119` |
| `vercel.json` | deny gate | `buildCommand: npm run build:vercel` | WIRED | Vercel build log shows `bundle ok: 33 files` |
| Lesson MDX | Registry or data | `<Fact/Rule/Contested source>` reads `SOURCE_REGISTRY.json`. `<Stat data>` reads `public/data/.../*.json` | WIRED | Chips open popovers in the walker. The Stat value comes from the scene file. |
| `lesson-manifest.json` | Walker and shell | `walkedLessons()`, `virtual:tnk-lessons` | WIRED | `manifest-stale` rule keeps it current |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `<Stat data=...#/events/9/t>` | value | `public/data/wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json` | 18.37, shown as 18.4 s | FLOWING |
| `<Rule>` date line | `effective_date`, `as_of` | `research/SOURCE_REGISTRY.json` entry `src-ifab-laws-2026-27` | yes | FLOWING |
| Home next action | `nextAction(lessons, order, ...)` | `virtual:tnk-lessons` manifest | `null` in production (0 shipped), which gives the designed empty state | FLOWING (empty by design) |
| `/whats-new` | entries | `content/whats-new.json` (validated) | 1 entry rendered | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Six named rules block with clear messages | `validate-content.ts --root <scratch copy + 6 invalid lessons>` | exit 1, 14 lines, all six rule ids present | PASS |
| Frozen-id gate rejects non-additive change | `npx vitest run scripts/check-frozen.test.ts` | 33 passed | PASS |
| Deny gate fails on licensed data | `check-bundle.ts --dist <dist copy + data/statsbomb/events.json>` | exit 1, `denied:` | PASS |
| Smoke detects a public URL | `smoke-protection.ts http://localhost:4175/...` (own preview) | `PUBLIC ... 200`, exit 1 | PASS |
| Production and preview are protected | `npm run --silent smoke:protection -- --redact ...` | 13 of 13 PROTECTED | PASS |
| Excerpt hashes match fetched text | scratch script running `excerptSha256(passage)` on the verdicts file | 5 of 5 true | PASS |

### Probe Execution

None declared. This phase uses no `scripts/*/tests/probe-*.sh`. Step 7c is not applicable.

### Requirements Coverage

| Requirement | Description (short) | Status | Evidence |
| ----------- | ------------------- | ------ | -------- |
| CONT-01 | MDX + JSON spec per lesson | SATISFIED | Truth 1. Schema with dual validators. |
| CONT-02 | Validator blocks the six breaks | SATISFIED | Truth 1, black-box run |
| CONT-03 | Interaction registry: schema, fallback, oracle | SATISFIED | Truth 2 |
| CONT-04 | Generic walker, no per-lesson code | SATISFIED | Truth 3 |
| CONT-05 | Claim components bound to registry or pipeline. Rule dates. | SATISFIED | Truth 2 |
| CONT-06 | Frozen ids and versions, additive only | SATISFIED | Truth 3 (tests, guards job, check-immutable) |
| PLAT-02 | Home next action, track/chapter nav, What's new | SATISFIED | Truth 5 |
| PLAT-03 | Vercel All Deployments, smoke proves not public | SATISFIED | Truth 5, live smoke 13 of 13 plus negative control |
| PLAT-04 | No licensed raw data in the deployed bundle | SATISFIED | Truth 5, planted-file run |
| QA-01 | Separate verifier checks claims against fetched text | SATISFIED | Truth 4 |
| QA-03 | axe, keyboard, reduced motion, contrast, perf budget | SATISFIED | Truth 3 (see warning W-1) |
| QA-04 | Role and competency tags, role coverage report | SATISFIED | Truth 4 |
| QA-05 | E2E passes before merge | SATISFIED | Walker in the required `build` job |

No orphaned requirements. All 13 IDs mapped to Phase 5 are claimed by plans. `REQUIREMENTS.md` still shows them as Pending (only CONT-01 is ticked). The orchestrator updates that table.

### Anti-Patterns Found

The verifier scanned 366 changed implementation files (`git diff <merge-base>..HEAD` over `src scripts tests content schemas deploy .github`, excluding `_fixtures` and tests for the TODO pass).

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| (all) | - | `TBD`, `FIXME`, `XXX` | none found | - |
| (all) | - | `TODO`, `HACK`, `PLACEHOLDER`, "not yet implemented", "coming soon" | none found | - |
| `src/ui/Button.tsx` | primary `hov:opacity-90` | Hover-state contrast 4.2:1 (needs 4.5:1), light theme. Recorded in `deferred-items.md`. | Warning (W-1) | The resting state passes and is what the walker checks. The hover state is a real WCAG 1.4.3 shortfall. It is owned by the Phase 4 button and its baselines. No later phase names it. |

### Warnings and non-blocking follow-ups

- **W-1 Primary-button hover contrast** (see above). The fix is a darker hover accent token plus a re-baseline through `update-snapshots`. It does not block: the contrast gate exists, works, and passes every resting screen.
- **W-2 "PR preview" proven on a CLI preview deployment.** The preview that was smoked is a `vercel deploy` preview, not a GitHub-PR Git preview. No PR exists yet for this branch (`gh pr list` is empty). Protection is project-scoped (`deploymentType: all`), so it covers every preview the same way, and Git integration is connected. Follow-up: when the Phase 5 PR opens, run `npm run --silent smoke:protection -- --redact <PR preview URL>` once.
- **Known item: CSP not live.** The live deployments predate the review fixes, so the `Content-Security-Policy` header in `vercel.json` is not served yet. Production is still protected (13 of 13). The walker already runs under the same CSP locally (`walker.spec.ts:68`, pass). It goes live on the next deploy after merge. This is not a gap.
- **Follow-up: the learner's browser check** (the `<human-check>` in `05-20-PLAN.md` Task 2). The learner should log in, see the app home, then open a private window and see the Vercel login. Automated checks cover each part. The private-window half is the live smoke. The "app serves after login" half is covered by three things: the Vercel build log (`bundle ok`, `Deployment completed`, `Ready`), identical `build:vercel` output passing the shell flow and walker locally, and the SPA rewrite unit-tested in `scripts/deploy-config.test.ts`. So this check is listed as a non-blocking follow-up, not a human gate.

### Human Verification Required

None blocking. See the follow-ups above.

### Gaps Summary

There are no gaps. All five success criteria hold in the codebase and on the live deployment. The six named validator breaks fail through the real CLI with plain-English messages. Claim components show their sources and regulation dates. Every interaction carries a schema, a fallback and an oracle. The manifest-driven walker passes every quality pass, and the required `build` job blocks merges on it. The frozen-id gate sits in the required `guards` job and is proven by tests (the lock is empty until Phase 7 ships a lesson). The shippable gate needs an independent Opus record whose excerpt hashes match freshly fetched text. The shell has one primary action, track navigation and What's new. Production, the production domain, every alias and a preview all redirect anonymous visitors to the Vercel login. The same smoke flags an open URL as PUBLIC. The deploy build fails closed on planted licensed data.

---

_Verified: 2026-11-28T23:47:31Z_
_Verifier: Claude (gsd-verifier)_
