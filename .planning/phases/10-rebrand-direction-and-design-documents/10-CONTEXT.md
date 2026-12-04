# Phase 10: Rebrand — direction and design documents — Context

**Gathered:** 2026-12-04 (unattended overnight run; discuss answers decided by Claude from research, logged here and in the phase ADR for the learner to review; the learner keeps the final say on the direction)
**Status:** Ready for planning

## Phase boundary

Choose a new visual direction by building real screens, then write the four binding documents: `docs/REBRAND.md`, `docs/BRAND.md`, `docs/DESIGN.md` (rewritten in place; it is the token generator's input) and `docs/STYLE.md`, plus the rule in `.claude/CLAUDE.md` that binds future agents, and machine checks. Re-skinning the app (tokens, primitives, pitch, screens, motion) is Phases 11–12; this phase changes only `/dev/directions`, the documents, the ADR and the guards.

## Why (evidence)

The learner calls the current "Floodlit" look (ADR 0010: mint #6FD0AE on slate #0E151D) "AI slop". A review confirmed: dashboard palette, text-only home, tracks as a plain list, stock component shapes, fade-only motion, display type capped at 36 px, grey-on-grey pitch, numbers written as sentences. The learner learns from shapes and motion and asked for: a lifted (not pure black) dark theme; orange, blue and white; an "architecture outline" art style (line drawings, pixel and dither shapes, geometric forms); purposeful motion; phone-friendly layout.

## Decisions

- **D-01 Lead skills.** `design-taste-frontend` (tasteskill v2, installed in `.claude/skills/`) leads; `frontend-design` breaks ties; `web-design-guidelines` reviews. No other opinionated skill rewrites the design.
- **D-02 "Ink work".** Means the repo's Inkworks method (`Moh4696/inkworks-skill`, MIT, adopted in ADRs 0012 and 0021; all skills.sh audits pass). `navedux/skills` `linework` (6 installs, Socket warning) is not adopted; its stroke-weight bands and palette/motion lint ideas are borrowed into STYLE.md. Evidence: rebrand pre-research (overnight scratch notes).
- **D-03 References.** Eight of nine reference sites studied at 1440 and 390 px (cryptowl.io serves a CAPTCHA; not bypassed). Shared rules: one drawing system per site; figures built from data marks; monochrome field with one or two signal colours; monospace micro-labels as coordinates; visible structure (hairline frames, rules, dot grids); radii 2–6 px, 1 px borders, no glass or soft shadows; motion driven by scroll or state, reversible, one easing; diagrams redrawn for phone; tinted grounds. Faults to refuse: multi-second loaders, 9–13 px text, marquees, floating chat bubbles, typewriter heroes.
- **D-04 Palette (validated draft, "Touchline Blueprint").** Dark: page #101318, panel #20252E, raised #2A303B, overlay #343B48, well #0B0E12, hairline #2C323D, control border #8591A4, ink #F3EFE7, second #CFCAC0, muted #ADA89E, accent orange #FF7A2E (hover #FF9554, accent ink #101318), blue #4C9BFF (hi #7DB6FF), success #5BD7C0, danger #FF6B86, warning #E8C468. Pitch surface #121A26, lines #5C7FAE, run-off #0B0E12. Light: page #F4F1EA, panel #E1DBCD, raised #FFFFFF, ink #161A21, second #38404C, muted #4F5662, control border #6F7785, accent #B8480F (hover #963A0A, ink #FFFFFF), blue #1A58BE, success #0B6B4C (lift chroma if used as a gated mark), danger #B3261E, warning #6B5000, pitch #E6ECF4 / lines #5A74A0. Every pair was checked with the repo's own contrast, tone-step, mark-band and colour-blind functions; the real gate (`npm run palette`) is the final proof.
- **D-05 Pitch identity.** Team A = filled blue disc (#4696F9, band-safe), Team B = chalk ring (unfilled, chalk stroke), the ball is the only orange on the pitch ("follow the orange"). Teams differ by fill and luminance, not hue alone. This amends DESIGN.md §3.1 "accent never on the pitch": the ball is the live thing; the phase ADR records it.
- **D-06 Type.** Geist Pixel (`@fontsource-variable/geist-pixel` 5.3.1, OFL) for wordmark, scorelines and big numerals only, via a new `pixel` font key; Mona Sans for headings and body, body 17–18 px; Geist Mono for coordinate labels. Display scale reaches 72–96 px on wide screens. Fonts stay self-hosted (CSP `'self'`); total stays under the 200 KB font budget (measured 147.7 KB).
- **D-07 Motion.** Tokens 80/160/280/420/640/1000 ms; ease-out `cubic-bezier(0.16,1,0.3,1)`, snap `cubic-bezier(0.625,0.05,0,1)`. Scroll is a scrubber inside pinned figures (extends the Inkworks driver-value idea, replaces the old ban on scroll motion). No loaders, bounce, parallax or marquees. Reduced motion renders everything fully drawn (0 ms). `motion` `useScroll` + the existing playback clock; GSAP not added.
- **D-08 Choosing overnight.** Three directions are built as real screens (home, a lesson step with the pitch, the tracks map) under `/dev/directions`, screenshotted at 375/768/1440, scored by the builder against the rubric below and by an independent reviewer that did not build them. The winner is built on; the others stay on `/dev/directions` and in `docs/OVERNIGHT_LOG.md` so the learner can switch cheaply (every value is a token).

## Rubric (1–5 each, 50 max)

1. Teaches before words: the screen's main idea reads from shapes before any sentence.
2. Follow the orange: exactly one live signal per view; blue only structure/information.
3. One drawing system, used for every graphic.
4. Distinctive: not a dashboard template; would not be mistaken for AI output.
5. Phone (375 px): layout redrawn, not shrunk; 44 px targets; thumb zone.
6. Legibility: body ≥ 17 px, WCAG AA everywhere, numbers as glyphs.
7. Purposeful motion potential (state/scroll-driven, reversible).
8. Brand fit: lifted dark, orange/blue/chalk, architecture outline.
9. Data as marks: counts visible as marks, not sentences.
10. Cost and risk: fits tokens, the 220 KB shell budget and existing primitives.
