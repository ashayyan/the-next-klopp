---
phase: 05-content-engine-app-shell-deploy
reviewed: 2026-11-28T22:28:11Z
depth: standard
files_reviewed: 192
files_reviewed_list:
  - .github/workflows/ci.yml
  - .gitignore
  - .husky/pre-commit
  - .vercelignore
  - content/_fixtures/fx-a-goal-in-ten-actions/lesson.mdx
  - content/_fixtures/fx-pitch-tools/lesson.mdx
  - index.html
  - playwright.config.ts
  - playwright.walker.config.ts
  - scripts/adr.test.ts
  - scripts/check-bundle.test.ts
  - scripts/check-bundle.ts
  - scripts/check-frozen.test.ts
  - scripts/check-frozen.ts
  - scripts/ci-walker.test.ts
  - scripts/content/build-fixtures.ts
  - scripts/content/freeze.test.ts
  - scripts/content/freeze.ts
  - scripts/content/role-report.test.ts
  - scripts/content/role-report.ts
  - scripts/content/selection.test.ts
  - scripts/content/verify-lesson.test.ts
  - scripts/content/verify-lesson.ts
  - scripts/deploy-config.test.ts
  - scripts/design/baselines-guard.test.ts
  - scripts/design/perf-budget.test.ts
  - scripts/guard.test.ts
  - scripts/lib/bundle.ts
  - scripts/lib/content/claims.test.ts
  - scripts/lib/content/claims.ts
  - scripts/lib/content/contested.ts
  - scripts/lib/content/context.ts
  - scripts/lib/content/curriculum.test.ts
  - scripts/lib/content/curriculum.ts
  - scripts/lib/content/graph.test.ts
  - scripts/lib/content/graph.ts
  - scripts/lib/content/hash.test.ts
  - scripts/lib/content/hash.ts
  - scripts/lib/content/manifest.ts
  - scripts/lib/content/parse.ts
  - scripts/lib/content/rules.test.ts
  - scripts/lib/content/rules/claims.test.ts
  - scripts/lib/content/rules/claims.ts
  - scripts/lib/content/rules/data.ts
  - scripts/lib/content/rules/ids.test.ts
  - scripts/lib/content/rules/ids.ts
  - scripts/lib/content/rules/index.ts
  - scripts/lib/content/rules/interactions.test.ts
  - scripts/lib/content/rules/interactions.ts
  - scripts/lib/content/rules/loop.ts
  - scripts/lib/content/rules/numbers.test.ts
  - scripts/lib/content/rules/numbers.ts
  - scripts/lib/content/rules/prereq.test.ts
  - scripts/lib/content/rules/prereq.ts
  - scripts/lib/content/rules/safety.ts
  - scripts/lib/content/rules/shippable.test.ts
  - scripts/lib/content/rules/shippable.ts
  - scripts/lib/content/rules/structure.ts
  - scripts/lib/content/rules/template.ts
  - scripts/lib/content/rules/whats-new.ts
  - scripts/lib/content/rules/words.ts
  - scripts/lib/content/select.test.ts
  - scripts/lib/content/select.ts
  - scripts/lib/content/steps.test.ts
  - scripts/lib/content/steps.ts
  - scripts/lib/content/vite-plugin.test.ts
  - scripts/lib/content/vite-plugin.ts
  - scripts/lib/guard.ts
  - scripts/lib/words.ts
  - scripts/research/lib/domains.ts
  - scripts/research/lib/registry.test.ts
  - scripts/research/lib/registry.ts
  - scripts/review-screens.ts
  - scripts/review/browser.ts
  - scripts/review/lib.ts
  - scripts/review/review.test.ts
  - scripts/smoke-protection.test.ts
  - scripts/smoke-protection.ts
  - scripts/validate-content.test.ts
  - scripts/validate-content.ts
  - src/content/browse.test.ts
  - src/content/browse.ts
  - src/content/data.test.ts
  - src/content/data.ts
  - src/content/lessons.test.ts
  - src/content/lessons.ts
  - src/content/mdx/Contested.tsx
  - src/content/mdx/Fact.tsx
  - src/content/mdx/Num.tsx
  - src/content/mdx/Rule.tsx
  - src/content/mdx/SceneStill.tsx
  - src/content/mdx/SourceChip.tsx
  - src/content/mdx/SourcePopover.tsx
  - src/content/mdx/Stat.tsx
  - src/content/mdx/Visual.tsx
  - src/content/mdx/claimContext.ts
  - src/content/mdx/claimFormat.ts
  - src/content/mdx/claims.test.tsx
  - src/content/mdx/components.tsx
  - src/content/nextAction.test.ts
  - src/content/nextAction.ts
  - src/content/order.test.ts
  - src/content/order.ts
  - src/content/plural.test.ts
  - src/content/plural.ts
  - src/content/runtime/InteractionSlot.test.tsx
  - src/content/runtime/InteractionSlot.tsx
  - src/content/runtime/LessonComplete.tsx
  - src/content/runtime/LessonFrame.test.tsx
  - src/content/runtime/LessonFrame.tsx
  - src/content/runtime/SourceLine.tsx
  - src/content/runtime/StepNav.tsx
  - src/content/runtime/badges.test.ts
  - src/content/runtime/badges.ts
  - src/content/runtime/context.ts
  - src/content/runtime/layout.ts
  - src/content/runtime/load.ts
  - src/content/runtime/stages.test.ts
  - src/content/runtime/stages.ts
  - src/content/runtime/states.test.tsx
  - src/content/tracks.ts
  - src/index.css
  - src/interactions/SceneLegend.tsx
  - src/interactions/converter-probe/ConverterProbeInteraction.test.tsx
  - src/interactions/converter-probe/ConverterProbeInteraction.tsx
  - src/interactions/drag-player/DragPlayer.test.tsx
  - src/interactions/drag-player/DragPlayer.tsx
  - src/interactions/drag-player/DragTable.tsx
  - src/interactions/order-sequence/OrderFallback.tsx
  - src/interactions/order-sequence/OrderSequence.test.tsx
  - src/interactions/order-sequence/OrderSequence.tsx
  - src/interactions/order-sequence/shuffle.ts
  - src/interactions/predict-then-reveal/PredictFallback.tsx
  - src/interactions/predict-then-reveal/PredictThenReveal.test.tsx
  - src/interactions/predict-then-reveal/PredictThenReveal.tsx
  - src/interactions/quiz-choice/QuizChoice.test.tsx
  - src/interactions/quiz-choice/QuizChoice.tsx
  - src/interactions/registry.test.ts
  - src/interactions/registry.ts
  - src/interactions/scene-playback/SceneEventList.tsx
  - src/interactions/scene-playback/ScenePlayback.test.tsx
  - src/interactions/scene-playback/ScenePlayback.tsx
  - src/interactions/schemas.ts
  - src/interactions/types.ts
  - src/mdx.d.ts
  - src/routes.test.ts
  - src/routes.ts
  - src/routes/home.test.tsx
  - src/routes/home.tsx
  - src/routes/learn/LessonPage.test.tsx
  - src/routes/learn/LessonPage.tsx
  - src/routes/not-found.tsx
  - src/routes/route-error.test.tsx
  - src/routes/route-error.tsx
  - src/routes/tracks/ChapterPage.tsx
  - src/routes/tracks/TrackPage.tsx
  - src/routes/tracks/TracksPage.tsx
  - src/routes/tracks/layout.tsx
  - src/routes/tracks/tracks.test.tsx
  - src/routes/whats-new.test.tsx
  - src/routes/whats-new.tsx
  - src/schemas/contracts.ts
  - src/schemas/lesson.ts
  - src/ui/Menu.tsx
  - src/ui/data/StatCard.tsx
  - src/ui/lesson/QuizOption.tsx
  - src/ui/lesson/ShellBar.tsx
  - src/ui/lesson/StepRail.tsx
  - src/ui/shell/AppBar.test.tsx
  - src/ui/shell/AppBar.tsx
  - src/ui/shell/Breadcrumb.tsx
  - src/ui/shell/ListRow.test.tsx
  - src/ui/shell/ListRow.tsx
  - src/ui/shell/StatusPanel.test.tsx
  - src/ui/shell/StatusPanel.tsx
  - src/ui/shell/usePageTitle.ts
  - src/ui/ui.test.tsx
  - tests/oracles/converter-probe.ts
  - tests/oracles/drag-player.ts
  - tests/oracles/index.ts
  - tests/oracles/order-sequence.ts
  - tests/oracles/predict-then-reveal.ts
  - tests/oracles/quiz-choice.ts
  - tests/oracles/scene-playback.ts
  - tests/walker/drivers.ts
  - tests/walker/manifest.ts
  - tests/walker/motion.ts
  - tests/walker/passes.ts
  - tests/walker/perf.ts
  - tests/walker/walker.spec.ts
  - tests/walker/words.ts
  - vite.config.ts
findings:
  critical: 2
  warning: 12
  info: 11
  total: 25
  necessity: 1
status: issues_found
---

# Phase 5: Code Review Report

**Reviewed:** 2026-11-28T22:28:11Z
**Depth:** standard
**Files Reviewed:** 192
**Status:** issues_found

## Summary

I reviewed the Phase 5 content engine, app shell and deploy surface at standard depth. The scope was the 192 listed files, plus spot checks of `vercel.json`, `.vercelignore`, `deploy/*.json`, `content/lesson-manifest.json`, `content/frozen.lock.json` and `schemas/lesson.schema.json`. I read the security-sensitive paths in full: the MDX safety rules, `loadDataRef`, the vite lessons plugin, check-bundle, check-frozen, smoke-protection, the shippable gate and the walker passes. I confirmed the key validator false passes by running the real rule modules against probe MDX in a scratch script, not by reading alone.

The runtime side is sound in several places:
- React escapes every route param and every What's new string.
- `loadDataRef` keeps fetches inside `/data/` (the regex has no `%` or `/` in the file segment, and it rejects `..` segments).
- The virtual module is emitted with `JSON.stringify`.
- Interaction props are Zod-checked at render, and a broken interaction shows the CTA (`showCta` covers invalid props).
- check-frozen and build-fixtures spawn git and Vite with argument arrays and no shell.

The main risks are false passes in the gates that are meant to make shipped content traceable and safe:
- Claim components with no source pass every rule.
- `link-scheme` can be bypassed with a character reference.
- Several kinds of visible text are not checked by `bare-number` or the word limit.
- The frozen lock is never checked for completeness.
- Some walker checks cannot detect the failures they target.

## Critical Issues

### CR-01: Claim components with no source (or a one-sided Contested) pass the validator, and their numbers are exempt from bare-number

**File:** `scripts/lib/content/rules/claims.ts:31-74`, `scripts/lib/content/claims.ts:78-87`, `scripts/lib/content/contested.ts:44-57`, `scripts/lib/content/rules/numbers.ts:22`
**Issue:** `extractClaims` gives `sourceIds: []` for a `<Fact>`, `<Rule>` or `<Stat>` with no `source` (and no `data`). `citation`, `source-unlisted` and `rule-dates` only loop over `claim.sourceIds`, so an unsourced claim gets no issue at all. `contestedSides` returns `[]` for a missing or empty `sides`. A one-sided `sides={[…]}` yields one claim, and no rule enforces the "≥2 sides, each sourced" contract from 05-CONTEXT. `bare-number` skips everything inside these components (`SKIPPED_ELEMENTS`), so the following passes `citation`, `rule-dates` and `bare-number` with zero issues (verified with the real rule modules):

```mdx
Salah scored <Fact>32 goals in one season</Fact> here.
<Rule>

Offside is gone since 2030.

</Rule>
<Contested sides={[{ claim: "Only one side 99", source: "x" }]}>
```

At runtime, `Fact`, `Rule` and `SourceChip` render no chip in production (`SourceChip.tsx:231`, `Rule.tsx:143-147`), so the claim is shown silently with no source. That breaks the core-value rule "every factual claim traceable". The 05-08 summary lists this as left to 05-09/05-13, but no later plan added it (no rule id for it exists in `rules/*.ts`, and there is no invalid fixture).
**Fix:** Add a `claim-source` rule (plus a fixture folder under `content/_fixtures/invalid/`):
```ts
function claimSource(lesson: LessonInput): Issue[] {
  const issues: Issue[] = [];
  const contested = new Map<string, number>();
  for (const c of lessonClaims(lesson)) {
    if (c.component === "Contested") {
      const base = c.claimId.replace(/\.side-\d+$/, "");
      contested.set(base, (contested.get(base) ?? 0) + 1);
      continue;
    }
    const ok = c.sourceIds.length > 0 || (c.component === "Stat" && c.dataRef !== null);
    if (!ok) issues.push({ file: lesson.mdxPath, line: c.line, ruleId: "claim-source",
      message: `<${c.component}> in step “${c.stepId}” has no source. Add source="<registry id>"${c.component === "Stat" ? ' or data="…"' : ""}.` });
  }
  // Also walk <Contested> nodes so a missing/empty/non-literal sides (0 claims) is caught.
  // Require >= 2 sides per Contested and report at the node line.
  return issues;
}
```
Also make `<Stat source>` without `value` an issue. Keep `bare-number` exempting a claim component only when it has a resolvable source.

### CR-02: `link-scheme` is bypassed by a character reference that decodes to tab or newline, which gives an off-app link

**File:** `scripts/lib/content/rules/safety.ts:165-169`
**Issue:** mdast stores link destinations decoded, so `[x](/&#9;/evil.example)` reaches `isAllowedUrl` as `"/\t/evil.example"`. That string starts with `/`, does not start with `//` or `/\`, and is accepted (verified: `isAllowedUrl` returns `true` for both `/\t/…` and `/\n/…`). Lesson links are not mapped in `lessonComponents`, so they render as a raw `<a href>`. The WHATWG URL parser strips ASCII tab, LF and CR, so the browser resolves the href to `https://evil.example/` (verified with `new URL("/\t/evil.example/x", "https://app.example").href`). The rule is the stated T-05-04 mitigation and fails open. In a public repo that is deployed, an off-site link can be passed off as an in-app path.
**Fix:** Normalise the way the browser does before checking, and reject control characters outright:
```ts
export function isAllowedUrl(url: string): boolean {
  if (/[\u0000-\u001f\u007f]/.test(url)) return false;      // tab/LF/CR and other C0 controls
  const trimmed = url.trim();
  if (/^https:\/\//i.test(trimmed)) return true;
  if (!trimmed.startsWith("/") || /^\/[\\/]/.test(trimmed)) return false;
  // Belt and braces: the resolved URL must stay on the app origin.
  return new URL(trimmed, "https://app.invalid").origin === "https://app.invalid";
}
```
Add an invalid fixture that uses `&#9;`. Also map `a` in `lessonComponents` to the app `Link`, so in-app paths navigate through the router and keep re-checking the scheme at render.

## Warnings

### WR-01: Prose outside every `<Step>` is never checked for bare numbers or word count, yet it renders on every screen

**File:** `scripts/lib/content/rules/numbers.ts:54`, `scripts/lib/content/steps.ts:108-114`, `src/content/runtime/LessonFrame.tsx:61-65`
**Issue:** `bareNumber` walks only `stepNodes(lesson.tree)`, and `screen-words` reads only `lesson.steps`. A top-level paragraph outside any `<Step>` gets no issue (verified: `Liverpool won 19 league titles…` outside a step gives `bare-number []`). The frame renders the whole `<Content />`, so that paragraph shows on every screen. No structural rule rejects content outside steps.
**Fix:** Add a structural rule `stray-content`: every top-level node of the MDX root must be a `<Step>`, except whitespace. Report the first stray node by line.

### WR-02: `<Visual>` children are shown to the learner but are exempt from bare-number and the word limit

**File:** `scripts/lib/content/rules/numbers.ts:22`, `scripts/lib/content/steps.ts:42-58`, `src/content/mdx/Visual.tsx:59-67`
**Issue:** `Visual` is in `SKIPPED_ELEMENTS` "because it renders outside the step". It does render, through a portal into the visual region, and `{children}` is arbitrary markdown. `<Visual>Salah scored 32 in 2018</Visual>` therefore puts unsourced numbers and uncounted prose on screen.
**Fix:** Remove `Visual` from `SKIPPED_ELEMENTS` in `numbers.ts`. Either count `Visual` children toward the screen limit or cap them separately (for example ≤ 25 words as caption copy), and make the walker's word probe include `[data-visual]` text the same way.

### WR-03: Ordered-list start numbers bypass bare-number

**File:** `scripts/lib/content/rules/numbers.ts:57-58`
**Issue:** Only `text` nodes are scanned. `1987. The year …` parses as an ordered list with `start: 1987`, and it renders as `<ol start="1987">`, which displays "1987." (verified: no issue). The 05-08 summary calls list markers "correct behaviour", but any `start` other than 1 (and any item index above a small count) is a number the learner reads.
**Fix:** In `bareNumber`, report a `list` node with `ordered: true && (start ?? 1) !== 1`. Optionally also cap the item count, or require `<Num kind="ordinal">` for numbered steps.

### WR-04: The shippable gate does not bind a record claim to the claim's cited source

**File:** `scripts/lib/content/rules/shippable.ts:111-155`, `scripts/content/verify-lesson.ts:191-210`
**Issue:** The gate matches record claims to lesson claims by `claimId` only. `record.claims[i].sourceId` is never compared with the lesson claim's `sourceIds` (or `dataRef`), and `url` is never compared with the registry entry's URL. A claim that cites source A can be "supported" by a verdict fetched from source B, and the lesson still ships. `refusals()` in verify-lesson has the same gap. Combined with CR-01, an unsourced `<Fact>` can ship with a verification against any registry entry. A verdict of `contested` on a non-`<Contested>` claim also passes.
**Fix:** In `checkRecord`, for each lesson claim, look up its record entry and require `canonical(record.sourceId) ∈ claim.sourceIds.map(canonical)` (or `record.dataRef === claim.dataRef` for data-bound stats). Require `record.url === registry.url` when the source is a registry entry. Reject `verdict: "contested"` unless `claim.component === "Contested"`. Mirror the same checks in `refusals()`.

### WR-05: Quiz answer key is never validated against its options, though the schema says the validator does it

**File:** `src/schemas/lesson.ts:81-91`, `schemas/lesson.schema.json:5`, `scripts/lib/content/rules/interactions.ts:150-158`
**Issue:** The schema `$comment` delegates "quiz answer is one of its options" to the content validator, but no rule implements it. `quizItemSchema` also does not require unique option ids (the interaction schemas do this in `superRefine`; the quiz schema does not). With a bad key, `QuizChoice` marks no option correct and reads "Not quite — . {explanation}" (`QuizChoice.tsx:59`). The walker only catches this for walked lessons that reference the item, by failing to find a radio named after the raw id. Drafts and quiz items not referenced by a `quiz-choice` step are never checked.
**Fix:** Add a `.superRefine` to `quizItemSchema` (and the matching JSON Schema note):
```ts
.superRefine((q, ctx) => {
  const ids = q.options.map((o) => o.id);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", path: ["options"], message: "option ids must be unique" });
  if (!ids.includes(q.answer)) ctx.addIssue({ code: "custom", path: ["answer"], message: "answer must be one of the option ids" });
})
```
Also apply `quizWordIssue` to every `quiz[]` item, not only to items a step references.

### WR-06: The frozen lock is never checked for completeness, so ids added to a shipped lesson stay unfrozen

**File:** `.github/workflows/ci.yml:59-61`, `scripts/check-frozen.ts:200-214`, `scripts/content/freeze.ts:90-96`
**Issue:** check-frozen only fails when a lock entry disappears from the spec, or when a shipped lesson is missing from the lock altogether. If a shipped lesson later gains a step, quiz item or data ref, the spec is a superset of the lock and check-frozen passes. `content:freeze --check` exists but runs neither in CI nor in pre-commit. So the new id is never frozen unless the author remembers to re-run the freeze, and a later PR can rename or remove it with no failure. That breaks CONT-06 ("frozen … additive-only, CI-enforced").
**Fix:** Add `- run: node scripts/content/freeze.ts --check` to the `test` job next to `report:roles:check`, and add it to `.husky/pre-commit`. Alternatively, in `findFrozenViolations`, report any id that a shipped head spec has and the head lock lacks.

### WR-07: smoke-protection counts any 401/403 as PROTECTED, without evidence that Vercel Authentication answered

**File:** `scripts/smoke-protection.ts:53-67`
**Issue:** Any URL that answers 401 or 403 without the app fingerprint gets the verdict PROTECTED. A 403 from a firewall or bot-challenge rule, from a corporate proxy, or from an unrelated host gives a false proof of PLAT-03. The script's own doc says "A dead or unknown URL is never proof of protection".
**Fix:** Require Vercel-specific evidence for a PROTECTED verdict. For example, the `server: Vercel` header plus an `x-vercel-id` header, plus either a `_vercel_sso_nonce` `set-cookie` or a body marker of the Vercel Authentication page (or a 3xx to `vercel.com/sso-api`/`/login`). Otherwise return NOT PROVEN. Add fixtures for a bare 403 with no Vercel headers.

### WR-08: The content-leak gate relies on an exact title substring, so it misses escaped titles and leaks without the title

**File:** `scripts/lib/bundle.ts:156-164`, `scripts/check-bundle.ts:62-78`
**Issue:**
- `f.text.includes(title)` fails when the minifier escapes the title: quotes become `\"`, a backslash or non-ASCII character (titles here use `’`) can become `’`.
- It also fails when the leaked artefact is a lesson's MDX chunk, which never contains the spec title.

The title is also the weakest identifier: it is limited to 40 characters and may collide with shipped copy.
**Fix:** Also match each non-shipped lesson's id as a quoted string (`"${id}"` and `'${id}'`) and its route `/learn/${id}`. These are kebab ASCII and survive minification unchanged. Also match the JSON-escaped form of the title (`JSON.stringify(title).slice(1, -1)`) alongside the raw one.

### WR-09: What's new entries for lessons that are not shipped ship their title and summary in the study build

**File:** `scripts/lib/content/vite-plugin.ts:284,308`, `scripts/lib/content/rules/whats-new.ts:35-48`, `src/routes/whats-new.tsx:35-67`
**Issue:** `whatsNew` is emitted unfiltered into every build. The rule only checks that each listed id is *a* lesson, so drafts and fixtures pass. The page drops the lesson link but keeps the entry. So "New: Pressing traps (coming)" text for a draft ships to production and announces content that is not there. The content-leak gate does not scan summaries.
**Fix:** In the validator, require every `lessonIds` entry to name a lesson with `status === "shipped"` and `fixture === false`. In `buildModuleData`, filter out entries whose `lessonIds` are non-empty and include no included lesson.

### WR-10: Duplicate lesson ids and folder/spec mismatches are not detected

**File:** `scripts/lib/content/context.ts:150-166`, `scripts/lib/content/vite-plugin.ts:85-103,295-300`, `scripts/check-frozen.ts:269-282`
**Issue:** No rule rejects two `lesson.json` files with the same `id`, or a folder whose `<track>/<chapter>/<lesson>` path disagrees with `spec.track`, `spec.chapter` or `spec.id`. With a duplicate id:
- `loaders` gets a duplicate object key (last wins).
- `findLesson` returns the first match.
- `readSpecs` in check-frozen keeps the last spec by path sort, so a frozen lesson can be shadowed by a second spec that keeps the frozen ids while the real lesson changes.
- The prereq graph merges the two lessons' edges.
**Fix:** Add a `lesson-id` rule:
1. Make the id unique across `ctx.lessons`.
2. For `content/tracks/*`, require `dir === content/tracks/${spec.track}/${spec.chapter}/${spec.id}`.
3. For fixtures, require `dir === content/_fixtures/${spec.id}`.

In check-frozen, fail on a duplicate id in `readSpecs`.

### WR-11: The reduced-motion pass cannot see requestAnimationFrame or JS-driven motion

**File:** `tests/walker/motion.ts:10-19`, `tests/walker/passes.ts:366-371`
**Issue:** `document.getAnimations()` returns only CSS and WAAPI animations. The scene playback clock runs on `requestAnimationFrame` (`src/scene/playback/loop.ts:153,161`), and JS-tweened `motion` values do not appear either. Each probe is also a single instant. The pass only proves no CSS motion. Only scene-playback gets a targeted `data-motion="stepped"` check. Any future interaction that animates in JS under reduced motion passes QA-05.
**Fix:** Install an init script in the reduced-motion context that wraps `window.requestAnimationFrame`. Have it count callbacks over a short window (for example 500 ms) after each settle, and fail if frames keep running while nothing is playing. Alternatively, require every registered interaction to expose a `data-motion` attribute that the walker asserts generically.

### WR-12: The quiz-choice oracle never checks that the graded result is "correct"

**File:** `tests/oracles/quiz-choice.ts:50-61`
**Issue:** `assertDone` checks that the panel, the feedback and the readout exist, but not that the chosen answer was graded correct. If the component's grading and the manifest key disagree (component bug, or a key/label mismatch caught nowhere else, see WR-05), the walker still passes.
**Fix:** In `assertDone`, assert `quiz.locator('[data-quiz-option][data-answer="correct"]')` has count 1 and is the option whose label is `answerLabel`. Also assert the readout starts with `QUIZ_CORRECT` (pass the quiz key into `assertDone`, or record it on the page).

## Info

### IN-01: No CSP or frame-ancestors header on the deployment

**File:** `vercel.json:7-15`
**Issue:** The deployment sends only `nosniff` and a referrer policy. There is no Content-Security-Policy and no `frame-ancestors`/`X-Frame-Options`. This is defense in depth against an MDX or link gate miss (CR-02).
**Fix:** Add `Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-<theme-script-hash>'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; object-src 'none'; base-uri 'self'`.

### IN-02: `--redact` keeps the query string

**File:** `scripts/smoke-protection.ts:122-125`
**Issue:** A URL that carries `?x-vercel-protection-bypass=…` or a share token keeps it in the logged and written output.
**Fix:** Drop `u.search` (or redact each value) when `--redact` is set.

### IN-03: check-frozen fails open on a git read error

**File:** `scripts/check-frozen.ts:235-238,264-267`
**Issue:** `read()` returns `null` for any non-zero `git show`. `readLock` then treats the base as "nothing frozen" and skips the base-against-head comparison. A missing path and a real git error look the same.
**Fix:** Tell "does not exist" apart from other errors (`git cat-file -e rev:path` first) and return exit 2 on the latter.

### IN-04: The What's new feed-wide check runs only when a first lesson exists

**File:** `scripts/lib/content/rules/whats-new.ts:24`
**Issue:** In a tree with zero lessons, a broken feed or bad ids are never reported by the validator. Only the build catches the schema.
**Fix:** Move the feed check into the CLI (`validate-content.ts`), or into a context-level rule that runs once.

### IN-05: `.vercelignore` duplicates the local-only dataset list by hand and misses some ignored paths

**File:** `.vercelignore:6-17`
**Issue:**
- A new `localOnlyDatasets` entry in `deploy/deny-manifest.json` will be uploaded on a CLI deploy until someone edits this file.
- `public/pyodide/`, `.*.tmp/`, `coverage/` and `*.log` (all git-ignored) are not listed.

check-bundle still gates `dist/`, but raw licensed data would leave the machine.
**Fix:** Add a test in `deploy-config.test.ts` that every `localOnlyDatasets` entry and every `.gitignore` data or secret rule has a `.vercelignore` line. Add the missing paths.

### IN-06: Pre-commit validates the working tree, not the staged content

**File:** `.husky/pre-commit:5`
**Issue:** `validate-content.ts` reads files from disk after lint-staged, so with partial staging it can pass on content that is not committed. CI is the real gate, so this is Info.
**Fix:** Document the limitation, or run the validator against a `git stash --keep-index` tree.

### IN-07: Duplicated helpers that can drift

**File:** `scripts/lib/content/rules/prereq.ts:31-36` vs `rules/ids.ts:24-29`; `scripts/lib/content/claims.ts:44-47` vs `rules/data.ts:91-94`; `scripts/lib/content/vite-plugin.ts:85-103` vs `context.ts:150-166` vs `scripts/content/freeze.ts:25-37`; `scripts/review/browser.ts:414-423` vs `tests/walker/words.ts:177-194`; `tests/walker/motion.ts:13-17` vs `22-30`
**Issue:**
- `lineIn` is copied in `prereq.ts` and `ids.ts`.
- `enclosingStep` is copied in `claims.ts` and `data.ts`.
- Three separate lesson-discovery walkers exist (the build, the validator and the freezer must agree on what a lesson is).
- Two DOM step-word counters exist.
- Two identical animation filters exist.
**Fix:** Import `lineIn` from `ids.ts` in `prereq.ts`. Export one `enclosingStep` from `parse.ts`. Have `vite-plugin.ts` and `freeze.ts` use `discoverLessonDirs`. Share one `stepText` in-page function. Use one predicate in `motion.ts`.

### IN-08: Generality without instantiation — `lessonsInChapter` is superseded by `browse.chapterLessons`

**File:** `src/content/lessons.ts:55-65`
**Category:** necessity
**Issue:** The only caller is `src/content/lessons.test.ts:8,23`. `ChapterPage.tsx:52` uses `chapterLessons` from `browse.ts`, which has the same filter and sort. No production code calls this export.
**Fix:** Delete `lessonsInChapter` and its test case, or have it delegate to `chapterLessons(lessons, order, …)`.

### IN-09: Lesson routes have no skip link, and the unknown-lesson page has no app bar

**File:** `src/content/runtime/LessonFrame.tsx:305`, `src/routes/learn/LessonPage.tsx:63-77`
**Issue:**
- Shell pages render `AppBar` with "Skip to content" and `main#content tabIndex={-1}`.
- The lesson frame's `main#content` has no `tabIndex`, and `ShellBar` has no skip link.
- `UnknownLesson` renders a bare `main` with no app bar or navigation, unlike `NotFoundLayout` on the track routes.

Landmarks satisfy WCAG 2.4.1, but the pattern is inconsistent.
**Fix:** Add the skip link to `ShellBar` and `tabIndex={-1}` to the frame's `main`. Use `NotFoundLayout` (with `AppBar`) for `UnknownLesson`.

### IN-10: Opus and actor checks are substring and case-trim only

**File:** `scripts/lib/content/rules/shippable.ts:24,31-32`
**Issue:**
- `/opus/i` accepts `not-opus` or `opus-imitation`.
- `sameActor` treats `author` and `author-2` as different actors.

Both rely on honest agents.
**Fix:** Anchor the model regex (`/^claude-opus-/i` or an allow-list). Record verifier and author as structured run ids, and compare their agent-role prefix.

### IN-11: "More lessons in this part are coming next" compares concepts with lessons

**File:** `src/routes/tracks/ChapterPage.tsx:102`
**Issue:** `part.conceptCount > rows.length` assumes one lesson per concept. A part fully covered by fewer, multi-concept lessons shows "coming next" forever.
**Fix:** Compare the union of `lesson.concepts` in the rows against the part's concept ids, or drop the line until progress data exists.

---

_Reviewed: 2026-11-28T22:28:11Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
