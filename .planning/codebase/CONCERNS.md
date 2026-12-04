# Codebase Concerns

**Analysis Date:** 2026-12-04

## Tech Debt

**Pre-commit hook reads working tree, not index:**
- Issue: `validate-content` and `freeze --check` can pass on content not in the commit (documented IN-06).
- Files: `.husky/pre-commit`
- Impact: partly staged lesson can slip through locally.
- Fix approach: rely on CI (`.github/workflows/ci.yml`) as the real gate; do not add a stash-based hook.

**Large components:**
- Files: `src/interactions/tap-pitch/TapPitch.tsx` (647 lines), `src/routes/start/PlacementPart.tsx` (616), `src/content/runtime/LessonFrame.tsx` (608).
- Impact: harder to change safely.
- Fix approach: split when next touched; keep pure logic in `.ts` modules with tests.

## Security Considerations

**Dev-only middleware:**
- Risk: Vite plugin endpoints (feedback write, local media) must never reach the build.
- Files: `vite.config.ts`, `scripts/check-bundle.ts`, `deploy/deny-manifest.json`
- Current mitigation: bundle gate rejects dev-only text, fixture leaks and unshipped lesson titles.

## Performance Bottlenecks

**Shell budget headroom is small (220 KB gzip):**
- Problem: `shellEntryKbGzip` is 220 (ADR 0013, raised from 180 once). `/` loads about 160 KB before Dexie (~34 KB).
- Files: `tests/walker/perf-budget.json`, `docs/decisions/0013-shell-budget-local-progress.md`, `docs/decisions/0026-shell-o1-lesson-index.md`
- Cause: `virtual:tnk-lessons` is imported by the shell, so lesson-index growth counts against shell and lesson-route budgets.
- Improvement path: nothing that grows with lessons may enter the shell chunk; budgets are never raised (ADR 0021). Lazy-load heavy parts (dexie-export-import, ts-fsrs). Run `npm run guard:bundle` after each addition.

## Fragile Areas

**Local lint is a no-op inside worktrees:**
- Files: `biome.json`
- Why fragile: `files.includes` has `!!.claude`, so `biome check` run inside `.claude/worktrees/...` paths ignores every file and reports success.
- Safe modification: run lint from the main checkout or in CI, or use a temporary config that drops `!!.claude`. Do not trust a green local `npm run lint` in a worktree.

**IndexedDB progress is per origin:**
- Files: `src/placement/store.ts`, `src/progress/`, `vite.config.ts`
- Why fragile: `localhost:5173`, `localhost:4173`, walker port 4174 and the Vercel URL each hold a separate database; changing port or clearing browser data loses progress.
- Safe modification: keep fixed ports (`strictPort`), keep JSON export/import (`tests/walker/backup.spec.ts`) working, never change DB schema without a Dexie migration.

## Scaling Limits

**Lesson index vs shell budget:** see Performance. More lessons grow `virtual:tnk-lessons` (ADR 0026 keeps it O(1) in the shell).

## Dependencies at Risk

**TypeScript 7 / typescript-eslint:** no ESLint; Biome only. Tools needing the TS API will not work.

## Missing Critical Features

**No touch or phone Playwright project:**
- Problem: `playwright.config.ts` has only `functional` and `visual` desktop projects; the walker config has no device emulation. Only viewport-width axe passes exist (`tests/walker/chapters.spec.ts`).
- Blocks: automated verification of touch drag on the pitch and phone layouts.
- Fix approach: add a project with `devices["Pixel 7"]` (`hasTouch`) to `playwright.walker.config.ts` for pitch oracles in `tests/oracles/`.

## Test Coverage Gaps

**Visual baselines are Linux-only from CI:**
- What's not tested: visual regression locally on Windows. `snapshotPathTemplate` uses `-{platform}`; local runs use `updateSnapshots: "none"`, so Windows has no baselines and `@visual` specs fail locally.
- Files: `tests/visual/__baselines__/`, `tests/visual/gallery.visual.spec.ts`, `.github/workflows/update-snapshots.yml`
- Risk: visual regressions seen only after pushing.
- Priority: Medium. Update baselines only through the `update-snapshots` workflow.

**Component tests are string-render only:** `src/ui/ui.test.tsx` uses `renderToStaticMarkup`; interaction behaviour relies on Playwright.
- Priority: Low.

**Learner data run pending:** commit `f7bc41f` records the learner data run as pending for 8.1; data-dependent lessons are unverified on real data.

---

*Concerns audit: 2026-12-04*
