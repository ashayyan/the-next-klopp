---
phase: 07-golden-lesson-track-0
plan: "09"
subsystem: placement
tags: [placement, verification, sources, licence, opus-verifier, walker]
status: complete

requires:
  - phase: 07-golden-lesson-track-0
    provides: placement.json and the PFSA course list (07-02), the verify-content helper and placement-verified rule (07-02), the placement walker specs (07-05, 07-08)
provides:
  - content/placement/verification.json written by gsd-verifier/07-09 (claude-opus-5-5): 25 claims, 25 supported
  - placement.json status shipped, so placement reaches the study build
  - licence fields for src-pfsa-course-list and src-spielverlagerung-half-space set from the sites' own terms
affects: [07-10, 07-14, 07-18, 07-21]

actuals:
  tokens: 6000
  tasks: 2
  commits: 4
plan_head_before: 4e3c5b9cab9c0bd72bc8d65c364fe1bc43bf7fca
plan_head_after: 646756e99b05af68a2efe35019b77b7fa650509b

tech-stack:
  added: []
  patterns:
    - "An answer line keeps only what its cited source states; when a source does not state a sentence, the verifier cuts the sentence rather than adding a source"
    - "A tap-pitch zone that rests on a convention says so in the answer line, and takes its metres from the cited Law 1 dimensions"

key-files:
  created:
    - content/placement/verification.json
  modified:
    - content/placement/placement.json
    - research/SOURCE_REGISTRY.json
    - research/jit-seed-sources.json
    - .planning/phases/07-golden-lesson-track-0/deferred-items.md

key-decisions:
  - "07-09: the Opus verifier re-fetched every cited page itself and judged each claim; it did not reuse the Sonnet draft verdicts"
  - "07-09: half-space tap answer line now says half-spaces have no fixed lines and names the lesson's edges (13.84 to 24.84 m from Law 1 box widths); the glossary says the zones can shift"
  - "07-09: World Rugby source kept for hot-debrief and post-match-work; no free football page states either in text (UEFA page refused the fetch, Newcastle advert does not name them)"
  - "07-09: PFSA terms of use forbid robots, scraping and copying, so automated_access and derivative are no; names and link only"

requirements-completed: [T0-02]

coverage:
  - id: D1
    description: "Separate Opus verifier record for the 24 placement items and the PFSA course names"
    requirement: "T0-02"
    verification:
      - kind: other
        ref: "node scripts/validate-content.ts (placement-verified)"
        status: pass
  - id: D2
    description: "Placement ships to the study build and the placement walker specs pass"
    requirement: "T0-02"
    verification:
      - kind: e2e
        ref: "npm run e2e -- -g \"placement\" (34 passed)"
        status: pass
---

# Phase 7 Plan 09: Placement verification Summary

**An Opus verifier re-fetched all 16 cited pages, checked each of the 25 placement claims itself and found them all supported after three answer-line trims. The record is written and placement now ships.**

## Performance

- **Duration:** about 25 min (Opus pass), after the Sonnet pass stopped at the Opus gate
- **Completed:** 2026-11-30
- **Tasks:** 2 of 2
- **Files modified:** 5

## Accomplishments

- Re-fetched every cited source on 2026-11-29 21:58 UTC: PL Handbook PDF, IFAB Laws PDF, the IFAB offside page, Wikipedia, Spielverlagerung, FourFourTwo, premierleague.com, TheMastermindSite, ASA, Brentford, World Rugby, Hudl, the StatsBomb spec PDF, the SkillCorner README, The Analyst and the PFSA page. Each verdict rests on a passage found in that text.
- Checked each item's answer, distractors and "You'll meet this in" track against the concept map. All 12 concepts map to the matching track (t01, t02, t03, t04, t06, t13, t15, t16, t21).
- `content/placement/verification.json` was written through `verify-content.ts --record` as gsd-verifier/07-09 with model claude-opus-5-5. It holds 25 claims, 0 unsupported, and stores hashes and paraphrases of 25 words or fewer. No passage is stored.
- `placement.json` status changed from draft to shipped.

## Task Commits

1. **Sonnet pass, before the Opus gate:** `eeaeb05` (fix: formation and half-space sources), `2fee754` (docs: deferred note)
2. **Task 1 fixes from the Opus pass:** `835c858` (fix: answer-line trims, licence fields). The verdicts file is git-ignored.
3. **Task 2: record and ship:** `646756e` (feat)

## Unsupported claims

None in the final record. Before the trims, three answer lines said more than their one cited source states:

- `half-space-tap`: the line gave the lane edges as fact. No source fixes half-space lines, and the glossary says the zones can shift. The line now says half-spaces have no fixed lines and that this lesson uses the penalty-area and goal-area edges. The metres come from Law 1: posts at 30.34 m, minus 16.5 m and 5.5 m.
- `event-data-records`: the line also described tracking data, which the StatsBomb spec does not cover. That half was cut.
- `tracking-data-offball`: the line said "event data does not" show off-ball positions, which SkillCorner does not state. It now says tracking logs the players' positions in every frame.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Answer lines that went beyond their cited source**
- **Found during:** Task 1
- **Fix:** trimmed three answer lines (listed above) to what the cited page states. No new sources were added.
- **Files modified:** content/placement/placement.json
- **Commit:** 835c858

**2. [Rule 2 - Missing] Licence fields left unknown**
- **Found during:** Task 1
- **Fix:** set the PFSA and Spielverlagerung licence fields from each site's own terms and robots.txt
- **Files modified:** research/SOURCE_REGISTRY.json, research/jit-seed-sources.json
- **Commit:** 835c858

## Issues and open items

- **PFSA terms ban automated access.** This verification fetched the PFSA page with a script, and so did the Sonnet pass. Do any future re-check of the course names by hand in a browser.
- The World Rugby source stays for two analyst items. I found no free football page that states these points in text.
- `half-space-tap` still grades against the lesson's convention. A tap in a wider half-space that another convention allows is marked wrong. The answer line now says this is the lesson's convention.

## Verification

- `node scripts/validate-content.ts`: 4 lessons checked, no problems (placement-verified included)
- `npm run e2e -- -g "placement"`: 34 passed (walker on port 4174, stopped by Playwright)
- `! git grep -q '"passage"' -- content/placement`: exit 0
- `npx vitest run scripts/lib/content scripts/content src/placement scripts/research`: 654 passed, 11 skipped
- `grep -c "gsd-verifier/07-09" content/placement/verification.json` = 1, and `grep -c '"status": "shipped"' content/placement/placement.json` = 1

## Self-Check: PASSED

- FOUND: content/placement/verification.json
- FOUND: eeaeb05, 2fee754, 835c858, 646756e (all ancestors of HEAD)

## Re-run after the PFSA split (ADR 0020), 2026-11-30

A fresh Opus verifier (claude-opus-5-5, `gsd-verifier/07-09`) re-ran this plan on the 24 placement items only. The PFSA list is now its own unit (`content/pfsa/`) and was not touched.

- plan_head_before: 57fba8a88e2eff70890ac5a95fa6981e3e494065
- commits: 72d186e (record and `shipped`), plus the docs commit for this section
- Worksheet: 24 claims, content hash `099d205e…`. Every cited source's registry licence and robots.txt were read first; none has `automated_access: no`. One fetch per page, `Claude-User` agent, all HTTP 200, no wall met or bypassed.
- Verdicts: 24 supported, 0 unsupported. Each correct answer is stated by its page; each wrong option is contradicted or plainly not described; the `half-space-tap` and `offside-zone-tap` vertices follow from Law 1 and Law 11.1. `watch-one-team` is judged against the re-cited Premier League counter-pressing page.
- Unsupported claims: none.
- Suitability: no cited page promotes gambling or alcohol in its body (PL footer beer partner is site chrome, as ADR 0019 notes).
- `placement.json` is `shipped`; the frozen lock was already current (ADR 0018). T0-02 stays Pending because it includes the PFSA question.

Gates: validate clean; vitest 3310 passed, 11 skipped; typecheck and lint clean; `build:vercel` "bundle ok: 125 files", placement text in `dist/`, no PFSA course name in `dist/`; `/start/placement` in the study build (preview on 4174) shows the four parts; full walker e2e 271 passed on 4174.

### Self-Check (re-run): PASSED

- FOUND: content/placement/verification.json (`gsd-verifier/07-09` once, no `"passage"`)
- FOUND: 72d186e (ancestor of HEAD)
