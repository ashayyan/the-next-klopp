---
phase: 14-build-feed-and-stable-preview
reviewed: 2026-12-04T00:00:00Z
depth: standard
files_reviewed: 24
files_reviewed_list:
  - content/whats-new.json
  - package.json
  - schemas/fixtures/whats-new.fixtures.json
  - schemas/whats-new.schema.json
  - scripts/check-bundle.test.ts
  - scripts/coverage/check.test.ts
  - scripts/coverage/check.ts
  - scripts/coverage/model.ts
  - scripts/feed/position.test.ts
  - scripts/feed/position.ts
  - scripts/lib/content/context.ts
  - scripts/lib/content/rules/index.ts
  - scripts/lib/content/rules/whats-new.test.ts
  - scripts/lib/content/rules/whats-new.ts
  - scripts/lib/feed.test.ts
  - scripts/lib/feed.ts
  - scripts/preview-push.test.ts
  - scripts/preview-push.ts
  - src/routes/whats-new.test.tsx
  - src/routes/whats-new.tsx
  - src/routes/whats-new/ahead.test.ts
  - src/routes/whats-new/ahead.ts
  - src/routes/whats-new/position.generated.ts
  - src/schemas/lesson.ts
findings:
  critical: 0
  warning: 3
  info: 4
  total: 7
status: issues_found
---

# Phase 14: Code Review Report

**Reviewed:** 2026-12-04
**Depth:** standard
**Files Reviewed:** 24
**Status:** issues_found

## Summary

Focus areas hold up. `preview-push` cannot reach main, forces only `HEAD:refs/heads/preview`, refuses dirty/detached/main/master, and spawns with argument arrays (no shell, so the spaced repo path is safe). Dry run verified. Href handling is layered (JSON schema, zod, route-table validator, render guard); no `javascript:` or external URL passes. Schema change is additive and old entries stay valid. Shell budget: `vite build` + `check-bundle.ts` ok (177 files); the generated module is imported only by the lazy route. typecheck, biome, `coverage:check` and the 54 phase-14 tests pass. No criticals. Defects are in data accuracy and gate robustness.

## Warnings

### WR-01: "Phase 9 of 458 done" is wrong while phases 10-13 are done

**File:** `scripts/feed/position.ts:48-54` (shown at `src/routes/whats-new.tsx:62`)
**Issue:** `phaseDone` treats a phase with zero owned rows as done only when a What's new entry carries its `phase`. Phases 10 and 11 own 0 rows and have no entry, so the loop breaks at 10 and the page shows "Phase 9 of 458 done" while the build is at 14 (confirmed in `position.generated.ts`: `doneThrough: "9"`). The headline learner-facing number is stale from the first load. "of 458" (every atom phase) also frames progress against a total the learner cannot read as phases.
**Fix:** Add `platform` entries with `phase` 10 and 11 (12 and 13 too if their rows are not all shipped), or count a phase done when it is before the current phase. Consider labelling the total, e.g. "Phase 14 in progress".

### WR-02: `preview-push` treats a failed `git status` as a clean tree

**File:** `scripts/preview-push.ts:30-35, 52`
**Issue:** `run()` returns `{code, out}`, but the dirty-tree and branch checks use only `.out`. If `git status --porcelain` fails (index lock, corrupt repo, safe.directory error), `out` is `""` and `refusal` returns null, so the force push proceeds. The refusal rule "refuse dirty trees" fails open. A failed `symbolic-ref` is reported as "detached", which is misleading but safe.
**Fix:**
```ts
const st = run("git", ["status", "--porcelain"]);
if (st.code !== 0) { console.error("preview:push refused: git status failed."); return 1; }
const why = refusal(branch, st.out);
```

### WR-03: Push command is untested and branch protection rests on a string set

**File:** `scripts/preview-push.ts:62`, `scripts/preview-push.test.ts`
**Issue:** The invariant "never forces anything but refs/heads/preview" lives in an inline array that no test covers; the tests cover only `refusal`. A later edit to `push` (or `PREVIEW_BRANCH`) would pass the suite. `PROTECTED` also lists only main/master.
**Fix:** Extract `export function pushArgs(): string[]` returning `["push","--force","origin",`HEAD:refs/heads/${PREVIEW_BRANCH}`]` and assert it exactly in the test, including that `PREVIEW_BRANCH` is not in `PROTECTED`. Optionally use `--force-with-lease=refs/heads/preview`.

## Info

### IN-01: JSON schema `href` pattern allows `..` segments that zod rejects

**File:** `schemas/whats-new.schema.json:36-39` vs `src/schemas/lesson.ts:268-274`
**Issue:** Zod refines out `..` path segments; the JSON schema regex cannot, so `/a/../b` is schema-valid but zod-invalid. The route check catches it in practice, so no exposure, but the two contracts differ.
**Fix:** Add a negative lookahead for `..` segments, or note the gap in `$comment`.

### IN-02: Route table read by regex over `src/routes.ts`

**File:** `scripts/lib/feed.ts:10-17`
**Issue:** `\bpath:\s*"..."` would also match a `path:` literal in a comment or unrelated object, and would mis-handle relative child routes (`path: "part-a"`). Today all paths are absolute, so it works. `hrefIsRoute` also cannot tell that `/tracks/t01-the-game/part-a` names a real chapter (it matches `/tracks/:trackId/:chapterId`).
**Fix:** Add a test that fails if a non-absolute path appears in `routes.ts`.

### IN-03: `lineIn` points shared hrefs at the first occurrence

**File:** `scripts/lib/content/rules/whats-new.ts:50-62`
**Issue:** Three entries share `/tracks/t01-the-game/part-a`; an error on a later entry is reported at the first matching line.
**Fix:** Search from the entry's own title line.

### IN-04: `loadPositionInput` throws on a missing feed or roadmap file

**File:** `scripts/feed/position.ts:93-104`
**Issue:** `model.ts` tolerates an absent `content/whats-new.json`; `position.ts` does not (`readJson` throws), and `build:vercel` runs it first, so failure is an uncaught stack trace. `--root` with an empty value silently resolves to cwd.
**Fix:** Catch and print one `feed: FAIL ...` line with exit 1.

---

_Reviewed: 2026-12-04_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
