# 0038. Offside judge items are choice items

## Status

Accepted

## Context

Phase 8.1 RESEARCH R2 ("Judge mode: item plumbing") and Assumptions Log A1 settled that the Chapter 3 assessment — judging four frozen offside frames — counts as four lock-in questions and four review cards. Before this decision the content model treated one interaction step as naming at most one quiz item through `props.itemId`, so a four-frame judge step could not be counted, validated or reviewed without special cases.

A judge frame is a complete binary-or-law-choice question: the learner inspects one frozen frame, answers whether the attacker is onside, offside or not punishable, and receives the Law-grounded explanation. That shape already exists as the ordinary `choice` quiz item. The missing piece was plumbing, not a new pedagogy object.

## Decision

An `offside-line` judge frame names an ordinary `choice` quiz item by `frames[].itemId`. Every frame item is one lock-in question and, unless it opts out under the existing `review: false` rule, one FSRS review card. `/review` renders the frame item through the existing `quiz-choice` review path; the item's question text carries the frame's facts, condensed from its authored description within the existing 200-character question limit.

`src/content/itemIds.ts` is the single shared reader of the quiz item ids a step asks. Single-item interactions continue to read `props.itemId`; `offside-line` reads every string `frames[].itemId` in frame order. The lock-in counter, validator, lesson index and walker all use that helper. No new quiz item type, progress schema change or export-version change is added.

UI-SPEC row E5 is amended by note: in `/review`, one frame shows with the stage as its choice question text rather than through a separate judge-frame renderer.

## Consequences

- Four authored frames produce four distinct lock-in questions and four review cards with no progress-model migration.
- The validator can reject a frame whose item id is missing from `quiz[]` or whose item is not a `choice` item before the lesson ships.
- The review surface stays accessible and consistent because it reuses the tested `quiz-choice` renderer.
- Authors must write each frame's choice question so it can stand alone in `/review`; the visual frame remains necessary context in the lesson but the text carries the key facts.

Reversibility: costly — once Chapter 3 ships, these item ids are frozen, progress and review rows point at them, and changing the model would require content migration plus re-verification.

## Alternatives

- Add a new `offside-judge` quiz item type: rejected because it would touch roughly twelve files across schema, progress, review, walker, validator and export/import for behaviour the existing `choice` type already covers.
- Treat the whole four-frame assessment as one item: rejected because it would hide which frame the learner missed and would weaken the lock-in and spaced-repetition signal.
- Keep frames outside `quiz[]` as interaction-local answers: rejected because review cards, progress rings, validation and the frozen-id contract all already key off `quiz[]` items.
