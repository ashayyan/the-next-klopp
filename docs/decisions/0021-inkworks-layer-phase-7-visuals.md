# 0021. Inkworks layer on the Phase 7 visuals, and one legend entry per pitch-size zone

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation, applying the learner's own choice in ADR 0012 ("method everywhere") after the Phase 7 UI review (07-UI-REVIEW fix 2).

## Context

- ADR 0012 says every visual explainer, pitch scene, chart and interaction from Phase 6 on follows the Inkworks method, drawn in the floodlit look. The Phase 7 UI review found the five new visuals (the `pitch-size` board, `<SizeStill>`, `loop-steps`, the Role Map chart, the app-tour replica) already keep rules 1 to 3 (one driver value, step and scrub, honest phases) but show nothing of the method on screen: plain thin-line diagrams.
- The same review found a rule 4 break: the `pitch-size` legend listed one "Zone: Shaded area of the pitch" entry for two zones of different sizes in the same yellow, so only the chips told the Law 1 range from the international range.
- Every lesson route sits close to its 300 KB gzip budget. Before this record, `how-the-app-works` measured 299.93 KB because every lesson loaded the whole `pitch-size` interaction (its steppers, drag code and the shared field component) through `<SizeStill>`. A budget is never raised.

## Decision

1. **The Inkworks layer is an ink trace on the live target.** `src/inkworks/InkTrace.tsx` draws a 2 px `--ink` line over a 5 px `--label-bg` halo along the outline of the part the visual's one driver value moves. It draws in over `--duration-draw` each time the driver crosses an honest phase boundary and holds still in between; the global reduced-motion rule makes it instant. It is emphasis on a part that already has its name and legend entry, so it adds no colour meaning and no legend word.
   - `pitch-size` board (interaction and `<SizeStill>`): the field outline, inked in again when the size crosses a Law 1, international or Rule K.17 threshold (the readout's three verdicts).
   - `loop-steps`: a ring round the current stage mark, inked in at each stage.
   - Role Map chart: an outline round the selected role's node, inked in at each selection.
   - App-tour replica: exempt. It does not move (static copies of real screens); it already carries numbered balloons with a numbered list under the frame (rule 5).
2. **Its own lazy chunk.** The trace loads only with a visual that draws it: the board imports it with `lazy()`, and `loop-steps` and the Role Map are already lazy chunks. No 3D and no Inkworks look (paper, fonts, hues), as ADR 0012 rule 8 and its last paragraph say.
3. **Two zone glyphs replace the single zone entry on pitch-size screens.** The size registry (ADR 0016) gains:

| Id | Legend label | Drawing |
|----|--------------|---------|
| `zone-law1` | Law 1 zone | `--zone-fill` at `--zone-fill-opacity`, 1.5 px `--zone-line` edge in short dashes (`4 3`), chip "Law 1: the corner can sit here" |
| `zone-international` | International zone | The same fill, 1.5 px `--zone-line` edge in dash-dot (`8 3 2 3`), chip "International matches" |

   Both keep `data-glyph="zone"` for the pitch rules and add `data-zone`. The two zones share the zone colour (one meaning: where the corner may sit) and differ by edge pattern, chip and legend entry, never by colour alone.
4. **The board is its own module.** `PitchSizeBoard` moves to `pitch-size/Board.tsx`; the interaction keeps the drag corner, steppers and readout and is loaded only by the registry. This is what makes room for the layer: each lesson route dropped about 12 KB gzip.

Reversibility: reversible. The trace is one component used in three places; the two legend words could merge back through another record.

## Consequences

- The UI audit and `review:screens` check the trace on these visuals; new moving visuals reuse `InkTrace` with their own driver phase instead of inventing another emphasis mark.
- Legend tests pin the four size ids in registry order; DESIGN.md section 4 lists the two zone rows.
- A lesson that shows only a `<SizeStill>` no longer loads the `pitch-size` interaction code; the step that runs the interaction loads it with its registry chunk.

## Alternatives

- **Numbered callouts on every visual.** Rejected for now: callouts need a numbered text list under the visual, which would add words to shipped lessons, and the pitch-size zones already carry chips. The replica keeps its callouts.
- **A hand-drawn (rough) stroke.** Rejected: ADR 0012 keeps the floodlit look; a sketchy line is the Inkworks paper look, not its method.
- **Two zone colours.** Rejected: a second hue would claim a second meaning for the same kind of area (ADR 0012 rule 4).
- **Raise the lesson route budget.** Rejected: budgets are never raised; splitting the board freed the room.

Sources: ADR 0012, ADR 0016, `.planning/phases/07-golden-lesson-track-0/07-UI-REVIEW.md` (fix 2), `docs/DESIGN.md` sections 4 and 5.
