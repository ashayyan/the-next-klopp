---
phase: 05-content-engine-app-shell-deploy
plan: "18"
subsystem: content-verification
tags: [qa-01, verification-record, fixture, fresh-verifier]

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-13 verify-lesson helper (worksheet and record modes) and the shippable gate; 05-15 fixture lesson fx-a-goal-in-ten-actions"
provides:
  - "content/_fixtures/fx-a-goal-in-ten-actions/verification.json written by gsd-verifier/05-18 (claude-opus-5-5): 4 supported, 1 unsupported"
  - "Stop report: connect-shapes/fact-1 is unsupported by src-planetfootball-formations-whiteboard; fixture stays draft"
affects: [05-content-engine-app-shell-deploy, authoring fix for fx-a-goal-in-ten-actions, re-run of 05-18]

actuals:
  tokens: 3200
  tasks: 2
  commits: 1

plan_head_before: 4fd5fd1b535b4444871158d11e1137267b08db9a
plan_head_after: c2dc4b4afa4ff6218f96214bf7abb79431cd690a

tech-stack:
  added: []
  patterns:
    - "Verifier cuts each passage as an exact substring of the fetched text, so the hash equals what was read"

key-files:
  created:
    - content/_fixtures/fx-a-goal-in-ten-actions/verification.json
  modified:
    - .planning/phases/05-content-engine-app-shell-deploy/deferred-items.md

key-decisions:
  - "connect-shapes/fact-1 judged unsupported: Planet Football never defines formation as the base label and structure as the shape in each phase; the claim is a synthesis across speakers"
  - "Contested sides judged supported, not contested: each source states its own side"
  - "Stat dataRef carries the scene file only (schema pattern has no JSON pointer); the pointer /events/9/t sits in the excerpt"

requirements-completed: []

coverage:
  - id: D1
    description: "Independent verification record for fx-a-goal-in-ten-actions, written through the helper"
    requirement: QA-01
    verification:
      - kind: other
        ref: "npm run content:verify -- --record fx-a-goal-in-ten-actions ... (written, 5 claims, 1 unsupported)"
        status: pass
      - kind: unit
        ref: "node scripts/validate-content.ts && npx vitest run scripts/lib/content"
        status: pass
    human_judgment: true
    rationale: "Fixture is not shippable; the unsupported claim needs an authoring fix and a re-run of 05-18"
  - id: D2
    description: "Fixture walker run"
    requirement: QA-04
    verification:
      - kind: e2e
        ref: "npx playwright test -c playwright.walker.config.ts"
        status: fail
    human_judgment: true
    rationale: "3 of 19 walker tests fail identically with and without the new record (pre-existing, logged in deferred-items.md)"

duration: 10min
completed: 2026-11-28
status: halted
---

# Phase 5 Plan 18: Fresh-verifier record for fx-a-goal-in-ten-actions Summary

**Independent Opus verifier fetched IFAB Laws 2026/27, Coaches' Voice and Planet Football, judged 5 claims, and wrote the record: 4 supported, `connect-shapes/fact-1` unsupported, so the fixture stays `draft` and the plan halts for an authoring fix.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-11-28T21:38Z
- **Completed:** 2026-11-28T21:48Z
- **Tasks:** 2 of 2 run; Task 2 took its designed stop branch
- **Files changed:** 2 (record, deferred items)

## Claim verdicts

| claimId | Step | Source fetched | Verdict | Deciding text (paraphrase) |
|---------|------|----------------|---------|----------------------------|
| `see-the-chain/stat-1` | see-the-chain | `/data/wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json` (`src-nature-pappalardo-wyscout-events`) | supported | `/events/9/t` = 18.37 (shot); `/events/0/t` = 0 (first pass); 1 digit gives 18.4 s |
| `do-the-goal-rule/rule-1` | do-the-goal-rule | IFAB Laws 2026/27 PDF, Law 10.1, p.103 (`src-ifab-laws-2026-27`) | supported | Goal needs the whole ball over the line, between posts, under the bar; hash equals registry excerpt `goal-scored` |
| `connect-shapes/contested-1.side-1` | connect-shapes | Coaches' Voice formations article (`src-coachesvoice-formations-explained`) | supported | Guardiola says formations are "phone numbers"; article explains his players leave their positions so much |
| `connect-shapes/contested-1.side-2` | connect-shapes | Planet Football whiteboard article (`src-planetfootball-formations-whiteboard`) | supported | Cox: solid structure without the ball; a fundamental difference between three and four at the back |
| `connect-shapes/fact-1` | connect-shapes | Planet Football whiteboard article (`src-planetfootball-formations-whiteboard`) | **unsupported** | See stop report |

All URLs came from the registry. Fetches: IFAB 2026-11-28T21:40:09Z (HTTP 200, PDF), Coaches' Voice 21:40:10Z (200), Planet Football 21:40:12Z (200). No login, bypass or paid service.

## Stop report (for the authoring executor)

- **claimId:** `connect-shapes/fact-1`
- **Step:** `connect-shapes` (lesson.mdx line 83)
- **Claim:** "The formation is the base label; the structure is the shape in each phase"
- **Source:** `src-planetfootball-formations-whiteboard`
- **Why unsupported:** No passage in the article states this split. The article uses "structure" for a side's organisation, mostly without the ball (Cox). Klopp says Liverpool defend in a 4-4-2 and in possession "it can be everything". Hunter calls formations "basic skeletons" and a 4-3-3 the starting shape. Together these point towards the idea, but no single passage defines formation as the base label and structure as the shape in each phase. The claim combines several speakers into a definition the source never gives.
- **Routing options (author's choice, not the verifier's):** reword the Fact to what one passage states (for example Klopp's defend-in-4-4-2 versus in-possession point), or cite a source that defines formation versus structure, then re-run 05-18.

Because one claim is unsupported, `lesson.json` keeps `status: "draft"`. `lesson-manifest.json` did not change.

## Task Commits

1. **Task 1: Worksheet, fetch, judge, verdicts file.** No commit. Its only output is the git-ignored `test-results/verify/fx-a-goal-in-ten-actions.verdicts.json` (plan: reversible working file). Its verify check passed: every worksheet claim has one verdict.
2. **Task 2: Write the record, stop branch.** `c2dc4b4` (test)

## Verification run

- `node scripts/validate-content.ts`: 2 lessons checked, no problems (fixture is draft, so the shippable gate does not block it)
- `npx vitest run scripts/lib/content`: 14 files, 172 tests passed
- `! git grep -q '"passage"' -- content`: no passage tracked
- `grep -c "gsd-verifier/05-18" .../verification.json`: 1
- `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts`: 16 passed, 3 failed. With `verification.json` moved out of the tree, the same 3 fail, so they existed before this plan (logged in `deferred-items.md`)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Stat dataRef without the JSON pointer**
- **Found during:** Task 2
- **Issue:** the helper refused `dataRef` with `#/events/9/t`, because the schema pattern allows only the dataset path.
- **Fix:** `dataRef` carries the scene path. The pointer is written in the excerpt. The lesson's `<Stat data>` still carries the full pointer.
- **Files modified:** working verdicts file only (git-ignored)
- **Commit:** c2dc4b4

**2. [Tooling] PDF read with `pdftotext`**
- The Read tool could not render the PDF (no `pdftoppm`). Used the local `/mingw64/bin/pdftotext`. No package was installed.

## Threat notes

- T-05-48 (prompt injection): scanned the fetched text for instruction-like content. None found. Fetched text was used only as data.
- T-05-49 (spoofing): verifier `gsd-verifier/05-18` is not the author `gsd-executor/phase-05-fixture`. The helper accepted the record. It checks author, model and claim set.
- T-05-50 (copyright): passages exist only in the git-ignored verdicts file and in the scratchpad. The record holds SHA-256 hashes and paraphrases of 25 words or fewer.

## Next Phase Readiness

- Blocked: fx-a-goal-in-ten-actions cannot become `shippable` until `connect-shapes/fact-1` is fixed by an authoring executor and 05-18 runs again. The content hash will change, so the record must be rewritten.
- Walker failures (3, pre-existing) need their own fix before QA-04 can show green.

## Self-Check: PASSED

- FOUND: content/_fixtures/fx-a-goal-in-ten-actions/verification.json
- FOUND: c2dc4b4 in HEAD history
- FOUND: lesson.json status still "draft"; no tracked "passage" field
