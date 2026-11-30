# 0020. The PFSA course list is its own content unit with its own record

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation, to close the Phase 7 verification gap on SC4 / T0-02 (07-VERIFICATION.md).

## Context

- `content/placement/placement.json` held the 24 placement questions and, in a `pfsa` block, the PFSA course names that the once-only PFSA question offers (D-26). One verification record covered both: 24 item claims and the claim `pfsa/courses`.
- The fresh Opus run (commit 239bacc) judged all 24 items supported. The PFSA course page forbids robots (registry `automated_access: no`), so its claim is `read: "not-read"` until the learner reads the page in a browser (ADR 0017). One unread claim kept the whole file at `draft`, so the study and Vercel builds carried no placement questions at all.
- The two parts answer different questions. The placement items test what the learner knows; the PFSA list is a list of course names on a page only a person may read. Their sources, their readers and their pace differ.

## Decision

- The PFSA list moves, unchanged, to `content/pfsa/pfsa.json` (`schemaVersion`, `status`, `author`, `source`, `courses`), with `schemas/pfsa.schema.json` and `src/schemas/pfsa.ts`. The placement schema drops `pfsa`, so a list inside the placement file fails the schema. No item text, item id or part id changes, so the frozen placement ids stay as they are.
- Each file has its own record beside it: `content/placement/verification.json` covers the 24 items; `content/pfsa/verification.json` covers the one claim `pfsa/courses`. The content hash has a new kind, `pfsa`. A `pfsa/courses` entry in the placement record is a stale claim.
- New rules: `pfsa-items` (schema, registry source) and `pfsa-verified`, the `placement-verified` gate for the list: a record by a verifier who is not the author, Opus, a current hash, the claim supported, and for this robots-forbidding page `read: "manual-check"`. A `not-read` claim keeps the list from shipping. `source-suitable` reads the list. `verify-content.ts` gains the kind `pfsa`.
- `virtual:tnk-start` carries the list only when `selectContent` selects `content/pfsa/pfsa.json` by its own status. While the list is a draft, the study and Vercel builds have `PFSA = null`: the placement map shows no PFSA card and `/goals` shows no PFSA section, the paths the UI already had for a build without the list. Placement itself ships or not on its 24 items only.
- `check-bundle.ts` adds the course names of a PFSA list that is not shipped to the content-leak texts, so no draft course name can reach a study chunk; `--allow-fixtures` (the walker build) skips them, as it does fixture titles.
- Once the list ships, `content:freeze` freezes its course ids in a `pfsa` section of the lock, and `check-frozen` guards it. A stored PFSA answer keeps course ids, and the build drops ids it does not know (T-07-17), so a renamed id would lose an answer silently. The ADR 0018 rule applies: a frozen list that goes back to draft keeps its ids.

Reversibility: reversible. Moving the list back into the placement file needs the old schema field and one record; no learner data changes, because the stored answer (`placement.pfsa` in the progress row) never named the content file.

## Consequences

- Placement can ship as soon as a fresh Opus verifier records its 24 items (the committed record predates the ea99a25 re-cite of `watch-one-team`, and still lists `pfsa/courses`, so it is stale either way). No human step is needed for placement.
- The PFSA question appears only after the learner reads the PFSA page in a browser, a separate Opus verifier records the list with `--manual-check src-pfsa-course-list`, and the list is flipped to `shipped`. Until then the learner who finishes a placement part sees no PFSA card, and `/goals` has no PFSA section. A PFSA answer stored earlier stays in the browser and shows again when the list ships.
- No gate is weaker: the list still needs a hand-checked record before it shows, and the leak gate now checks its text in every study build.
- The placement schema loses a required field without a version bump. Nothing outside this repository reads the content files, and every file in the tree was moved in the same change.

## Alternatives

- **Keep one file and one record, ship once the learner reads the page.** Rejected: the 24 verified items would wait on an unrelated human step.
- **Keep the list in the placement file with its own status and a second record file.** Rejected: the hash recipe would need to leave a field out per kind, and one file with two statuses is easy to misread.
- **Ship placement with the `pfsa/courses` claim unread.** Rejected: `placement-verified` would have to accept a `not-read` claim, which weakens the gate.
- **Drop the PFSA question.** Rejected: D-26 asks for it; it only waits for a source check.

Sources: `.planning/phases/07-golden-lesson-track-0/07-VERIFICATION.md` (SC4 gap), `.planning/phases/07-golden-lesson-track-0/07-REVIEW-FIX.md`, ADR 0017, ADR 0018, `CLAUDE.md` (Sources, Traceability).
