---
phase: 08-track-1-watch-gym-level-1
plan: "16"
subsystem: chapter-2-lessons
tags: [lesson, referee-team, var-basics, players-and-substitutions, law-3, law-5, law-6, regulation-template, registry-dates, glossary, T1-02]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-12 Regulation lesson pattern, golden lesson pitch-dimensions, published Sané scene"
provides:
  - "effective_date 2026-07-01 on src-ifab-offside and src-ifab-var-protocol (rule-dates gap closed)"
  - "content/tracks/t01-the-game/part-a/referee-team: draft Regulation lesson, 15 steps, 11 min, concepts referee-team and var-basics"
  - "content/tracks/t01-the-game/part-a/players-and-substitutions: draft Regulation lesson, 12 steps, 8 min"
  - "Five glossary entries: fourth-official, var, on-field-review, substitution, substitution-opportunity"
affects: [08-17, 08-21, 08-25]

actuals:
  tokens: 6800
  tasks: 3
  commits: 2
plan_head_before: 4dc89bb52ab4cc014a0ace322ecc219543b90484
plan_head_after: b88977e5da0acfe6a6e09f837d941e8123327836

tech-stack:
  added: []
  patterns:
    - "A page that shows the edition label 'Laws of the game 2026/27' in its own edition selector gets the edition date and nothing else"
    - "A Premier League difference is a <Fact source=src-pl-laws-2026-27> that opens with the words 'Premier League rule:' (no badge component exists yet)"
    - "A contested topic holds two sourced sides and one neutral sentence that names why they differ"

key-files:
  created:
    - content/tracks/t01-the-game/part-a/referee-team/lesson.json
    - content/tracks/t01-the-game/part-a/referee-team/lesson.mdx
    - content/tracks/t01-the-game/part-a/players-and-substitutions/lesson.json
    - content/tracks/t01-the-game/part-a/players-and-substitutions/lesson.mdx
  modified:
    - research/laws-of-the-game/sources.json
    - research/SOURCE_REGISTRY.json
    - content/glossary.json
    - content/lesson-manifest.json

key-decisions:
  - "Both lessons stay status draft; shippable was set in the working tree for the screen review only and restored before any further commit (the committed status was never shippable)"
  - "Dates added to both IFAB pages, because each fetched page shows 'Laws of the game 2026/27' as the selected edition in its header; the value is copied from src-ifab-laws-2026-27, no other date"
  - "No 'only the captain' text anywhere: the registry has no excerpt for it and the plan says it applies from 2027/28"
  - "The Premier League corner and ten-second differences are plain <Fact> sentences opening 'Premier League rule:', because no badge component is in the MDX map"

requirements-completed: []

coverage:
  - "ROADMAP Phase 8 success criterion 2 (Chapter 2 part A): the match and its officials, pinned to the IFAB edition and date, authored and screen-reviewed, ready for the Opus verifier (08-21)"
---

# Phase 8 Plan 16: referee-team and players-and-substitutions lessons Summary

**Registry dates on the IFAB offside and VAR pages, plus two draft Regulation lessons: who runs a match and how VAR reviews work (with the VAR accuracy debate as a Contested block), and Law 3 team size and substitutions.**

## What was built

- **Registry dates.** One plain fetch of each page (HTTP 200, `automated_access: yes`). `src-ifab-offside` (`https://theifab.com/laws/latest/offside/`): the page header shows the selected edition as "Laws of the game 2026/27" beside an older 2025/26 option, so `effective_date: 2026-07-01` was added. `src-ifab-var-protocol` (`.../video-assistant-referee-var-protocol/`): same header words "Laws of the game 2026/27", so `effective_date: 2026-07-01` was added. No other date was used (the acceptance check for any other effective_date exits 0). `build-registry.ts` rewrote the registry and `--check` passes; the registry diff is two added lines after a Biome format.
- **referee-team** ("Who runs a match?", 11 min, concepts `referee-team` and `var-basics`). Hook on the Sané goal still; see steps for the referee's final say (`<Rule Law 5>`), the other officials (`<Rule Law 6>` plus a `<Fact>` on the assistant referee), the VAR categories (`<Rule Law 5>`), the Premier League corner difference (`<Fact>` on `src-pl-laws-2026-27`), the review procedure (three `<Fact>` on the VAR protocol) and the VAR accuracy debate (`<Contested>`: League-reported 82 to 96 per cent against a 9,076-match meta-analysis with no meaningful goals-per-match change); touch with `order-sequence` (the four steps of a VAR check); predict and reveal (handball: on-field review); do on the Sané scene with three phases (the protocol covers a build-up offence; offside position is a factual check; the scene ends in a goal); three lock-ins; connect to players-and-substitutions and ball-in-and-out-of-play. Nothing claims VAR was used in 2017/18.
- **players-and-substitutions** ("How many players, and how many changes?", 8 min). Hook; see steps for team size and the minimum of seven (`<Rule Law 3>`), up to five substitutes (`<Fact>`) and the ten-second exit (`<Rule Law 3>` plus a `Premier League rule:` `<Fact>` for a late exit); touch with `order-sequence` (board, exit, substitute on); predict (at most how many substitution opportunities) and reveal; do on the Sané scene naming the City players in the move; three lock-ins; connect to referee-team. The text never types the edition date.
- **Glossary**: fourth-official, var, on-field-review (concept referee-team or var-basics); substitution, substitution-opportunity (concept players-and-substitutions). Each has a registry source and a definition of at most 30 words.

## Verification

- `node scripts/research/build-registry.ts --check`: up to date (220 entries).
- `node scripts/validate-content.ts`: 10 lessons checked, no problems (both new lessons draft; every step at or under 60 words). `npx biome check content`: clean.
- `grep -c "<Contested"` on referee-team: 1. `grep -c "1 July 2026"` on players-and-substitutions: 0. Both `lesson.json` say `"status": "draft"`; `git status` shows no tracked change after the review and no `.png`.
- Screen review (Task 3): fixtures build, preview on port 4175 (started and stopped by the review tool, 5173 never touched; no listener left on 4175), both lessons set to `shippable` in the working tree only, `npm run review:screens -- "/learn/<id>?step=<step>" --fixtures --port 4175 --widths 375,768,1440 --theme both` per step. Every report starts with `REVIEW: PASS`. No content fix was needed, so Task 3 has no commit.

### Step ids with `REVIEW: PASS`

referee-team: hook-who-decides, see-referee-final, see-other-officials, see-var-categories, see-pl-corner-review, see-var-procedure, see-var-accuracy, touch-order-var-check, predict-review-kind, reveal-review-kind, do-var-sane-goal, lock-in-referee-final, lock-in-clear-obvious, lock-in-pl-corner, connect-officials.

players-and-substitutions: hook-how-few, see-team-size, see-substitutes, see-ten-seconds, touch-order-substitution, predict-opportunities, reveal-opportunities, do-players-in-the-move, lock-in-minimum-players, lock-in-substitutes-count, lock-in-ten-seconds, connect-referee-team.

### Component findings for their owning plan

- The two `touch-order-*` steps carry 6 warnings each: `card-grid` at all three widths in dark and light (the order-sequence list), plus `banned-eyebrow`, `arrow-suffix` and `taste-copy` on the shared component. The Lesson Loop lesson uses the same component. Owner: the order-sequence interaction (07-17).
- The hook steps and the do steps carry the generic `copy-stat-strip` taste warning, as in 08-12 and the golden lesson.
- No `<PlRuleBadge>` or equivalent exists in the MDX component map (`src/content/mdx/components.tsx`); UI-SPEC wants a neutral "Premier League rule" Badge before the text and its own chip. This plan opens the sentence with "Premier League rule:" in plain text instead. Owner: a component plan before 08-25 uses the badge.

## Notes for the verifier (08-21)

- Not claim-checked, read these: the `order-sequence` item labels and order in both lessons (the Law 3 order board, then ten seconds, then substitute enters is not in a registry excerpt), the `revealText` of `predict-review-kind` and `predict-opportunities`, every quiz explanation, the do-step phase texts, and the five glossary definitions.
- Law 3 "no more than eleven players, one of them the goalkeeper" has no registry excerpt (only the minimum of seven does). It rests on the Laws PDF Law 3 text.
- The VAR category list in `see-var-categories` (goal, penalty, direct red card, mistaken identity, corner as a competition option) comes from `findings.md` and the VAR protocol page list a to d; the registry excerpts `var-five-categories` and `var-corner-option` carry the count of five and the corner option.
- `see-var-accuracy`: the closing sentence "The two measure different things." is an editorial reading of the two sides (a League panel of key decisions against goals per match); the registry note on the League source says its method is not directly comparable.
- `do-var-sane-goal` phase 1 ("on a close pass, offside position is a factual check, usually VAR-only") says nothing about this pass being close or offside.
- `src-pl-laws-2026-27` has no `effective_date`, so it is used only in `<Fact>`, never `<Rule>`.

## Deviations from Plan

None - plan executed as written. The "Premier League rule" badge is rendered as a text prefix because no badge component exists (recorded above; not a Rule 1 to 3 fix, since it would add a component outside this plan's files).

## Known Stubs

None.

## Threat Flags

None. T-08-37: the date was added only after reading the page header on a single fetch; value copied from the laws PDF entry. T-08-38: both fetched pages are `automated_access: yes`, no robots-forbidden or gambling source is cited. T-08-39: no `verification.json` was written; the Opus verifier runs in 08-21. T-08-SC: no install.

## Left open

- A `Premier League rule` Badge component (above).
- "Only the captain" (from 2027/28) is not taught; the registry holds no excerpt for it.
- The Walker 2026 on-field-review overturn study (`src-walker-var-review-plos-2026`) is not used; a second Contested block on whether on-field review is a safeguard could use it in a later plan.

## Self-Check: PASSED

- All four lesson files exist and both specs say `"status": "draft"`.
- Commits `00a887f` (Task 1) and `b88977e` (Task 2) are on the branch; `commits: 2` is measured from the plan ledger (`4dc89bb..HEAD`).
