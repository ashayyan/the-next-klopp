---
phase: 07-golden-lesson-track-0
verified: 2026-11-30T09:00:00Z
status: gaps_found
score: 4/5 must-haves verified
covered_files:
  - .planning/phases/07-golden-lesson-track-0/07-01-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-01-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-02-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-02-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-03-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-03-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-04-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-04-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-05-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-05-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-06-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-06-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-07-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-07-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-08-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-08-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-09-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-09-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-10-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-10-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-11-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-11-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-12-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-12-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-13-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-13-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-14-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-14-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-15-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-15-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-16-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-16-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-17-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-17-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-18-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-18-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-19-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-19-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-20-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-20-SUMMARY.md
  - .planning/phases/07-golden-lesson-track-0/07-21-PLAN.md
  - .planning/phases/07-golden-lesson-track-0/07-21-SUMMARY.md
  - content/placement/placement.json
  - content/placement/verification.json
  - content/tracks/t00-start-here/part-a/how-the-app-works/lesson.json
  - content/tracks/t00-start-here/part-a/the-lesson-loop/lesson.json
  - content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json
  - src/placement/classify.ts
  - src/placement/content.ts
  - src/routes/goals/GoalsPage.tsx
  - src/routes/roles/RolesPage.tsx
  - src/routes/start/PlacementIntro.tsx
  - tests/walker/layers.spec.ts
covered_digest: "v4:sha256:17f9d214d35595f4640bab0253911ed6e417ca2e5010e5103232cee9a4152edc"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "SC4 / T0-02: Learner takes a placement diagnostic in short resumable chunks (basics, 'not sure yet', known/shaky/new map, no score) and is asked once about specialist PFSA courses"
    status: failed
    reason: "The placement code is complete and proven by the walker, but content/placement/placement.json is status draft, so the study and Vercel builds carry no placement questions: /start/placement says 'This part of Start here is coming next.' and the PFSA question on /goals is not rendered (PFSA is null). The learner cannot take the diagnostic in the build they study from. REQUIREMENTS.md still marks T0-02 Complete and content/whats-new.json says Track 0 sits 'next to the placement check'; both overstate the shipped state."
    artifacts:
      - path: "content/placement/placement.json"
        issue: "status: draft (line 3). verification.json record is for the pre-ea99a25 watch-one-team text, so the content hash is stale."
      - path: "content/placement/verification.json"
        issue: "pfsa/courses is read: not-read; the registry says src-pfsa-course-list forbids automated access."
      - path: "src/placement/content.ts"
        issue: "PARTS is empty and HAS_PLACEMENT false in a build without shipped placement (lines 19-24); src/routes/goals/GoalsPage.tsx:258 hides the PFSA section when PFSA is null."
    missing:
      - "Learner reads the PFSA course page in a browser (terms ban robots)."
      - "Fresh Opus verifier re-records placement with --manual-check src-pfsa-course-list, covering the re-cited watch-one-team (ea99a25) and the PFSA claim."
      - "Flip content/placement/placement.json to shipped, run content:freeze --check, rebuild; confirm dist contains the placement text and /goals shows the PFSA question."
      - "Until then, correct T0-02 in REQUIREMENTS.md to Pending and reword the whats-new entry."
human_verification:
  - test: "Open the PFSA course page in a browser and confirm the course list the placement PFSA card cites"
    expected: "The page lists the courses named in content/placement/placement.json pfsa list"
    why_human: "Source terms ban automated access, so no agent may read it"
  - test: "Play pitch-dimensions start to finish in one session, then how-the-app-works and the-lesson-loop"
    expected: "Each finishes in its stated durationMin, feels calm, and the interactions (pitch-size drag, tap-pitch, loop-steps) work by touch and keyboard"
    why_human: "SC2 says 'learner plays'; feel, ADHD fit and pacing cannot be asserted by the walker"
---

# Phase 7: Golden Lesson & Track 0 Verification Report

**Phase Goal:** As a learner, I want one fully polished golden lesson and a Start Here track that finds my starting point, so that I begin studying on a trusted quality bar with a map of my own gaps and goals.
**Verified:** 2026-11-30
**Status:** gaps_found
**Re-verification:** No, initial verification

## Gate Runs (executed by the verifier, not read from SUMMARY)

| Command | Result |
| --- | --- |
| `npm run validate` | exit 0, "6 lessons checked, no problems" |
| `npx vitest run` | exit 0, 200 files, 3264 passed, 11 skipped |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, 837 files |
| `npm run build:vercel` | exit 0, "bundle ok: 125 files" |
| `npm run e2e` (walker, port 4174) | exit 0, 271 passed in 5.6 m; no listener left on 4174 (TIME_WAIT only) |

Walker perf lines: how-the-app-works 299.9 KB gzip (limit 300), pitch-dimensions 298.6, the-lesson-loop 298.5, fx-a-goal-in-ten-actions 298.4; MDX chunks 1.0 to 1.5 KB; CLS 0.000 to 0.034; slowest input 32 to 48 ms.

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Tracer lesson passes every layer and the walker proves it in CI (GOLD-01) | VERIFIED | `tests/walker/layers.spec.ts` lines 1-40: ten named layers, fails on any `missing:`, fails if no `reference: true` lesson (never vacuous). `pitch-dimensions/lesson.json` has `reference: true`; passed in the 271-test run. |
| 2 | Golden lesson passes every gate and is the reference template (GOLD-02) | VERIFIED (playthrough is human) | `pitch-dimensions/lesson.json` status `shipped`, `reference: true`; `verification.json` verifier `gsd-verifier/07-11`, model `claude-opus-5-5`, 9 claims, hash matches (validate exit 0, so the `*-verified` rule passes). ADR 0015 present. Glossary terms `law-1`, `touchline`, `goal-line` exist in `content/glossary.json` (D-11) and `<Term>` is used in `lesson.mdx:19`. Walker pointer, reduced-motion, keyboard (375/768/1440) and perf passes ok. "Learner plays it" listed under Human Verification. |
| 3 | App tour explains lessons, reviews, low-energy; learning loop shown visually (T0-01, T0-05) | VERIFIED | `how-the-app-works` and `the-lesson-loop` shipped, verified `gsd-verifier/07-19`; `src/interactions/loop-steps/` (LoopSteps, StageCard, model); `loop-steps` source/stage/scene checked by `npm run validate` (WR-C-08); all walker passes for both lessons ok; whats-new entry exists. |
| 4 | Placement diagnostic in short resumable chunks, known/shaky/new map, no score, once-only PFSA question; goals page (T0-02, T0-03) | **FAILED (placement) / VERIFIED (goals)** | Code present and walker-proven: `src/placement/classify.ts:28` `classifyConcept`, "not sure yet" handled at `classify.ts:14-18`, no score/timer (`PlacementPart.tsx:6`), 41 placement walker tests pass, `/goals` exists with the CR-A-01 fix. But `content/placement/placement.json:3` is `"status": "draft"`, `src/placement/content.ts:19-24` yields no parts in the study/Vercel build, `PlacementIntro.tsx:96` renders the "coming next" branch, and `GoalsPage.tsx:258` omits the PFSA question when `PFSA` is null. `dist/` of `build:vercel` contains the "coming next" strings and no placement question text. The learner cannot take the diagnostic. |
| 5 | Role Map with one card per senior role in brief 7.1 (T0-04) | VERIFIED | `content/roles/role-cards.json`: 15 roles; the 8 senior roles in `THE_NEXT_KLOPP_MASTER_PROMPT 1.md` 7.1 (sporting-director, head-coach, head-of-performance-analysis, head-of-data-science, head-of-recruitment, academy-director, club-ceo, head-of-performance) each carry full cards (9 fields); 7 supporting roles short cards. Status `shipped`; verification record accepted by validate. `src/routes/roles/` (OrgChart, RoleList, RoleCard, RolesPage); `role-map.spec.ts` in the passing walker run. |

**Score:** 4/5 truths verified (0 present-but-behavior-unverified)

### Required Artifacts / Key Links

| Artifact | Status | Details |
| --- | --- | --- |
| Three shipped lessons (pitch-dimensions, how-the-app-works, the-lesson-loop) | VERIFIED | `lesson.json` status shipped, ids frozen (`content/frozen.lock.json`), verification records present and hash-valid. |
| `content/placement/placement.json` | HOLLOW in the shipped build | Complete content (24 items, 4 parts) but draft; excluded from `dist/`. |
| `content/roles/role-cards.json` | VERIFIED | shipped; 15 cards. |
| `/start`, `/goals`, `/roles` routes | WIRED | present in `src/routes/{start,goals,roles}`; walker specs `start-here`, `goals`, `role-map`, `placement`, `placement-map` pass. |
| Footer / Track 0 page | VERIFIED | `track-zero.spec.ts`, `start-here.spec.ts` pass. |

### Requirements Coverage

| Requirement | Status | Evidence |
| --- | --- | --- |
| GOLD-01 | SATISFIED | layers.spec.ts passes. |
| GOLD-02 | SATISFIED (human playthrough outstanding) | see Truth 2. |
| T0-01 | SATISFIED | how-the-app-works shipped. |
| T0-02 | **BLOCKED** | placement draft; REQUIREMENTS.md marks it Complete, which is wrong for the shipped build. |
| T0-03 | SATISFIED | `/goals`, goals walker spec; PFSA answer part depends on T0-02. |
| T0-04 | SATISFIED | Truth 5. |
| T0-05 | SATISFIED | the-lesson-loop and loop-steps. |

No orphaned requirements.

### Item 07-01 drops (kloppy Fact, glossary Fact on the pitch-dimensions do step)

Not required by CONTEXT. D-08 and D-11 require glossary entries and validator rules, not a Fact on that step; both are satisfied (entries exist, `<Term>` used at `lesson.mdx:19`, validate passes). The kloppy scaling Fact was a plan-level item only. One discrepancy: 07-01-SUMMARY says the do step cites `src-kloppy-coordinate-systems-source` once, but `lesson.mdx:77` cites `src-nature-pappalardo-wyscout-events` and `src-pl-handbook-2026-27`; kloppy appears only in the lesson's `sources` list (`lesson.json:226`). Harmless (validate passes) but the SUMMARY is inaccurate. Not a gap.

### Anti-Patterns / Carried Items

No unreferenced TBD/FIXME/XXX debt-marker blocker found in the phase artifacts reviewed. Carried and acknowledged in `deferred-items.md` (warnings, not blockers): card-grid WARN on option lists; source-chip tooltip re-open on keyboard focus return; four known flaky tests (`legend.spec.ts:36`, `routes.test.ts`, `answers.spec.ts:107`, `pitch-size.spec.ts:192`) that did not fire in this verifier's single full runs; unit tests for DOM-only fixes (WR-A-03, WR-B-04, WR-B-05) are absent because the repo has no DOM test environment.

### Warnings

- **Lesson-route budget:** how-the-app-works at 299.9 of 300 KB gzip. Any growth in the shared lesson chunk fails the tour route. Follow-up needed (split `RecapCard` or `ReplicaFrame`); do not raise the budget.
- **ea99a25 re-cite is unverified by an Opus record:** watch-one-team now cites `src-premier-league-counter-pressing-explained`; the committed record predates it. Only matters when placement ships, which the gap above already requires.
- **Source-terms notes (learner decisions, not defects):** Premier League ToS bar deep-linking without written approval; brewer partner in the PL footer is not covered by the `source-suitable` rule.
- **Docs overstate:** REQUIREMENTS.md T0-02 Complete and whats-new "next to the placement check".

### Human Verification Required

1. **PFSA course page check.** Open the page in a browser; confirm the list matches the placement PFSA card. Then a fresh Opus verifier re-records with `--manual-check src-pfsa-course-list` and placement is flipped to shipped.
2. **Golden-lesson and Track 0 playthrough.** Learner plays pitch-dimensions, how-the-app-works and the-lesson-loop once each; pacing, feel and touch/keyboard operation.

### Gaps Summary

One blocker: Success Criterion 4 / T0-02. The placement diagnostic is built, tested and safe, but it is held at draft by design (a stale and incomplete fact-check record), so the learner's study build shows "coming next" and no PFSA question on /goals. This closes only through two human actions (PFSA browser check, then a fresh Opus record) followed by flipping placement to shipped. Everything else in the phase holds: all six gates are green, three lessons are shipped with valid records, the ten-layer proof runs in the walker, and the Role Map has all eight senior cards.

---

_Verified: 2026-11-30_
_Verifier: Claude (gsd-verifier)_
