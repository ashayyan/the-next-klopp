---
phase: "7"
slug: "golden-lesson-track-0"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-30"
---

# Phase 7 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| content tree → build | `lesson.json` status and `reference` decide which lessons, placement questions and role cards a build ships | Authored content; draft or unverified content must not reach `dist/` |
| fetched web page → verifier → repo | An Opus verifier reads third-party pages and writes `verification.json` | Untrusted page text; only a hash and a paraphrase of at most 25 words are kept |
| verification record → shippable gate | The validator trusts a record to let a lesson, the placement file or the role cards ship | Self-attested JSON (ADR 0017) |
| import file → IndexedDB | An imported export may carry forged `placement` or `goals` rows | Untrusted JSON, size-capped and strict-Zod-parsed (Phase 6 path) |
| IndexedDB → placement map, `/goals`, `/roles` | A row that passed the schema may still name ids this build does not know | Learner-owned rows |
| URL → routes | `:partId`, `?role=`, `?skip=quick`, `?step=` | Untrusted strings, compared literally against build data |
| learner free text → storage → render | `why` (280) and `when` (60) on `/goals` | Free text, rendered as React text only |
| registry, job-ad and PFSA sources → learner copy | Third-party facts and links reach the learner | Paraphrase plus registry links; licence flags decide what may be copied or fetched |
| walker → feedback folder | The walker preview writes confusion notes | Synthetic notes, OS temp folder only |
| branch → main | Frozen ids compared at the merge base | Ids that stored answers and picks point at |
| repo → public | The repo is public | ADR, playbook, planning files; no screenshots or reports |
| npm registry → node_modules | Reserved T-07-SC row on every plan | No install in this phase |

---

## Threat Register

Built from the `<threat_model>` sections of 07-01..07-21-PLAN.md (50 threat ids T-07-01..T-07-50, plus the reserved T-07-SC row that every plan repeats). Verified against HEAD `b79196c` (after the code-review fixes in 07-REVIEW-FIX.md and ADRs 0016 to 0018). The gates were re-run at `17bbb30` after the parallel casino-link fix (ea99a25, ADR 0019); see W-3. ASVS L1, so the test is "the mitigation is present at the right file"; boundary placement was also checked where the review had found a gap.

| Threat ID | Category | Component | Severity | Disposition | Mitigation evidence | Status |
|---|---|---|---|---|---|---|
| T-07-01 | Elevation | `selectLessons` reference clause | high | mitigate | scripts/lib/content/select.ts:29-37 the `reference` clause sits only in the `includeFixtures` branch; :38 study and Vercel builds keep `shipped` non-fixture lessons only; select.test.ts:61-95; selection.test.ts:66-80 (study build: no lesson that is not shipped); rules/structure.ts:160-180 `reference-unique`; lib/bundle.ts:226-243 `content-leak` gate; `node scripts/check-bundle.ts` on dist: "bundle ok: 125 files" | CLOSED |
| T-07-02 | Tampering | Published Wyscout scene used by the do step | medium | mitigate | tests/walker/layers.spec.ts:115-134 recomputes sha256 of every data ref and compares it with `public/data/catalog.json`; the walker runs in CI (ci.yml:84); data/ and public/data/ untouched since base | CLOSED |
| T-07-03 | Info disclosure | Feedback mirror probe | low | mitigate | tests/walker/feedback-dir.ts:7 OS temp folder; playwright.walker.config.ts:6,28 hands it to the preview as `TNK_FEEDBACK_DIR`; layers.spec.ts:142-150,320 reads that folder with a synthetic note; `feedback/` git-ignored (.gitignore:41) | CLOSED |
| T-07-04 | Repudiation | Placement answers as unverified claims | high | mitigate | content/placement/placement.json:3 `status: "draft"` (left out of dist); rules/placement.ts:217-312 `placement-verified` (no record, wrong file, author as verifier :246, hash drift :249, non-Opus :252, time order :256, read mode :278, excerpt rules :292, stale and missing claims); scripts/content/verify-content.ts:299-304 refuses author-as-verifier and non-Opus; `contentFileSha256` binds the record to the file | CLOSED (residual AR-07-03) |
| T-07-05 | Info disclosure (legal) | PFSA course page text | medium | mitigate | placement.json `pfsa.courses` holds names, ids and later-track only (8 entries); registry `src-pfsa-course-list` has `derivative: no`, `redistribute: no`, `automated_access: no`; the record marks `pfsa/courses` `read: "not-read"` (content/placement/verification.json); `contentReadProblem` (rules/shippable.ts:380-391) fails a claim on that source unless it is `manual-check` | CLOSED (residual AR-07-04) |
| T-07-06 | Tampering | Prompt injection in pages fetched while drafting | low | mitigate | Records are `z.strictObject` (src/schemas/lesson.ts:230-240, contentVerification.ts:42-69): no passage field, `excerpt` max 300 chars and 25 words (shippable.ts:311-328); 0 `passage` keys in any committed record; the separate verifier re-reads the sources | CLOSED |
| T-07-07 | Tampering | Stepper and drag input | low | mitigate | src/interactions/pitch-size/model.ts:84-100 `clampSize`, `nextSize` keeps the previous value on non-finite input, :103-106 `constrainCorner`; the shared conversion returns null on a non-finite matrix (src/pitch/drag.ts:97-104, Phase 6); model.test.ts | CLOSED |
| T-07-08 | Tampering | `<SizeStill show>` attribute | low | mitigate | rules/safety.ts:170-176 closed `SIZE_STILL_SHOWS` list gives `unknown-component` (fixture `unknown-component--size-still`); src/content/mdx/SizeStill.tsx:22-23 `isSizeStillShow`, else renders nothing | CLOSED |
| T-07-09 | Tampering / DoS | Forged `placement` or `goals` row in an import | medium | mitigate | src/progress/schema.ts:32-36 kebab key regex, :62 and :84-87 64-entry cap, :99 closed action enum, :111 `why` at most 280, :114 `when` at most 60, :126-137 row union; export.ts:25 20 MB cap, :209-224 guarded parse, strict `progressExportSchema`; export.test.ts:295 "a forged placement row is damaged and writes nothing" | CLOSED |
| T-07-10 | Tampering | `:partId` route parameter | low | mitigate | src/routes/start/PlacementPart.tsx:611-614 `partById` against the build's parts, else `<Navigate>` to the intro; src/placement/content.ts:38-40 | CLOSED |
| T-07-11 | Info disclosure | Placement answers | low | accept | AR-07-01 | ACCEPTED |
| T-07-12 | Elevation | Draft placement content in the study build | medium | mitigate | select.ts:48-51 `selectContent` (study and Vercel: `shipped` only); lib/content/vite-plugin.ts:664-676 applies it to placement and role cards; select.test.ts:105-120; independent grep of `dist/` for placement question text and item ids: none (dist-walker has them, as designed); `build:vercel` now runs the validator first (package.json:13) | CLOSED |
| T-07-13 | Repudiation | Inferred reporting lines presented as fact | high | mitigate | src/schemas/roleCards.ts:52,58 `stated` flag per line, `notStated` for silent fields; rules/role-cards.ts:189-204 refuses a line with no registry source (0 unsourced lines in content/roles/role-cards.json); :262-340 `role-cards-verified`; lib/content/contentClaims.ts:121 puts "stated by a source" or "typical" into the claim the verifier judges | CLOSED (residual AR-07-03) |
| T-07-14 | Info disclosure (legal) | Copied job-ad text | medium | mitigate | rules/role-cards.ts:43,239-257 word caps (purpose 30, line 15; data max 25 and 11); :339 `excerptProblems` on every record claim (25-word cap, quote licence); verify-content.ts:364-368 `copiesPassage` refuses an 8-word lifted run when the licence forbids quoting (shippable.ts:283-304, regexes fixed in 2c66ee3); longest excerpt in a shipped record: 25 words | CLOSED |
| T-07-15 | Repudiation | Regulation figures in props outside claim wrappers | medium | mitigate | src/interactions/pitch-size/model.test.ts:30-43 pins 90/120/45/90 and 105 x 68; the first 07-11 Opus run caught a props-text issue (lesson stayed draft, fixed in 85f3fa7), then 9 of 9 claims supported (content/tracks/t01-the-game/part-a/pitch-dimensions/verification.json, `gsd-verifier/07-11`, claude-opus-5-5) | CLOSED |
| T-07-16 | Tampering | ConnectRow concept ids | low | mitigate | rules/ids.ts:72-82 `unknown-ids` closes `<ConnectRow concept>` to the concept map; src/content/mdx/ConnectRow.tsx:20-25 links only to a shipped lesson that lists the concept, else a plain "Coming next" row | CLOSED |
| T-07-17 | Tampering | Stored `placement.pfsa.courses` from an import | low | mitigate | src/placement/pfsa.ts:69-79 drops course ids the build does not know; :97-109 names and track titles come from the build; schema.ts:79 `courses` kebab, max 12 | CLOSED |
| T-07-18 | Tampering | Stored `placement.overrides` | low | mitigate | schema.ts:94 closed enum `known` or `new`; src/placement/state.ts:112-126 reads overrides only for concepts the build lists | CLOSED |
| T-07-19 | Info disclosure | PFSA answer | low | accept | AR-07-02 | ACCEPTED |
| T-07-20 | Tampering | Prompt injection in pages the 07-09 verifier fetches | medium | mitigate | verify-content.ts:5-25 writes only `test-results/verify/` (git-ignored, .gitignore:47; 0 tracked files under it); strict record schema (no passage); the record holds a hash and a paraphrase of at most 25 words | CLOSED |
| T-07-21 | Repudiation | Author grading own placement content | high | mitigate | verify-content.ts:299-304 refuses author-as-verifier and non-Opus; placement.ts:246,252 re-checks on every validate; committed record: author `gsd-executor/07-02`, verifier `gsd-verifier/07-09`, model `claude-opus-5-5` | CLOSED (residual AR-07-03) |
| T-07-22 | Tampering | Prompt injection in job-ad and article pages | medium | mitigate | Same controls as T-07-20 (role-card record: 61 claims, longest excerpt 24 words, 0 passage keys) | CLOSED |
| T-07-23 | Repudiation | Inferred lines presented as stated | high | mitigate | lib/content/contentClaims.ts:121 the verifier judges the stated flag; role-cards.ts:262-340 `role-cards-verified` re-checks on every validate (author, Opus, hash, time, read mode, excerpt); committed role record: 61 claims | CLOSED (residual AR-07-03) |
| T-07-24 | Tampering | Prompt injection in regulation pages | medium | mitigate | Same controls as T-07-20 (pitch-dimensions record: 9 claims, longest excerpt 25 words) | CLOSED |
| T-07-25 | Repudiation | Author grading own Rule and Stat lesson | high | mitigate | scripts/content/verify-lesson.ts:187 author-as-verifier refusal, :203 `needsOpus` for Rule and Stat; shippable.ts:198,244 re-check on every validate; records: pitch-dimensions by `gsd-verifier/07-11`, the-lesson-loop by `gsd-verifier/07-19`, both Opus, authors differ | CLOSED (residual AR-07-03) |
| T-07-26 | Tampering | `?role=` parameter | low | mitigate | src/routes/roles/RolesPage.tsx:85-87 `cardOf(asked)`; :190 the status line names the default card's title, never the asked string | CLOSED |
| T-07-27 | Tampering | Stored `primaryRole` | low | mitigate | RolesPage.tsx:83 `cardOf(goals?.primaryRole)?.id`: no card, no badge; src/progress/goals.ts:13-25 `safeParse`, empty value on failure | CLOSED |
| T-07-28 | Tampering | Source links on role cards | low | mitigate | RoleCard.tsx:10,80,175 `SourceChip`; src/content/mdx/SourcePopover.tsx:57-63 `rel="noopener noreferrer"`, `target="_blank"`; the scheme is closed upstream by the registry schema (scripts/research/lib/research-io.ts:51 `https?` only; all 220 registry urls are `https`). See W-5: the chip path does not re-run `isAllowedUrl` | CLOSED |
| T-07-29 | Info disclosure | ADR 0015 and the playbook in a public repo | medium | mitigate | The phase diff of docs/ and .planning/ holds no learner name, Vercel slug, vercel.app URL, email or local path; neither file names the brief; no `MASTER_PROMPT` file is tracked | CLOSED |
| T-07-30 | Tampering | Shipped lesson changed after verification | high | mitigate | shippable.ts:206-207 `contentSha256` compared on every validate; `node scripts/validate-content.ts`: "6 lessons checked, no problems"; `check-frozen --base 77fe1be`: "84 frozen entries unchanged"; CI ci.yml:59,119 | CLOSED |
| T-07-31 | Tampering (stored XSS) | `why` and `when` text | medium | mitigate | No HTML sink anywhere in `src/` (no `dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`; none added in the phase diff); src/routes/goals/IfThenPlan.tsx:70-71 `maxLength`, :90 preview as React text; WhyField.tsx:40-41 `maxLength`; goals.test.tsx:88-92 `<b>evening</b>` renders escaped; schema.ts:111,114 caps in Zod | CLOSED |
| T-07-32 | Tampering | Forged goals row in an import | low | mitigate | schema.ts:106-122 strict goals value, equal roles refused; goals.ts:13-25 an invalid row reads as empty; src/routes/goals/model.ts:56-77 role ids drawn only if the build knows them | CLOSED |
| T-07-33 | Info disclosure | Personal goals text | medium | mitigate | Written only through `writeGoals` to IndexedDB (goals.ts:28-38); no `localStorage`, `sendBeacon` or network call added (phase diff scan); CSP `connect-src 'self'` (vercel.json:14-15); walker profiles goals-filled.json and goals-set.json hold synthetic text; `the-next-klopp-progress-*.json` git-ignored (.gitignore:45) | CLOSED |
| T-07-34 | Tampering | Replica components writing real progress or feedback | medium | mitigate | src/interactions/app-replica/replicas.tsx takes demo props and imports no store; replicas.test.tsx:179-181 asserts `getProgressStore` is never called; no `fetch` or `onSave` in the folder | CLOSED |
| T-07-35 | Repudiation | Role tags invented to pass the gate | medium | mitigate | shippable.ts:122-142 `needsRoles` exempts only concepts in track `t00-start-here` with empty roles and competencies (WR-C-07 fix, e309b2b); mixed, football and unlisted cases tested | CLOSED |
| T-07-36 | Tampering | `ReplicaFrame` frame attribute | low | mitigate | rules/safety.ts:183-203 closed `REPLICA_FRAMES` and callout modes; src/content/mdx/ReplicaFrame.tsx:20-21 returns null for an unknown value | CLOSED |
| T-07-37 | Tampering | Activity `route` values | low | mitigate | src/schemas/activities.ts:23 `z.enum(ACTIVITY_ROUTES)`; rules/activities.ts:8 validates the file once per run; rows link through the router | CLOSED |
| T-07-38 | DoS | Shell budget growth | low | mitigate | lib/content/vite-plugin.test.ts:404 activities slice under 1 KB; tests/walker/perf-budget.json unchanged since base (shell 220, lesson route 300 KB gzip); measured shell 211.3 KB, tightest lesson route 299.9 KB (07-REVIEW-FIX.md) | CLOSED |
| T-07-39 | Repudiation | Overstated learning-science claims | medium | mitigate | the-lesson-loop record: 3 of 3 Facts supported by `gsd-verifier/07-19` (Opus); the Cepeda claim was re-worded to what the abstract states after the first run found it unsupported (deferred-items.md) | CLOSED |
| T-07-40 | Tampering | Stage card stepIds | low | mitigate | src/interactions/loop-steps/stages.test.ts pins each stepId to a real golden step; the validator now also checks `source`, `stepId` and `scene` (a78a852, rules/interactions.ts) | CLOSED |
| T-07-41 | Tampering | `?skip=quick` typed by hand | low | mitigate | src/content/runtime/LessonFrame.tsx:205 exact-word match; stages.ts:54-70 `finishIndex` and `isFinishScreen` (WR-A-01 fix); LessonFrame.tsx:384-385 `showCta` shows Continue or Finish only once the screen's interaction is done, so the lock-in answers are still required | CLOSED |
| T-07-42 | Tampering | Malformed placement row read by hand on home | low | mitigate | src/progress/homeSnapshot.ts:101-111 `placementStartedOf` checks types, never throws | CLOSED |
| T-07-43 | DoS | Home route growth | low | mitigate | src/progress/lazy-imports.test.ts:92,202 refuses a static placement or schema import in home and its snapshot; perf-budget.json as T-07-38 | CLOSED |
| T-07-44 | Tampering | Prompt injection in 07-19 papers | medium | mitigate | Same controls as T-07-20; playwright.walker.config.ts:25 preview on `--port 4174 --strictPort`, never 5173 | CLOSED |
| T-07-45 | Repudiation | Author verifying own lesson | high | mitigate | verify-lesson.ts:187; shippable.ts:198; port rule as T-07-44; the-lesson-loop and how-the-app-works records name `gsd-verifier/07-19` against authors `gsd-executor/07-17` and `/07-15` | CLOSED (residual AR-07-03) |
| T-07-46 | Tampering | Renamed placement item id orphaning stored attempts | high | mitigate | scripts/check-frozen.ts:24-25,47-55,142-147 compares part and item ids at any status (ADR 0018); content/frozen.lock.json holds `placement` and `roleCards` sections; `check-frozen --base 77fe1be`: "84 frozen entries unchanged"; `content:freeze --check`: current; CI ci.yml:63,119 | CLOSED |
| T-07-47 | Tampering | Shipped lesson edited after verification | high | mitigate | Same gate as T-07-30; the shipped lesson.json files changed only `status` and `shippedAt` at ship (07-13 and 07-20 summaries); validate passes | CLOSED |
| T-07-48 | Info disclosure | Screenshots and review reports | medium | mitigate | `git ls-files` (1615 files): nothing under `test-results/`, `playwright-report/`, `feedback/`; no image added or changed since base (the only tracked images are the Linux baselines under tests/visual/__baselines__/, Phase 3 onward); .gitignore:47-48, .vercelignore:41-42; `guard-files --tracked`: 1615 ok. See W-1 for one stray untracked screenshot | CLOSED |
| T-07-49 | Tampering | Weakening gates to pass | medium | mitigate | perf-budget.json, deploy/, .github/, vercel.json, .gitignore and .vercelignore have no diff since base; `build:vercel` was tightened (package.json:13 adds `validate-content`); no `.skip`, `.todo` or `.fixme` added, no test file deleted; the one widened limit is `order-sequence` 3-6 to 3-8 items (the loop has 8 stages), planned in 07-17-PLAN.md:105 and tested; its word limit is unchanged | CLOSED |
| T-07-50 | Tampering | Unknown ids inside a schema-valid placement row | low | mitigate | src/placement/state.ts:79-90 `latestCells` walks the build's items only (`Object.hasOwn` guard); :112-126 `conceptStates` likewise; src/placement/content.ts:42-44 `conceptOf` uses `Object.hasOwn`; ids are never rendered raw | CLOSED |
| T-07-SC | Tampering | npm installs (all 21 plans) | high | mitigate | `git diff 77fe1be..HEAD` shows no change to package-lock.json, pipeline/, `*.lock`, .npmrc or .nvmrc; package.json differs by one scripts line (`build:vercel`); CI keeps `npm audit signatures` and `npm audit --omit=dev --audit-level=high` (ci.yml:34-35) | CLOSED |

Totals: 51 rows, 49 mitigate (all CLOSED), 2 accept (both ACCEPTED), 0 open.

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale |
|---|---|---|
| AR-07-01 | T-07-11 | Placement answers persist in this origin's IndexedDB by design (extends AR-06-01). No network write was added: the phase diff adds no `fetch`, `sendBeacon` or `localStorage` use, and CSP is `connect-src 'self'` (vercel.json:14-15). They leave the machine only through the learner's own export, which is git-ignored by name. |
| AR-07-02 | T-07-19 | The PFSA answer is course ids only, stored in `placement.pfsa` in the same origin. Exported only by the learner. |
| AR-07-03 (residual) | T-07-04, T-07-13, T-07-21, T-07-23, T-07-25, T-07-45 | A content or lesson verification record is evidence of a process, not proof of one (ADR 0017). Verifier id, model string and times are free text, and the hash recipe is public, so a careful hand-written record passes every structural check. Compensating controls that exist in code: author-as-verifier and non-Opus refusals, content-hash binding, `fetchedAt <= verifiedAt <= now`, the 25-word and quoting checks on every claim, the `read` field (`automated-fetch`, `manual-check`, `not-read`), and the shippable gates re-run on every validate and in CI. Residual trust sits with branch protection (ADR 0007), pull request review and the learner reading shipped items. It cannot be closed without a signing root; ADR 0017 rejects one for now. |
| AR-07-04 (residual) | T-07-05 | An agent read the PFSA course page while drafting (07-02, 2026-11-29), and an earlier 07-09 record carried an automated-looking fetch time for it (07-REVIEW.md WR-C-01), before its terms of use were read (2026-11-30; now `automated_access: no`). No script in the repo fetches any source (grep of scripts/, src/, tests/: only loopback and localhost fetches, none added in this phase), only course names and the page link are stored, and the current record says `not-read` with the verdict `unsupported`. The helper now refuses a verdict on an `automated_access: no` source unless a person read it (`--manual-check`), and the validator fails an automated record of one. The `pfsa/courses` claim keeps placement from shipping until a person reads the page. The registry `read` note still says "read on 2026-11-29"; a person should re-check it by hand. |

---

## Out-of-register warnings (non-blocking)

- W-1: `.gsd/glyph-1440.png` (a screenshot dated 2026-11-28) is untracked and not git-ignored: `.gsd/` is in .vercelignore:59 only, and `.planning/ui-reviews/` is protected by its own nested .gitignore. A `git add -A` would commit the PNG into a public repo. It was not committed. Add `.gsd/` to .gitignore or delete the file.
- W-2 (IN-C-05, not fixed): `content/tracks/t00-start-here/activities.json` and the home "Find your starting point" action ship even while `placement.json` is a draft, and `check-bundle` has no marker for placement or role-card strings. Draft placement text is kept out of the study build by `selectContent` alone. This audit grepped `dist/` (built 2026-11-30 08:00) for four question texts and the item ids: no hit. Extend `check-bundle` with a few distinctive placement and role-card markers so a later change cannot leak silently.
- W-3 (casino link, resolved after the audited HEAD): at `b79196c`, `src-breakingthelines-watch-space` was cited by draft placement item `watch-one-team`, and the page carries a sponsored casino link (registry notes said so). It was never in `dist/` because placement is a draft. Commit ea99a25 re-cited the item to `src-premier-league-counter-pressing-explained` (registry `automated_access: conditional`), marked the old source `unsuitable: gambling-promotion` in the registry, and added the `source-suitable` content rule (scripts/lib/content/rules/suitable.ts, ADR 0019). Re-checked at `17bbb30`: `check-frozen` 84 entries unchanged, `content:freeze --check` current, `validate-content` no problems, suitable.test.ts and placement.test.ts 43 passed. No shipped content cites the old source.
- W-4: Placement stays `draft` and cannot ship until (1) a fresh Opus verifier re-reads `watch-one-team`, which changed in ea99a25 and so stales the record, (2) a person reads the PFSA page by hand, (3) a fresh Opus verifier re-records with `--manual-check src-pfsa-course-list`, and (4) the status flips. `placement-verified` only runs when `status` is `shipped` (rules/placement.ts:220), so the gate is idle while the file is a draft. That is the intended state (ADR 0018).
- W-5: `SourcePopover` renders `entry.url` without calling `isAllowedUrl` (src/content/mdx/SourcePopover.tsx:57-63). The registry schema (research-io.ts:51) and the all-`https` registry carry the protection. The plan text for T-07-28 names `isAllowedUrl`; calling it at render time would be a cheap defence in depth.
- W-6 (IN-C-02, IN-C-01, not fixed): placement option ids are not frozen, so renaming `b` in a shipped item would silently re-grade stored answers. Role titles come from `research/roles.json` outside the content hash, so a title change does not stale the record. IN-C-06: the pitch-size and loop-steps oracles import their expected values from the component model. IN-A-03: `readPlacement` repairs a bad row outside a transaction.
- W-7: Carried from Phase 6: W-2 `reuseExistingServer: !ci` is still at playwright.walker.config.ts:29 (a hand-started server on 4174 without `TNK_FEEDBACK_DIR` could write into the real `feedback/`, which is git-ignored). CSP still lacks `wasm-unsafe-eval` for the later Pyodide and DuckDB phases.
- W-8: The no-fetch rule for `automated_access: no` sources is enforced for the verifier helper and the validator. An agent that uses its own web tool outside the helper is not stopped by code; that is process, and AR-07-04 records the one known case.
- Flaky tests logged in deferred-items.md (`legend.spec.ts:36`, `routes.test.ts`, `answers.spec.ts:107`, `pitch-size.spec.ts:192`) are timing issues with no security bearing.

---

## Unregistered flags

None. Every 07-*-SUMMARY.md `## Threat Flags` section that exists says "None" or "None beyond the plan's register", and none names a new attack surface. 07-REVIEW.md found no critical security finding; its two critical items are one integrity bug (the goals "when or where" text was dropped, CR-A-01 and CR-B-01), fixed in e1fde9d.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-30 | 51 | 51 (49 verified, 2 accepted) | 0 | gsd-security-auditor (sonnet), ASVS L1, block_on high |

Checks run:

- `git ls-files` (1615 tracked): no `test-results/`, `playwright-report/`, `feedback/`, progress export, `.env` (only `.env.example`, no values), raw data, parquet, sqlite or video; no image outside tests/visual/__baselines__/; no StatsBomb data file (only `pipeline/src/klopp_pipeline/recipes/statsbomb_shot.py` and its test); data/ and public/data/ hold only the published Wyscout scene and catalog, unchanged since base.
- `git diff 77fe1be..HEAD` (376 paths) on package.json, package-lock.json, pipeline/, vercel.json, deploy/, .github/, .gitignore, .vercelignore: only the `build:vercel` line changed (tightened).
- Secret scan of the phase diff: no key, token or private-key pattern (3 prose hits in planning text). Network scan: no `fetch`, `http(s).request`, `sendBeacon` or external URL added to scripts/, src/ or tests/ outside test fixtures. HTML-sink scan of `src/`: none.
- `node scripts/guard-files.ts --tracked`: 1615 ok. `node scripts/validate-content.ts`: 6 lessons, no problems. `node scripts/check-bundle.ts`: "bundle ok: 125 files"; `--dist dist-walker --allow-fixtures`: "bundle ok: 150 files". `node scripts/check-frozen.ts --base 77fe1be`: 84 entries unchanged. `node scripts/content/freeze.ts --check`: current.
- `dist/` grep: no placement question text or item id, no fixture id, no `src-breakingthelines` or casino string. `dist-walker/` holds them, as designed.
- 23 security-relevant vitest files, 536 tests passed (select, placement, role-cards, shippable, reference, safety, verify-content, check-bundle, check-frozen, guard, deploy-config, repo-files, export, lazy-imports, goals, placement store and state, app-replica, pitch-size model, url).
- Cross-check of every committed `verification.json` against the registry: the only claim on an `automated_access: no` source is `pfsa/courses`, recorded `not-read`; the three shipped lesson records and the role-card record cite none. The three role-card sources that refused an automated fetch (07-10) are cited only by invalid test fixtures.
- Scope note: while this audit ran, another agent held uncommitted edits to the placement file, the registry and the content rules, and committed them as ea99a25 and 17bbb30 right after. Facts that depend on those files (placement status, registry licence values, the casino flag) were first read from `b79196c` with `git show`. The vitest, validate and bundle runs above ran on the working tree that held those edits and passed. The audit commit sits on top of 17bbb30. `dist/` was built at 08:00, before ea99a25, and was not rebuilt (a build writes to the repo tree); the placement draft state is unchanged by that commit.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-30
