---
phase: 07-golden-lesson-track-0
plan: "13"
subsystem: content-ship
tags: [golden-lesson, ship, frozen-ids, whats-new, role-report, adr, playbook, walker]
status: complete

requires:
  - phase: 07-golden-lesson-track-0
    provides: pitch-dimensions shippable with a fresh Opus record (07-11, commit 1c84aee, content hash c265f825)
provides:
  - pitch-dimensions shipped (shippedAt 2026-11-30), in the study and Vercel builds
  - content/frozen.lock.json with its 11 step ids, 3 quiz ids and the pinned scene ref
  - What's new entry "How big is a pitch?" and the regenerated role-coverage report
  - ADR 0015 (golden lesson reference template, placement evidence limits)
  - docs/lesson-playbook.md, the checklist every later lesson plan cites
affects: [07-14, 07-15, 07-16, 07-17, 07-18, 07-19, 07-20, 07-21]

actuals:
  tokens: 11000
  tasks: 2
  commits: 2
plan_head_before: 81ee6b802b650446cd12cff75bb7073dc6a2eb0e
plan_head_after: e85de8900aa8ba303e6d35265d03ee99ae08fac0

tech-stack:
  added: []
  patterns:
    - "Walker profiles whose intent is 'every lesson done' or 'only the low-effort fixture left' now finish the shipped golden lesson too, so the fixture fallback in homeAction still applies where a test needs it"

key-files:
  created:
    - docs/decisions/0015-golden-lesson-reference-template.md
    - docs/lesson-playbook.md
  modified:
    - content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json
    - content/lesson-manifest.json
    - content/frozen.lock.json
    - content/whats-new.json
    - docs/reports/role-coverage.json
    - docs/reports/role-coverage.md
    - scripts/adr.test.ts
    - scripts/content/selection.test.ts
    - src/progress/profiles/all-done.test.ts
    - src/progress/profiles/low-lesson.test.ts
    - tests/walker/profiles/all-done.json
    - tests/walker/profiles/low-lesson.json
    - tests/walker/profiles/no-session.json
    - tests/walker/home.spec.ts
    - tests/walker/review.spec.ts

key-decisions:
  - "07-13: pitch-dimensions shipped 2026-11-30; only status and shippedAt changed, both outside the content hash, so the 07-11 Opus record stays valid"
  - "07-13: walker fixes by profile: all-done, low-lesson and no-session finish the golden lesson (their intent: everything done / only the low fixture left / nothing to offer); review ends and fresh/mid-lesson home now expect what the app rightly shows with a shipped golden lesson"
  - "07-13: selection.test now proves the study build holds every shipped lesson and leaves out every lesson that is not shipped; the reference is in it exactly when it is shipped"
  - "07-13: ADR 0015 records pitch-dimensions as the reference template and the placement evidence limits; the playbook is written from the shipped files"

requirements-completed: [GOLD-02]

duration: about 1 h
completed: 2026-11-30
---

# Phase 7 Plan 13: Ship the golden lesson and record it as the template Summary

**`pitch-dimensions` ("How big is a pitch?") is shipped to the study build, with frozen ids, a What's new entry and four role tags in the coverage report. ADR 0015 names it the reference template, and `docs/lesson-playbook.md` turns it into the checklist every later lesson plan cites. The 07-12 study-build leak blocker is gone.**

## Accomplishments

- **Ship.** `lesson.json` has `status: "shipped"` and `shippedAt: "2026-11-30"`. Nothing else in the lesson changed (`git diff 1c84aee HEAD` on the lesson folder: those two lines only). `verification.json` is untouched and still valid, because the hash leaves out `status` and `shippedAt`. `validate-content` reports no problems.
- **Freeze.** `content/frozen.lock.json` holds `pitch-dimensions`: 11 step ids, quiz ids `q-touchline-range`, `q-goal-line-range` and `q-premier-league-size`, and data ref `wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json`. `freeze.ts --check` exits 0.
- **What's new.** New top entry, dated 2026-11-30: "How big is a pitch?" with `lessonIds: ["pitch-dimensions"]`. The summary has no digits and no hype.
- **Role report.** The lesson now counts under academy-director, first-team-analyst, head-coach and head-of-performance-analysis: 4 roles and 2 competencies have a lesson. `report:roles:check` exits 0.
- **ADR 0015** covers:
  - Context, Decision and why this lesson was chosen.
  - What later lessons copy, and that `reference: true` stays on this one lesson.
  - Consequences: the layers spec walks the lesson in CI, and any content change needs a fresh Opus record.
  - Known limits: item-specific pretest effect, retake contamination, two confidence levels not tested against three, no ADHD sample.
  - Alternatives: a tracer fixture, and `first-laws-and-passing-game`.
  - `Reversibility: costly`.
- **Playbook.** Its first line is "Every lesson plan cites this playbook." It has 8 sections:
  - folder and spec header
  - step plan per Lesson Loop stage
  - claims and numbers
  - glossary
  - registering an interaction
  - verification
  - review at 3 widths
  - ship
  
  Each item points at the golden lesson's real step id, file or registry entry.

## Verification

| Check | Result |
|-------|--------|
| `node scripts/validate-content.ts` | "4 lessons checked, no problems.", exit 0 |
| `node scripts/content/freeze.ts --check` | current (1 shipped lesson), exit 0 |
| `npm run report:roles:check` | current, exit 0 |
| `npm run e2e` (fixtures build, port 4174) | 206 passed, 0 failed (first run: 6 failed, see Deviations) |
| `npm run build:vercel` | `bundle ok: 101 files`; no content-leak or fixture-leak line |
| Study bundle | `dist/assets/lesson-*.js` holds the pitch-dimensions MDX (step `hook-same-size`). No asset contains `fx-pitch`, `fx-a-goal` or `_fixtures` |
| `npx vitest run scripts/adr.test.ts` | 50 passed, including "ADR 0015 topic" and both 0015 structure cases |
| `npx vitest run` (whole suite) | 183 files, 2983 passed, 11 skipped |
| `npm run typecheck`, `npm run lint` | exit 0 |
| Acceptance greps | frozen.lock 1, whats-new 1, role-coverage 6, `"status": "shipped"` 1, `"0015"` 1, playbook first line 1 |
| python | never run |

## Task Commits

1. Task 1 (tracer): `d9a5dbc` feat(07-13): ship pitch-dimensions to the study build with frozen ids and a What's new entry
2. Task 2: `e85de89` docs(07-13): ADR 0015 golden lesson reference template and the lesson playbook

Tracer gate: re-ran the verify chain end-to-end after Task 1 (validate, freeze check, role check, e2e, build:vercel all green), then wrote Task 2.

## Deviations from Plan

**1. [Rule 1 - Expected walker fallout, Pitfall 12] Six walker tests failed on the first run, fixed by profile**

With a shipped lesson that qualifies, `nextLesson` no longer falls back to a fixture. Each failure was fixed without removing a check:

- `home: nothing due` (all-done): the profile now finishes `pitch-dimensions` too, on an existing study day, with no card. The profile's intent is "every lesson of this build finished", so the "Nothing due today" copy and the days line (2 this month, 16 in total) still hold.
- `short session: a low-effort lesson` and `...no time on the pages...` (low-lesson): the profile finishes the golden lesson, so `fx-pitch-answers` is again the only lesson left and the session offers it. `no-session` finishes it too, so "no lesson left" stays true; its unit test already asserted that.
- `review: finish the queue` (reviews-due) and `review: nothing due` (fresh): the end screen's primary is now "Start: How big is a pitch?". The app rightly offers the next shipped lesson. Clicking it now asserts `/learn/pitch-dimensions`. The "Back to home" branch stays covered by `src/routes/review/review.test.tsx`.
- `home: one primary`: for `fresh` and `mid-lesson`, the short session has nothing to offer. There is no card, and the next lesson is the golden lesson (effort normal, 7 min), which D-36 never offers. The test now asserts the button is absent there (`toHaveCount(0)`). It still asserts the quiet button for reviews-due, away-8-days and all-done.

**2. [Rule 1 - Bug in a test premise] `scripts/content/selection.test.ts` assumed the reference stays unshipped**

The 07-01 test asserted that `reference.status` is not `shipped` and that the tree has at least one lesson that is not shipped. This plan ends both on purpose.

- The study-build case now asserts:
  - every lesson that is not shipped is left out
  - every shipped lesson is in
  - the reference is in the study build exactly when it is shipped
  - the tree has at least one study lesson, so the test is never vacuous
- The fixtures-build case gained a positive check: the reference is always in the fixtures build.
- Draft exclusion stays covered by the pure `scripts/lib/content/select.test.ts` and by the check-bundle leak rule on every Vercel build.
- This file was not in `files_modified`.

**3. Formatting.** `validate-content --write` and `UPDATE_PROFILES=1` write JSON that Biome reformats, so `biome check --write` ran on the manifest and the three profiles. The profile check compares parsed JSON, so it still passes.

**Total deviations:** 3. **Impact:** no content change beyond status and shippedAt. No gate or rule was loosened.

## Blocker cleared

- The 07-12 blocker is closed: the study build failed the content-leak gate on "pitch-dimensions". `build:vercel` now passes. The leak rule was not changed. The blocker line was removed from STATE.md, and `deferred-items.md` has a Resolved line.

## Deferred issues

- One full-suite vitest run failed once in `src/routes.test.ts` ("resolves every lazy route to a component function"). The focused run and the next full run passed. This is recorded in `deferred-items.md` with the other parallel-run flake.

## Learner UAT (for /gsd-verify-work)

- **Play pitch-dimensions start to finish in one short session.** Open the study app (`npm run dev`), press "Start: How big is a pitch?" on home, and go through all 11 screens: drag the corner, predict, reveal, play the goal, answer the three questions. The walker's full walk (`walker.spec.ts`: pitch-dimensions pointer, keyboard and reduced-motion passes) is the CI proof.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register.
- T-07-29: the ADR and playbook name no learner, profile detail, Vercel slug or URL, and do not quote the brief.
- T-07-30: only status and shippedAt changed; `check-frozen` and the shippable gate passed in the commit hooks.
- T-07-SC: no npm install.

## Self-Check: PASSED

- FOUND: docs/decisions/0015-golden-lesson-reference-template.md, docs/lesson-playbook.md, content/frozen.lock.json (with pitch-dimensions)
- FOUND: d9a5dbc and e85de89 are ancestors of HEAD
