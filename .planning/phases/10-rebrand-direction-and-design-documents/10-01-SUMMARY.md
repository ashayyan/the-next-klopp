---
phase: 10-rebrand-direction-and-design-documents
plan: "01"
status: complete
completed: 2026-12-04
subsystem: design
tags: [rebrand, design-system, docs, ci-guard]
requirements: [RB-01, RB-02, RB-03, RB-04, RB-05]
requires: [5ec737d direction token sets, bf10b47 direction screens]
provides: [REBRAND.md, BRAND.md, DESIGN.md (Section), STYLE.md, ADR 0032, design-cite guard]
affects: [Phase 11 tokens swap, Phase 12 screens and motion, Phase 13 phone and touch, every visual PR]
tech-stack:
  added: []
  patterns: ["target tokens in a non-parsed DESIGN.md block tied to the direction file by a test", "PR body checked through env, never interpolated"]
key-files:
  created:
    - docs/REBRAND.md
    - docs/BRAND.md
    - docs/STYLE.md
    - docs/decisions/0032-section-direction.md
    - scripts/design/check-pr-design-cite.ts
    - scripts/design/check-pr-design-cite.test.ts
  modified:
    - docs/DESIGN.md
    - docs/decisions/0010-visual-direction.md
    - docs/decisions/0012-inkworks-method.md
    - .claude/CLAUDE.md
    - .github/workflows/ci.yml
    - scripts/design/design-md.test.ts
    - scripts/design/adr-0010.test.ts
    - scripts/adr.test.ts
    - biome.json
    - docs/coverage/coverage-matrix.json
decisions:
  - "Chalk Section picked (builder 45/50, review 41/50) under learner delegation; ADR 0032 supersedes ADR 0010; the learner may switch"
  - "DESIGN.md §3.7 parsed block keeps Floodlit values until Phase 11; Section values live in §3.7b (json fence, tested against section.tokens.json)"
  - "The ball is the only orange on the pitch; primary buttons are chalk, never orange; one orange per view"
  - "Scroll may scrub a pinned figure (motion useScroll as driver); scroll-fired reveals stay banned; reduced motion stays 0 ms"
  - "Libero voice Kokoro af_heart (bf_emma alternative), a reversible setting"
  - "Generated coverage matrix excluded from biome so the coverage gate and the formatter stop disagreeing"
metrics:
  duration: "about 80 min"
  tasks: 6
  files: 16
actuals:
  tokens: 37800
  tasks: 6
  commits: 8
plan_head_before: bf10b47ccd994cfe0d5486da72a86911dd22988c
plan_head_after: 92e5451
---

# Phase 10 Plan 01: design documents for the Chalk Section rebrand Summary

Chalk Section became the binding look: four documents (REBRAND, BRAND, DESIGN rewritten in place, STYLE), ADR 0032 superseding ADR 0010, a CLAUDE.md rule and a `design-cite` CI guard, with every live token left untouched for Phase 11.

## What was built

- **`docs/REBRAND.md`** (RB-01, RB-02): eight Floodlit faults each tied to a file (`src/styles/tokens.css`, `src/routes/home.tsx`, `src/routes/tracks/TracksPage.tsx`, `src/ui/Button.tsx` …), what must survive (Pitch Standard meaning, accessibility, anti-slop rules, budgets), a seven-point success test, the nine references and what each taught (cryptowl.io blocked by a CAPTCHA, not bypassed), the three directions with both scorecards, the 36 screenshot names, the reviewer's defects, the pick and the rejected options.
- **`docs/BRAND.md`** (RB-03): name use and no endorsement, the "drawing set at night" concept and "follow the orange", voice and tone (no guilt, hype or streaks), Geist Pixel wordmark and the one-floor isometric mark, Libero (behaviour rules, chalk and pixel figure, six-state machine, 15 Oculus visemes folded to six mouth shapes, Kokoro `af_heart` with `bf_emma` as the reversible British alternative), illustration principles, the never list.
- **`docs/DESIGN.md`** (RB-04): sections 1 to 8 rewritten for Section (colour roles with names, the orange reserved list, blue as structure, team B as a chalk ring, ball the only orange on the pitch; type to 96 px with the pixel numeral step; spacing, grids, radii; D-07 motion with scroll scrubbing; the pitch drawn as a plan with dimension lines, section line and section view, upright on phone; primitives restyled; templates with home and tracks; one mark = one unit; screenshot and citation rules; the 220 KB shell budget unchanged). The parsed §3.7 block is byte-identical; §3.7b holds `section.tokens.json` verbatim, its palette table and the Phase 11 slot table. All 50 catalogue entries, glyph tables and check rows kept.
- **`docs/STYLE.md`** (RB-05): figure procedure, five projections with the 2:1 iso maths, stroke bands 1/1.5/2/3 px non-scaling, 4 px pixel cell, hatching, 5 m dot grid, one Canvas dither field, colour in figures, motion sequences (driver value, `useScroll` scrubbing, reversible, reduced motion fully drawn), responsive and touch (44 px, thumb zone, safe areas, redraw not shrink), mono coordinate labels and pixel numerals, copy and microcopy rules, review checklist with 375/768/1440 screenshots.
- **ADR 0032** supersedes 0010 (pick, both scorecards, borrow list, ball-only-orange amendment, band-safe marks, team-B placeholder, pixel font key, motion, tokens land in Phase 11, "ink work" = Inkworks, learner can switch). ADR 0010 status "Superseded by 0032"; ADR 0012 notes the look change.
- **`.claude/CLAUDE.md`** "Design rules (binding)", outside the generated GSD blocks.
- **Guard** `scripts/design/check-pr-design-cite.ts` + 17 tests; `design-cite` job in `ci.yml` (pull_request only, body via `env: PR_BODY`).

## Screenshot names (36, not committed)

`blueprint-home-375.png`, `blueprint-home-375-fold.png`, `blueprint-home-768.png`, `blueprint-home-1440.png`, `blueprint-lesson-375.png`, `blueprint-lesson-375-fold.png`, `blueprint-lesson-768.png`, `blueprint-lesson-1440.png`, `blueprint-tracks-375.png`, `blueprint-tracks-375-fold.png`, `blueprint-tracks-768.png`, `blueprint-tracks-1440.png`, `dither-home-375.png`, `dither-home-375-fold.png`, `dither-home-768.png`, `dither-home-1440.png`, `dither-lesson-375.png`, `dither-lesson-375-fold.png`, `dither-lesson-768.png`, `dither-lesson-1440.png`, `dither-tracks-375.png`, `dither-tracks-375-fold.png`, `dither-tracks-768.png`, `dither-tracks-1440.png`, `section-home-375.png`, `section-home-375-fold.png`, `section-home-768.png`, `section-home-1440.png`, `section-lesson-375.png`, `section-lesson-375-fold.png`, `section-lesson-768.png`, `section-lesson-1440.png`, `section-tracks-375.png`, `section-tracks-375-fold.png`, `section-tracks-768.png`, `section-tracks-1440.png`

## Gate output

```
$ npx tsc --noEmit
exit 0
$ npx vitest run scripts/design scripts/adr.test.ts src/routes
 Test Files  34 passed (34)
      Tests  660 passed (660)
$ npm run tokens:check
tokens ok: 4 file(s)
$ npm run palette
PASS floodlit dark: teams 24.4 protan / 27.4, categorical 9.1 / 18.6, diverging 12.7
PASS floodlit light: teams 21.9 protan / 31.2, categorical 11 / 18.7, diverging 13.5
PASS blueprint dark: teams 29.3 protan / 33.8, categorical 9.6 / 23.1, diverging 29.3
PASS blueprint light: teams 26 protan / 31.8, categorical 9.7 / 24.3, diverging 26
PASS dither dark: teams 29.3 protan / 33.8, categorical 9.6 / 23.1, diverging 29.3
PASS dither light: teams 26 protan / 31.8, categorical 9.7 / 24.3, diverging 26
PASS section dark: teams 29.3 protan / 33.8, categorical 9.6 / 23.1, diverging 29.3
PASS section light: teams 26 protan / 31.8, categorical 9.7 / 24.3, diverging 26
$ npm run build
✓ built in 868ms            (index chunk 526.89 kB, gzip 169.74 kB; Vite's 500 kB minified warning as before)
$ node scripts/check-bundle.ts
bundle ok: 178 files
$ node scripts/coverage/check.ts
coverage: 1502 rows · shipped 371 · in progress 0 · planned 1131 · waived 0 · level push · phase 10
coverage: ok
$ node scripts/coverage/check.ts --level ship
coverage: 1502 rows · shipped 371 · in progress 0 · planned 1131 · waived 0 · level ship · phase 10
coverage: ok
$ npx vitest run            (full suite, extra)
 Test Files  231 passed (231)
      Tests  3961 passed | 11 skipped (3972)
```

Biome: a no-op inside `.claude/worktrees/…` (the config ignores `.claude`), so the changed TS files were checked from a scratch copy with `vcs.enabled: false`: "Checked 6 files. No fixes applied." after formatting the new test.

## Commits

| Commit | Message |
|--------|---------|
| 8f5e476 | docs(10): ADR 0032 picks Chalk Section and supersedes ADR 0010 |
| 09c232b | docs(10): REBRAND.md, the case for leaving Floodlit and the Section pick |
| b8e597c | docs(10): BRAND.md, identity, voice and the Libero companion |
| 04c0aab | docs(10): rewrite DESIGN.md for Chalk Section with a 3.7b target block |
| e23c0ca | docs(10): STYLE.md, the rulebook for building in the Section look |
| 1d551df | feat(10): design-cite guard for pull requests that change visuals |
| 46186ee | docs(10): bind the design documents in CLAUDE.md |
| 92e5451 | fix(10): keep the generated coverage matrix out of biome formatting |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Coverage gate failed on a clean checkout**
- **Found during:** Task 6
- **Issue:** `node scripts/coverage/check.ts` reported `coverage-matrix.json` stale before any Phase 10 change: biome (lint-staged) had collapsed short arrays that the writer expands, so formatter and gate disagree on every commit that touches the file.
- **Fix:** ran `npm run coverage:write` (formatting-only diff) and added `!!docs/coverage/coverage-matrix.json` to biome's ignore list, like `tokens.css`.
- **Files modified:** `biome.json`, `docs/coverage/coverage-matrix.json`
- **Commit:** 92e5451

**2. [Rule 1 - Bug] Invented example copy in REBRAND.md**
- **Found during:** Task 2 self-review
- **Issue:** the "numbers as sentences" finding quoted a sentence the app does not contain.
- **Fix:** replaced with the real templates from `TracksPage.tsx`, `rowProgress.tsx` and `home.tsx`.
- **Commit:** 09c232b

### Decisions taken unattended (logged in ADR 0032)

- Tests changed with the documents: `adr-0010.test.ts` now expects "Superseded by 0032"; `design-md.test.ts` checks section 3 prose hexes against §3.7b (the prose describes the target) and adds five §3.7b tests; `adr.test.ts` requires ADR 0032 keywords.
- Section-specific rules that contradict Floodlit DESIGN.md were resolved in favour of Section and recorded: orange on the pitch (ball only), primary button chalk not orange, scroll scrubbing allowed in pinned figures, mono coordinate labels exempt from the eyebrow ban (the `banned-eyebrow` check is narrowed in Phase 11).
- `content/**/lesson.mdx` includes `content/_fixtures/**`: the guard follows the brief's pattern literally.
- No Phase 10 rows exist in `docs/coverage/ownership.json`, so no ledger status changed; RB-01..05 checkboxes in REQUIREMENTS.md are left to the orchestrator.

## Known Stubs

None. Phase 11 placeholders are documented as such: the `--team-b` token (orange, never drawn, kept for the gate) and the six missing token slots in DESIGN.md §3.7b.

## Threat Flags

None beyond the plan's threat model (the PR body is read only from env).

## Self-Check: PASSED

- FOUND: docs/REBRAND.md, docs/BRAND.md, docs/STYLE.md, docs/DESIGN.md, docs/decisions/0032-section-direction.md, scripts/design/check-pr-design-cite.ts, scripts/design/check-pr-design-cite.test.ts
- FOUND commits: 8f5e476, 09c232b, b8e597c, 04c0aab, e23c0ca, 1d551df, 46186ee, 92e5451
