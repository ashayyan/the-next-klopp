---
phase: 14-build-feed-and-stable-preview
status: passed-with-follow-up
verified: 2026-12-04
requirements: [FEED-01, FEED-02, FEED-03]
---

# Phase 14 Verification

| Requirement | Evidence | Result |
| ----------- | -------- | ------ |
| FEED-01 What's new is a build feed | `content/whats-new.json` has phase, atom, kind, href on 7 entries; `scripts/lib/content/rules/whats-new.test.ts` (bad href, dev route, bad atom, no route table), `schemas` fixtures (5 new invalid, 1 new valid), `src/routes/whats-new.test.tsx` (kind, mono atom, link, hostile hrefs not linked), walker `whats-new.spec.ts` (link opens in app, all hrefs internal, axe clean) | pass |
| FEED-02 Build position beside the learner's | `scripts/feed/position.test.ts` (frontier, next three, waived, no-row phase), `src/routes/whats-new/ahead.test.ts` (count and line), page test for the block, walker spec reads the learner line after first render. `build:vercel`: position module only in the 1.66 kB gzip `whats-new` chunk, shell `index` 169.75 kB gzip | pass |
| FEED-03 Stable protected preview URL | `scripts/preview-push.test.ts` (refuses main, master, detached, dirty), live run refused on a dirty tree, README names both URLs, alias pattern derived from `vercel inspect` evidence (14-CONTEXT D-04) | pass for tooling; alias itself not observable until the first push |
| D-03 Phase gate | `scripts/coverage/check.test.ts`: ship level fails a phase that ships rows with no entry for it, passes with one, skips at push level and for a phase with no shipped rows; `node scripts/coverage/check.ts --level ship` ok on this branch | pass |
| D-05 Phase 14 entry | `whats-new.json` entry phase "14", kind platform | pass |

## Gates

`npx tsc --noEmit` ok. `npx vitest run`: 237 files, 3997 passed, 11 skipped. `node scripts/validate-content.ts`: no problems. `npm run build:vercel`: `bundle ok: 177 files`. `npm run coverage:write` then `node scripts/coverage/check.ts --level ship`: ok. Walker: `tests/walker/whats-new.spec.ts` 4 passed on port 4174. Biome on changed files from a scratch copy: clean.

## Follow-up for a human

1. First `npm run preview:push` from a clean branch, then `npm run smoke:protection -- https://the-next-klopp-git-preview-ashayyans-projects.vercel.app`. This confirms the alias name and that it is protected. Not done here (no push by order).
2. Branches for phases 10-13 need a `whats-new.json` entry with their `phase` before their ship-level check passes.
3. The learner line "N chapters are ready for you" counts only Track 1 chapters (`chapters.json`); other tracks join when they have chapters.
