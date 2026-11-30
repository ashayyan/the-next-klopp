---
phase: 07-golden-lesson-track-0
fixed_at: 2026-11-30T00:00:00Z
review_path: .planning/phases/07-golden-lesson-track-0/07-REVIEW.md
iteration: 1
findings_in_scope: 18
fixed: 17
skipped: 0
no_change_needed: 1
info_fixed: 6
status: partial
---

# Phase 07: Code Review Fix Report

**Source review:** `.planning/phases/07-golden-lesson-track-0/07-REVIEW.md`
**Scope:** all Critical and Warning findings (CR-A-01 = CR-B-01 as one fix; WR-A-01..04, WR-B-01..05, WR-C-01..08), plus trivial Info findings.
**Where verification ran:** the main checkout on branch `gsd/phase-07-golden-lesson-track-0` (no worktree). Gates were run from this tree, so the numbers reproduce from it.

## Summary

- In scope: 18 (1 critical, 17 warning, counting CR-A-01 and CR-B-01 once)
- Fixed: 17 (WR-C-01, WR-C-02 and WR-C-05 are fixed in code or gate; their content or identity parts are skipped with reasons below)
- No change needed: 1 (WR-A-04)
- Skipped entirely: 0
- Info fixed: 6 of 14

## Fixed Issues

| Finding | Status | Commit | What changed |
|---|---|---|---|
| CR-A-01 / CR-B-01 | fixed | e1fde9d | `goalsValueSchema` plan `action` is optional (Zod and `schemas/progress-export.schema.json`); `goalsOf` stores the plan once either field is set, so "When or where" is never dropped and the "Saved" toast no longer misreports. Tests: goals model, stored round trip. Logic change: requires human verification. |
| WR-A-01 | fixed | 0f49dca | `isFinishScreen` (`index >= finishIndex`) in `stages.ts`, used by `LessonFrame`; unit test over both modes. |
| WR-A-02 | fixed | df4d61f, bb193b8 | `pitch-size` compares against the clamped start (`origin`); `pitchSizeProps.start` refuses a start whose goal line is not shorter than the touchline. Test fails before the fix (snap case). bb193b8 completes the test's typed props. |
| WR-A-03 | fixed | 848f0f3 | Text tap-pitch `skip` clears zone, area and side picks and remounts the Selects. No unit test: the repo has no DOM test environment, so a click path cannot be rendered. |
| WR-B-01 | fixed | 790a764 | Unknown stored role ids are kept in the form (`keptPrimary`, `keptSecond`) and written back until the learner picks that Select again. Test added. |
| WR-B-02 | fixed | 715eb90 | `flushOnHide` flushes a waiting save on `pagehide` and on `visibilitychange` to hidden; tested with fake targets. |
| WR-B-03 | fixed | 39c0122 | Review and Session loaders let a failed spec chunk reject to the route error boundary ("Reload page"); store read failures stay "empty". Review loader test fails before the fix. Session path has no loader test (needs a seeded due card). |
| WR-B-04 | fixed | cfce7f2 | `PfsaCard` ignores a second save or skip while one runs (ref guard) and disables the quiet button. No unit test (no DOM). |
| WR-B-05 | fixed | d35a773 | Goals page always leaves "Loading" (`catch` + `finally`); Roles page falls back to an empty goals value. No unit test (no DOM). |
| WR-C-01 | fixed (gate) | b926e79 | `sourceInfo` shows `automatedAccess`; `--record` refuses a source whose registry `automated_access` is `no` unless named by `--manual-check`. Tests added. Content part skipped, see below. |
| WR-C-02 | fixed (partial) | 0013ae5 | Validator requires `fetchedAt <= verifiedAt <= now` (5 min skew) for placement and role-card records; ADR 0017 records the residual trust. The commit-identity rule is not added (see below). |
| WR-C-03 | fixed | 8eb07ea | `excerptProblems` runs on every claim of placement and role-card records (rule ids `placement-verified`, `role-cards-verified`; no new rule id, so no new fixture folder). |
| WR-C-04 | fixed | eb99b93 | `verify-content --record` refuses an excerpt that copies a run of 8 or more passage words when the licence forbids quoting. The validator still cannot see a lifted quote after the fact (only the hash is stored); the doc comment says so. |
| WR-C-05 | fixed (gate) | 8a4c276 | Placement worksheet claim text lists the wrong options and a zone's vertices. Claim ids and the content hash do not move. Content re-verification skipped, see below. |
| WR-C-06 | fixed | c5179f0 | `build:vercel` is `node scripts/validate-content.ts && vite build && node scripts/check-bundle.ts`; the pinned test, README and SETUP updated (tightened, not loosened). |
| WR-C-07 | fixed | e309b2b | App-meta exemption needs `concept.track === "t00-start-here"`. Test with `short-sessions-first`. |
| WR-C-08 | fixed | a78a852 | `loop-steps` `source`, each `stepId` (and its stage) and `scene` are validated by `npm run validate`. Tests over the real loop lesson. |

### Info findings fixed

| Finding | Commit |
|---|---|
| IN-A-01 pitch-size drag honours `snap` | 3738cea |
| IN-A-04 one `TRACK_ZERO` (in `tracks.ts`) | f6fdcbe |
| IN-B-01 remove unused `PLAN_WHEN_WORD` (the `planReady` duplicate in `IfThenPlan` is left) | 63255c8 |
| IN-B-04 stable `citations` list in `PfsaCard` | adfbfba |
| IN-C-03 `verify-content --record` schema failure is a refusal, not a stack trace | 20169f8 |
| IN-C-04 answer-position cap is `ceil(n/3) + 1` (9 of 22) | 2f0525b |

## No change needed

### WR-A-04: classification from one answered item

The code already matches the locked rule. `07-RESEARCH.md` Pattern 1 gives `classifyConcept(cells)` over the latest answered cells, "This is D-20 stated for n items (the CONTEXT rule for n = 1 is the special case)", and decision 2 of the research recommendation says "Classifier = D-20 generalised to n items". `src/placement/classify.ts` is that function verbatim. D-20 (`07-CONTEXT.md`): "known = every item correct and 'I'm sure' ... not checked = no item answered". Changing `classifyConcept` or the offer to wait for every item would change a locked decision; left to the human. If wanted, the narrow hardening is `quickCheckOffer` requiring every item of a concept answered.

## Skipped Issues (content part, needs a human or fresh Opus verification)

- **WR-C-01, re-verify `pfsa/courses` by hand.** The committed record carries an automated-looking `fetchedAt` for a source whose terms forbid automated access. The record was not rewritten or re-dated. A person must read the PFSA course page in a browser, then an Opus verifier re-records `content/placement/verification.json` with `--manual-check src-pfsa-course-list`. This is a content-hash-bearing record and was not faked.
- **WR-C-05, fresh Opus verification of placement choice items.** The existing record never saw the wrong options or a zone's vertices. The worksheet now shows them; the placement file and its record were not touched. Re-run `--worksheet placement` and have an Opus verifier re-record.
- **WR-C-02 (a) commit-identity guard and (b) `verifiedAt >=` content last-commit time:** not added. Every commit in this repository has one git identity, so (a) would fail honest records; (b) races the commit that adds a content file and its record together. Recorded in ADR 0017.

## Fresh Opus verification (WR-C-01, WR-C-05), 2026-11-30

A separate Opus verifier (claude-opus-5-5) re-read every placement claim from a fresh `--worksheet placement` (25 claims, options and zone corners included). Earlier verdicts were not reused. Sources were fetched with an honest `Claude-User` agent after a robots.txt check. No source whose registry `automated_access` is `no` was fetched. No 403 or crawler challenge was worked around.

**Outcome: no new record was written.** `content/placement/verification.json` and `placement.json` are unchanged. Two items need an author fix and one needs the learner. The verifier does not author content.

| Claim | Verdict | Why |
|---|---|---|
| 22 items | supported | Each correct answer is stated by the cited source, and each wrong option is contradicted by it or absent from it. Zone corners check out against Law 1: `half-space-tap` y 13.84 to 24.84 = 34 − (3.66 + 16.5) and 34 − (3.66 + 5.5) on a 68 m width. `offside-zone-tap` x 85 to 105 follows from Law 11.1. |
| `law1-touchline-range` | unsupported (second correct answer) | Law 1 §4 sets the international touchline at 100 m minimum and 110 m maximum. Option b ("100 m and 110 m") is therefore also a Law 1 limit pair, and the question does not exclude international matches. **Author fix:** qualify the question (for example "for most matches"), or replace option b with a pair that Law 1 does not set. |
| `watch-one-team` | unsupported (source not readable) | `src-mastermindsite-how-i-watch` answered the fetch with HTTP 403 and a JavaScript proof-of-work crawler challenge. This was not bypassed. **Author fix:** re-cite the claim to a readable registry source, or a person must read the page in a browser. |
| `pfsa/courses` | not verified (learner manual check) | The registry says the source forbids automated access, so the PFSA page was not fetched. No alternative free source with the course list was found: the Wikipedia API search finds only passing mentions, and no search API was available. Re-citing to another source would also change the claim text ("The PFSA public course page lists ..."). **The learner must open the page in a browser.** An Opus verifier then records with `--manual-check src-pfsa-course-list`. |

Guard behaviour: `--record placement` with these 24 verdicts and no `pfsa/courses` verdict was refused ("Claim “pfsa/courses” has no verdict"). Nothing was written. The verdicts file is in the session scratchpad, not in the repo.

Gaps found in the WR-C-01 guard (not fixed here, because the fix changes a schema):

- `--manual-check` is not persisted. A record written with the flag looks the same as one written by an automated fetch. ADR 0017's "which records that a person read it" is therefore not yet true.
- The record schema has no way to say "not read". Every claim needs a `fetchedAt`, so a not-read claim can only be recorded with a forged time.
- The current committed record still carries the suspect `pfsa/courses` entry from WR-C-01. `placement.json` is still `shipped`, so `npm run validate` passes on that record.

Gates after this pass (no code or content change): `npm run validate` gave no problems. `npx vitest run` gave 3228 passed and 11 skipped. `npm run typecheck` and `npm run lint` were clean. `npm run build:vercel` gave "bundle ok: 125 files". The placement walker (port 4174) gave 41 passed, and the server was stopped afterwards.

## Author follow-up to the fresh verification, 2026-11-30

An author pass (not the verifier) fixed the two items and the three guard gaps the fresh verification found. No verification record was written: `content/placement/verification.json` is unchanged and now stale.

| Commit | What changed |
|---|---|
| 227b188 | Frozen ids stay frozen when a shipped placement or role-cards file goes back to draft. Before, `shipped` was one way: `freeze --check` or `check-frozen` failed on any unship. `freeze.ts` keeps a section the lock already holds; `check-frozen.ts` compares the lock with the file ids at any status. ADR 0018. |
| 58de3a0 | `law1-touchline-range`: the question now reads "Outside international matches, Law 1 sets the touchline length between which two limits?". Option b (100 m and 110 m, the international pair) is now wrong. Id, options and answer (a) are unchanged. **Placement goes back to `draft`.** |
| f164545 | `watch-one-team` cites `src-breakingthelines-watch-space` in place of the 403 source. That site's Terms of Use allow automated access within robots.txt, and robots.txt allows `Claude-User`. The registry licence is now `automated_access: conditional`, so the source leaves the unknown-licence gaps list. The item is cut down to what the page states: right after a team loses the ball, look behind the ball at its players between ball and goal. Id, concept and answer position (b) are unchanged. The page opens with a passing mention of a casino site, which the registry notes now record. |
| 2406e30 | Guard gaps. (a) `--manual-check` is kept in the record: each claim says `read: "manual-check"` or `"automated-fetch"`. (b) The schema takes `read: "not-read"` with no `fetchedAt`, passage hash or excerpt, and the verdict `unsupported`. (c) `placement-verified` and `role-cards-verified` fail a claim on an `automated_access: no` source that does not say `manual-check`, which fails the committed suspect `pfsa/courses` entry, and they fail a not-read claim. The tests fail before the fix. ADR 0017 is updated. |
| 2c66ee3 | Found during this pass (Rule 1): the WR-C-04 `copiesPassage` regexes had lost their backslashes (`[^p{L}p{N}s]`, `/s+/`). An 8-word lifted quote was missed and a paraphrase could be flagged. The tests fail before the fix. |

**Why draft.** The new content hash makes a shipped placement fail `placement-verified`, and so does the suspect `pfsa/courses` entry. A draft placement is left out of the study and Vercel builds. After `npm run build:vercel`, `dist/` contains no placement question text, and `/start/placement` shows "This part of Start here is coming next." The walker build still includes the draft.

**To ship placement again:**

1. Run `--worksheet placement`.
2. The learner reads the PFSA course page by hand.
3. A separate Opus verifier records the claims with `--manual-check src-pfsa-course-list`, or records `pfsa/courses` as `not-read` until the learner has read it.
4. Flip the status to `shipped`.

Gates after this pass:

- `npm run validate`: no problems.
- `npx vitest run`: 199 files, 3250 passed, 11 skipped.
- `npm run typecheck` and `npm run lint`: clean.
- `npm run build:vercel`: "bundle ok: 125 files".
- Placement walker on port 4174: 41 passed. The server was stopped afterwards.

## Second fresh Opus verification (after the author follow-up), 2026-11-30

A separate Opus verifier (claude-opus-5-5, id `gsd-verifier/07-09`) that did not author placement re-read every claim from a fresh `--worksheet placement` (25 claims, content hash `8c705fab…`). It did not read the author's or the first verifier's verdicts. Each source was fetched on 2026-11-30 with an honest `Claude-User` agent after a robots.txt check. Every fetch answered 200; no 403, login or crawler challenge was met, and nothing was bypassed. The verdicts file (with passages) is in the session scratchpad, not in the repo.

**Outcome: record written (commit 239bacc), placement stays `draft`.**

| Claim | Verdict | Why |
|---|---|---|
| 24 items | supported | Each correct answer is stated by the cited source; each wrong option is contradicted by it or plainly not what it describes. |
| `law1-touchline-range` | supported | Law 1 §3: touchline 90 to 120 m. §4 gives 100 to 110 m for international matches only, so with "Outside international matches" option b is now wrong. Option c (105 and 130 m) is no Law 1 pair. |
| `watch-one-team` | supported | The Breaking The Lines page says: when a side loses the ball, ignore the player who gave it away, look behind them, and count the teammates between the ball and their own goal. This contradicts options a and c. |
| `half-space-tap` | supported | The zone corners follow from Law 1 §5 and §6 (5.5 m and 16.5 m beyond each inside post of a 7.32 m goal) on a 68 m width: 34 − 20.16 = 13.84 and 34 − 9.16 = 24.84. The canonical frame is y down from the top touchline (`src/pitch/coords.ts`). Spielverlagerung calls half-spaces the vertical strips between centre and wings, with no fixed lines. The lesson's edge choice is stated in the feedback. |
| `offside-zone-tap` | supported | Law 11.1: with the ball at x = 52.5 and the second-last defender at x = 85, offside positions are x > 85 across the full width. Level is onside, so the edge at 85 is a boundary of measure zero. |
| `pfsa/courses` | not-read, unsupported | The registry says `automated_access: no`, so the page was not fetched. **The learner must read the PFSA course page in a browser**. After that, an Opus verifier re-records with `--manual-check src-pfsa-course-list`. |

**Suitability flag (not a factual problem), `src-breakingthelines-watch-space`:** the cited article's first paragraph carries a paid link to an online casino. The link is `<a href="https://oxibet.casino/" rel="sponsored">Oxibet Casino</a>`, and the page data says `rendersSponsoredLinks: true`. The article is not about gambling. Still, the page itself promotes a casino through a sponsored link. That is unsuitable to link for this learner. The verifier changed no content. An author should re-cite `watch-one-team` to a readable source without gambling promotion and then re-verify. Until that is done, the "Sources" link sends the learner to a page that advertises a casino.

Deviation (Rule 3): `placement.test.ts` "fails the committed suspect pfsa/courses entry" read the committed record. The new record no longer holds that entry, so the test failed. The old entry is now inline in the test and the assertion is unchanged, so the guard is still tested and nothing was weakened.

Gates after this pass:

- `npm run validate`: no problems.
- `npx vitest run`: 199 files, 3250 passed, 11 skipped.
- `npm run typecheck` and `npm run lint`: clean.
- `npm run build:vercel`: "bundle ok: 125 files".
- Placement walker on port 4174: 41 passed. The server was stopped afterwards.

**To ship placement:** (1) re-cite `watch-one-team` away from the casino-linking page, or accept the page knowingly; (2) the learner reads the PFSA page; (3) a fresh Opus verifier re-records, using `--manual-check src-pfsa-course-list`; (4) flip the status to `shipped`.

## Casino-link flag fixed: `watch-one-team` re-cited, unsuitable sources blocked (ea99a25), 2026-11-30

The suitability flag above is closed on the author side.

- **Re-cite.** `watch-one-team` now cites `src-premier-league-counter-pressing-explained` (Premier League site, Coaches' Voice feature). Its robots.txt (`User-agent: *`) does not disallow the news path; its Terms of Use, read on 2026-11-30, have no clause on robots or automated access and allow private, personal use. The page was fetched once with an honest `Claude-User` agent (HTTP 200, no challenge). No casino, betting or sponsored link is on the page. The first source tried, `src-mastermindsite-how-i-watch`, answered with a crawler challenge (403), so it was dropped and nothing was bypassed.
- **Item text trimmed to the new page.** The page says that committing players forward to counter-press leaves space behind the back line, and that a beaten press leaves the defence open to counter-attacks. The item now asks where a counter-pressing team is open if the press is beaten; the answer (b) is "In the space left behind its back line". The wrong options are "Nowhere, because a press always wins the ball back" (contradicted by the page) and "Only at set pieces" (not what it describes). Item id, concept (`watch-one-phase`) and answer position (b) are unchanged.
- **Registry.** `src-breakingthelines-watch-space` is marked `unsuitable: "gambling-promotion"` (new optional field, ADR 0019). The licence fields of the Premier League entry are set from its terms (`automated_access: conditional`), so it leaves the unknown-licence gaps list (`gaps.json`, `GAPS.md` and the research summary re-rendered).
- **New rule `source-suitable`.** It fails validation when a lesson spec or claim, a placement item or its PFSA list, a glossary entry or a role card cites an unsuitable source, also through an alias. Unit tests in `suitable.test.ts` cover each place, and `content/_fixtures/invalid/source-suitable` is the invalid fixture the rules test requires. The committed content passes.
- **No verification record written; placement stays `draft`.** The committed `verification.json` is for the old item text, so its content hash is stale. It only matters when the file is flipped to `shipped`.

Things left for a person:

1. A fresh Opus verifier must re-read the new `watch-one-team` against the Premier League page and re-record, with the PFSA page read by the learner first (`--manual-check src-pfsa-course-list`).
2. The Premier League page footer lists the league's commercial partners, one of them a brewer. It is site chrome, not promotion inside the article, and the rule does not cover alcohol. The learner may decide to mark it unsuitable too (same field, another reason).
3. The Premier League Terms of Use bar framing or deep-linking to its content without written approval. The "Sources" line is an outbound link, as for every other Premier League source already in the registry. The learner may want to ask the league if that matters to them.
4. The research documents (concept map, findings) still list the casino page as background for `watch-one-player`, `watch-one-unit` and others. They are not shipped content, so the rule does not read them; a lesson built from them must choose another source.

Gates after this pass:

- `npm run validate`: no problems.
- `npx vitest run`: 200 files, 3264 passed, 11 skipped. `npm run research:check`: 241 passed.
- `npm run typecheck` and `npm run lint`: clean.
- `npm run build:vercel`: "bundle ok: 125 files". `content:freeze --check` and `check-frozen`: current.
- Placement walker on port 4174: 41 passed. No server left running.

## Third fresh Opus verification (after the PFSA split, ADR 0020), 2026-11-30

A separate Opus verifier (claude-opus-5-5, id `gsd-verifier/07-09`) that authored nothing re-read the 24 placement items from a fresh `--worksheet placement` (24 claims, content hash `099d205e…`; no `pfsa/courses` claim, which now lives in `content/pfsa/`). It did not read any author or earlier verifier verdict file. Before each fetch it read the source's registry licence and the host's robots.txt. No cited source has `automated_access: no`. Each page was fetched once with an honest `Claude-User` agent; every fetch answered 200, and no login, 403 or crawler challenge was met. The verdicts file (with passages) is under git-ignored `test-results/verify/`.

**Outcome: record written, placement `shipped` (commit 72d186e).**

| Claim | Verdict | Why |
|---|---|---|
| 24 items | supported | Each correct answer is stated by the cited page, and each wrong option is contradicted by it or plainly not what it describes. |
| `watch-one-team` | supported | The Premier League (Coaches' Voice) page says committing players forward to counter-press leaves space behind the back line, and a beaten press leaves the defence open to counter-attacks. Option a is contradicted ("if the opposition manages to beat the press"); option c is not what it describes. |
| `law1-touchline-range` | supported | Law 1 §3: touchline 90 to 120 m; §4: 100 to 110 m for international matches only. With "Outside international matches", b is wrong; c (105 and 130 m) is no Law 1 pair. |
| `half-space-tap` | supported | Spielverlagerung: half-spaces are the vertical strips between centre and wings. Law 1 §5, §6 and §10 on a 68 m width (y down from the top touchline, `src/pitch/coords.ts`): 34 − (3.66 + 16.5) = 13.84, 34 − (3.66 + 5.5) = 24.84; x 0 to 105 is the full length. |
| `offside-zone-tap` | supported | Law 11.1: ball at x = 52.5, second-last defender at x = 85, so offside positions are x > 85 across the full width; the corners (85, 0), (105, 0), (105, 68), (85, 68) follow. |

Suitability scan of every fetched page (gambling or alcohol promotion in the body): none found. Notes only: the Premier League page footer lists an "Official Beer" partner (site chrome, already in ADR 0019); The Analyst's xG page and the SkillCorner README mention betting companies as data users (factual, no link or offer); Spielverlagerung's menu has a tactical glossary term "Gambling"; Wikipedia's navbox lists "Alcohol" as a related topic. No new `unsuitable` mark was set.

The StatsBomb spec's registry URL is a GitHub `blob` page that does not render the PDF text, so the text was read from the same file on `raw.githubusercontent.com` (no robots.txt there; `github.com/*/raw/` is disallowed for `Claude-User`, so that path was not used). The record keeps the registry URL.

Not touched: the PFSA unit (`content/pfsa/`, still `draft`, waiting for the learner's browser check) and T0-02 in REQUIREMENTS.md (still Pending, because it includes the PFSA question).

Gates after this pass:

- `npm run validate`: 6 lessons checked, no problems. `content:freeze --check`: current. `check-frozen`: 84 entries unchanged.
- `npx vitest run`: 202 files, 3310 passed, 11 skipped.
- `npm run typecheck` and `npm run lint`: clean (848 files).
- `npm run build:vercel`: "bundle ok: 125 files". `dist/` carries the placement question text and none of the 8 PFSA course names.
- Study build served by `vite preview` on port 4174: `/start/placement` shows "Find your starting point" with the four parts and "Start part 1", not "coming next"; `/goals` shows no PFSA section. Server stopped afterwards.
- `npm run e2e` (walker, port 4174): 271 passed in 5.6 m. No listener left on 4174.

## Info findings not fixed

IN-A-02, IN-A-03, IN-B-02, IN-B-03, IN-C-01, IN-C-02, IN-C-05, IN-C-06: not trivial or not safe in this pass (IN-C-01 changes the hash material and stales every record; IN-C-02 touches frozen ids; IN-C-05 and IN-C-06 are larger changes).

## Verification

Run in the main checkout after the last fix commit:

- `npm run validate`: 6 lessons checked, no problems
- `npx vitest run`: 199 files, 3228 passed, 11 skipped
- `npm run typecheck`: clean
- `npm run lint`: clean (834 files)
- `npm run build:vercel`: built, "bundle ok: 125 files"
- `npm run e2e`: 271 passed (walker, port 4174, server stopped afterwards)

Budgets (walker perf pass, unchanged by these fixes):

| Budget | Measured | Limit |
|---|---|---|
| how-the-app-works lesson route, JS gzip | 299.9 KB | 300 KB |
| pitch-dimensions, the-lesson-loop lesson routes | 298.6, 298.4 KB | 300 KB |
| shell entry on `/` | 211.3 KB | 220 KB |
| shell entry on `/tracks` | 210.3 KB | 220 KB |

No budget was raised. The only lesson-route code touched is the one-line `isFinishScreen` (WR-A-01), which did not move the measured size.

---

_Fixed: 2026-11-30_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
