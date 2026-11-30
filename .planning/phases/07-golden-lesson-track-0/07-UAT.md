---
status: complete
phase: 07-golden-lesson-track-0
source: [07-VERIFICATION.md human_verification]
started: 2026-11-30T12:00:00Z
updated: 2026-11-30T12:00:00Z
mode: automated stand-ins where an agent may act (same pattern as 05- and 06-UAT.md). One item is learner-only and is deferred, not passed.
---

## Current Test

[testing complete]

## Evidence runs (HEAD f47195c)

| Run | Result |
| --- | ------ |
| `npm run e2e` (walker, port 4174, all specs) | 271 passed (07-VERIFICATION.md gate table) |
| `npx vitest run` | 3330 passed, 11 skipped (second full run; one known `src/routes.test.ts` load timeout in the first) |
| `npm run build:vercel` | bundle ok, 127 files; placement text present, no PFSA course name in `dist/` |

## Tests

### 1. PFSA course list matches the PFSA page
expected: The PFSA course page lists the courses in `content/pfsa/pfsa.json`; then a fresh Opus verifier records it with `--manual-check src-pfsa-course-list` and the list ships.
result: moved to Phase 8 (T0-06), learner-only
reason: The PFSA site's terms ban robots, scraping and copying (registry `automated_access: no`). No agent may read the page, so no automated stand-in exists. ADR 0020 split the list into its own unit, so placement (24 items, fresh Opus record, shipped in 72d186e) does not wait on it. Until the learner checks the page, `content/pfsa/pfsa.json` stays draft, `/goals` and the placement map hide the PFSA question (`src/routes/goals/GoalsPage.tsx:258`), and `check-bundle` keeps every draft course name out of the study build.
open: On 2026-11-30 the learner chose to defer the check. The PFSA question is now requirement T0-06 in Phase 8; T0-02 (placement) is Complete.

### 2. Play pitch-dimensions, how-the-app-works and the-lesson-loop start to finish
expected: Each finishes in its stated time, feels calm, and pitch-size drag, tap-pitch and loop-steps work by touch and keyboard.
result: pass (flow); pacing and feel remain a learner judgement
evidence:
- `tests/walker/golden.spec.ts`: the golden lesson through all screens, ten layers ok.
- Generic walker over every shipped lesson at 375, 768 and 1440 px: pointer pass, reduced-motion pass, keyboard pass, axe, performance budget (lesson routes 286.6 to 288.6 KB gzip of 300).
- `tests/walker/pitch-size.spec.ts`: corner drag by pointer and by arrow keys, zones and size glyphs.
- `tests/walker/start-here.spec.ts` and `tests/walker/track-zero.spec.ts`: tour and loop lesson listed and playable, fresh-profile tour primary, Track 0 five rows.
- `tests/walker/placement.spec.ts` and `tests/walker/placement-map.spec.ts`: the shipped placement check, its four parts and the map.
- `review:screens` on every Phase 7 screen at 375, 768 and 1440 in both themes (07-UI-REVIEW.md post-review fixes).
note: Felt pacing and ADHD fit on the learner's own device are still the learner's call; the stand-in proves the flows work at every width and input mode.
