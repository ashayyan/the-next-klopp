# The Next Klopp design constitution

This document is the system contract: how every screen of The Next Klopp looks, moves and behaves. It holds the anti-slop rules, the picked visual direction (Chalk Section, [ADR 0032](decisions/0032-section-direction.md)), the foundations (colour, type, spacing, grid, radii, icons, motion), the Pitch Standard, the interaction components, the lesson templates, the data-viz standards and the quality bar every screen must clear. Three companion documents sit beside it, each with one job: [`REBRAND.md`](REBRAND.md) records why the look changed, [`BRAND.md`](BRAND.md) says who the product is (name, voice, wordmark, the companion Libero), and [`STYLE.md`](STYLE.md) says how to draw and build each piece. A pull request that changes a visual cites the section it follows, as `DESIGN.md §3.1` (section 8, "Design citations").

It is also the single source of the design tokens: `src/styles/tokens.css` is generated from the one `tokens` block in section 3.7 by `node scripts/design/build-tokens.ts`, and `npm test` fails when the two drift apart. Change a token here, never in the CSS. **Live and target values.** Until Phase 11, the parsed `tokens` block in 3.7 keeps the Floodlit values that shipped screens and visual baselines use. The Chalk Section values this document describes are the target set in section 3.7b; Phase 11 moves them into the parsed block, regenerates the CSS and refreshes the baselines in one change. Prose in sections 1 to 8 describes the target.

## 1. Principles and anti-slop rules

This section covers brief section 9.1 (design principles, do and don't lists, banned patterns). The rules serve one learner: an adult who learns by seeing and doing, studies with ADHD and reads shapes and motion faster than paragraphs. Every screen makes one idea obvious, draws it before it says it, and leaves nothing competing with it.

### Do

- **Teach before words.** The drawing is the largest element and comes first at every width, before the text that explains it. A first-time viewer can say what the screen is about from the shapes alone (multimedia research in `research/learning-science-adhd/findings.md`).
- **Follow the orange.** Exactly one orange thing per view, and it is the thing to watch: the ball, the next window, the current position. Blue is structure and information; chalk is everything else (section 3.1).
- **One drawing system.** Every graphic is chalk line art in plan, elevation, section or the one isometric view of the club (STYLE.md §2). No second illustration style, no stock icons, no photos inside figures.
- **Data as marks.** A count is drawn as that many marks (one square per micro-lesson, one window per track); a result is a big pixel numeral. A number is never hidden in a sentence when it can be a mark (section 7).
- **At most 60 words a step.** One idea per screen; add one layer at a time and reuse the controls the learner already knows.
- **Show, then touch, then practise.** Every concept follows the Lesson Loop: hook, see it, touch it, predict then reveal, do it, lock it in, connect it. Predict before the reveal, because a wrong guess still helps later recall.
- **Let the learner act.** Dragging, scrubbing and setting a value beat watching; a manual stepper beats an animation that plays itself.
- **Team identity by shape as well as colour.** Team A is a filled blue disc, team B an unfilled chalk ring, the goalkeeper a rounded square, event type a line style (section 4).
- **Real Premier League examples with sources.** Real clubs, seasons, matches and dates, each claim traceable to the source registry, contested topics labelled contested with both sides. No crests or logos (BRAND.md §7).
- **Motion the learner drives.** Nothing moves before input except a figure the learner scrubs by scrolling inside its pinned frame; motion carries meaning (section 3.6); reduced motion draws the end state.
- **Redraw for the phone.** At 375 px a figure is redrawn (upright pitch, stacked building), not shrunk; targets are 44 px; the main control sits in the thumb zone (STYLE.md §6).
- **Quick feedback inside the lesson**, about competence and progress, never points, streaks or guilt.
- **Keyboard and screen reader first-class.** Every interaction has a keyboard path and a non-visual equivalent (section 5).

### Don't

Each banned pattern names the `review:screens` check that catches it (section 8). Where no machine check exists, the independent reviewer catches it.

| Banned pattern | Caught by |
|----------------|-----------|
| Gradients of any kind (linear, radial, conic), including the generic gradient hero | `banned-gradient` |
| Glass panels and backdrop blur | `banned-glass` |
| Emoji anywhere in the interface, including emoji bullets and emoji icons | `banned-emoji` |
| Striped, textured or shadowed pitches (the stock "grass" look); a dot grid or dither is not a texture when it carries data (section 4) | `banned-stripes` |
| `transition: all` | `banned-transition-all` |
| Uppercase, letter-spaced eyebrow labels used as decoration above headings. Mono capitals that state a coordinate, a sheet or a section name inside a drawing or its title block are drawing annotation (STYLE.md §7); Phase 11 narrows the check to exempt them | `banned-eyebrow` |
| Default card grids (three or more identical boxes in a row) | `card-grid` |
| Buttons and links whose text ends in an arrow | `arrow-suffix` |
| Colour literals outside the tokens (hex or `rgb(` in source) | `no-hex-in-source` |
| Any computed colour that is not a token of the active theme | `token-colours` |
| Default chart palettes from a library | `token-colours` and the palette gate (`npm run palette`) |
| Violet or indigo accents, neon on near-black, pure black grounds, one accented word in a headline, decorative blobs, soft drop shadows and glows | the independent reviewer (rubric criteria 4 and 8) |
| Two orange things in one view, or orange text | the independent reviewer (rubric criterion 2) |
| Text crowded past the 70-character measure, or two elements competing for focus | the independent reviewer (rubric criteria 1 and 6) |
| Autoplay, loops, parallax, marquees, typewriter text, blocking loaders and scroll-fired reveals (scrubbing a pinned figure by scroll is allowed, section 3.6) | `reduced-motion` and the independent reviewer |

### Voice

The voice is set in BRAND.md §3 and the copy rules in STYLE.md §8. In short:

- Plain words, short sentences, second person or the imperative ("Drag Stones forward and watch the depth change").
- No exclamation marks, no "Oops", no blame, no hype, no guilt, no streak talk.
- An error names what happened and the next step ("The goal data didn't load. Run npm run data, then reload this page.").
- Curly quotes, the ellipsis character, an en dash in scores ("5–0") and the minus sign (U+2212) for negative numbers.
- No arrows, check marks or less-than-or-equal signs in copy (they are outside the font subset; section 3.2).
- Copy is checked by `copy-lint` inside `review:screens` (check `taste-copy`).

## 2. Visual direction

This section covers brief section 9.2 (the visual directions checkpoint and the picked direction).

**Picked: Chalk Section** ([ADR 0032](decisions/0032-section-direction.md)). The idea is the club's architectural drawing set at night: chalk line art on blue-tinted drawing paper. Home is the club building in 2:1 isometric, one floor per zone and one window per track, with a stair up to the sporting director's office. A lesson is a plan of the pitch with a section line, and below it the team cut open in section so depth, width and distance are measured, not described. Dark is the primary theme on a lifted navy ground, never black; light is a full second theme on warm drawing paper. The type is three voices: Geist Pixel for the wordmark and big numerals, Mona Sans for headings and body, Geist Mono for coordinates.

Phase 10 built three directions as real screens (home, one lesson step with the pitch, the tracks map) from their own token sets, captured them at 375, 768 and 1440 px, and scored them on a ten-criterion rubric (1 to 5 each, 50 maximum), once by the builder and once by an independent reviewer that did not build them.

| Direction | Idea | Builder (of 50) | Review (of 50) |
|-----------|------|:--:|:--:|
| `section` (picked) | The club's drawing set: building, plan and section | 45 | 41 |
| `blueprint` | An A-01 drawing sheet with grid references and a title block | 44 | 33 |
| `dither` | Every micro-lesson a pixel cell under a dither floodlight | 41 | 35 |

Section won on both scorecards because its drawing teaches (you climb the building; a section cut shows team depth as one measured line), it is closest to the brief (lifted dark, outline architecture, pixel numerals, one orange) and its motion explains the concept. It takes in the best of the other two: from Dither, one square per micro-lesson, an upright pitch before the text on phone and big pixel result numerals; from Blueprint, metre dimension lines, the legend row and the coordinate read-out panel. The full evidence, the 36 screenshot names and the reviewer's defects are in REBRAND.md §5.

**History.** In Phase 4, [ADR 0010](decisions/0010-visual-direction.md) (`docs/decisions/0010-visual-direction.md`) picked Floodlit, a night match under floodlights, with a weighted total of 81.25 of 100 against 73.75 for `programme` and 73.75 for `notebook`. The learner later called it "AI slop"; ADR 0032 supersedes it. Its tokens stay live in section 3.7 until Phase 11.

picked by Claude under learner delegation; the learner may override by asking. A switch is cheap while the target tokens are not yet live: every value is a token, and Blueprint and Dither stay on `/dev/directions` with their token files.

**Composition.** Every screen is a sheet from the drawing set:

- **The figure first.** The drawing (pitch, building, section, chart) is the largest region and the first thing after the title at every width, and the first thing in the first 375 by 812 screen.
- **A quiet frame.** A 1 px hairline frames the sheet; structure comes from rules, gaps and the dot grid, not from boxes. No shadow, no glass, no card grid.
- **A title block** carries the context of a drawing in mono capitals (sheet, source, scale), the way a drawing set labels each sheet.
- **The reading column** sits beside the figure from 1024 px and below it on phone, inside a 65-character measure.
- **The thumb zone.** On phone the navigation is a bottom tab bar and the step's one action sits low on the screen.

## 3. Foundations

This section covers brief section 9.3 (colour, typography, spacing, grid, radius, elevation, iconography and the motion language). Every value below is the Chalk Section target set in section 3.7b, with its CSS variable named in each row; until Phase 11 the generated CSS still carries the Floodlit values from section 3.7.

### 3.1 Colour

**Roles.** Dark is listed first because it is the primary theme. The ground is blue-tinted drawing paper, lifted well clear of black.

| Role | Name | CSS variable | Dark (primary) | Light |
|------|------|--------------|----------------|-------|
| Page ground (about 60 % of the screen) | Drawing paper | `--surface-page` | `#0E1A2B` | `#F4F1EA` |
| Panel (about 30 %): reading column, tab bar, title block | Panel | `--surface-panel` | `#1B2D47` | `#E1DBCD` |
| Raised: popover, dialog, table header, read-out | Raised sheet | `--surface-raised` | `#243A5A` | `#FFFFFF` |
| The one live signal (reserved list below) | Touchline orange | `--accent` | `#FF7A2E` | `#B8480F` |
| Text or glyph on orange | | `--accent-ink` | `#0E1A2B` | `#FFFFFF` |
| Orange under the pointer | | `--accent-strong` | `#FF9554` (one step lighter) | `#963A0A` (one step darker) |
| Text and line art | Chalk | `--ink` | `#F3EFE7` | `#161A21` |
| Muted text and secondary lines | Worn chalk | `--ink-muted` | `#ADA89E` | `#4F5662` |
| Control border | | `--control-border` | `#8591A4` | `#6F7785` |
| Error and destructive | | `--danger` | `#FF6B86` | `#B3261E` |
| Focus ring | | `--focus-ring` | = accent | = accent |
| Highlight block (read-out, stat block) | | `--surface-highlight` | = surface-raised | = surface-raised |
| Text on the highlight block | | `--surface-highlight-ink` | = ink | = ink |

**Follow the orange: the reserved list.** Orange marks the one live thing in a view, and nothing else:

1. The ball on a pitch (`--ball-fill`), the only orange on the pitch.
2. The learner's position: the next window on the building, the next room or square on the tracks map, the "you are here" mark on a route.
3. In a chart with no pitch in the same view, the one mark the step is about.
4. The focus ring, because it is the learner's own pointer and is never at rest beside another orange.

A view never shows two of 1 to 3 at once. When a pitch with a ball is on screen, the route marks and charts in that view go chalk.

**Never orange:** text of any kind, links (chalk with a 1 px underline, 2 px on hover), buttons (the primary button is a chalk fill with page-coloured text, `--ink` on `--surface-page`; the secondary is a chalk outline), step markers, selected segments, playback controls, progress rings, Libero, and large areas. Team colours never appear on UI controls. Danger appears only on inline errors, the error panel's 4 px left border and the destructive button of an alert dialog; danger text sits on page or panel, never on raised (the dark pair is 4.2:1 there).

**Blue is structure and information.** Team A, zone lines, information chips, the sequential data scale and secondary drawing lines. Information text uses the light zone blue (`#7DB6FF` dark, `#1A58BE` light), which keeps 4.5:1 on page, panel and raised. Blue is never the thing to follow.

**Pitch, team, ball and zone.** These keep the Phase 3 names, so the pitch changes with the tokens and no code edit.

| CSS variable | Dark (primary) | Light |
|--------------|----------------|-------|
| `--pitch-runoff` | `#0A1320` | `#D6DEE9` |
| `--pitch-surface` | `#13233A` | `#E6ECF4` |
| `--pitch-line` (chalk-blue markings) | `#7393C2` | `#5A74A0` |
| `--team-a` (filled disc) | `#4594F7` | `#1A58BE` |
| `--team-a-ink` (number on a team A disc) | `#0E1A2B` | `#FFFFFF` |
| `--team-b` (gate placeholder, not drawn; section 3.7b) | `#EA6610` | `#B8480F` |
| `--team-b-fill` (inside the team B chalk ring: the pitch surface) | `#13233A` | `#E6ECF4` |
| `--team-b-ink` (number in a team B ring) | `#F3EFE7` | `#161A21` |
| `--ball-fill` / `--ball-ring` | `#FF7A2E` / `#0E1A2B` | `#B8480F` / `#161A21` |
| `--zone-fill` / `--zone-fill-opacity` | `#4594F7` / 0.16 | `#1A58BE` / 0.12 |
| `--zone-line` | `#7DB6FF` | `#1A58BE` |
| `--highlight` (selection ring on the pitch) | `#F3EFE7` | `#161A21` |
| `--answer-yours` ("Your answer"; the same value as `--highlight`) | `#F3EFE7` | `#161A21` |
| `--answer-key` ("The answer": the only green on the pitch) | `#5BD7C0` | `#00825A` |
| `--density-mark` (dense Canvas marks) | `#F3EFE759` (chalk at 0.35) | `#161A214D` (ink at 0.30) |
| `--label-bg` / `--label-border` (chips; the border is also the hairline) | `#0E1A2B` / `#2A4266` | `#FFFFFF` / `#D3CCBE` |

Team identity is never colour alone. Every pitch keeps four shape rules, so a learner with any colour vision, or a greyscale print, still separates the teams and the events:

- Team A is a filled blue disc; team B is an unfilled chalk ring (a 2 px `--ink` ring on `--team-b-fill`). They differ by fill and luminance, not by hue.
- Team A arrows have filled arrowheads; team B arrows have hollow arrowheads.
- The goalkeeper of either team is a rounded square, not a disc.
- Event type is a line style: a pass is a solid line, a run is dotted, a carry is dashed, a shot ends in a circle.

The pitch is one flat fill: no grass stripes, no gradient and no shadow. A 5 m dot grid and dimension lines are allowed because they carry measurement (section 4). The ball is found by its orange fill (6.1:1 on the dark pitch surface, 4.5:1 on the light one) and its ring.

**Data scales, assigned by job.** Categorical means identity, sequential means magnitude, diverging means polarity. Never use a scale for a job it was not made for.

| Scale | Dark (primary) | Light |
|-------|----------------|-------|
| Categorical 1, 2, 3 (`--data-cat-1..3`) | `#4594F7` `#EA6610` `#3DAA6E` | `#1A58BE` `#B8480F` `#00936B` |
| Categorical other (`--data-cat-other`) | `#8591A4` | `#6F7785` |
| Sequential 1 to 5, low to high (`--data-seq-1..5`, blue) | `#16263D` `#285086` `#3368B0` `#5A8FDB` `#9DC2F2` | `#DCE6F5` `#86A8DB` `#5E8BD0` `#2F63B5` `#173E7F` |
| Diverging negative, middle, positive (`--data-div-neg`, `-mid`, `-pos`) | `#EA6610` `#2A4266` `#4594F7` | `#B8480F` `#EEF0F1` `#1A58BE` |

- Categorical slots 1 and 2 are the team colours, so a series about a team wears that team's colour. Slot 2 is orange-family and counts as orange: in a view with a ball, a team-B series is drawn as an outline series instead. Beyond three series, fold the rest into "Other" or use small multiples.
- Sequential step 1 means "near zero" and may recede into the surface; steps 2 to 5 are the ordinal set and clear 2:1 against the page.
- Diverging runs orange to blue through the panel tone. It is never used on a screen that also shows two teams.

**Validation.** `node scripts/design/check-palette.ts` gates every token set: colour-blind distance between the team colours and between the categorical colours (Machado 2009 simulation, OKLab delta E times 100, at least 8 under protan and deutan and at least 15 for normal vision), the sequential order, the answer-key green against both team colours, and WCAG 2.2 contrast. Both the live table (section 3.7) and the target table (section 3.7b) are its generated output, and tests fail when either differs. The target set passes with ink on page 15.2:1, muted on panel 5.9:1, panel against page 1.26:1 and team A against team B 29.3 protan ΔE.

Rules that follow from the numbers: orange is never text; text sits on page, panel or raised surfaces only; panel against page is at least 1.2:1 so the tone step is visible without a border; the hairline (`--label-border`) is decoration and never the only edge of a control.

### 3.2 Typography

Three families, five steps. Running text is never smaller than 17 px.

| Role | Token | Family | Size | Weight | Line height | Used for |
|------|-------|--------|------|--------|-------------|----------|
| Label | `text-label` | Geist Mono | 14 px | 450 (600 for the selected value) | 1.4 | Control labels, legend, step rail, axis labels, coordinates, the title block |
| Body | `text-body` | Mona Sans | 18 px | 400 | 1.55 | Lesson body text (at most 60 words per step), glossary card body, Libero captions |
| Heading | `text-heading` | Mona Sans | 28 px | 600 | 1.15 | Step heading (`h2`), panel headings, the live read-out |
| Display | `text-display` | Mona Sans, condensed (`font-stretch: 75%`) | 64 px (40 px at 375) | 600 | 1.0 | Lesson and page title (`h1`) |
| Numeral | `font-pixel` (Phase 11 adds a `display-xl` text token) | Geist Pixel, Grid variant | 48 px at 375, 72 px from 768, 96 px from 1280 | 400 | 1.0 | Big result numbers, scorelines, the wordmark |

- **Families.** Mona Sans for headings and body (`--font-sans`, `--font-display` with `--font-display-stretch` 75 %). Geist Mono for labels and coordinates (`--font-mono`). Geist Pixel for numerals and the wordmark only (`--font-pixel`, the Grid variant set by `font-variation-settings: "ELSH" 40` in hand-written CSS, `font-synthesis: none`, weight 400 only). All three are OFL-1.1 and self-hosted from `public/fonts/`; the licence record is [`public/fonts/LICENSES.md`](../public/fonts/LICENSES.md). Mona Sans carries the Reserved Font Name "Mona": the files are straight copies and are never modified or renamed.
- **Condensed capitals** (the display face at 75 % width, upper case) only for titles of four words or fewer. A longer title is sentence case at the same size.
- **Pixel rule.** Geist Pixel never sets a sentence, a label or body text. It is for a number or a score the learner should see from across the room, and the wordmark.
- **Mono rule.** Mono is for numbers that change or align and for coordinate labels: time read-outs, coordinates, dimensions, numeric table columns, sheet and section names. Always with `font-variant-numeric: tabular-nums`.
- **Pitch glyph text** is the one exception to the steps: 12 px, weight 600, line height 1, from the token `pitch.glyphText` (`--pitch-glyph-text`). It is glyph geometry inside a figure, not a type role. Drawing labels in mono capitals may also be 12 or 13 px, only for a coordinate, a dimension or a section name, never for a sentence.
- **Measure.** Body text runs 45 to 70 characters per line (`max-width: 65ch`).
- **Font budget.** At most 200 KB of WOFF2 in total. Section uses 147.7 KB (Mona Sans 98,124 B, Geist Mono 23,128 B, Geist Pixel 26,440 B).
- **Latin subset.** The font files are Latin-subset. They cover curly quotes, the ellipsis, the en dash and the minus sign (U+2212), but not arrows (U+2192), check marks (U+2713) or the less-than-or-equal sign (U+2264). UI copy never uses those three characters; icons are SVG.

### 3.3 Spacing and grid

All spacing is a multiple of 4 and comes from the scale (`--space-*`). Tailwind's 4 px spacing utilities map onto it (`p-4` is 16 px). The 4 px step is also the pixel cell (STYLE.md §3).

| Token | Value | Typical use |
|-------|-------|-------------|
| `xs` | 4 px | Icon to label, legend swatch to label, numeral to its unit, one pixel cell |
| `sm` | 8 px | Between controls in one group, table cell vertical padding, chip padding, the gap between targets |
| `md` | 16 px | Page padding below 768 px, panel padding at 375 px, gap between regions at 375 px |
| `lg` | 24 px | Page padding from 768 to 1023 px, panel padding from 768 px, gap between regions at 768 px |
| `xl` | 32 px | Page padding from 1024 px, column gap at 1440 px |
| `2xl` | 48 px | Gap between the top bar and the sheet at 1440 px |
| `3xl` | 64 px | Bottom page padding from 1024 px; the phone tab bar height |

- **Grid.** 4 columns with a 16 px gutter at 375 px, 8 columns with a 24 px gutter at 768 px, 12 columns with a 32 px gutter at 1440 px. Content is at most 1280 px wide; a figure may run to the full 1440 px with 32 px padding. The root variable `--gutter` follows the same steps.
- **Drawing grids.** The pitch carries a 5 m dot grid in metres; the building is drawn on a 2:1 isometric lattice; pixel details sit on the 4 px cell. A drawing grid is never the layout grid.
- **Targets.** Every control outside running text is at least 44 by 44 px and at least 8 px from the next target. Tab bar items are 64 px tall.
- **Pitch geometry** is in screen pixels and metres, not in the spacing scale: a player disc is `clamp(22px, 2.0 m, 28px)` so 12 px numbers fit, and a sequence badge sits the disc radius plus 8 px away from its event's start point.
- **Line weights are not spacing.** Strokes come in four bands (1, 1.5, 2 and 3 px, non-scaling; STYLE.md §3); the border rule is `--border-rule` (1 px).

### 3.4 Radius and elevation

| Token | Value | Use |
|-------|-------|-----|
| `--radius-sm` | 2 px | Chips, badges, focus ring corners, pixel cells (0 for cells drawn as data) |
| `--radius-md` | 4 px | Buttons, inputs, segmented controls, table cells |
| `--radius-lg` | 6 px | Panels, popovers, dialogs |

Elevation is tone only. The three surfaces step from page to panel to raised; there is no shadow anywhere (`--shadow-sheet` is `none`). The raised surface is for overlays (popover, dialog, tooltip, menu, toast), the table header, the read-out and the highlight block; nothing else floats. An overlay is raised plus a 1 px `--control-border` edge. Never a glass effect (`backdrop-filter`), a glow or a gradient.

### 3.5 Iconography

The project owns its icons as inline SVG; there is no icon library. Icons are small drawings in the same line language as the figures.

- **The set.** Interface icons in `src/ui/icons/`: check, cross, question, theme, more, close and chevron. Playback icons in `src/scene/playback/icons.tsx`: play, pause, replay, previous frame and next frame. Tab icons are drawings of their screen: home is the one-floor isometric building, the lesson is a pitch in plan, tracks is a section through floors.
- **Grid and line.** Each icon is drawn on a 24 by 24 grid in `currentColor`. Stroke width is `--icon-stroke` (1.5 px), line cap `--icon-linecap` (round), joins round. An active tab icon is chalk, an inactive one worn chalk; never orange.
- **Accessibility.** Every icon is `aria-hidden="true"` and not focusable; it never carries meaning alone. An icon-only button has an `aria-label` and a tooltip with the same name. Correct and incorrect states pair an icon with a word ("Correct", "Not quite").
- **Never** emoji as icons, a filled icon set mixed with the line set, or a real club's crest.

### 3.6 Motion language

Durations and easings are tokens, and motion always means something: it shows a change of state, the cause of a change, or where something came from. The same six durations serve every purpose.

| Token | Value | Used for |
|-------|-------|----------|
| `--duration-press` (Phase 11) | 80 ms | Press feedback, the stagger between lines or marks |
| `--duration-ui` | 160 ms | UI state changes: hover, selection, a tab, a tooltip |
| `--duration-panel` (Phase 11) | 280 ms | A sheet, drawer, popover or dialog entering |
| `--duration-draw` | 420 ms | A line, arrow, dimension or answer marker drawing in |
| `--duration-morph` | 640 ms | A shape change on the pitch, a window lighting, a section bar sliding |
| `--duration-scene` (Phase 11) | 1000 ms | The longest step: a floor of the building completing, a full re-measure sequence |
| `--ease-ui` | `cubic-bezier(0.16, 1, 0.3, 1)` (ease-out) | Everything entering or changing state |
| `--ease-morph` | `cubic-bezier(0.625, 0.05, 0, 1)` (snap) | Player runs, formation changes, a figure moving between two states |

The tokens block today has `ui`, `draw`, `morph` and `stagger-line` (80 ms); Phase 11 adds the three marked slots.

What motion means:

| Motion | Rule |
|--------|------|
| Player run (off the ball) | The disc moves along its dotted trail with `--ease-morph`; the trail stays at opacity 0.4 after the move. |
| Ball path (pass, shot) | Linear, at constant speed, never eased. The ball's speed is information. |
| Carry | Player and ball move together, linear. |
| Pressing arrow | The wedge grows from the presser over `--duration-draw`, then holds. It never loops. |
| Formation change | All outfield players move at once, staggered by line from the back (`--stagger-line`), so each line visibly feeds its digit. Shape lines fade out during the change and back in after it (`--duration-ui`). |
| Section and dimension | A section bar slides with its player; a dimension line re-measures and its number counts to the new value over the same duration. |
| Building | Finishing a track lights its window (`--duration-morph`); finishing a zone draws the next flight of the stair (`--duration-scene`). |
| Predict, then reveal | The answer marker draws in over `--duration-draw`. Correct and incorrect appear with no shake, bounce or confetti. |
| Scroll scrub | Inside a pinned figure, scroll position is the driver value: it moves the figure forward and back through its states, exactly reversible, with no easing of its own. Text beside it never animates. |
| UI transition | `opacity` and `transform` only, properties listed one by one (never `transition: all`). Press scales to 0.97; a popover or dialog enters from 0.97 at its trigger's side. |

**Never:** autoplay, loops, parallax, marquees, loaders that block the first view, typewriter text, reveals fired by scrolling past, elastic or bounce easing, or anything moving that the learner did not start. A keyboard-driven step change does not animate the UI chrome.

**Reduced motion** (`prefers-reduced-motion: reduce`): every duration is 0 ms (a global rule in `src/index.css`), every figure is drawn fully in its current state, a formation change swaps at once, a scroll-scrubbed figure shows the state for the current step without in-between frames, and playback defaults to Stepped. UI transitions use `motion` (`motion/react`) and its `useReducedMotion`; scroll scrubbing uses `motion`'s `useScroll` as the driver; movement on the pitch is `state = f(t)` on the scene clock with `d3-interpolate` and `d3-ease` (ADR 0009), so it can be scrubbed, paused and tested at any time `t`. How to write a sequence is STYLE.md §5.

### 3.7 Tokens

This block is the single source of every live token. `node scripts/design/build-tokens.ts` turns it into `src/styles/tokens.css`; `node scripts/design/build-tokens.ts --check` (part of `npm test` and CI) fails when the CSS differs from it, when the block is missing or repeated, or when the eight `##` sections of this document are missing or out of order. Colours are upper-case `#RRGGBB` or `#RRGGBBAA`; an alias such as `{color.accent}` resolves inside the same theme.

**This block still holds the Floodlit values** (ADR 0010), unchanged, so shipped screens and the `@visual` baselines do not move before Phase 11. The Chalk Section target values are in section 3.7b. Do not edit values here by hand; Phase 11 replaces the whole block with the 3.7b block in one change.

The format is DTCG-style, not strict DTCG 2025.10, in two ways: a colour `$value` is a hex string instead of a colour object (`colorSpace`, `components`, `alpha`), and the block has no `$schema` key. The project's Zod schema (`scripts/design/tokens-schema.ts`) validates it instead. Nothing outside the repo reads this block today; a future style-dictionary or Figma import needs a transform from hex strings to DTCG colour objects.

```tokens
{
  "meta": {
    "direction": "floodlit",
    "tokensVersion": 1,
    "primaryTheme": "dark"
  },
  "color": {
    "light": {
      "surface-page": {
        "$type": "color",
        "$value": "#F3F5F7"
      },
      "surface-panel": {
        "$type": "color",
        "$value": "#D8E0E7"
      },
      "surface-raised": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "accent": {
        "$type": "color",
        "$value": "#0A7558"
      },
      "accent-ink": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "accent-strong": {
        "$type": "color",
        "$value": "#075E47"
      },
      "ink": {
        "$type": "color",
        "$value": "#111922"
      },
      "ink-muted": {
        "$type": "color",
        "$value": "#4C5967"
      },
      "control-border": {
        "$type": "color",
        "$value": "#6B7987"
      },
      "danger": {
        "$type": "color",
        "$value": "#B3261E"
      },
      "focus-ring": {
        "$type": "color",
        "$value": "{color.accent}"
      },
      "surface-highlight": {
        "$type": "color",
        "$value": "{color.surface-raised}"
      },
      "surface-highlight-ink": {
        "$type": "color",
        "$value": "{color.ink}"
      }
    },
    "dark": {
      "surface-page": {
        "$type": "color",
        "$value": "#0E151D"
      },
      "surface-panel": {
        "$type": "color",
        "$value": "#1C2834"
      },
      "surface-raised": {
        "$type": "color",
        "$value": "#243241"
      },
      "accent": {
        "$type": "color",
        "$value": "#6FD0AE"
      },
      "accent-ink": {
        "$type": "color",
        "$value": "#0E151D"
      },
      "accent-strong": {
        "$type": "color",
        "$value": "#9BE0C7"
      },
      "ink": {
        "$type": "color",
        "$value": "#E8EDF1"
      },
      "ink-muted": {
        "$type": "color",
        "$value": "#9CA8B4"
      },
      "control-border": {
        "$type": "color",
        "$value": "#6A7B8B"
      },
      "danger": {
        "$type": "color",
        "$value": "#F2857A"
      },
      "focus-ring": {
        "$type": "color",
        "$value": "{color.accent}"
      },
      "surface-highlight": {
        "$type": "color",
        "$value": "{color.surface-raised}"
      },
      "surface-highlight-ink": {
        "$type": "color",
        "$value": "{color.ink}"
      }
    }
  },
  "pitch": {
    "light": {
      "pitch-runoff": {
        "$type": "color",
        "$value": "#DCE3E9"
      },
      "pitch-surface": {
        "$type": "color",
        "$value": "#E9EEF2"
      },
      "pitch-line": {
        "$type": "color",
        "$value": "#66778A"
      },
      "team-a": {
        "$type": "color",
        "$value": "#0072B2"
      },
      "team-a-ink": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "team-b": {
        "$type": "color",
        "$value": "#D55E00"
      },
      "team-b-fill": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "team-b-ink": {
        "$type": "color",
        "$value": "#111922"
      },
      "ball-fill": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "ball-ring": {
        "$type": "color",
        "$value": "#111922"
      },
      "zone-fill": {
        "$type": "color",
        "$value": "#F0E442"
      },
      "zone-fill-opacity": {
        "$type": "number",
        "$value": 0.45
      },
      "zone-line": {
        "$type": "color",
        "$value": "#4C5967"
      },
      "highlight": {
        "$type": "color",
        "$value": "#111922"
      },
      "answer-yours": {
        "$type": "color",
        "$value": "{pitch.highlight}"
      },
      "answer-key": {
        "$type": "color",
        "$value": "#00936B"
      },
      "density-mark": {
        "$type": "color",
        "$value": "#1119224D"
      },
      "label-bg": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "label-border": {
        "$type": "color",
        "$value": "#B8C3CC"
      }
    },
    "dark": {
      "pitch-runoff": {
        "$type": "color",
        "$value": "#121B24"
      },
      "pitch-surface": {
        "$type": "color",
        "$value": "#182431"
      },
      "pitch-line": {
        "$type": "color",
        "$value": "#71859A"
      },
      "team-a": {
        "$type": "color",
        "$value": "#3A97DA"
      },
      "team-a-ink": {
        "$type": "color",
        "$value": "#0E151D"
      },
      "team-b": {
        "$type": "color",
        "$value": "#C77F00"
      },
      "team-b-fill": {
        "$type": "color",
        "$value": "#0E151D"
      },
      "team-b-ink": {
        "$type": "color",
        "$value": "#E8EDF1"
      },
      "ball-fill": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "ball-ring": {
        "$type": "color",
        "$value": "#0E151D"
      },
      "zone-fill": {
        "$type": "color",
        "$value": "#F0E442"
      },
      "zone-fill-opacity": {
        "$type": "number",
        "$value": 0.2
      },
      "zone-line": {
        "$type": "color",
        "$value": "#C9C27A"
      },
      "highlight": {
        "$type": "color",
        "$value": "#E8EDF1"
      },
      "answer-yours": {
        "$type": "color",
        "$value": "{pitch.highlight}"
      },
      "answer-key": {
        "$type": "color",
        "$value": "#3DAA6E"
      },
      "density-mark": {
        "$type": "color",
        "$value": "#E8EDF159"
      },
      "label-bg": {
        "$type": "color",
        "$value": "#0E151D"
      },
      "label-border": {
        "$type": "color",
        "$value": "#5E6E7D"
      }
    },
    "glyphText": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.sans}",
        "fontSize": {
          "value": 12,
          "unit": "px"
        },
        "fontWeight": 600,
        "lineHeight": 1
      }
    }
  },
  "data": {
    "light": {
      "cat-1": {
        "$type": "color",
        "$value": "#0072B2"
      },
      "cat-2": {
        "$type": "color",
        "$value": "#D55E00"
      },
      "cat-3": {
        "$type": "color",
        "$value": "#009E73"
      },
      "cat-other": {
        "$type": "color",
        "$value": "#6B7987"
      },
      "seq-1": {
        "$type": "color",
        "$value": "#D3ECE6"
      },
      "seq-2": {
        "$type": "color",
        "$value": "#62B5A3"
      },
      "seq-3": {
        "$type": "color",
        "$value": "#3A9F8E"
      },
      "seq-4": {
        "$type": "color",
        "$value": "#1B7A6C"
      },
      "seq-5": {
        "$type": "color",
        "$value": "#0B4F47"
      },
      "div-neg": {
        "$type": "color",
        "$value": "#8C510A"
      },
      "div-mid": {
        "$type": "color",
        "$value": "#EEF0F1"
      },
      "div-pos": {
        "$type": "color",
        "$value": "#0A8F7F"
      }
    },
    "dark": {
      "cat-1": {
        "$type": "color",
        "$value": "#3A97DA"
      },
      "cat-2": {
        "$type": "color",
        "$value": "#C77F00"
      },
      "cat-3": {
        "$type": "color",
        "$value": "#3DAA6E"
      },
      "cat-other": {
        "$type": "color",
        "$value": "#9AA7B3"
      },
      "seq-1": {
        "$type": "color",
        "$value": "#173A3A"
      },
      "seq-2": {
        "$type": "color",
        "$value": "#1B5E57"
      },
      "seq-3": {
        "$type": "color",
        "$value": "#24857A"
      },
      "seq-4": {
        "$type": "color",
        "$value": "#4FB3A2"
      },
      "seq-5": {
        "$type": "color",
        "$value": "#9EDCCF"
      },
      "div-neg": {
        "$type": "color",
        "$value": "#B0702A"
      },
      "div-mid": {
        "$type": "color",
        "$value": "#3A3F45"
      },
      "div-pos": {
        "$type": "color",
        "$value": "#26A896"
      }
    }
  },
  "font": {
    "display": {
      "$type": "fontFamily",
      "$value": ["Mona Sans", "ui-sans-serif", "system-ui", "sans-serif"],
      "$extensions": {
        "tnk": {
          "stretch": "125%",
          "licence": "OFL-1.1",
          "files": [
            {
              "src": "/fonts/mona-sans/mona-sans-latin-wdth-normal.woff2",
              "weight": "200 900",
              "stretch": "75% 125%",
              "style": "normal"
            }
          ]
        }
      }
    },
    "sans": {
      "$type": "fontFamily",
      "$value": ["Mona Sans", "ui-sans-serif", "system-ui", "sans-serif"]
    },
    "mono": {
      "$type": "fontFamily",
      "$value": ["Geist Mono", "ui-monospace", "Consolas", "monospace"],
      "$extensions": {
        "tnk": {
          "licence": "OFL-1.1",
          "files": [
            {
              "src": "/fonts/geist-mono/geist-mono-latin-wght-normal.woff2",
              "weight": "100 900",
              "style": "normal"
            }
          ]
        }
      }
    }
  },
  "text": {
    "label": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.sans}",
        "fontSize": {
          "value": 14,
          "unit": "px"
        },
        "fontWeight": 400,
        "lineHeight": 1.4
      }
    },
    "body": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.sans}",
        "fontSize": {
          "value": 16,
          "unit": "px"
        },
        "fontWeight": 400,
        "lineHeight": 1.5
      }
    },
    "heading": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.display}",
        "fontSize": {
          "value": 24,
          "unit": "px"
        },
        "fontWeight": 600,
        "lineHeight": 1.25
      }
    },
    "display": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.display}",
        "fontSize": {
          "value": 36,
          "unit": "px"
        },
        "fontWeight": 600,
        "lineHeight": 1.1
      }
    }
  },
  "space": {
    "xs": {
      "$type": "dimension",
      "$value": {
        "value": 4,
        "unit": "px"
      }
    },
    "sm": {
      "$type": "dimension",
      "$value": {
        "value": 8,
        "unit": "px"
      }
    },
    "md": {
      "$type": "dimension",
      "$value": {
        "value": 16,
        "unit": "px"
      }
    },
    "lg": {
      "$type": "dimension",
      "$value": {
        "value": 24,
        "unit": "px"
      }
    },
    "xl": {
      "$type": "dimension",
      "$value": {
        "value": 32,
        "unit": "px"
      }
    },
    "2xl": {
      "$type": "dimension",
      "$value": {
        "value": 48,
        "unit": "px"
      }
    },
    "3xl": {
      "$type": "dimension",
      "$value": {
        "value": 64,
        "unit": "px"
      }
    }
  },
  "radius": {
    "sm": {
      "$type": "dimension",
      "$value": {
        "value": 2,
        "unit": "px"
      }
    },
    "md": {
      "$type": "dimension",
      "$value": {
        "value": 4,
        "unit": "px"
      }
    },
    "lg": {
      "$type": "dimension",
      "$value": {
        "value": 6,
        "unit": "px"
      }
    }
  },
  "shadow": {
    "sheet": {
      "$type": "shadow",
      "$value": []
    }
  },
  "border": {
    "rule": {
      "$type": "dimension",
      "$value": {
        "value": 1,
        "unit": "px"
      }
    }
  },
  "duration": {
    "ui": {
      "$type": "duration",
      "$value": {
        "value": 160,
        "unit": "ms"
      }
    },
    "draw": {
      "$type": "duration",
      "$value": {
        "value": 240,
        "unit": "ms"
      }
    },
    "morph": {
      "$type": "duration",
      "$value": {
        "value": 640,
        "unit": "ms"
      }
    },
    "stagger-line": {
      "$type": "duration",
      "$value": {
        "value": 60,
        "unit": "ms"
      }
    }
  },
  "easing": {
    "ui": {
      "$type": "cubicBezier",
      "$value": [0.2, 0, 0, 1]
    },
    "morph": {
      "$type": "cubicBezier",
      "$value": [0.65, 0, 0.35, 1]
    }
  },
  "icon": {
    "stroke": {
      "$type": "dimension",
      "$value": {
        "value": 1.5,
        "unit": "px"
      },
      "$extensions": {
        "tnk": {
          "linecap": "square"
        }
      }
    }
  }
}
```

The palette gate's output for the live (Floodlit) set, generated by `node scripts/design/check-palette.ts docs/DESIGN.md --markdown`; a test fails when the two differ:

<!-- palette:start -->
| Set | Teams on pitch surface (all pairs): worst CVD ΔE / normal ΔE | Categorical 1-3 on page (all pairs): worst CVD ΔE / normal ΔE | Diverging poles CVD ΔE | Sequential ordinal | Answer key vs teams (all pairs): worst CVD ΔE / normal ΔE |
|-----|------|------|------|------|------|
| floodlit dark | 24.4 protan / 27.4 | 9.1 deutan / 18.6 | 12.7 | PASS | 9.1 deutan / 18.6 |
| floodlit light | 21.9 protan / 31.2 | 11.0 deutan / 18.7 | 13.5 | PASS | 10.4 protan / 17.0 |

| Set | ink / page | ink / panel | muted / page | muted / panel | accent-ink / accent | accent-ink / accent hover | focus ring / page | control border / page | control border / panel | danger / page | panel / page (tone step) | pitch line / surface | pitch line / run-off | team A / surface | team B / surface | team-a-ink / team A | highlight-ink / highlight | team-b-ink / team-b-fill | answer-key / pitch surface | corner-handle edge (highlight) / pitch surface | ink-muted / pitch surface | data-seq-4 / page |
|-----|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|
| floodlit dark | 15.6 | 12.7 | 7.6 | 6.2 | 9.9 | 12.1 | 9.9 | 4.2 | 3.4 | 7.4 | 1.23 | 4.1 | 4.6 | 5.0 | 4.8 | 5.8 | 11.1 | 15.6 | 5.4 | 13.3 | 6.5 | 7.3 |
| floodlit light | 16.2 | 13.3 | 6.6 | 5.4 | 5.7 | 7.8 | 5.2 | 4.1 | 3.3 | 6.0 | 1.22 | 3.9 | 3.5 | 4.4 | 3.3 | 5.2 | 17.7 | 17.7 | 3.3 | 15.2 | 6.1 | 4.7 |
<!-- palette:end -->

### 3.7b Target tokens (Phase 11)

The Chalk Section token set that sections 1 to 8 describe. It is **not parsed** by `build-tokens` (the fence is `json`, not `tokens`), so it changes nothing in the running app. It is a verbatim copy of `src/routes/dev-directions/tokens/section.tokens.json`, the set the Phase 10 screens render with; `scripts/design/design-md.test.ts` fails if the two differ, if this block stops parsing with the token schema, or if it fails the palette gate.

**Phase 11 swaps it in,** in one change: replace the 3.7 block with this one (adding the slots in the table below as schema keys), run `npm run tokens`, regenerate the palette table between the 3.7 markers, refresh the `@visual` baselines from the CI workflow, and update ADR 0032's consequences. Until then, every hex value the prose of section 3 quotes is checked against this block.

```json
{
  "meta": {
    "direction": "section",
    "tokensVersion": 1,
    "primaryTheme": "dark"
  },
  "color": {
    "light": {
      "surface-page": {
        "$type": "color",
        "$value": "#F4F1EA"
      },
      "surface-panel": {
        "$type": "color",
        "$value": "#E1DBCD"
      },
      "surface-raised": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "accent": {
        "$type": "color",
        "$value": "#B8480F"
      },
      "accent-ink": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "accent-strong": {
        "$type": "color",
        "$value": "#963A0A"
      },
      "ink": {
        "$type": "color",
        "$value": "#161A21"
      },
      "ink-muted": {
        "$type": "color",
        "$value": "#4F5662"
      },
      "control-border": {
        "$type": "color",
        "$value": "#6F7785"
      },
      "danger": {
        "$type": "color",
        "$value": "#B3261E"
      },
      "focus-ring": {
        "$type": "color",
        "$value": "{color.accent}"
      },
      "surface-highlight": {
        "$type": "color",
        "$value": "{color.surface-raised}"
      },
      "surface-highlight-ink": {
        "$type": "color",
        "$value": "{color.ink}"
      }
    },
    "dark": {
      "surface-page": {
        "$type": "color",
        "$value": "#0E1A2B"
      },
      "surface-panel": {
        "$type": "color",
        "$value": "#1B2D47"
      },
      "surface-raised": {
        "$type": "color",
        "$value": "#243A5A"
      },
      "accent": {
        "$type": "color",
        "$value": "#FF7A2E"
      },
      "accent-ink": {
        "$type": "color",
        "$value": "#0E1A2B"
      },
      "accent-strong": {
        "$type": "color",
        "$value": "#FF9554"
      },
      "ink": {
        "$type": "color",
        "$value": "#F3EFE7"
      },
      "ink-muted": {
        "$type": "color",
        "$value": "#ADA89E"
      },
      "control-border": {
        "$type": "color",
        "$value": "#8591A4"
      },
      "danger": {
        "$type": "color",
        "$value": "#FF6B86"
      },
      "focus-ring": {
        "$type": "color",
        "$value": "{color.accent}"
      },
      "surface-highlight": {
        "$type": "color",
        "$value": "{color.surface-raised}"
      },
      "surface-highlight-ink": {
        "$type": "color",
        "$value": "{color.ink}"
      }
    }
  },
  "pitch": {
    "light": {
      "pitch-runoff": {
        "$type": "color",
        "$value": "#D6DEE9"
      },
      "pitch-surface": {
        "$type": "color",
        "$value": "#E6ECF4"
      },
      "pitch-line": {
        "$type": "color",
        "$value": "#5A74A0"
      },
      "team-a": {
        "$type": "color",
        "$value": "#1A58BE"
      },
      "team-a-ink": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "team-b": {
        "$type": "color",
        "$value": "#B8480F"
      },
      "team-b-fill": {
        "$type": "color",
        "$value": "#E6ECF4"
      },
      "team-b-ink": {
        "$type": "color",
        "$value": "#161A21"
      },
      "ball-fill": {
        "$type": "color",
        "$value": "#B8480F"
      },
      "ball-ring": {
        "$type": "color",
        "$value": "#161A21"
      },
      "zone-fill": {
        "$type": "color",
        "$value": "#1A58BE"
      },
      "zone-fill-opacity": {
        "$type": "number",
        "$value": 0.12
      },
      "zone-line": {
        "$type": "color",
        "$value": "#1A58BE"
      },
      "highlight": {
        "$type": "color",
        "$value": "#161A21"
      },
      "answer-yours": {
        "$type": "color",
        "$value": "{pitch.highlight}"
      },
      "answer-key": {
        "$type": "color",
        "$value": "#00825A"
      },
      "density-mark": {
        "$type": "color",
        "$value": "#161A214D"
      },
      "label-bg": {
        "$type": "color",
        "$value": "#FFFFFF"
      },
      "label-border": {
        "$type": "color",
        "$value": "#D3CCBE"
      }
    },
    "dark": {
      "pitch-runoff": {
        "$type": "color",
        "$value": "#0A1320"
      },
      "pitch-surface": {
        "$type": "color",
        "$value": "#13233A"
      },
      "pitch-line": {
        "$type": "color",
        "$value": "#7393C2"
      },
      "team-a": {
        "$type": "color",
        "$value": "#4594F7"
      },
      "team-a-ink": {
        "$type": "color",
        "$value": "#0E1A2B"
      },
      "team-b": {
        "$type": "color",
        "$value": "#EA6610"
      },
      "team-b-fill": {
        "$type": "color",
        "$value": "#13233A"
      },
      "team-b-ink": {
        "$type": "color",
        "$value": "#F3EFE7"
      },
      "ball-fill": {
        "$type": "color",
        "$value": "#FF7A2E"
      },
      "ball-ring": {
        "$type": "color",
        "$value": "#0E1A2B"
      },
      "zone-fill": {
        "$type": "color",
        "$value": "#4594F7"
      },
      "zone-fill-opacity": {
        "$type": "number",
        "$value": 0.16
      },
      "zone-line": {
        "$type": "color",
        "$value": "#7DB6FF"
      },
      "highlight": {
        "$type": "color",
        "$value": "#F3EFE7"
      },
      "answer-yours": {
        "$type": "color",
        "$value": "{pitch.highlight}"
      },
      "answer-key": {
        "$type": "color",
        "$value": "#5BD7C0"
      },
      "density-mark": {
        "$type": "color",
        "$value": "#F3EFE759"
      },
      "label-bg": {
        "$type": "color",
        "$value": "#0E1A2B"
      },
      "label-border": {
        "$type": "color",
        "$value": "#2A4266"
      }
    },
    "glyphText": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.mono}",
        "fontSize": {
          "value": 12,
          "unit": "px"
        },
        "fontWeight": 600,
        "lineHeight": 1
      }
    }
  },
  "data": {
    "light": {
      "cat-1": {
        "$type": "color",
        "$value": "#1A58BE"
      },
      "cat-2": {
        "$type": "color",
        "$value": "#B8480F"
      },
      "cat-3": {
        "$type": "color",
        "$value": "#00936B"
      },
      "cat-other": {
        "$type": "color",
        "$value": "#6F7785"
      },
      "seq-1": {
        "$type": "color",
        "$value": "#DCE6F5"
      },
      "seq-2": {
        "$type": "color",
        "$value": "#86A8DB"
      },
      "seq-3": {
        "$type": "color",
        "$value": "#5E8BD0"
      },
      "seq-4": {
        "$type": "color",
        "$value": "#2F63B5"
      },
      "seq-5": {
        "$type": "color",
        "$value": "#173E7F"
      },
      "div-neg": {
        "$type": "color",
        "$value": "#B8480F"
      },
      "div-mid": {
        "$type": "color",
        "$value": "#EEF0F1"
      },
      "div-pos": {
        "$type": "color",
        "$value": "#1A58BE"
      }
    },
    "dark": {
      "cat-1": {
        "$type": "color",
        "$value": "#4594F7"
      },
      "cat-2": {
        "$type": "color",
        "$value": "#EA6610"
      },
      "cat-3": {
        "$type": "color",
        "$value": "#3DAA6E"
      },
      "cat-other": {
        "$type": "color",
        "$value": "#8591A4"
      },
      "seq-1": {
        "$type": "color",
        "$value": "#16263D"
      },
      "seq-2": {
        "$type": "color",
        "$value": "#285086"
      },
      "seq-3": {
        "$type": "color",
        "$value": "#3368B0"
      },
      "seq-4": {
        "$type": "color",
        "$value": "#5A8FDB"
      },
      "seq-5": {
        "$type": "color",
        "$value": "#9DC2F2"
      },
      "div-neg": {
        "$type": "color",
        "$value": "#EA6610"
      },
      "div-mid": {
        "$type": "color",
        "$value": "#2A4266"
      },
      "div-pos": {
        "$type": "color",
        "$value": "#4594F7"
      }
    }
  },
  "font": {
    "display": {
      "$type": "fontFamily",
      "$value": ["Mona Sans", "ui-sans-serif", "system-ui", "sans-serif"],
      "$extensions": {
        "tnk": {
          "stretch": "75%",
          "licence": "OFL-1.1",
          "files": [
            {
              "src": "/fonts/mona-sans/mona-sans-latin-wdth-normal.woff2",
              "weight": "200 900",
              "stretch": "75% 125%",
              "style": "normal"
            }
          ]
        }
      }
    },
    "sans": {
      "$type": "fontFamily",
      "$value": ["Mona Sans", "ui-sans-serif", "system-ui", "sans-serif"]
    },
    "mono": {
      "$type": "fontFamily",
      "$value": ["Geist Mono", "ui-monospace", "Consolas", "monospace"],
      "$extensions": {
        "tnk": {
          "licence": "OFL-1.1",
          "files": [
            {
              "src": "/fonts/geist-mono/geist-mono-latin-wght-normal.woff2",
              "weight": "100 900",
              "style": "normal"
            }
          ]
        }
      }
    },
    "pixel": {
      "$type": "fontFamily",
      "$value": ["Geist Pixel", "ui-monospace", "monospace"],
      "$extensions": {
        "tnk": {
          "licence": "OFL-1.1",
          "files": [
            {
              "src": "/fonts/geist-pixel/geist-pixel-latin-elsh-normal.woff2",
              "weight": "400",
              "style": "normal"
            }
          ]
        }
      }
    }
  },
  "text": {
    "label": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.mono}",
        "fontSize": {
          "value": 14,
          "unit": "px"
        },
        "fontWeight": 450,
        "lineHeight": 1.4
      }
    },
    "body": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.sans}",
        "fontSize": {
          "value": 18,
          "unit": "px"
        },
        "fontWeight": 400,
        "lineHeight": 1.55
      }
    },
    "heading": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.display}",
        "fontSize": {
          "value": 28,
          "unit": "px"
        },
        "fontWeight": 600,
        "lineHeight": 1.15
      }
    },
    "display": {
      "$type": "typography",
      "$value": {
        "fontFamily": "{font.display}",
        "fontSize": {
          "value": 64,
          "unit": "px"
        },
        "fontWeight": 600,
        "lineHeight": 1
      }
    }
  },
  "space": {
    "xs": {
      "$type": "dimension",
      "$value": {
        "value": 4,
        "unit": "px"
      }
    },
    "sm": {
      "$type": "dimension",
      "$value": {
        "value": 8,
        "unit": "px"
      }
    },
    "md": {
      "$type": "dimension",
      "$value": {
        "value": 16,
        "unit": "px"
      }
    },
    "lg": {
      "$type": "dimension",
      "$value": {
        "value": 24,
        "unit": "px"
      }
    },
    "xl": {
      "$type": "dimension",
      "$value": {
        "value": 32,
        "unit": "px"
      }
    },
    "2xl": {
      "$type": "dimension",
      "$value": {
        "value": 48,
        "unit": "px"
      }
    },
    "3xl": {
      "$type": "dimension",
      "$value": {
        "value": 64,
        "unit": "px"
      }
    }
  },
  "radius": {
    "sm": {
      "$type": "dimension",
      "$value": {
        "value": 2,
        "unit": "px"
      }
    },
    "md": {
      "$type": "dimension",
      "$value": {
        "value": 4,
        "unit": "px"
      }
    },
    "lg": {
      "$type": "dimension",
      "$value": {
        "value": 6,
        "unit": "px"
      }
    }
  },
  "shadow": {
    "sheet": {
      "$type": "shadow",
      "$value": []
    }
  },
  "border": {
    "rule": {
      "$type": "dimension",
      "$value": {
        "value": 1,
        "unit": "px"
      }
    }
  },
  "duration": {
    "ui": {
      "$type": "duration",
      "$value": {
        "value": 160,
        "unit": "ms"
      }
    },
    "draw": {
      "$type": "duration",
      "$value": {
        "value": 420,
        "unit": "ms"
      }
    },
    "morph": {
      "$type": "duration",
      "$value": {
        "value": 640,
        "unit": "ms"
      }
    },
    "stagger-line": {
      "$type": "duration",
      "$value": {
        "value": 80,
        "unit": "ms"
      }
    }
  },
  "easing": {
    "ui": {
      "$type": "cubicBezier",
      "$value": [0.16, 1, 0.3, 1]
    },
    "morph": {
      "$type": "cubicBezier",
      "$value": [0.625, 0.05, 0, 1]
    }
  },
  "icon": {
    "stroke": {
      "$type": "dimension",
      "$value": {
        "value": 1.5,
        "unit": "px"
      },
      "$extensions": {
        "tnk": {
          "linecap": "round"
        }
      }
    }
  }
}
```

The palette gate's output for the target set, generated by `node scripts/design/check-palette.ts src/routes/dev-directions/tokens/section.tokens.json --markdown` and checked by a test like the live table above:

<!-- palette-target:start -->
| Set | Teams on pitch surface (all pairs): worst CVD ΔE / normal ΔE | Categorical 1-3 on page (all pairs): worst CVD ΔE / normal ΔE | Diverging poles CVD ΔE | Sequential ordinal | Answer key vs teams (all pairs): worst CVD ΔE / normal ΔE |
|-----|------|------|------|------|------|
| section dark | 29.3 protan / 33.8 | 9.6 deutan / 23.1 | 29.3 | PASS | 19.0 deutan / 22.6 |
| section light | 26.0 protan / 31.8 | 9.7 deutan / 24.3 | 26.0 | PASS | 9.2 deutan / 22.5 |

| Set | ink / page | ink / panel | muted / page | muted / panel | accent-ink / accent | accent-ink / accent hover | focus ring / page | control border / page | control border / panel | danger / page | panel / page (tone step) | pitch line / surface | pitch line / run-off | team A / surface | team B / surface | team-a-ink / team A | highlight-ink / highlight | team-b-ink / team-b-fill | answer-key / pitch surface | corner-handle edge (highlight) / pitch surface | ink-muted / pitch surface | data-seq-4 / page |
|-----|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|
| section dark | 15.2 | 12.1 | 7.4 | 5.9 | 6.7 | 8.1 | 6.7 | 5.5 | 4.4 | 6.4 | 1.26 | 5.0 | 5.9 | 5.1 | 4.8 | 5.7 | 10.0 | 13.8 | 9.0 | 13.8 | 6.7 | 5.3 |
| section light | 15.5 | 12.6 | 6.6 | 5.4 | 5.3 | 7.2 | 4.7 | 4.0 | 3.3 | 5.8 | 1.22 | 4.0 | 3.5 | 5.6 | 4.4 | 6.6 | 17.4 | 14.7 | 4.1 | 14.7 | 6.2 | 5.2 |
<!-- palette-target:end -->

**Slots Phase 11 adds.** Section needs roles the schema has no key for yet. Until the keys exist they map onto existing tokens (first column); Phase 11 adds the keys with these values and the gate rows that check them.

| Role | Maps onto today | Dark | Light | Rule |
|------|-----------------|------|-------|------|
| Hairline (frames, rules, title-block lines) | `--label-border` | `#2A4266` | `#D3CCBE` | Decoration only (1.7:1 on the dark page); never the only edge of a control |
| Information blue (info text and chips) | `--zone-line` | `#7DB6FF` | `#1A58BE` | 4.5:1 or more on page, panel and raised in both themes |
| Success (correct, done) | `--answer-key` | `#5BD7C0` | `#0B6B4C` | Always with an icon and a word; the light value's chroma (0.096) is under the mark floor, so it is never a gated mark |
| Warning | none | `#E8C468` | `#6B5000` | Always with an icon and a word |
| Well (sunken: code, input wells) | `--pitch-runoff` | `#0A1320` | `#EBE6DA` | A tone step below the page; text on it keeps ink |
| Team B ring | `--team-b` (placeholder) | = `--ink` | = `--ink` | The ring is chalk; the gate's team-B checks move to luminance and fill |
| Numeral text step | none | Geist Pixel 48, 72, 96 px | same | A `display-xl` text key with the pixel family |
| Motion | `duration.*` | 80, 280, 1000 ms | same | `press`, `panel`, `scene` (section 3.6) |

No overlay surface is added: an overlay is the raised surface plus a 1 px control-border edge, because a fourth lighter tone drops muted text under 4.5:1. Danger text stays off the raised surface (4.2:1 in dark).

**Other target notes.** The `pixel` font key exists in the schema already (Phase 10, optional, system output unchanged). The Geist Pixel variant is not a token: hand-written CSS sets `--pixel-elsh: 40` (Grid) for the Section scope. Team A and categorical 1 are `#4594F7`, not the drafted `#4696F9`, which sits at OKLCH L 0.671, just over the 0.67 dark mark band; team B and categorical 2 are `#EA6610` for the same reason.

## 4. Pitch Standard

This section covers brief section 9.4 (the canonical pitch renderer, coordinate systems, glyphs and the notation legend). It summarises the Phase 3 contract (`.planning/phases/03-pitch-standard-data-pipeline/03-UI-SPEC.md`) and [ADR 0009](decisions/0009-pitch-layer-api.md), which froze the layer API. When the two disagree, ADR 0009 and the code in `src/pitch/` win; change them only through a new decision record. The rebrand changes how the pitch is drawn, never what a glyph means: every id, legend label and meaning below is the one learners already know.

### Drawing the pitch in Section

- **A plan on drawing paper.** The pitch is a plan view: chalk-blue markings (`--pitch-line`, 1.5 px) on the pitch surface, framed by the darker run-off, with nothing orange on it but the ball. The board edge is the run-off tone step, never a shadow.
- **The 5 m dot grid.** A dot every 5 m in `--label-border`, under every glyph. It is measurement, not texture; a lesson may hide it, never recolour it.
- **Dimension lines.** The length and width are dimensioned in metres in mono labels (`105.0`, `68.0`), with ticks on the long side at the lines that matter (0, 16.5, 52.5, 88.5 and 105 on a 105 m pitch). They use the `dimension` glyph style (1 px `--ink-muted`, end ticks). A lesson that is about a distance draws that distance as a live dimension.
- **Section line and section view.** When depth or height of a shape is the lesson, the plan carries a section line (A–A) along the pitch, and below the plan the section view stands every player up on that line: team A as a filled blue figure, team B as a chalk outline, on hatched cut ground, with a live dimension for the measured span ("CITY DEPTH 42.3 m"). The section view reads the same scene and the same clock as the plan.
- **Coordinate read-out.** A raised panel beside or under the pitch shows the selected or moving player in mono: name, from, now, moved (`STONES 52.5, 30.0`). It updates with the driver value and is announced politely to screen readers.
- **Upright on phone.** Below 480 px of stage width the pitch is drawn upright (the vertical view matrix below) and comes first on the screen, before the step text. It is redrawn, not scaled: labels, dimensions and the read-out move to the long side and stay at their full size.
- **Space as dither, once.** A lesson about space (pitch control, threat) may add one ordered-dither field on the Canvas layer, quantised to four or five density steps in blue. One field per view at most, under the glyphs (STYLE.md §3).

### One pitch, one coordinate space

- **Canonical metres.** Every visual draws on one `<Pitch>` component (`src/pitch/Pitch.tsx`). Its SVG user space is canonical metres: x from 0 to the pitch length along the touchline, y from 0 to the width, downward. The default pitch is 105 by 68 m; a scene with its own size (for example 100 by 65 m) draws that size.
- **Markings** come from the pure `pitchGeometry(length, width)` with the IFAB Law 1 values (centre circle 9.15 m, penalty area 16.5 m deep and 40.32 m wide, goal area 5.5 m, penalty mark 11 m). Lines are 1.5 px `--pitch-line`, not to scale, centred on the exact coordinate.
- **Provider converters.** StatsBomb (120 by 80), Opta and Wyscout (0 to 100), TRACAB, Metrica and centred tracking metres are converted to canonical metres in one tested module (`src/pitch/coords.ts`). Converted data never carries the provider's axes into a component.
- **One view matrix.** Horizontal is the identity. Vertical, used below 480 px of stage width, is a single group matrix (`matrix(0 -1 1 0 0 L)`) so canonical x runs bottom to top. Data is never rotated; text inside glyphs is counter-rotated to read upright.
- **Pointer input** goes through the inverse of the canonical-root group's screen matrix, so dragging is right in both orientations.
- **Three layers** in one container: a bottom SVG (run-off, field and dot grid), an optional Canvas layer for dense marks or the one dither field with the same matrix times the device pixel ratio, and a top SVG with the markings, dimensions and every glyph. Only the top SVG takes pointer events.
- **Scene/Frame format.** Every pitch view reads the same scene file (teams, entities, frames, events, source). Playback is `state = f(t)` on a clock kept outside React; Smooth interpolates, Stepped jumps keyframe to keyframe.
- **Flat field.** One fill (`--pitch-surface`) on a run-off (`--pitch-runoff`): no stripes, gradient, texture or shadow (check `banned-stripes`).

### Glyph registry

The registry (`src/pitch/glyphs/registry.ts`) is the learner's notation vocabulary. Its order is the legend order. An id that is not registered is an error, never a silent draw, and every glyph renders `data-glyph="<id>"`. The drawing column gives the Section target; where Phase 11 changes a value the live drawing is named in brackets.

| Id | Legend label | Meaning and encoding |
|----|--------------|----------------------|
| `player-a` | Team A player | Filled disc in `--team-a` (blue) with its text (shirt number, position code or initials) in `--team-a-ink`, and a 2 px surface-coloured outer ring that separates overlapping discs |
| `player-b` | Team B player | Unfilled ring disc: `--team-b-fill` (the pitch surface) inside a 2 px chalk `--ink` ring, text in `--team-b-ink` (live until Phase 11: a 3 px `--team-b` ring) |
| `goalkeeper-a` | Goalkeeper (team A) | Rounded square instead of a disc, team A fill rules |
| `goalkeeper-b` | Goalkeeper (team B) | Rounded square instead of a disc, team B ring rules |
| `ball` | Ball | Small circle, `--ball-fill` (the only orange on the pitch) with a 2 px `--ball-ring`, drawn above players. When a player has it, it sits beside the disc toward the attacking direction, centre to centre the disc radius plus the ball radius, so it touches the disc edge and never covers the disc text |
| `pass` | Pass | 2 px solid line in the acting team's drawing colour (blue for A, chalk for B); arrowhead filled for team A, hollow for team B |
| `carry` | Carry | 2 px dashed line (`6 4`): the player runs with the ball; same arrowhead rule |
| `run` | Run without the ball | 2 px dotted line (round caps): movement off the ball; same arrowhead rule |
| `shot` | Shot | 3 px solid line ending in an 8 px circle at the target: filled for a goal, hollow for no goal |
| `pressure` | Pressure | 60-degree wedge from the presser toward the player pressed, filled for team A, outline for team B |
| `zone` | Zone | Shaded area in `--zone-fill` (blue) at `--zone-fill-opacity`, dashed `--zone-line` border, optional label chip |
| `shape` | Shape line | 2 px line joining the players of one unit, drawn under the players |
| `highlight` | Highlighted | Dashed chalk `--highlight` ring at disc radius plus 4 px around a player or point to look at |
| `annotation` | Note | Short label (at most 40 characters) on a `--label-bg` chip with a `--label-border` edge |
| `point` | Point | A marked spot, such as a tapped answer: a chalk cross on a small surface-filled circle |
| `density` | Event location (Canvas) | One 3 px dot per event in `--density-mark`, drawn on the Canvas layer |
| `sequence-badge` | Sequence order | The number of each action in a possession chain, 12 px on a 16 px circle with a chalk ring |

Event glyphs follow the clock: an event appears once `t` reaches its time, the current event is at full opacity and earlier ones at 0.4. A disc carries the shirt number, else the entity's label. The legend description names which one the scene shows, read from the scene data, never typed by hand (`discTextKinds` in `src/pitch/legend/glyphIds.ts`): a number is a "shirt number", a label on an entity with a `role` is a "position code" (GK, CB, ST on the City shapes), a label on a named entity without a role is "player initials" (EM, KD, LS on the Wyscout goal), and any other label is a "short label". A side that mixes kinds lists them joined by "or".

### Answer notation

The learner's answers on a pitch use four more glyph words (ADR 0014). They come from an interaction's answer state, not from scene data, so they live in their own registry (`src/pitch/glyphs/answerRegistry.ts`), not in the scene table above, and the legend lists each only when it is drawn. Every glyph renders `data-glyph="<id>"`. One meaning per colour, and the shape carries the meaning too: `--answer-yours` is the chalk ring, `--answer-key` is the only green on the pitch, and orange appears on the pitch only as the ball (ADR 0032 amends the Floodlit rule "accent never on the pitch").

| Id | Legend label | Drawing |
|----|--------------|---------|
| `answer-yours` | Your answer | Tap: a hollow ring the size of a player disc, 2 px solid `--answer-yours`, a centre cross (8 px across, 1.5 px) and a 2 px `--pitch-surface` halo. Placed discs: a 2 px solid `--answer-yours` ring at disc radius plus 4 px. Before any answer, a dashed ring marks the keyboard handle |
| `answer-key` | The answer | A point: a filled diamond 14 px across in `--answer-key` with a 2 px `--pitch-surface` outline; once revealed, its tolerance is a 1 px dashed `--answer-key` circle. A zone: the polygon filled with `--answer-key` at 0.25 opacity and a 2 px solid `--answer-key` edge (a plain zone is blue and dashed, so the two never read alike) |
| `gap` | Gap to the answer | A 1 px solid `--answer-yours` straight line from your answer to its matched answer, drawn only when the gap is over the tolerance. No arrowhead, thinner than every event line (2 px), so it never reads as a pass, run or carry |
| `callout` | Callout | A numbered balloon: 20 px circle, `--label-bg` fill, 1.5 px `--label-border` edge, the number in glyph text and `--ink`, a 1 px `--label-border` leader to its target. At most three per screen, placed in the sequence-badge order (`placeCallouts`), clear of every disc, answer glyph and earlier balloon with a 2 px gap |

- A screen that shows `answer-yours` shows no `highlight` glyph (both are chalk rings; the dashed highlight would compete). A screen shows either sequence badges or callouts, never both.
- Callouts always come with a numbered text list under the visual at every width, so the numbers never depend on seeing the pitch.
- Before checking, the legend lists the scene glyphs plus "Your answer"; after checking it adds "The answer", "Gap to the answer" and "Callout" when they are drawn.

### Size notation

The `pitch-size` interaction and the `<SizeStill>` still use two more glyph words (ADR 0016). They come from the interaction's state, so they live in their own registry (`src/pitch/glyphs/sizeRegistry.ts`) and the legend lists each only when it is drawn. Every glyph renders `data-glyph="<id>"`.

| Id | Legend label | Drawing |
|----|--------------|---------|
| `corner-handle` | Pitch corner (drag it) | A 22 px square, radius 2 px, `--label-bg` fill, 2 px `--highlight` edge, a 1.5 px `--ink` diagonal that points the way the pitch grows. A 44 px invisible hit area; the keyboard focus ring is the two-tone ring of a draggable player |
| `zone-law1` | Law 1 zone | The Law 1 corner zone: `--zone-fill` at `--zone-fill-opacity` and a 1.5 px `--zone-line` edge in short dashes (`4 3`), with the chip "Law 1: the corner can sit here" (ADR 0021) |
| `zone-international` | International zone | The international corner zone: the same fill, a 1.5 px `--zone-line` edge in dash-dot (`8 3 2 3`), with the chip "International matches". The two zones differ by dash, chip and legend entry, never by colour alone (ADR 0021) |
| `size-bound` | Law 1 limit | A 1.5 px dashed `--pitch-line` rectangle from the pitch origin corner to the size it marks, with a label chip ("Smallest: 90 m by 45 m") |
| `dimension` | Measurement | A 1 px `--ink-muted` line between two points, 6 px end ticks, and a `--label-bg` chip at the middle holding the value as text (for example "9.15 m"); a Law 1 distance (ADR 0023). The glyph never computes the figure |

- The pitch sits in a fixed frame (the `Pitch` `frame` prop, 120 m by 90 m plus run-off) that never rescales while the field changes size; the field is anchored at the frame's origin corner.
- A `pitch-size` screen shows no `answer-yours` and no `highlight` glyph: the handle uses the highlight colour as its edge only. The palette gate checks that edge against the pitch surface at 3:1 or more in both themes.

### Law, board and measure notation

Three more glyph words (ADR 0023) come from the interactions of Phase 8, not from scene data. `offside-line` and `arm-zone` live in `src/pitch/glyphs/lawRegistry.ts`, `start-ghost` in `src/pitch/glyphs/boardRegistry.ts`, and `dimension` (listed in the size notation table above) in `sizeRegistry.ts`. Each renders `data-glyph="<id>"`, and the legend lists each only when it is drawn. No colour token is added.

- **`offside-line` (legend "Offside line"):** a 2 px `--pitch-line` line, dashes `8 4`, touchline to touchline, with an optional chip. Dashed `--pitch-line` means "a rule's limit"; the line never shares a screen with `size-bound`.
- **`arm-zone` (legend "Arms and hands: never count"):** a 1.5 px dashed `--ink-muted` outline, no fill, around an arm.
- **`start-ghost` (legend "Start spot"):** a disc-sized 1.5 px dashed `--ink-muted` ring where a dragged player started.
- **Palette gate.** `dimension`, `arm-zone` and `start-ghost` are non-text marks in `--ink-muted`; the gate checks `ink-muted / pitch surface` at 3:1 or more in both themes.
- **Pitch `crop`.** `Pitch` takes an optional `crop: { from, to }`, the canonical x range in metres to show. Canonical `from` sits on the start edge of the view and a real end of the stage keeps its run-off; without `crop` nothing changes.

### Sizing

Glyph sizes are screen pixels converted to metres with the live pixels-per-metre and clamped, so a glyph stays legible at 320 px and does not balloon at 1440 px. Positions stay exact metres. Lines use `vector-effect: non-scaling-stroke`.

| Glyph | Rule |
|-------|------|
| Player disc diameter | `clamp(22px, 2.0 m, 28px)`; 22 px is the minimum that fits a 12 px number |
| Ball diameter | `clamp(10px, 1.0 m, 14px)` |
| Arrowhead | 8 px long, 8 px wide |
| Glyph text | 12 px, weight 600, line height 1 (`pitch.glyphText`, `--pitch-glyph-text`). A disc label of two or more letters (a position code or initials) uses the family's condensed width (`font-stretch: 75%`), and one too long even then is squeezed to the disc's inner chord (`textLength`), so the label never crosses the disc edge (`fitLabel` in `src/pitch/glyphs/glyphSize.ts`). Shirt numbers keep the normal width |
| Dimension and coordinate labels | Geist Mono, 12 px minimum, on a `--label-bg` chip when they cross a line |
| Hit target for a draggable player | at least 22 px on the pitch; controls outside the pitch keep the 44 px rule |

### Legend

- **Always visible.** Every pitch has its Notation legend on the same screen (check `legend-present`). It is never hidden behind hover, never off-screen, and focus mode keeps it.
- **Generated from the scene.** It lists exactly the glyph ids present in the render, in registry order, with team names from the scene. Nobody types a legend by hand.
- **Two states:** expanded (swatch, label and description) and collapsed (swatch and label, never a swatch alone). The empty state reads "No marks to explain yet."
- **Placement:** beside the pitch from 1024 px (a 288 px column, or the top of the reading column in a lesson template), and as one legend row directly under the pitch or its playback bar below 1024 px.
- **Route legend.** Home and the tracks map carry the same kind of row for their marks: done (filled square), to come (outline square), you are here (the one orange mark).

### Placement rules for badges and chips

- **Sequence badges** (`sequence-badge`) sit the disc radius plus 8 px from their event's start point. The placer tries, in order, the left of the direction of travel, the right, behind the start and ahead of it, and takes the first side that is inside the pitch and clear of every player disc and of every badge placed before it in the sequence (with a 2 px gap). If no side is clear, it steps further out (1.42 and then 2 times the distance); if still none is, it takes the first side clear of the discs alone, so a badge never lands on a disc to dodge another badge, before falling back to the left side. Placement works in screen space, so the rule holds in both orientations (`src/pitch/glyphs/placement.ts`).
- **Note chips** (`annotation`) are placed in screen pixels after the orientation transform. A chip that would cross an edge of the pitch moves to the other side of its anchor and is then clamped, so it always lies inside the SVG.
- **The coordinate read-out** never sits on the pitch: it is a panel beside or under it, so it cannot collide with a disc or a callout (the Blueprint defect in REBRAND.md §5).
- **Checked in a browser.** The functional pitch-fixes spec (`tests/functional/pitch-fixes.spec.ts`, plan 04-17 and the 04-UI-REVIEW fixes) asserts in Chrome at 375 and 1440 px that no sequence badge touches a disc or another badge in any frame of the Wyscout goal, that every note chip lies inside the pitch SVG on the scenes that carry notes, that every disc label fits inside its disc, and (also at 768 px) that at `t = 0` on the data screen the ball clears the EM disc and its label.

## 5. Interaction component catalogue

This section covers brief section 9.5 (every interaction component with its purpose, controls, learning goal, states, data and accessibility fallback). Phase 4 specified these components; later phases build them, and the "Built in" line names the phase when the roadmap does. The rebrand changes their drawing, not their behaviour: Phase 11 re-skins every primitive and registered interaction in the gallery at three widths with no shipped-lesson regression.

### Primitives

The building blocks every component reuses. Each has a gallery page showing all its states at 375, 768 and 1440 px in both themes. The gallery is a dev route, left out of the study build.

- Foundations: `colour` ([/dev/gallery/colour](/dev/gallery/colour)), `type` ([/dev/gallery/type](/dev/gallery/type)), `space-radius` ([/dev/gallery/space-radius](/dev/gallery/space-radius)), `icons` ([/dev/gallery/icons](/dev/gallery/icons)), `motion` ([/dev/gallery/motion](/dev/gallery/motion))
- Controls: `button` ([/dev/gallery/button](/dev/gallery/button)), `link` ([/dev/gallery/link](/dev/gallery/link)), `input` ([/dev/gallery/input](/dev/gallery/input)), `select` ([/dev/gallery/select](/dev/gallery/select)), `checkbox-radio-switch` ([/dev/gallery/checkbox-radio-switch](/dev/gallery/checkbox-radio-switch)), `segmented` ([/dev/gallery/segmented](/dev/gallery/segmented)), `slider` ([/dev/gallery/slider](/dev/gallery/slider)), `tabs` ([/dev/gallery/tabs](/dev/gallery/tabs))
- Overlays: `dialog` ([/dev/gallery/dialog](/dev/gallery/dialog)), `alert-dialog` ([/dev/gallery/alert-dialog](/dev/gallery/alert-dialog)), `popover` ([/dev/gallery/popover](/dev/gallery/popover)), `tooltip` ([/dev/gallery/tooltip](/dev/gallery/tooltip)), `toast` ([/dev/gallery/toast](/dev/gallery/toast))
- Lesson: `shell-bar` ([/dev/gallery/shell-bar](/dev/gallery/shell-bar)), `step-rail` ([/dev/gallery/step-rail](/dev/gallery/step-rail)), `focus-toggle` ([/dev/gallery/focus-toggle](/dev/gallery/focus-toggle)), `confusion-button` ([/dev/gallery/confusion-button](/dev/gallery/confusion-button)), `glossary-card` ([/dev/gallery/glossary-card](/dev/gallery/glossary-card)), `quiz-option` ([/dev/gallery/quiz-option](/dev/gallery/quiz-option)), `progress-ring` ([/dev/gallery/progress-ring](/dev/gallery/progress-ring)), `badge` ([/dev/gallery/badge](/dev/gallery/badge)), `surface` ([/dev/gallery/surface](/dev/gallery/surface))
- Data: `stat-card` ([/dev/gallery/stat-card](/dev/gallery/stat-card)), `chart-primitives` ([/dev/gallery/chart-primitives](/dev/gallery/chart-primitives)), `data-table` ([/dev/gallery/data-table](/dev/gallery/data-table)), `scales` ([/dev/gallery/scales](/dev/gallery/scales))
- Pitch: `pitch` ([/dev/gallery/pitch](/dev/gallery/pitch)), `glyphs` ([/dev/gallery/glyphs](/dev/gallery/glyphs)), `legend` ([/dev/gallery/legend](/dev/gallery/legend))
- Interactions: `playback` ([/dev/gallery/playback](/dev/gallery/playback)), `drag` ([/dev/gallery/drag](/dev/gallery/drag)), `converter-probe` ([/dev/gallery/converter-probe](/dev/gallery/converter-probe))

The headless parts (dialog, popover, tooltip, tabs, switch, slider, toggle group, menu, toast) come from `@base-ui/react`, and the generated tokens style them. Radix is never mixed in.

**How the primitives look in Section** (the target for Phase 11; the drawing rules are STYLE.md §1 and §3):

- **Button.** Primary: a chalk fill (`--ink`) with page-coloured text, 48 px tall, radius 4 px, a 2 px chalk border; under the pointer it inverts to a chalk outline. Secondary: a 2 px `--control-border` outline with chalk text. Never orange. Press scales to 0.97 over `--duration-press`.
- **Link.** Chalk with a 1 px underline, 2 px on hover.
- **Segmented, tabs, switch, checkbox.** The selected state is a chalk fill with page-coloured text or a filled chalk mark, the unselected an outline; the shape carries the state, not a colour.
- **Slider and playback scrubber.** A 1.5 px chalk track with mono ticks at real values (metres, seconds), a 44 px chalk thumb. The filled part of the track is chalk, not orange.
- **Step rail.** A row of numbered stations like section marks: done is a filled chalk square, current a chalk square with a 2 px ring, to come an outline.
- **Progress.** One square per unit (micro-lessons, cards), filled when done; never a percentage ring.
- **Stat card and read-out.** A raised panel with a mono label and a Geist Pixel numeral; the number is the largest thing in it.
- **Badge and chip.** Mono capitals on `--label-bg` with a 1 px `--label-border` edge, radius 2 px.
- **Overlays.** The raised surface plus a 1 px control-border edge, radius 6 px, no shadow, entering from 0.97 over `--duration-panel`.
- **Shell.** From 768 px a 64 px top bar (wordmark left, navigation right); below 768 px a 64 px bottom tab bar with drawn tab icons, padded by `env(safe-area-inset-bottom)`.

### Interaction components

These rules hold for every entry below:

- Every moving visual follows the Inkworks method (ADR 0012): one driver value, step and scrub and slow motion, honest phases, one meaning per colour, numbered callouts that never pile up, show the inside, real behaviour with flagged rounding, 3D only where needed. It is drawn in the Chalk Section look (ADR 0032); the Inkworks paper look is not adopted.
- Each component is registered with a props schema, an accessibility fallback and a test oracle before a lesson may use it (Phase 5).
- Anything drawn on a pitch uses the Pitch Standard (section 4) and its legend; anything else is drawn in the same line system (STYLE.md §1) and has one orange at most.
- Anything that moves runs on the scene clock (or the scroll scrubber of a pinned figure) and never moves before the learner acts.
- Every component that loads data has a loading state (the frame drawn, a "Loading…" status), an empty state with a next step, and an error state that says what failed and how to fix it.
- Data comes from pipeline artifacts with a manifest (`public/data/<dataset>/<version>/`) or from a scene file. Deployable data is CC BY only (Wyscout 2017/18 events, DFL/Sportec). StatsBomb, Metrica, SkillCorner and Last Row stay in the local study build. Wages and valuations are typed in by hand with a source link, never scraped.

#### Tactics Board

- **Purpose**: A pitch the learner arranges by hand to build, compare and save a team shape.
- **Inputs and controls**: Drag players on the Pitch Standard (pointer capture), arrow keys to nudge 1 m and Shift plus arrow for 5 m, a formation picker that morphs the shape, draw tools for runs and passing lanes, and Save and Load buttons.
- **Learning goal**: See how a formation changes spaces and distances, and build a shape from a description.
- **States**: Empty board, preset formation, mid-drag (with a ghost at the start position), morphing, a drawing tool active, a saved scene, a load error ("This board file could not be read").
- **Data needed**: The Scene/Frame format for positions and drawn events, plus a local save slot (IndexedDB in Phase 6). Preset formations are authored scenes, and no provider data is needed.
- **Accessibility fallback**: Every player is a focusable button whose name gives the team, number and position in metres; moves are announced; a table view lists each player's x and y and can be edited.
- **Built in**: Phase 8 (Tactics Board v1).

#### Phase Animator

- **Purpose**: Plays a match sequence frame by frame so the learner can study it at their own speed.
- **Inputs and controls**: The Phase 3 playback bar (previous and next frame, Play, Pause and Replay, a scrubber, speed), plus toggles for the annotation layers (runs, passing lanes, shape lines, notes) that each show for a time range.
- **Learning goal**: Read a phase of play as a cause-and-effect sequence instead of a blur.
- **States**: Paused at the start, playing, paused mid-sequence, at the end (Replay), a single-frame scene ("Still scene — 1 frame"), layers on or off, and Stepped mode under reduced motion.
- **Data needed**: A scene with two or more frames (an open-data reconstruction or an authored scene) and the annotation time ranges.
- **Accessibility fallback**: Keyboard controls inside the stage region, a pause announcement ("Paused at 9.7 seconds") and a step list that describes each frame in text.
- **Built in**: later track; the Phase 3 playback bar is its clock.

#### Zone Explorer

- **Purpose**: Names the pitch zones analysts use and shows what happens in each one.
- **Inputs and controls**: Hover or tap a zone, and use a segmented control to switch the grid between the 18-zone grid, the 5 lanes and the half-spaces.
- **Learning goal**: Know the zone vocabulary and connect each zone to its typical actions.
- **States**: No zone selected, a zone selected (definition card and stats), the grid switched, stats loading, and no events in this zone.
- **Data needed**: Zone polygons in canonical metres, plus event counts per zone from the Wyscout 2017/18 events (shippable) or StatsBomb (local only).
- **Accessibility fallback**: Zones are reachable with Tab and arrow keys in grid order, and a table lists each zone with its definition and counts.
- **Built in**: later track.

#### Shape Comparator

- **Purpose**: Lays a team's in-possession shape over its out-of-possession shape.
- **Inputs and controls**: A Possession segmented control, an overlay switch to show both shapes at once, and toggles for line heights and the distances between lines.
- **Learning goal**: See how a team changes shape with and without the ball, and measure the change.
- **States**: In possession, out of possession, both overlaid, measurements on, and a team with only one shape recorded.
- **Data needed**: Two frames of average positions per phase, either authored from a cited description (as on the tactics sample screen) or derived from tracking where an open set covers it.
- **Accessibility fallback**: The readout states the shape ("Shape now: 3-2-4-1"), a change is announced, and a table gives line heights and gaps in metres.
- **Built in**: later track.

#### Pressing Trigger Trainer

- **Purpose**: Trains the learner to spot the moment a team should press and who should go.
- **Inputs and controls**: A short sequence that pauses itself at a decision point; the learner taps the moment on the scrubber and then taps the pressing player on the pitch.
- **Learning goal**: Recognise pressing triggers (a backward pass, a poor touch, a pass to the touchline) and the player whose job it is to press.
- **States**: Playing up to the pause, waiting for an answer, answered (correct shows a check and "Correct", incorrect shows a cross and "Not quite"), the reveal with the expert answer, and the next clip.
- **Data needed**: Sequences with an authored trigger time and pressing player, each with a source, built from open-data reconstructions.
- **Accessibility fallback**: The pause point is announced, players can be chosen from a list instead of tapped, and the reveal is written out in text.
- **Built in**: later track.

#### Event Inspector

- **Purpose**: Shows one match event three ways at once: the raw data, the pitch and a table.
- **Inputs and controls**: Select a row in the table, a mark on the pitch or a line of the JSON; the other two views follow. Filters by event type and team.
- **Learning goal**: Understand what event data records, and what it leaves out.
- **States**: No event selected, an event selected and linked in all three views, filtered, an empty filter result ("No events in this window"), and a file that failed validation.
- **Data needed**: Pipeline event tables (Wyscout shippable, StatsBomb local). Long matches use a virtualised table.
- **Accessibility fallback**: The table is the primary view with full keyboard support, and selecting a row announces the event in words.
- **Built in**: later track; the Phase 4 data sample screen links table, chart and pitch the same way.

#### Shot Map and xG Playground

- **Purpose**: Lets the learner change a shot and watch its expected-goals value change.
- **Inputs and controls**: Drag the shot location on the pitch, a slider for the angle, a body-part segmented control, a pressure switch, and a calibration explainer that opens in a panel.
- **Learning goal**: Know what drives xG, why it is a probability and not a verdict, and how calibration is checked.
- **States**: Default shot, a dragged shot with the value updating, calibration panel open, and an out-of-range input (clamped and explained).
- **Data needed**: A small xG model with published coefficients trained in the pipeline, the shots it was trained on with outcomes, and the model's calibration table.
- **Accessibility fallback**: Number inputs for x and y, an announced xG value after each change, and a table of the calibration bins.
- **Built in**: later track.

#### xT Grid Lab

- **Purpose**: Shows how much threat each pitch cell holds and how much a pass adds.
- **Inputs and controls**: Hover or tap a cell to read its value, and drag a pass from one cell to another to see the xT added.
- **Learning goal**: Understand expected threat as a value surface, and value a pass by where it moves the ball.
- **States**: Grid at rest, a cell selected, a pass being dragged, a pass completed with its value, and the grid recomputing.
- **Data needed**: An xT grid computed in the pipeline (socceraction) from open event data, with its grid size and data source in the manifest.
- **Accessibility fallback**: Cells are keyboard-reachable with their values read aloud, and the pass is set by choosing a start cell and an end cell from two lists.
- **Built in**: later track.

#### Pitch Control Live

- **Purpose**: Shows which team controls each part of the pitch, frame by frame, and how moving a player changes it.
- **Inputs and controls**: Drag a player on a tracking frame, step through frames with the playback bar, and a switch for the control surface.
- **Learning goal**: Understand space as something players create and take away, and why off-ball positioning matters.
- **States**: A frame with the surface, a player being dragged with the surface recomputing in a worker, the surface hidden, and a frame still computing.
- **Data needed**: Open tracking frames. The shippable choice is DFL/Sportec (Bundesliga, CC BY); Last Row's Liverpool goals stay local. No open Premier League tracking is shippable. The surface is computed in a Web Worker on a 1 m grid.
- **Accessibility fallback**: A text summary gives the share of the pitch each team controls and what changed after a move; players can be moved by keyboard.
- **Built in**: later track.

#### Pass Network Builder

- **Purpose**: Turns a team's passes in a match into a network of positions and links.
- **Inputs and controls**: Pick a match and a team, set a time window with a two-thumb slider, and set a minimum number of passes per link.
- **Learning goal**: Read a team's structure, its key connectors and its weak links from passing data.
- **States**: Network drawn, window changed, threshold too high ("No links at this threshold, lower it to see more"), and loading a match.
- **Data needed**: Pass events with passer and receiver (Wyscout 2017/18 Premier League, shippable), plus average positions per player for the window.
- **Accessibility fallback**: A table of pass counts between pairs of players, sorted by count, and a text summary of the strongest links.
- **Built in**: later track.

#### Radar/Pizza Builder

- **Purpose**: Builds a percentile radar for a player and shows how the comparison pool changes it.
- **Inputs and controls**: Pick a player, choose the metrics, choose the comparison pool (position, league, minimum minutes), and switch between a radar and a pizza chart.
- **Learning goal**: Read percentiles correctly and see why the comparison pool matters as much as the player.
- **States**: Chart drawn, pool changed with the shapes morphing, a pool too small ("Fewer than 30 players, so percentiles are unstable"), and a metric missing for the player.
- **Data needed**: Per-90 metric tables per player with minutes played, from open event data, and the pool definition in the manifest.
- **Accessibility fallback**: A table of metric, raw value and percentile, with the pool named above it.
- **Built in**: later track.

#### Metric Noise Lab

- **Purpose**: Shows how unstable a metric is when it rests on few minutes.
- **Inputs and controls**: A sample-size slider (minutes played) and a metric picker; the chart redraws repeated samples at that size.
- **Learning goal**: Know that small samples lie, and roughly how many minutes a metric needs before it means something.
- **States**: Small sample with a wide spread, large sample with a narrow spread, and metric changed.
- **Data needed**: Per-match player metrics from open event data, resampled in the browser or pre-computed in the pipeline.
- **Accessibility fallback**: The interval and "n =" are written under the chart and announced when the slider stops.
- **Built in**: later track.

#### Role Signature Explorer

- **Purpose**: Shows what a role looks like in actions on the pitch, and finds players who play it similarly.
- **Inputs and controls**: Pick a role and a player, toggle the action heatmap, and open "find similar players".
- **Learning goal**: Connect a role description to the actions and locations that define it.
- **States**: Role selected, a player's heatmap shown, similar players listed, and too few minutes for a reliable signature.
- **Data needed**: The role definitions from the research registry, per-player action locations, and a similarity model computed in the pipeline.
- **Accessibility fallback**: A list of the top action zones with counts, and the similar players as a ranked table with similarity scores.
- **Built in**: later track.

#### Role KPI Explorer

- **Purpose**: Gives each role its key stats, with a percentile scale and a pitch animation of what each stat looks like.
- **Inputs and controls**: Pick a role, tap a stat to open its percentile scale (good, elite, worrying), and play the short animation of the stat in a match.
- **Learning goal**: Know which numbers matter for which role, and why.
- **States**: Role overview, a stat opened, animation playing or paused, and a stat with no open-data source (labelled, not faked).
- **Data needed**: Role-to-KPI mapping from the role registry, percentile tables, and one authored or reconstructed scene per stat.
- **Accessibility fallback**: Each stat card has a text "why it matters" and the percentile bands as numbers; the animation has a step list.
- **Built in**: later track.

#### Stat Lie Detector

- **Purpose**: Gives the learner a player who looks great or terrible on one stat and asks whether that is real.
- **Inputs and controls**: Open evidence cards (context, team style, minutes, comparison pool), then choose "real" or "misleading" and give a reason.
- **Learning goal**: Question a headline number before trusting it.
- **States**: The claim shown, evidence cards opened one by one, a verdict submitted, and the reveal with the full reasoning.
- **Data needed**: Authored cases built on open-data numbers, each with its source and the hidden context.
- **Accessibility fallback**: The cards are a list of buttons, and the verdict is a radio group with a text box for the reason.
- **Built in**: later track.

#### Player vs Player Court

- **Purpose**: Puts two players in the same role side by side and asks the learner to argue for one.
- **Inputs and controls**: Pick two players, add numbers and pitch clips to a case board by dragging or with an "Add" button, write the argument, and submit it to a rubric.
- **Learning goal**: Build a balanced case from numbers and pitch evidence together.
- **States**: Empty case board, evidence added, argument written, rubric feedback, and a model argument for comparison.
- **Data needed**: Per-player metrics and short scenes for both players, plus the rubric.
- **Accessibility fallback**: Evidence is added from lists, the board is a reorderable list, and rubric feedback is text.
- **Built in**: later track.

#### Signal vs Noise Meter

- **Purpose**: Shows how repeatable each stat is from season to season and how many minutes it needs.
- **Inputs and controls**: Pick a stat to see its season-to-season correlation, and a minutes slider shows where it becomes trustworthy.
- **Learning goal**: Tell stable skills from noise.
- **States**: A stat selected, the slider moved, a stat with too few seasons of data, and a comparison of two stats.
- **Data needed**: Multi-season player metrics from open data; where open data covers too few seasons, published values with a source.
- **Accessibility fallback**: A table of stat, repeatability and minutes needed, with the interval written out.
- **Built in**: later track.

#### Squad Planner

- **Purpose**: Plans a squad by position and role over several seasons.
- **Inputs and controls**: A depth chart where players are dragged into positions, an age-curve view, a contract-expiry timeline, and a succession plan for each position.
- **Learning goal**: Think about a squad as a plan over time, not a list of names.
- **States**: An empty plan, a filled depth chart, a gap flagged (no successor, an expiring contract), and the timeline scrolled to a later season.
- **Data needed**: The squad list with ages and contract end dates typed in with a source, and generic age curves from published research.
- **Accessibility fallback**: Positions are lists with move buttons, and gaps are listed in text.
- **Built in**: later track.

#### Scouting Report Builder

- **Purpose**: A report template that combines data, video notes and character into one scouting report.
- **Inputs and controls**: Sections to fill (profile, data, video evidence, character, verdict), notes dropped in from the Player Scout Card and the Video Note Player, and a grading scale.
- **Learning goal**: Write a professional scouting report that separates evidence from opinion.
- **States**: Blank template, partly filled, complete, and exported.
- **Data needed**: The learner's own notes and grades, plus player metrics from open data where they exist.
- **Accessibility fallback**: A plain form with labelled fields; dropped-in items can also be added from a list.
- **Built in**: later track.

#### Transfer Deal Builder

- **Purpose**: Turns a transfer's terms into a year-by-year cost and an affordability check.
- **Inputs and controls**: Fields for the fee, instalments, add-ons, sell-on, wage, contract length and agent fee, with sliders for the main ones.
- **Learning goal**: Understand amortisation, the profit and loss effect of a signing, and how a squad-cost rule limits a deal.
- **States**: Default deal, edited deal with the charts updating, a deal that fails the squad-cost check (with the reason), and invalid input.
- **Data needed**: The deal terms the learner sets, the amortisation rules, and the Premier League squad-cost rule with its effective date and as-of date.
- **Accessibility fallback**: The year-by-year table is the primary view, and the affordability result is written in words.
- **Built in**: later track.

#### Player Price Lab ("set the number")

- **Purpose**: Lets the learner set an asking price and a walk-away price for a real player.
- **Inputs and controls**: Sliders for age, contract years left, form, league and buyer type; the estimated value range moves. Fields for the asking and walk-away prices, and a list of similar past deals.
- **Learning goal**: See what drives a player's price and how uncertain any valuation is.
- **States**: Default player, adjusted inputs, a price outside the model's range (flagged), and the comparison with past deals.
- **Data needed**: A simple valuation model with its uncertainty, and past deal values typed in by hand with a source link (never scraped).
- **Accessibility fallback**: The value range and the interval are written out and announced, and past deals are a table.
- **Built in**: later track.

#### Sell-or-Keep Simulator

- **Purpose**: Weighs selling a player now against keeping him, over time.
- **Inputs and controls**: A time slider across the player's age curve and value curve, a contract-expiry countdown, and a replacement-cost field; the learner decides sell or keep.
- **Learning goal**: Balance sporting value, book value, profit on sale and replacement cost in one decision.
- **States**: The timeline at today, moved forward, a decision made with its consequences shown, and a contract running out with no sale.
- **Data needed**: Age-curve and value-curve shapes from published research, plus the player's contract and book value typed in with sources.
- **Accessibility fallback**: A table of each season's value, book value and profit on sale, with the consequence in text.
- **Built in**: later track.

#### Wage Structure Builder

- **Purpose**: Designs a squad's wage structure and tests a new signing against it.
- **Inputs and controls**: Wage bands, bonuses and escalators set with fields and sliders; a new signing is dropped into a band.
- **Learning goal**: Understand wage hierarchy, dressing-room fairness, the wage-to-revenue ratio and the squad-cost rule.
- **States**: Default structure, a signing added, a hierarchy breach flagged, and a ratio over its limit.
- **Data needed**: Learner-set wages, an illustrative revenue figure, and the squad-cost rule with dates. Real wages are never scraped.
- **Accessibility fallback**: The hierarchy is an ordered table, and the ratio and breaches are written in text.
- **Built in**: later track.

#### Negotiation Simulator

- **Purpose**: A role-play of buying or selling a player against an AI club or agent with hidden limits.
- **Inputs and controls**: A chat-style exchange of offers and counter-offers, with offer fields for fee, add-ons and wage, and a walk-away button.
- **Learning goal**: Practise anchoring, concessions and walking away, then see what was left on the table.
- **States**: Opening, offers exchanged, deal agreed, walked away, and the debrief that reveals the hidden limits.
- **Data needed**: Authored scenarios with hidden limits, plus an AI model call made only where the learner has set one up.
- **Accessibility fallback**: The exchange is a text log read in order, and every offer is a labelled form field.
- **Built in**: later track.

#### Regulation Navigator

- **Purpose**: Visual flowcharts for transfer and squad rules.
- **Inputs and controls**: A flowchart where each yes or no answer moves to the next step, covering the RSTP, loans, solidarity and training compensation, and the Premier League squad-cost, sustainability and squad rules.
- **Learning goal**: Know which rule applies in a situation and what it requires.
- **States**: At the start, part-way along a path, at an outcome, and a rule marked as changed since the as-of date.
- **Data needed**: Each rule paraphrased from its official document, with the source, the effective date and the as-of date.
- **Accessibility fallback**: The flowchart is also a numbered question list, and the outcome is written in text.
- **Built in**: later track.

#### Session Designer

- **Purpose**: Designs a training drill on a canvas with constraints linked to a game model.
- **Inputs and controls**: Draw the area, place players, cones and goals, and set constraints (space, numbers, touches, scoring rules) with fields; link each constraint to a game-model principle.
- **Learning goal**: Design a session that trains a principle through its constraints.
- **States**: Blank canvas, drill drawn, constraints set, a saved session, and a constraint with no linked principle (flagged).
- **Data needed**: The learner's drill saved as a scene, and the game-model principles from the curriculum.
- **Accessibility fallback**: The drill can be built from a form (area size, player counts, rules), and a text description is generated.
- **Built in**: later track.

#### Load Monitor

- **Purpose**: A weekly training-load chart with periodization overlays.
- **Inputs and controls**: Enter or edit session loads, switch overlays (planned against actual, match days), and pick the metric.
- **Learning goal**: Read training load over a week and a season, and know which load metrics are debated.
- **States**: Empty week, a week filled, an overlay on, and a debated metric selected (labelled "contested" with both views).
- **Data needed**: Illustrative or learner-entered loads. No open Premier League physical data exists, so nothing is presented as real club data.
- **Accessibility fallback**: A table of days and loads, with the contested labels in text.
- **Built in**: later track.

#### Decision Simulator

- **Purpose**: Branching sporting-director scenarios with consequences.
- **Inputs and controls**: A scenario card with two to four choices, a consequence screen after each choice, and a path map at the end.
- **Learning goal**: Practise decisions under trade-offs and see second-order effects.
- **States**: Scenario start, a choice made, a consequence shown, the end of the branch, and a replay of another branch.
- **Data needed**: Authored scenario trees with sources for every factual claim.
- **Accessibility fallback**: Choices are a radio group, and the path map is also an ordered list.
- **Built in**: later track.

#### Concept Map

- **Purpose**: An interactive map of every concept in the course and how they connect, with mastery shown.
- **Inputs and controls**: Pan and zoom, tap a concept for its card, filter by track or role, and jump to the lesson.
- **Learning goal**: See where a concept sits, what it needs first and what it unlocks.
- **States**: Whole map, a concept focused with its neighbours, filtered, and mastery states (new, shaky, known) shown with text labels and icons as well as colour.
- **Data needed**: The concept graph from the research registry and the learner's mastery from the progress store.
- **Accessibility fallback**: A searchable nested list of tracks and concepts with prerequisites and mastery in text.
- **Built in**: later track.

#### Python Cell

- **Purpose**: In-browser Python with football data preloaded, in the same visual style as the rest of the app.
- **Inputs and controls**: A code editor, Run and Stop buttons, a reset, and an output area for text, tables and charts.
- **Learning goal**: Practise the analysis code a data scientist writes, on real football data.
- **States**: Loading Python (with progress), ready, running, output shown, an error with its line, and stopped.
- **Data needed**: Pyodide in a module worker, plus small Parquet or JSON artifacts loaded into its file system per match. Packages not bundled with Pyodide are not available.
- **Accessibility fallback**: The editor is fully keyboard-operable, output tables are real tables, and chart output has a text summary.
- **Built in**: later track.

#### Video Note Player

- **Purpose**: Plays the learner's own clips or YouTube embeds, with time-stamped tags and drawings.
- **Inputs and controls**: Play, pause, seek and frame step, a tag button that stamps the current time, and a drawing panel beside the video.
- **Learning goal**: Capture observations at the moment they happen, tied to the footage.
- **States**: No video chosen, local file playing, YouTube embed playing, a tag added, drawing on, and a source that failed to load.
- **Data needed**: A local file picked by the learner (never copied into the repo) or a YouTube embed. Drawings never sit on top of a YouTube player (API policy); they go on a pitch panel beside it, or over local video only.
- **Accessibility fallback**: The tag list is a table of time and note, every control has a keyboard shortcut, and captions are used when the source has them.
- **Built in**: later track.

#### Watch Gym Player

- **Purpose**: Clip playback with a mission, pause-and-predict prompts and answers given on a pitch panel.
- **Inputs and controls**: A mission card (one to three things to watch), automatic pauses at prompts, tap-on-pitch answers on a schematic panel, a toggle for a "where to look" coaching overlay, and a block timer for longer watches.
- **Learning goal**: Rebuild how the learner watches a match, from following the ball to reading the whole picture.
- **States**: Mission shown, playing, paused for a prompt, answered, the reveal, the block timer running, and a single clip as a one-tap low-energy session.
- **Data needed**: Open-data reconstructions or the learner's local clip, with an authored mission and answers in the Watch Gym data model.
- **Accessibility fallback**: The prompt is text, the answer can be chosen from a list of players or zones, and the reveal is written out.
- **Built in**: Phase 8 (Watch Gym Level 1).

#### Live Watch Notebook

- **Purpose**: A quick note template for watching a full match, which turns into a report draft afterwards.
- **Inputs and controls**: One-tap tags by phase (build-up, press, transition, set piece, key player), each stamped with the match minute, plus a short free note.
- **Learning goal**: Keep structured notes while watching live, without losing the match.
- **States**: Before kick-off, notes being taken, half time, full time, and the report draft generated.
- **Data needed**: The learner's notes only, stored locally.
- **Accessibility fallback**: Large keyboard-operable tag buttons, and the note list read in order.
- **Built in**: later track.

#### Report Writer

- **Purpose**: Templates for tactical, opposition, post-match and scouting reports, with scaffolding that fades.
- **Inputs and controls**: A template picker, sentence starters, a checklist, clips and stills dragged in, rubric self-scoring, and a model answer to compare against.
- **Learning goal**: Write analysis reports to a professional standard, moving from fill-in-the-blanks to a blank page.
- **States**: Template chosen, scaffolded (full, partial, none), draft in progress, self-scored, and compared with the model answer.
- **Data needed**: Templates, rubrics and model answers authored per report type, plus the learner's clips and notes.
- **Accessibility fallback**: A plain text editor with headings, and clips added from a list with their time stamps.
- **Built in**: later track.

#### Speak-It Coach

- **Purpose**: Records the learner explaining something out loud and checks the structure afterwards.
- **Inputs and controls**: A structure prompt (60-second summary, three key points, coach briefing), Record and Stop, a timer, playback, and a rubric checklist.
- **Learning goal**: Explain football ideas clearly and briefly, as a coach or analyst must.
- **States**: Ready, microphone permission asked, recording, recorded, playing back, rubric filled, and microphone blocked (with how to allow it).
- **Data needed**: The audio Blob stored locally in IndexedDB, never uploaded.
- **Accessibility fallback**: A written answer can replace the recording, and the timer is announced at set points.
- **Built in**: later track.

#### Player Scout Card

- **Purpose**: Tracks one player for 90 minutes across on-ball, off-ball, scanning, decision and character signals.
- **Inputs and controls**: Tally buttons per category, a grading scale, and short notes with the match minute.
- **Learning goal**: Watch one player instead of the ball, and grade what you see.
- **States**: Before kick-off, tracking, half time, full time with the grades, and sent to the Scouting Report Builder.
- **Data needed**: The learner's tallies and grades only.
- **Accessibility fallback**: The tallies are labelled counter buttons with their values read aloud.
- **Built in**: later track.

#### Role Map and Readiness Meter

- **Purpose**: Shows every senior role, its path through the concept map, its competency mastery and portfolio status.
- **Inputs and controls**: Pick a role to see its highlighted path, its competencies with mastery, and its portfolio items.
- **Learning goal**: See what each career role needs and how far along the learner is.
- **States**: Overview of all roles, a role selected, the path highlighted, and readiness shown as text and a meter.
- **Data needed**: The role and competency registries, and the learner's mastery and portfolio from the progress store.
- **Accessibility fallback**: A list of roles, each with its competencies and status in text.
- **Built in**: Phase 7 (Role Map overview); the readiness meter later.

#### Matchday Command Centre (head coach)

- **Purpose**: A live simulated match where the learner makes shape changes and substitutions.
- **Inputs and controls**: A match clock with pause, momentum and fatigue panels, live data feeds, a shape changer and a substitutes bench; after the match, a comparison with the expert's choices.
- **Learning goal**: Make in-game decisions under time pressure from data and what the pitch shows.
- **States**: Pre-match, live, paused for a decision, a change made, full time, and the expert debrief.
- **Data needed**: Real event and tracking sequences stitched into a scenario, with authored decision points and expert choices.
- **Accessibility fallback**: The match pauses at every decision, state is given as text, and every change is made through forms.
- **Built in**: later track.

#### Microcycle Planner

- **Purpose**: Plans a training week, or a two-game week, of loads, tactical sessions, analysis meetings and recovery.
- **Inputs and controls**: A week grid where sessions are dragged into days, a load per session, and match markers.
- **Learning goal**: Balance load, tactics and recovery across a week.
- **States**: Empty week, planned week, an overload flagged, and a two-game week.
- **Data needed**: Session types from the curriculum and learner-entered loads.
- **Accessibility fallback**: Days are lists with add and move buttons, and flags are written in text.
- **Built in**: later track.

#### Team Talk and Press Conference Simulator

- **Purpose**: Practises team talks and press conferences on match scenarios.
- **Inputs and controls**: A scenario card, then the learner speaks (recorder) or writes; an AI plays the journalist or the player and asks follow-ups; a rubric gives feedback.
- **Learning goal**: Communicate under pressure with the right message for each audience.
- **States**: Scenario shown, answering, a follow-up asked, the rubric shown, and AI unavailable (falls back to written prompts).
- **Data needed**: Authored scenarios and rubrics, plus an AI model call only where the learner has set one up.
- **Accessibility fallback**: A written mode with the same prompts and rubric.
- **Built in**: later track.

#### Analysis Department Workflow Board

- **Purpose**: The pre-match, in-match and post-match deliverables of an analysis department on one timeline.
- **Inputs and controls**: A timeline board where deliverables are dragged to a day, with an owner and a deadline set for each.
- **Learning goal**: Know who produces what, when, in a professional analysis department.
- **States**: Template week, edited, a missed deadline flagged, and a deliverable with no owner.
- **Data needed**: The deliverable list and roles from the role registry.
- **Accessibility fallback**: A table of deliverable, owner and deadline that can be edited.
- **Built in**: later track.

#### ML Model Lab

- **Purpose**: Trains simple football models in the browser with visual explanations.
- **Inputs and controls**: Pick a task (clustering roles, an xG model, player projection), pick the features, set the main parameters with sliders, and run training.
- **Learning goal**: Understand features, validation and error in football models, and where they mislead.
- **States**: Data loaded, features chosen, training, trained with validation results, overfit flagged, and an error.
- **Data needed**: Small prepared datasets from the pipeline, with Python models in Pyodide or the JavaScript equivalent.
- **Accessibility fallback**: Results as tables (confusion matrix, feature weights, errors) with text summaries.
- **Built in**: later track.

#### Computer Vision Demo

- **Purpose**: Shows how broadcast pixels become pitch coordinates.
- **Inputs and controls**: Step through sample frames, toggle the detection boxes, and toggle the homography to see the frame mapped onto the Pitch Standard.
- **Learning goal**: Understand detection and homography, and why tracking from broadcast has errors.
- **States**: Raw frame, boxes on, mapped to the pitch, and a frame where the mapping fails (explained).
- **Data needed**: Sample frames with an open licence and their pre-computed detections and homography.
- **Accessibility fallback**: A text description per frame and a table of detected players with pitch coordinates.
- **Built in**: later track.

#### AI Scout Assistant Lab

- **Purpose**: An AI drafts a scouting report from data, and the learner fact-checks it.
- **Inputs and controls**: Generate the draft, highlight claims, mark each as supported or not against the data panel, and submit.
- **Learning goal**: Use AI as an assistant and catch its hallucinations.
- **States**: Draft generated, claims marked, all checked, the score with missed errors shown, and AI unavailable (falls back to a stored draft).
- **Data needed**: Player data from open sources, and a stored or generated draft with known planted errors.
- **Accessibility fallback**: Claims are a list with a supported or not radio pair each.
- **Built in**: later track.

#### Data Department Builder

- **Purpose**: Picks providers, tools, hires and a budget, then shows what questions the department can answer.
- **Inputs and controls**: Choose providers, tools and hires from lists, set the budget, and see a question list turn answerable or not.
- **Learning goal**: Understand what a club data department costs and what each piece buys.
- **States**: Empty department, a build in progress, over budget, and the answerable-question view.
- **Data needed**: An authored catalogue of provider types, tools and roles with illustrative costs, labelled as illustrative.
- **Accessibility fallback**: A form and a table of questions with answerable status in text.
- **Built in**: later track.

#### Org Chart and Budget Builder (sporting director)

- **Purpose**: Designs the football department, its staff costs and its reporting lines.
- **Inputs and controls**: Drag roles into an org chart, draw reporting lines, and set salaries against a budget.
- **Learning goal**: Design a football department a sporting director could defend.
- **States**: Empty chart, roles placed, a reporting line missing, over budget, and saved.
- **Data needed**: The role registry and learner-set costs.
- **Accessibility fallback**: The chart is a nested list with move buttons, and the budget is a table.
- **Built in**: later track.

#### Coach Hiring Lab

- **Purpose**: Profiles head-coach candidates with data and runs a structured interview.
- **Inputs and controls**: A candidate list, profile panels (team style, results against expected, player development), and an interview with scored questions.
- **Learning goal**: Hire a coach on evidence that fits the club's model.
- **States**: Candidates listed, a profile open, interviewing, scored, and the shortlist.
- **Data needed**: Team-level metrics from open data for the candidates' past teams, and authored interview questions.
- **Accessibility fallback**: Profiles are tables, and the interview is a form.
- **Built in**: later track.

#### Academy Pathway Planner

- **Purpose**: Plans age groups, player progression, loans and first-team minutes targets.
- **Inputs and controls**: A pathway board by age group, players moved between groups or out on loan, and minutes targets set per season.
- **Learning goal**: Understand how an academy turns players into first-team value.
- **States**: Current pathway, a player moved, a minutes target missed, and a loan in progress.
- **Data needed**: Illustrative or learner-entered academy data, labelled as illustrative.
- **Accessibility fallback**: Age groups are lists with move buttons, and targets are a table.
- **Built in**: later track.

#### Club P&L Dashboard (CEO)

- **Purpose**: Shows a club's revenue streams, costs and squad-cost position, with scenario sliders.
- **Inputs and controls**: Scenario sliders and switches (relegation, a European run, a new sponsor) that redraw revenue, costs and the squad-cost ratio.
- **Learning goal**: Read a club's finances and see how sporting results move them.
- **States**: Baseline, a scenario applied, the squad-cost limit breached, and a scenario reset.
- **Data needed**: Published club accounts typed in by hand with sources and dates, and the squad-cost rule with its effective date.
- **Accessibility fallback**: The figures are tables and every change is summarised in text.
- **Built in**: later track.

#### Quiz / Flashcards / Spaced-Repetition Review

- **Purpose**: Retrieval practice with visual question types and a spaced review queue.
- **Inputs and controls**: Tap on the pitch, arrange a shape, order a sequence, multiple choice and short recall, each graded and scheduled; a capped daily queue.
- **Learning goal**: Remember what was learned, by recalling it on spaced days.
- **States**: Question shown, answered, correct (check and "Correct"), incorrect (cross and "Not quite — here is the answer"), revealed, queue done for today, and a welcome-back state after a break with no backlog count.
- **Data needed**: Items from the lesson specs, and FSRS card and review-log state in IndexedDB with the model version stored on each card.
- **Accessibility fallback**: Every visual question has a keyboard and list-based answer mode, and feedback is text plus icon, never colour alone.
- **Built in**: Phase 6 (retrieval and review queue).

## 6. Lesson templates

This section covers brief section 9.6 (page layouts for the concept, simulation, data lab, case study, regulation, review and capstone lessons). Every template is a sheet from the drawing set (section 2): the shell (a 64 px top bar from 768 px, a 64 px bottom tab bar below it), the Lesson Loop step rail, then the figure, which is the largest region at every width and the first thing after the title. The step's one action sits at the foot of the reading column, and on phone in the thumb zone above the tab bar.

Shared rules for every template:

- **Widths.** 375 px is one column: the figure comes first (pitch upright, building stacked), then the step text, then the action, with a compact step line ("Touch it, step 3 of 7" over seven squares). 768 px is one column with the step rail as a horizontal strip and the figure at about 720 px. 1440 px is the sheet grid: step rail left (200 px, sticky), figure centre, reading column right (320 to 360 px).
- **Focus mode** hides the step rail, lesson time, source title block and Theme button. It keeps the step heading, body, figure, legend, controls, the action, the focus switch and "I'm confused here".
- **Reading order equals visual order.** The DOM order is the order listed below for each width, so keyboard and screen-reader users meet the regions in the same order.
- **Region names used below:** title (`h1` and context line), step (step heading `h2` and body of at most 60 words), figure (pitch, section view, chart or simulation stage, with its playback bar), controls (the step's inputs), read-out (live result, a pixel numeral where it is a number), legend (Notation), source (the title block: source, licence, date) and CTA (the step's one action).
- **One orange.** Each template obeys section 3.1: on a pitch step the ball is the orange; on a step with no ball the one mark the step is about may be.
- **Home and tracks** are not lessons but follow the same sheet. Home is the club building (2:1 isometric from 768 px, a straight elevation on phone; one floor per zone, one window per track, one square per micro-lesson in the window, the next square orange) with the "continue" action under it. Tracks is Section B–B, the club cut open: floors are zones, rooms are tracks, room width is micro-lessons drawn as squares, and on phone the learner's own floor comes first.

### Concept

- **Hosts:** Hook, See it, Touch it and Predict for one idea (a shape, a role, a law).
- **Reference:** the live screen is `/dev/directions/floodlit/tactics` (Lesson Loop step 3, Touch it); the target is `/dev/directions/section/lesson` (City 2022/23, Stones steps into midfield: plan with section line A–A and the section view below).
- **375:** top bar, compact step line, title, figure (upright pitch, then the section view if the step has one), controls full width, read-out, step heading and body, legend (1 column), source, CTA full width in the thumb zone.
- **768:** top bar, step strip, title, figure (horizontal pitch, about 720 px, section view under it), controls and read-out in one row, step, legend (2 columns), source, CTA full width.
- **1440:** top bar; grid `200px minmax(0,1fr) 320px`. Left: the step rail. Centre: title, figure (about 840 px wide) with the section view under it, and the controls and read-out centred under them. Right: step, legend, source, and the CTA at the column foot.

### Simulation

- **Hosts:** Touch it, Predict and Do it, where the learner changes a model and watches the result (xG Playground, Pitch Control Live, Metric Noise Lab).
- **375:** top bar, compact step line, title, figure (the simulation stage), read-out directly under it (the result as a pixel numeral), controls (sliders and toggles stacked, 44 px targets, in the thumb zone), step heading and body, legend, source, CTA.
- **768:** top bar, step strip, title, figure, then controls (left) and read-out (right) in a two-column row, step, legend (2 columns), source, CTA.
- **1440:** top bar; grid `200px minmax(0,1fr) 360px`. Left: the step rail. Centre: title, the figure at full stage width, and the read-out under it. Right: step, controls grouped under a heading, legend, source, CTA. The controls sit beside the figure, so each change can be seen without scrolling.
- **Predict:** before a reveal the controls lock, the learner commits a guess, and the answer marker then draws in over `--duration-draw`.

### Data lab

- **Hosts:** See it, Touch it and Do it, with real data (event tables, metrics, charts linked to the pitch).
- **Reference:** the live screen is `/dev/directions/floodlit/data` (Lesson Loop step 2, See it); its Section redraw is a Phase 12 task on the same data.
- **375:** compact step line, title, figure (upright pitch and its playback bar), read-out (figures stacked in one raised panel, pixel numerals), step heading and body, chart (343 px wide), table (3 columns, no sideways scroll), legend, source, CTA.
- **768:** step strip, title, context, figure and playback bar, read-out (figures in a row), step, chart, table, legend (2 columns), source, CTA.
- **1440:** grid `200px minmax(0,1fr) 360px`. Left: the step rail. Centre: title, context, figure and playback bar, and the chart at full stage width. Right: step, read-out (figures stacked), event table, legend, source, CTA.
- **Linking:** the chart, the table and the pitch select the same event (section 7). Data credit (provider and licence) is always in the source title block.

### Case study (scrollytelling)

- **Hosts:** Hook, See it and Connect it, through a real match story told in short text steps beside one figure.
- **375:** title, then the figure pinned at the top (at most 45 % of the viewport height) with the text steps scrolling under it; a step that needs the full figure unpins it.
- **768:** title; the figure is pinned at the top (at most 50 % of the viewport height), with the text steps scrolling under it.
- **1440:** title across the sheet; the figure is pinned in the centre column, with the text steps in the right reading column and the step rail left.
- **No scroll-triggered motion.** Scrolling never fires a reveal or an animation. Scroll position may only scrub the pinned figure: each text step maps to one figure state, and the scroll between two steps moves the figure between them, exactly reversible, on the scene clock (section 3.6, STYLE.md §5). Every step also has a "Show this on the pitch" button that sets the same state, so nothing depends on scrolling. Under reduced motion the figure jumps to each step's state.

### Regulation

- **Hosts:** See it, Do it and Lock it in, for a law or a rule (offside, transfer rules, squad-cost rules).
- **Date line:** every regulation screen shows a date line under the title: "Effective from {date} · As of {date}", with the official source in the source title block. A rule that changed after its as-of date is flagged on the screen.
- **375:** title and date line, compact step line, figure (a flowchart drawn as a section through the rule's steps, or a pitch situation), controls (the yes or no answers), step heading and body, source, CTA.
- **768:** title and date line, step strip, figure, then controls and the outcome read-out in one row, step, source, CTA.
- **1440:** grid `200px minmax(0,1fr) 360px`. Left: the step rail. Centre: title, date line and figure. Right: step, the rule card (the rule paraphrased in plain words, with a link to the official text), controls, read-out, source, CTA.

### Review

- **Hosts:** Lock it in, outside a lesson: the spaced-repetition queue.
- **Queue rules:** the queue is capped per day; one card fills the screen; there is no backlog count and no "you missed" message. After a break, a warm "welcome back" card offers one easy first step, and the overflow is quietly rescheduled. A 3 to 5 minute low-energy session counts as a full day.
- **375:** top bar, progress as squares (one per card today, filled when done) with "Card 4 of 12 today" for screen readers, card (question with its figure), answer controls in the thumb zone, feedback (icon and words), Next.
- **768:** the same order, with the card's figure at up to 720 px.
- **1440:** a centred column of at most 720 px holding the card, controls and feedback. No step rail (a review is not a Lesson Loop), and a quiet "Stop for today" link at the top right.

### Capstone

- **Hosts:** Do it and Connect it at the end of a chapter or track: a brief, real work and a rubric (a scouting report, an opposition analysis, a deal).
- **375:** title, the brief (what to produce, by what standard), the workspace (the relevant component from section 5), the rubric as a checklist, submit, then the model answer for comparison.
- **768:** title, brief, workspace, and the rubric under the workspace; the model answer opens beside the learner's work in two columns after submitting.
- **1440:** grid `200px minmax(0,1fr) 360px`. Left: the chapter steps. Centre: the workspace at full stage width. Right: the brief, rubric and submit. After submitting, the right column shows the model answer and the self-score.

## 7. Data-viz standards

This section covers brief section 9.7 (chart choice, axis and label rules, annotation style and uncertainty display). Charts follow the same rules as the pitch: one idea, labels next to the marks, nothing that relies on colour alone, drawn in the same chalk line system. A chart beside a moving figure shares its driver value and its phase colours, and scrubbing either one moves both (ADR 0012).

### Form choice

Pick the form from the question, not from the data:

| The question | The form |
|--------------|----------|
| How many? (a count under about 40) | One mark per unit: squares in a row or a block, filled for one state and outline for another |
| How do a few values compare? | Bars (horizontal when the labels are long) |
| How does a value change over time or over a sequence? | A line, or bars when the steps are discrete actions |
| How are values spread? | A dot strip or a histogram, never a pie |
| How do two measures relate? | A scatter with direct labels on the points that matter |
| Where on the pitch? | The Pitch Standard (dots, zones, density, one dither field for space), never a chart pretending to be a pitch |
| How far, how deep, how wide? | A dimension line on the figure, with its value in mono |
| Parts of a whole | A single stacked bar, at most five parts |
| A player profile against a pool | A percentile radar or pizza with the pool named (section 5, Radar/Pizza Builder) |

**One mark is one unit.** 14 shots are 14 marks; 47 tracks are 47 windows. When a count passes about 40, one mark stands for a stated number of units and a mono label says so ("one square = 5 micro-lessons"); the scale never changes inside one figure. No 3D, no donut or pie for comparisons, no dual axes, no decorative chart junk.

### Colour by job

Colour comes only from the data scales in section 3.1, chosen by job: categorical for identity, sequential for magnitude, diverging for polarity around a meaningful middle. A series about a team wears that team's colour (categorical slots 1 and 2). More than three series fold into "Other" or become small multiples. Orange marks at most the one datum the step is about, and only when no pitch with a ball is in the same view. Worn chalk (`--data-cat-other`) is for context, colour for the thing the learner should look at.

### Axes and labels

- **One axis per chart.** Never two y-axes on one chart; split it into two charts that share the x-axis.
- **Bars start at zero.** A bar's length is its value, so a bar axis always includes zero; a negative value goes below the zero line. Lines and dots may use a tighter range, and the axis says so.
- **Label the axis with its unit and direction** in words ("Metres toward Liverpool's goal"), in the label size, in ink-muted.
- **Few gridlines**, as a hairline or a dot row, at round steps (for example every 10 m). No border around the plot; the sheet frame is enough.
- **Numbers** use the mono face with tabular numerals, one sensible precision for the whole chart, the minus sign U+2212 and a unit. The one result number of a step is a Geist Pixel numeral.
- **Direct labels instead of legends** when there are three series or fewer. A single-series chart has no legend box; its title names the series.

### Annotation

Put the explanation on the chart, next to the mark it explains, not in a distant paragraph. Direct labels go on at most two marks per chart: the ones the step is about. An annotation is short (a value and what it means), uses the label size, sits on a chip when it crosses a line, and never covers another mark. Numbered callouts follow the pitch rules (section 4).

### Uncertainty

- Show an interval whenever one exists: an interval bar on a point, a band around a line (a hatched band, never a gradient). A point estimate is never shown alone when its interval is known.
- Always show the sample size as "n =" next to the chart or in its caption.
- Small samples say so in words ("Fewer than 30 players, so percentiles are unstable"), and the Metric Noise Lab (section 5) teaches why.
- Model outputs (xG, xT, valuations) are labelled as estimates, with the model and its data source in the source title block.

### Hover layer and table view

- **Hover and focus** show the same tooltip: a short title, the mark's label and its value with the unit. Every mark is reachable by keyboard; hovering or focusing never moves a clock or changes the lesson.
- **Table view.** Every chart has a table with the same numbers, as a real `<table>` with a caption. At 375 px the table can replace the chart through a tab, and it never scrolls sideways.
- **Linked views.** When a chart, a table and a pitch show the same events, selecting one highlights the same item in the other two.

### Worked example: "Metres forward, per action"

The live data-lab reference screen (`/dev/directions/floodlit/data`) follows every rule above, and its Section redraw keeps the numbers:

- Vertical bars, one per action (1 to 10), so the steps are discrete.
- One series in the team A colour, with no legend box because the title names the series.
- A zero baseline with negative values below it, running from −20 to +35 m with gridlines every 10 m.
- A y-axis label that names the unit and the direction: "Metres toward Liverpool's goal".
- A direct label on one bar only: "+31.5 m, Mangala to De Bruyne".
- A keyboard tooltip per bar ("Action 6", "Mangala to De Bruyne, pass", "+31.5 m at 9.7 s").
- The ten-row event table as its table view, linked to the pitch: focusing a bar or row highlights the event on the pitch, and Enter seeks the clock to it.
- Every number is computed from the published scene file and tested, never typed.

## 8. Quality bar

This section covers brief section 9.8 (how every screen is reviewed: screenshots at 3 widths, the taste rubric, accessibility and the performance budget). A screen is shippable only when the machine review passes and an independent reviewer agrees (QA-02).

### The review command

`npm run review:screens -- <route> [--widths 375,768,1440] [--theme light|dark|both] [--port <n>] [--states <query,query>] [--fixtures]`

- **Server.** Routes under `/dev/` are reviewed on the Vite dev server (they are compiled out of the study build); every other route on `vite preview`. If no server answers, the command starts one and stops it afterwards.
- **`--fixtures`** reviews the fixtures build (`dist-walker`, port 4175), the only build that holds the test lessons. The step word count skips `[data-claim-meta]`, `pre` and `code`.
- **Capture.** Chromium (installed Chrome, then Edge, then the bundled Chromium), full page, at each width (heights 812, 1024 and 900), each theme and each `--states` query. At 375 px it also captures deuteranopia and achromatopsia emulations.
- **Output.** `test-results/review/<route-slug>/` holds `report.json`, `report.md` (its first line is `REVIEW: PASS …` or `REVIEW: FAIL …`) and the screenshots. Nothing in it is committed.
- **Exit codes.** `0` pass (warnings allowed), `1` at least one FAIL, `2` the review could not run (no server, no browser, or the taste skill missing).

### Checks

Every check reports pass, fail or warn for each width and theme. A `fail` check fails the review; a `warn` check is listed and must be looked at by the reviewer.

| Check | Severity | Pass condition |
|-------|----------|----------------|
| `no-overflow` | fail | No horizontal scroll at any width, and none at 320 px for a 375 run |
| `tap-size` | fail | Every control outside running text is at least 44 by 44 px and at least 8 px from the next |
| `focus-visible` | fail | Tabbing through the first 40 focusable elements, each shows a ring of at least 2 px with 3:1 against its surroundings |
| `text-contrast` | fail | Every text node has at least 4.5:1 against its background (3:1 for large text) |
| `token-colours` | fail | Every computed colour, background, border, fill and stroke is a token value of the active theme |
| `no-hex-in-source` | fail | No hex or `rgb(` literal in `src/**/*.{ts,tsx}` (the generated `tokens.css` is exempt) |
| `banned-gradient` | fail | No linear, radial or conic gradient in any background |
| `banned-glass` | fail | No `backdrop-filter` other than `none` |
| `banned-emoji` | fail | No emoji in visible text or in an `aria-label` |
| `banned-stripes` | fail | The pitch field is one flat `--pitch-surface` fill, with no pattern or image |
| `banned-transition-all` | fail | No computed `transition-property: all` |
| `banned-eyebrow` | warn | No uppercase text with letter-spacing above 0.05em |
| `card-grid` | warn | No three or more identical sibling boxes in a grid |
| `arrow-suffix` | warn | No button or link text ending in an arrow |
| `legend-present` | fail | When a pitch glyph is drawn, a visible Notation legend is on the page |
| `step-words` | fail | Text inside a lesson step is 60 words or fewer |
| `reduced-motion` | fail | With reduced motion emulated, nothing animates or transitions above 0 ms and nothing moves before input |
| `font-local` | fail | No request leaves localhost, and every family in the active token set is loaded |
| `heading-order` | fail | One `h1`, and headings descend one level at a time |
| `control-names` | fail | Every button, link and form control has an accessible name; icon-only buttons have an `aria-label` |
| `taste-layout` | fail | The taste-skill layout checker reports no finding outside the ignore list (mapping below) |
| `taste-copy` | warn | The taste-skill copy linter reports no FAIL finding; its warnings are listed (a FAIL finding fails the review) |

### Taste-skill mapping

The `design-taste-frontend` skill's layout checker (`check.mjs`) and copy linter (`copy-lint.mjs`) run inside every review. The skill is written for landing pages, so its findings are mapped to app-screen severities:

- **FAIL:** `overflow-x` and `spill`, the only layout findings that are real defects on an app screen.
- **Ignored**, each listed in the report with its reason:

| Ignored layout id | Reason |
|-------------------|--------|
| `edge-left` | landing-page rule, not an app-screen rule |
| `container` | landing-page rule, not an app-screen rule |
| `hero-*` | landing-page rule, not an app-screen rule |
| `screen-short` | landing-page rule, not an app-screen rule |
| `screen-height` | landing-page rule, not an app-screen rule |
| `section-height` | landing-page rule, not an app-screen rule |
| `one-section` | landing-page rule, not an app-screen rule |
| `neighbour*` | landing-page rule, not an app-screen rule |
| `moment-none` | landing-page rule, not an app-screen rule |
| `hero-enter` | landing-page rule, not an app-screen rule |
| `photo-*` | landing-page rule, not an app-screen rule |
| `fold-*` | landing-page rule, not an app-screen rule |

- **WARN:** every other layout finding.
- **Copy:** a copy-lint FAIL fails `taste-copy`; its warnings are listed.
- **Primary theme only.** The skill runs once per review, at the token set's primary theme (dark for both Floodlit and Section), because one run takes about 20 seconds.
- **Local only.** `.claude/skills/` is denied by the repo guard, so the skill exists only on the learner's machine. CI cannot run it; without the skill the command exits 2. CI covers the review module's pure logic with unit tests instead.

### The independent reviewer

The machine verdict is necessary, not sufficient. For a lesson screen, QA-02 needs both a machine PASS and a reviewer pass. The reviewer is an agent that did not build the screen and has not read its plan or code. It reads the screenshots at the three widths, the colour-vision captures and the report, and judges them against the Phase 10 rubric (ADR 0032): teaches before words, follow the orange, one drawing system, distinctive, phone redrawn, legibility, purposeful motion, brand fit, data as marks, cost and risk. It records its verdict in the report's `reviewer` block: `status` (`pass` or `fail`), its id, and notes with one line of evidence per problem.

### Accessibility

- **Every screen:** keyboard paths for every interaction, visible focus (`focus-visible`), reduced motion (`reduced-motion`), contrast (`text-contrast` and the palette gate), names for every control (`control-names`), heading order, and colour never the only cue (team identity by fill, events by line style, states by icon and word).
- **Lessons (QA-03):** axe-core assertions on every lesson page, plus a keyboard-only and reduced-motion pass in the generic lesson walker.
- **Figures:** every drawing has a text equivalent (an `aria-label` that states what it shows and its live numbers, or a table view), a figure that scrubs with scroll also has buttons that set each state, and a drag always has a single-pointer and keyboard alternative.
- **Touch:** 44 by 44 px targets, 8 px apart, primary actions in the thumb zone, nothing under the tab bar or the safe areas (STYLE.md §6).

### Performance budget

| Budget | Limit | Checked by |
|--------|-------|------------|
| Fonts | 200 KB of WOFF2 in total (Section: 147.7 KB with Geist Pixel; Floodlit, live until Phase 11: 121 KB) | `npm run fonts -- --check` |
| Initial route JavaScript | 220 KB gzip, with lazy labs (DuckDB, Pyodide) and the lazy progress chunks (ts-fsrs, dexie-export-import) excluded | the build report, and the walker from Phase 5 |
| Lesson route JavaScript | 300 KB gzip: every `.js` file a `/learn/:id` cold load fetches until screen 1 is interactive | the walker (gzip of the loaded files in `dist-walker/`) |
| Lesson MDX chunk | 20 KB gzip for one lesson | the walker (`dist-walker/.vite/manifest.json`) |
| Interaction chunk | 60 KB gzip for one interaction, own code, shared vendor excluded | the walker (same manifest) |
| Largest contentful paint | 2,500 ms on a `/learn/:id` cold load, median of 3 | the walker |
| Long-task total | 200 ms: the sum of (duration minus 50 ms) over long tasks, median of 3 | the walker |
| Layout shift | CLS below 0.1 (fonts preloaded, `font-display: swap`, pitch height fixed by its aspect ratio) | the walker from Phase 5 |
| Interaction latency | 200 ms for the slowest input event in the pointer pass; warn only in Phase 5, fail from Phase 7 | the walker |
| Pitch playback | 60 fps: mean frame work at most 6 ms, p95 frame interval at most 20 ms | `npm run check:pitch` |
| Figure marks | About 2,000 SVG nodes per figure; denser marks (season density, the one dither field) go to the Canvas layer | the independent reviewer and `npm run check:pitch` |

### Screenshots and design citations

- **Three widths, every visual change.** A change to a screen, a primitive or a figure is reviewed from screenshots at 375, 768 and 1440 px in the primary theme (plus the 375 first fold, 375 by 812), taken with `npm run review:screens`. They are attached to the pull request as artefacts, never committed outside `tests/visual/__baselines__/`.
- **Cite the rule.** A pull request that changes a file under `src/ui/`, `src/styles/`, `src/pitch/` or `src/inkworks/`, or any `content/**/lesson.mdx`, cites in its description at least one section it follows, written `DESIGN.md §3.1`, `STYLE.md §5` or `BRAND.md §4`. The `design-cite` CI job (`scripts/design/check-pr-design-cite.ts`) fails the pull request when no citation is present or when a cited section does not exist. A change that needs a new token or pattern updates this document (or STYLE.md or BRAND.md) in the same pull request and cites the new section.

### Visual baselines

- Visual tests are tagged `@visual` and run only on Linux CI, in the official Playwright 1.65.1 image (`mcr.microsoft.com/playwright:v1.65.1-noble`). Fonts and anti-aliasing differ between Windows and Linux, so CI is the single source of baselines.
- A local Windows run never writes a baseline: `updateSnapshots` is `none` unless both `CI` and `UPDATE_BASELINES=1` are set.
- New baselines come only from the manual `update-snapshots` workflow, which commits the Linux images under `tests/visual/__baselines__/`.
- The visual job is not one of the required branch-protection checks.

### Environment variables

| Variable | Effect |
|----------|--------|
| `REVIEW_PORT` | Port of the server `review:screens` and Playwright use; a port other than 5173 starts Vite with `--bypass-lock` so it can run beside the learner's own dev server |
| `REVIEW_CHANNEL` | The browser channel to use (`chrome`, `msedge`); unset tries Chrome, then Edge, then the bundled Chromium |
| `REVIEW_START_TIMEOUT_MS` | How long the review waits for a server it started (default 60000) |
| `CHROME_PATH` | Chrome executable for the taste-skill layout checker when Chrome is not in its default place |
| `UPDATE_BASELINES` | Set to `1` together with `CI` to let the visual project write baselines (only in the `update-snapshots` workflow) |
| `CHECK_PITCH_PORT` | Port for `npm run check:pitch` |
| `CI` | Marks a CI run: the bundled Chromium, one worker, the HTML report, and `@visual` tests enabled |
