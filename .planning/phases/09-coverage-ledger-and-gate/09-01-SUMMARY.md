---
phase: 09-coverage-ledger-and-gate
plan: "01"
status: complete
completed: 2026-12-04
requirements: [COV-01, COV-02, COV-03, COV-04, COV-05]
---

# 09-01 Summary: coverage ledger, atomic roadmap and the coverage gate

## What was built

- **Ledger** `docs/coverage/brief-items.json`: 1,502 rows (1,354 from the brief §0–§16 after an independent Opus review added 5 rows and corrected 16; 148 beyond-brief rows, ADR 0029). Types: topic, mechanic, component, data, ux, design, process, platform. Paraphrases only, 25 words or fewer, no learner details (privacy scan: 0 hits).
- **Atoms** `docs/coverage/atoms.json`: 438 atoms over 47 tracks (T00–T46), 10 already built in Phases 7–8.2, 428 to build. Each has 2–4 micro-lessons, a Watch Gym mission, a write-or-speak task, a scout prompt, a practice task, an assessment with competencies, at most one new §9.5 component and a research plan.
- **Phases** `docs/coverage/phases.json`: Phases 9–458 in study order (9–14 platform, then atom kit, milestone process, companion C1, concept map, role shell, mastery checks, then atoms with companion and early-thread phases interleaved). ROADMAP.md and REQUIREMENTS.md carry generated blocks (`npm run coverage:roadmap`).
- **Gate** `scripts/coverage/{model,check,render,roadmap}.ts`, `npm run coverage:check | coverage:write | coverage:roadmap`; `.husky/pre-push` runs push level; CI `coverage` job runs ship level on pull requests to `main`.
- ADRs 0027 (ledger and gate), 0028 (prediction run counter never stored), 0029 (beyond-brief tracks).
- PROJECT.md: repo stated as public; COV-01..05 blocking; A→Z done defined by the matrix.

## Gate output

```
coverage: 1502 rows · shipped 371 · in progress 0 · planned 1131 · waived 0 · level ship · phase 9
coverage: note: base ref has no ledger yet: shrink check skipped
coverage: note: base ref has no coverage matrix yet: regression check skipped
coverage: ok
```

Unit tests `scripts/coverage/check.test.ts`: 14 pass (each failure rule proven). `tsc --noEmit` clean.

## Deviations

- Concept map not bulk-expanded (ADR 0027): each atom adds its own concepts with sources at research time.
- Atom count 428 (estimate was 190–250): restored chapters and 130 beyond-brief atoms; the handover said not to compress.
- Local `biome check` is a no-op inside `.claude/worktrees/...` paths (the config ignores `.claude`); the coverage scripts were linted from a clean copy, CI lints the tree.
- `main` required checks: the `coverage` job is added to branch protection after this phase merges (it must exist on `main` first).
