# Phase 6 — UI Review

**Audited:** 2026-11-29
**Baseline:** 06-UI-SPEC.md + docs/DESIGN.md (floodlit). ADR 0012 (Inkworks) and ADR 0014 (answer glyphs) applied.
**Screenshots:** captured (`REVIEW_PORT=4175 npm run review:screens -- <route> --fixtures --port 4175`, 375/768/1440, light + dark, plus deuteranopia/achromatopsia at 375) under `test-results/review/` (git-ignored). Server on 4175 stopped after the run.
**Interaction captures:** off (workflow.ui_interaction_capture is false). The `--states` / `--click` flags were not used. Backup/import result states, storage-error banner, captions and glossary popovers are code-derived, not seen in a capture.

Routes reviewed: `/`, `/review`, `/progress`, `/session`, `/tracks`, `/tracks/t00-start-here`, `/tracks/t01-the-game/part-a`, `/learn/fx-pitch-answers` (default + 10 step captures), home profile captures (`all-done`, `away-8-days`). There is no fixture lesson named for glossary or captions; those were not visible in captures.

Gate results: every route `REVIEW: PASS — 0 fail, 0 warn`. The gate does not judge the points below.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Calm, specific, non-guilt copy ("Welcome back", "Nothing due today", "That's enough"); some hollow empty states and a mismatch between Progress and Tracks |
| 2. Visuals | 2/4 | Fixture visuals are plain diagrams with no Inkworks layer (ADR 0012 applies from this phase); the legend lists "Your answer" for an empty board; 1440 pages are small top-left blocks |
| 3. Color | 3/4 | Accent held to CTA, step, toggle and ring; answer notation shows one meaning per colour; 375 light/dark pass deuteranopia and achromatopsia captures |
| 4. Typography | 3/4 | Display / H2 / body / label steps hold; mono `0%` in the ring is the only odd face; "Days learned" H2 and the page H1 are close in weight at 375 |
| 5. Spacing | 3/4 | Rows and cards sit on the scale; vertical rhythm on `/session` and `/review` is loose; 1440 lesson CTA far from its content |
| 6. Experience Design | 3/4 | Storage in the browser explained, export/import placed, welcome-back resume, daily cap, text-version toggle, Focus mode; reveal step has no visual and the session page orders "That's enough" before the task |

**Overall: 17/24** (Phase 5: 16/24)

---

## Top 3 Priority Fixes

1. **WARNING — Reveal screen shows no pitch and no gap line** (`learn-fx-pitch-answers-step-reveal-the-pass/1440-light.png`): body says "The gap line shows how far your tap was" but nothing is drawn, and the CTA floats to the right at y≈295 with about 500 px of dead space below. If the state capture simply lacks a stored answer, the page must still show the real pass and a "No answer recorded" line; if it renders this for a real learner, the lesson's payoff is invisible. Fix: render the true-pass overlay whenever the step has a pitch scene and add a fallback sentence when no tap exists; re-capture with a seeded profile.
2. **WARNING — Notation legend lists things the board does not show** (`do-the-box/768-light.png`: a "Your answer — Ring: the spot you tapped" entry above an empty pitch; `predict-the-pass/375-dark.png`: a full 5-row panel pushing Back to the very bottom). DESIGN.md section 4 says the legend shows what is drawn. Fix: list "Your answer" only after a tap or placement; collapse the Notation panel by default at under 768 px.
3. **WARNING — Short session page puts "That's enough" above the task** (`session/375-dark.png`: right-aligned link at y≈175, then body, then CTA). A learner with ADHD reads the exit before the one thing to do, and the link is far from the thumb. Fix: order as H1, one lesson line, primary Start button, then the exit link below. Also give the `/review` empty state ("No reviews today") a next step beyond "Back to home".

### Further fixes (ordered)

4. **WARNING (ADR 0012)** — No Inkworks hand-drawn layer on any visible Phase 6 surface: the pitch is a clean grey-blue diagram with thin lines. ADR 0012 says to apply from Phase 6; if fixtures are exempt, record that in the decision log and verify on the first real lesson.
5. **WARNING — Home at 1440 is a top-left block on a mostly empty page** (`root/1440-dark.png`, `tnk-profile-all-done/1440-light.png`). The next-lesson CTA is correct but the screen reads as unfinished. Consider a two-column layout with the progress ring and "Days learned" at the right.
6. **WARNING — `/progress` lists a "Part A" row for fixtures but `/tracks/t01-the-game/part-a` says "No lesson in this part has shipped yet"** — contradictory information between two pages. Align the data source or label the fixtures group clearly as test-only.
7. **INFO — `Days learned` card on empty state** reads "Nothing recorded yet. Your first lesson screen counts as your first day." Good tone; but the info box is filled blue-grey like an alert. Use a plain muted line.
8. **INFO — Ring percentage in monospace `0%`** at 375 is a different face from every other number on the page. Use the body tabular figure.
9. **INFO — Focus mode toggle sits in the top bar at 375 on lessons next to two icon buttons**, crowding the title. Acceptable, but the label "Focus" differs from "Focus mode" at 768/1440; use one label.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Strong: "Welcome back" with the last place ("Predict screen 4: …"), "Nothing due today. Every lesson in this build is finished and no card is due." (no overdue counter), "Short session, about 4 min", "Export progress / Import progress…", "Progress is stored in this browser at this address. To move it, export here and import there." No Submit/OK/Click here.
- WARNING: `/review` empty state offers only "Back to home" (fix 3). "Days learned this month: 1. In total: 1." is a flat string next to a link; fine.
- WARNING: Progress and Tracks disagree on whether Part A has lessons (fix 6).
- INFO: "Test fixture" badge is clear for the fixture build; it must not leak to the production build (verified by the fixtures gate, not re-run here).

### Pillar 2: Visuals (2/4)
- Clear focal point per screen: H1, one primary CTA. Icon buttons carry aria-labels in the DOM; the 375 "..." menu button was not opened.
- WARNING: legend lists an unused entry (fix 2). WARNING: reveal screen empty (fix 1). WARNING: no Inkworks layer (fix 4). WARNING: home empty at 1440 (fix 5).
- Good: answer discs show initials with a ring; sequence numbers readable; legend now matches the scene discs (Phase 5 fix 2 resolved).

### Pillar 3: Color (3/4)
- Accent only on primary CTA, current step, toggle-on, ring. Dark-theme mint CTA with dark text passes; light-theme green hover contrast was a Phase 5 open item and was not re-measured.
- INFO: the filled blue-grey info card is also used for the empty state and for "This part is coming next" — same colour for two meanings (alert and plain note).

### Pillar 4: Typography (3/4)
- Display for H1, H2 for sections, body 16, muted label 14. Consistent across `/progress`, `/review`, `/session`. Only deviation is mono in the ring (fix 8).

### Pillar 5: Spacing (3/4)
- Rows, cards and the 44 px targets sit on the 8-point scale; `/tracks` passes tap-size (Phase 5 blocker resolved).
- WARNING: Reveal screen layout with CTA far from content at 1440 (fix 1); `/session` at 375 leaves about 440 px empty under the CTA, which is fine for one task.

### Pillar 6: Experience Design (3/4)
- Present: browser-storage warning, export/import, review cap (15 a day), captions toggle, Focus mode, text version of each board, "Check answer" button, step rail, welcome-back flow, honest empty states.
- WARNING: session page order (fix 3); reveal with no answer (fix 1); empty-board legend (fix 2).
- Not verified in a capture: storage-error banner, import success/failure, undo of a review, glossary popover, caption line. Re-run with `--states`/`--click` before closing the phase if these need visual sign-off.

---

## Files Audited
- `.planning/phases/06-learner-experience-progress/06-UI-SPEC.md`, `06-CONTEXT.md`, `06-*-SUMMARY.md`
- `scripts/review-screens.ts`, `scripts/review/*`
- `test-results/review/{root,review,progress,session,tracks*,learn-fx-pitch-answers*,tnk-profile-*}/` (screenshots, report.md)

---

## Post-review fixes

Applied 2026-11-29 on branch `gsd/phase-06-learner-experience-progress`, one commit per fix (top 3 priority fixes only; fixes 4 to 9 remain open).

| Fix | Commit | What changed |
|-----|--------|--------------|
| 1. Reveal screen shows no pitch and no gap line | `ad6bb65` | `<Visual scene reveal="<itemId>">` draws the scene at the decision with the true pass, the answer diamond and, when a tap is stored (this visit, else the latest stored attempt), the ring, the gap line and the gap in words. With no stored tap it says "No answer is recorded for this pass, so only the real pass is shown." The step now has a visual, so its CTA sits under the content. Fixture `fx-pitch-answers` uses it; manifest regenerated. |
| 2. Legend lists things the board does not show | `20c2f3d` | `tap-pitch` lists "Your answer" only after a tap or placement. The Notation panel starts collapsed under 768 px (swatches and labels stay, descriptions fold) and expanded from 768 px. |
| 3. `/session` order and empty `/review` | `5add0b0` | "That’s enough" sits under the Start button in the `/session` intro. The empty `/review` state gains a "Browse the tracks" link beside the primary. No streak, overdue or leftover counts (copy lint passes). |

Verified: typecheck, lint, test (2625 passed), validate, `build:vercel` (bundle ok), `npm run e2e` (129 passed). `review:screens` on port 4175 for `/session`, `/review` and the reveal step: `REVIEW: PASS`; the reveal step has one `taste-copy` warning (`copy-stat-strip`, dark theme; the source line carries numbers). The 375 and 1440 captures were viewed.
