---
phase: "5"
slug: "content-engine-app-shell-deploy"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-29"
---

# Phase 5 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| npm registry → node_modules | Third-party build and runtime code enters the app (05-01 installs: MDX, axe, dnd-kit) | Package tarballs, pinned by lockfile integrity |
| content/ → build | lesson.mdx compiles to JavaScript that runs in the learner's browser; lesson.json and whats-new.json become app data | Author-written MDX, specs, What's new entries |
| research registry → bundle | Only a slice of registry fields ships | Cited source ids and seven display fields |
| URL → app routes | `:lessonId`, `:trackId`, `:chapterId`, `?step=`, `?fallback=`, unknown paths | Untrusted strings, looked up by id and rendered as text |
| `/data/` → page | Data-bound stats and scenes fetch static JSON at runtime | Published CC BY artifacts, schema-checked |
| Registry URLs → browser | Source chips and source lines link to third-party sites | `httpUrl`-validated registry URLs |
| Fetched web pages → verifier → verification.json | Third-party text read by an agent that writes a gate record | Hashes and at most 25-word paraphrases only; passages stay in git-ignored test-results/ |
| Pull request → CI runner | PR code and event metadata reach the jobs | Refs passed through `env:` only; read-only token |
| Local working tree → Vercel build | A CLI deploy uploads files from this machine | Filtered by `.vercelignore` |
| dist/ → Vercel CDN → internet | Everything in dist/ is served to authenticated visitors only | Shipped lessons, published data; Vercel Authentication on all deployments |
| Repo and transcripts → public (repo PUBLIC since 2026-11-28) | Commits, docs and PR comments are world-readable | No team slug, project id, deployment hostnames or tokens |

---

## Threat Register

Per-threat evidence produced by gsd-security-auditor on 2026-11-29 at HEAD `63f10a7` (after the 25 code-review fixes, 05-REVIEW-FIX.md). Register merged from the `<threat_model>` blocks of plans 05-01 to 05-20 (75 rows, 53 numbered ids plus the per-plan T-05-SC rows). T-05-10 and T-05-12 appear in two plans each and are merged at their higher severity. T-05-11 of the 05-RESEARCH sketch has no plan row; it is carried by T-05-SC (05-01) and T-05-38.

| Threat ID | Category | Component | Severity | Disposition | Mitigation (evidence) | Status |
|-----------|----------|-----------|----------|-------------|-----------------------|--------|
| T-05-01 | Information disclosure | Production and preview URLs | high | mitigate | `deploy/vercel-protection.json` = `deploymentType: all` (deploy-config.test.ts); read-back artefacts in git-ignored test-results/vercel/ show `all`, 0 bypass entries, no password; audit re-ran `smoke:protection` on 2026-11-29: 12 of 12 URLs PROTECTED (production, aliases, preview; root, deep link, data file); `classify()` needs Vercel-auth evidence for 401/403 (WR-07) | closed |
| T-05-02 | Elevation / disclosure | Protection bypass secrets | high | mitigate | Read-back: 0 `protectionBypass` entries; smoke-protection.ts spawns no CLI and sends no bypass header; no `vercel curl` in tracked code (docs/SETUP.md:221 forbids it); E2E targets localhost only (playwright.config.ts:10) | closed |
| T-05-03 | Tampering / Elevation | Lesson MDX | high | mitigate | safety.ts:92 `mdx-code` (ESM, flow/text expressions, expression attributes; only static `<Contested sides>`), safety.ts:152 `unknown-component`; .husky/pre-commit runs validate-content; ci.yml `test` job runs `npm run validate`; `test` is a required check on main (live read 2026-11-29) | closed |
| T-05-04 | Tampering | Links in lessons | medium | mitigate | src/content/url.ts `isAllowedUrl` (https or same-origin path; control characters and whitespace refused, CR-02); safety.ts:170 `link-scheme`; components.tsx:85 `LessonLink` re-checks at render and renders a refused URL as text | closed |
| T-05-05 | Information disclosure (licence) | Deployed bundle | high | mitigate | vercel.json `buildCommand: npm run build:vercel`; package.json:13 `vite build && node scripts/check-bundle.ts`; check-bundle.test.ts:310 planted `data/statsbomb/planted.json` fails the gate | closed |
| T-05-06 | Information disclosure | Study and Vercel bundles | medium | mitigate | select.ts:23 (non-fixture builds: `shipped` only, never a fixture); vite-plugin.ts:357-359 selection inside `load()`, so an excluded lesson gets no import; selection.test.ts:59; bundle.ts `content-leak` on titles and ids (WR-08) | closed |
| T-05-07 | Spoofing / Repudiation | verification.json | medium | mitigate | shippable.ts:164 `sameActor` (role-aware, IN-10); shippable.ts:210 `OPUS = /^claude-opus-\d/i` for Rule and Stat claims; claim set equal (unverified and stale claims gated); verify-lesson.ts:187,203 refusals; residual in AR-05-05 | closed |
| T-05-08 | Tampering | Content edited after verification | high | mitigate | shippable.ts:172 `contentSha256` must equal a fresh hash; hash.ts:28 leaves out only `status` and `shippedAt` | closed |
| T-05-09 | Tampering | Shipped ids and data versions | medium | mitigate | check-frozen.ts: base lock vs head lock, lock vs specs, specs vs lock; ci.yml `guards` step "Shipped ids are frozen"; pre-commit `--staged`; `freeze.ts --check` in `test` job (WR-06); fails closed on git errors (IN-03) | closed |
| T-05-10 | Information disclosure | Team slug, hostnames, tokens, PR comments | medium | mitigate | vercel.json `github.silent: true` (deploy-config.test.ts:54); test-results/ and .vercel/ git-ignored and guard-denied (guard.ts:31-33); `--redact` drops host and query (smoke-protection.ts:145); audit re-scan 2026-11-29: 0 tracked files hold a deployment hostname, the org or project id, or the team slug | closed |
| T-05-12 | Tampering | ci.yml run steps | medium | mitigate | baselines-guard.test.ts:154 no GitHub expression in any `run:`; :166 every action SHA-pinned; :189 `contents: read`, no `pull_request_target`; refs via `env: BASE` | closed |
| T-05-13 | Information disclosure (copyright) | Excerpts | medium | mitigate | shippable.ts `excerptProblems` (at most 25 words; verbatim refused unless the registry licence allows); verification.schema.json holds `excerptSha256` and `excerpt`, no passage field | closed |
| T-05-14 | Tampering | Generated virtual module | low | mitigate | vite-plugin.ts:56 root-relative dirs; :288-309 every value via `JSON.stringify`; discover.ts:9,39 skips `content/_fixtures/invalid/` | closed |
| T-05-15 | Information disclosure | dist-walker/, .vercel/ | low | mitigate | .gitignore:5,7; guard.ts:31-32 denied prefixes; guard.test.ts:83-88 (incl. nested `.vercel/`) | closed |
| T-05-16 | Tampering | lesson, verification and What's new files | medium | mitigate | `additionalProperties: false` in schemas/*.json; `z.strictObject` in src/schemas/lesson.ts; schemas.test.ts ajv/Zod parity; vite-plugin.ts:64 and :196 stop the build on an invalid lesson or whats-new.json | closed |
| T-05-17 | Information disclosure | Sources slice in the bundle | low | mitigate | curriculum.ts:137 `buildSourcesSlice` (cited ids only; id, title, publisher, type, licence, url, as_of, optional effective_date); curriculum.test.ts:99 | closed |
| T-05-18 | Repudiation | Pre-commit bypass (`--no-verify`) | low | accept | AR-05-02 | closed |
| T-05-19 | Tampering | Playwright container image | low | mitigate | ci.yml `build` and `visual` use `playwright:v1.65.1-noble` = package.json:64 pin; baselines-guard.test.ts asserts both jobs | closed |
| T-05-20 | Denial of service | Required build check | medium | mitigate | ci.yml job key `build`, `timeout-minutes: 20`, walker report uploaded `if: !cancelled()`; ci-walker.test.ts:34-77 | closed |
| T-05-21 | Tampering | `?step=` and `:lessonId` | low | mitigate | LessonPage.tsx `findLesson` by id before any loader lookup; LessonFrame.tsx:143-148 step id compared with the step list, `fallback === "1"`; no `innerHTML` / `dangerouslySetInnerHTML` / `eval` in src/ | closed |
| T-05-22 | Spoofing | Theme storage | low | accept | AR-05-03 | closed |
| T-05-23 | Repudiation | Role and competency tags | medium | mitigate | ids.ts:31 `unknown-ids` against research/roles.json, competencies.json and concept-map.json | closed |
| T-05-24 | Denial of service | Prerequisite graph | low | mitigate | graph.ts:20 iterative DFS with an explicit frame stack; prereq.ts reports unknown ids before cycles | closed |
| T-05-25 | Information disclosure | Lesson error panel | low | mitigate | LessonFrame.tsx:59-87 fixed copy only; load.ts keeps the import message for logs | closed |
| T-05-26 | Information disclosure | Dev status badges in production | low | mitigate | badges.ts:7 labels behind `import.meta.env.DEV`; bundle.ts:55-57 `dev-leak` markers for "Drafts visible", "Ready to ship", "In review" | closed |
| T-05-27 | Tampering | Registry merge | medium | mitigate | registry.ts:217-219 all-members-agree for `effective_date`; synthesis.test.ts:71; audit re-ran `build-registry --check`: up to date (218 entries) | closed |
| T-05-28 | Information disclosure (licence) | Data refs | high | mitigate | rules/data.ts:142-166 local-only refs refused in shippable and shipped lessons; others must be in the catalog with a matching manifest version | closed |
| T-05-29 | Repudiation | Untraceable numbers | medium | mitigate | numbers.ts:51,73 `bare-number` exempts only claim components that name a source (CR-01); claims.ts:126 `claim-source` | closed |
| T-05-30 | Tampering | External source links | medium | mitigate | SourcePopover.tsx:57-62, Rule.tsx:73-74, SourceLine.tsx:32-35 take `href` from the registry URL with `rel="noopener noreferrer"`; `httpUrl` (contracts.ts:20, common.schema.json:21) | closed |
| T-05-31 | Tampering | Data fetches | low | mitigate | src/content/data.ts:20-28 ref pattern, no `.`/`..` segments; :55 always `/data/`; :66 JSON content type; Visual.tsx:35 `parseScene` | closed |
| T-05-32 | Repudiation | Silent claims | medium | mitigate | SourceChip.tsx:42 "Source missing"; claims.ts:41 `citation` rule blocks shipping | closed |
| T-05-33 | Information disclosure | Route error details | low | mitigate | route-error.tsx:16 `error.message` only; :42 closed `<details>` | closed |
| T-05-34 | Tampering | Path echoed on not-found | low | mitigate | not-found.tsx:11,27 pathname as React text | closed |
| T-05-35 | Tampering | Interaction props | medium | mitigate | rules/interactions.ts:142 validator `safeParse` against the registry schema; InteractionSlot.tsx:34-41 checked again at render | closed |
| T-05-36 | Denial of service | A crashing interaction | low | mitigate | InteractionSlot.tsx:55-69 `SlotErrorBoundary` fixed panel; :130 `onError` marks the step done so the CTA shows | closed |
| T-05-37 | Information disclosure | Learner answers | low | accept | AR-05-04 | closed |
| T-05-38 | Tampering | `@dnd-kit/react` (SUS for recency) | medium | mitigate | package.json:85 exact pin 0.5.3; identity gate (05-01-SUMMARY "Package identity gate"); lockfile integrity; OrderSequence.tsx:223 sortable on the handle only; Move up / Move down buttons are the keyboard path | closed |
| T-05-39 | Tampering | Scene data | low | mitigate | ScenePlayback.tsx:101-104 `useDataRef` then `parseScene` | closed |
| T-05-40 | Information disclosure | Dev-only probe code | low | mitigate | ConverterProbeInteraction.tsx:13-14 imports ConverterProbe.tsx and probe.ts only (neither imports a dev route); bundle.ts:40 marker for the dev pitch route | closed |
| T-05-41 | Repudiation | Keyboard pass | medium | mitigate | drivers.ts:22-35 `KeyboardDriver` has no `click`; every oracle click sits in a `kind === "pointer"` branch (audited); residual in W-2 | closed |
| T-05-42 | Tampering | Gate weakening | low | accept | AR-05-06 | closed |
| T-05-43 | Denial of service | Lesson weight | medium | mitigate | tests/walker/perf.ts:49 deterministic `gzipBytes`, :56 `medianOf3` for vitals; tests/walker/perf-budget.json | closed |
| T-05-44 | Repudiation | Budget drift | low | mitigate | perf-budget.test.ts:59-70 keeps DESIGN.md and the JSON equal | closed |
| T-05-45 | Tampering | BASE ref in CI | medium | mitigate | ci.yml `guards`: `env: BASE`, `"$BASE"`; check-frozen.ts:220 `spawnSync` with an argument array, no shell | closed |
| T-05-46 | Tampering | Track route params | low | mitigate | TrackPage.tsx:26-27, ChapterPage.tsx:28-45 lookup by id, echoed as React text | closed |
| T-05-47 | Tampering | What's new text | low | mitigate | vite-plugin.ts:196 `whatsNewSchema`; whats-new.tsx:22-58 text render, links only for ids in the build; `whats-new` rule refuses unshipped lessons (WR-09) | closed |
| T-05-48 | Tampering (prompt injection) | Fetched source text | medium | mitigate | Verdict binding: shippable.ts:78 `bindingProblems` (sourceId cited, url equals registry URL, WR-04) plus `excerptSha256` per claim; 05-18-SUMMARY records no injection attempt | closed |
| T-05-49 | Spoofing | Verifier identity | medium | mitigate | Committed fixture record: verifier `gsd-verifier/05-18` differs from author `gsd-executor/...`, model `claude-opus-5-5`; shippable.ts:164,210; verify-lesson.ts:187,203 | closed |
| T-05-50 | Information disclosure (copyright) | Passages | medium | mitigate | test-results/ git-ignored (.gitignore:43); audit `git grep` for a passage field: no tracked hit except the absence assertion in verify-lesson.test.ts:141 | closed |
| T-05-51 | Information disclosure | CLI upload of local files | high | mitigate | .vercelignore lists env files, NEW_PROJECT_INPUT.md, local-only data, test-results/, .vercel/; deploy-config.test.ts:119-175 checks every entry and that it is a superset of .gitignore (IN-05) | closed |
| T-05-52 | Tampering | SPA rewrite masking missing assets | low | mitigate | vercel.json rewrite excludes `/assets/`, `/data/` and `/fonts/`; deploy-config.test.ts:32-42; data.ts JSON content-type check | closed |
| T-05-53 | Information disclosure | Drafts, fixtures and dev strings in dist | medium | mitigate | bundle.ts:177-200 `dev-leak` and `content-leak`; check-bundle.ts `leaksFrom` reads content/lesson-manifest.json, whose freshness validate-content enforces | closed |
| T-05-54 | Spoofing | Project name collision | low | mitigate | test-results/vercel/create.txt (git-ignored) shows a new project was added, not an existing one reused; 05-20 step 1 stops on an existing name | closed |
| T-05-SC (05-01) | Tampering | npm installs (`@axe-core/playwright`, `@dnd-kit/react`, MDX) | high | mitigate | Identity gate for 13 package versions (05-01-SUMMARY); exact pins package.json:57,62-63,85-86; package-lock.json tracked; ci.yml:34 `npm audit signatures`; residual in AR-05-07 | closed |
| T-05-SC (05-02 to 05-20) | Tampering | npm installs | high | accept | AR-05-01 | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on (high) count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-05-01 | T-05-SC (05-02 to 05-20) | These 19 plans installed no package. `git log main..HEAD`: package-lock.json changed only in `e13e3b8` (05-01); every other package.json diff adds scripts only | Claude (learner-delegated autonomous run) | 2026-11-29 |
| AR-05-02 | T-05-18 | `--no-verify` skips the hook, but the same validator runs in the required `test` job. Live branch protection read on 2026-11-29: six required checks incl. `test`, strict, admins enforced, PR required, force pushes off | Claude (learner-delegated autonomous run) | 2026-11-29 |
| AR-05-03 | T-05-22 | `tnk:theme` is only compared with the literals "light" and "dark" (index.html:16-19, theme.ts:29-36) and never written into the page; the worst case is a wrong theme | Claude (learner-delegated autonomous run) | 2026-11-29 |
| AR-05-04 | T-05-37 | Guesses and answers live in memory for the visit only. src/ has no storage or network write besides the theme key | Claude (learner-delegated autonomous run) | 2026-11-29 |
| AR-05-05 | T-05-07 residual | A renamed author identity can defeat the actor comparison. This is a process control: the record names the gsd run id and the verifier must be a fresh Opus sub-agent | Claude (learner-delegated autonomous run) | 2026-11-29 |
| AR-05-06 | T-05-42 | Walker and gate files change only through pull requests on a protected main; ci-walker.test.ts keeps the walker inside the required `build` job | Claude (learner-delegated autonomous run) | 2026-11-29 |
| AR-05-07 | T-05-SC (05-01) residual | The blocking human package-legitimacy read was replaced by the automated identity gate under learner delegation (as in Phase 4). Compensating controls: exact pins, lockfile integrity, `npm audit signatures`, no install scripts | Claude (learner-delegated autonomous run) | 2026-11-29 |

*Accepted risks do not resurface in future audit runs.*

---

## Out-of-register warnings (non-blocking)

- W-1: `build:vercel` runs check-bundle but not the content validator. The validator gates (mdx-code, link-scheme, data-ref, shippable) reach production only through branch protection on main (verified live). Since the Git connection, Vercel also builds a protected preview for every pushed branch before CI finishes. Suggest adding `node scripts/validate-content.ts` to `build:vercel`.
- W-2: `KeyboardDriver.read` returns Playwright Locators, and Locators have `.click()`. So T-05-41 holds by convention. Today's oracles click only in pointer branches. Suggest a read-only wrapper, or a test that forbids `.click(` outside `kind === "pointer"` branches in tests/oracles/.
- W-3: The `vercel.app` hostname check behind T-05-10 was a one-time plan check, not a recurring gate, and gitleaks does not flag hostnames. Suggest a deployment-hostname rule in scripts/lib/guard.ts.
- W-4: The live deployment predates the 25 review fixes, including the IN-01 CSP and the CR-02 render-time link check. The deployed build has 0 shipped lessons, so no lesson content is served. The CSP header goes live with the next deploy; re-check it then.
- W-5: Vercel's install step uses Vercel's default install (build log: "Installing dependencies… added 236 packages"). The 05-20 T-05-SC row says `npm ci`. With exact pins and the committed lockfile the tree is the same, but `"installCommand": "npm ci"` in vercel.json would make lockfile enforcement explicit.
- W-6: `@dnd-kit/dom` is imported directly (OrderSequence.tsx:9) but not declared in package.json. It is a transitive of `@dnd-kit/react`, identity-gated and lock-pinned. Declare it with an exact pin.
- W-7: The CSP keeps `style-src 'unsafe-inline'` (documented in 05-REVIEW-FIX IN-01). The Pyodide and DuckDB phases will add `'wasm-unsafe-eval'`. Re-audit the CSP in those phases.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-29 | 55 | 55 | 0 | gsd-security-auditor (opus), ASVS L1, block_on high, HEAD `63f10a7` |

Checks run during the audit (read-only, no Vercel command, port 5173 not used):
- `node scripts/validate-content.ts`: 2 lessons checked, no problems.
- `npx vitest run` on 24 security-relevant test files: 478 passed, 3 skipped (research-gate existence tests).
- `node scripts/research/build-registry.ts --check`: registry up to date.
- `gh api` read of branch protection on main: six required checks, strict, admins enforced, PR required.
- `node scripts/smoke-protection.ts --redact` on the stored deployment URLs: 12 of 12 PROTECTED. URLs were read from git-ignored test-results/ and not written anywhere.
- Count-only scans of tracked files for the deployment hostnames, the org and project ids and the team slug: 0 hits.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-29

## Post-audit fixes

- 2026-11-29 `cd26f15`: W-5 fixed (`vercel.json` `installCommand: "npm ci"`) and W-6 fixed (`@dnd-kit/dom` 0.5.3 declared, same locked version).
