# 0017. What a content verification record proves

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation, recorded after the Phase 7 code review (finding WR-C-02).

## Context

- `content/placement/verification.json` and `content/roles/verification.json` are written by `verify-content.ts` after a separate Opus run reads each source. The validator (`placement-verified`, `role-cards-verified`) checks that the record is current (content hash), for the right file, covers every claim, binds each claim to its own source and registry URL, is `supported`, names an Opus model and a verifier whose role differs from the author's.
- The verifier id, the model string and every time in the record are free text written by whoever runs the helper. The hash recipe is public, so a person or an agent could write a record by hand that passes every structural check. The passage that was read is hashed and never stored, so nobody can re-read it later.
- Every commit of this repository carries the learner's one git identity (agents work as co-authors), so a rule "the verification commit has another git author than the content commit" would fail for every honest record.

## Decision

The record is **evidence of a process, not proof of one**. We keep it that way and add only cheap checks that need no new trust root:

- The validator requires every `fetchedAt` to be at or before `verifiedAt`, and `verifiedAt` not to be in the future (five minutes of clock skew allowed).
- `verify-content.ts` refuses a source whose registry licence says `automated_access: no` unless the verifier names it with `--manual-check`, which records that a person read it in a browser. The flag is kept in the record: each claim says `read: "manual-check"` or `read: "automated-fetch"`, and the validator fails a claim on such a source that does not say `manual-check` (an older record without `read` counts as an automated fetch).
- A claim nobody could read (a 403, a crawler challenge, or a source that forbids robots with no person to read it yet) is recorded as `read: "not-read"` with the verdict `unsupported` and no `fetchedAt`, so no fetch time is made up. The validator keeps a shipped file with such a claim from validating until a person checks it.
- Content records get the same excerpt-length and quoting checks as lesson records.

The residual trust stays with the learner and with branch protection (ADR 0007): the required checks, a pull request review and the learner's own reading of a shipped item. A record is never a reason to skip reading a placement answer or a role card before it ships.

Reversibility: reversible. A stronger scheme (a signed record, a stored passage, a second reader) can replace these checks without changing a content file.

## Consequences

- A careless or clock-skewed record fails validation; a careful forgery does not. This record says so plainly.
- No git-identity rule is added. If agent runs ever commit under their own identities, the "verification commit by another identity" check becomes possible and can be added then.
- Re-recording a verification (for example after a source terms change) is a human step for sources that forbid automated access.

## Alternatives

- **Commit-identity rule.** Rejected: one shared identity in every commit.
- **Store the passage in the record.** Rejected: most registry licences forbid redistributing source text (`derivative: no`).
- **Sign the record with a key.** Rejected for now: a key held by the same machine proves nothing more than a flag does, and key handling adds a secret to manage.
- **Do nothing.** Rejected: a future-dated or out-of-order record is a cheap, certain signal of a wrong record.

Sources: `.planning/phases/07-golden-lesson-track-0/07-REVIEW.md` (WR-C-01, WR-C-02, WR-C-03), ADR 0007, `CLAUDE.md` (Sources, Traceability).
