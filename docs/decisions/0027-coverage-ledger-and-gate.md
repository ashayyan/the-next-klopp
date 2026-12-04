# 0027. Coverage ledger, atomic roadmap and a two-level coverage gate

Date: 2026-12-04

## Status

Accepted

Decided by Claude during the unattended overnight run (Phase 9, Workstreams 1 and 2 of the 2026-12-04 handover). Reversible; the learner may review it in the morning.

## Context

- 27 of the brief's 29 tracks had no phase, no requirement and no acceptance criteria; each existed as one prose bullet in ROADMAP.md. Track 23 (Transfers) had ten brief chapters held by four concepts. 45 of the 50 §9.5 components had a DESIGN.md spec but no phase.
- Nothing checked coverage. `report:roles:check` counts lessons per role and never fails on low coverage (6 of 49 competencies had a lesson).
- The learner wants football "from A to Z", cut into very small atoms, accepts 100–200+ phases, and does not want anything reaching GitHub `main` with content missing.
- The brief is gitignored (it holds the learner's profile) while the repo is public, so the ledger cannot quote it.

## Decision

1. **Ledger.** `docs/coverage/brief-items.json` holds one row per distinct item of the brief §0–§16 (id, section, paraphrase of 25 words or fewer, type, track) and the brief's sha256. Rows of the "beyond the brief" tracks carry `origin: "beyond-brief"` and `BB-` ids (ADR 0029). Extracted by one Opus pass, re-read against the brief by an independent Opus reviewer (5 additions, 16 corrections applied). The §1 learner profile is represented only as generic design requirements.
2. **Ownership.** Every row is owned either by a content atom (`docs/coverage/atoms.json`, requirement `ATM-<atom id>`) or by a requirement in `docs/coverage/requirements.json` (`ownership.json`). Every atom and requirement names a phase in `docs/coverage/phases.json`.
3. **Atomic phases.** Phases 1–8.2 keep their numbers. From 9, integer phases follow study order. A content phase is one atom (`T<track>.<chapter>.<atom>`, for example `T05.2.1`) with 2–4 micro-lessons, one Watch Gym mission, one write-or-speak task, one scout prompt, one practice task, one assessment, at most one new component and its own research plan. Platform phases (rebrand, phone, build feed, companion, mastery check, role pathways…) sit just before the first atom that needs them. The phase list and details in ROADMAP.md, and the requirement list in REQUIREMENTS.md, are generated between markers by `npm run coverage:roadmap`, so 250+ phases stay consistent with the JSON.
4. **Matrix.** `npm run coverage:write` generates `docs/coverage/coverage-matrix.json` and `.md`: row → requirement → phase → atom → lessons, components, practice, assessment → status (`planned`, `in-progress`, `shipped`, `waived`). An atom row is shipped when a shipped lesson teaches the atom; a topic row also needs a practice task (a lesson's `do` step or a shipped Watch Gym mission) and an assessment (a quiz item). A non-atom row's status is set by the phase that delivers it.
5. **Two-level gate (`npm run coverage:check`).**
   - `--level push` runs in `.husky/pre-push` on every branch: every row has a requirement and a phase that exist; the ledger never loses a row without a waiver; nothing shipped on `origin/main` regresses; the generated files are current; locally, the brief's hash matches the ledger (CI skips this one and says so).
   - `--level ship` runs as the required `coverage` CI job on pull requests to `main` and in `/gsd-ship`: all push checks, plus every row owned by the branch's phase is shipped and every competency that phase's atoms assess has a shipped lesson with a practice task and an assessment.
   Two levels are needed because the learner also asked for every plan wave to be pushed so the preview stays current: a mid-phase push has, by definition, unshipped rows. Nothing merges to `main` incomplete.
6. **Waivers** (`docs/coverage/waivers.json`) need a dated ADR the learner approved. None were made during the overnight run.

Reversibility: reversible. The data lives in docs/coverage/*.json and the gate in scripts/coverage; removing them is a revert.

## Consequences

- About 1,350 brief rows plus the beyond-brief rows each have a phase; Phase 9 onward is a long, explicit queue the learner can read in `coverage-matrix.md`.
- Every content phase SUMMARY pastes `coverage:check` output.
- The `coverage` job must be added to `main`'s required checks once it exists on `main` (done after the Phase 9 merge).
- The gate applies from Phase 9; Phase 8 was merged under the gates it was built with.
- `research/concept-map.json` is not bulk-expanded tonight. Its concepts must cite registry sources, and inventing sources for about 600 new concepts would break traceability. Each atom's `concepts` list names the planned additions (`new:<slug>`); the atom's own just-in-time research step adds them to the concept map with real sources before its lessons are written. The ATM requirement of each atom includes this.

## Alternatives

- **Prose coverage map in PROJECT.md** (the uncommitted draft found in the main checkout): unreadable by a script, so it cannot block a push. Replaced.
- **One requirement per ledger row**: ~1,500 requirement ids with no grouping; atoms already group rows by teachable unit.
- **Strict ship check on every push**: blocks the per-wave preview pushes the learner asked for.
- **Hand-written roadmap for 250 phases**: drifts from the data within a week.

Sources: handover prompt 2026-12-04 (Workstreams 1–2), `research/concept-map.json`, `docs/reports/role-coverage.md`, ADR 0021 (budgets never raised).
