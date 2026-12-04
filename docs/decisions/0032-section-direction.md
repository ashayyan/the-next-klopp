# 0032. Visual direction: Chalk Section, picked over Touchline Blueprint and Floodlight Dither

Date: 2026-12-04

## Status

Accepted

Supersedes [ADR 0010](0010-visual-direction.md) (Floodlit). Picked by Claude during the unattended overnight run of Phase 10, from a builder score and an independent review; the learner may switch direction by asking (see Decision).

## Context

- The learner called the Floodlit look of ADR 0010 (mint `#6FD0AE` on slate `#0E151D`) "AI slop". A Phase 10 review agreed and listed the causes: a dashboard palette, a text-only home, tracks as a plain list, stock component shapes, fade-only motion, display type capped at 36 px, a grey-on-grey pitch and numbers written as sentences. The full case, with file references, is in [`docs/REBRAND.md`](../REBRAND.md) section 1.
- The learner asked for a lifted dark theme (not pure black); orange, blue and white; an "architecture outline" art style (line drawings, pixel and dither shapes, geometric forms); purposeful motion; and a phone-first layout. The learner learns from shapes and motion.
- **"Ink work" means Inkworks.** The learner's phrase points to the Inkworks skill (`Moh4696/inkworks-skill`, MIT) that the repo already follows as a method (ADR 0012) and as one ink-line layer (ADR 0021, `src/inkworks/InkTrace.tsx`). It is not a separate line-art skill. `navedux/skills` `linework` (6 installs, a Socket audit warning, an isometric hero-illustration generator) was read and not adopted; its stroke-weight bands and its palette and motion lint ideas are borrowed into `docs/STYLE.md`.
- Nine reference sites were chosen. Eight were studied at 1440 and 390 px; cryptowl.io served a CAPTCHA and was not bypassed. What each taught is in `docs/REBRAND.md` section 2.
- Phase 10 decision D-08 (10-CONTEXT) required the directions to be built as real screens, not mood boards: home, one lesson step with the pitch, and the tracks map, under `/dev/directions/<id>/{home,lesson,tracks}`, in commits `5ec737d` (token sets, Geist Pixel) and `bf10b47` (screens). Each was captured full page at 375 (plus a 375 by 812 first fold), 768 and 1440 px in the dark theme: 36 screenshots.
- Rubric (10-CONTEXT): ten criteria scored 1 to 5, 50 maximum. 1 teaches before words; 2 follow the orange (one live signal per view); 3 one drawing system; 4 distinctive; 5 phone at 375 redrawn, 44 px targets, thumb zone; 6 legibility (body 17 px or more, WCAG AA, numbers as glyphs); 7 purposeful motion potential; 8 brand fit; 9 data as marks; 10 cost and risk.
- Two scorers. The builder scored first and knew its own work, so its numbers are biased. A second agent that did not build the screens and did not read the builder's scores reviewed all 36 PNGs and a read-only skim of the code.

## Decision

Picked: `section`

| # | Criterion | Blueprint (builder) | Blueprint (review) | Dither (builder) | Dither (review) | Section (builder) | Section (review) |
|---|-----------|:--:|:--:|:--:|:--:|:--:|:--:|
| 1 | Teaches before words | 4 | 3 | 4 | 4 | 5 | 4 |
| 2 | Follow the orange | 5 | 3 | 4 | 3 | 5 | 4 |
| 3 | One drawing system | 5 | 4 | 5 | 4 | 4 | 4 |
| 4 | Distinctive, not a template | 4 | 3 | 5 | 4 | 5 | 5 |
| 5 | Phone at 375 redrawn | 4 | 3 | 4 | 3 | 4 | 3 |
| 6 | Legibility | 4 | 3 | 3 | 3 | 4 | 4 |
| 7 | Purposeful motion potential | 4 | 3 | 4 | 4 | 5 | 5 |
| 8 | Brand fit | 5 | 4 | 4 | 3 | 5 | 5 |
| 9 | Data as marks | 4 | 3 | 5 | 5 | 4 | 3 |
| 10 | Cost and risk | 5 | 4 | 3 | 2 | 4 | 4 |
| | **Total (of 50)** | **44** | **33** | **41** | **35** | **45** | **41** |

Chalk Section is first on both scorecards. It is the only direction where the drawing itself teaches: the club is a building you climb floor by floor, and a section cut through the team shows its depth as a picture (`CITY DEPTH 42.3 m`). It fits the brief best: a lifted blue-tinted ground, outline architecture, pixel numerals, one orange. The reviewer rated its motion the most explanatory (section bars slide as Stones steps up, the depth span re-measures, windows light up as you climb).

Taken into Section from the other two (the review's borrow list, binding for Phases 11 to 13):

- From Dither: one square per micro-lesson inside each room on the tracks map and as the window fill on home (data as marks); the lesson at 375 opens on an upright (portrait) pitch before the paragraph; large pixel numerals for a lesson result ("23 m", "3-2-4-1"); space-control dither as one Canvas layer, only where a lesson is about space.
- From Blueprint: metre dimension lines on the pitch (105.0 and 68.0, ticks at 16.5, 52.5 and 88.5); the legend row (done, to come, you are here); the coordinate read-out panel (STONES, FROM, MOVED); a small source title block.
- Fixes to the three Section defects the review named: exactly one orange per view (the current window or room, not a separate corner dot); show the learner's own zone first on phone; a visible done stroke or squares instead of a faint underline.

Recorded with the pick:

1. **The ball is the only orange on the pitch.** This amends DESIGN.md's Floodlit rule "accent never on the pitch". Team A is a filled blue disc, team B is an unfilled chalk ring, the ball is orange: "follow the orange". Teams differ by fill and luminance, not by hue alone.
2. **Band-safe marks.** Team A and categorical slot 1 are `#4594F7` (not the drafted `#4696F9`, which sits at OKLCH L 0.671, just over the dark mark band of 0.67). Team B and categorical slot 2 are `#EA6610` for the same reason. No gate threshold was loosened.
3. **The team-B token is a placeholder.** `--team-b` stays a band-safe orange only so the current palette gate passes; Section never draws it. Phase 11 retargets team B to chalk and amends the gate's team-B checks to luminance and fill, in its own decision record.
4. **Fonts.** An optional `pixel` font key joins the token schema. Geist Pixel 5.3.1 (OFL-1.1, 26,440 B, self-hosted) is for the wordmark, scorelines and big numerals only, with the Grid variant (`ELSH` 40) set in hand-written CSS. Mona Sans stays for headings and body, Geist Mono for coordinate labels. Fonts total 147,692 B, under the 200 KB budget.
5. **Motion.** Duration tokens 80, 160, 280, 420, 640 and 1000 ms; ease-out `cubic-bezier(0.16, 1, 0.3, 1)` and snap `cubic-bezier(0.625, 0.05, 0, 1)`. Scroll may scrub a pinned figure (an extension of the Inkworks driver value), which replaces the Floodlit ban on scroll motion. Reveals that fire on scroll stay banned. Reduced motion keeps 0 ms and draws everything in its end state.
6. **Tokens land in Phase 11.** DESIGN.md is rewritten now; its parsed `tokens` block keeps the Floodlit values so shipped screens and visual baselines do not move. The Section values sit in DESIGN.md section 3.7b and in `src/routes/dev-directions/tokens/section.tokens.json`. Phase 11 swaps them, regenerates `src/styles/tokens.css` and refreshes the baselines in one change.
7. **Zones.** Grouping the 47 tracks into six zones (the floors of the building) is a design decision. Track titles and counts come from `docs/coverage/atoms.json`; the 14 done micro-lessons on the screens are a sample.

The learner can switch. Every value is a token, so another direction costs a token-set swap plus the drawing components. Blueprint and Dither stay on `/dev/directions` with their token files, and Floodlit stays at `/dev/directions/floodlit/{tactics,data}` until Phase 11.

picked by Claude under learner delegation; the learner may override by asking

Reversibility: reversible until Phase 11 regenerates the system tokens; costly after Phase 12 redraws the screens (switching then means redrawing the home, tracks and lesson figures).

## Consequences

- `docs/REBRAND.md`, `docs/BRAND.md`, `docs/DESIGN.md` and `docs/STYLE.md` are binding for every visual change. `.claude/CLAUDE.md` requires a pull request that changes `src/ui/`, `src/styles/`, `src/pitch/`, `src/inkworks/` or a `lesson.mdx` to cite the section it follows; `scripts/design/check-pr-design-cite.ts` checks it in the `design-cite` CI job.
- ADR 0012 (Inkworks method) stays in force; its "drawn in the floodlit look" now reads "drawn in the Chalk Section look". The Inkworks paper look is still not adopted.
- Phase 11 must: swap the tokens block, add the token slots Section needs (hairline, information blue, success, warning, well, overlay), retarget team B to chalk with a gate amendment, adjust the `banned-eyebrow` check so mono coordinate labels inside drawings pass, and refresh the `@visual` baselines.
- Phase 12 redraws home, tracks and the lesson figures; Phase 13 owns phone and touch (portrait pitch, thumb zone, safe areas).

### Amendment: Phase 11 (2026-12-04)

Phase 11 did the swap the consequences above ask for. Recorded here so the gate change has its decision:

- **Tokens.** The DESIGN.md §3.7 block is now the Section set, verbatim from `src/routes/dev-directions/tokens/section.tokens.json`, with the slots §3.7b lists added as required schema keys (`hairline`, `info`, `success`, `warning`, `well`, the `display-xl` numeral step and the `press`, `panel` and `scene` durations). `src/styles/tokens.css` is regenerated from it.
- **Team B is a chalk ring.** `--team-b` is the alias `{color.ink}` in both themes. The token document says how team B is drawn (`meta.teamB`: `disc` by default, `ring` for Section).
- **The gate's team-B rules for a ring.** Point 3 of the Decision said the team-B checks move to luminance and fill. For a `ring` set, `scripts/design/check-palette.ts` keeps every team A check (lightness band, chroma, 3:1 on the pitch surface) and the team A to team B distances at the unchanged thresholds (colour-blind ΔE 8, normal ΔE 15), keeps the `team B / surface` 3:1 row (13.8:1 dark, 14.7:1 light), and adds two checks: the ring is unfilled (`--team-b-fill` equals `--pitch-surface`) and a team A disc against the ring's inside is 3:1 or more (5.1:1 dark, 5.6:1 light). It drops only the lightness band and chroma checks for team B, which test a hue a chalk ring does not have. No threshold changed; Blueprint and Dither stay `disc` sets under the old rules. Tests: `scripts/design/check-palette.test.ts` ("team B as a chalk ring").
- **New gate rows.** Information text on page, panel and raised, success and warning text on the page, and ink on the well, each at 4.5:1.
- **The eyebrow check** (`banned-eyebrow`) passes uppercase tracked text set in Geist Mono inside an `svg`, a `figure` or a `[data-title-block]`: drawing annotation, as DESIGN.md §1 says.
- **Baselines.** The `@visual` baselines are regenerated by the `update-snapshots` workflow on Linux after this change, never locally.
- The 2:1 isometric building is custom geometry with its own tests; one exists, and no other isometric view is added without a reason recorded in STYLE.md.

## Alternatives

- **Touchline Blueprint (builder 44, review 33).** A drawing sheet with grid references and a title block, a plan of rooms for the route. Strong drafting language and cheap to build. Rejected: the reviewer saw a known "architect" trope, a generic treemap on tracks, taps about 20 px tall on home at 375, and colliding coordinate labels. Its dimension lines, legend row and read-out panel are borrowed.
- **Floodlight Dither (builder 41, review 35).** Every micro-lesson as a pixel cell, a Bayer 4 by 4 dither "floodlight" round the next cell, a 188 px pixel numeral. Best "data as marks" and the strongest teaching moment on the lesson (space as dither). Rejected: the orange cell is about 4 px and lost at 768 and 1440, thousands of SVG rects per render are the highest performance risk, tracks show codes without names, and it fits "architecture outline" least. One square per micro-lesson and a single Canvas dither layer are borrowed.
- **Keep Floodlit (ADR 0010).** Rejected by the learner's own verdict ("AI slop") and by the Phase 10 review.
- **Adopt the Inkworks look** (white grid paper, Instrument Serif, its hues). Rejected again, as in ADR 0012: it is a light paper look, the learner asked for a lifted dark one.
- **Adopt `navedux/skills` `linework`.** Rejected: an isometric hero-illustration generator for software pages, 6 installs and a Socket warning; ideas only.

Sources: `.planning/phases/10-rebrand-direction-and-design-documents/10-CONTEXT.md`; the overnight scratch notes (builder scores, independent review, reference study, rebrand pre-research), summarised in `docs/REBRAND.md`; ADR 0010, ADR 0012, ADR 0021; commits `5ec737d` and `bf10b47`.
