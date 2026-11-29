# 0015. Golden lesson reference template

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation (Phase 7, D-09), recorded when the golden lesson shipped.

## Context

- GOLD-02 asks for one lesson that passes every gate before the rest of Track 1 is written, so later lessons copy a finished example instead of a plan.
- Lessons are data (ADR 0011): a `lesson.json` spec beside a `lesson.mdx` body, checked by the content validator. Moving visuals follow the Inkworks method (ADR 0012). Without one worked example, each later lesson would rediscover the same rules: claim wrappers, interaction registration, the separate fact check, the review at three widths and the ship steps.
- The Track 1 lesson `pitch-dimensions` ("How big is a pitch?") was built for this in Phase 7. It uses every Lesson Loop stage (hook, see, touch, predict, reveal, do, lock-in, connect), one new registered interaction (`pitch-size`), a real Premier League scene through `scene-playback`, `<Rule>`, `<Fact>` and `<Stat>` claims, glossary terms, three lock-in questions and a separate Opus verification record.

## Decision

- **`pitch-dimensions` is the reference template.** Its folder is `content/tracks/t01-the-game/part-a/pitch-dimensions/`. It shipped on 2026-11-30 with its ids frozen in `content/frozen.lock.json`.
- **Why this lesson.** It is a regulation lesson, so it carries the hardest claim rules (date-stamped `<Rule>`, Opus-only verification). It has a drag interaction that needed the Pitch Standard, the size glyphs (ADR 0016) and an oracle. It has a `<Stat>` that reads a value from a published data scene. It is short (about 7 minutes) and first in Track 1, so the learner meets the quality bar on day one.
- **What later lessons copy.** The folder layout; the spec header fields taken from the concept-map node (concepts, roles, competencies); the step plan, one step per Lesson Loop stage with lock-in questions from memory; the claim wrappers and the rule that every number in the body sits in a wrapper; the interaction registration (pure Zod props, lazy component, text fallback, oracle that imports the pure model); glossary entries with sources; the fresh-verifier fact check; the review at 375, 768 and 1440 in both themes; and the ship steps. The step by step list is `docs/lesson-playbook.md`, and every later lesson plan cites that playbook.
- **`reference: true` stays on this one lesson only.** The layers spec walks the lesson that carries it, and the fixtures build keeps that lesson for the walker. A second reference lesson would split the template.

Reversibility: costly. Once shipped, the frozen step and quiz ids can only grow (CONT-06), learners' cards and attempts point at them, and every later lesson copies the playbook taken from it.

## Consequences

- The walker's layers spec walks `pitch-dimensions` on every CI run, so a change to the player, the claim chips, the pitch or the interaction registry that breaks the template fails CI.
- Any change to the lesson's `lesson.mdx` or to its spec (other than `status` and `shippedAt`, which are outside the content hash) stales `verification.json`, so it needs a fresh Opus verifier record before it ships again. A change to the template's pattern means updating the playbook in the same change.
- `docs/reports/role-coverage.json` now counts the lesson under academy-director, first-team-analyst, head-coach and head-of-performance-analysis.

## Known limits

These are the evidence limits of the placement design (07-RESEARCH, resolution 14). The placement check tests the golden lesson's concept with two items, so a later phase reads them here before it changes the template or the placement items.

- **Item-specific pretest effect.** The benefit of answering a question before the lesson is specific to the content that question tests. Placement items must test facts the later lesson also teaches; a general "pretest" does not help other content.
- **Retake contamination.** A learner may retake a placement chunk, and the fixed items now carry feedback the learner has seen. A retake can then measure memory of the feedback, not learning. States stay labelled "Provisional", each attempt records its number, and a later variant pool (an optional `variantOf` field, no schema version bump) is the planned fix.
- **Two confidence levels.** Placement asks for two confidence levels ("I'm sure", "Half guessing"), not the three of certainty-based marking, to keep one decision per tap. Two against three was not tested.
- **No ADHD sample.** No study behind the pretest and confidence design samples adults with ADHD. The design is a reasoned default, not a proven one.

## Alternatives

- **A throwaway tracer fixture as the template.** Rejected: a fixture never passes the ship gates (fixtures are never frozen, never announced and never in the study build), so it would not prove the full path a real lesson takes.
- **`first-laws-and-passing-game` as the template.** Rejected: a history lesson carries fewer claim types and no drag interaction, so it would leave the hardest rules without a worked example.

Sources: `.planning/phases/07-golden-lesson-track-0/07-CONTEXT.md` (D-06 to D-09), `07-RESEARCH.md` (Pattern 5, Pitfalls 2, 3 and 9, resolution 14), ADR 0011, ADR 0012, ADR 0014, ADR 0016, `docs/lesson-playbook.md`.
