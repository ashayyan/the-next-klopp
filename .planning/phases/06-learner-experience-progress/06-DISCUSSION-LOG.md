# Phase 6: Learner Experience & Progress - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 06-learner-experience-progress
**Mode:** `--auto` (learner delegated every choice; recommended option picked for each area, no questions asked)
**Areas discussed:** Storage and export, Resume and time estimate, Glossary, Focus mode, Pitch answers, Confusion feedback, FSRS model and grading, Daily cap and overflow, Progress visuals, Low-energy session, Welcome back, Per-skill recording, Captions, Inkworks in Phase 6

[auto] Selected all gray areas. No pending todos matched (todo.match-phase returned 0). No SPEC.md. No prior CONTEXT for this phase.

---

## Storage and export

| Option | Description | Selected |
|--------|-------------|----------|
| Dexie + dexie-export-import, Zod-validated replace import | ADR 0003 as written, validated before write | ✓ |
| Own JSON envelope without dexie-export-import | Simpler to read, departs from ADR 0003, no Blob path | |
| SQLite-WASM on OPFS | Rejected in ADR 0003 | |

**Choice:** Dexie stack per ADR 0003; import replaces after a count confirm; merge deferred.

## Resume and time estimate

| Option | Description | Selected |
|--------|-------------|----------|
| Every screen is a checkpoint, reopen at saved screen with "Start from the beginning" link | Cheap, screens are short | ✓ |
| Checkpoint per Lesson Loop stage | Loses up to several screens | |
| Ask on reopen | Extra decision for an ADHD learner | |

**Choice:** per-screen checkpoint; "About n min left" rounded up, no countdown.

## Glossary

| Option | Description | Selected |
|--------|-------------|----------|
| `content/glossary.json` with sources, `<Term id>` in MDX, validator rule | Traceable, frozen ids | ✓ |
| Definitions inline in MDX props | Duplicates, unsourced | |
| Generate from concept-map summaries | Concepts are not terms; summaries too long | |

## Focus mode

| Option | Description | Selected |
|--------|-------------|----------|
| DESIGN.md §6 hide list, persisted per device, no single-key shortcut | Matches spec, WCAG 2.1.4 | ✓ |
| Per-lesson toggle that resets | Re-toggling is friction | |
| `f` key shortcut | Character-key shortcut risk | |

## Pitch answers

| Option | Description | Selected |
|--------|-------------|----------|
| `tap-pitch` and `arrange-shape` registered interactions, metre tolerances, grid-cell fallbacks | Reuses Phase 3 drag, keyboard path | ✓ |
| Extend quiz-choice with pitch images | Not a real pitch answer | |

**Notes:** quiz item `type` enum extended additively.

## Confusion feedback

| Option | Description | Selected |
|--------|-------------|----------|
| Dexie first, plus Vite plugin on dev and preview servers appending `feedback/<YYYY-MM>.jsonl` | Agents read files; works on the 4173 study server | ✓ |
| Dev server only | Learner studies on 4173, notes would never reach the file | |
| Export only | Manual step every time | |

## FSRS model and grading

| Option | Description | Selected |
|--------|-------------|----------|
| FSRS-6 explicit, modelVersion on card and log, auto-grade Good/Again | Whole-day intervals; one decision per card | ✓ |
| FSRS-7 default | Fractional days, maturity unverified | |
| Four-button self-rating | More decisions, ADHD load | |

**Notes:** desiredRetention 0.9, fuzz on, maximumInterval 365, no short-term steps.

## Daily cap and overflow

| Option | Description | Selected |
|--------|-------------|----------|
| Cap 15, take lowest retrievability, spread rest over next days, no count shown | Matches brief and DESIGN.md Review | ✓ |
| Cap by due date order | Ignores which cards are most at risk | |
| No cap | Backlog walls after breaks | |

**Notes:** queue interleaves lessons and tracks (Brunmair and Richter 2019).

## Progress visuals

| Option | Description | Selected |
|--------|-------------|----------|
| Rings from FSRS stability (never shrink with time), permanent track badges, month and all-time day counts | Competence feedback, no guilt | ✓ |
| Rings from retrievability | Decay while away reads as loss | |
| Calendar heat grid | Draws gaps | |

## Low-energy session

| Option | Description | Selected |
|--------|-------------|----------|
| One tap; up to 6 due cards, else low-effort lesson, else 4 early reviews; no timer | Small win always available | ✓ |
| Fixed 5-minute timer | Visible countdown adds pressure | |

## Welcome back

| Option | Description | Selected |
|--------|-------------|----------|
| Recap card naming the exact screen plus one easy step; "Welcome back" after 7+ days; gap never shown | Resumption cue, fresh start | ✓ |
| Only after 7+ days | Short gaps get no cue | |

## Per-skill recording

| Option | Description | Selected |
|--------|-------------|----------|
| One `attempts` table for every answer kind, skills from lesson concepts and competencies, optional item `skills[]` | Watch Gym fits with no schema change | ✓ |
| Separate table per answer kind | Harder to show one history | |

## Captions

| Option | Description | Selected |
|--------|-------------|----------|
| Phase caption line synced to the driver value, polite live region on step/scrub, setting on by default; WebVTT for Phase 8 video | No video in Phase 6, moving visuals still need words | ✓ |
| Defer captions to Phase 8 | Leaves LRN-07 incomplete | |

## Inkworks in Phase 6

| Option | Description | Selected |
|--------|-------------|----------|
| Method rules on predict/tap/arrange scenes and progress visuals, floodlit tokens, no 3D, no kit Python tools | ADR 0012 | ✓ |

---

## Claude's Discretion

- Recap, welcome-back and done-for-today wording.
- Grid cell naming and default tolerances for pitch answers.
- Progress page layout within the floodlit stage.

## Deferred Ideas

- Eye-improving history view; FSRS weight training; merge import; if-then planning prompt; reminders; audio notes; app tour and placement (Phase 7).
