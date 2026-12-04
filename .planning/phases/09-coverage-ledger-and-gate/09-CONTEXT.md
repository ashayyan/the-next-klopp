# Phase 9: Coverage ledger and gate — Context

**Gathered:** 2026-12-04 (unattended overnight run; every discuss answer below was decided by Claude from research and is logged in ADRs 0027–0029 for the learner to review)
**Status:** Ready for execution

## Phase boundary

Make the roadmap cover the whole master brief (§0–§16) plus the beyond-brief topics, and add a gate that stops a merge to `main` with content missing. Workstreams 1 and 2 of the 2026-12-04 handover.

In scope: the brief-item ledger, atoms and ownership data, the coverage matrix, `coverage:check` with two levels, the pre-push hook, the CI `coverage` job, the generated ROADMAP/REQUIREMENTS blocks, PROJECT.md corrections, ADRs 0027–0029.
Out of scope: building any atom; bulk concept-map expansion (each atom adds its own concepts with sources, ADR 0027); the rebrand (Phase 10).

## Decisions (discuss answers, with evidence)

- **D-01 Ledger extraction.** One Opus pass over the brief and §16 (from `git show 2c520e1:NEW_PROJECT_INPUT.md`) produced 1,349 rows; an independent Opus reviewer that did not write it re-read the brief: 5 additions, 16 corrections, 0 privacy hits. §1 appears only as generic design rows. Final ledger: 1,354 brief rows + 148 beyond-brief rows = 1,502.
- **D-02 Atom granularity.** 438 atoms (12 already built in Phases 7–8.2, 426 new). Above the handover's 190–250 estimate because restored chapters (Track 23 alone has 30 atoms) and 130 beyond-brief atoms; the handover says not to compress.
- **D-03 Phase numbering.** Fixed platform phases 9–14 (coverage, rebrand docs, re-skin, screens and motion, phone, build feed), then from 15: atom kit, milestone process, companion C1, concept map, role pathway shell, mastery checks, then content atoms in study order with companion phases C2–C10 inserted after every third atom, early-thread atoms (Track 14, Track 21, Role Map) inserted after every third regular atom, and the local-model simulators phase after companion C3. Beyond-brief tracks are slotted after the brief track they build on (ADR 0029). Last phase: 458.
- **D-04 Requirements.** One `ATM-<atom>` requirement per atom; 138 named requirements for everything else (existing v1 ids reused, new COV/RB/UI/PH/FEED/BUD/LD/ROLE/PROC/PLAT ids).
- **D-05 Gate levels.** `push` in pre-push, `ship` in CI on pull requests to `main` and in `/gsd-ship`; reason: per-wave preview pushes must be possible (ADR 0027).
- **D-06 Generated planning text.** ROADMAP.md and REQUIREMENTS.md get a generated block between markers; hand-written Phases 1–8.2 stay as they are.
- **D-07 Prediction streaks.** In-session run counter, never stored (ADR 0028).
- **D-08 Concept map.** Not bulk-expanded; atoms carry `new:` slugs (ADR 0027).

## Canonical refs

- Handover prompt (untracked, not committed), master brief (gitignored).
- `docs/decisions/0027-coverage-ledger-and-gate.md`, `0028-prediction-runs-never-stored.md`, `0029-beyond-brief-tracks.md`.
- `scripts/content/role-report.ts` (pattern for a generated report with `--check`).
