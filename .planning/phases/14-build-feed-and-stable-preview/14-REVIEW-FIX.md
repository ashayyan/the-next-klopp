---
phase: 14-build-feed-and-stable-preview
fixed_at: 2026-12-04T00:00:00Z
review_path: .planning/phases/14-build-feed-and-stable-preview/14-REVIEW.md
iteration: 1
findings_in_scope: 7
fixed: 5
skipped: 2
status: partial
---

# Phase 14: Code Review Fix Report

**Fixed at:** 2026-12-04
**Source review:** .planning/phases/14-build-feed-and-stable-preview/14-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 7 (3 warnings, 4 info; scope was the warnings plus trivial info items)
- Fixed: 5 (WR-01, WR-02, WR-03, IN-02, IN-04) in 3 commits
- Skipped: 2 (IN-01, IN-03, non-trivial info items left open by choice)

## Fixed Issues

### WR-01: "Phase 9 of 458 done" came from inference

**Files modified:** `docs/coverage/phases.json`, `scripts/coverage/model.ts`, `scripts/feed/position.ts`, `scripts/feed/position.test.ts`
**Commits:** 10653a9, abe073b, and the count change (fix(14): count done phases, not a prefix)
**Status:** fixed: requires human verification (logic change)
**Applied fix:** `Phase` gains an optional `status: "complete"`. Phases 1 to 8 and 9 (the merged ones; 8.1 and 8.2 are not started) carry it, and a test ties each to a Complete row in the ROADMAP progress table in `docs/coverage/phases.json`; phases 10 to 14 get it from their own merging PRs. `phaseDone` now reads only that field; the ledger-row and What's new entry inference is gone, as is `entryPhases` from `PositionInput`. The page shows a count, "N of M phases done" (phases marked complete over all phases in phases.json), not a contiguous prefix, because phases run out of numeric order; next atoms are the unshipped atoms whose phase is not complete, in roadmap order. The roadmap and ship checks stay green. Tests were written first and failed against the old inference: complete-only, no inference from shipped rows, frontier gap, empty roadmap.

### WR-02: failed `git status` read as a clean tree

**Files modified:** `scripts/preview-push.ts`, `scripts/preview-push.test.ts`
**Commit:** 53a5131
**Applied fix:** New exported `preflight(branch, {code, out})` refuses when `git status` exits non-zero, then defers to `refusal`. `main` uses it. Tests written first (failed: `preflight` missing).

### WR-03: push arguments untested

**Files modified:** `scripts/preview-push.ts`, `scripts/preview-push.test.ts`
**Commit:** 53a5131
**Applied fix:** New exported `pushArgs()`; `main` and the dry run use it. Tests pin it to exactly `["push", "--force", "origin", "HEAD:refs/heads/preview"]`, a single refspec, no `--mirror`/`--all`/`--delete`, no `main`/`master`, and `PREVIEW_BRANCH` outside the exported `PROTECTED` set. `--force-with-lease` was not adopted: with no remote-tracking ref for `preview` it would refuse a first push or a push after another machine moved the branch, and the branch is deliberately overwritten by whichever work branch is previewed.

### IN-02: route table read by regex

**Files modified:** `scripts/lib/feed.test.ts`
**Commit:** b2b03de
**Applied fix:** Test fails if `routePatterns` finds a non-absolute path in `src/routes.ts`.

### IN-04: `position.ts` threw a stack trace on missing files

**Files modified:** `scripts/feed/position.ts`, `scripts/feed/position.test.ts`
**Commit:** b2b03de
**Applied fix:** `main` catches the read failure, prints one `feed: FAIL ...` line, exits 1. Test spawns the script against an empty root (failed first: 20-line stack trace).

## Skipped Issues

### IN-01: JSON schema `href` pattern allows `..` segments

**File:** `schemas/whats-new.schema.json:36-39`
**Reason:** Not trivial; zod and the route check already reject it, so no exposure. Left for a schema pass.

### IN-03: `lineIn` points shared hrefs at the first occurrence

**File:** `scripts/lib/content/rules/whats-new.ts:50-62`
**Reason:** Cosmetic (line number in an error message); fix needs a new line-search helper. Left open.

## Verification

Run in the isolated worktree `.claude/worktrees/p14`, not the main checkout. `npx tsc --noEmit` clean. `npx vitest run scripts src/routes`: 102 files, 2076 passed, 11 skipped. `npm run coverage:write` then `node scripts/coverage/check.ts --level ship`: ok. `npm run build:vercel`: ok (bundle ok: 177 files).

---

_Fixed: 2026-12-04_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
