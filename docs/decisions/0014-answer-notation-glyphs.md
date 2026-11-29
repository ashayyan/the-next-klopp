# 0014. Answer notation glyphs

Date: 2026-11-29

## Status

Accepted

Decided by Claude under learner delegation (Phase 6 UI-SPEC, D-46 and D-47), recorded before the first pitch-answer interaction is built.

## Context

- Phase 6 adds two pitch-answer interactions: tap a spot on the pitch (`tap-pitch`) and arrange a shape (`arrange-shape`). Both must show the learner's answer, the correct answer and the gap between them, and often point at a few players with numbers.
- ADR 0012 rule 4 says one meaning per colour, never colour alone. Rule 5 says numbered callouts never pile up. The Phase 3 scene glyph registry (ADR 0009) has no word for any of these, and its header says glyph words change only through a decision record.
- Every pitch mark already has a hue: team A blue, team B orange, zones yellow, the ball white, the highlight ring ink, and accent is never on the pitch. Green is the only free hue.
- Dark `#3DAA6E` is the `--data-cat-3` dark value, which the palette gate already proves against both team colours. The light `--data-cat-3` (`#009E73`) is 2.93:1 on the light pitch surface, under the 3:1 non-text minimum, so the light value is one step darker.

## Decision

Four new glyph ids join the learner's pitch vocabulary. Their legend words are the ones the learner will read:

| Id | Legend label | Drawing |
|----|--------------|---------|
| `answer-yours` | Your answer | A ring in `--answer-yours` (hollow with a centre cross for a tap; a solid ring at disc radius plus 4 px around placed discs) |
| `answer-key` | The answer | A filled diamond (a point) or a green-edged zone at 0.25 fill, in `--answer-key` |
| `gap` | Gap to the answer | A 1 px solid `--answer-yours` line, no arrowhead |
| `callout` | Callout | A numbered 20 px balloon with a 1 px leader |

- **Two tokens**, `--answer-yours` (the `--highlight` value: `#E8EDF1` dark, `#111922` light) and `--answer-key` (`#3DAA6E` dark, `#00936B` light), written in the DESIGN.md `pitch` group and generated into `src/styles/tokens.css`. Green carries "the answer" because no other pitch mark uses it. Measured on 2026-11-29: `answer-key` on the pitch surface 5.37:1 dark and 3.34:1 light (gate: at least 3:1); against team A and team B the worst colour-blind delta E is 9.1 dark and 10.4 light and the normal-vision delta E 18.6 and 17.0 (gates: 8 and 15). The palette gate has the rows `answer-key / pitch surface` and "answer key vs teams", and never loosens a threshold.
- **Shape carries the meaning too.** Your answer is a ring, the answer is a diamond or a solid-edged zone, so a learner with any colour vision, or a greyscale print, separates them. The gap line is thinner than every event line, so it never reads as a pass, run or carry.
- **Screen rules.** A screen with `answer-yours` shows no `highlight` glyph (both are ink rings). A screen shows either sequence badges or callouts, never both. At most three callouts, placed in the sequence-badge order, clear of every disc, answer glyph and earlier balloon with a 2 px gap, with a numbered text list under the visual at every width.
- **Own registry.** The four glyphs live in `src/pitch/glyphs/answerRegistry.ts`, not in `GLYPH_IDS`: the scene registry is derived from scene data and its tests require the glyph-sheet scene to contain every id, while answer glyphs come from an interaction's answer state. The legend takes both lists and lists an answer glyph only when it is drawn. DESIGN.md section 4 has a separate "Answer notation" table, so the scene glyph table stays one row per scene id.
- **Additive Pitch inputs.** The interactions need a tap on the pitch and a tap on a disc, so `Pitch` gains an optional `onPitchClick(p)` (a click, not a pointer-up, so a scroll never places an answer) and `useDraggableEntity` gains an optional `onTap(p)`. Both report canonical metres through the same inverse of the canonical-root screen matrix as pointer move, in both orientations. ADR 0009 is unchanged otherwise: no existing option or prop changes.

Reversibility: costly. The four words become the learner's vocabulary: renaming one later means changing every lesson screen, legend and caption that uses it.

## Consequences

- 06-08 and 06-09 build the two pitch-answer interactions on these glyphs and inputs; the walker proves them on fixture lessons.
- Every shipped pitch answer shows the same two tokens and the same two shapes in the pitch, the legend swatch, the caption and the feedback text.
- A new token key means every token document must carry `answer-yours` and `answer-key` (the token schema requires them), and the palette table in DESIGN.md gains a column and a row.
- No gallery inventory id is added, so no visual test lacks a Linux baseline; the glyphs are proven by static-markup tests and the walker.

## Alternatives

- **Accent for "the answer".** Rejected: accent means control state only and never appears on the pitch (D-46).
- **A team colour or a violet.** Rejected: team colours mean the teams; violet is banned in the product's own design, and a reddish purple fell under 8 colour-blind delta E against the team colours in dark.
- **The light `--data-cat-3` for the key.** Rejected: 2.93:1 on the light pitch surface misses the 3:1 non-text rule.
- **Join `GLYPH_IDS`.** Rejected: the scene registry tests require the glyph-sheet scene to contain every id, and these glyphs have no scene data.

Sources: `.planning/phases/06-learner-experience-progress/06-UI-SPEC.md` ("Pitch answer notation"), ADR 0009, ADR 0012, `docs/DESIGN.md` sections 3 and 4.
