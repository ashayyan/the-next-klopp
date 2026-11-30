# 0019. A source can be marked unsuitable, and no content may cite it

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation, after the second fresh placement verification (07-REVIEW-FIX, suitability flag).

## Context

- The placement item `watch-one-team` cited `src-breakingthelines-watch-space`. The first paragraph of that page carries a paid link (`rel="sponsored"`) to an online casino. The article is not about gambling, and what it says about watching space was sound.
- Every cited source is a link the learner can open from the "Sources" line. The learner is Saudi-based, so the app must not send them to a page that promotes gambling.
- The registry had no way to say "true, but do not send the learner there". `status: removed` would be wrong: it means the source is gone or withdrawn, and it needs a `removed_reason`; other research files still cite this page as background for concepts.

## Decision

- The registry entry gets an optional field `unsuitable`, a kebab-case reason (today only `gambling-promotion`). It is in `schemas/source.schema.json`, in `src/schemas/contracts.ts`, and the registry merge keeps it when any origin sets it.
- A content rule `source-suitable` fails validation when a lesson spec or claim, a placement item or its PFSA list, a glossary entry or a role card cites an unsuitable source, directly or through an alias. The rule has tests that fail if it stops catching any of these places.
- `src-breakingthelines-watch-space` is marked `gambling-promotion`. Its note says why.
- `watch-one-team` is re-cited to `src-premier-league-counter-pressing-explained` (Premier League site, Coaches' Voice feature), and its text says only what that page states about the space left behind a counter-press. The item id, concept and answer position are unchanged.

## Consequences

- The research files (concept map, findings) may still list the page as background. They are not shipped content, so the rule does not read them. A lesson built from them must pick a different source.
- A source with a different problem (for example alcohol or tobacco promotion) uses the same field with another reason. The rule prints the reason it finds.
- The new source's footer shows the Premier League's commercial partners, among them a brewer. That is the league's own site chrome, not promotion inside the article. It is noted here so the learner can decide differently.
- Marking is a human or author judgement made by reading the page. No crawler decides it.

Reversibility: reversible. Removing the field from an entry makes it citable again.

## Alternatives

- **`status: removed`.** Rejected: it says the source is withdrawn and would break the research documents that cite it.
- **A deny list in the validator.** Rejected: the registry is where every other fact about a source lives, and the research views read it from there.
- **Keep citing it and accept the link.** Rejected: the learner should not be sent to a casino advertisement through a source line.

Sources: `.planning/phases/07-golden-lesson-track-0/07-REVIEW-FIX.md` (suitability flag), ADR 0017, `CLAUDE.md` (Sources, Traceability).
