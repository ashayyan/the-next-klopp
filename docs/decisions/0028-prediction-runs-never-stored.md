# 0028. Prediction "streaks" are an in-session run counter that is never stored

Date: 2026-12-04

## Status

Accepted

Decided by Claude during the unattended overnight run (Phase 9). Settles a conflict inside the brief.

## Context

- Brief Track 4 (Watch Gym) asks for "prediction streaks" to make pause-and-predict drills feel alive.
- Brief §1 and §8 ban streaks that can be lost: losing a streak creates guilt and pressure, which the learning design forbids (no guilt, no streak pressure, low-energy days count).

## Decision

A Watch Gym session may show a **run counter**: "3 right in a row" while the learner is predicting. It lives only in component state, resets silently when the session ends or after a miss, is never written to IndexedDB, never shown on home, never compared across days and never triggers a message about losing it. A miss shows the next clip, not a reset animation.

Reversibility: reversible. Adding a stored counter later needs a new record; dropping the counter is a one-line change.

## Consequences

- Track 4 atoms that mention streaks implement this counter; the content validator's copy rules and the walker check that no "streak" wording appears outside an active Watch Gym session.
- Progress views keep counting effort (clips watched, notes written), never consecutive days.

## Alternatives

- **Drop streaks entirely**: loses a cheap, immediate feedback loop the brief asked for.
- **Stored daily streaks with a freeze**: still losable; contradicts §8.

Sources: master brief Track 4 and §8 (ledger rows in `docs/coverage/brief-items.json`), ADR 0013 (progress is local).
