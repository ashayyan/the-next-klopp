# Phase 7 — UI Review

**Audited:** 2026-11-30
**Baseline:** 07-UI-SPEC.md (draft, treated as the contract) + docs/DESIGN.md (floodlit). ADR 0012 (Inkworks method) and ADR 0016 (pitch-size glyphs) applied.
**Screenshots:** captured with `npm run review:screens -- <route> --port 4175` (`--bypass-lock` is added by the tool off the default port), 375/768/1440, dark and light, plus 320 overflow, deuteranopia and achromatopsia at 375. Files are under `test-results/review/` (git-ignored). Server on 4175 confirmed stopped. Port 5173 and 4174 never used.
**Interaction captures:** off (`workflow.ui_interaction_capture` false). Popover, toast, dialog and drag states are code-derived. Fresh route captures this run: `/`, `/start/placement`, `/start/placement/map`, `/roles`, `/goals`, `/tracks/t00-start-here`, `/learn/pitch-dimensions`, `/learn/how-the-app-works`, `/learn/the-lesson-loop`, and steps `the-lesson-loop?step=touch-step-around`, `?step=do-order-stages`, `pitch-dimensions?step=predict-where-105-sits`. Other step and placement-part (`start-placement-the-game`) captures were viewed from earlier runs (00:19 to 06:46 today) and were not re-captured; the loop Play captures from 05:39 were stale and were replaced.

Gate results: every fresh route `REVIEW: PASS, 0 fail`. Warnings: `card-grid` (3 steps), `taste-copy` `copy-stat-strip` (how-the-app-works). The gate does not judge the points below.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Calm, specific, no score or guilt ("no score", "Provisional: change anything that looks wrong", "Nothing here is required"); first-visit home repeats the tour in three places |
| 2. Visuals | 2/4 | Plain diagrams again, no Inkworks layer on any Phase 7 visual; ambiguous "Zone" legend entry; tangled loop callout; Role Map leaves 700 px empty at 1440 |
| 3. Color | 3/4 | Accent held to CTA, step, toggle, playback; one primary per screen; map and org chart use no accent. Same yellow zone fill for two different ranges |
| 4. Typography | 3/4 | 4-size scale holds; mono limited to the pitch-size figures; Role Map column heads are tiny muted labels |
| 5. Spacing | 3/4 | Rows and targets on scale, no overflow at 320; 1440 pages are top-left blocks (placement, map, tracks, home) |
| 6. Experience Design | 3/4 | Placement resumable, honest empty map, optional goals, quiet replicas; option rows show no radio mark at rest, part rows on the intro look inert, PFSA step hidden |

**Overall: 17/24** (Phase 6: 17/24)

---

## Known items, judged

1. **Card-grid on option lists (PFSA list, placement radio list, quiz and order lists): NOT a DESIGN.md violation.** The rule (DESIGN.md section 1) bans "default card grids (three or more identical boxes in a row)", the generic feature-card look. The flagged lists are one-column stacks of full-width rows, each a single exclusive or multiple choice with different text, ordered by meaning (`start-placement-the-game/1440-dark.png`, `predict-where-105-sits/1440-light.png`, `do-order-stages/375-dark.png`). They are not a grid and nothing is decorative. The defect is in the check: it counts identical bordered siblings. Fix the tool (exempt `role=radio`, `role=radio-group` children, checkbox rows and sortable lists), not the markup. Severity: INFO. The related real defect is below (fix 2): the rows carry no visible mark at rest.
2. **LoopSteps Play quiet: confirmed fixed.** `touch-step-around/768-dark.png` (fresh) shows Previous, Next stage and Play all as outlined buttons; the only mint fills are the speed segment and the slider, both allowed (accent reserve 3 and 4). Code at `LoopSteps.tsx:295-302` uses `variant="quiet"`. The stale 05:39 capture still showed a mint Play; do not use it. The lesson's Continue is not on this screen state (step not finished), so the screen has no primary at all, which is acceptable for a step with its own controls.
3. **PFSA question hidden while the PFSA unit is unverified: correct, and honest.** `/start/placement/map` shows no PFSA card and no hint of one; `content/pfsa/pfsa.json` is draft and `check-bundle` blocks leaked names. No UI promise is broken. WARNING only for the copy debt: the Track 0 page and `/goals` still describe PFSA-related behaviour only in code and spec, so nothing tells the learner a part is missing. That is fine today. Ship checklist: when the list ships, re-capture map and `/goals`.

---

## Top 3 Priority Fixes

1. **WARNING: choice rows have no visible selection mark at rest** (`start-placement-the-game/1440-dark.png`, `predict-where-105-sits/1440-light.png`). Each row has about 40 px of empty left padding where a radio disc should be; a learner cannot tell the rows are radios until they tap. This is the shared `QuizOption` look used in every shipped lesson and placement. Fix: draw the unchecked ring in that gutter (shape plus `--control-border`), keep the checked fill on the accent token. Then exempt the pattern in the `card-grid` check.
2. **WARNING: Visuals have no Inkworks layer and the pitch legend is ambiguous** (`touch-drag-corner/1440-dark.png`). ADR 0012 asks for the method on every moving visual; the pitch, the zone shading and the loop diagram are thin-line grey-blue diagrams, the same finding as Phase 6 fix 4, now carried across five new visuals. The legend lists one "Zone: Shaded area of the pitch" for two differently sized zones in the same yellow, so it cannot tell the Law 1 range from the international range; only chips do. Fix: one legend entry per zone with its own pattern or dash, tied to the chip names; add one Inkworks gesture per visual (hand-drawn ring or underline on the live target) or record the exemption in `docs/decisions/`.
3. **WARNING: 1440 layouts and first-visit home read as unfinished.** `/roles` leaves about 700 px below the chart while the card is 1130 px tall; `/start/placement` part, the map, the Track 0 page and home are narrow top-left columns on a mostly empty ground. On first visit home shows "How this app works" three times (H1, filled CTA, footer link) and offers "Short session, about 4 min" to a learner who has seen no lesson. Fix: hide the footer link that duplicates the page's own action; drop the Short session button until one lesson is finished; let the Role Map card sit beside the chart at the top (it does) and stack "Stated in a source / Typical" legend with the chart, not above dead space.

### Further fixes

4. **WARNING:** the placement intro (`start-placement/375-dark.png`) lists Parts 1 to 4 as plain rows with a rule between, but only "Start part 1" is a control. The copy says "Take them in any order". Make each row a link (chevron or underlined title) or drop the claim.
5. **WARNING:** loop diagram callout "One step on the rail: Predict" runs a leader line through the Predict to Reveal arc and the bracket overlaps the arrow head (`touch-step-around/1440-dark.png`). Move the callout outside the ring or draw the bracket on the outside edge.
6. **WARNING:** Role Map column heads ("Club leadership", "Coaching", "Analysis") are 14 px muted, close to the line colour, and the dotted/solid reporting lines cross the Sporting Director node (`roles/1440-dark.png`). Raise the heads to ink, route the Owners line around the node.
7. **WARNING:** loop slider shows the bare value "1" beside "Stage" (`touch-step-around/768-dark.png`). 07-21 added `valueText` for the spoken label; the visible text should say "1 of 8" or the stage name.
8. **INFO:** `how-the-app-works` `copy-stat-strip` warn (one stat strip). Judge on the real copy; it is the three-number "Short session" callout and is fine.
9. **INFO:** `/start/placement/map` empty state is honest and short ("Your map appears after your first part"). The populated map (known, shaky, new, not checked, overrides) was not fixture-seeded in this run, so its marks are not visually verified here; it is covered by `StateMark` tests and the earlier walker.
10. **INFO:** the pitch-size readout `90 m by 45 m` in bold mono at the start state shows two crosses immediately; the first screen a learner sees on the touch step is two "not allowed" lines. Consider starting at 105 by 68.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Strong: "4 short parts, about 3 minutes each, no score", "A guess is fine here. Even a wrong guess helps you learn it.", "Provisional: change anything that looks wrong.", "Nothing here is required. Fill in what helps, and change it any time.", plan note "Studies with ADHD are few." with sources. No Submit/OK/Click here. No streak or overdue language.
- WARNING: first-visit home repeats "How this app works" as H1, CTA and footer link (fix 3). The context line says "About 5 min" while the Short session button says "about 4 min", two numbers on one screen.
- INFO: "Take them in any order" with inert rows (fix 4).

### Pillar 2: Visuals (2/4)
- Focal point is clear on every screen: one H1, one visual, one action.
- WARNING: no Inkworks layer (fix 2); ambiguous "Zone" legend (fix 2); loop callout tangle (fix 5); Role Map legibility (fix 6).
- Good: corner handle and size-bound outlines read; chips name each limit; the loop diagram shows the stage card beside the ring at 768 and 1440 and a clear current-stage mark.

### Pillar 3: Color (3/4)
- Accent used only on CTAs, step marker, speed segment, slider and playback; org chart and map are neutral. No hardcoded colours (`no-hex-in-source` pass). Deuteranopia and achromatopsia captures at 375 viewed for `/roles` and placement.
- WARNING: both pitch-size zones share one yellow fill (fix 2), breaking "one meaning per colour".

### Pillar 4: Typography (3/4)
- Display, Heading, Body, Label hold on every page; mono only on pitch-size figures; curly apostrophes and en dashes in strings seen.
- INFO: Role Map column heads small and muted (fix 6).

### Pillar 5: Spacing (3/4)
- No overflow at 320 on any route; 44 px targets pass `tap-size`; rows and panels sit on the scale.
- WARNING: 1440 pages leave half the viewport empty (fix 3); the Role Map card at 1130 px tall exceeds the chart by about 400 px.

### Pillar 6: Experience Design (3/4)
- Present: resumable placement ("Stop for now"), "Not sure yet" with a rule above it, no score, optional goals with sources, replicas that render quiet so one primary shows, skip link, a footer with three links, honest empty map, PFSA hidden until verified.
- WARNING: option rows lack a visible mark (fix 1); intro part rows look inert (fix 4); Short session offered on a fresh profile (fix 3).
- Not seen in a capture: toasts, popovers over the map, confusion dialog replica, populated map, drag in progress.

---

## Files Audited
- `.planning/phases/07-golden-lesson-track-0/07-UI-SPEC.md`, `deferred-items.md`, `07-*-SUMMARY.md` (07-19 to 07-21 read in part)
- `docs/DESIGN.md` sections 1, 8; `docs/decisions/0012-inkworks-method.md`, `0016-pitch-size-glyphs.md` (cited via the spec, not re-read in full)
- `src/interactions/loop-steps/LoopSteps.tsx`
- `scripts/review-screens.ts`, `scripts/review/*`
- `test-results/review/{root,start-placement,start-placement-map,start-placement-the-game,roles,goals,tracks-t00-start-here,learn-pitch-dimensions*,learn-how-the-app-works,learn-the-lesson-loop*}/` (screenshots, report.md)
