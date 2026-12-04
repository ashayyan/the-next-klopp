# Rebrand: from Floodlit to Chalk Section

This document has one job: to record why The Next Klopp changed its look in Phase 10, what was studied, what was built, what won and what was turned down. It is history and evidence. The rules that follow from it live elsewhere: identity in [`BRAND.md`](BRAND.md), the system contract and tokens in [`DESIGN.md`](DESIGN.md), and how to draw and build in [`STYLE.md`](STYLE.md). The decision record is [ADR 0032](decisions/0032-section-direction.md).

## 1. The case for change

The learner looked at the shipped app and called the Floodlit look (ADR 0010) "AI slop". A Phase 10 review of the code and screens agreed, and found eight causes. Each is a fact about a file, not a matter of taste.

| # | What was wrong | Where it lives |
|---|----------------|----------------|
| 1 | A dashboard palette: one mint accent `#6FD0AE` on near-black slate `#0E151D`, the most common dark-dashboard pairing. The review's own anti-slop score for Floodlit in Phase 4 was 2 of 4. | `src/styles/tokens.css` (dark block, `--accent`, `--surface-page`); `docs/decisions/0010-visual-direction.md` |
| 2 | A text-only home: headings, a paragraph and buttons, no drawing of where the learner is or where the path goes. | `src/routes/home.tsx`, `src/routes/home/RecapCard.tsx` |
| 3 | Tracks as a plain list: rows of titles and progress text, so 47 tracks and about 1,180 micro-lessons read as a spreadsheet. | `src/routes/tracks/TracksPage.tsx`, `TrackPage.tsx`, `LessonRow.tsx` |
| 4 | Stock component shapes: rounded filled buttons, bordered boxes and panels that look like any component library default. | `src/ui/Button.tsx`, `src/ui/Surface.tsx` |
| 5 | Fade-only motion: UI transitions were opacity and a 1 px press, and the motion rules banned any scroll-linked figure, so motion never explained anything outside the pitch. | DESIGN.md (Floodlit) section 3.6; `src/ui/Button.tsx` |
| 6 | Display type capped at 36 px at every width, so no screen had a typographic moment and numbers never became objects. | DESIGN.md (Floodlit) section 3.2, `text.display` in the tokens block |
| 7 | A grey-on-grey pitch: surface `#182431`, lines `#71859A`, teams in two mid-tone hues, a white ball. Nothing on the pitch was the one thing to follow. | `src/styles/tokens.css` (`--pitch-*`, `--team-*`) |
| 8 | Numbers written as sentences instead of marks you can count: "Track {n}. {k} lessons ready. {f} finished.", "{s} of {c} cards secure", "screen {i} of {total}. About {m} min left." | `src/routes/tracks/TracksPage.tsx`, `src/routes/tracks/rowProgress.tsx`, `src/routes/home.tsx` |

What the learner asked for instead: a lifted dark theme (not pure black); orange, blue and white; an "architecture outline" art style made of line drawings, pixel and dither shapes and geometric forms; motion with a purpose; and a layout that works on a phone first. The learner learns from shapes and motion, so the drawings have to carry the lesson before the words do.

**"Ink work".** The learner also named "ink work". This is the Inkworks skill (`Moh4696/inkworks-skill`, MIT), which the repo already follows as a method (ADR 0012: one driver value, step and scrub, honest phases, numbered callouts) and as one ink-line layer (ADR 0021, `src/inkworks/InkTrace.tsx`). It is not a separate line-art skill. A search found `navedux/skills` `linework`, an isometric hero-illustration generator with 6 installs and a Socket audit warning; it is not adopted, and only its stroke-weight bands and lint ideas are borrowed into STYLE.md.

## 2. What must survive

A rebrand changes the look. These do not change, and Phases 11 to 13 are judged against them.

- **Pitch Standard meaning.** Every glyph id, its legend label and its meaning in DESIGN.md section 4 stay the same: canonical metres, one view matrix, the legend generated from the scene, team identity by shape as well as colour, event type by line style. Only the drawing values change (fill, stroke, colour token). A learner who learned the notation in Phase 8 reads the new pitch without relearning it.
- **Accessibility.** WCAG 2.2 AA text contrast, 3:1 for marks and controls, 44 by 44 px targets, a visible 2 px focus ring, a keyboard path and a non-visual equivalent for every interaction, reduced motion honoured everywhere, never colour alone. The palette gate (`npm run palette`) keeps its thresholds; no threshold is loosened to make a colour pass.
- **Anti-slop rules.** No gradients, glass, emoji, striped pitches, `transition: all`, default card grids or arrow-suffixed buttons. Each keeps its machine check in `review:screens`.
- **The Lesson Loop and the 60-word step.** Show, then touch, then practise; one idea per step.
- **The budgets.** 220 KB gzip initial route JavaScript, 200 KB of fonts, CLS below 0.1, 60 fps pitch playback.
- **Traceability.** Every football claim on a screen keeps its source.

## 3. The success test

The rebrand is done when all of these hold on the real app (not on `/dev/directions`), checked at 375, 768 and 1440 px:

1. A first-time viewer can say what a screen is about from its drawing alone, before reading a sentence (rubric criterion 1).
2. Each view has exactly one orange thing, and it is the thing to follow (criterion 2).
3. Every graphic on the screen comes from one drawing system: chalk line art in plan, elevation, section or the one isometric view (criterion 3).
4. An independent reviewer that did not build the screens would not take them for a dashboard template or for AI output (criterion 4).
5. On a 375 px phone the figure is redrawn (portrait pitch, stacked building), every target is 44 px or more and the main control sits in the thumb zone (criterion 5).
6. The palette gate, the `review:screens` checks, the lesson walker and the performance budget all pass with no shipped-lesson regression.
7. The learner, looking at the same screens, no longer calls them slop.

## 4. The references

Nine sites were chosen as references. Eight were captured in Chromium at 1440 by 900 and at 390 by 844 (phone, touch, DPR 2), at four scroll stops each. cryptowl.io served a "Security check" CAPTCHA page and was not bypassed, so nothing was learned from it. Ideas only were taken: no code, copy, images or signature effects.

| Site | What it is | What it taught |
|------|-----------|----------------|
| both-sides.the7eye.org.il | Data journalism: 14,877 political actions, one square per event | Count as squares: one mark is one unit, and the phone version re-composes (a centre spine with bars left and right) rather than shrinking. Became "one square per micro-lesson". |
| telemyr.com | Ops and AI studio, a dot-glyph brand | A tactic's idea as a small dot constellation reused as icon, map node and state. Fault to refuse: 9 px chapter labels and baked-in text in autoplay video. |
| consider.digital/story | A one-file essay drawn only in hairlines | Chalk on a lifted dark (`#0E1113`, text `#CFC8BA`), one amber for key numbers, a heavy sans display with spaced mono section numbers, figures that draw in layer by layer as you scroll. Fault: low-contrast leader labels. |
| hydradb.com | A database product with a tabbed graph demo | Geist Pixel display with Geist Mono labels; numbered step badges that advance with a bar; the active path lit orange while everything else dims. Best phone diagram of the set. Faults: pure black ground, chat bubble and marquees over content, 9 to 11 px edge labels. |
| justus-john.com | A freelance developer portfolio | An exploded-layers scene (shape, movement, triggers) with pills naming each layer; burnt orange on paper. Faults: typewriter hero, 12 px demo text. |
| rechroma.com | An OKLCH palette tool | Pixel type for statements, a mono read-out row of live numbers next to the thing you drag. Fault: heavy neumorphic shadows and blank pinned scenes on phone. |
| wc26.bogachev.fr | World Cup 2026 match portraits | Every match one fixed-size glyph with a score line, loser dimmed; big mono-ish numerals; a lifted indigo ground. Faults: lazy 3D that leaves empty grids, dimming by colour alone. |
| primora.xyz | A finance consultancy on a hairline grid | Registration notches and dots at grid intersections as structure; a hot-cool accent pair (coral and violet) that maps onto orange and blue; 1 px outlines and 4 px radii. Fault: blur-in text that stays blurred on fast scroll. |
| cryptowl.io | Blocked by a CAPTCHA | Nothing. Recorded so the gap is visible. |

The shared rules the eight teach, written into DESIGN.md and STYLE.md: one drawing system per site; figures built from data marks; a tinted monochrome ground with one or two signal colours; monospace micro-labels used as coordinates; visible structure from hairline frames, rules and dot grids; radii of 2 to 6 px, 1 px borders, no glass and no soft shadows; motion driven by scroll position or state, reversible, one easing; diagrams redrawn for phone. The faults they teach to refuse: multi-second loaders, 9 to 13 px text, marquees, floating chat bubbles, typewriter heroes, blur-in reveals.

## 5. The three directions

Each direction drew the same three screens from its own token set: home (the learner's route), one lesson step (Manchester City 2022/23, John Stones stepping from centre-back into midfield with the ball) and the tracks map, using real track titles and counts from `docs/coverage/atoms.json`. Routes: `/dev/directions/{blueprint,dither,section}/{home,lesson,tracks}?theme=dark`. Code: `src/routes/dev-directions/rebrand/`, tokens: `src/routes/dev-directions/tokens/`.

The rubric scores ten criteria from 1 to 5 (50 maximum); its wording is in ADR 0032. The builder scored its own work, so its numbers are biased; an independent reviewer that did not build the screens scored them again from the screenshots.

| Direction | Idea | Builder | Review |
|-----------|------|:--:|:--:|
| Touchline Blueprint (`blueprint`) | An A-01 drawing sheet: grid references, a title block, the route as a plan of rooms with dimension lines | 44 | 33 |
| Floodlight Dither (`dither`) | Every micro-lesson a pixel cell; one ordered-dither "floodlight" pool round the next cell; a 188 px pixel numeral | 41 | 35 |
| **Chalk Section (`section`)** | **The club as a building in 2:1 isometric, one floor per zone and one window per track; the lesson as a plan with section line A–A and the team cut open below it** | **45** | **41** |

**Screenshots.** 36 PNGs, full page, dark theme, named `<direction>-<screen>-<width>.png`; `-375-fold` is the first 375 by 812 screen. They were reviewed from the overnight scratch folder and are not committed (images stay out of git; regenerate with `npm run review:screens -- /dev/directions/section/home --widths 375,768,1440 --theme dark`, and the same for each route).

- Blueprint: `blueprint-home-375.png`, `blueprint-home-375-fold.png`, `blueprint-home-768.png`, `blueprint-home-1440.png`, `blueprint-lesson-375.png`, `blueprint-lesson-375-fold.png`, `blueprint-lesson-768.png`, `blueprint-lesson-1440.png`, `blueprint-tracks-375.png`, `blueprint-tracks-375-fold.png`, `blueprint-tracks-768.png`, `blueprint-tracks-1440.png`
- Dither: `dither-home-375.png`, `dither-home-375-fold.png`, `dither-home-768.png`, `dither-home-1440.png`, `dither-lesson-375.png`, `dither-lesson-375-fold.png`, `dither-lesson-768.png`, `dither-lesson-1440.png`, `dither-tracks-375.png`, `dither-tracks-375-fold.png`, `dither-tracks-768.png`, `dither-tracks-1440.png`
- Section: `section-home-375.png`, `section-home-375-fold.png`, `section-home-768.png`, `section-home-1440.png`, `section-lesson-375.png`, `section-lesson-375-fold.png`, `section-lesson-768.png`, `section-lesson-1440.png`, `section-tracks-375.png`, `section-tracks-375-fold.png`, `section-tracks-768.png`, `section-tracks-1440.png`

The defects the reviewer named, three per direction:

- **Blueprint.** `T01T01` label overlap and bay rows about 20 px tall, under the 44 px minimum (`blueprint-home-375.png`). The coordinate read-out `50.0, 41.0` collides with a callout and an opponent ring (`blueprint-lesson-375.png`, `blueprint-lesson-1440.png`). Truncated names and a sticky bar over the legend (`blueprint-tracks-768.png`, `blueprint-tracks-375.png`).
- **Dither.** The orange "next" square is about 4 px and lost in the dither pool (`dither-home-768.png`, `dither-home-1440.png`). Dither dots print over a zone label, and the first fold has no drawing (`dither-home-375.png`, `dither-home-375-fold.png`). Track blocks show codes only, no names (`dither-tracks-1440.png`, `dither-tracks-375.png`).
- **Section.** The lesson pitch at 375 is the desktop plan scaled down, not redrawn upright (`section-lesson-375.png`). The orange splits on home between a corner dot and the current window (`section-home-1440.png`). The learner's own room is on the bottom floor, a full scroll down at 375, and the done underline is nearly invisible (`section-tracks-375.png`, `section-tracks-768.png`).

## 6. The pick and why

**Chalk Section**, first on both scorecards (45 and 41). Three reasons:

1. **The drawing teaches.** It is the only direction where the metaphor carries the lesson: you climb the club building floor by floor toward the sporting director's office, and a section cut through the team shows its depth as one measured line instead of a sentence.
2. **It is the brief.** A lifted, blue-tinted ground (`#0E1A2B`), chalk outline architecture, pixel numerals, orange as the one live thing, blue for structure.
3. **Its motion explains.** Section bars slide as a player steps up, the depth span re-measures as the shape changes, windows light up as a track is finished. The reviewer gave it 5 of 5 here.

It takes the best parts of the other two (the borrow list in ADR 0032): from Dither, one square per micro-lesson, an upright pitch before the text on phone, big pixel result numbers and a single Canvas dither layer only where a lesson is about space; from Blueprint, metre dimension lines, the legend row, the coordinate read-out panel and a small source title block. The three Section defects above are fixed in Phases 12 and 13.

## 7. Rejected options

- **Touchline Blueprint.** Clean drafting and cheap, but the reviewer read the drawing sheet and title block as a known "architect" trope, the tracks floor plan as a generic treemap, and found sub-44 px taps and colliding labels.
- **Floodlight Dither.** The best "data as marks" and the strongest single teaching moment (space drawn as dither). Rejected for its 4 px orange signal, the performance cost of thousands of SVG cells recomputed per render, names hidden behind codes, and a weak fit with "architecture outline".
- **Keep Floodlit.** The learner's verdict and the review's eight findings in section 1.
- **The Inkworks look** (white grid paper, Instrument Serif, its own hues). A light paper look; the learner asked for a lifted dark one. Its method stays (ADR 0012).
- **`navedux/skills` `linework`.** A hero-illustration generator, not a system for live football figures; low adoption and an audit warning.
- **Pure black ground.** Several references use it (HydraDB). Rejected by the learner's brief and because chalk on `#000` glares; Section's ground is a lifted blue-tinted navy.

## 8. What happens next

| Phase | Work |
|-------|------|
| 11 | Swap the DESIGN.md tokens block to the section 3.7b values, add the missing token slots, retarget team B to chalk with a gate amendment, re-skin every primitive and the pitch, refresh the `@visual` baselines |
| 12 | Redraw home (the building), tracks (Section B–B with one square per micro-lesson) and the lesson figures; motion on the D-07 tokens |
| 13 | Phone and touch: portrait pitch, thumb zone, safe areas, the learner's own zone first |

The other directions stay on `/dev/directions` and in the overnight log, so the learner can ask for a switch at the cost of a token-set swap and the drawing components.
