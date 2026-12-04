---
phase: 08-track-1-watch-gym-level-1
fixed_at: 2026-12-04T08:00:00Z
review_path: .planning/phases/08-track-1-watch-gym-level-1/08-REVIEW.md
iteration: 1
findings_in_scope: 6
fixed: 6
skipped: 0
status: all_fixed
---

# Phase 8: Code Review Fix Report

**Fixed at:** 2026-12-04
**Source review:** `.planning/phases/08-track-1-watch-gym-level-1/08-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 6 (WR-01 to WR-06; no critical findings)
- Fixed: 6
- Skipped: 0
- Info items: 1 of 7 fixed (IN-07), 6 left (see below)

Every fix has a test that fails on the old code and passes on the new. The repo has no DOM test
environment, so effect and render-identity defects (WR-01, WR-02, WR-04) are covered by Playwright
walker cases, each confirmed red on the old source and green on the new; store and loader defects
(WR-03, WR-05, WR-06, IN-07) are covered by vitest.

## Fixed Issues

### WR-01: Wrap-up page has no `key` per chapter

**Files modified:** `src/routes/tracks/WrapPage.tsx`, `tests/walker/wrap.spec.ts`
**Commit:** 406b94c
**Applied fix:** `WrapView` is keyed by `target.chapter.id`, so a history jump between two wrap-ups remounts it with the new chapter's own notes and autosave state. Walker case "a history jump from one wrap-up to another..." types in Chapter 1, jumps to Chapter 2 and asserts empty fields and no Chapter 2 note row.

### WR-02: `WatchGymPlayer` re-focuses the reveal panel on every host re-render

**Files modified:** `src/watch-gym/WatchGymPlayer.tsx`, `tests/walker/watch-gym.spec.ts`
**Commit:** d821358
**Applied fix:** `onRevealed` is read through a ref and the effect depends on `[checked]` only, so focus moves to the reveal once. Walker case flips Focus mode inside the `fx-pitch-tools` lesson step after the reveal and asserts the switch keeps focus.

### WR-03: "Finish the wrap-up" is re-entrant and not atomic

**Files modified:** `src/progress/chapterEnds.ts`, `src/progress/chapterEnds.test.ts`, `src/routes/tracks/singleFlight.ts`, `src/routes/tracks/singleFlight.test.ts`, `src/routes/tracks/WrapPage.tsx`, `tests/walker/wrap.spec.ts`
**Commit:** e4fb54e
**Applied fix:** New `finishChapterEnd` writes the `chapterEnds` row and the `chapter-end` study unit in one Dexie transaction (all or nothing; the page shows `FINISH_SAVE_ERROR` on a refusal). `markChapterEnd` now reads and writes inside a transaction. The page runs finish through a new `singleFlight` guard, so a double click counts one unit. Note: the transaction body awaits only its own tables, because Dexie ends a transaction that is awaited through a nested async helper (found while testing). Tests cover the rollback when the unit write fails, concurrent finishes keeping the first instant, `singleFlight`, and a walker double click.

### WR-04: `ClipReady` replays on remount after "Watch it again"

**Files modified:** `src/watch-gym/ClipStage.tsx`, `tests/walker/own-clip.spec.ts`
**Commit:** 91e776f
**Applied fix:** `ClipReady` keeps a `baseReplay` ref set from the count it mounted with and replays only when the count changes, matching `LocalStage`. Walker case: Watch it again, choose an own file, "Use the reconstruction instead", assert the clip is not playing.

### WR-05: One failed `attempts` read blanks Home's due count and session offer

**Files modified:** `src/progress/homeSnapshot.ts`, `src/progress/homeSnapshot.test.ts`
**Commit:** a57734c
**Applied fix:** The attempts read moved into `clipToOffer` with its own try/catch (falls back to "no clip history"), so `due` and the session offer come from the cards regardless. Two tests make `attempts.toArray` reject: one with a due card (`due` stays 1, session `due`), one with none (session `clip`). The table interface has no `where`, so the full attempts read stays; only its failure blast radius was fixed.

### WR-06: Session clip pick ignores cards that are due but unscored

**Files modified:** `src/routes/session/SessionPage.tsx`, `src/routes/session/SessionPage.test.ts`
**Commit:** 4dd4edc
**Applied fix:** The play history is read whenever no scored card is offered (`scored(due).length === 0`), not only when `due` is empty. The new loader test makes every due card unscorable and asserts the unplayed second clip is chosen.

## Info items

### Fixed

- **IN-07** (commit 6920a7c): `loadOnce` in `src/watch-gym/clipScene.ts` drops an error result from the scene cache; `src/watch-gym/clipScene.test.ts` covers sharing, forgetting errors and unrelated keys.

### Left for a later pass (not fixed, not trivial or not safe here)

- **IN-01** (windowed readout shows absolute time): changes the readout text and `aria-valuetext` that existing walker specs assert (for example "18.4 s / 19.0 s"); needs a deliberate spec update.
- **IN-02** (`CellSelects` vs pitch pick): needs the Selects made controlled from `pick`; a UI refactor with its own walker coverage.
- **IN-03** (stuck infinite duration on a local video): needs a real browser repro to choose the failure rule.
- **IN-04** (two `short-session` units per clip): a product decision on which view owns the unit.
- **IN-05** (`withoutConceptRefs` scope): widens or narrows a content-leak gate; wants its own plan.
- **IN-06** (zone answer stores only the first cell): changes what an attempt row stores; wants its own plan.

## Verification

Run in the isolated worktree `.claude/worktrees/p8fix` (main checkout untouched), port 4174 only.

- `npx tsc --noEmit`: clean.
- `npx vitest run`: 231 files, 3928 tests passed, 11 skipped.
- `node scripts/validate-content.ts`: 13 lessons checked, no problems.
- Walker (fixtures build rebuilt with `node scripts/content/build-fixtures.ts`): `wrap`, `watch-gym`, `session`, `home`, `own-clip` specs, 91 passed; the shell and interaction budget checks passed (shell 211.2 KB gzip on /tracks).
- The four new walker cases were run against the unfixed source first and failed, then passed with the fixes.
- `biome check` is a no-op in this worktree path (biome.json ignores `.claude`); the pre-commit lint-staged run passed, and CI lints.

---

_Fixed: 2026-12-04_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
