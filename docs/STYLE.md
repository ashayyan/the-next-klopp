# Style rulebook

This document has one job: to say how to build things in the Chalk Section look, step by step, so two people (or two agents) draw the same figure the same way. It is the implementation companion to [`DESIGN.md`](DESIGN.md), which holds the contract and the tokens, and to [`BRAND.md`](BRAND.md), which holds the identity. Where this file and DESIGN.md disagree, DESIGN.md wins and this file is fixed in the same pull request. Cite a section as `STYLE.md §N` in a pull request that follows it.

Every rule here uses tokens by name. A hex value, a pixel size or a duration that is not a token or a multiple of the 4 px cell is a review finding.

## 1. How to build a figure

A figure is any drawing that teaches: a pitch, a section, the club building, a chart, a dimensioned diagram. Build it in this order and stop when the idea reads.

1. **Name the one idea.** Write it as one sentence before drawing ("City's back line steps up 11 m when they have the ball"). If you need two sentences, you need two figures.
2. **Pick the projection** that shows that idea with the fewest marks (section 2). Depth and height: a section. Positions and space: a plan. Something you climb or enter: the isometric building or an elevation.
3. **Draw the structure in chalk.** Frame, ground line, pitch markings, floor lines: 1 px or 1.5 px (section 3). Structure never carries colour.
4. **Add the data as marks.** One mark per unit (a disc per player, a square per micro-lesson, a window per track). Marks use blue for team A and information, chalk outline for team B and for "to come", chalk fill for "done".
5. **Make one thing orange.** The thing the learner should follow (section 4). If nothing in the figure is the thing to follow, nothing is orange.
6. **Dimension what matters.** A true value in metres, seconds or counts on a dimension line or a mono label, only for the quantity the idea is about.
7. **Label as coordinates.** Mono capitals, short, placed on the drawing, never a sentence inside the figure (section 7).
8. **Write the text equivalent.** An `aria-label` that says what the figure shows and its live numbers, or a table view.
9. **Wire one driver value.** Everything that can change is a function of one value (`t`, a step index or a scroll progress) so it can be stepped, scrubbed and tested (ADR 0012, section 5).
10. **Draw the phone version.** Not the desktop figure scaled: re-place labels, turn the pitch upright, stack the building (section 6).

A figure is SVG for anything interactive or under about 2,000 nodes, and the Canvas layer for anything denser (season density, the dither field). React owns the DOM; D3 is used for maths only (scales, paths, interpolation).

## 2. Projections

Five projections are allowed. Each has one job; do not use one for another's job.

**Plan (from above).** The pitch, a zone map, a floor plan. North-up is the canonical metre space of the Pitch Standard: x along the touchline, y across, origin at the top-left corner. On phone the plan turns upright with the one view matrix (DESIGN.md §4); never rotate data by hand.

**Elevation (from the side, no depth).** A standing player, the club building on phone, Libero. Draw verticals as verticals and keep heights to scale with one another. A building elevation is floors stacked bottom to top, with the ground line at the bottom and the learner's current floor marked.

**Section (cut through, from the side).** The team or the club cut open along a named line. Rules:

- The plan carries the section line: a 1 px chalk line with short end bars and the section name at each end (`A`, `A`), mono capitals.
- The section view sits directly under (or beside, on wide screens) the plan, with the same horizontal scale, and its title names the cut (`SECTION A–A`).
- Cut material is hatched: 45-degree lines, 1 px `--ink-muted`, 14 px apart along the ground. Hatching means "cut ground" and nothing else.
- Things beyond the cut are drawn in `--ink-muted`; things on the cut in chalk or blue.
- A live dimension spans what the section measures (`CITY DEPTH 42.3 m`).

**2:1 isometric (the club building only).** The one isometric view in the app. Use the dimetric "pixel" isometric: one unit along x moves `(+s, +s/2)` on screen, one along y moves `(-s, +s/2)`, one along z moves `(0, -s)`:

```ts
const iso = (x: number, y: number, z: number, s: number, o: { x: number; y: number }) => ({
  x: o.x + (x - y) * s,
  y: o.y + ((x + y) * s) / 2 - z * s,
});
```

Lines run at 26.57 degrees (a 2:1 slope), which renders crisp on the pixel grid. Hidden edges are not drawn. Windows are squares on the facade in the same projection. Below 768 px the building is redrawn as an elevation, not shrunk. Any new isometric view needs a written reason added here first.

**One-point perspective (rare).** Only for a view from a real viewpoint the lesson is about: the goalkeeper's view of a wall, a camera angle in a video lesson. One vanishing point on the horizon line, the horizon at eye height, everything else chalk line. Never for decoration, never two vanishing points, and never combined with the isometric building on one screen.

**Not allowed:** three-point perspective, free 3D rotation, oblique projections, and mixing two projections inside one drawing. A screen may show two projections side by side (plan and section) when they share a scale and a driver value.

## 3. Strokes, cells, hatching and fields

**Stroke bands.** Four widths, set on the element with `vector-effect: non-scaling-stroke` so they stay the same on every screen:

| Band | Width | Used for |
|------|-------|----------|
| Hairline | 1 px | Frames, rules, the dot grid, hatching, dimension lines, leaders, section lines, gaps to the answer |
| Detail | 1.5 px | Pitch markings, icons, building outlines, slider tracks, dashed zone edges |
| Structure | 2 px | Event lines (pass, run, carry), shape lines, the ground line of a section, team B rings, answer and highlight rings |
| Emphasis | 3 px | Shots, and the one stroke a step is about |

Round joins everywhere; round caps on free lines and icons, butt caps on dimension lines so the end ticks sit exactly. A line that should look thinner in a small slot uses the next band down, never a fractional width.

**The pixel cell.** Pixel details (Libero's eyes and mouth, the ellipsis, progress squares, the favicon) sit on a 4 px cell: sizes and positions are multiples of 4, with `shape-rendering: crispEdges` on cell rects. A data square (one micro-lesson) is one cell or a whole multiple of cells, with a 1 cell gap: 8 px squares with 4 px gaps on wide screens, 12 px squares with 4 px gaps on phone so they can be tapped as a group.

**Hatching.** 45-degree 1 px lines in `--ink-muted` for cut ground in a section; 45-degree 1 px lines in the data colour, 6 px apart, for an uncertainty band or a "done" fill on a large area. Never as texture, never on the pitch field.

**The dot grid.** On a pitch, a 1 px dot every 5 m in `--label-border`, drawn on the bottom SVG layer under every glyph. On a sheet, an optional dot every 24 px marks the layout grid on wide screens only.

**One dither field, at most, per view.** Ordered (Bayer 4 by 4) dither for space on the pitch: pitch control, threat, reach. Rules:

- Canvas only, never SVG rects; computed in a worker when it changes per frame.
- Quantised to four or five density steps in one hue (blue for information, team colour for a team's control), cells of 4 px on wide screens and 6 px on phone.
- Under every glyph and every label; a label that crosses the field sits on a `--label-bg` chip.
- Only when the lesson is about space. A dither field that is decoration is a review finding.

## 4. Colour inside a figure

Follow the orange (DESIGN.md §3.1), applied:

- **Chalk** (`--ink`) for structure and for team B; **worn chalk** (`--ink-muted`) for things beyond a section cut, secondary lines and hatching; **blue** (`--team-a`, `--zone-line`) for team A, zones and information; **orange** (`--accent`, `--ball-fill`) for exactly one live thing.
- Decide the orange first, then check the whole screen: the page chrome, other figures and the read-out must not contain a second orange. A view with a pitch and a ball has no other orange mark.
- The learner's position on home or tracks is the orange; a separate "you" dot beside it is a second orange and is not allowed (the Section defect in REBRAND.md §5).
- Text is never orange. A label next to the orange thing is chalk.
- Done and to come differ by fill (filled chalk against chalk outline), never by colour alone. Success and danger always carry an icon and a word.
- **Card mark.** A disciplinary card is a 3:4 chalk outline rectangle. A caution is hatched at 45 degrees with 1 px `--ink-muted` lines; a sending-off is solid `--ink`. Each is named in words beside the mark. No yellow or red hue enters the figure.

## 5. Writing a motion sequence

Every sequence is a function of one driver value, uses the duration and easing tokens (DESIGN.md §3.6), can be reversed at any point, and renders its end state under reduced motion.

**State changes (a toggle, Next, Play).** Animate the driver, not the elements. The figure reads its state from the driver on every frame:

```ts
// t runs 0 → 1 between two figure states; the figure is a pure function of t.
const t = useMorphClock(state === "with" ? 1 : 0, anchor); // --duration-morph, --ease-morph
const pos = blend(FROM, TO, t);
```

Switching back mid-morph turns the clock around from its current value; it never jumps or restarts.

**Scroll-scrubbed pinned figures.** For a case study or a long figure, scroll position is the driver:

```ts
const ref = useRef<HTMLElement>(null);
const reduce = useReducedMotion();
const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
useMotionValueEvent(scrollYProgress, "change", (p) => {
  const step = stepAt(p); // which text step is in view
  clock.seek(reduce ? stepTime(step) : timeAt(p)); // reduced motion: snap to the step's state
});
```

- The figure is pinned (`position: sticky`) inside its section; the text steps scroll beside or under it.
- Scroll maps to the figure's own clock linearly; the clock applies the meaning (ball linear, runs eased). Scroll itself is never eased or smoothed, so the figure is exactly reversible.
- Each text step also has a button that sets the same state, so nothing depends on scrolling.
- Nothing outside the pinned figure moves with scroll. No reveal fires on entering the viewport.

In a lesson, the text steps are `<Beat t="…" label="…">` blocks inside one `<Step>` with one `<Visual>` of an authored scene, at most four per step (ADR 0039).

**Order and timing.** Things move in the order the text explains them: structure (already drawn), then the mover, then its effect, then the measurement. Stagger related marks by `--duration-press` (80 ms) at most; a sequence never runs longer than `--duration-scene` (1000 ms) without a step the learner can stop at. Line art draws along its own length (`pathLength="1"`, dash offset from 1 to 0 over `--duration-draw`).

**UI motion.** `opacity` and `transform` only, properties listed (never `transition: all`), `--ease-ui`. Press feedback `scale(0.97)` over `--duration-press`; overlays enter from `scale(0.97)` at their trigger's side (`transform-origin`) over `--duration-panel`. Hover effects only inside `@media (hover: hover) and (pointer: fine)`. Write per-frame values to `ref.current.style` or a motion value, not to React state, when a drag or scrub runs at 60 fps.

**Reduced motion.** Duration 0 ms: the figure is drawn complete in its current state, a state change swaps at once, a scrubbed figure shows each step's state, Libero's mouth stays closed. Nothing is hidden waiting for an animation that will never run (the first frame is always legible).

**Never.** Loops, autoplay, parallax, marquees, typewriter text, bounce or elastic easing, blur-in, a loader before the first view, motion on a keyboard-driven step change.

## 6. Responsive and touch

- **Redraw, do not shrink.** At each width ask what the figure should be, not how small it can get. The pitch is upright below 480 px of stage width; the building is an elevation below 768 px; tracks wrap as a wall elevation with the learner's own floor first; labels stay at their full size and move instead.
- **Widths.** Design at 375, 768 and 1440 px and check 320 (no sideways scroll) and 1024. Content is at most 1280 px wide.
- **The figure first on phone.** The first 375 by 812 screen shows the title and the figure; the paragraph comes after it.
- **Targets.** 44 by 44 px or more for every control outside running text, 8 px apart. On a pitch, a draggable player keeps a 22 px visual with a 44 px hit area where neighbours allow. Tab bar items are 64 px tall.
- **Thumb zone.** On phone the navigation is a bottom tab bar and the step's one action sits in the lower third of the screen, above the tab bar. Nothing important sits only in the top corners.
- **Safe areas.** Pad fixed bars with `env(safe-area-inset-bottom)` (and the side insets in landscape). Content scrolls under nothing: the last control clears the tab bar.
- **Touch behaviour.** `touch-action: manipulation` on controls; `touch-action: none` only on the element being dragged; text selection off during a drag; `overscroll-behavior: contain` in sheets and dialogs. Every drag has a tap and a keyboard alternative (arrow keys nudge 1 m, Shift plus arrow 5 m). A law demo whose verdict changes at a 0.05 m band nudges 0.1 m per arrow and 1 m with Shift, instead of 1 m and 5 m.
- **Pointer and hover.** Nothing is reachable only by hover. Hover styles are gated by `(hover: hover) and (pointer: fine)`.

## 7. Labels and numbers

- **Mono micro-labels are coordinates.** Inside a figure or its title block, labels are Geist Mono capitals that state a place, a size or a name: `SECTION A–A`, `STONES 52.5, 30.0`, `105.0`, `Z1 THE GAME`, `SHEET 03`. They are 12 or 13 px minimum, tabular, with letter-spacing of 0.08 to 0.14 em, in chalk or worn chalk on a chip when they cross a line. They are never a sentence, never decoration above a heading, and never the only way to read a value (the figure's text equivalent carries it too).
- **Numbers as glyphs.** The one result of a step is a Geist Pixel numeral (48 px on phone, 72 px from 768, 96 px from 1280) with its unit in mono capitals beside or under it: `23` `M MOVED`. A count the learner should feel is drawn as marks (DESIGN.md §7), with the number in mono next to the marks.
- **Precision.** One sensible precision per figure: metres to 0.1 on the pitch, percentages to whole numbers, money to the level the source gives. The minus sign is U+2212, scores take an en dash ("5–0").
- **Titles.** Condensed display capitals only for four words or fewer ("SECTION B–B", "THE CLUB"); otherwise sentence case.
- **Long names.** Wrap or abbreviate with the full name in the accessible label; never clip a name with an ellipsis inside a figure (the Blueprint defect in REBRAND.md §5).

## 8. Copy and microcopy

The voice is BRAND.md §3. These are the working rules for every string on a screen.

- **Plain words.** Prefer the short common word: "use" not "utilise", "start" not "commence", "about" not "approximately". Football terms are allowed and are explained the first time a lesson uses them.
- **Short sentences.** One idea per sentence, about 15 words on average and 25 at most, the active voice. A step body is 60 words or fewer.
- **Say what to do.** Instructions are imperative and name the control and the result: "Drag Stones forward and watch the depth change", not "You can try dragging the player".
- **Buttons are a verb and an object:** "Check my answer", "Show this on the pitch", "Continue to Predict". Never "Submit", "Click here" or an arrow suffix.
- **Feedback is specific.** "Correct. The back line moved 11 m up." / "Not quite. Your line is 6 m too deep; the answer is shown in green." Icon plus word, never colour alone.
- **Errors** say what happened and the next step, without blame: "The goal data didn't load. Run npm run data, then reload this page."
- **Empty states** say what will appear and how to get it: "No marks to explain yet."
- **No guilt, no hype, no streak language.** Never "You missed", "Don't lose your streak", "Hurry", "Amazing!", "Crush it", "Oops". No exclamation marks. After a break: "Welcome back. Here is one easy step."
- **No filler or model tells:** no "seamless", "powerful", "unlock", "elevate", "journey", "dive in", "Let's"; no "It's not X, it's Y"; no question-then-answer headings; no strip of three stat figures under a heading. Each number sits in the sentence or the figure it proves.
- **Typography.** Curly quotes, the ellipsis character (…) on loading states ("Loading…"), an en dash in scores, U+2212 for negatives, a non-breaking space between a number and its unit ("9.15 m"). No arrows, check marks or less-than-or-equal signs in copy (outside the font subset).
- **Honesty.** Contested claims say "contested" and show both sides; model outputs say "estimate"; every factual claim keeps its source in the source title block.
- **Libero** speaks in one to three sentences, captions always on, and follows every rule above.

## 9. Review checklist

Run this before asking for review. The pull request cites the sections it follows (DESIGN.md §8, "Screenshots and design citations") and attaches the screenshots.

**Screenshots (required).** `npm run review:screens -- <route> --widths 375,768,1440` in the primary theme, plus the 375 first fold (375 by 812). Look at them yourself before anyone else does.

**The figure**

- [ ] The idea reads from the drawing before any sentence, at all three widths.
- [ ] Exactly one orange thing in each view, and it is the thing to follow; no orange text.
- [ ] One drawing system: allowed projections only (§2), stroke bands only (§3), no second illustration style.
- [ ] Counts are marks (one mark per unit, or a stated scale); the step's result is a pixel numeral.
- [ ] Dimensions state true values; hatching, dot grids and section lines mean what §3 says.
- [ ] At 375 the figure is redrawn (upright pitch, stacked building) and comes before the text.

**Interaction and motion**

- [ ] One driver value; the sequence can be stepped, scrubbed and reversed mid-way.
- [ ] Durations and easings are tokens; no loop, autoplay, parallax or scroll-fired reveal.
- [ ] Reduced motion shows the complete end state; nothing waits hidden.
- [ ] Every drag has a tap and a keyboard alternative; every scrubbed figure has step buttons.

**Accessibility and touch** (from the `web-design-guidelines` review)

- [ ] Targets 44 px and 8 px apart; the main action in the thumb zone; safe areas padded.
- [ ] Visible 2 px focus ring on every control, never covered by a sticky bar.
- [ ] Icon-only buttons have an `aria-label`; decorative SVG is `aria-hidden`; each figure has a text equivalent.
- [ ] Live numbers that change are announced politely (`aria-live="polite"`) and use tabular numerals.
- [ ] Contrast: text 4.5:1, large text and marks 3:1; colour never the only cue.

**Tokens and copy**

- [ ] No hex, `rgb(` or raw duration in source; a new value is a token added to DESIGN.md in the same pull request.
- [ ] Copy follows §8: plain, short, specific, no guilt, no hype, curly quotes and the ellipsis.
- [ ] `npm run palette`, `npm run tokens:check`, `npm test` and `review:screens` pass.
