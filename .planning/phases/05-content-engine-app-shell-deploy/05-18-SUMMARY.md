---
phase: 05-content-engine-app-shell-deploy
plan: "18"
subsystem: content-verification
tags: [qa-01, verification-record, shippable-gate, fixture, fresh-verifier]

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-13 verifier helper (content:verify worksheet/record) and shippable gate; 05-15 fixture lesson fx-a-goal-in-ten-actions"
provides:
  - "Fresh, independently regenerated verification.json for fx-a-goal-in-ten-actions (verifier gsd-verifier/05-18, model claude-opus-5-5)"
  - "Fixture status shippable, so the shippable gate runs on it on every validate and in CI"
affects: [content-engine, golden-lesson-process, phase-07]

actuals:
  tokens: 1500
  tasks: 2
  commits: 1
plan_head_before: 4a255e65132bc1bbca3209119bdbdef49e4df72b
plan_head_after: e9ab913e6acd2d6a89cdfeadd2db00223ec3869a

tech-stack:
  added: []
  patterns:
    - "Verifier fetches each registry URL itself (curl for HTML, pdftotext for the IFAB PDF), keeps passages only in git-ignored test-results/verify, and writes the record through the helper"

key-files:
  created: []
  modified:
    - content/_fixtures/fx-a-goal-in-ten-actions/verification.json
    - content/_fixtures/fx-a-goal-in-ten-actions/lesson.json
    - content/lesson-manifest.json

key-decisions:
  - "All 5 claims of fx-a-goal-in-ten-actions judged supported against freshly fetched source text; fixture flipped to shippable"
  - "Contested sides marked supported (each side is stated by its own source), which the plan allows for <Contested> sides"
  - "Data-bound stat attributed to src-nature-pappalardo-wyscout-events (the dataset manifest's attribution and a lesson source)"

patterns-established:
  - "PDF control characters (U+0007 from drop-cap extraction) are stripped before slicing the passage, so the hash matches the registry excerpt"

requirements-completed: [QA-01, QA-04]

coverage:
  - id: D1
    description: "Independent verification record for the fixture lesson, every claim re-judged against fetched text"
    requirement: QA-01
    verification:
      - kind: other
        ref: "npm run content:verify -- --record fx-a-goal-in-ten-actions --verdicts test-results/verify/fx-a-goal-in-ten-actions.verdicts.json --verifier gsd-verifier/05-18 --model claude-opus-5-5"
        status: pass
      - kind: integration
        ref: "node scripts/validate-content.ts (shippable gate)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Fixture shippable and still walks cleanly"
    requirement: QA-04
    verification:
      - kind: e2e
        ref: "npx playwright test -c playwright.walker.config.ts"
        status: pass
      - kind: unit
        ref: "npx vitest run scripts/lib/content"
        status: pass
    human_judgment: false

duration: 35min
completed: 2026-11-28
status: complete
---

# Phase 5 Plan 18: Fresh verifier record for the fixture lesson Summary

**A fresh Opus verifier re-fetched the IFAB Laws PDF, the Coaches' Voice and Planet Football articles and the published scene file. It judged all 5 claims of fx-a-goal-in-ten-actions as supported and wrote a new record through the helper. The fixture is now `shippable` and passes the gate, the vitest suite and the walker.**

## Performance

- **Duration:** about 35 min
- **Completed:** 2026-11-28 (UTC)
- **Tasks:** 2 of 2
- **Files modified:** 3

## Claim verdicts

The verdicts were rebuilt from scratch. Earlier verdicts were not used.

| claimId | Step | Source fetched | Verdict | Deciding text (paraphrase) |
|---|---|---|---|---|
| see-the-chain/stat-1 | see-the-chain | `/data/wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json` at `#/events/9/t` (src-nature-pappalardo-wyscout-events) | supported | Value is 18.37. events/0 is Mangala's first pass at t 0, and events/9 is Sané's goal shot. At `digits="1"` the shown value is 18.4 s. |
| do-the-goal-rule/rule-1 | do-the-goal-rule | IFAB Laws of the Game 2026/27 PDF, registry URL (src-ifab-laws-2026-27) | supported | Law 10 §1: a goal needs the whole ball over the goal line, between the posts and under the bar. The passage hashes to registry excerpt `goal-scored`. |
| connect-shapes/contested-1.side-1 | connect-shapes | Coaches' Voice "Formations: football tactics explained" (src-coachesvoice-formations-explained) | supported | Guardiola says formations are "nothing more than phone numbers". The article says this implies his players move from their positions so much that the starting shape does not matter. |
| connect-shapes/contested-1.side-2 | connect-shapes | Planet Football "Are formations worth the whiteboard…" (src-planetfootball-formations-whiteboard) | supported | Cox: formations still work well defensively, and three at the back is fundamentally different from four at the back. |
| connect-shapes/fact-1 | connect-shapes | Planet Football, same article (src-planetfootball-formations-whiteboard) | supported | After the 5-1 win over Hull in 2016, Klopp said "We defend in a 4-4-2" and that in possession the shape "can be everything". |

All three web sources returned HTTP 200 with no login and no bypass. No fetched page contained instructions aimed at the reader or at an agent, so there was no prompt injection to note (T-05-48).

Judgement note on side 1: the lesson says Guardiola calls formations telephone numbers "because his players move so much". The source gives that reason as the article's reading of his remark, not as his own words. The passage links the two directly, so the side is judged supported. An author who wants a stricter wording could write "Guardiola calls formations phone numbers; his players move so much the shape barely matters".

## Accomplishments

- Worksheet regenerated (`contentSha256` b1c4eb97…0bce, 5 claims, Opus required).
- Verdicts file written to git-ignored `test-results/verify/fx-a-goal-in-ten-actions.verdicts.json`. Each excerpt is at most 23 words.
- `verification.json` rewritten by the helper: verifier `gsd-verifier/05-18`, model `claude-opus-5-5`, 5 claims, 0 unsupported. It stores no passage.
- `lesson.json` status changed from `draft` to `shippable`. The manifest was regenerated with `validate-content --write`.

## Task Commits

1. **Task 1: Worksheet, fetch, judge, verdicts file.** No commit: the only output is the git-ignored verdicts file.
2. **Task 2: Record and status flip.** `e9ab913` (feat)

## Verification results

- `npm run validate`: 2 lessons checked, no problems. The shippable gate ran on the fixture.
- `npx vitest run scripts/lib/content`: 14 files, 172 tests passed.
- `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts`: 19 passed.
- `! git grep -q '"passage"' -- content`: passed. No passage is in tracked content.
- `grep -c "gsd-verifier/05-18" verification.json` = 1, and `grep -c '"status": "shippable"' lesson.json` = 1.

## Deviations from Plan

### Process notes

**1. The stale verdicts file was briefly visible.** While I was building the new verdicts file, my generator script threw before it wrote anything. My check command then printed the old git-ignored `test-results/verify/fx-a-goal-in-ten-actions.verdicts.json` from the earlier run. By then all five verdicts and passages were already fixed in my script from my own fetches. Nothing in the old file was reused, and my script then overwrote it. The old committed `verification.json` was not read before the helper overwrote it.

**2. PDF extraction artefact.** pdftotext put a U+0007 control character inside "A goal is scored". I stripped control characters before slicing the passage. The passage then hashed to registry excerpt `goal-scored` (f413f12f…6ac3).

**3. Formatting.** `validate-content --write` writes the manifest with expanded arrays. lint-staged (Biome) re-formatted it at commit, so the committed manifest diff is the status line only.

Otherwise the plan was executed as written.

## Issues Encountered

None.

## Next Phase Readiness

The QA-01 path is now shown end to end: an independent verifier wrote the record, and the gate keeps the fixture shippable on every later edit. Any edit to lesson.mdx or lesson.json content makes `contentSha256` stale and needs a new verification.

## Self-Check: PASSED

- FOUND: content/_fixtures/fx-a-goal-in-ten-actions/verification.json
- FOUND: e9ab913 (ancestor of HEAD)
