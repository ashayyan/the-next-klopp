---
phase: 11-re-skin-tokens-primitives-and-pitch
verified: 2026-12-04
status: passed
score: 3/3 requirements verified
head: 3897363
---

# Phase 11 Verification: Re-skin: tokens, primitives and pitch

## Requirements

| ID | Requirement | Status | Evidence |
|----|-------------|--------|----------|
| RB-06 | Tokens regenerated from the new DESIGN.md drive Tailwind and the pitch; the palette gate passes. | VERIFIED | DESIGN.md §3.7 block = `section.tokens.json` (`design-md.test.ts` "is the picked direction's set, verbatim"); `npm run tokens:check` → `tokens ok: 4 file(s)`; `npm run palette` → PASS for section, blueprint and dither in both themes; ring rules and unchanged thresholds tested in `check-palette.test.ts` ("team B as a chalk ring"); ADR 0032 "Amendment: Phase 11"; motion tokens and the duration guard `src/styles/motion.test.ts` pass; fonts 147,692 B (`npm run fonts -- --check` → `fonts ok`). |
| RB-07 | Every primitive and registered interaction is re-skinned in the dev gallery at 3 widths with no shipped-lesson walker regression. | VERIFIED | All 37 primitives restyled (D-09 to D-11); 13 `interaction-<id>` gallery entries, one per `INTERACTIONS` entry, locked by `gallery.test.tsx` ("registered interactions in the gallery (RB-07)"); gallery frames render at 375, 768 and 1440 in both themes; walker on this worktree's own server: 430 passed, 0 failed (axe, keyboard at three widths, reduced motion, perf budgets). |
| RB-08 | The Pitch Standard renders in the new direction with glyph and legend meanings unchanged. | VERIFIED | `src/pitch/section.test.tsx` (dot grid, measure mode, read-out, chalk ring, ball the only orange, every legend label unchanged); `design-md.test.ts` §4 registry-order tests pass; `pitch-fixes`/walker legend checks green; screenshots of the gallery pitch, glyph sheet and a lesson at 375/768/1440 reviewed. |

## Must-haves

- [x] Section set live, tokens:check and palette pass, no threshold loosened (THRESHOLDS asserted 8 / 15 / 3).
- [x] Team B ring rules behind `meta.teamB`, ADR 0032 amended, tests added.
- [x] Seven duration tokens, two easings, guard test; the one literal (OrderSequence slide) migrated to `src/ui/motion.ts`.
- [x] Geist Pixel under the `pixel` key, fonts under 200 KB.
- [x] Primitives and every registered interaction re-skinned in `/dev/gallery`.
- [x] Pitch: Section surface and lines, 5 m dot grid, mono chips and numbered callouts, measure mode with dimension lines in metres, read-out panel, team A filled blue, team B chalk ring, ball the only orange; legend meanings unchanged.
- [x] Shipped lessons green: walker 430/430, shell `index` 169.81 KB gzip (budget 220), perf spec within the 300 KB lesson-route budget.

## Gates

`npx tsc --noEmit` 0 errors · `npx vitest run` 4004 passed with 3 known load timeouts that pass alone (130/130) · `npm run tokens:check` ok · `npm run palette` PASS · `node scripts/validate-content.ts` 13 lessons, no problems · `npm run build:vercel` bundle ok · walker 430 passed (private config, port 4175, own `dist-walker`) · `node scripts/coverage/check.ts --level ship` ok.

## Review screenshots

Home, `/learn/pitch-areas` and `/tracks` at 375, 768 and 1440 (dark; the lesson also light), plus gallery pages, in the scratch folder `p11shots` and `p11/s` (not committed). Fixed from them: 768 px bar crowding, two-digit sequence badge overflow. Home and tracks are still the pre-rebrand layouts in the new skin; their redraw is Phase 12 by plan.

## Human / CI follow-up

- **Visual baselines:** every `@visual` baseline is stale and 13 gallery entries plus two pitch states are new. Regenerate them with the `update-snapshots` workflow (Linux CI); none were generated locally.
- Remove the scratch `mainwt` worktree (junction first; see the SUMMARY's housekeeping note).
