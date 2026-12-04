# 0037. Offside law glyphs

## Status

Accepted

## Context

Phase 8 decision D-39 requires every new glyph or legend word to go through a decision record. ADR 0023 established the law, board and measure notation and the rule that a glyph is listed in the legend only when it is drawn. Phase 8.1 needs to show the exact IFAB offside thresholds without turning team shapes into a third meaning.

The one-orange rule also needs a narrow exception. In ordinary pitch scenes the ball is the only orange mark. In an offside position or judge frame the call is about one attacker, so that attacker must carry the orange and the ball must become chalk.

## Decision

Add three law glyph words to `lawRegistry.ts`:

- `offside-attacker`, legend "Attacker the call is about": an orange numbered disc whose front edge sits on the canonical x of the leading counting body part.
- `leading-part`, legend "Front of the body: head, body or feet": a short chalk line through that front edge, perpendicular to the attacking direction.
- `ball-played`, legend "Ball, where it is played": a chalk ring and centre dot at the ball position.

In an `offside-line` position or judge frame, `offside-attacker` is the one orange thing and the ball is drawn as `ball-played`, never as the orange ball token. `leading-part` and `ball-played` use only `--ink` and `--pitch-surface`; no new colour token is added. The legend lists each glyph only when the frame draws it.

## Consequences

- Position, offence and judge frames can use one notation across the interaction, static figures and Text version descriptions.
- The orange exception is limited to the offside frame and does not license orange attackers elsewhere.
- The palette gate now proves `accent-ink / accent` at text contrast and `ink / pitch surface` at non-text contrast in both themes.
- Future changes to these words require another decision record.

Reversibility: costly — the words become part of the legend contract, DESIGN.md, tests and learner-facing lesson notation; renaming them after lessons ship would require content migration and re-verification.

## Alternatives

- Recolour the existing player shape orange: rejected because a player shape would gain a second meaning and `PlayerShape` would no longer be accent-free.
- Use yellow and red card hues for misconduct: rejected because hue-only cards are unsafe for colour-blind learners and violate the no-new-hue rule.
- Keep the ball orange beside the orange attacker: rejected because the frame would contain two orange things and the call would lose its single focal point.
