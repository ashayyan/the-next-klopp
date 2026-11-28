# Phase 5 — UI Review

**Audited:** 2026-11-29
**Baseline:** 05-UI-SPEC.md (approved, incl. 2026-11-29 narrow-order amendment) + docs/DESIGN.md (floodlit, section 8 quality bar). ADR 0012 (Inkworks) noted as info only.
**Screenshots:** captured (`npm run review:screens -- <route> --fixtures --port 4175`, 375/768/1440, light + dark, plus deuteranopia/achromatopsia at 375) in `test-results/review/` (git-ignored)
**Interaction captures:** off (workflow.ui_interaction_capture is false). Interaction findings are code-derived or from `?step=` state captures.

Routes reviewed: `/`, `/tracks`, `/tracks/t01-the-game`, `/tracks/t01-the-game/part-a`, `/whats-new`, `/no-such-page`, `/learn/no-such-lesson`, `/learn/fx-a-goal-in-ten-actions` (default, `step=see-the-chain`, `touch-the-order`, `do-the-goal-rule`, plus an invalid `step=3`), `/learn/fx-pitch-tools` (default, `touch-the-striker`, `do-the-probe`, `lock-in-pitch`, plus `step=3`).

Gate results: 9 of 10 reports `REVIEW: PASS`. **`/tracks` = `REVIEW: FAIL` (6 fail, tap-size at 375/768/1440 in both themes).** One taste-copy warn (`copy-stat-strip`) on fx-a-goal-in-ten-actions.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Specific, plain copy and good fallback messages; legend labels are redundant ("Team A player – Team A") and probe hint reads like a terminal string |
| 2. Visuals | 2/4 | Legend sample glyph shows "7" while the scene shows initials; empty-pitch Do-it screen with an empty "Notation" panel; two-letter initials cramped in discs |
| 3. Color | 3/4 | Accent restricted to CTA, current step and progress; known light-theme primary hover contrast 4.2:1 still open |
| 4. Typography | 3/4 | Display/H2/body/label steps hold; monospace used for learner-facing instruction copy in the probe |
| 5. Spacing | 2/4 | `/tracks` lesson rows 1 px apart (tap-size FAIL, gate red); large dead right column under the legend at 1440 |
| 6. Experience Design | 3/4 | Not-found, unknown step, progress rail, keyboard order buttons, text version all present; Do-it probe starts blank with no worked example |

**Overall: 16/24** (Phase 4: 17/24)

---

## Top 3 Priority Fixes

1. **BLOCKER (gate) — Lesson list rows sit 1 px apart, `/tracks` review FAILS tap-size** (`test-results/review/tracks/report.md`: "1 px from ... needs 8"). Affects every `RowList` of links (Test fixtures now, Ready to study once Track 0 ships). Fix: `src/ui/shell/ListRow.tsx:52` change `<li data-list-row={to ? "link" : "plain"}>` to `<li data-list-row={to ? "link" : "plain"} className="py-1">` (gives 8 px between the 44 px targets; divider stays in the gap), then re-run `npm run review:screens -- /tracks --fixtures --port 4175` until PASS. Check that the track and chapter pages, which reuse `RowList`, still pass.
2. **WARNING — Legend sample glyph says "7" but the scene discs show initials/position text** (fx-a-goal-in-ten-actions 1440 step 1: legend disc "7", pitch disc "LS"; fx-pitch-tools 768 touch-the-striker: legend "7", pitch "S"/"RB"/"CB"). Contradicts DESIGN.md section 4 (legend shows what is drawn) and is the Phase 4 legend-mismatch finding moving from the description to the swatch. Fix: in `src/pitch/legend/Legend.tsx:92` pass the scene's first disc label (from `glyphIds.ts:68` discText detection) into `entry.sample` so the swatch renders the same text kind ("LS" for initials, "7" only when `shirt number`).
3. **WARNING — Primary button hover fails AA in light theme (4.2:1, `#ebf4f1` on `#218268`)**, deferred since 05-04, still live on every lesson "Continue" CTA. Fix: `src/ui/Button.tsx` primary variant, replace `hov:opacity-90` with `hov:bg-accent-strong` (add a darker `--color-accent-strong` token in the theme CSS, light about `#075E47`, dark one step lighter than the current accent), then regenerate the button baselines via the update-snapshots workflow.

### Further fixes (ordered)

4. **WARNING — Do-it converter probe opens on an empty pitch with "No marks to explain yet." in a full Notation panel** (`fx-pitch-tools/1440-dark-step-do-the-probe.png`). The learner sees a blank board and an empty box. Fix: seed the probe with a worked example (`initialProbe` in `src/interactions/converter-probe/ConverterProbeInteraction.tsx`, e.g. Wyscout 50,50 so a marker shows at the centre spot), and hide the legend when it has zero entries instead of rendering the empty state (`src/pitch/legend/Legend.tsx:82`).
5. **WARNING — Probe hint in monospace reads as a terminal message** (`src/routes/dev-pitch/ConverterProbe.tsx:113-116`). Keep `font-mono tabular-nums` only for the numeric result; render the idle hint "Type an x and a y to see the point in metres." in body font (`text-body text-ink-muted`).
6. **WARNING — Redundant legend labels "Team A player – Team A"** in fixture fx-pitch-tools (768 touch-the-striker). Fix the label builder so a team with no club name renders "Team A player" only (drop the "– {team}" suffix when it equals the generic name).
7. **WARNING — 1440 lesson layout leaves a tall dead reading column** under Notation on the probe step (about 500 px empty above Back/Screen 6 of 8), and on step 1 the CTA sits far below the body. Consider pinning nav directly after the legend (reading-column flow) instead of aligning it to the visual's bottom.
8. **INFO — Two-letter initials ("RB", "CB", "LS") are cramped in about 16 px discs** at 768 and 1440 — Phase 4 fix 1 still only partly visible. Verify `PlayerGlyph` fit logic applies to initials, not only position codes.
9. **INFO — Narrow phone layout repeats the lesson title (Display, 2 lines at 375) above every step**, pushing the task below the fold on question screens (`375-light-step-touch-the-order.png`: interaction starts at y≈500). Consider shrinking the title to the H2 step after screen 1 at <768 px.
10. **INFO (ADR 0012, applies from Phase 6)** — fixture visuals are plain diagrams with no Inkworks hand-drawn layer; expected at this stage.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Strong: "The first lesson is on its way", "Browse the tracks", "Continue to See it", "Check order", "Put the first four City actions in the order they happened", sourced caption with licence (Pappalardo et al. 2019, CC-BY-4.0). No Submit/OK/Click here.
- Good fallback: invalid `?step=3` shows "No screen called “3” in this lesson, so it opens at the start."
- WARNING: "Team A player – Team A" (fix 6); "Enter provider coordinates to convert" is jargon in monospace (fix 5).
- INFO: fixture build `/tracks` shows "No track has a lesson in this build yet" directly above a list of fixture lessons (`src/routes/tracks/TracksPage.tsx:45`); correct by spec (fixtures are not tracks) but reads contradictory; append "(test fixtures below are not lessons)" only in the fixtures build.
- taste-copy warn `copy-stat-strip` on fx-a-goal-in-ten-actions.

### Pillar 2: Visuals (2/4)
- Clear focal points: home H1 + single CTA, lesson visual in centre column, accent CTA.
- WARNING: legend swatch "7" vs scene initials (fix 2).
- WARNING: empty board + empty Notation panel on Do-it probe (fix 4).
- INFO: initials cramped in discs (fix 8). Home at 1440 is a small top-left block on a large empty page; acceptable for a pre-launch state but feels unfinished.
- Icon-only theme toggle and menu button have accessible names (control-names check passes).

### Pillar 3: Color (3/4)
- Accent appears only on primary CTA, current rail step, progress segment and team A discs; team B ring orange; zone yellow. Colour-blind captures (deuteranopia, achromatopsia) keep team A/B distinguishable by fill vs ring.
- token-colours, no-hex-in-source, text-contrast pass on all routes at rest.
- WARNING: hover contrast 4.2:1 (fix 3, deferred item).

### Pillar 4: Typography (3/4)
- Display (lesson title), H2 (step heading), body, label steps match spec; local fonts (font-local pass).
- WARNING: monospace learner copy in probe (fix 5).
- INFO: Display title repeated every step on 375 (fix 9).

### Pillar 5: Spacing (2/4)
- BLOCKER (gate): `/tracks` tap-size FAIL, rows 1 px apart (fix 1). Shipped-chapter lists will inherit it.
- WARNING: 1440 reading column dead space (fix 7).
- No arbitrary-value offenders flagged; 768 legend 2-column grid aligns its rows unevenly (Team B entry wraps to 3 lines while Team A uses 2), minor.

### Pillar 6: Experience Design (3/4)
- Present: unknown-route not-found, unknown-lesson page, invalid-step fallback, step rail with done ticks, "Screen N of M", Back, reorder by up/down buttons with disabled ends, "Text version" toggle, keyboard nudge note on drag.
- Walker deep-link/focus races fixed (3957b17).
- WARNING: probe starts blank (fix 4); hover contrast (fix 3).

Registry audit: no third-party registries in UI-SPEC; skipped.

---

## Files Audited
- src/routes/tracks/TracksPage.tsx, src/ui/shell/ListRow.tsx, src/ui/Button.tsx
- src/pitch/legend/Legend.tsx, src/pitch/legend/glyphIds.ts, src/pitch/glyphs/registry.ts
- src/routes/dev-pitch/ConverterProbe.tsx, src/interactions/converter-probe/ConverterProbeInteraction.tsx
- content/_fixtures/fx-a-goal-in-ten-actions/lesson.json, content/_fixtures/fx-pitch-tools/lesson.json
- test-results/review/*/report.md and PNGs (root, tracks, tracks-t01-the-game, tracks-t01-the-game-part-a, whats-new, no-such-page, learn-no-such-lesson, learn-fx-a-goal-in-ten-actions, learn-fx-pitch-tools)
