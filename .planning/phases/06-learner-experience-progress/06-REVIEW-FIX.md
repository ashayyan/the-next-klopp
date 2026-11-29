---
phase: 06-learner-experience-progress
fixed_at: 2026-11-29T00:00:00Z
review_path: .planning/phases/06-learner-experience-progress/06-REVIEW.md
iteration: 1
findings_in_scope: 16
fixed: 16
skipped: 0
status: all_fixed
---

# Phase 6: Code Review Fix Report

**Source review:** `.planning/phases/06-learner-experience-progress/06-REVIEW.md`
**Scope:** Critical and Warning (Info findings left open).
**Verification ran in:** the main checkout (no worktree). `npm run typecheck`, `npm run lint`, `npm test` (155 files, 2608 tests), `npm run validate` and `npm run e2e` (122 walker tests) all passed at the end.

## Fixed Issues

| ID | Commit | Note |
|----|--------|------|
| CR-A01 | 3d2939f | Regex now `\d{4}-\d{2}-\d{2}`. New `homeSnapshot.test.ts` writes a unit with `recordStudyUnit`, reads it back through `homeSnapshot`, and feeds `recap`. |
| WR-A01 | c678d3e | `MAX_QUEUE`, `capOf`, `dueByForgetting`, `spreadOverflow`, `Retrievability` moved to `src/progress/overflow.ts`. `queue.ts` re-exports them; `dayStart.ts` no longer imports `queue.ts`. Test guards the import direction. |
| WR-A02 | 2510420 | `cardId` schema (3 to 240) used for queue `ids`/`answered`; `cardRow.track` widened to 240; `progress-export.schema.json` kept in step. The frozen lesson spec was not changed (see note below). |
| WR-A03 | eecac41 | `isRestorable(file)` in `export.ts`; `BackupSection.exportNow` throws (keeps `exportFailed`, does not stamp) when the file would not import. `wholeMs` clamps NaN/Infinity timers to 0. |
| WR-A04 | da2dfae | `chosen()` wrapped in try/catch; new `read-failed` reason with its own copy instead of reusing "isn't an export". |
| WR-B01 | ef5e608 | `quiz-item` rule fails a tap-pitch item whose text version (zone list when `zones[]`, else 6 x 4 grid) has no correct answer. See history note. |
| WR-B02 | 6a57fe5 | Validator requires `atEvent` to have a `scene` and to be below its event count; runtime `contextFrame` now hides all events when out of range. Test updated. |
| WR-B03 | d2ec7bb | `onPick` is undefined once checked, and `settle` returns early. Walker test added. |
| WR-B04 | f394fd9 | `settle` clamps to the field (run-off 0) and rounds to 0.1 m. Walker test added. |
| WR-B05 | afbff69 | `useDraggableEntity` gets an additive optional `onCancel`; `AnswerHandle` clears to "not placed" when the drag began with no answer. New `useTapTask.clear()`. Walker test added. |
| WR-B06 | 63e2de2 | Near the edge the gap reads "Just over N m ..." (point items and arrange-shape callouts); zone items read "Only part of that area is in the zone." / "Just outside the zone." Unit tests added. |
| WR-C01 | d687a89 | `applyWalkerHooks` returns early (sets `walkerReady`) unless the port is 4174, 4175 or 4176, before clock and seed. Unit test added. |
| WR-C02 | f3dc36b | `checkBundle` also flags any `assets/**/walker-hooks*` chunk as `fixture-leak` when fixtures are not allowed. Test added. |
| WR-C03 | 4a3e3a3 | `the-next-klopp-progress-*.json` added to `.gitignore` and `.vercelignore`; `isDeniedPath` denies it ("learner progress export"). `!scripts/lib/feedback/` exceptions untouched. Tests added to guard, repo-files and deploy-config. |
| WR-C04 | 946c553 | `feedbackDir()` treats an empty or blank dir as unset; `vite.config.ts` passes `|| undefined`. Test added. |
| WR-C05 | bbdb7c2 | New `write-failed` reason with its own copy; `damaged` is no longer used for a failed write. |

## Skipped Issues

None.

## Notes

- **WR-A02:** the review also suggested bounding `lessonSchema.track`. That schema is the frozen lesson spec v1 (ADR 0011, CONT-06), so only the progress side was widened.
- **WR-C01:** the guard allows ports 4174 (walker) and 4175/4176 (review:screens default and override). A `REVIEW_PORT` outside these will see the hooks off.
- **History:** commit ef5e608 (WR-B01) was split from WR-B02 by hand and its intermediate tree has a `tsc` error (`pitchItemIssues` still declared with a `ctx` parameter that the call did not pass). The next commit, 6a57fe5, resolves it; HEAD is clean. History was not rewritten.
- **Flaky test:** one `npm test` run during final verification reported 1 failed file; two reruns of the identical tree passed (155/155). The failing test was not identified. Not recorded in deferred-items.md because it did not reproduce.
- Info findings (IN-A01..A04, IN-B01..B04, IN-C01..C06) were out of scope and remain open in the review.

---

_Fixed: 2026-11-29_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
