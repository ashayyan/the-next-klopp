---
phase: 14-build-feed-and-stable-preview
plan: "01"
subsystem: whats-new, coverage gate, deploy
tags: [build-feed, whats-new, coverage, vercel, preview]
requires:
  - phase: 09-coverage-ledger-and-gate
    provides: docs/coverage files and the check.ts gate this plan extends
provides:
  - "What's new build feed: phase, atom, kind and href per entry, validated"
  - "Build position (phase N of 458 done, next three atoms) generated into the whats-new route chunk"
  - "Ship-level rule: a phase that ships rows needs a whats-new entry with its phase"
  - "npm run preview:push to the long-lived preview branch and a fixed preview alias"
affects: [phases 10-13 branches (their ship-level run now needs a whats-new entry), every later atom phase]
tech-stack:
  added: []
  patterns: ["generated module with --write/--check, ignored by biome, checked in coverage:check and CI"]
key-files:
  created:
    - scripts/feed/position.ts
    - scripts/lib/feed.ts
    - scripts/preview-push.ts
    - src/routes/whats-new/position.generated.ts
    - src/routes/whats-new/ahead.ts
    - tests/walker/whats-new.spec.ts
  modified:
    - content/whats-new.json
    - src/schemas/lesson.ts
    - schemas/whats-new.schema.json
    - src/routes/whats-new.tsx
    - scripts/coverage/check.ts
    - scripts/coverage/model.ts
    - scripts/lib/content/rules/whats-new.ts
    - package.json
    - README.md
key-decisions:
  - "FEED-02 learner line is worded 'N chapters are ready for you in this build', not 'behind': copy-lint bans 'behind' (no-guilt contract)"
  - "Phase gate lives in coverage check.ts (knows the branch phase), not validate-content"
  - "Phases that own no ledger rows are done when a whats-new entry carries their phase; the position is a frontier"
  - "No ADR: numbers 0030+ are being taken on parallel branches; decisions are in 14-CONTEXT.md"
requirements-completed: [FEED-01, FEED-02, FEED-03]
duration: one session
completed: 2026-12-04
status: complete
commits: 3
plan_head_before: d2594ba
plan_head_after: c2e6fcd547981d0863701ed7b0eb10714a78b893
---

# Phase 14 Plan 01: Build feed and stable preview Summary

**What's new is now a validated build feed with the roadmap position on the page, a ship-level rule that a shipping phase must announce itself, and `npm run preview:push` for one fixed protected preview address.**

## Commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | 8fbeb81 | Schema fields, href and atom validator rules, backfill of phases 5, 7, 8, phase 14 entry |
| 2 | bf11427 | Position generator, feed page, CI and build wiring, walker spec |
| 3 | c2e6fcd | Ship-level whats-new rule, `preview:push`, README |

Docs commit (CONTEXT, PLAN, SUMMARY, VERIFICATION) follows. Nothing was pushed; `preview:push` was not run for real.

## What shipped

- **FEED-01.** Entries take optional `phase`, `atom`, `kind` (chapter, atom, platform, fix) and `href`. `href` must pass a schema regex and, in `npm run validate`, match a non-dev route read from `src/routes.ts`. `atom` must exist in `docs/coverage/atoms.json`. Eight old and new entries validate. The page shows kind, a mono atom id and "Go to /path".
- **FEED-02.** `scripts/feed/position.ts` writes `src/routes/whats-new/position.generated.ts`: phase 9 of 458 done (phases 10-13 are on other branches), next atoms T01.3.1, T01.3.2, T01.4.1, two chapter ids. The page reads `readChapterEnds()` after first render and shows how many chapters are ready for the learner.
- **FEED-03.** `npm run preview:push` runs the coverage gate and force-pushes HEAD to `refs/heads/preview`. Alias: `https://the-next-klopp-git-preview-ashayyans-projects.vercel.app` (pattern evidence in 14-CONTEXT.md D-04; not observable until the first push). Production stays `https://the-next-klopp.vercel.app`.

## Gate output

```
== preview:push on dirty tree
preview:push refused: the working tree has uncommitted or untracked files. Commit or remove them first.
== tsc
tsc: ok
== vitest run
 Test Files  237 passed (237)
      Tests  3997 passed | 11 skipped (4008)
== node scripts/validate-content.ts
validate-content: 13 lessons checked, no problems.
== npm run build:vercel
feed: phase 9 of 458 done · next T01.3.1, T01.3.2, T01.4.1 · 2 chapters · written
dist/assets/whats-new-DyvpRoTq.js     3.95 kB │ gzip:   1.66 kB
dist/assets/index-CPyGM5YL.js       526.91 kB │ gzip: 169.75 kB
bundle ok: 177 files
== npm run coverage:write, then node scripts/coverage/check.ts --level ship
coverage: 1502 rows · shipped 371 · in progress 0 · planned 1131 · waived 0 · level ship · phase 14
coverage: ok
== playwright walker, tests/walker/whats-new.spec.ts (port 4174) + track-zero footer for /whats-new
4 passed (whats-new.spec.ts); track-zero "what's new ends with the three footer links" ok
== biome (scratch copy, vcs off, 24 changed files)
Checked 24 files. No errors after format (6 files were reformatted and copied back).
```

Shell chunk: `index` 169.75 kB gzip (limit 220). The position module is only in the 1.66 kB gzip `whats-new` chunk (grep of `dist/assets` shows "Where the build is" and "doneThrough" in that chunk only).

## Deviations from Plan

**1. [Rule 2 - copy contract] Learner line not "behind".** `src/progress/copy-lint.test.ts` failed on the word "behind" in app source. The line is now "N chapters are ready for you in this build" and files are `ahead.ts` / `ahead.test.ts`. Commit bf11427.

**2. [Rule 3 - blocking test] `scripts/check-bundle.test.ts` pinned the exact `build:vercel` string.** Updated to the new first step. Commit bf11427.

**3. [Rule 3] `coverage:check` runs the position check first**, so `npm run coverage:check -- --level ship` still reaches `check.ts`. Commit bf11427.

**4. [Rule 3] `preview:push` runs the gate through `npm_execpath`** (node plus npm's own script), not `npm.cmd`, because Node refuses to spawn `.cmd` without a shell on Windows. It refuses when not started by npm. Commit c2e6fcd.

**5. Task commit order.** `package.json` was committed in two steps (the `preview:push` line landed with its script in task 3) so no commit points at a missing file.

## Notes for the merge

- Phases 10-13 own ledger rows. When they reach ship level they need a `whats-new.json` entry with their `phase` (kind `platform` for no learner-visible change), or `coverage: FAIL phase N ships rows but ...` blocks the PR. Their own branches will see the rule after they merge main.
- After merging, run `npm run coverage:write` once: the position frontier moves as those phases flip rows to shipped.
- `STATE.md` and `ROADMAP.md` were not edited (parallel branches change them). `docs/OVERNIGHT_LOG.md` untouched.
- First real push: run `npm run preview:push`, then `npm run smoke:protection -- https://the-next-klopp-git-preview-ashayyans-projects.vercel.app` to confirm the alias is PROTECTED and the alias name is as predicted.

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model (T-14-01..06 mitigations implemented and tested).

## Self-Check: PASSED

Files exist: scripts/feed/position.ts, scripts/lib/feed.ts, scripts/preview-push.ts, src/routes/whats-new/position.generated.ts, tests/walker/whats-new.spec.ts. Commits 8fbeb81, bf11427, c2e6fcd are ancestors of HEAD.
