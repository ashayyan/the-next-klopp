---
phase: 11-re-skin-tokens-primitives-and-pitch
plan: "01"
status: complete
completed: 2026-12-04
subsystem: design
tags: [rebrand, tokens, palette-gate, primitives, pitch, motion, gallery]
requirements: [RB-06, RB-07, RB-08]
requires: [ADR 0032 Section pick, Phase 10 DESIGN/STYLE/BRAND/REBRAND]
provides: [live Section tokens, team-B ring gate rules, motion tokens and duration guard, Section primitive kit, Section Pitch Standard, gallery entries for every registered interaction]
affects: [Phase 12 screens and motion, Phase 13 phone and touch, every @visual baseline]
tech-stack:
  added: []
  patterns:
    - "token document declares how team B is drawn (meta.teamB) and the gate switches rule sets on it"
    - "motion durations only from tokens; src/ui/motion.ts reads them for WAAPI code; a guard test scans src/"
    - "gallery draws registered interactions through the real InteractionSlot with lesson sample props"
key-files:
  created:
    - src/ui/motion.ts
    - src/styles/motion.test.ts
    - src/ui/shell/wordmark.ts
    - src/pitch/PitchReadout.tsx
    - src/pitch/section.test.tsx
    - src/routes/dev-gallery/demos/interactions.tsx
  modified:
    - docs/DESIGN.md
    - docs/decisions/0032-section-direction.md
    - scripts/design/tokens-schema.ts
    - scripts/design/tokens.ts
    - scripts/design/check-palette.ts
    - scripts/review/lib.ts
    - scripts/review/browser.ts
    - src/styles/tokens.css
    - src/index.css
    - src/ui/* (Button, Segmented, Switch, Checkbox, Choice, Menu, Select, Field, Slider, Tooltip, Popover, Dialog, Toast, StatCard, Badge, QuizOption, StepRail, ProgressRing, AppBar, ShellBar)
    - src/pitch/Pitch.tsx, glyphs (PlayerGlyph, MarkGlyphs, AnswerGlyphs, registry)
    - src/scene/playback/PlaybackBar.tsx
    - src/interactions/order-sequence/OrderSequence.tsx
    - src/interactions/drag-player/DragPlayer.tsx
    - src/routes/dev-gallery/* (registry, inventory, demos)
    - tests/walker/pitch-size.spec.ts
    - tests/oracles/tap-pitch.ts
key-decisions:
  - "DESIGN.md §3.7 is the Section set verbatim from section.tokens.json; §3.7b became the swap record (D-01)"
  - "Team B gated as a declared ring (meta.teamB) on luminance and fill; no threshold changed; ADR 0032 amended (D-03)"
  - "No orange in the primitive kit except the focus ring (D-09)"
  - "Dot grid on every pitch, measure mode opt-in (D-13)"
  - "Selection popups (select, menu, tooltip) enter over --duration-ui, panels over --duration-panel: a 280 ms list entry broke keyboard picking"
metrics:
  duration: "about 5 h wall clock including three walker runs"
  tasks: 4
  files: 74
actuals:
  tokens: 21000    # chars/4 over the added lines (84,276 chars), generated CSS excluded
  tasks: 4
  commits: 10    # git rev-list --count: 7 phase commits, the origin/main merge and the 2 Phase 10 commits it brought in
plan_head_before: 54516e96a91402c1bb812d59826ce7623cce2027
plan_head_after: 3897363
---

# Phase 11 Plan 01: Re-skin: tokens, primitives and pitch Summary

The Chalk Section tokens are live (DESIGN.md §3.7 = `section.tokens.json`, team B a chalk ring gated on luminance and fill), the whole primitive kit and every registered interaction's chrome are re-skinned with no orange but the focus ring, and the Pitch Standard draws the Section plan (5 m dot grid, measure mode, mono chips and read-out, one orange ball) with every glyph id, legend label and meaning unchanged.

## What was built

**Task 1, tokens (93b41e9).** The parsed tokens block is now the Section set; new required slots `hairline`, `info`, `success`, `warning`, `well`, the `display-xl` Geist Pixel numeral step and the `press` 80, `panel` 280, `scene` 1000 ms durations (with `ui` 160, `draw` 420, `morph` 640, `stagger-line` 80; ease-out `cubic-bezier(0.16, 1, 0.3, 1)` as `--ease-ui`, snap `cubic-bezier(0.625, 0.05, 0, 1)` as `--ease-morph`). `--team-b` is `{color.ink}`; the palette gate checks a declared ring on fill and luminance (ADR 0032 "Amendment: Phase 11"), keeps CVD 8 / normal 15 / mark 3:1 and adds info, success, warning and well contrast rows. Tailwind's transition defaults point at the tokens; `src/ui/motion.ts` reads tokens for dnd-kit's WAAPI slide (its `160` and literal `cubic-bezier` are gone); `src/styles/motion.test.ts` fails on any ms/s or `cubic-bezier(` literal in motion code outside the generated token files. Geist Pixel (`@fontsource-variable/geist-pixel@5.3.1`, OFL-1.1, read from the package's `metadata.json` and `LICENSE`, already copied by `scripts/design/copy-fonts.ts` with its licence entry in Phase 10) is now a system font under the `pixel` key: fonts total 147,692 B of the 200 KB budget. `banned-eyebrow` passes mono capitals inside `svg`, `figure` or `[data-title-block]`.

**Task 2, primitives and gallery (aef98d2).** Primary button chalk fill with page text and a 2 px chalk border, inverting to an outline on hover; secondary a 2 px outline; press scale 0.97 over `--duration-press`. Segmented, switch, checkbox, radio, menu check, quiz marker, slider, step rail, progress ring and the playback button use chalk fill or outline. Mono labels (field, select, slider, step rail, badges, stat labels); Geist Pixel stat figures, days count and wordmark; inputs in the well; overlays radius 6 px, raised plus 1 px edge, no shadow. The gallery gained 13 entries `interaction-<id>`, one per registered interaction, drawn through the lesson runtime's `InteractionSlot` with the first lesson that uses it, and the motion page shows all seven durations.

**Task 3, Pitch Standard (92f9251).** `Pitch` draws a 5 m dot grid on the bottom layer (`grid={false}` hides it) and, in measure mode (`measure`), length and width dimension lines in metres in a widened run-off with mono labels reading along their lines and ticks at 16.5 m, halfway and L − 16.5 m. `PitchReadout` is the raised mono coordinate panel (name, from, moved, polite live region). Team B is an unfilled 2 px chalk ring; chips, callouts and dimensions are Geist Mono; the legend's drawing words follow the drawing ("Unfilled chalk ring", "Small orange circle … the only orange on the pitch") while every id, label and meaning stays.

**Task 4, gates and fixes (3237c85, b03b3ea, 3897363).** Review screenshots found the 768 px bar crowded (wordmark 24 px to 1023 px, the dev-only badge from 1280 px) and a two-digit sequence badge overflowing in mono (kept sans). The walker found: secondary 44 px next to the 48 px primary broke the keyboard-order and session-row checks (secondary now 48 px), danger text on the raised dialog at 4.21:1 (destructive button now a danger fill), and the 280 ms list entry plus the taller lists breaking the tap-pitch keyboard pick (selection popups back on `--duration-ui`; the oracle now waits for the previous list to close, the fix the 08-29 deferred item prescribed). `origin/main` (3e56d54) was merged in before the final gates (be6904e).

## Design sections followed

DESIGN.md §1 (Don't list, eyebrow row), §3.1 (roles, reserved orange, never orange, team identity by fill and luminance), §3.2 (families, numeral step, display at 40/64 px), §3.4 (radii 2/4/6, tone elevation, overlays), §3.5 (icons on chalk), §3.6 (seven durations, two easings, opacity and transform only), §3.7 and §3.7b (tokens, swap record, gate amendment), §4 (drawing the pitch in Section, glyph registry, sizing, legend, placement), §5 "How the primitives look in Section"; STYLE.md §3 (stroke bands, dot grid), §4 (colour in a figure), §5 (UI motion), §7 (mono coordinates, numbers as glyphs), §9 (screenshots at 375/768/1440); BRAND.md §4 (wordmark), §6 item 4 (discs, ring, ball).

## Gate output (HEAD 3897363)

```
## tsc
tsc: 0 errors
## tokens:check
tokens ok: 4 file(s)
## palette
PASS section dark: teams 30.1 protan / 33.8, categorical 9.6 / 23.1, diverging 29.3
PASS section light: teams 30.5 deutan / 31.1, categorical 9.7 / 24.3, diverging 26
PASS blueprint dark: teams 29.3 protan / 33.8, categorical 9.6 / 23.1, diverging 29.3
PASS blueprint light: teams 26 protan / 31.8, categorical 9.7 / 24.3, diverging 26
PASS dither dark: teams 29.3 protan / 33.8, categorical 9.6 / 23.1, diverging 29.3
PASS dither light: teams 26 protan / 31.8, categorical 9.7 / 24.3, diverging 26
## fonts
fonts ok
## validate-content
validate-content: 13 lessons checked, no problems.
## build:vercel
dist/assets/index-D6NIgoN8.css    71.83 kB │ gzip:  13.87 kB
dist/assets/index-d4MIICOV.js    526.94 kB │ gzip: 169.81 kB   (shell budget 220 KB gzip)
bundle ok: 178 files
## coverage ship
coverage: 1502 rows · shipped 371 · in progress 0 · planned 1131 · waived 0 · level ship · phase 11
coverage: ok
```

- `npx vitest run` (full): 4004 passed, 11 skipped, 3 failed on the known 5 s load timeouts (`scripts/guard.test.ts`, `src/routes.test.ts`, `scripts/content/verify-content.test.ts`); alone: 3 files, 130 of 130 passed.
- Walker (`playwright.walker.config.ts` tests on a private copy at port 4175 with `reuseExistingServer: false`, so the server was this worktree's `dist-walker`; other worktrees serve on 4174): **430 passed (14.2 min)**, including axe, keyboard passes at 375/768/1440, reduced motion and the perf spec (shell 220 KB and lesson routes 300 KB budgets). An earlier `npm run e2e` on the shared 4174 config gave 428 passed / 2 known flakes; it may have reused another worktree's server, so the private run is the evidence.
- `node scripts/coverage/check.ts --level ship`: ok; RB-06, RB-07, RB-08 set `complete` and `npm run coverage:write` run.

## Visual baselines

Not generated locally (Linux-only, CI). Every `@visual` baseline is now stale (all tokens changed) and 13 gallery entries and two pitch states are new: they **must be regenerated by the `update-snapshots` workflow**, which the orchestrator dispatches.

## Deviations from Plan

### Auto-fixed Issues

1. **[Rule 1 - Bug] Secondary button height broke tab order and row alignment.** Found in task 4 (walker keyboard pass at 768 px, session row check). Secondary made 48 px like the primary. Commit b03b3ea.
2. **[Rule 1 - Bug] Danger text on the raised dialog at 4.21:1.** Found by axe in task 4. Destructive button is a danger fill. Commit b03b3ea.
3. **[Rule 1 - Bug] Keyboard Select pick landed on the neighbouring option.** Selection popups enter over `--duration-ui` (DESIGN.md §3.6 assigns panels, not lists, to `--duration-panel`); the oracle waits for the previous list to close. Commits b03b3ea, 3897363.
4. **[Rule 3 - Blocking] pitch-size spec could not reach the grown handle below the fold.** Scrolls it into view; assertion unchanged. Commit b03b3ea.
5. **[Rule 1 - Bug] 768 px app bar crowding and the two-digit badge.** Commit 3237c85.

### Scope notes

- Geist Pixel files and licence were already in place from Phase 10; this phase moved the font into the system set (no new font file).
- The gallery did not hold the registered interactions before; RB-07 needed them, so 13 entries were added (D-12).
- The progress ring keeps its ring with a mono percent; one square per unit belongs to the Phase 12 redraw of home and tracks.

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model; the gallery's lesson JSON imports are dev-only and checked absent from `dist/`.

## Housekeeping for the orchestrator

A throwaway worktree of `origin/main` used to compare flake rates sits at the scratch path `…\scratchpad\mainwt` with a `node_modules` directory junction to this worktree's `node_modules`. Remove the junction first (`rmdir` on the junction, which does not touch the target), then `git worktree remove`; removing the worktree with the junction in place could follow it.

## Self-Check: PASSED

Created files present (6 of 6); commits 93b41e9, aef98d2, 92f9251, 3237c85, b03b3ea and 3897363 are ancestors of HEAD.
