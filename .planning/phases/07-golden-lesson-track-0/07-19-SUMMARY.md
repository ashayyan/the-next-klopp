---
phase: 07-golden-lesson-track-0
plan: "19"
subsystem: content-verification
tags: [verification, track-0, walker, learning-science]

requires:
  - phase: 07-golden-lesson-track-0
    provides: "the tour (07-15) and the loop lesson (07-17) at draft, verify-lesson worksheet/record CLI"
provides:
  - "Separate-verifier records (gsd-verifier/07-19, claude-opus-5-5) for how-the-app-works and the-lesson-loop"
  - "A checked list of the tour's app statements against the fixtures build"
  - "Both Track 0 lessons held at draft with named gaps for an authoring fix"
affects: [07-20, 07-21, track-0, walker, bundle-budget]

actuals:
  tokens: 1700
  tasks: 2
  commits: 1
plan_head_before: c00aefd
plan_head_after: 9b30acb6515d8b31e7013ae3003dd8f3a03052b5

tech-stack:
  added: []
  patterns:
    - "Verifier reads the fetched abstract through public scholarly APIs (OpenAlex, PubMed) when the DOI landing page refuses; no retry, no bypass"

key-files:
  created:
    - content/tracks/t00-start-here/part-a/how-the-app-works/verification.json
    - content/tracks/t00-start-here/part-a/the-lesson-loop/verification.json
  modified:
    - .planning/phases/07-golden-lesson-track-0/deferred-items.md

key-decisions:
  - "the-lesson-loop stays draft: the Cepeda 2006 Fact (spread-out study beats packed study) is unsupported; the fetched abstract does not state the direction"
  - "how-the-app-works stays draft: every app statement held, but with status shippable the walker failed 6 tests (replica confusion-dialog keyboard contrast, lesson route 300.1 KB of 300, Track 0 page spec)"
  - "The 300 KB lesson-route budget was not raised; the right fix is a per-lesson spec split"

requirements-completed: []

duration: 25min
completed: 2026-11-30
status: complete
outcome: held-at-draft
---

# Phase 7 Plan 19: Track 0 separate verification Summary

**Fresh Opus verifier recorded both Track 0 lessons. Two of the three learning-science Facts are supported. The Cepeda spacing Fact is not, because the fetched abstract never says spaced study beats massed study. Every tour statement holds on the real app. Both lessons stay draft: one Fact is unsupported, and three walker problems appear once the tour is shippable.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-11-30
- **Tasks:** 2 of 2 executed (outcome: the plan's "stop with a report" branch)
- **Files committed:** 3

## Isolation

The verifier read only the files the tasks name: both lessons' `lesson.json` and `lesson.mdx`, the worksheets, the three registry entries, and `verify-lesson.ts`. It also read the app code and walker specs it needed to drive the screens, and the `pitch-dimensions` lesson to check the loop's stage lines. It did not read the 07-15 or 07-17 plans or summaries.

## Claims (the-lesson-loop)

Sources fetched 2026-11-30T01:13Z. The DOI landing pages returned HTTP 403 (SAGE, APA), and the eScholarship open-access PDF of Cepeda returned an empty 202. Each got one plain fetch with no retry and no bypass. Abstracts were read through OpenAlex, Crossref and PubMed E-utilities, the registry's stated access path. The passages are kept only in git-ignored `test-results/verify/`.

| Claim | Source | Verdict | Why |
|-------|--------|---------|-----|
| see-eight-stages/fact-1: expert review of ten techniques rated practice testing high, rereading low | Dunlosky 2013 | supported | Abstract: 10 techniques; practice testing high utility; rereading one of five low |
| see-eight-stages/fact-2: review of verbal recall experiments found spread-out study beats packed study | Cepeda 2006 | **unsupported** | Abstract: meta-analysis of 317 experiments examined spacing and lag. Best gap grows with retention interval. It does not state that spaced beats massed |
| reveal-after-guess/fact-1: five lab experiments, answering before studying, even wrongly, beat extra study time | Richland 2009 | supported | Abstract: 5 experiments. Pretest condition beat extended study in all of them, counting only items not retrieved on the pretest. "Laboratory" narrows the claim; it does not strengthen it |

Quiz explanations: `q-why-guess` matches Richland (supported). `q-why-spacing` ("spread-out sessions beat packed ones") has the same gap as fact-2. Stage lines: all eight match the `pitch-dimensions` steps: SizeStill hook, Law 1 ranges, drag-corner `pitch-size`, predict and reveal, `scene-playback` with Previous/Next frame buttons on a City Premier League goal, three lock-in quizzes, connect links.

## App statements (how-the-app-works)

These were checked on the fixtures build (`dist-walker`, preview on port 4174, feedback written to a scratch directory outside the repo). The preview was stopped afterwards.

| Statement | Screen checked | Result |
|-----------|----------------|--------|
| Home shows one thing to do; the lesson button is the one filled button | `/` fresh profile and reviews-due profile | Held: one `[data-primary]`, one filled button ("Start: How big is a pitch?" / "Start today's reviews") |
| Quiet short-session button, about 4 min | `/` reviews-due profile | Held: "Short session, about 4 min", `data-variant="quiet"`, opens `/session` |
| A short session counts as a full study day | "That's enough", then the end view | Held: "That counts as a full day."; `studyDays` row `lowEnergy: true` |
| After two weeks away: welcome-back card with one easy first step, no count, piled-up cards spread over later days | `/` away-8-days profile, clock 2026-12-16 | Held: h1 "Welcome back", one primary "Resume: …", no banned or count wording, 5 of 7 cards due today, 2 moved to 2026-12-17 |
| "I'm confused here" in the bar saves a short note on this computer for the build team | `/learn/fx-pitch-tools` bar | Held: dialog says "Saved on this computer for the build team to read."; "Note saved on this computer."; a jsonl line was written to the preview's feedback dir |
| Progress stays in this browser on this computer; Export progress on Your progress keeps a copy | `/progress` | Held: "Progress is stored in this browser at this address…", "Export progress" button |

## Walker (tour set to shippable, then reverted)

`npm run e2e`: 241 passed, 6 failed:

1. `walker.spec.ts:168` how-the-app-works keyboard pass at 375, 768 and 1440 px, step 6 `do-find-confusion` after the interaction: "color-contrast could not be decided for text". The open app-replica confusion dialog overlaps the page. This is a component or oracle problem.
2. `walker.spec.ts:127` performance budget: `pitch-dimensions` JS 300.1 KB gzip and `fx-a-goal-in-ten-actions` 300.0 KB gzip, budget 300 KB. At draft the same route is 299.3 KB (re-run passed, 22 of 22).
3. `track-zero.spec.ts:37` expects no Track 0 lesson in the build. This is the expected state change; the spec needs its post-ship branch.

After the revert, `validate` passed, the manifest was byte-identical to HEAD, the targeted re-run passed (22 of 22) and `npm run build:vercel` passed ("bundle ok: 119 files").

## Task Commits

1. **Task 1: worksheets, fetch, verdicts, app checks.** No commit: its outputs are git-ignored under `test-results/verify/`. The tracer verify passed.
2. **Task 2: records, status, walk.** `9b30acb` (docs): both verification records and the deferred-items entry.

## Deviations from Plan

None to the plan's steps. The plan's failure branch was taken: the claim gap and walker failures were reported, and both lessons kept `draft`.

## Next Phase Readiness

- Authoring fix needed for the Cepeda Fact and `q-why-spacing`: re-cite to Dunlosky, or reword to what the abstract states. After that, a fresh Opus verifier re-records.
- Fixes needed before the tour can ship: replica dialog keyboard contrast, per-lesson spec split for the 300 KB route budget, and the track-zero spec's post-ship branch. Details are in `deferred-items.md`.

## Gap closure (author pass, 2026-11-30)

An author/engineer executor (not a verifier) fixed the gaps above. It wrote no verification records and set no lesson shippable in a commit. Both Track 0 lessons are still `draft`. A fresh Opus verifier must re-run 07-19.

| Gap | Fix | Commit |
|-----|-----|--------|
| Cepeda Fact and `q-why-spacing` unsupported | The OpenAlex abstracts for both DOIs were read on 2026-11-30 (both registry entries have `automated_access: yes`). The Cepeda Fact now says only what its abstract states: "A review of verbal recall experiments found the best gap between sessions grows the longer you must remember". The `q-why-spacing` explanation now rests on Dunlosky 2013, whose abstract rates distributed practice as high utility because it helps learners of different ages: "An expert review of ten study techniques rated spread-out practice as highly useful for learners of many ages." Two words were cut from the step body to stay inside the 60-word screen limit. Everything is paraphrased; no passage was copied. | `855ba99` |
| Replica confusion dialog overlapped the page (keyboard pass, 3 widths) | The `open-confusion` replica now renders the real popover into a note area under the practice bar. That area takes the open popup's height plus its 8 px gap, so the popover covers only the copy's empty panel. `Popover` and `ConfusionButton` gain an additive `stayBelow` option, so the popup never flips above the bar. Axe still runs on the open popover; nothing is excluded. | `67c90f6` |
| Lesson route 300.1 KB of 300 | `virtual:tnk-lessons` now lists lessons as summaries: steps keep id, stage and item interaction; quiz items keep id, type and review flag. Each lesson's full spec is its own chunk (`virtual:tnk-lesson-spec/<id>`, `loadLesson()`). The lesson route loader reads only the open lesson's spec. Review and the short session load only the specs of the cards in their queue. No budget was changed. | `392a928` |

**Budget (walker perf spec, fixtures build, tour set shippable locally, median of 3):**

| Route | Before | After | Budget |
|-------|--------|-------|--------|
| shell `/` | 212.7 KB | 210.4 KB | 220 |
| shell `/tracks` | 211.0 KB | 208.7 KB | 220 |
| `pitch-dimensions` | 300.2 KB | 299.4 KB | 300 |
| `fx-a-goal-in-ten-actions` | 300.2 KB | 299.2 KB | 300 |
| `fx-pitch-answers` | 300.0 KB | 299.5 KB | 300 |
| `how-the-app-works` | 299.8 KB | 298.5 KB | 300 |

"Before" was measured after the dialog fix, which is why it is 0.1 KB above the verifier's 300.1. The margin is still under 1 KB. The next headroom is the app-tour replica chunk (`replicas`, about 1.7 KB with `RecapCard`): every lesson route loads it through the MDX component map, even lessons with no replica. Lazy-loading `ReplicaFrame` would remove it. This was not done here.

**Walker with the tour shippable (local only, reverted afterwards):** `npm run e2e` gave 246 passed and 1 failed. The only failure is `tests/walker/track-zero.spec.ts:37` ("before the lessons ship the page keeps the coming-next panel"). That is the expected state change. All three keyboard passes and every perf budget now pass. After the revert, the manifest was byte-identical to HEAD.

**Verify at draft (committed state):** `npm run validate`: no problems. `npx vitest run`: 196 files, 3175 passed, 11 skipped. `npm run typecheck`: passed. `npm run lint`: passed. `npm run e2e`: 240 passed. Lesson routes measured 298.2 to 299.0 KB; the shell measured 209.9 KB at `/`. `npm run build:vercel`: "bundle ok: 120 files".

**Left for the 07-19 re-run:** `track-zero.spec.ts:37` expects no Track 0 lesson in the build. It must change when the re-run ships the tour, and only to match the new intended state (the post-ship branch), never to loosen it.

## Self-Check: PASSED

- FOUND: content/tracks/t00-start-here/part-a/how-the-app-works/verification.json (1 x gsd-verifier/07-19)
- FOUND: content/tracks/t00-start-here/part-a/the-lesson-loop/verification.json (1 x gsd-verifier/07-19)
- FOUND: commit 9b30acb
- No `"passage"` under content/tracks

## Re-run (fresh verifier, 2026-11-30)

**Outcome: the tour (`how-the-app-works`) ships. The loop lesson (`the-lesson-loop`) stays draft. All three of its Facts are now supported, but with it shippable the walker fails: two primary buttons on one screen, and four lesson routes over the 300 KB budget. T0-01 and T0-05 are not marked complete.**

A fresh Opus verifier (gsd-verifier/07-19, claude-opus-5-5) ran this. It did not reuse any earlier verdict. It did not edit lesson content.

- Re-run base: `plan_head_before: b4eeb83`
- Task commits: `a0f1bca`, `df04e9a` (measured: 2 commits from b4eeb83 to df04e9a)
- Plus this SUMMARY's docs commit

### Claims (the-lesson-loop, content hash f6d8947c…)

Fetched 2026-11-30T01:55Z. Each DOI landing page got one plain fetch. All three returned 403 (SAGE, APA). None was retried or bypassed. All three registry entries have `automated_access: yes` through public scholarly APIs. The abstracts were read from OpenAlex, and the Cepeda and Richland abstracts were cross-checked in PubMed E-utilities; the text was identical. Passages are kept only under the git-ignored `test-results/verify/`. Any instructions inside fetched text were ignored.

| Claim | Source | Verdict | Why |
|-------|--------|---------|-----|
| see-eight-stages/fact-1: expert review of ten study techniques rated practice testing highly and rereading low | Dunlosky 2013 | supported | The abstract covers 10 techniques. Practice testing got a high-utility rating. Rereading is one of five rated low utility |
| see-eight-stages/fact-2: review of verbal recall experiments found the best gap between sessions grows the longer you must remember | Cepeda 2006 | supported | The abstract reports a meta-analysis of 317 experiments: "the ISI producing maximal retention increased as retention interval increased". The lesson states this, and nothing more. "Found" matches the abstract's plain statement of that result |
| reveal-after-guess/fact-1: in five laboratory experiments, answering before studying, even wrongly, helped later learning more than extra study time | Richland 2009 | supported | In all 5 experiments the test condition beat extended study, even though only items not retrieved on the pretest were analysed. "Laboratory" narrows the claim; it does not strengthen it |

Quiz explanations (not worksheet claims, judged anyway):

- `q-why-guess` ("In lab experiments, answering before studying helped later learning, even when the answer was wrong"): supported by Richland.
- `q-why-spacing` ("An expert review of ten study techniques rated spread-out practice as highly useful for learners of many ages"): supported by the Dunlosky abstract. Distributed practice got a high-utility rating "because they benefit learners of different ages and abilities". Its second sentence describes app behaviour.

Stage lines of `touch-step-around`: all eight match the `pitch-dimensions` steps they name.

- hook `SizeStill standard` with a fan question
- see `SizeStill law1`, titled "The smallest and largest pitch Law 1 allows", 90 by 45 m and 120 by 90 m
- touch `pitch-size` interactive
- predict and reveal `predict-then-reveal`
- do `scene-playback` on a Wyscout Premier League goal
- three lock-in `quiz-choice` steps
- two `ConnectRow` links

`revealText` says Predict and Reveal are one step on the rail. That holds: `StepRail` has seven cells, and Predict covers both.

### App statements (how-the-app-works)

Checked on the fixtures build (`dist-walker`, preview on 4174, feedback sent to a scratch folder outside the repo, time zone Asia/Riyadh). The preview was stopped afterwards.

| Statement | Screen checked | Result |
|-----------|----------------|--------|
| Home shows one thing to do; the lesson button is the one filled button | `/` fresh profile (2026-11-28) and reviews-due profile (2026-12-10) | Held: one `[data-primary]` each ("Start: How big is a pitch?", "Start today’s reviews") |
| Quiet short-session button, about 4 min | `/` reviews-due | Held: "Short session, about 4 min", `data-variant="quiet"`, opens `/session` |
| A short session counts as a full study day (quiz explanation) | `/session` then "That’s enough" | Held: end view "That counts as a full day."; `studyDays` row 2026-12-10 `units: 1`, `lowEnergy: true` |
| After two weeks away: welcome-back card with one easy first step, no count, piled-up cards spread over later days | `/` away-8-days profile, clock 2026-12-16 | Held: h1 "Welcome back", one primary "Resume: Pitch tools test", no banned or count wording. Of 7 cards, 5 are due today and 2 moved to 2026-12-17 |
| "I'm confused here" in the bar saves a short note on this computer for the build team | `/learn/fx-pitch-tools` | Held: the dialog says "Saved on this computer for the build team to read.", then "Note saved on this computer."; one jsonl line in the scratch feedback folder |
| Progress stays in this browser on this computer; Export progress on Your progress keeps a copy | `/progress` | Held: "Progress is stored in this browser at this address…", one "Export progress" button |

### Records and status

- `content:verify --record` wrote both records as gsd-verifier/07-19, claude-opus-5-5: the loop lesson with 3 claims and 0 unsupported, the tour with 0 claims. Commit `a0f1bca`.
- Full walker run 1, both lessons shippable: 243 passed, 11 failed.
  - **One primary button, 6 tests:** the-lesson-loop pointer, reduced-motion, keyboard 375/768/1440 and deep link. On `touch-step-around`, `main [data-variant="primary"]` matches two buttons: loop-steps "Play" (`LoopSteps.tsx`, `variant="primary"`, disabled at the last stage) and "Continue to Predict". This is a component problem.
  - **Route budget, 4 tests:** `fx-pitch-answers` 300.2, `pitch-dimensions` 300.2, `fx-a-goal-in-ten-actions` 300.0 and `the-lesson-loop` 300.0 KB gzip, against a budget of 300. The budget was not raised.
  - **Legend, 1 test:** the known `legend.spec.ts:36` race (07-16).
- So the-lesson-loop went back to `draft`. Its record stays, and it is valid while its content hash is unchanged.
- Run 2, tour only: 245 passed, 2 failed (`answers.spec.ts:107` and `pitch-size.spec.ts:192`, timing). Both passed in an isolated re-run (35 of 35).
- Run 3, tour only: **247 passed, 0 failed**. Commit `df04e9a` sets the tour shippable and regenerates the manifest (Biome-formatted, 2 status lines).
- `track-zero.spec.ts:37` now holds the post-ship expectation. The Track 0 page has no coming-next panel and one row list. The rows are, in order: the tour, `/goals`, `/start/placement`, `/roles`, then `/learn/the-lesson-loop` only once the manifest walks it. There is no `[data-primary]`, the footer has 3 links, and axe passes. The spec also requires the tour to be walked. Every assertion is exact; none was loosened.

### Verify (committed state)

- `npm run validate`: 6 lessons, no problems
- `npx vitest run`: 196 files, 3175 passed, 11 skipped
- `npm run typecheck`: passed
- `npm run lint`: passed
- `npm run e2e`: 247 passed
- `npm run build:vercel`: "bundle ok: 120 files"
- No `"passage"` under `content/tracks`

**Gzip (walker perf, run 3), against budgets of 220 KB (shell) and 300 KB (lesson routes):**

| Route | KB gzip |
|-------|---------|
| shell `/` | 210.4 |
| shell `/tracks` | 208.7 |
| `how-the-app-works` | 298.5 |
| `fx-pitch-tools` | 298.7 |
| `fx-a-goal-in-ten-actions` | 299.2 |
| `pitch-dimensions` | 299.4 |
| `fx-pitch-answers` | 299.5 |

### Deviations

- **[Plan branch] Partial ship.** The plan's failure branch applies to the loop lesson only ("keep `draft` for the affected lesson"). The tour passed everything, so it ships alone.
- **[Rule 3] Manifest formatting.** `validate --write` emits the manifest unformatted, so `biome format --write` was run on it before each commit. This is content-neutral.
- **[Test state change] Track 0 page spec.** `track-zero.spec.ts:37` reads the shipped Track 0 set from the manifest, so it stays exact when the loop lesson ships.

Details for the authoring fix are in `deferred-items.md`, "07-19 re-run".

### Self-Check (re-run): PASSED

- FOUND: both `verification.json` files, each with 1 x gsd-verifier/07-19
- FOUND: commits a0f1bca and df04e9a on HEAD
- how-the-app-works reads `"status": "shippable"`; the-lesson-loop reads `"status": "draft"`, with the reason above

## Final ship (engineer pass, 2026-11-30)

**Outcome: both Track 0 lessons are `shippable`. T0-01 and T0-05 are complete in REQUIREMENTS.md (already checked; `requirements.mark-complete` reported both as already complete).**

No lesson content changed. Only the-lesson-loop's `status` field moved from `draft` to `shippable`, and the manifest was regenerated (`validate --write`, Biome-formatted). The content hash is unchanged, so `npm run validate` still accepts the Opus record from `a0f1bca` ("6 lessons checked, no problems").

| Fix | Change | Commit |
|-----|--------|--------|
| Two primary buttons on `touch-step-around` | The loop-steps Play/Pause button keeps its accent fill, as the scene `PlaybackBar` does (DESIGN.md lists playback as an accent use), but it is a plain `<button>` with no `data-variant="primary"`. The step's Continue is the one primary. | `bea2eb2` |
| Lesson routes at 300.0 to 300.2 KB | `ReplicaFrame` in the MDX component map is now `lazy`, inside `Suspense`. The fallback is an empty `<Visual>`, so the screen is laid out as a visual screen before and after the chunk arrives. Only a lesson that uses `<ReplicaFrame>` loads the replica chunk. | `bfdbe03` |
| Status | the-lesson-loop `shippable`, manifest regenerated | `a2447df` |

**Gzip, walker perf spec, fixtures build, both Track 0 lessons shippable (budgets 220 KB shell, 300 KB lesson routes):**

| Route | Before (07-19 re-run) | After |
|-------|-----------------------|-------|
| shell `/` | 210.4 | 211.2 |
| shell `/tracks` | 208.7 | 209.5 |
| `pitch-dimensions` | 300.2 | 298.4 |
| `fx-pitch-answers` | 300.2 | 298.4 |
| `fx-a-goal-in-ten-actions` | 300.0 | 298.2 |
| `the-lesson-loop` | 300.0 | 298.2 |
| `fx-pitch-tools` | n/a | 297.7 |
| `how-the-app-works` | 298.5 (tour only) | 299.7 |

The shell numbers differ by under 1 KB because the loop lesson is now in the shipped start data (the "before" shell numbers were measured with only the tour). The tour route is the tightest, at 299.7 KB: it is the one route that loads the replica chunk, and the lazy split costs it a little chunk overhead. Margin is 0.3 KB. No budget was changed. Next headroom is in the tour route itself, not the other lesson routes.

**Verify (committed state):**

- `npm run validate`: 6 lessons, no problems
- `npx vitest run`: 196 files, 3175 passed, 11 skipped
- `npm run typecheck`: passed
- `npm run lint`: passed
- `npm run e2e` (full): 254 passed, 0 failed (the known legend race did not fire)
- `npm run build:vercel`: "bundle ok: 121 files"
- `track-zero.spec.ts` needed no change: it already reads the shipped Track 0 set from the manifest.

### Self-Check (final ship): PASSED

- FOUND: commits bea2eb2, bfdbe03, a2447df on HEAD
- the-lesson-loop reads `"status": "shippable"`; how-the-app-works reads `"status": "shippable"`
