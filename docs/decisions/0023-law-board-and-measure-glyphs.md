# 0023. Law, board and measure glyphs and the Pitch crop prop

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation (Phase 8 UI-SPEC, "Colour on the new visuals"), recorded before any Phase 8 interaction draws these marks. ADR 0022 is the "chapter" record of D-02.

## Context

- Phase 8 adds four interactions: `pitch-explorer` (Law 1 measurements), `offside-line` (Law 11, with an offence mode), `tactics-board` and `tactics-timeline`. They need four marks the pitch does not have: a measured distance, the offside line, the part of the body that never counts, and the spot a dragged player started from.
- ADR 0009 says glyph words change only through a decision record. ADR 0014 and ADR 0016 gave answer notation and size notation their own registries, because those glyphs come from an interaction's state and not from scene data. These four marks are in the same position.
- The Phase 7 review (finding 2) asked that every mark have its own id and its own legend word, so one word never stands for two marks.
- ADR 0012 rule 4 says one meaning per colour and never colour alone. The floodlit palette already uses blue and orange for the teams, yellow for zones, ink for the highlight ring and green for "the answer". These marks need no new hue.
- The offside board shows only the attacking side of the pitch, so the player has more room for the discs and the line. `Pitch` sized its viewBox from the whole stage, so it could not show part of it.

## Decision

Four glyph ids join the learner's pitch vocabulary. Their legend words are the ones the learner will read:

| Id | Registry | Legend label | Drawing |
|----|----------|--------------|---------|
| `dimension` | `sizeRegistry.ts` | Measurement | A 1 px `--ink-muted` line between two points, 6 px end ticks across the line, and a `--label-bg` chip at the middle that holds the value as text. A Law 1 distance |
| `offside-line` | `lawRegistry.ts` | Offside line | A 2 px `--pitch-line` line, dashes `8 4`, touchline to touchline, with an optional chip the lesson words ("Offside line", "Second-last defender") |
| `arm-zone` | `lawRegistry.ts` | Arms and hands: never count | A 1.5 px dashed `--ink-muted` outline, no fill, around an arm: the part of the body that never counts for offside |
| `start-ghost` | `boardRegistry.ts` | Start spot | A disc-sized 1.5 px dashed `--ink-muted` ring where a dragged player started |

- **No colour token is added.** `dimension`, `arm-zone` and `start-ghost` use `--ink-muted`; `offside-line` uses `--pitch-line`. The palette gate gains one row, `ink-muted / pitch surface`, at least 3:1 in both themes, and no threshold changes. DESIGN.md section 3.1 is regenerated from the script.
- **Dashed `--pitch-line` means "a rule's limit".** `offside-line` joins `size-bound` (ADR 0016) in that family. Because the two share one meaning, they do not appear on the same screen. They differ by weight (2 px against 1.5 px), dash (`8 4` against `5 4`) and legend word.
- **Shape and words carry the meaning, not colour.** The dimension has end ticks and a value, the arm outline is a capsule, the start spot is a ring the size of a disc, so none reads as a pitch marking (solid), a pass (coloured) or a player (filled).
- **Own registries.** `lawRegistry.ts` (`offside-line`, `arm-zone`, with `LawGlyphs.tsx`) and `boardRegistry.ts` (`start-ghost`, with `BoardGlyphs.tsx`) sit beside the scene, answer and size registries; `dimension` joins the size registry. The legend takes `lawGlyphs` and `boardGlyphs` lists, after the size entries, and lists each id only when it is drawn. Tests assert that no two ids and no two legend words are shared across all registries.
- **Additive Pitch prop `crop`.** `Pitch` and `makeView` gain an optional `crop: { from, to }`: the canonical x range in metres to show, with `0 <= from < to <=` the stage length. The viewBox narrows along the length axis in both orientations; the group transform, the canonical coordinates and the pointer inverse (`rootClientToCanonical`) are unchanged, so `useDraggableEntity` keeps working. A cut end has no run-off, so canonical `from` sits on the start edge of the view; a crop end that is a real end of the stage (`from` 0, `to` the stage length) keeps its run-off. So `crop: { from: 40, to: 105 }` puts x 40 on the left edge (the bottom edge when vertical) and keeps the 3 m run-off behind the goal line. A range the stage does not hold throws. With no `crop`, every view number is what it was; `view.test.ts` pins both cases.

Reversibility: reversible

## Consequences

- `pitch-explorer` draws `dimension` for each Law 1 measurement; `offside-line` (position and offence mode) draws `offside-line`, `arm-zone` in its close-up inset and a cropped pitch; `tactics-board` draws `start-ghost` during a drag; `tactics-timeline` draws `offside-line` for the rule of each year.
- The palette gate has one more row. The `--ink-muted` marks are checked against the pitch surface in both themes, so a later token change that fails 3:1 fails the gate.
- Screen rules: `offside-line` and `size-bound` never appear on one screen. A screen that shows `answer-yours` shows no `highlight` glyph (ADR 0014, unchanged). The offside board draws neither.
- A cropped pitch keeps the legend, the title and the description of the whole pitch ("Pitch, 105 by 68 metres"); the lesson says in its own words that part of the pitch is shown.
- Renaming one of the four legend words later means changing every lesson screen, legend and caption that uses it, so the words change only by a new decision record.
- No gallery inventory id is added, so no visual test lacks a Linux baseline; the glyphs are proven by static-markup tests and the walker.

## Alternatives

- **Reuse `size-bound` for the offside line.** Rejected: one meaning per mark. The size outline is a rectangle that marks a size limit; the offside line is a line that marks where a player may stand. Sharing a word would make the legend ambiguous.
- **A solid line for the offside line.** Rejected: a solid `--pitch-line` stroke is a pitch marking and would read as a real line on the grass.
- **A new hue for the measurement, the arm or the start spot.** Rejected: ADR 0012 keeps one meaning per colour, and `--ink-muted` already reads as "supporting information, not an answer".
- **Draw the start spot as a faded copy of the disc.** Rejected: a disc means a player on this pitch. A faded one can be mistaken for a second player; a dashed ring cannot.
- **Crop with CSS or by clipping the SVG.** Rejected: the Canvas layer, the chip placement and the pointer inverse all read one view matrix, so the crop belongs in `makeView`.
- **No run-off margin at a real end of the crop.** Rejected: the goal and the goal line would be cut in half on the offside board.

Sources: `.planning/phases/08-track-1-watch-gym-level-1/08-UI-SPEC.md` ("Colour on the new visuals"), ADR 0009, ADR 0012, ADR 0014, ADR 0016, `docs/DESIGN.md` sections 3 and 4.
