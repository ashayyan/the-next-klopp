---
phase: 05-content-engine-app-shell-deploy
fixed_at: 2026-11-29T02:25:00Z
review_path: .planning/phases/05-content-engine-app-shell-deploy/05-REVIEW.md
iteration: 1
findings_in_scope: 25
fixed: 25
skipped: 0
status: all_fixed
---

# Phase 5: Code Review Fix Report

**Fixed at:** 2026-11-29T02:25:00Z
**Source review:** .planning/phases/05-content-engine-app-shell-deploy/05-REVIEW.md
**Iteration:** 1
**Scope:** all (Critical, Warning, Info, including the one necessity finding)

**Summary:**
- Findings in scope: 25 (2 critical, 12 warning, 11 info)
- Fixed: 25 (26 commits; WR-10 has a follow-up test commit)
- Skipped: 0 (IN-07 is fixed in part; the part left out is explained below)

Some fixes change logic, not only add checks. They are marked **requires human verification**:
CR-01, WR-04, WR-09, WR-10, WR-11, IN-08 (necessity: it removes code), IN-10 and IN-11.

## Verification

All gates ran in the **main checkout**. `workflow.use_worktrees` is `false`, so no worktree was
made and these numbers can be reproduced from this tree.

| Gate | Result |
|------|--------|
| `npx vitest run` | 107 files, 1957 passed, 11 skipped |
| `npx tsc --noEmit` | exit 0 |
| `npx biome ci .` | 499 files, no errors (1 info, there before) |
| `npm run validate` | 2 lessons checked, no problems |
| `node scripts/content/freeze.ts --check` | lock current (0 shipped lessons) |
| `npm run build:vercel` | built; `bundle ok: 34 files` |
| `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts` | 19 passed, 1 failed (see note) |
| The same walker on a fresh preview server (scratch config, port 4175) | **20 passed** |

**Walker note.** A `vite preview --outDir dist-walker --port 4174` process from an earlier
session (PID 29124, started 2026-11-28 21:50) still holds port 4174. This run did not start it,
so it was not stopped. Locally the walker config has `reuseExistingServer: !CI`, so it reused that
server. The server reads `dist-walker/` fresh from disk, but it still runs the old `vite.config.ts`,
which has no `preview.headers`. Only the new IN-01 test ("the walker server sends the deployment
CSP") fails on it, because the old server sends no CSP header. The same spec on a fresh preview
server passes all 20 tests, including the CSP test, under the new headers. The scratch config only
moved the port to 4175 and set `reuseExistingServer: false`. CI always starts a fresh server, so
there all 20 tests run as in the 4175 run. Once the old 4174 process is stopped, the normal command
passes too.

No Vercel command was run. Nothing was redeployed or pushed.

## Fixed Issues

### CR-01: Claim components with no source pass the validator — requires human verification

**Files modified:** `scripts/lib/content/rules/claims.ts`, `scripts/lib/content/rules/numbers.ts`, `scripts/lib/content/rules/numbers.test.ts`, `content/_fixtures/invalid/claim-source/*` (new), `content/_fixtures/invalid/block-component/*`
**Commit:** 5e788a6
**Applied fix:** New rule `claim-source`:
- `<Fact>` and `<Rule>` need `source`.
- `<Stat>` needs `source` plus `value`, or `data`. A `<Stat source>` without `value` is an issue.
- `<Contested>` needs at least two sides, each with a source. A missing or empty `sides` is caught. Computed `sides` are left to `mdx-code`.

`bare-number` now skips a claim component only when it names a source (`source`, `data`, or two or more sourced sides). An id that names no registry entry is still reported by `citation`. The new fixture covers an unsourced Fact, a Stat with no value, a one-sided Contested, a Contested with no sides and an unsourced Rule. The `block-component` fixture now cites a source, so it trips only its own rule.
**Test:** the generic fixture test, plus new `numbers.test.ts` cases.

### CR-02: `link-scheme` bypassed by a character reference

**Files modified:** `src/content/url.ts` (new), `src/content/url.test.ts` (new), `scripts/lib/content/rules/safety.ts`, `src/content/mdx/components.tsx`, `src/content/mdx/link.test.tsx` (new), `src/ui/Link.tsx`, `content/_fixtures/invalid/link-scheme/*`
**Commit:** 308890e
**Applied fix:** `isAllowedUrl` now lives in `src/content/url.ts`, and the validator and the app share it:
- C0 control characters, DEL and any whitespace are refused.
- An `https:` URL must parse.
- A root-relative path must resolve to the probe origin.

Messages print control characters as `\uXXXX`. Lesson markdown links are now mapped to `LessonLink` (`a` in `lessonComponents`), which checks the rule again at render:
- A refused URL renders as plain text.
- An in-app path goes through the router `Link`.
- An https link gets `rel="noopener noreferrer"`.

The fixture gains `&#9;` and `&#10;` cases.

### WR-01: Prose outside every `<Step>` was never checked

**Files modified:** `scripts/lib/content/rules/structure.ts`, `content/_fixtures/invalid/stray-content/*` (new)
**Commit:** a5bd013
**Applied fix:** New rule `stray-content`. It reports the first top-level node that is not a `<Step>`. Whitespace is allowed. Frontmatter, ESM and expressions stay with their own rules.

### WR-02: `<Visual>` children exempt from bare-number and the word limit

**Files modified:** `scripts/lib/content/steps.ts`, `steps.test.ts`, `rules/words.ts`, `rules/numbers.ts`, `rules/numbers.test.ts`, `manifest.ts`, `content/lesson-manifest.json`, `tests/walker/manifest.ts`, `tests/walker/words.ts`, `src/content/mdx/Visual.tsx`
**Commit:** 06e200b
**Applied fix:** `bare-number` now reads `<Visual>` children. Steps carry `visualWords`, also written to the lesson manifest. `screen-words` checks words plus `visualWords` against 60. The walker compares the text of `[data-visual]`, with the scene still hidden, against `visualWords`. The step's own DOM count is unchanged, so validator and DOM still match.

### WR-03: Ordered-list start numbers bypassed bare-number

**Files modified:** `scripts/lib/content/rules/numbers.ts`, `numbers.test.ts`
**Commit:** beaa528
**Applied fix:** An ordered list whose `start` is not 1 is reported as a bare number. A list that counts from 1 is still allowed. The optional item-count cap was not added.

### WR-04: Shippable gate did not bind a record claim to its source — requires human verification

**Files modified:** `scripts/lib/content/rules/shippable.ts`, `scripts/content/verify-lesson.ts`, `verify-lesson.test.ts`, `content/_fixtures/invalid/shippable--binding/*` (new)
**Commit:** 9aae0a4
**Applied fix:** `bindingProblems()` is shared by `checkRecord` and `refusals()`. It requires:
- the record's `sourceId` to be a source the claim cites (aliases resolve);
- `url` to equal the registry URL;
- a data-bound Stat to match `dataRef` and `/data/<dataRef>`;
- the verdict `contested` only on a `<Contested>` side.

The real fixture record still passes.

### WR-05: Quiz answer key never checked against its options

**Files modified:** `scripts/lib/content/rules/interactions.ts`, `content/_fixtures/invalid/quiz-item/*` (new)
**Commit:** ec71aec
**Applied fix:** New rule `quiz-item`. For every `quiz[]` item it checks that option ids are unique and that the answer is one of them. Items no step asks also get the quiz word limits. This went into the validator, not a Zod `superRefine` as the review suggested. The reason: `schemas/schemas.test.ts` requires ajv and the Zod mirror to agree, and JSON Schema cannot state "answer is an option". The schema `$comment` already gives this check to the validator.

### WR-06: Frozen lock never checked for completeness

**Files modified:** `.github/workflows/ci.yml`, `.husky/pre-commit`, `scripts/content/freeze.test.ts`
**Commit:** e083aa5
**Applied fix:** `node scripts/content/freeze.ts --check` is now a step of the required `test` job and runs in pre-commit. No job was added. A wiring test pins both and checks that the six required job keys are unchanged.

### WR-07: smoke-protection counted any 401/403 as PROTECTED

**Files modified:** `scripts/smoke-protection.ts`, `smoke-protection.test.ts`, `scripts/fixtures/protection-responses.json`
**Commit:** 5c3f561
**Applied fix:** A 401 or 403 counts as PROTECTED only with all of:
- `server: Vercel`;
- an `x-vercel-id` header;
- the `_vercel_sso_nonce` cookie or a Vercel Authentication body marker.

New fixtures cover a bare 403 (firewall or proxy) and a 401 with no `x-vercel-id`. The recorded deploy proof used 302 redirects to vercel.com, and those still pass.

### WR-08: Content-leak gate relied on an exact title substring

**Files modified:** `scripts/lib/bundle.ts`, `scripts/check-bundle.ts`, `scripts/check-bundle.test.ts`
**Commit:** 59c0199
**Applied fix:** Titles are matched raw, JSON-escaped, and with non-ASCII written as `\uXXXX` (lower and upper case). The id of each non-shipped lesson is matched quoted (`"`, `'` or a backtick) and as `/learn/<id>`.

### WR-09: What's new shipped entries for lessons that are not shipped — requires human verification

**Files modified:** `scripts/lib/content/rules/whats-new.ts`, `rules/shippable.test.ts`, `scripts/lib/content/vite-plugin.ts`, `vite-plugin.test.ts`, `content/_fixtures/invalid/whats-new--unshipped/*` (new)
**Commit:** e985371
**Applied fix:** The validator fails an entry that lists a lesson whose status is not `shipped`, or that lists a fixture. `announcedOnly()` drops entries whose lesson ids are all left out of the build. App notes with no ids stay.

### WR-10: Duplicate lesson ids and folder/spec mismatches — requires human verification

**Files modified:** `scripts/lib/content/rules/ids.ts`, `rules/ids.test.ts`, `content/_fixtures/invalid/lesson-id/*` (new, two lessons with one id), `scripts/check-frozen.ts`, `check-frozen.test.ts`, `scripts/validate-content.test.ts`
**Commits:** e8e1462, 55fe37b (the CLI test lesson moves to a folder named after its id)
**Applied fix:** New rule `lesson-id`:
- Every lesson id is unique.
- A track lesson must be in `content/tracks/<track>/<chapter>/<id>/`.
- A fixture must be in `content/_fixtures/<id>/`.
- `_fixtures/invalid/` is exempt from the folder check.

In check-frozen, `readSpecs` reports a second spec file with an id it has already seen.

### WR-11: Reduced-motion pass could not see requestAnimationFrame — requires human verification

**Files modified:** `tests/walker/motion.ts`, `tests/walker/passes.ts`
**Commit:** b336394
**Applied fix:** The reduced-motion context gets an init script that wraps `requestAnimationFrame` and counts the distinct frames in which a callback runs. Every calm check fails when more than 6 frames run in 300 ms. A running loop gives about 18. Please confirm the threshold.

### WR-12: Quiz-choice oracle never checked the graded result

**Files modified:** `tests/oracles/quiz-choice.ts`, `tests/walker/drivers.ts`, `tests/walker/passes.ts`
**Commit:** aa7fa7b
**Applied fix:** `assertDone` now requires:
- exactly one option with `data-answer="correct"`;
- no option with `data-answer="incorrect"`;
- a readout that starts with "Correct.";
- when the passes hand it the quiz keys, the correct option is the manifest's answer id.

### IN-01: No CSP or frame-ancestors header

**Files modified:** `vercel.json`, `vite.config.ts`, `scripts/deploy-config.test.ts`, `tests/walker/walker.spec.ts`
**Commit:** 8965754
**Applied fix:** `vercel.json` sends this CSP on every path:

```
default-src 'self'; script-src 'self' 'sha256-sRjtsprpUO9IXDBQm3ptfWqvtyCf43jwtBf589LPrkg='; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; worker-src 'self' blob:; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'
```

The hash is the hash of index.html's inline theme script. It is the same in source and in `dist/`.

`vite preview` reads the same headers from `vercel.json`, so `npm run study` and the walker run under the deployment policy. Two tests guard it:
- `deploy-config.test.ts` asserts the exact string, recomputes the script hash from index.html and forbids `unsafe-inline`/`unsafe-eval` for scripts.
- A walker test checks the header and that a lesson loads with no CSP console violation.

`style-src` keeps `'unsafe-inline'` for styles that libraries inject. The Pyodide and DuckDB phases will need `'wasm-unsafe-eval'` added to `script-src`. Not redeployed.

### IN-02: `--redact` kept the query string

**Files modified:** `scripts/smoke-protection.ts`, `smoke-protection.test.ts`
**Commit:** 8eff5f0
**Applied fix:** A redacted URL drops the query and the fragment and shows `?<redacted>`.

### IN-03: check-frozen failed open on a git read error

**Files modified:** `scripts/check-frozen.ts`, `check-frozen.test.ts`
**Commit:** 4840de5
**Applied fix:** `gitShow()` returns `null` only when git's stderr says the path is not there. Any other failure throws, and so does a failing `ls-tree` or `ls-files`. `compare()` turns that into exit 2.

### IN-04: What's new feed check ran only with a first lesson

**Files modified:** `scripts/lib/content/rules/index.ts`, `rules/whats-new.ts`, `rules/shippable.test.ts`
**Commit:** 3c5d99a
**Applied fix:** `RuleEntry.runOnce(ctx)` runs once per validation. The feed schema and the check of listed ids moved there, so they also run in a tree with no lessons.

### IN-05: `.vercelignore` missed git-ignored paths

**Files modified:** `.vercelignore`, `scripts/deploy-config.test.ts`
**Commit:** b19203e
**Applied fix:** Added `public/pyodide/`, `.*.tmp/`, `coverage/`, `*.log`, `*.tsbuildinfo`, `__pycache__/` and `*.pyc`. New tests check two things:
- `.vercelignore` contains every `.gitignore` rule.
- Every `localOnlyDatasets` entry has its `data/` and `public/data/` line.

### IN-06: Pre-commit validated the working tree

**Files modified:** `.husky/pre-commit`
**Commit:** 3f5b3be
**Applied fix:** The limit is documented in the hook. A run against a stash was not added, because an interrupted hook that stashes can lose work. CI on the committed tree stays the gate.

### IN-07: Duplicated helpers

**Files modified:** `scripts/lib/content/discover.ts` (new), `context.ts`, `vite-plugin.ts`, `scripts/content/freeze.ts`, `rules/prereq.ts`, `parse.ts`, `claims.ts`, `rules/data.ts`, `rules/claims.ts`, `tests/walker/motion.ts`
**Commit:** 440af14
**Applied fix:**
- `discoverLessonDirs` now lives in a module that imports only `node:` packages. The validator, the vite plugin and the freezer all use it, so the freezer stays light.
- `prereq.ts` imports `lineIn` from `ids.ts`.
- `parse.ts` exports the single `enclosingStep`.
- `motion.ts` uses one filter for both the count and the names.

**Not done:** one shared in-page `stepText`. The review collector (`collectPage`) and the walker's `domStepWords` are each serialised into `page.evaluate`, so neither can close over a shared module function. A string-injected helper would cost more than the duplication.

### IN-08: `lessonsInChapter` was unused (necessity) — requires human verification

**Files modified:** `src/content/lessons.ts`, `src/content/lessons.test.ts`
**Commit:** c6d5453
**Applied fix:** Deleted it. The accessor test now checks `browse.chapterLessons`.

### IN-09: No skip link on lesson routes; bare unknown-lesson page

**Files modified:** `src/ui/shell/SkipLink.tsx` (new), `src/ui/shell/AppBar.tsx`, `src/ui/lesson/ShellBar.tsx`, `src/content/runtime/LessonFrame.tsx`, `src/routes/learn/LessonPage.tsx`
**Commit:** 48d2612
**Applied fix:** `SkipLink` is shared by `AppBar` and `ShellBar`. `ShellBar` shows it through a `skipLink` prop, which the lesson frame sets. The frame's `main#content` takes `tabIndex={-1}`. `UnknownLesson` uses `NotFoundLayout`, which has the app bar. The keyboard passes in the walker still pass.

### IN-10: Opus and actor checks were substring and case-trim only — requires human verification

**Files modified:** `scripts/lib/content/rules/shippable.ts`, `rules/shippable.test.ts`
**Commit:** fc402d0
**Applied fix:** `OPUS` is now `/^claude-opus-\d/i`. `sameActor` also treats ids with the same agent role as one actor. The role is the text before "/", with a trailing `-<n>` dropped. `gsd-executor/...` and `gsd-verifier/...` stay different actors.

### IN-11: "More lessons coming" compared concepts with lessons — requires human verification

**Files modified:** `src/content/browse.ts`, `browse.test.ts`, `src/routes/tracks/ChapterPage.tsx`, `src/routes/tracks/tracks.test.tsx`
**Commit:** 0b02776
**Applied fix:** `partHasMoreToCome()` compares the number of distinct concepts the listed lessons cover with the part's concept count. The `unknown-ids` rule keeps every concept of a lesson in that lesson's own part.

## Skipped Issues

None.

---

_Fixed: 2026-11-29T02:25:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
