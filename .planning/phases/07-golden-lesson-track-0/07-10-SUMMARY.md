---
phase: 07-golden-lesson-track-0
plan: "10"
subsystem: roles
tags: [role-cards, verification, sources, opus-verifier, reporting-lines]
status: complete

requires:
  - phase: 07-golden-lesson-track-0
    provides: role-cards.json (07-06), the verify-content helper and role-cards-verified rule (07-02)
provides:
  - content/roles/verification.json written by gsd-verifier/07-10 (claude-opus-5-5): 61 claims, 61 supported
  - role-cards.json status shipped
  - reporting lines now 2 stated, 5 typical (dashed), 8 not stated
affects: [07-12, 07-14, 07-18, 07-21]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 39fe11310ed5406933efe24cbdde7b1379baf6bb
plan_head_after: e81acc625f610d7e9db906f4af60a780d579c7ee

tech-stack:
  added: []
  patterns:
    - "A role-card line cites only pages the verifier could fetch; a page that refuses the fetch is logged for a manual check, not worked around"
    - "stated: true only when the source is the same post; an ad for a nearby post (lead data scientist, academy medical head) makes the line typical"

key-files:
  created:
    - content/roles/verification.json
  modified:
    - content/roles/role-cards.json
    - .planning/phases/07-golden-lesson-track-0/deferred-items.md

key-decisions:
  - "07-10: head of analysis and head of data science reporting lines are now not stated; no fetched page shows either sitting under the sporting director"
  - "07-10: jobsinfootball (HTTP 403) and UEFA (connection reset) pages are cited by no shipped role-card line; logged for a manual browser check"
  - "07-10: recruitment analyst moves to the data-roles column, the only group concept that lists it"
  - "07-10: stated flags set to false where the cited ad is for a different post (lead data scientist, academy medical and performance head) or gives no decision owner"

requirements-completed: [T0-04]

coverage:
  - id: D1
    description: "Separate Opus verifier record for every role-card line"
    requirement: "T0-04"
    verification:
      - kind: other
        ref: "node scripts/validate-content.ts (role-cards-verified)"
        status: pass
  - id: D2
    description: "No fetched passage stored under content/roles"
    requirement: "T0-04"
    verification:
      - kind: other
        ref: "! git grep -q '\"passage\"' -- content/roles"
        status: pass
---

# Phase 7 Plan 10: Role-cards verification Summary

**An Opus verifier fetched 21 of the 24 cited pages and judged all 61 role-card claims against that text. All 61 were supported after the fixes listed below. The record is written and the role cards now ship.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-11-30
- **Tasks:** 2 of 2
- **Files modified:** 3

## Accomplishments

- Fetched each cited page once on 2026-11-29 at 22:15 UTC, with no login and no bypass. All licence entries had `automated_access: unknown`; none had `no`. 21 pages loaded. jobsinfootball.com returned 403 for both of its blog pages, and uefa.com reset the connection twice.
- Judged every line against the text I fetched. A `stated: true` reporting line needs a passage that names the line. A `stated: false` line needs a passage that shows the pattern.
- `content/roles/verification.json` was written through `verify-content.ts --record` as gsd-verifier/07-10, model claude-opus-5-5. It holds 61 claims, 0 unsupported. It stores hashes and paraphrases of 25 words or fewer, and no passage.
- `role-cards.json` status changed from draft to shipped.

## Task Commits

1. **Task 1, worksheet, fetch and judge, with the content fixes it needed:** `bcd559b` (fix). The verdicts file is git-ignored.
2. **Task 2, record and ship:** `e81acc6` (feat)

## Reporting lines after verification

- **Stated (solid):** sporting director to board (PL: reports to the owner, chairperson or CEO). Head coach to sporting director (PL: in most cases placed below the sporting director).
- **Typical (dashed):** head of recruitment (PL: the sporting director is in charge of recruitment). Academy director (Slemen: the four pillars of the role include the academy). Club CEO to board (Football Benchmark: turns the owners' vision into daily work). Assistant coach (PL interview). Chief scout to head of recruitment (Hudl: the head of recruitment oversees about 20 scouts).
- **Not stated:** head of analysis, head of data science, head of performance, set-piece coach, loan manager, first-team analyst, recruitment analyst, data engineer.

## Unsupported lines before the fixes (now fixed or cut)

- `head-of-performance-analysis/reports-to`: the Newcastle ad shows the post meeting the sporting director's needs, not a reporting line. Its other source could not be fetched. Now not stated.
- `head-of-data-science/reports-to`: no fetched page shows this pattern. Now not stated.
- `head-coach/responsibilities/1-4` (UEFA only, unreachable): replaced with three lines that the cited pages state. These are: sets the game model, builds spirit and culture, oversees training and leads the session the day before a match. "Develops the players" and "Plans the season" were cut.
- `head-coach/decisions/2` "Decides how the team trains": ESPN does not say this. The line now reads "Signs off the training plan the assistant brings each morning" and cites the PL assistant interview.
- `sporting-director/responsibilities/1` (jobsinfootball only): re-cited to the PL piece, which states it.
- `sporting-director/responsibilities/3` "Builds the scouting, analytics and video departments": no source states "builds" or "video". It now reads "Works with a scouting department of scouts and an analytics team".
- `sporting-director/responsibilities/4` "Runs squad renewal and contracts": it now reads "Leads player recruitment and negotiates with agents and other clubs".
- `sporting-director/reports-to`: the second sentence ("one department head under the CEO") rested on the unreachable blog, so it was cut.
- `club-ceo/decisions/1` "Budgets and the structure of the club" (blog only): replaced with a line Football365 states. At some clubs the CEO decides signings together with the manager and the director of football.
- `club-ceo/reports-to`: the second sentence was rewritten from the PL passage (the sporting director may report to the CEO).
- `academy-director/responsibilities/5` "Leads safeguarding": the ad asks only for an understanding of safeguarding. It now reads "Keeps the academy a safe place for staff and players".

## Disputed stated flags (changed true to false)

- `head-of-data-science` purpose and responsibilities 1-3: the only source is a Lead Data Scientist ad, not a head post.
- `head-of-performance/decisions/1-3`: the source is a Head of Academy Medical and Performance ad. That post works with a separate Director of Medical and Performance.
- `academy-director/decisions/1`: the ad lists duties and does not say who decides.
- Kept as stated: `head-of-recruitment/decisions/1`, with Hudl added (the head of recruitment presents the manager with the best three options).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Lines that went beyond their fetched source, and wrong stated flags**
- **Found during:** Task 1
- **Fix:** the trims, re-citations and flag changes listed above. No new registry source was added. Every new citation is an existing registry id that I fetched.
- **Files modified:** content/roles/role-cards.json
- **Commit:** bcd559b

**2. [Rule 1 - Bug] Recruitment analyst in the wrong column**
- **Found during:** Task 1
- **Issue:** the card's group was recruitment-roles, but only the data-roles concept lists the role.
- **Fix:** group set to data-roles
- **Commit:** bcd559b

**3. Process note:** the plan says the verifier fixes nothing and stops on any unsupported line. The orchestrator asked me to fix or cut what I could not support, as 07-09 did. I followed the orchestrator. Per the orchestrator's notes, I read the 07-09 summary and deferred-items.md. I did not read the 07-06 plan or summary.

## Issues and open items

- Three cited pages (2 jobsinfootball, 1 UEFA) are logged in deferred-items.md for a manual browser check.
- The academy director card rests on a women's academy manager ad. The head of recruitment card rests on a women's head of recruitment ad. Both are the same post at a women's club, so their flags stay stated.
- `loan-manager/purpose` and `head-coach/reports-to` each need two sources: one source per sentence. The record keeps one deciding source per claim (Sky and PL).

## Verification

- `node scripts/validate-content.ts`: 4 lessons checked, no problems (role-cards-verified included, no role-cards-verified line)
- `! git grep -q '"passage"' -- content/roles`: exit 0
- Task 1 verdict-coverage check: exit 0 (61 of 61)
- `npx vitest run scripts/lib/content scripts/content src/schemas`: 366 passed
- `grep -c "gsd-verifier/07-10" content/roles/verification.json` = 1, `grep -c '"status": "shipped"' content/roles/role-cards.json` = 1

## Self-Check: PASSED

- FOUND: content/roles/verification.json
- FOUND: bcd559b, e81acc6 (ancestors of HEAD)
