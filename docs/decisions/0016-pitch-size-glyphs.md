# 0016. Pitch-size glyphs and the Pitch frame prop

Date: 2026-11-29

## Status

Accepted

Decided by Claude under learner delegation (Phase 7 UI-SPEC, D-05), recorded before the full `pitch-size` interaction ships on the golden lesson.

## Context

- The golden lesson's touch step lets the learner drag the corner of a real pitch to feel the Law 1 range. The corner needs a handle that reads as draggable, and the see and reveal screens need an outline that reads as "a rule's limit".
- ADR 0009 says glyph words change only through a decision record. ADR 0014 gave the learner's answer notation its own registry because those glyphs come from an interaction's state, not from scene data. The two new marks are in the same position: they come from the `pitch-size` state.
- ADR 0012 rule 4 says one meaning per colour, never colour alone. The pitch already uses blue and orange for the teams, yellow for zones, ink for the highlight ring and green for "the answer". The handle needs no new hue: it uses the highlight colour as its edge only, and the outline is a line, not a fill.
- The interaction must not rescale while the learner drags (07-RESEARCH Pitfall 6). `Pitch` sized its viewBox from the field, so a growing field would shrink the whole stage under the pointer.

## Decision

Two glyph ids join the learner's pitch vocabulary. Their legend words are the ones the learner will read:

| Id | Legend label | Drawing |
|----|--------------|---------|
| `corner-handle` | Pitch corner (drag it) | A 22 px square, radius 2 px, `--label-bg` fill, 2 px `--highlight` edge and a 1.5 px ink diagonal that points the way the pitch grows |
| `size-bound` | Law 1 limit | A 1.5 px dashed `--pitch-line` rectangle anchored at the pitch origin corner, with a label chip |

- **Own registry.** The two glyphs live in `src/pitch/glyphs/sizeRegistry.ts`, not in `GLYPH_IDS` and not in the answer registry: the scene registry is derived from scene data and its tests require the glyph-sheet scene to contain every id, and the answer registry is the learner's answer notation. The legend takes the three lists and lists a size glyph only when it is drawn. The order of `SIZE_GLYPHS` is the legend order.
- **Shape carries the meaning too.** The handle is a square with a diagonal, so it reads as a thing to grab; the outline is dashed, so it never reads as a pitch marking (solid) or a pass (coloured). Both also carry words: the handle's accessible name is "Pitch corner: {length} m by {width} m. Use the arrow keys to resize." and every outline has a chip with the size it marks.
- **Screen rule.** A `pitch-size` screen shows no `answer-yours` and no `highlight` glyph: the handle's highlight edge is the only use of that colour, and no highlight ring is drawn. The palette gate has the row `corner-handle edge (highlight) / pitch surface` (at least 3:1 in both themes) and never loosens a threshold.
- **Additive Pitch input `frame`.** `Pitch` and `makeView` gain an optional `frame: { length, width }`, a fixed stage in metres at least as big as the field. The viewBox is sized from the frame plus the run-off, so the stage never rescales while the field changes size inside it. The canonical origin stays at the field's own corner (top-left in horizontal, bottom-left in vertical orientation), so `useDraggableEntity` and `rootClientToCanonical` keep working unchanged. With no `frame` every number is what it was: no existing caller changes.
- **Additive hook input `constrain`.** `useDraggableEntity` gains an optional `constrain(p)` applied to every drag and nudge result before `onMove` and before the nudge tracker records it, so the corner handle can sit only on the Law 1 polygon and a pending nudge never holds an illegal point.
- **Legend wording.** "Law 1 limit" is the legend word for every dashed size outline. On a screen that outlines the international sizes, the chip names the rule ("International: smallest"); the legend entry stays one word.

Reversibility: costly. The two legend words become the learner's vocabulary: renaming one later means changing every lesson screen, legend and caption that uses it.

## Consequences

- `pitch-size` (interactive and display mode) and the MDX still `<SizeStill show="…">` draw these two glyphs; the golden lesson and the loop lesson thumbnails reuse them.
- A new registry means a third list in the legend (scene, answer, size), each listed only when drawn. No gallery inventory id is added, so no visual test lacks a Linux baseline; the glyphs are proven by static-markup tests and the walker.
- `Pitch` callers that pass no `frame` keep their viewBox; `view.test.ts` pins both cases.
- Later lessons on other pitch-size ideas (for example goal dimensions) reuse the `frame` prop instead of adding another way to fix the stage.

## Alternatives

- **A scene glyph id (`GLYPH_IDS`).** Rejected: the scene registry tests require the glyph-sheet scene to contain every id, and these glyphs have no scene data.
- **A new hue for the handle.** Rejected: ADR 0012 keeps one meaning per colour, and the highlight edge already reads as "the thing you act on".
- **A circular handle like a player disc.** Rejected: a disc means a player on this pitch. A square cannot be mistaken for one.
- **Rescale the stage to the pitch.** Rejected: the stage shrinks under the pointer while the learner drags (Pitfall 6).
- **Clamp the corner in the component only.** Rejected: the drag hook's nudge tracker would keep an illegal pending position, so the next arrow press would start from it. The clamp belongs inside the hook's result, hence `constrain`.

Sources: `.planning/phases/07-golden-lesson-track-0/07-UI-SPEC.md` ("pitch-size interaction"), ADR 0009, ADR 0012, ADR 0014, `docs/DESIGN.md` sections 3 and 4.
