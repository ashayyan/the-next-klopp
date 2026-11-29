# 0013. Shell budget with local progress

Date: 2026-11-29

## Status

Accepted

Decided by Claude under learner delegation (Phase 6 orchestrator resolution 1), recorded before Dexie reaches the home route.

## Context

- Phase 6 adds local progress (ADR 0003): Dexie, dexie-react-hooks, a spaced-repetition scheduler (ts-fsrs) and a backup export (dexie-export-import).
- The `/` route loads about 160 KB gzip of the 180 KB `shellEntryKbGzip` budget before any of this. Dexie plus dexie-react-hooks add about 34 KB gzip on every route that reads progress (06-RESEARCH Pitfall 11). dexie-export-import is about 36 KB and ts-fsrs about 11 KB gzip, but each is needed only when the learner presses a button or answers a review card.
- The budget lives in three places that a parity test keeps equal: `tests/walker/perf-budget.json`, DESIGN.md section 8 and the walker perf pass.

## Decision

- `shellEntryKbGzip` becomes **220** (from 180). `lessonRouteKbGzip` 300, `mdxChunkKbGzip` 20 and `interactionChunkKbGzip` 60 stay as they are.
- dexie-export-import and ts-fsrs load only through `import()`: the first from `src/progress/export.ts`, the second from `src/progress/fsrs.ts`, and nothing else imports those two packages. A guard test (`src/progress/lazy-imports.test.ts`) fails a static import.
- The `/review`, `/progress` and `/session` routes stay lazy route chunks, so their code never enters the shell entry.
- The number is the new gate in the walker perf pass; it is not a target to fill.

## Consequences

- The walker perf pass enforces 220 KB on `/` and `/tracks`; the parity tests read the same number from JSON and DESIGN.md.
- Dexie (about 34 KB with its React hooks) sits in the shell for routes that read progress; the heavy parts stay out of it.
- A later plan that needs a static import of ts-fsrs or dexie-export-import has to change the guard and this ADR first.

## Alternatives

- **Shave the index chunk instead.** Drop zod and Base UI from the entry chunk to stay at 180. Rejected for now: it is a refactor with its own risk and no learner benefit, and it can still be done later to lower the number.
- **`liveQuery` with `useSyncExternalStore` instead of dexie-react-hooks.** Saves 4.4 KB gzip but drops a locked package (D-01) and writes hook code the library already ships.

Reversibility: reversible. It is a budget number in one ADR, one JSON file and one DESIGN.md row.

Sources: `.planning/phases/06-learner-experience-progress/06-RESEARCH.md` (Pitfall 11, measured sizes), ADR 0003, `docs/DESIGN.md` section 8.
