# 0012. Inkworks method for every visual explainer

Date: 2026-11-28

## Status

Accepted

Chosen by the learner on 2026-11-28 ("method everywhere"): use the Inkworks skill (`Moh4696/inkworks-skill`, MIT) as the method for every visual, keep the floodlit look from ADR 0010.

Look updated by [ADR 0032](0032-section-direction.md) on 2026-12-04: the method is now drawn in the Chalk Section look, which supersedes floodlit. The Inkworks paper look is still not adopted.

## Context

- The learner found the Inkworks skill, which builds interactive "how it works" pages: one machine, one driver value, a cycle you can slow down, step, scrub and orbit, with numbered callout labels.
- Its own look (white engineering sheet, Instrument Serif and Geist, three.js toon parts) differs from the locked floodlit direction (ADR 0010), DESIGN.md tokens and the Phase 3 Pitch Standard.
- Three options were put to the learner: method everywhere, full look everywhere, or Inkworks only for special 3D explainers. The learner picked method everywhere.

## Decision

Every visual explainer, pitch scene, chart and interaction from Phase 6 on follows the Inkworks method, drawn in the floodlit look:

1. **One driver value.** Everything on screen is a function of one value: match time `t`, phase index or the lesson step (the Phase 3 `state = f(t)` clock). Play, step, scrub, slow motion and any recording only move that value. No wall-clock animation inside a pose.
2. **Step, scrub, slow.** Any moving visual gets pause, step one phase forward and back, a scrubbable timeline, and slow-motion speeds (for example 1/4, 1/2, 1x).
3. **Honest phases.** Phase boundaries come from the football itself (event times, possession changes, the rule's actual trigger), never a fixed split. Phase labels carry a short name and one-word nickname, and two or three plain sentences.
4. **One meaning per colour.** A hue means the same phase or role in the pitch, the chart, the legend, chips and readouts on the same screen, using DESIGN.md tokens (team, ball, zone and data scales) and never colour alone.
5. **Numbered callouts that never pile up.** Callouts are numbered balloons laid out every frame in two columns and clamped to the free region, with a compact list on phones (375).
6. **Show the inside.** Nothing that matters hides behind another layer; covers are ghosted or translucent.
7. **Real behaviour, simplified numbers.** Real tactics, real Laws of the Game logic, real event order; round numbers only when the text says so.
8. **3D only where needed.** The default stays the 2D SVG/Canvas Pitch Standard. A three.js view (the Inkworks kit) is used only where a lesson genuinely needs depth, and is recorded per lesson.

The Inkworks look (paper, fonts, `HUES`) is not adopted; DESIGN.md tokens stay the single source of truth.

Reversibility: reversible. It is a method rule for future work; no shipped screen changes.

## Consequences

- Plan checkers, UI audits and the screenshot review check visuals against these eight rules from Phase 6 on.
- Lesson interactions in Phases 6 to 8 expose the driver value to the walker oracle, which keeps them testable (assert state at a given `t`).
- Adding three.js for a lesson needs a per-lesson note and must stay lazy-loaded inside the performance budget.
- The skill itself is installed by the learner (`npx skills add Moh4696/inkworks-skill`); `.claude/skills/` stays git-ignored.

## Alternatives

- **Full Inkworks look everywhere.** Rejected by the learner: it would replace ADR 0010 and redo DESIGN.md, tokens and every Phase 4 and 5 screen.
- **Inkworks only for special 3D pages.** Rejected by the learner: the method's value (one driver, step and scrub, honest phases) applies to every pitch scene, not only 3D.

Sources: `https://github.com/Moh4696/inkworks-skill` (README, `skills/inkworks/SKILL.md`, `references/look.md`, `references/lessons.md`, read 2026-11-28), ADR 0009, ADR 0010.
