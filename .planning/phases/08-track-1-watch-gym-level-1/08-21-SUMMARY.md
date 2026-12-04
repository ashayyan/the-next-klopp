---
phase: 08-track-1-watch-gym-level-1
plan: "21"
subsystem: content-verification
tags: [verification, separate-verifier, opus, watch-gym, missions, referee-team, players-and-substitutions, law-3, law-5, var, adr-0017, wg-01]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-15 three draft Level 1 missions and the watch-gym verify kind; 08-16 two draft Chapter 2 part A lessons; 08-17 Rule premierLeague badge"
provides:
  - "Separate-verifier Opus records (gsd-verifier/08-21, claude-opus-5-5) for wg1-city-liverpool-flank, wg1-city-liverpool-shot-spot, wg1-city-liverpool-scorer, players-and-substitutions and referee-team"
  - "A list of authoring fixes for the four items that cannot ship yet"
affects: [08-23, 08-24, 08-26, 08-28]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 3d453e06392679b699889bfdc8f8f7b4fc6627d1
plan_head_after: 12a8ccb8217dcf5ee1b9bbc118082f99cbad6328

tech-stack:
  added: []
  patterns:
    - "A mission is checked against the scene, the catalog and the hash-pinned raw Wyscout tables (manifest input sha256 equals the local events.zip and matches.zip), not a web fetch"
    - "A lesson claim whose source refuses the fetch (403 crawler challenge) is recorded unsupported with the refusal as the hashed passage, because verify-lesson has no not-read path"

key-files:
  created:
    - content/watch-gym/level-1/wg1-city-liverpool-flank/verification.json
    - content/watch-gym/level-1/wg1-city-liverpool-shot-spot/verification.json
    - content/watch-gym/level-1/wg1-city-liverpool-scorer/verification.json
    - content/tracks/t01-the-game/part-a/players-and-substitutions/verification.json
    - content/tracks/t01-the-game/part-a/referee-team/verification.json
  modified:
    - .planning/phases/08-track-1-watch-gym-level-1/deferred-items.md

key-decisions:
  - "Shot-spot media.local confirmed: matches_England.json gives wyId 2499754 Manchester City - Liverpool 5 - 0 on 2017-09-09 (competition 364); the shot's eventSec 1871.28 in 2H is 31:11, match clock 76:11, so minute 76 is right for a video clock (reports that round up would say 77')"
  - "Scorer reveal unsupported: the 2.4 s runs from Mendy's cross (eventSec 1868.89) to the shot (1871.28); Wyscout holds no reception time and the reconstruction shows the ball arriving at the shot"
  - "players-and-substitutions three-opportunity claim unsupported: Law 3.2 limits it to top-division first teams and senior A internationals using five substitutes, with half-time changes extra"
  - "referee-team 'direct red card' unsupported: the 2026/27 Law 5.4 and VAR protocol name red card including a clearly incorrect second caution (the IFAB web page still shows the struck-through old wording)"
  - "Rogerson meta-analysis side not read: doi.org redirected to journals.sagepub.com, which returned HTTP 403 'Just a moment...'; no retry, recorded unsupported"
  - "Premier League pages (automated_access unknown) fetched once each after reading robots.txt (news paths allowed) and the Terms of Use (personal download allowed, no robot clause)"

requirements-completed: [WG-01]

coverage:
  - id: D1
    description: "Three Level 1 mission records by a separate Opus verifier, judged against the scene, catalog and raw match/event tables"
    requirement: WG-01
    verification:
      - kind: command
        ref: "node scripts/content/verify-content.ts --record watch-gym/<id> (exit 0 for all three); node scripts/validate-content.ts (11 lessons, no problems)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Two Chapter 2 part A lesson records by a separate Opus verifier, each cited page fetched once where allowed"
    requirement: WG-01
    verification:
      - kind: command
        ref: "npm run content:verify -- --record <id> (exit 0 for both); node scripts/validate-content.ts (no problems)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Rogerson abstract (403) is read by a person before referee-team ships"
    requirement: WG-01
    verification: []
    human_judgment: true
    rationale: "The source refused the automated fetch; a person must read it in a browser and the record must be redone"
---

# Phase 8 Plan 21: separate-verifier records for the Level 1 missions and Chapter 2 part A Summary

**Five Opus verification records by `gsd-verifier/08-21`: two missions fully supported, the scorer mission and both Chapter 2 part A lessons carry unsupported claims with authoring fixes listed below, so all four stay draft.**

## Performance

- **Start:** 2026-11-30T16:07:40Z. **End:** 2026-11-30T16:17Z. **Duration:** about 10 min.
- **Tasks:** 2 (1 tracer, 1 auto). **Commits:** 2 plus this SUMMARY commit. **Files:** 5 records plus `deferred-items.md`.

## Verdicts

| Item | Claims | Supported | Unsupported |
|------|--------|-----------|-------------|
| wg1-city-liverpool-flank | 5 | 5 | 0 |
| wg1-city-liverpool-shot-spot | 5 | 5 | 0 |
| wg1-city-liverpool-scorer | 5 | 4 | 1 (`shooter/reveal`) |
| players-and-substitutions | 6 | 5 | 1 (`reveal-opportunities/fact-1`) |
| referee-team | 14 | 12 | 2 (`see-var-categories/rule-1`, `see-var-accuracy/contested-1.side-2`) |

## How each was read

- **Missions** (no web fetch, as the plan says): the scene `wyscout-2499754-sane-goal` (events, frames, entities, team attack `ltr` in period 2), `public/data/catalog.json` and the dataset manifest. The raw tables under `pipeline/data/raw/wyscout/` (git-ignored) hash-match the manifest inputs (`events.zip` 877e015b..., `matches.zip` c8f92bb7...), so the match label, date, competition, player ids and `eventSec` were read from them. Every window lies inside the scene (0 to 18.97 s). Answers are reachable: De Bruyne receives at (69.73, 23.62), inside row 1 (17 to 34 m, "left of centre"); the shot-spot key is the shot start (99.5, 24.84) with 4 m tolerance; Sané is the only shooter, at 18.37 s. Raw Wyscout y rises towards the attacking side's right (registry excerpt `coords-axes`), and the pipeline keeps origin top-left with y down, so y = 0 is City's left touchline.
- **Lessons:** one plain fetch each at 16:12Z: IFAB Laws 2026/27 PDF (200), IFAB VAR protocol page (200), PL 2026/27 laws article (200), PL VAR news of 10 Feb 2024 (200), Nature Scientific Data article (200), Rogerson DOI (403 crawler challenge, not retried). Fetched pages live only in the session scratchpad; verdict files are in git-ignored `test-results/verify/`. Records hold hashes, paraphrased excerpts (25 words max) and verdicts only.
- **Author notes checked:** shot-spot minute 76 and date confirmed (above). Law 3 "no more than eleven players" is supported by Law 3.1 (PDF p.59), so it no longer needs a registry excerpt to be true (the registry could add one). Both "Premier League rule" texts are now `<Rule premierLeague>` cards (08-17), not plain `<Fact>` sentences; their League source was read.

## Issues and suggested authoring fixes (the verifier changed no content)

1. **wg1-city-liverpool-scorer, `shooter/reveal` (unsupported).** "about 2.4 seconds after Mendy's pass reaches him" — the 2.4 s is from Mendy's cross to the shot; the data has no reception time, and the clip shows the ball arriving as Sané shoots. Fix: "Sané takes the shot about 2.4 seconds after Mendy plays the ball to him. The data marks this shot as a goal."
2. **players-and-substitutions, `reveal-opportunities/fact-1` (unsupported).** Law 3.2 sets "at most three substitution opportunities" only for top-division first teams and senior A internationals that allow five substitutes, with half-time changes on top. Fix: "In top-division and senior international matches that allow five substitutes, each team gets at most three substitution opportunities, plus half-time." Make the same change in the `predict-opportunities` question and `revealText`, and in the glossary `substitution-opportunity` definition (not claim-checked, same flaw).
3. **referee-team, `see-var-categories/rule-1` (unsupported).** "direct red card" is the old wording; Law 5.4 (2026/27, PDF p.77) and the protocol (p.154) say "red card (including a clearly incorrect second caution)", and the PL article says the League applies the second-yellow review. Fix: "...goal, penalty, red card (including a clearly wrong second yellow), mistaken identity and, as a competition option, a corner."
4. **referee-team, `see-var-accuracy/contested-1.side-2` (not read, recorded unsupported).** The SAGE page refused the fetch. A person must read the Rogerson et al. 2024 abstract in a browser and the record must be redone; the registry excerpts `no-goal-effect` and `sample` already state the claim. Content note: this side measures goals per match, not decision accuracy, so it does not answer the step's question "Does VAR get more decisions right?". Better: use a source on decision accuracy for side 2 (for example `src-walker-var-review-plos-2026`), or reword the question to "Has VAR changed the game?".

### Presentation notes (claims supported; fix when convenient)

- **players-and-substitutions, `see-ten-seconds/rule-2`** carries the "Premier League rule" badge, but the late-exit one-minute wait is the IFAB Law 3.5 for everyone; the PL article lists it as a mandatory Law change. Suggest dropping `premierLeague` on that card. `see-pl-corner-review` is a real League difference and keeps it.
- **referee-team, `do-var-sane-goal` phase 3** says "The referee decides first, then the VAR checks." on a 2017/18 goal (no VAR in the League then). The step opens "Imagine today's protocol", so it is not a false claim, but "would check" reads safer.
- **Glossary `on-field-review`** says it is "a review for subjective decisions"; the protocol also allows one for a factual decision to "sell" it. Optional: "usually for subjective decisions".
- Checked and fine (not claim-extracted): both `order-sequence` orders (Law 3.3; protocol principles 2 to 5), `predict-review-kind` reveal, all six quiz explanations, the do-step phase texts against the scene events, and the glossary lines `fourth-official`, `var`, `substitution`.
- Checks the plan asked for: every `<Rule>` cites `src-ifab-laws-2026-27` (effective 2026-07-01); VAR accuracy is a `<Contested>` with two sourced sides; no text claims VAR was used in 2017/18.

## Task Commits

1. Task 1 (tracer): `c399a12` three mission records
2. Task 2: `12a8ccb` two lesson records

## Deviations from Plan

**1. [Rule 3 - Blocking] The lesson verifier has no not-read path**
- **Found during:** Task 2
- **Issue:** ADR 0017's `read: "not-read"` exists only in `verify-content.ts`; `verify-lesson.ts` and the lesson record schema have no `read` field, so the 403 on the Rogerson source could not be recorded as not-read.
- **Fix:** recorded the claim `unsupported` with the actual 403 response as the hashed passage and an excerpt that says it was not read; the shippable gate blocks it the same way. The tooling gap is logged in `deferred-items.md` (From 08-21). No code changed.
- **Commit:** `12a8ccb`

**2. [Note] Plan wording "PL differences are `<Fact>` with the badge"** — since 08-17 they are `<Rule premierLeague>` cards with the badge. Checked as built; the misplaced badge on `see-ten-seconds/rule-2` is listed above.

**Total deviations:** 1 blocking workaround, 1 note. **Impact:** none on scope; the unread claim still blocks shipping.

## Verification

- `node scripts/validate-content.ts`: 11 lessons checked, no problems (after each task and in each commit hook).
- Acceptance: 3 mission records; both lesson records present; `git diff --name-only 3d453e0..HEAD` lists only the five `verification.json` files (no `mission.json`, `lesson.json` or `lesson.mdx`); every record names verifier `gsd-verifier/08-21` (authors `gsd-executor/08-15` and `/08-16`) and model `claude-opus-5-5`; verdict files are git-ignored.
- Tracer gate: verify re-run after Task 1 passed before Task 2 started.

## Known Stubs

None.

## Threat Flags

None. T-08-50: fresh Opus verifier, author never the verifier. T-08-51: no passage in any record; verdicts in `test-results/`, fetched pages only in the session scratchpad. T-08-52: no source with `automated_access: no` was cited; the 403 was not retried; the unknown-access PL pages were fetched once after robots.txt and the Terms were read. T-08-SC: no install.

## Next

Ready for 08-22. Before 08-23 ships the Watch Gym, the scorer reveal needs its fix and a fresh record; before 08-28 ships Chapter 2, the two lessons need fixes 2 to 4 and fresh records.

## Self-Check: PASSED

- All five `verification.json` files exist.
- Commits `c399a12` and `12a8ccb` are ancestors of HEAD; `commits: 2` measured from the ledger (`3d453e0..HEAD`).

## Authoring fix (orchestrator loop)

All files stay `draft`; no `verification.json` touched. Records are stale and need fresh separate-verifier runs before shipping.

1. **wg1-city-liverpool-scorer** (`a61475e`): reveal now says the shot comes "about 2.4 seconds after Mendy's cross". Id, answer and window unchanged.
2. **players-and-substitutions** (`a1f3aac`): the three-opportunities claim carries the Law 3.2 scope (top-division first teams and senior international matches with five substitutes; half-time changes use none) in the predict question, the predict reveal, the `reveal-opportunities` Fact and glossary `substitution-opportunity` (27 words, under the 30 limit). Presentation note applied: `premierLeague` badge dropped from the late-exit Rule (IFAB Law 3.5); `src-pl-laws-2026-27` removed from the lesson's source list since nothing cites it now. Manifest regenerated.
3. **referee-team** (`795e3c0`): "direct red card" became "red card (including a clearly wrong second yellow)".
4. **referee-team `see-var-accuracy`** (`795e3c0`): `src-walker-var-review-plos-2026` (automated_access yes, CC BY 4.0, not gambling-related) measures how often Premier League pitch-side reviews change the call, not decision accuracy. No registered source measures accuracy against the League's 82 to 96 per cent figure, so the fallback applied: question is now "Has VAR changed the game?", side 2 cites Walker et al. (250 reviews in 1,520 matches, about 95 per cent changed) and Rogerson is out of the lesson (spec source list updated). Rogerson stays in the registry. Not fetched: no source was fetched in this fix.
5. **Presentation notes applied** in `795e3c0`: `do-var-sane-goal` phase 3 now "would decide ... would check"; glossary `on-field-review` says "usually for subjective decisions".

Checks: `node scripts/validate-content.ts` and `npm run validate -- --write` end with no problems (11 lessons).

### Authoring fix 2

- **referee-team `see-var-accuracy`** (`bdfa0f2`): side 2 is now the League article's own "too slow, hurts the flow" view (`src-pl-var-accuracy-2024`, excerpt `too-slow`) against side 1's 82 to 96 per cent accuracy figure, so the sides answer "Has VAR changed the game?" from two positions. Body line: "Both views come from the same League article." Walker and Rogerson are no longer cited in the lesson (Walker removed from the spec source list). Needs a fresh record; stays draft.
- **Registry** (`49c0e32`): `src-nature-pappalardo-wyscout-events` `automated_access` is now `no` (nature.com robots.txt disallows anthropic-ai, ClaudeBot, Claude-Web; the note points to the Europe PMC copy). Edited in `research/pitch-geometry/sources.json`, registry rebuilt and biome-formatted; `build-registry.ts --check` passes. Under ADR 0017 a verifier must now name this source with `--manual-check` in `verify-content.ts`.

## Re-verification

A new separate verifier, `gsd-verifier/08-21-reverify` (claude-opus-5-5), wrote these records. It authored none of this content and is not the first 08-21 verifier. It used the same tools: `verify-content.ts --worksheet/--record` for the mission and `npm run content:verify -- --worksheet/--record` for the lessons. It edited no content. Verdict files are in git-ignored `test-results/verify/*.reverify.verdicts.json`.

| Item | Claims | Supported | Unsupported | Commit |
|------|--------|-----------|-------------|--------|
| wg1-city-liverpool-scorer | 5 | 5 | 0 | `7e77a85` |
| players-and-substitutions | 6 | 6 | 0 | `d752f3b` |
| referee-team | 14 | 13 | 1 (`see-var-accuracy/contested-1.side-2`) | `ccedba3` |

**How each was read**
- **Scorer mission:** no web fetch. The verifier checked the scene, the catalog and the raw Wyscout tables. The local `events.zip` and `matches.zip` hash-match the manifest inputs. Raw event 185704192 is `subEventName: "Cross"` by player 26136 (B. Mendy) at eventSec 1868.89. Shot 185704194 is by player 245364 (L. Sané) at 1871.28, with tag 101 (goal). The gap is 2.39 s, so "about 2.4 seconds after Mendy's cross" holds. The other four claims were unchanged and still hold.
- **Lessons:** each page was fetched once on 2026-11-30, with HTTP 200 for all: the IFAB Laws 2026/27 PDF, the IFAB VAR protocol page, the PL 2026/27 laws article, the PL VAR news of 10 Feb 2024 and Walker et al. (PLOS ONE). The verifier read robots.txt for the PL, PLOS and IFAB hosts first; IFAB has no robots.txt (404). It also read the PL Terms: they allow personal download and have no robot clause.
- **Nature credit line** (`do-players-in-the-move/fact-1`, `do-var-sane-goal/fact-2`): nature.com was not fetched because its robots.txt disallows `anthropic-ai`, `ClaudeBot` and `Claude-Web`. The verifier read the DOI's Europe PMC REST record instead (PMC6817871: Pappalardo and six co-authors, one of them at Wyscout; CC BY). The record keeps the registry URL, as the binding check requires, and its excerpt says how the line was read. Suggestion: update the registry `automated_access` note for `src-nature-pappalardo-wyscout-events` to say that robots.txt bars Claude agents.

**Fixes confirmed**
- Law 3.2 scope: the Fact, the predict question and revealText, and glossary `substitution-opportunity` now match PDF p.59 (top-division first teams and senior A internationals with five substitutes; half-time changes are extra).
- Red card wording: now matches Law 5.4 (2026/27), "red card (including a clearly incorrect second caution)".
- The late-exit Rule no longer carries the `premierLeague` badge. The presentation notes (do-step phase 3 "would", glossary `on-field-review` "usually") are in place.

**Still unsupported: `referee-team` `see-var-accuracy/contested-1.side-2`**
- The numbers are right. The Walker et al. abstract gives 1,520 matches (2021/22 to 2024/25), 250 pitch-side reviews and 95% overturned.
- As a `<Contested>` side, it does not answer "Has VAR changed the game?" from a second position. It gives the overturn rate at the monitor. The authors say that rate "may be expected" because referees are sent there only for likely errors. It agrees with side 1, and the step body itself says "The two measure different things". A contested pair needs two opposing answers.
- Suggested authoring fix: keep the question and give side 2 a real counter-position. One option is the same League article (`src-pl-var-accuracy-2024`, excerpt `too-slow`): Scholes says decisions take too long and the in-stadium experience is "nowhere near good enough". A better option is an independent source on the cost of VAR. Rogerson et al. (goals per match unchanged) would also work, but SAGE refuses automated fetches, so a person must read it in a browser first. Walker et al. can stay in the lesson as a plain `<Fact>` about pitch-side overturns.
- `referee-team` stays draft until side 2 is fixed and re-recorded. `wg1-city-liverpool-scorer` and `players-and-substitutions` now have fully supported records.

### Re-verification 2

After Authoring fix 2, the same verifier, `gsd-verifier/08-21-reverify` (claude-opus-5-5), recorded `referee-team` again in `03869f8`. All 14 claims are supported. It edited no content.

- **Side 2 is supported.** The verifier used the one fetch already made of the 10 Feb 2024 League article (`src-pl-var-accuracy-2024`, 16:25Z) and made no new fetch. In it, Scholes says the League does too many checks, they take too long, and "it's affecting the flow of the game".
- **The sides disagree on the question.** Side 1 says VAR changed the game for the better: correct key decisions rose from 82 to 96 per cent. Side 2 says it changed the game for the worse: checks are slow and break the flow. The body line "Both views come from the same League article" is true and honest. Optional: an independent source on the cost of VAR would make the debate stronger than one speaker weighing a trade-off.
- **Nature credit line:** read again through the Europe PMC record of the DOI. `verify-lesson.ts` has no `--manual-check` or `not-read` path; that gap was already logged from 08-21. The record's excerpt says how the line was read.
- Walker and Rogerson are no longer cited in the lesson.
