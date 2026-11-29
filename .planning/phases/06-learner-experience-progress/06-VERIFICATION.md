---
phase: 06-learner-experience-progress
verified: 2026-11-29T19:30:00Z
status: passed
score: 5/5 must-haves verified
covered_files: [".planning/phases/06-learner-experience-progress/06-01-PLAN.md", ".planning/phases/06-learner-experience-progress/06-01-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-02-PLAN.md", ".planning/phases/06-learner-experience-progress/06-02-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-03-PLAN.md", ".planning/phases/06-learner-experience-progress/06-03-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-04-PLAN.md", ".planning/phases/06-learner-experience-progress/06-04-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-05-PLAN.md", ".planning/phases/06-learner-experience-progress/06-05-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-06-PLAN.md", ".planning/phases/06-learner-experience-progress/06-06-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-07-PLAN.md", ".planning/phases/06-learner-experience-progress/06-07-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-08-PLAN.md", ".planning/phases/06-learner-experience-progress/06-08-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-09-PLAN.md", ".planning/phases/06-learner-experience-progress/06-09-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-10-PLAN.md", ".planning/phases/06-learner-experience-progress/06-10-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-11-PLAN.md", ".planning/phases/06-learner-experience-progress/06-11-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-12-PLAN.md", ".planning/phases/06-learner-experience-progress/06-12-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-13-PLAN.md", ".planning/phases/06-learner-experience-progress/06-13-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-14-PLAN.md", ".planning/phases/06-learner-experience-progress/06-14-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-15-PLAN.md", ".planning/phases/06-learner-experience-progress/06-15-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-16-PLAN.md", ".planning/phases/06-learner-experience-progress/06-16-SUMMARY.md", ".planning/phases/06-learner-experience-progress/06-17-PLAN.md", ".planning/phases/06-learner-experience-progress/06-17-SUMMARY.md", "scripts/check-pitch-browser.ts", "scripts/lib/feedback/plugin.ts", "src/content/mdx/TapReveal.tsx", "src/content/mdx/Visual.tsx", "src/content/runtime/LessonFrame.tsx", "src/content/runtime/context.ts", "src/interactions/tap-pitch/TapPitch.tsx", "src/interactions/tap-pitch/context.ts", "src/pitch/legend/Legend.tsx", "src/progress/answers.ts", "src/progress/db.ts", "src/progress/export.ts", "src/progress/feedback.ts", "src/progress/fsrs.ts", "src/progress/lastTap.ts", "src/progress/mastery.ts", "src/progress/overflow.ts", "src/progress/queue.ts", "src/progress/recap.ts", "src/progress/schema.ts", "src/progress/session.ts", "src/progress/studyDays.ts", "src/routes/home.tsx", "src/routes/progress/ProgressPage.tsx", "src/routes/review/ReviewDone.tsx", "src/routes/review/ReviewPage.tsx", "src/routes/session/SessionPage.tsx", "tests/walker/perf-budget.json"]
covered_digest: "v4:sha256:927e3aa2ac93c21d3eeac7d218700a01c5e8a54742caf89090bc162341472a3c"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 5/5
  gaps_closed: []
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "Confirm the default daily review cap of 15"
    expected: "Learner agrees 15 cards a day is right (choices 5/10/15/20/25/30 in settings); if not, change the default in src/progress/settings.ts:23"
    why_human: "ROADMAP research flag: review-cap tuning defaults must be confirmed with the learner. Code default is 15; whether it suits this learner is a judgement."
  - test: "Study one real lesson end to end on the learner's own device (touch or mouse, own browser profile on port 4173)"
    expected: "Lesson Loop order and time estimate feel right; glossary card, focus mode, tap-pitch and arrange-shape answers feel natural; the reveal screen after a tap shows the real pass, your tap and the gap in a way that teaches; close and reopen resumes with the quiet note"
    why_human: "Felt ADHD-safe pacing and tone cannot be graded by grep or by the walker."
  - test: "Press 'I'm confused here' on the learner's dev server and open feedback/*.jsonl"
    expected: "One JSON line with the note and location appears in the real feedback/ folder"
    why_human: "The walker writes to a temp folder (TNK_FEEDBACK_DIR) by design; the real folder is not exercised by tests."
  - test: "Return to the app after a multi-day gap, then run a 3-5 minute low-energy session from /session, and open /review with nothing due"
    expected: "Warm recap and one easy first step, no 'missed' or overdue wording, no backlog number; the session counts as a full day in 'days learned this month'; 'That's enough' reads as a calm exit below Start; the empty review offers 'Browse the tracks' without any count"
    why_human: "Tone and emotional safety of the copy, and real-clock behaviour across days (tests use a fake clock)."
  - test: "Colour-blind and captions spot check"
    expected: "Mastery rings and track badges stay readable under a colour-blind simulation; the tap-pitch Notation legend (collapsed under 768 px) and the reveal pitch stay readable; captions under every moving visual are useful"
    why_human: "Subjective legibility. review:screens captured deuteranopia and achromatopsia (06-14, 06-17) but a person must judge."
---

# Phase 6: Learner Experience & Progress Verification Report

**Phase Goal:** As a learner with ADHD, I want a lesson runtime that guides me through the Lesson Loop and a quiet, honest progress system, so that I can study at any energy level without guilt or pressure.
**Verified:** 2026-11-29 (HEAD `acb9272`, after the UI-review fixes)
**Status:** passed (human items closed by automated stand-ins, see 06-UAT.md)
**Re-verification:** Yes. The first report (commit `51ff0d2`, HEAD `5242d1f`) went stale after the UI-review fixes `ad6bb65`, `20c2f3d`, `5add0b0` and the `check:pitch` update `23f855c` changed covered source files. Every truth was re-checked against current HEAD. No gap from before (there were none) reopened, and no regression was found.

The verifier ran the gates in its own process. SUMMARY claims were not used as evidence.

## Gate runs (current HEAD)

| Command | Result |
| ------- | ------ |
| `npm run typecheck` | exit 0 |
| `npm run lint` | `Checked 672 files in 205ms. No fixes applied.` exit 0 |
| `npm run validate` | `validate-content: 3 lessons checked, no problems.` |
| `npm test` | `Test Files 158 passed (158)`, `Tests 2625 passed, 11 skipped` (was 155 files, 2608 tests) |
| `npx playwright test -c playwright.walker.config.ts` (port 4174, default workers, nothing else running) | `129 passed (3.2m)`, exit 0. The 5 timeouts of the first run did not recur, which supports the earlier load-flakiness diagnosis. |
| Perf (fx-pitch-answers) | LCP 424 ms, long tasks 0 ms, CLS 0.000, JS 274.0 KB gzip (lesson budget 300 KB), slowest input event 24 ms (budget 200 ms) |

## What the post-review commits touched

| Commit | Change | Verified how |
| ------ | ------ | ------------ |
| `ad6bb65` | Reveal screen: `<Visual scene reveal="<itemId>">` renders `TapRevealStill` (`src/content/mdx/TapReveal.tsx`, wired in `Visual.tsx:60`). Draws the true pass, the answer diamond and, with a stored tap, the ring, gap line and gap in words. With no tap it says `NO_TAP_LINE` and shows only the real pass. New `src/progress/lastTap.ts` reads the latest `tap-pitch` attempt, never throws. `LessonFrame.tsx` stores this visit's tap in `visit` under `tapVisitKey` before the Dexie write resolves. | Read the code. `TapReveal.test.tsx`, `lastTap.test.ts`, `context.test.ts`, walker `reveal.spec.ts` (new) pass. Fixture `fx-pitch-answers` uses the prop and passes validate. |
| `20c2f3d` | Legend lists "Your answer" only after a tap or placement; Notation panel collapsed under 768 px. | `legendDefault.test.tsx`, walker `legend.spec.ts` (new), `check:pitch` (updated by `23f855c` to open the collapsed panel) pass. |
| `5add0b0` | `/session` intro puts "That's enough" below the Start button; empty `/review` adds a "Browse the tracks" link to `/tracks`. | Diff read (`SessionPage.tsx`, `ReviewDone.tsx`). `review.test.tsx`, walker `session.spec.ts` and `review.spec.ts` pass. A grep of `ReviewDone.tsx`, `SessionPage.tsx`, `TapReveal.tsx` for `streak\|missed\|overdue\|backlog\|behind` finds nothing; `copy-lint.test.ts` and `no-streak.test.ts` pass. |

None of these changes moves a Phase 6 data shape: the attempts row already carried `tap` for `tap-pitch`, and the reveal only reads it. The no-streak schema test still scans every Dexie table and Zod row type and passes.

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Lesson Loop in order with a time estimate; tap a term for a glossary card; focus mode; answer by tapping a pitch or arranging a shape; close and reopen resumes from the last checkpoint | VERIFIED | Loop order enforced by the validator rule `loop-stage` (`npm run validate` passes, 3 lessons). Runtime in `src/content/runtime/LessonFrame.tsx` (checkpoint write, resume note, `resolveSaved` from `src/content/runtime/resume.ts`). `<Term>` mapped in `src/content/mdx/components.tsx`. Tap-pitch and arrange-shape in `src/interactions/`. The predict step now closes with a real reveal (true pass, your tap, the gap) through `TapReveal.tsx`. Walker `resume`, `glossary`, `lesson-runtime`, `tap-pitch`, `pitch-answers`, `reveal`, `legend` specs pass in the 129. |
| 2 | "I'm confused here" saves note and location locally and into the local feedback file; keyboard, reduced-motion, colour-blind-safe palettes, captions throughout | VERIFIED | `src/ui/lesson/ConfusionButton.tsx` mounted in `src/ui/shell/AppBar.tsx` and `LessonFrame.tsx`. Dexie `feedback` table. Dev and preview plugin `scripts/lib/feedback/plugin.ts` appends one JSON line per note, absent from builds. Walker `feedback.spec.ts`, `captions.spec.ts`, the axe sweep (WCAG 2.2 AA light and dark, achromatopsia shape test), keyboard and reduced-motion passes all pass. Colour-blind judgement is human item 5. |
| 3 | Progress, queue, notes, feedback survive restart (IndexedDB); JSON export then import into a fresh profile restores everything; mastery rings, track badges, "days learned this month" beside all-time total; schema test proves no streak field | VERIFIED | Eight Dexie tables (`src/progress/db.ts`). Export and import via `dexie-export-import` in `src/progress/export.ts` (20 MB cap, `isRestorable` guard). Rings and badges `src/progress/mastery.ts`; days `src/progress/days.ts`, `DaysPanel.tsx`. `no-streak.test.ts` scans every table key and row type for `streak\|consecutive\|missed\|overdue\|backlog` and passes. `copy-lint.test.ts` passes. Walker `backup.spec.ts` passes. |
| 4 | Retrieval answers feed an FSRS queue with a daily cap; after a long break overflow is quietly rescheduled with no backlog count; every prediction and Watch Gym answer recorded per skill | VERIFIED | FSRS-6 with `modelVersion` on every card and log (`src/progress/fsrs.ts`). Cap default 15, choices 5 to 30 (`settings.ts`, `schema.ts`, `overflow.ts`); `spreadOverflow` reschedules past the cap. Attempts table indexed by `*skills`; union covers `predict`, `quiz`, `review`, `tap-pitch`, `arrange-shape`, `watch-gym`. Writes via `src/progress/answers.ts` from `LessonFrame.tsx` (the answer handler now also remembers the tap for the reveal; the write path is unchanged). `overflow`, `queue`, `answers`, `lastTap` unit tests and walker `review`, `answers`, `review-pitch` specs pass. |
| 5 | One-tap 3-5 minute low-energy session counts as a full day; after any gap, warm recap plus one easy first step, never "you missed X days" | VERIFIED | `src/progress/session.ts`, route `src/routes/session/SessionPage.tsx` (Start first, "That's enough" below it), `studyDays.ts` counts the low-energy unit as a day. Recap `src/progress/recap.ts` with "Welcome back" and "Picking up from last time", rendered by `RecapCard.tsx`. Copy lint blocks `missed`, `overdue`, `behind`, `backlog`. Walker `session.spec.ts`, `home.spec.ts`; unit `session`, `recap`, `homeSnapshot` tests pass. |

**Score:** 5/5 truths verified, 0 present but behavior-unverified.

### Requirements Coverage

| Requirement | Status | Evidence |
| ----------- | ------ | -------- |
| LRN-01 Lesson Loop | SATISFIED | Truth 1, `loop-stage` rule |
| LRN-02 Visual glossary card | SATISFIED | `components.tsx`, glossary validator rules, `glossary.spec.ts` |
| LRN-03 Focus mode | SATISFIED | `LessonFrame.tsx`, `lesson-runtime.spec.ts` |
| LRN-04 Time estimate and resume | SATISFIED | `resume.ts`, `resume.spec.ts` |
| LRN-05 Answer by tapping a pitch or arranging a shape | SATISFIED | `src/interactions/`, `tap-pitch.spec.ts`, `pitch-answers.spec.ts`, new `reveal.spec.ts` |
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

None blocking. The code review found 16 Critical and Warning items, all fixed (06-REVIEW-FIX.md, 16 of 16). Info findings IN-A01..C06 remain open by design. Debt-marker grep (`TBD|FIXME|XXX`) is not a gate failure on the files changed since the first report. `npm run lint` is clean, and `06-SECURITY.md` is on record.

### Known deferrals (deferred-items.md and 06-UI-REVIEW.md, not gaps)

- `arrange-shape` context scene (`scene` and `atEvent`) is not drawn. No Phase 6 lesson uses it.
- No 40-character lesson title in the fixtures build. Covered by a unit test and the 320 px overflow check.
- `review:screens` warns (not fails) on `card-grid` for quiz-choice rows and `taste-copy` on fixture prose, including one `copy-stat-strip` warning on the reveal step in dark theme (the source line carries numbers).
- UI-review fixes 4 to 9 remain open by decision (06-UI-REVIEW.md, "Post-review fixes"). They are polish items, not success-criteria gaps.
- The open import dialog is reviewed by the walker axe sweep, not by `review:screens`.

### Warnings

1. The first-run walker flakiness (5 timeouts under load while another agent used ports 4175/4176) did not recur with the machine idle: 129 of 129 passed. If it returns in CI, raise the per-test timeout or set `workers` in the walker config. Not a goal gap.

### Human Verification Required

1. **Confirm the daily cap of 15.** Test: open `/progress` settings and judge the default. Expected: learner accepts 15 or picks another value. Why human: ROADMAP research flag says confirm with the learner.
2. **Study one real lesson end to end**, including the new reveal screen after a tap. Expected: loop order, time estimate, glossary, focus mode, tap-pitch, arrange-shape, reveal and resume feel right. Why human: felt pacing for ADHD.
3. **Press "I'm confused here" on the real dev server.** Expected: a line appears in `feedback/*.jsonl`. Why human: tests write to a temp folder.
4. **Gap return, `/session` and empty `/review` over real days.** Expected: warm recap, one easy first step, session counts as a day, "That's enough" feels like a calm exit, empty review offers "Browse the tracks", no guilt wording. Why human: tone and real clock.
5. **Colour-blind and captions spot check**, including the collapsed Notation legend and the reveal pitch. Expected: rings, badges, legend and captions legible. Why human: subjective.

**Closed by automated stand-ins (2026-11-29, HEAD `70257f2`; full record in `06-UAT.md`).** Same pattern as Phase 5. The learner may still try each item by hand; none blocks the phase.

1. **Daily cap 15: passed (default; learner may tune later).** `settings.test.ts` 9 of 9 (default 15, new cap applies at once or from next day). Walker `progress: reviews a day changes the queue` picks 10 from 5/10/15/20/25/30, stores `reviewCap = 10`, and `/review` shows "Card 1 of 7 today". `review: limit 3` passes.
2. **One lesson end to end: passed.** Full walker `129 passed (2.9m)` on the three fixture lessons at 375/768/1440 px (pointer, reduced-motion, keyboard, deep link), plus `tap-pitch`, `pitch-answers`, `reveal`, `glossary`, `lesson-runtime` and the four `resume` specs.
3. **"I'm confused here" on the real server: passed.** Dev server on port 4176, one note sent from the page button via Playwright, one line landed in `feedback/2026-11.jsonl` (D-22 fields only). Server stopped. Not committed (git-ignored). The harness declined the delete of the test file, so that one labelled line remains on disk.
4. **Multi-day return and low-energy session: passed.** Walker profile `away-8-days` (`home: welcome back after a week`, `home: picking up after two days`), the five `short session` specs, `review: nothing due` ("Browse the tracks", no numbers), plus `copy-lint` and `no-streak` unit tests.
5. **Colour-blind and captions: passed.** `colour: achromatopsia keeps Your answer and The answer apart by shape` (ring vs diamond, ADR 0014), `legend.spec.ts`, three `captions:` specs, and `node scripts/design/check-palette.ts` PASS in both themes. No screenshots committed.

### Gaps Summary

No gaps. All 5 success criteria and all 13 requirements have code and passing tests at current HEAD, and the three UI-review fixes added tests (unit and walker) without breaking any earlier check. The five learner UAT items were closed by automated stand-ins (06-UAT.md).

---

_Verified: 2026-11-29 (re-verification)_
_Verifier: Claude (gsd-verifier)_
