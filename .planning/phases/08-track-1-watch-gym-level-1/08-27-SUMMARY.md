---
phase: 08-track-1-watch-gym-level-1
plan: "27"
subsystem: content-verification
tags: [verification, separate-verifier, opus, chapter-2, the-match-and-its-officials, laws-1-8-9-10-15-16-17, authored-scenes, adr-0017, t1-02]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-25 draft ball-in-and-out-of-play and kick-off-and-dropped-ball, the three authored restart scenes and the Chapter 2 wrap-up block"
provides:
  - "Separate-verifier Opus records (gsd-verifier/08-27, claude-opus-5-5) for ball-in-and-out-of-play, kick-off-and-dropped-ball and chapters/the-match-and-its-officials"
  - "One authoring fix (ball-in-and-out-of-play reveal text and reveal body) that must land, with a fresh record, before that lesson ships"
affects: [08-28]

actuals:
  tokens: 3300
  tasks: 2
  commits: 2
plan_head_before: cf5f665e903b7d08c1c698d6d4ade7557b10c6bc
plan_head_after: fc50c19893a41009757892c462e31396a05ce082

tech-stack:
  added: []
  patterns:
    - "Verdict passages are cut from the one fetch by a scratchpad script using start and end anchors in the normalised text, so every hashed passage is text the source served"
    - "An authored restart scene is checked by distance: every opponent against the cited Law distance, the ball against the restart's placement rule, and the zone outline against the Law geometry"

key-files:
  created:
    - content/tracks/t01-the-game/part-a/ball-in-and-out-of-play/verification.json
    - content/tracks/t01-the-game/part-a/kick-off-and-dropped-ball/verification.json
    - content/tracks/t01-the-game/verification/the-match-and-its-officials.json
  modified: []

key-decisions:
  - "ball-in-and-out-of-play: all 6 claims are supported, but the lesson stays draft. The reveal text and the reveal body say 'Only the whole ball over a line puts it out'. Law 9.1 also puts the ball out of play when the referee stops play, and in some cases when the ball touches a match official."
  - "kick-off-and-dropped-ball: all 13 claims are supported. The props, quiz explanations, glossary lines and the four authored scenes it shows all match Laws 8, 15, 16 and 17. There is no blocking issue."
  - "chapters/the-match-and-its-officials: all 5 claims are supported and read by automated fetch (Laws 1.7, 8.1, 10.1 and 17.1). None is not-read."
  - "The corner zone in corner-kick-positions is correct. Its outer arc is 10.15 m from the corner point, which is 9.15 m from the 1 m corner arc. Its inner edge is the corner arc."

requirements-completed: []

coverage:
  - id: D1
    description: "Records by a separate Opus verifier for the two remaining Chapter 2 lessons. Every claim, prop, quiz explanation, glossary line and authored scene is judged against the 2026/27 Laws PDF."
    requirement: T1-02
    verification:
      - kind: command
        ref: "npm run content:verify -- --record ball-in-and-out-of-play (6 claims, 0 unsupported) and --record kick-off-and-dropped-ball (13 claims, 0 unsupported); node scripts/validate-content.ts (13 lessons, no problems)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Chapter 2 wrap-up record by a separate Opus verifier"
    requirement: T1-02
    verification:
      - kind: command
        ref: "node scripts/content/verify-content.ts --record chapters/the-match-and-its-officials (5 claims, 0 unsupported, 0 not read); node scripts/validate-content.ts (no problems)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The ball-in-and-out-of-play 'Only the whole ball over a line' text is fixed and re-recorded before the lesson ships"
    requirement: T1-02
    verification: []
    human_judgment: true
    rationale: "The verifier edits no content. The author must fix the text, and then a fresh verifier must re-record the lesson, because the edit stales this record."
---

# Phase 8 Plan 27: separate-verifier records for the rest of Chapter 2 and its wrap-up Summary

**`gsd-verifier/08-27` wrote three Opus records. All 24 claims are supported: 6 in ball-in-and-out-of-play, 13 in kick-off-and-dropped-ball and 5 in the Chapter 2 wrap-up. kick-off-and-dropped-ball and the wrap-up have no blocking issue. ball-in-and-out-of-play stays draft over one reveal sentence that overstates Law 9.**

## Performance

- **Start:** 2026-11-30T21:11:19Z. **End:** 2026-11-30T21:20Z. **Duration:** about 9 min.
- **Tasks:** 2 (1 tracer, 1 auto). **Commits:** 2 plus this SUMMARY commit. **Files:** 3 records.

## Verdicts

| Item | Claims | Supported | Unsupported | Not read | Other issues (block per playbook 6.4) | Can ship after record? |
|------|--------|-----------|-------------|----------|-----------------------------------------|------------------------|
| ball-in-and-out-of-play | 6 | 6 | 0 | 0 | 1 (reveal text and reveal body) | no, fix 1 |
| kick-off-and-dropped-ball | 13 | 13 | 0 | 0 | none | yes |
| chapters/the-match-and-its-officials | 5 | 5 | 0 | 0 | none | yes, once both lessons can ship |

Every record names verifier `gsd-verifier/08-27` and model `claude-opus-5-5`. The author is `gsd-executor/08-25`. Each lesson record's `contentSha256` equals its worksheet hash: `7d722aa2…` for ball-in-and-out-of-play and `b99f48fa…` for kick-off-and-dropped-ball. The chapter record's hash equals `f59c89da…`. Every chapter claim is `read: "automated-fetch"`.

## How each was read (one plain fetch per page, 2026-11-30)

- **robots.txt first:**
  - `downloads.theifab.com` answers 401 and `theifab.com` answers 404, so neither host has a robots.txt.
  - `www.premierleague.com` gives `User-agent: *` with query-parameter disallows only, so the news path is allowed.
  - `www.ebi.ac.uk` does not bar `/europepmc/`.
- **IFAB Laws 2026/27 PDF** (`src-ifab-laws-2026-27`, automated_access yes): 200 at 21:12:55Z, 23.4 MB, converted with `pdftotext`. The pages used:
  - Law 1.2 on p.45 and Law 1.7 on p.48.
  - Law 8 on pp.97-98.
  - Law 9 on p.101 and Law 10.1 on p.103.
  - Law 15 on pp.141-142, Law 16 on p.145 and Law 17 on p.149.
- **IFAB law-changes page** (`src-ifab-law-changes-2026-27`, yes): 200 at 21:12:56Z. The body heading is "Law changes 26/27". It lists the five-second visual countdown for delayed throw-ins (Law 15) and goal kicks (Law 16).
- **PL 2026/27 Laws article** (`src-pl-laws-2026-27`, access unknown): 200 at 21:12:57Z. Its title is "How the Laws of the Game are changing in 2026/27" and it is dated 23 Aug 2026. Under "changes to the Laws ... that are mandatory and will be implemented in the Premier League", it lists "a five-second countdown and restart reversal for clearly delaying throw-ins and goal-kicks". The PL Terms were read in 08-21 (personal download allowed, no robot clause).
- **Wyscout paper** (`src-nature-pappalardo-wyscout-events`, automated_access **no**): nature.com was **not** fetched. The verifier read the Europe PMC REST full-text XML of PMC6817871 (200, 21:12:57Z), as the registry note directs. It gives the title, Pappalardo and six co-authors, the Wyscout, Chiavari affiliation and CC BY 4.0. The record keeps the registry URL, as the binding check requires, and its excerpt says how the line was read.
- **Sané scene** `wyscout-2499754-sane-goal` (local copy read at 21:15:24Z): `data/` and `public/data/` both hash `2eefca2b…`.
  - Event 8 (Mendy pass, t 15.98) ends at (99.5, 24.84), and event 9 (Sané shot, goal true, t 18.37) starts there. That point is inside the penalty area (x ≥ 88.5, y 13.84 to 54.16).
  - Event 9 ends at x 105, y 30.95, with `endApprox: true`. x 105 is the goal line, and y 30.95 is between the posts (30.34 to 37.66).
  - City attack left to right in period 2. Both playback windows [15.9, 18.97] contain events 8 and 9.
- Fetched files live only in the session scratchpad. Verdict files are in git-ignored `test-results/verify/ball-in-and-out-of-play.0827.verdicts.json`, `test-results/verify/kick-off-and-dropped-ball.0827.verdicts.json` and `test-results/verify/chapters/the-match-and-its-officials.0827.verdicts.json`. Records hold only hashes, paraphrased excerpts (25 words max) and verdicts.

## Per-claim results

**ball-in-and-out-of-play (6 of 6 supported)**
- `see-whole-ball/rule-1`: Law 9.1, p.101.
- `see-line-is-in/rule-1`: Law 1.2, p.45 ("These lines belong to the areas of which they are boundaries").
- `see-goal-needs/rule-1`: Law 10.1, p.103.
- `reveal-bar-rebound/fact-1`: Law 9.2, p.101.
- `do-sane-shot/stat-1`: scene `/events/9/end/x` is 105, shown as 105 m. That is the goal line City attack.
- `do-sane-shot/fact-1`: Europe PMC credit line.

**kick-off-and-dropped-ball (13 of 13 supported)**
- `see-kick-off/rule-1`: Law 8 and 8.1, p.97.
- `see-dropped-ball/rule-1` and `fact-1`: Law 8 and 8.2, pp.97-98. The goalkeeper case is "drops it for the defending team goalkeeper in their penalty area".
- `see-throw-in/rule-1`: Law 15 and 15.1, p.141.
- `see-goal-kick/rule-1`: Law 16 and 16.1, p.145.
- `see-corner-kick/rule-1`: Law 17 and 17.1, p.149.
- `see-five-second/rule-1`: Laws 15.2 and 16.2, pp.142 and 145.
- `see-five-second/fact-1`: the IFAB law-changes page.
- `see-five-second/fact-2`: the PL article.
- `reveal-throw-in-goal/fact-1` and `fact-2`: Law 15, p.141.
- `do-kick-off-after-goal/fact-1`: Law 8.1, p.97.
- `do-kick-off-after-goal/fact-2`: Europe PMC credit line.

**chapters/the-match-and-its-officials (5 of 5 supported)**
- `task`: Laws 10.1 and 8.1 together answer it.
- `scout-prompt`: Law 17.1 rules on where the ball is placed and where opponents stand.
- `scout-answer/1`: Law 1.7 (a quarter circle of radius 1 m at each flagpost, inside the field) and Law 17.1 (placed in the corner area nearest the crossing).
- `scout-answer/2`: Law 17.1 (at least 9.15 m from the corner arc).
- `scout-answer/3`: Law 17.1 (in play once kicked and clearly moving, no need to leave the corner area).
- The mission `wg1-city-liverpool-scorer` (shipped, with a fully supported 08-21 record) shows the Sané goal, so the task prompt fits its clip.

## Hand checks the 08-25 SUMMARY asked for

| Point | Result |
|-------|--------|
| `predict-bar-rebound` revealText | **Blocking, fix 1.** The first sentence matches Law 9.2. The second, "Only the whole ball over a line puts it out", contradicts Law 9.1. |
| `do-sane-shot` phase texts | Fine. Phase "The pass": event 8 ends where event 9 starts, inside the penalty area. Phase "The shot": event 9 has `goal: true`. |
| `do-kick-off-after-goal` phase texts | Fine. The same two events, plus "By Law 8, City's opponents would take the kick-off". |
| Law 8 "City's opponents" | Fine. Law 8.1 p.97: "after a team scores a goal, the kick-off is taken by their opponents". City scored, so their opponents take it. The lesson does not say who took it on the day. |
| Quiz explanations (8) | All fine against Laws 1, 8, 9, 10, 15, 16 and 17: `q-tap-the-goal`, `q-whole-ball`, `q-ball-on-line`, `q-goal-needs`, `q-tap-goal-kick-opponents`, `q-kick-off-taker`, `q-kick-off-distance`, `q-corner-or-goal-kick`. |
| Corner zone geometry | Fine. The outer vertices are 10.15 m from (105, 0); for example, (99.93, 8.79) is 10.147 m away. That is 9.15 m from the 1 m corner arc (Law 17.1, Law 1.7). The inner edge is the 1 m arc. |
| `see-five-second` without a `premierLeague` badge | Fine. The PL article lists the countdown as a mandatory Law change it applies, with the same sanctions as Laws 15.2 and 16.2, so there is no League difference to badge. |
| Pronouns | No gendered pronoun for a person in either lesson, the glossary lines or the wrap-up. |

**Authored scenes, positions against the cited Law** (each scene is drawn through `<Visual scene="authored:…">`, which shows the label "Illustration, not match data." from `src/content/mdx/Visual.tsx`):

| Scene | Check | Result |
|-------|-------|--------|
| `kick-off-positions` (Law 8) | Ball on the centre mark (52.5, 34). Every kicking-team player has x ≤ 52 and every opponent has x ≥ 63, so all are in their own halves. The nearest opponents, 9 and 10, are 12.09 m from the ball. Zone radius 9.15 m. | obeys Law 8.1 |
| `throw-in-positions` (Law 15) | Throw-in point (38, 0) on the touchline. The nearest opponent, 6, is 2.47 m away; opponent 3 is 7.81 m away. Zone is a semicircle of radius 2 m. The thrower is outside the touchline (y -0.6). | obeys the cited excerpt; see note A |
| `goal-kick-positions` (Law 16) | Ball at (4, 31), inside the goal area (x ≤ 5.5, y 24.84 to 43.16). Every opponent is outside the penalty area: 6 at (12, 8) is beside it, 2 at x 18.5 is beyond 16.5. Zone = penalty area. | obeys Law 16.1 |
| `corner-kick-positions` (Law 17) | Ball 0.78 m from the corner, so inside the corner area. The nearest defender, 3, is 14.08 m from the corner point (13.08 m from the arc). Zone geometry is as above. | obeys Law 17.1 |

**Glossary lines checked** (all fine): `out-of-play` (it includes "or when the referee stops play", the correct Law 9.1 scope), `goal-line`, `touchline`, `kick-off`, `dropped-ball`, `throw-in`, `goal-kick`, `corner-kick`.

## Issues and suggested authoring fixes (the verifier changed no content)

1. **ball-in-and-out-of-play, `predict-bar-rebound` revealText and the `reveal-bar-rebound` body sentence (blocks per playbook 6.4).** Both say "Only the whole ball over a line puts it out." Law 9.1 (PDF p.101) also puts the ball out of play when play has been stopped by the referee. It does the same when the ball touches a match official, remains on the field, and a team starts a promising attack, the ball goes directly into the goal, or possession changes. The lesson's own glossary line `out-of-play` and the next lesson's dropped ball ("when the referee stops it") both contradict the sentence. The `reveal-bar-rebound/fact-1` claim itself is supported; the problem is the unwrapped sentence after it and the same words in the prop.
   - revealText (28 words, under the 30 limit): "A rebound off a goalpost or the crossbar that stays on the field keeps the ball in play. Over a line, it is out only when the whole ball crosses."
   - `reveal-bar-rebound` body, replace the second sentence: "Over a line, it is out only when the whole ball has crossed."
   - After the edit, a fresh separate verifier must record the lesson again, because any spec or body edit stales this record.

### Presentation notes (claims supported; none blocks)

- **A. `throw-in-positions` thrower.** `throwing-7` stands at (35.6, -0.6), 2.47 m from the throw-in point (38, 0). Opponent 6 is the same distance away. Law 15.1 has the thrower deliver the ball "from the point where it left the field of play", so a learner may read the thrower as off the point. 08-25 moved the thrower for legibility. If a later edit is made, put `throwing-7` at about (38, -1) in both frames (the generator assert on opponent distances is unaffected).
- **B. `do-sane-shot` Stat.** The shot end x 105 comes from an approximate end (`endApprox: true`). The scene legend already adds "The shot has an approximate end point". x 105 is the goal line, so the body sentence holds. No change is needed.
- **C. Scene notes "Opponents stay 2 m away" and the kick-off zone label "Opponents stay 9.15 m away".** The Law says "at least". The Rule text beside each picture says "at least", so this is fine. "at least 2 m" would be stricter if the labels are ever edited.
- **D. `q-kick-off-distance` explanation "a throw-in uses 2 m".** Law 15.1 measures from the point on the touchline where the throw is taken, not from the ball. In practice they are the same point. Fine.

## Task Commits

1. Task 1 (tracer): `9c2f15a`, records for ball-in-and-out-of-play and kick-off-and-dropped-ball. `git show --name-only`: the two `verification.json` files only.
2. Task 2: `fc50c19`, record for chapters/the-match-and-its-officials. `git show --name-only`: `content/tracks/t01-the-game/verification/the-match-and-its-officials.json` only.

## Deviations from Plan

**1. [Note] The Nature credit line was read through the registry-documented Europe PMC copy.** robots.txt bars Claude agents from nature.com (`automated_access: no`). `verify-lesson.ts` still has no `--manual-check` or `read` field (the 08-21 gap). So each record keeps the registry URL and its excerpt says how the line was read. 08-21 and 08-24 handled it the same way.

**Total deviations:** 1 note, with no code or content change. **Impact:** none on scope.

## Verification

- `node scripts/validate-content.ts`: "13 lessons checked, no problems". It passed after each task and in each commit hook (guard, `content:freeze` current with 6 shipped lessons).
- Acceptance: all three record files exist. `git diff --name-only cf5f665..HEAD` lists only the three files in `files_modified`. No commit touches a `lesson.json`, `lesson.mdx`, scene, `chapters.json`, `mission.json` or glossary file. Each record names a verifier that is not the author.
- Tracer gate: the commit hook re-ran validate after Task 1 and it passed before Task 2 started.
- No server was started, Python was never run, and no screenshot or `test-results` file is committed.

## Known Stubs

None.

## Threat Flags

None. T-08-65: a fresh Opus verifier, never the author; the helper refuses an author verifier. T-08-66: no passage is stored in any record; verdicts are in `test-results/`, and fetched files are only in the scratchpad. T-08-SC: no install. No source with `automated_access: no` was fetched.

## Next

08-28 ships Chapter 2. Before then:
- ball-in-and-out-of-play needs fix 1 and a fresh separate-verifier record.
- kick-off-and-dropped-ball is ready to move to `shippable` once its other gates pass.
- The chapter record is current. It stays current as long as `chapters.json#the-match-and-its-officials` is not edited, and fix 1 does not touch it.

## Self-Check: PASSED

- All three record files exist at HEAD.
- Commits `9c2f15a` and `fc50c19` are ancestors of HEAD. `commits: 2` is measured from the ledger (`cf5f665..HEAD`).

## Re-verification (after fix d7e1980)

A fresh separate verifier, `gsd-verifier/08-27-reverify` (model `claude-opus-5-5`), recorded `ball-in-and-out-of-play` again after the authoring fix `d7e1980`. It authored none of the content and edited none.

- **Fix 1 is closed.** The `predict-bar-rebound` revealText now reads "A rebound off a goalpost or the crossbar that stays on the field keeps the ball in play. Over a line, it is out only when the whole ball crosses." The `reveal-bar-rebound` body now reads "Over a line, it is out only when the whole ball has crossed." Both limit the whole-ball rule to crossing a line. They no longer contradict Law 9.1 (PDF p.101), which also puts the ball out when the referee stops play or, in the listed cases, when it touches a match official.
- **Sources, read again 2026-11-30:**
  - robots.txt: `downloads.theifab.com` answers 401 and `theifab.com` answers 404, so neither host has one. `www.ebi.ac.uk` does not bar `/europepmc/`. nature.com bars ClaudeBot and anthropic-ai, so it was not fetched.
  - IFAB Laws 2026/27 PDF: 200 at 21:22:47Z, 23.4 MB, read with `pdftotext`. Law 1.2 on p.45, Laws 9.1 and 9.2 on p.101, Law 10.1 on p.103.
  - Europe PMC full-text XML of PMC6817871: 200 at 21:22:48Z.
  - Sané scene: read locally at 21:23:36Z. `data/` and `public/data/` both hash `2eefca2b…`.
- **Claims: 6 of 6 supported, 0 unsupported, 0 not read.** The claim set and the passages are the same as in the first record. The record's `contentSha256` is `ee84269a…`, the same as the worksheet hash. `verifiedAt` is 21:24:24Z, after every `fetchedAt`.
- **Other checks, all fine:**
  - Step props: the predict question, the options, the answer "in" and the 30-word revealText.
  - The `do-sane-shot` window and phase texts: event 8 ends at (99.5, 24.84) inside the penalty area, and event 9 is marked as a goal.
  - The four quiz explanations.
  - The glossary lines `out-of-play`, `goal-line` and `touchline` (Law 1.2: the touchline is longer than the goal line).
- **Non-blocking notes (no change needed):**
  - `q-ball-on-line` says "the ball must wholly pass over the line to be out". The question fixes the case as a ball on the touchline, so this is read as being out over that line.
  - The `out-of-play` glossary line leaves out the match-official case of Law 9.1. Nothing it states is false.
- **No blocking issue remains.** The lesson can move to `shippable` in 08-28 once its other gates pass.
- **Validate:** `node scripts/validate-content.ts` reports "13 lessons checked, no problems."
- **Commit:** `4aacc85`. It changes the one `verification.json` only. The verdicts are in the git-ignored file `test-results/verify/ball-in-and-out-of-play.0827r.verdicts.json`.
