---
phase: 06-learner-experience-progress
verified: 2026-11-29T18:30:00Z
status: human_needed
score: 5/5 must-haves verified
covered_files: [".planning/phases/06-learner-experience-progress/06-01-PLAN.md", ".planning/phases/06-learner-experience-progress/06-01-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-02-PLAN.md", ".planning/phases/06-learner-experience-progress/06-02-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-03-PLAN.md", ".planning/phases/06-learner-experience-progress/06-03-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-04-PLAN.md", ".planning/phases/06-learner-experience-progress/06-04-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-05-PLAN.md", ".planning/phases/06-learner-experience-progress/06-05-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-06-PLAN.md", ".planning/phases/06-learner-experience-progress/06-06-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-07-PLAN.md", ".planning/phases/06-learner-experience-progress/06-07-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-08-PLAN.md", ".planning/phases/06-learner-experience-progress/06-08-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-09-PLAN.md", ".planning/phases/06-learner-experience-progress/06-09-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-10-PLAN.md", ".planning/phases/06-learner-experience-progress/06-10-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-11-PLAN.md", ".planning/phases/06-learner-experience-progress/06-11-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-12-PLAN.md", ".planning/phases/06-learner-experience-progress/06-12-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-13-PLAN.md", ".planning/phases/06-learner-experience-progress/06-13-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-14-PLAN.md", ".planning/phases/06-learner-experience-progress/06-14-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-15-PLAN.md", ".planning/phases/06-learner-experience-progress/06-15-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-16-PLAN.md", ".planning/phases/06-learner-experience-progress/06-16-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-17-PLAN.md", ".planning/phases/06-learner-experience-progress/06-17-SUMMARY.md", "scripts/lib/feedback/plugin.ts", "src/content/runtime/LessonFrame.tsx", "src/progress/answers.ts", "src/progress/db.ts", "src/progress/export.ts", "src/progress/feedback.ts", "src/progress/fsrs.ts", "src/progress/mastery.ts", "src/progress/overflow.ts", "src/progress/queue.ts", "src/progress/recap.ts", "src/progress/schema.ts", "src/progress/session.ts", "src/progress/studyDays.ts", "src/routes/home.tsx", "src/routes/progress/ProgressPage.tsx", "src/routes/review/ReviewPage.tsx", "src/routes/session/SessionPage.tsx", "tests/walker/perf-budget.json"]
covered_digest: "v4:sha256:5960ef1f95d881ebadeb42abfbaefee0b407c8b9c02b584116c65f7a715a8286"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Confirm the default daily review cap of 15"
    expected: "Learner agrees 15 cards a day is right (choices 5/10/15/20/25/30 in settings); if not, change the default in src/progress/settings.ts:23"
    why_human: "ROADMAP research flag: review-cap tuning defaults must be confirmed with the learner. Code default is 15; whether it suits this learner is a judgement."
  - test: "Study one real lesson end to end on the learner's own device (touch or mouse, own browser profile on port 4173)"
    expected: "Lesson Loop order and time estimate feel right; glossary card, focus mode, tap-pitch and arrange-shape answers feel natural; close and reopen resumes with the quiet note"
    why_human: "Felt ADHD-safe pacing and tone cannot be graded by grep or by the walker."
  - test: "Press 'I'm confused here' on the learner's dev server and open feedback/*.jsonl"
    expected: "One JSON line with the note and location appears in the real feedback/ folder"
    why_human: "The walker writes to a temp folder (TNK_FEEDBACK_DIR) by design; the real folder is not exercised by tests."
  - test: "Return to the app after a multi-day gap, then run a 3-5 minute low-energy session"
    expected: "Warm recap and one easy first step, no 'missed' or overdue wording, no backlog number; the session counts as a full day in 'days learned this month'"
    why_human: "Tone and emotional safety of the copy, and real-clock behaviour across days (tests use a fake clock)."
  - test: "Colour-blind and captions spot check"
    expected: "Mastery rings and track badges stay readable under a colour-blind simulation; captions under every moving visual are useful"
    why_human: "Subjective legibility. review:screens captured deuteranopia and achromatopsia (06-14, 06-17) but a person must judge."
---

# Phase 6: Learner Experience & Progress Verification Report

**Phase Goal:** As a learner with ADHD, I want a lesson runtime that guides me through the Lesson Loop and a quiet, honest progress system, so that I can study at any energy level without guilt or pressure.
**Verified:** 2026-11-29 (HEAD `5242d1f`, after the code review fixes and 06-SECURITY.md)
**Status:** human_needed
**Re-verification:** No, initial verification.

The verifier ran the gates in its own process. SUMMARY claims were not used as evidence.

## Gate runs

| Command | Result |
| ------- | ------ |
| `npx tsc --noEmit` | exit 0 |
| `npx biome ci .` | `Checked 665 files`, no fixes, no errors |
| `npm run validate` | `validate-content: 3 lessons checked, no problems.` |
| `npx vitest run` | `Test Files 155 passed (155)`, `Tests 2608 passed, 11 skipped` |
| `npx playwright test -c playwright.walker.config.ts` (port 4174, default workers) | 117 passed, 5 failed with `Test timeout of 30000ms` (accessibility axe 1440 light, answers lock-in to reviews, home one primary, fx-pitch-answers perf and keyboard 768) |
| Same 5 specs re-run, `--workers=2` | 11 of 11 passed (perf: LCP 424 ms, long tasks 0 ms, CLS 0, JS 271.2 KB gzip against the 300 KB lesson budget) |

The 5 failures were timeouts under load. Another agent was running on ports 4175/4176 at the same time, and none of the 5 reproduced. Treated as environment flakiness, recorded as a warning, not a gap.

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Lesson Loop in order with a time estimate; tap a term for a glossary card; focus mode; answer by tapping a pitch or arranging a shape; close and reopen resumes from the last checkpoint | VERIFIED | Loop order enforced by the validator rule `loop-stage` (`npm run validate` passes on 3 lessons). Runtime in `src/content/runtime/LessonFrame.tsx` (checkpoint write at :328-329, resume note at :373-376, `resolveSaved` from `src/content/runtime/resume.ts:31`). `<Term>` is mapped in `src/content/mdx/components.tsx:113`. Tap-pitch and arrange-shape live in `src/interactions/` (`arrange-shape/ArrangeShape.tsx`, fixture `fx-pitch-answers` in `content/lesson-manifest.json:215`). Walker specs `resume.spec.ts`, `glossary.spec.ts`, `lesson-runtime.spec.ts`, `tap-pitch.spec.ts`, `pitch-answers.spec.ts` pass (117 of 122 first run, the other 5 pass on re-run). |
| 2 | "I'm confused here" saves note and location locally and into the local feedback file; keyboard, reduced-motion, colour-blind-safe palettes, captions throughout | VERIFIED | `src/ui/lesson/ConfusionButton.tsx` is mounted in `src/ui/shell/AppBar.tsx:15` and in `LessonFrame.tsx`, so it is on every screen. Dexie `feedback` table (`src/progress/db.ts:24`). Dev and preview plugin appends one JSON line per note: `scripts/lib/feedback/plugin.ts:32,191`, wired in `vite.config.ts:47`, absent from builds. Walker `feedback.spec.ts` passes. `captions.spec.ts`, the accessibility sweep (`tests/walker/accessibility.spec.ts`, axe WCAG 2.2 AA light and dark, keyboard order) and the reduced-motion pass in `walker.spec.ts` pass. Colour-blind captures of rings and badges: see human item 5. |
| 3 | Progress, queue, notes, feedback survive restart (IndexedDB); JSON export then import into a fresh profile restores everything; mastery rings, track badges, "days learned this month" beside all-time total; schema test proves no streak field | VERIFIED | Eight Dexie tables, `TABLE_SCHEMA` at `src/progress/db.ts:16-25`. Export and import via `dexie-export-import` in `src/progress/export.ts:12` (20 MB cap `:25`, `isRestorable` guard from fix WR-A03), UI in `src/routes/progress/BackupSection.tsx` and `ImportDialog.tsx`; `tests/walker/backup.spec.ts` passes. Rings and badges: `src/progress/mastery.ts:66,107`; days: `src/progress/days.ts`, `src/routes/progress/DaysPanel.tsx`. No streak: `src/progress/no-streak.ts:6` pattern `streak|consecutive|missed|overdue|backlog`; `no-streak.test.ts:17,25` scans every Dexie table key and every Zod row type, and passes. `copy-lint.test.ts` scans runtime and ui text for the same words, and passes. |
| 4 | Retrieval answers feed an FSRS queue with a daily cap; after a long break overflow is quietly rescheduled with no backlog count; every prediction and Watch Gym answer recorded per skill | VERIFIED | FSRS-6 with `modelVersion` on every card and log: `src/progress/fsrs.ts:11,138,144`. Cap default 15, choices 5 to 30, hard max 30: `src/progress/settings.ts:23`, `schema.ts:34`, `overflow.ts:8,17`. `spreadOverflow` at `overflow.ts:66` reschedules the cards past the cap. Interleave at `queue.ts:38`. Review page `src/routes/review/ReviewPage.tsx`. Attempts table indexed by `*skills` (`db.ts:21`); the discriminated union covers `predict`, `quiz`, `review`, `tap-pitch`, `arrange-shape`, `watch-gym` (`schema.ts:148-178`). Writes via `src/progress/answers.ts` called from `LessonFrame.tsx:230`. `overflow.test.ts`, `queue.test.ts`, `answers.test.ts`, walker `review.spec.ts`, `answers.spec.ts`, `review-pitch.spec.ts` pass. |
| 5 | One-tap 3-5 minute low-energy session counts as a full day; after any gap, warm recap plus one easy first step, never "you missed X days" | VERIFIED | `src/progress/session.ts:57` (low effort and `durationMin <= MAX_LESSON_MIN`), route `src/routes/session/SessionPage.tsx`, `SessionEnd.tsx`. `src/progress/studyDays.ts:54` marks `lowEnergy` and counts the unit in `studyDays` like any other. Recap `src/progress/recap.ts:135` with "Welcome back" / "Picking up from last time" (`:25,142`), rendered by `src/routes/home/RecapCard.tsx`. The copy lint blocks `missed`, `overdue`, `behind` and `backlog` in the learner-facing text. Walker `session.spec.ts` and `home.spec.ts` pass; `session.test.ts`, `recap.test.ts`, `homeSnapshot.test.ts` pass. |

**Score:** 5/5 truths verified, 0 present but behavior-unverified.

### Requirements Coverage

| Requirement | Status | Evidence |
| ----------- | ------ | -------- |
| LRN-01 Lesson Loop | SATISFIED | Truth 1, `loop-stage` rule |
| LRN-02 Visual glossary card | SATISFIED | `components.tsx:113`, glossary validator rules, `glossary.spec.ts` |
| LRN-03 Focus mode | SATISFIED | `LessonFrame.tsx`, `lesson-runtime.spec.ts` |
| LRN-04 Time estimate and resume | SATISFIED | `resume.ts:31`, `resume.spec.ts` |
| LRN-05 Answer by tapping a pitch or arranging a shape | SATISFIED | `src/interactions/`, `tap-pitch.spec.ts`, `pitch-answers.spec.ts` |
| LRN-06 "I'm confused here" | SATISFIED | Truth 2; real-folder write needs a human check (item 3) |
| LRN-07 Keyboard, reduced motion, colour-blind-safe, captions | SATISFIED | axe, keyboard, reduced-motion, `captions.spec.ts` pass |
| PROG-01 Local store, export and import | SATISFIED | Truth 3 |
| PROG-02 FSRS queue, capped, quiet overflow | SATISFIED | Truth 4 |
| PROG-03 Rings, badges, days learned, no streak | SATISFIED | Truth 3 |
| PROG-04 Low-energy session counts as a full day | SATISFIED | Truth 5 |
| PROG-05 Warm recap, no "you missed" | SATISFIED | Truth 5 |
| PROG-06 Prediction and Watch Gym answers per skill | SATISFIED | Truth 4 (the `watch-gym` attempt kind exists; its UI ships in Phase 8) |

No orphaned requirements: REQUIREMENTS.md maps LRN-01..07 and PROG-01..06 to Phase 6, and all 13 are claimed by plans.

### Anti-Patterns Found

None blocking. The review found 16 Critical and Warning items, all fixed (06-REVIEW-FIX.md, 16 of 16). Info findings IN-A01..C06 remain open by design. `npx biome ci .` is clean, and `06-SECURITY.md` is on record.

### Known deferrals (deferred-items.md, not gaps)

- `arrange-shape` context scene (`scene` and `atEvent`) is not drawn. No Phase 6 lesson uses it. Built when a lesson first needs it.
- No 40-character lesson title in the fixtures build. Covered by a unit test and the 320 px overflow check.
- `review:screens` warns (not fails) on `card-grid` for quiz-choice rows and `taste-copy` on fixture prose.
- The open import dialog is reviewed by the walker axe sweep, not by `review:screens`.

### Warnings

1. Walker flakiness under load: 5 of 122 tests timed out at 30 s on the default-worker run while another agent used ports 4175/4176. All 5 pass on re-run. If this repeats in CI, raise the per-test timeout or set `workers` for the walker config. Not a goal gap.
2. One earlier `npm test` run after the review fixes reported 1 failed file that did not reproduce (see 06-REVIEW-FIX.md notes). This verification's full vitest run was 155 of 155.

### Human Verification Required

1. **Confirm the daily cap of 15.** Test: open `/progress` settings and judge the default. Expected: learner accepts 15 or picks another value. Why human: ROADMAP research flag says confirm with the learner.
2. **Study one real lesson end to end.** Expected: loop order, time estimate, glossary, focus mode, tap-pitch, arrange-shape and resume feel right. Why human: felt pacing for ADHD.
3. **Press "I'm confused here" on the real dev server.** Expected: a line appears in `feedback/*.jsonl`. Why human: tests write to a temp folder.
4. **Gap return and low-energy session over real days.** Expected: warm recap, one easy first step, session counts as a day, no guilt wording. Why human: tone and real clock.
5. **Colour-blind and captions spot check.** Expected: rings, badges and captions legible. Why human: subjective.

### Gaps Summary

No gaps. All 5 success criteria and all 13 requirements have code and passing tests. The status is human_needed only because of the learner UAT items above.

---

_Verified: 2026-11-29_
_Verifier: Claude (gsd-verifier)_
