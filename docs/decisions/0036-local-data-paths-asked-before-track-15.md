# 0036. Local data paths are asked before Track 15

## Status

Accepted

## Context

The learner's local big-5 event data and older Wyscout data are private paths on their Windows PC. They must never be committed. The brief says the learner is asked for data paths at the data-path checkpoint before Track 15/18 work, not during Track 1.

Coverage rows MP-14-04 and MP-16-04 and requirement LOCAL-01 were assigned to Phase 8.1 because the first clips arrive there. That made the Phase 8.1 ship gate wait on a question the learner has not been asked yet. The first coverage atom that actually needs local data is T15.2.2, "Coordinates and kloppy", owned by generated phase 218.

## Decision

Move MP-14-04, MP-16-04 and LOCAL-01 from Phase 8.1 to phase 218. The rows remain `planned`; this is not a waiver and does not mark any local-data work shipped. LOCAL-01 now says the paths are asked before Track 15 work, while keeping the history that the checkpoint was raised in Phase 8 and the first clips arrive in Phase 8.1.

## Consequences

- The Phase 8.1 ship gate no longer waits on the local-path question.
- Phase 218 carries the question before Track 15/18 lab use.
- The rows stay visible as planned work in the coverage matrix and generated roadmap.
- When the learner answers, later phases can use the paths without committing private locations or data.

Reversibility: costly — the ship gate, coverage matrix, generated roadmap and role report all read this ownership; moving the rows back would re-open Phase 8.1 gate semantics after downstream generated files have been written.

## Alternatives

- Keep LOCAL-01 in Phase 8.1: rejected because it blocks Track 1 on a checkpoint the brief schedules before Track 15/18 work.
- Waive the rows in Phase 8.1: rejected because a waiver would hide real planned work instead of assigning it to the phase that needs it.
- Ask the learner now: rejected because the project rule is to ask only at checkpoints, and this is not yet the data-path checkpoint.
