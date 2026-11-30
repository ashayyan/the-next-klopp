# 0018. A shipped placement or role-cards file may go back to draft; its ids stay frozen

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation, after the Phase 7 review follow-up (WR-C-01, WR-C-05).

## Context

- A fresh Opus verification of `content/placement/placement.json` found two items that must change (`law1-touchline-range` had a second correct option; the source of `watch-one-team` could not be read) and one claim (`pfsa/courses`) that only a person may read. Fixing the items changes the content hash, so the shipped file fails `placement-verified` until a new record is written. The guard added for WR-C-01 also fails the old `pfsa/courses` entry.
- The honest state for unverified content is `draft`: the study and Vercel builds leave a draft placement file out (`selectContent`, T-07-12), and the walker build still includes it.
- The frozen-id gates made `shipped` one way. `freeze.ts` wrote the placement and role-card ids only for a shipped file, and `check-frozen.ts` compared the lock with the ids of a shipped file only. A shipped file that went back to draft therefore failed either `freeze --check` (lock out of date) or `check-frozen` (every frozen id "removed").
- The ids are frozen because stored answers and role picks point at them. That reason holds whether the file is shipped or a draft.

## Decision

Once frozen, always frozen:

- `freeze.ts` keeps the placement or role-card section of the lock while the file is a draft, if the current lock already holds that section. A draft that was never frozen still adds nothing.
- `check-frozen.ts` compares the lock with the ids of the file at any status. A draft may not drop or rename a frozen id. Only a shipped file must be in the lock.

With this, `content/placement/placement.json` goes back to `draft` until a separate Opus verifier writes a new record (and the learner reads the PFSA page by hand). It is not in the study or Vercel build until then.

Reversibility: reversible. Shipping the file again needs only a current record and the status flip; the ids never left the lock.

## Consequences

- No frozen id can be lost by drafting a file. The check is stricter than before for drafts that were frozen.
- While placement is a draft, `/start/placement` in the study build shows "This part of Start here is coming next." Stored answers stay in the browser and still match the frozen ids.
- Unshipping a whole lesson is not covered; lessons keep their existing rule.

## Alternatives

- **Keep placement shipped and write a new record now.** Rejected: the author may not verify its own change, and `pfsa/courses` needs a person.
- **Ship with a stale record.** Rejected: `placement-verified` would fail, and it must not be weakened.
- **Drop the placement section from the lock.** Rejected: frozen ids would no longer be protected.

Sources: `.planning/phases/07-golden-lesson-track-0/07-REVIEW.md` (WR-C-01, WR-C-05), `.planning/phases/07-golden-lesson-track-0/07-REVIEW-FIX.md` (fresh Opus verification), ADR 0007, ADR 0017.
