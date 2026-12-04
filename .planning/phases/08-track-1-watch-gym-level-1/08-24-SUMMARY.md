---
phase: 08-track-1-watch-gym-level-1
plan: "24"
subsystem: content-verification
tags: [verification, separate-verifier, opus, chapter-1, the-pitch, law-1, watch-gym, adr-0017, t1-02, wg-01]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-12 draft pitch-markings and pitch-areas; 08-19 Chapter 1 wrap-up and the chapters verify kind; 08-20 draft one-question-clips"
provides:
  - "Separate-verifier Opus records (gsd-verifier/08-24, claude-opus-5-5) for pitch-markings, pitch-areas, one-question-clips and chapters/the-pitch"
  - "A list of authoring fixes for the three items that cannot ship yet"
affects: [08-26]

actuals:
  tokens: 4300
  tasks: 2
  commits: 2
plan_head_before: 1351b833186cb32e8040b62a20156c18b7413368
plan_head_after: 37b91e33b3d8f375651d91907a2dc58cdc29eecb

tech-stack:
  added: []
  patterns:
    - "A Law 1 lesson is judged against pdftotext of the one IFAB PDF fetch; pitch-explorer readouts are checked line by line against LAW1 and the PDF text"
    - "A PDF or landing page that serves no abstract (PsycNet) is read through the registry's documented scholarly-API path (OpenAlex); a page that answers with a challenge (PubMed cookie proof-of-work) is not worked around and is recorded unsupported as not read"

key-files:
  created:
    - content/tracks/t01-the-game/part-a/pitch-markings/verification.json
    - content/tracks/t01-the-game/part-a/pitch-areas/verification.json
    - content/tracks/t04-watch-gym/part-a/one-question-clips/verification.json
    - content/tracks/t01-the-game/verification/the-pitch.json
  modified: []

key-decisions:
  - "pitch-markings and pitch-areas: all 16 claims supported against the IFAB Laws 2026/27 PDF (Law 1 pp.45-48, Law 14 p.135, Law 16 p.145), PL Handbook K.17, the scene and the Europe PMC copy of the Wyscout paper"
  - "pitch-areas stays draft over one quiz explanation: q-penalty-arc-radius says the 11 m is 'the mark's distance from the goalposts'; Law 1.6 says from the midpoint between the goalposts (each post is about 11.6 m away)"
  - "one-question-clips see-event-data/fact-1 unsupported: the public Wyscout collection holds one season of seven competitions, so 'Premier League 2017/18 events only' reads as false, and the collection record names no season"
  - "one-question-clips Bradbury side not read: PubMed answered with a cookie and proof-of-work challenge (HTTP 203); not retried and not worked around"
  - "chapters/the-pitch scout-answer/3 unsupported: the source is one analyst splitting team phases by thirds, not scouts naming a player's third; no Law 1 line marks the thirds although the prompt asks which lines"

requirements-completed: []

coverage:
  - id: D1
    description: "Two Chapter 1 law-lesson records by a separate Opus verifier, every claim and prop judged against the 2026/27 Laws PDF"
    requirement: T1-02
    verification:
      - kind: command
        ref: "npm run content:verify -- --record pitch-markings / pitch-areas (exit 0, 8 of 8 supported each); node scripts/validate-content.ts (11 lessons, no problems)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Watch Gym intro lesson record and Chapter 1 wrap-up record by a separate Opus verifier"
    requirement: WG-01
    verification:
      - kind: command
        ref: "npm run content:verify -- --record one-question-clips (exit 0); node scripts/content/verify-content.ts --record chapters/the-pitch (exit 0); node scripts/validate-content.ts (no problems)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Bradbury abstract (PubMed challenge) is read by a person, or the registry URL is moved, before one-question-clips ships"
    requirement: WG-01
    verification: []
    human_judgment: true
    rationale: "The source refused the automated fetch; a person must read it in a browser and the record must be redone"
---

# Phase 8 Plan 24: separate-verifier records for Chapter 1, its wrap-up and the Watch Gym intro lesson Summary

**Four Opus records by `gsd-verifier/08-24`. All 16 claims in pitch-markings and pitch-areas are supported. one-question-clips has 2 unsupported claims, the Chapter 1 wrap-up has 1 and pitch-areas has one quiz-text issue, so those three stay draft. Only pitch-markings is clean.**

## Performance

- **Start:** 2026-11-30T18:26:48Z. **End:** 2026-11-30T18:40Z. **Duration:** about 13 min.
- **Tasks:** 2 (1 tracer, 1 auto). **Commits:** 2 plus this SUMMARY commit. **Files:** 4 records.

## Verdicts

| Item | Claims | Supported | Unsupported | Other issues (block per playbook 6.4) | Can ship after record? |
|------|--------|-----------|-------------|-----------------------------------------|------------------------|
| pitch-markings | 8 | 8 | 0 | none | yes |
| pitch-areas | 8 | 8 | 0 | 1 quiz explanation | no, fix 1 |
| one-question-clips | 10 | 8 | 2 (`see-event-data/fact-1`, `see-short-first/contested-1.side-2`) | 1 quiz explanation | no, fixes 2 to 4 |
| chapters/the-pitch | 5 | 4 | 1 (`scout-answer/3`) | none | no, fix 5 |

Every record names verifier `gsd-verifier/08-24` and model `claude-opus-5-5`. The authors are `gsd-executor/08-12`, `/08-20` and `/08-19`. The chapter record marks every claim `read: "automated-fetch"`; none is `not-read`.

## How each was read (one plain fetch per page, 2026-11-30)

- **IFAB Laws 2026/27 PDF** (`src-ifab-laws-2026-27`, automated_access yes): 200 at 18:27:39Z, converted with `pdftotext`. Law 1 is on PDF pp.45-50, Law 14.1 on p.135 and Law 16.1 on p.145. The PDF footer reads "Laws of the Game 2026/27", and the registry entry has `effective_date` 2026-07-01. So every `<Rule>`, the pitch-explorer readout `<Rule>` included, shows "Effective from 1 July 2026 · As of 27 November 2026" for the 2026/27 edition.
- **PL Handbook 2026/27** (access unknown): the host has no robots.txt (S3 returns 403). The PL Terms were read in 08-21: personal download is allowed and there is no robot clause. The PDF was fetched once (200, 18:29:57Z). Rule K.17 gives a 105 m by 68 m pitch.
- **Wyscout paper** (`src-nature-pappalardo-wyscout-events`, automated_access **no**): nature.com was **not** fetched. I read the Europe PMC full-text XML of PMC6817871 instead (18:35:09Z), as the registry note directs. ebi.ac.uk robots.txt allows it. That copy gives the credit line (Pappalardo and six co-authors, Massucco at Wyscout, CC BY 4.0) and the coordinate sentence (0 to 100, attacking team's perspective). `verify-lesson.ts` has no `--manual-check` or `read` field (logged in 08-21), so each excerpt says how the claim was read.
- **Scene** `wyscout-2499754-sane-goal` (read 18:36:06Z): event 5 (Mangala to De Bruyne) runs from x 38.24 to 69.73, so it crosses 52.5. Event 9 (Sané's shot, goal) starts at x 99.5, y 24.84, inside the penalty area (x ≥ 88.5, y 13.84 to 54.16). City attack left to right in period 2. Both playback windows contain their phase events (9.74 s in [9, 12.5]; 15.98 s and 18.37 s in [15.9, 18.97]).
- **one-question-clips sources:**
  - TheMastermindSite (robots.txt allows the page): 200.
  - Pan et al. PDF: 200.
  - Guo et al. PDF: 200.
  - figshare collection 4415000: 200.
  - The collection has no licence field, so I made one fetch of its Events article 7770599, the locator the registry names. It says CC BY 4.0.
  - PMC11505547 (robots.txt allows `/articles/`): 200.
  - Richland: `doi.org` resolved to a PsycNet page built in JavaScript, with no abstract in its HTML. I read the abstract from the OpenAlex record (18:31:41Z), the "public scholarly APIs" route in the registry note.
  - Bradbury: PubMed returned a cookie and proof-of-work challenge (HTTP 203). I did not retry or route around it.
- Fetched files live only in the session scratchpad. Verdict files are in git-ignored `test-results/verify/*.0824.verdicts.json` and `test-results/verify/chapters/the-pitch.0824.verdicts.json`. Records hold hashes, paraphrased excerpts (25 words max) and verdicts only.

## Pitch-explorer figures against Law 1

`src/pitch/geometry.ts` `LAW1` and `src/interactions/pitch-explorer/model.ts` readouts, checked against the PDF:

| Marking | Readout | Law 1 text | Result |
|---------|---------|-----------|--------|
| Halfway line | no figure; joins touchline midpoints, halves the pitch | 1.2 | equal |
| Centre circle | radius 9.15 | 1.2, 9.15 m | equal |
| Penalty area | depth 16.5, width 40.32 | 1.6, 16.5 m from inside of each post (+ 7.32 m goal) | equal; width is the exact sum, see note A |
| Goal area | depth 5.5, width 18.32 | 1.5, 5.5 m from inside of each post (+ 7.32 m goal) | equal; width is the exact sum |
| Penalty mark | distance from goal line 11, measured from mark centre to back edge of goal line | 1.6 and p.46 note | equal |
| Penalty arc | radius 9.15, outside the penalty area | 1.6 | equal |
| Corner arc | radius 1, quarter circle inside the field | 1.7, 1 m | equal |
| Goal | width 7.32, height 2.44 to the lower edge of the crossbar | 1.10 | equal |

The predict zone for the penalty mark (`middle`, x 89 to 97) contains the mark at x 94. The tap-pitch centre-mark key (52.5, 34) is the centre of the 105 by 68 stage.

## Issues and suggested authoring fixes (the verifier changed no content)

1. **pitch-areas, quiz `q-penalty-arc-radius` explanation (blocks per playbook 6.4).** "The 11 m figure is the mark's distance from the goalposts." Law 1.6 measures 11 m from the *midpoint between* the goalposts. Each post is about 11.6 m from the mark. The other lesson, the glossary and the explorer all say it correctly. Fix: "The 11 m figure is the mark's distance from the midpoint between the goalposts."
2. **one-question-clips, `see-event-data/fact-1` (unsupported).** "The public Wyscout set holds Premier League 2017/18 events only." The figshare collection holds one season of events for seven competitions (La Liga, Serie A, Bundesliga, Premier League, Ligue 1, World Cup 2018, Euro 2016), so a learner reads "only" as false. The collection record names no season (the local `matches_England.json` runs 2017-08-11 to 2018-05-13). Fix: "<Fact source="src-wyscout-public-dataset">For the Premier League, the public Wyscout set holds one season of events, with no video or tracking</Fact>, <Fact source="src-nature-pappalardo-wyscout-events">the 2017/18 season</Fact>, shared under ..." The Nature paper (Europe PMC copy) says "season 2017/2018". The `lock-in-clip-source` text needs no change.
3. **one-question-clips, `see-short-first/contested-1.side-2` (not read, recorded unsupported).** PubMed refused the fetch with a challenge. Two ways to fix it:
   - A person reads the Bradbury 2016 abstract (DOI 10.1152/advan.00109.2016) in a browser, and a fresh verifier records it again.
   - Or the registry URL of `src-aps-bradbury-attention-span` moves to a page that allows agents, such as the Europe PMC abstract record, which the registry note already names as the research read path. Then the side is re-recorded.

   The claim wording is plausible from the registry notes, but I did not read it.
4. **one-question-clips, quiz `q-why-question-first` explanation (blocks per playbook 6.4).** "Analysts choose a focus before they watch" turns one blogger into all analysts. The body correctly says "One analyst". Fix: "A question first gives your attention one job. One analyst chooses a focus before he watches, and answering before studying helped later learning in lab tests."
5. **chapters/the-pitch, `scout-answer/3` (unsupported).** "A scout names the third of the pitch a player is in, defensive, middle or attacking, rather than only following the ball." The source is one tactical analyst who splits *team phases* by first, middle and final third and warns against only following the ball. It says nothing about scouts. Also, the prompt asks "Which pitch lines", and Law 1.2 marks only the Law 1 lines, so no line marks the thirds. Fix: "No line marks the thirds, but one analyst splits the pitch into first, middle and final thirds instead of only following the ball, so a scout can name the third as well." Cite `src-mastermindsite-how-i-watch` and `src-ifab-laws-2026-27`.

### Presentation notes (claims supported; fix when convenient)

- **A. Explorer widths 40.32 m and 18.32 m.** These are exact sums (7.32 + 2 × 16.5 and 7.32 + 2 × 5.5). Law 1 does not print them. They are correct, but playbook 3.5 prefers stated values in prose. They appear only in the readout, so no change is needed. A note "(goal width plus 16.5 m each side)" would make them traceable.
- **B. chapters/the-pitch `scout-answer/1`.** It says "a scout can say a shot came from inside the box", but the prompt is about a full-back taking the ball. Suggest: "so a scout can say whether he is inside or outside the box."
- **C. one-question-clips quiz `q-session-length` explanation.** It cites only Bradbury's side of the `<Contested>` pair. Suggest: "One study found viewing tailed off after about six minutes; one review calls the popular 10 to 15 minute limit thinly supported. Neither sets a fixed limit, so Watch Gym starts short and you choose when to go on."
- **D. pitch-areas `see-box-sizes/rule-1`.** "The penalty area is drawn 16.5 m out" leaves "from the inside of each goalpost" implied by the previous sentence. That is fine; the quiz explanation states it in full.
- **E. Glossary `penalty-area`.** "a foul by a defender there gives a penalty kick" simplifies Law 14 ("a direct free kick offence inside their penalty area"). Optional: "a direct free kick offence by a defender there".
- **Checked and fine:**
  - Every quiz explanation of pitch-markings, and pitch-areas `q-goal-area-depth`, `q-penalty-area-depth` and `q-goal-kick-opponents`.
  - Both predict revealTexts.
  - The do-step phase texts, which narrate only scene data.
  - The hook and touch bodies.
  - Glossary lines `halfway-line`, `centre-circle`, `corner-arc` (Law 17 places the ball in the corner area), `penalty-mark`, `goal-area`, `penalty-arc`, `event-data` and `reconstruction`.
  - one-question-clips `q-clip-source`, the tap-pitch explanation and the reveal text.
  - The embedded mission `wg1-city-liverpool-flank` (De Bruyne receives at y 23.62 m, row 17 to 34 m "left of centre"; window [0, 11.48]). It is shipped with a fully supported 08-21 record.
  - The chapter task and scout prompts (Law 1.2 and 1.6) and `scout-answer/2` (Law 1.5).

## Task Commits

1. Task 1 (tracer): `7a7fbb9`, records for pitch-markings and pitch-areas. `git show --name-only`: `content/tracks/t01-the-game/part-a/pitch-areas/verification.json`, `content/tracks/t01-the-game/part-a/pitch-markings/verification.json`.
2. Task 2: `37b91e3`, records for one-question-clips and chapters/the-pitch. `git show --name-only`: `content/tracks/t01-the-game/verification/the-pitch.json`, `content/tracks/t04-watch-gym/part-a/one-question-clips/verification.json`.

## Deviations from Plan

**1. [Rule 3 - Blocking] The lesson verifier still has no not-read path.** This is the same gap 08-21 logged. The Bradbury side is recorded `unsupported`, with the challenge response as the hashed passage and an excerpt saying it was not read. The shippable gate blocks it the same way. No code changed.

**2. [Note] Two sources were read through registry-documented alternatives, not the registry URL.**
- Nature: robots.txt bars Claude, so I read the Europe PMC copy, as the registry note directs.
- Richland: the PsycNet page served no abstract, so I read the OpenAlex record, the registry's "public scholarly APIs" route.

Both records keep the registry URL, because the binding check requires it, and the excerpts say how each claim was read. The figshare licence came from the collection's own Events article, the locator the registry names.

**Total deviations:** 1 blocking workaround (no code change), 1 note. **Impact:** none on scope. Unread or unsupported claims still block shipping.

## Verification

- `node scripts/validate-content.ts`: 11 lessons checked, no problems. It passed after each task and in each commit hook (guard, immutable, check-frozen 90 entries unchanged).
- Acceptance: all four record files exist. `git diff --name-only 1351b83..HEAD` lists only the four files in `files_modified`, with no `lesson.json`, `lesson.mdx`, `chapters.json` or `mission.json`. Each record names a verifier that is not the author.
- Tracer gate: validate re-ran after Task 1 and passed before Task 2 started.
- No server was started, Python was never run, and no screenshots or test-results are committed.

## Known Stubs

None.

## Threat Flags

None.
- T-08-59: fresh Opus verifier, never the author; the helper refuses an author verifier.
- T-08-60: no passage is in any record; verdicts are in `test-results/`, fetched files only in the scratchpad.
- T-08-SC: no install.
- No source with `automated_access: no` was fetched (nature.com untouched).
- The PubMed challenge was not retried.

## Next

08-26 ships Chapter 1. Before then:
- pitch-areas needs fix 1 and a fresh record.
- chapters/the-pitch needs fix 5 and a fresh record.
- pitch-markings is ready.
- one-question-clips needs fixes 2 to 4 and a fresh record before it ships.

## Self-Check: PASSED

- All four record files exist.
- Commits `7a7fbb9` and `37b91e3` are ancestors of HEAD. `commits: 2` is measured from the ledger (`1351b83..HEAD`).

## Re-verification

A new separate verifier, `gsd-verifier/08-24-reverify` (claude-opus-5-5), wrote these records after the authoring fix loop (`5bdfb3e`, `101f7b3`, `8a0bec4`, `b99bd21`). It authored none of this content and is not the first 08-24 verifier. It used the same tools: `npm run content:verify -- --worksheet/--record` for the lessons and `node scripts/content/verify-content.ts --worksheet/--record` for the chapter. It re-checked every claim, not only the changed ones, and read the step props, quiz explanations, glossary lines and model-answer points. It edited no content. Verdict files are in git-ignored `test-results/verify/*.0824r.verdicts.json` and `test-results/verify/chapters/the-pitch.0824r.verdicts.json`.

| Item | Claims | Supported | Unsupported | Commit |
|------|--------|-----------|-------------|--------|
| pitch-areas | 8 | 8 | 0 | `82ccd38` |
| one-question-clips | 11 | 11 | 0 | `aecc4d0` |
| chapters/the-pitch | 5 | 5 | 0 (none not-read) | `5bf5a85` |

**How each was read (one fetch per page, 2026-11-30, 18:46Z to 18:50Z)**
- The verifier read robots.txt for every host first. None bars the paths used. IFAB answers 401 for robots.txt.
- **IFAB Laws 2026/27 PDF:** HTTP 200, converted with `pdftotext`. Law 1.2, 1.5 and 1.6 are on pp.45-48, Law 14.1 on p.135 and Law 16.1 on p.145.
- **Wyscout paper:** nature.com was not fetched. The verifier read the Europe PMC full-text XML of PMC6817871 instead, as the registry note directs. It gives the credit line, the 0 to 100 coordinate sentence and "season 2017/2018".
- **figshare:**
  - The verifier read collection 4415000. It holds an entire season of events for seven competitions, the Premier League among them.
  - It read the collection's item list once. The 12 items are event logs, match, player and team tables, mappings, the data paper and code. There is no video or tracking.
  - It read Events item 7770599, which says CC BY 4.0.
- **Other pages:** TheMastermindSite page, Pan et al. PDF, Guo et al. PDF and PMC11505547 all returned 200.
- **Richland:** the abstract was read from the OpenAlex record, the registry's public scholarly-API route. doi.org was not fetched again.
- **Scene:** the local copy was read. `public/` and `data/` hash the same.
- **Bradbury (`src-aps-bradbury-attention-span`):**
  - The registry entry says `automated_access: unknown`, not `no`. Its note says "metadata and abstract fetched through public scholarly APIs, no scraping". The entry notes say it was "read through a Europe PMC abstract record".
  - So the verifier read the abstract from the Europe PMC REST API search (`EXT_ID:28145268`, `resultType=core`). This is the same registry-documented route 08-24 used for Richland and OpenAlex. The ebi.ac.uk robots.txt does not bar `/europepmc/`, and the API served JSON with no challenge.
  - PubMed and the Europe PMC HTML pages were not fetched, so no challenge was met or worked around.
  - The record is PMID 28145268, DOI 10.1152/advan.00109.2016. Its abstract says the primary data do not support a 10 to 15 minute attention limit. The side is supported.
  - The record keeps the registry URL (PubMed), and its excerpt says how the side was read.

**Fixes confirmed**
- pitch-areas `q-penalty-arc-radius`: now matches Law 1.6 ("from the midpoint between the goalposts").
- one-question-clips `see-event-data`: the split claims hold. One Premier League season of events with no video or tracking (figshare). The season is 2017/18 (paper). The data is under CC BY 4.0 (Events item).
- one-question-clips `q-why-question-first`: it now says "One analyst".
- chapters/the-pitch `scout-answer/3`: it now holds. Law 1.2 marks only Law 1 lines, and none marks a third. Desmond breaks matches into first, middle and final thirds and warns against only following the ball.

**Still fine:** every other claim of the three items. The pitch-explorer readouts are unchanged since 08-09 and match Law 1. The predict revealTexts, the do-step phase texts (scene events 8 and 9, window [15.9, 18.97]), the tap-pitch explanation, `q-clip-source`, and glossary lines `goal-area`, `penalty-mark`, `penalty-arc`, `event-data` and `reconstruction` are all fine.

**No blocking issue remains.** All three items can move to `shippable` once their other gates pass. Presentation notes, none blocking:
- B (from 08-24): chapters/the-pitch `scout-answer/1` still says "a shot came from inside the box", but the prompt is about a full-back taking the ball. Suggested wording: "so a scout can say whether he is inside or outside the box."
- C (from 08-24): one-question-clips `q-session-length` explanation still cites only Bradbury's side.
- E (from 08-24): glossary `penalty-area` says "a foul by a defender there gives a penalty kick". Law 14 says a direct free kick offence does. An indirect free kick offence in the area does not give a penalty. Suggested wording: "a direct free kick offence by a defender there gives a penalty kick."
- New: PMC11505547 finds no significant difference between response types (p = 0.429), so the lesson's claim is right. But the authors' own discussion reads the point estimate as favouring sport-specific responses. A later edit could mention that.
