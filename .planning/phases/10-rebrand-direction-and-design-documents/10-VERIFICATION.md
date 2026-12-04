---
phase: 10-rebrand-direction-and-design-documents
verified: 2026-12-04
status: passed_with_human_items
score: 5/5 requirements met in code and documents; 1 learner confirmation pending
---

# Phase 10 Verification: rebrand direction and design documents

Goal (ROADMAP Phase 10): REBRAND.md records why the look is replaced, what must survive and the success test; 2–3 directions are rendered as real screens at 3 widths and one is picked and recorded; BRAND.md defines name, wordmark, voice and imagery; DESIGN.md is rewritten for the chosen direction, still covers every brief §9 section and passes the colour-blind gate; STYLE.md sets copy and microcopy rules.

## Requirements

| Req | Truth | Evidence | Status |
|-----|-------|----------|--------|
| RB-01 | REBRAND.md: why, what must survive, success test | `docs/REBRAND.md` §1 (eight faults with files), §2 (Pitch Standard meaning, accessibility, anti-slop, budgets, traceability), §3 (seven-point test) | PASS |
| RB-02 | 2–3 directions as real screens at 3 widths; pick recorded in docs/decisions | Commits `5ec737d`, `bf10b47`: `/dev/directions/{blueprint,dither,section}/{home,lesson,tracks}`; 36 screenshots at 375 (+fold), 768, 1440 (names in REBRAND.md §5 and 10-01-SUMMARY); ADR 0032 `Picked: section` with builder and independent scores | PASS (learner confirmation pending, see below) |
| RB-03 | BRAND.md: name and wordmark use, voice, imagery | `docs/BRAND.md` §1 name, §3 voice, §4 wordmark and mark, §5 Libero, §6 illustration, §7 never | PASS |
| RB-04 | DESIGN.md rewritten, every brief §9 section, colour-blind gate passing | 8 `##` sections in order (`design-md.test.ts`), 50 catalogue components with six fields, 7 templates at 375/768/1440, §3.7b Section set passes `checkPalette` in both themes (test), `npm run palette` PASS for all sets | PASS |
| RB-05 | STYLE.md copy and microcopy rules | `docs/STYLE.md` §8 (plain words, short sentences, verb-object buttons, no guilt, hype or streak language, typography) | PASS |

## Must-haves from 10-01-PLAN

| Must-have | Check | Result |
|-----------|-------|--------|
| §3.7 parsed block unchanged in values | `npm run tokens:check` → `tokens ok: 4 file(s)`; design-md test "generates src/styles/tokens.css byte for byte" | PASS |
| §3.7b equals `section.tokens.json`, parses, passes the gate, table embedded | design-md tests "DESIGN.md section 3.7b target tokens (ADR 0032)" (4 tests) | PASS |
| Section 3 prose hexes exist in §3.7b (more than 40) | design-md test | PASS |
| ADR 0010 Superseded by 0032; 0032 structure | `adr-0010.test.ts`, `adr.test.ts` | PASS |
| design-cite guard fails an uncited visual PR, fails a fake section, body via env only | `check-pr-design-cite.test.ts` (17 tests); live run against `main`: exit 1 without a body, exit 0 with `DESIGN.md §2` | PASS |
| Every § reference in REBRAND/BRAND/DESIGN/STYLE resolves | `check-pr-design-cite.test.ts` "every § reference inside the four documents points at a real section" | PASS |
| CLAUDE.md binding rule | `.claude/CLAUDE.md` "Design rules (binding)" outside GSD markers | PASS |

## Gates

| Gate | Result |
|------|--------|
| `npx tsc --noEmit` | exit 0 |
| `npx vitest run scripts/design scripts/adr.test.ts src/routes` | 34 files, 660 tests passed |
| `npx vitest run` (full) | 231 files, 3961 passed, 11 skipped |
| `npm run tokens:check` | ok, 4 files |
| `npm run palette` | PASS floodlit, blueprint, dither, section (dark and light) |
| `npm run build` + `node scripts/check-bundle.ts` | built; bundle ok, 178 files |
| `node scripts/coverage/check.ts` (push and ship) | ok; no ledger rows owned by phase 10 |
| Biome (scratch copy, vcs off) | 6 files, no findings |

## Human verification (learner)

1. **Confirm or switch the direction.** The pick was made by Claude under delegation during the unattended run. Open `/dev/directions/section/home`, `/lesson`, `/tracks` (and the blueprint and dither equivalents) at 375, 768 and 1440 px. Say "keep Section" or name another; a switch now costs a token-set swap (ADR 0032).
2. **Libero's voice.** `af_heart` (American, grade A) is the default; `bf_emma` (British, B-) is the alternative. Listening happens in Phase 17.

## Open items handed to later phases (recorded, not gaps)

- Phase 11: swap §3.7 for §3.7b, add the six missing token slots, retarget team B to chalk with a gate amendment, narrow `banned-eyebrow` for coordinate labels, refresh `@visual` baselines (Linux CI workflow).
- Phase 12: redraw home, tracks and lesson figures, applying the review's borrow list and the three Section defects.
- Phase 13: upright pitch first on phone, thumb zone, safe areas, the learner's own floor first on tracks.
- After merge: add `design-cite` to branch protection only if the learner wants it required (it is not in the ADR 0007 required set).
