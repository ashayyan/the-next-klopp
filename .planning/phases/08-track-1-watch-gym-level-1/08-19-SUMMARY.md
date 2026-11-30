---
phase: 08-track-1-watch-gym-level-1
plan: "19"
subsystem: chapter-wrapup-content-trust
tags: [chapters, wrap-up, verification, content-hash, frozen-ids, validator, t1-02, wg-01]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-10 chapters schema and file; 08-14 chapters and chapter-end rules; 08-15 mission trust path (watch-gym hash kind, record pattern, missions freeze section)"
provides:
  - "Chapter 1 'The pitch' lists pitch-dimensions, pitch-markings and pitch-areas and has its end block: clip wg1-city-liverpool-shot-spot, a two-sentence task, a scout prompt and a three-point sourced model answer"
  - "Content-hash kind chapters (chapterSha256, one hash per chapter) and verify-content worksheet and record for chapters/<chapterId> (record at content/tracks/t01-the-game/verification/<chapterId>.json)"
  - "Rule chapters-verified with an invalid fixture: a chapter whose lessons are all shippable or shipped and that has an end block needs a current Opus record from a separate verifier"
  - "Frozen lock section chapters (ids of shipped chapters), guarded by check-frozen"
affects: [08-21, 08-22, 08-26]

actuals:
  tokens: 45000
  tasks: 3
  commits: 4
plan_head_before: e39aab051ba4fa60ec8c3835ecf0dad15c6e2ed8
plan_head_after: cc3457d34afae55961d438dfd86b3229dddaa164

tech-stack:
  added: []
  patterns:
    - "A chapter wrap-up is a checked unit of its own: kind chapters/<id>, one record per chapter, claims from chapterClaims (task, scout-prompt, scout-answer/<n>)"
    - "The per-chapter hash covers id, title, lessons, author and end block, so another chapter's edit, or this chapter's concept list, leaves the record current"

key-files:
  created:
    - content/_fixtures/invalid/chapters-verified/ (lesson.json, lesson.mdx, verification.json, chapters.json, mission.json, expected.txt)
  modified:
    - content/tracks/t01-the-game/chapters.json
    - scripts/lib/content/contentHash.ts
    - scripts/lib/content/contentClaims.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/chapters.ts
    - scripts/content/verify-content.ts
    - scripts/content/freeze.ts
    - scripts/check-frozen.ts
    - src/schemas/chapters.ts
    - src/schemas/contentVerification.ts
    - schemas/chapters.schema.json
    - schemas/content-verification.schema.json

key-decisions:
  - "Chapter model answer: penalty area reaches 16.5 m into the pitch and goal area 5.5 m (src-ifab-laws-2026-27, excerpts law1-penalty-area and law1-goal-area), and a scout names the third of the pitch a player is in rather than only following the ball (src-mastermindsite-how-i-watch)"
  - "src-breakingthelines-watch-space is marked unsuitable (gambling-promotion, ADR 0019); source-suitable caught the first draft that cited it, so the third point cites only the Mastermind page"
  - "A chapter carries an optional author field, because a record's verifier must differ from an author and chapters.json had none; the hash includes it, like the other checked files"
  - "The record file field is content/tracks/t01-the-game/chapters.json#<chapterId>; the record itself sits in the track's verification folder"
  - "The freeze section lists a chapter once every lesson is shipped, it has an end block and its record hash is current, and keeps it afterwards while it is still in the file (ADR 0018, same as missions)"
  - "check-frozen stays dependency-free: it cannot recompute the chapter hash, so it checks removals only; freeze.ts --check catches a chapter that ships without a fresh lock"

requirements-completed: []

coverage:
  - id: D1
    description: "Chapter 1 has its three lessons and a complete end block (clip, task of 18 words, scout prompt of 27 words, three sourced points of at most 25 words) and validates"
    requirement: T1-02
    verification:
      - kind: command
        ref: "node scripts/validate-content.ts (10 lessons checked, no problems)"
        status: pass
      - kind: unit
        ref: "scripts/lib/content/rules/chapters.test.ts (chapter-end rule)"
        status: pass
    human_judgment: false
  - id: D2
    description: "chapters hash kind per chapter, and worksheet and record for chapters/<id>: claims listed, record in the verification folder, author, role-sharing verifier and non-Opus model refused, another chapter's edit leaves the hash"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "scripts/lib/content/contentHash.test.ts; scripts/content/verify-content.test.ts (chapter wrap-ups, 6 tests)"
        status: pass
      - kind: command
        ref: "node scripts/content/verify-content.ts --worksheet chapters/the-pitch (5 claims)"
        status: pass
    human_judgment: false
  - id: D3
    description: "chapters-verified gate with invalid fixture: no record, stale hash, own author, non-Opus, wrong file, no author, unverified, stale, unsupported and not-read claims are all reported; a chapter with a draft lesson needs none; the real tree passes"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "scripts/lib/content/rules/chapters.test.ts (chapters-verified, 13 cases); scripts/lib/content/rules.test.ts (chapters-verified fixture)"
        status: pass
    human_judgment: false
  - id: D4
    description: "frozen lock gains a chapters section; check-frozen refuses a removed chapter id; a second freeze run changes nothing"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/content/freeze.test.ts (chapters, 6 cases); scripts/check-frozen.test.ts (chapter ids, CLI with chapter ids)"
        status: pass
      - kind: command
        ref: "node scripts/content/freeze.ts --check"
        status: pass
    human_judgment: false
  - id: D5
    description: "the three model-answer points and the two prompts are true of the sources and read well for a first-time learner"
    requirement: T1-02
    verification: []
    human_judgment: true
    rationale: "The separate Opus verifier checks every claim against the registry sources in 08-21; wording and difficulty are judged when the learner reaches the wrap-up"
---

# Phase 8 Plan 19: Chapter 1 wrap-up content and the chapter trust path Summary

**Chapter 1 'The pitch' now lists its three lessons and ends with the shot-spot clip, a two-sentence task and a scout prompt with a three-point sourced model answer, and a `chapters-verified` gate, per-chapter hash and `chapters` freeze section stop that wrap-up shipping unverified.**

## Performance

- **Tasks:** 3 (1 tracer, 2 TDD). **Commits:** 4 plus this SUMMARY commit.
- **Files:** 30 changed (chapter content, two schema pairs, validator, verifier, freeze, one invalid fixture, tests).

## Accomplishments

- **Chapter 1 content** (`content/tracks/t01-the-game/chapters.json`): lessons `pitch-dimensions`, `pitch-markings`, `pitch-areas`; end block with mission `wg1-city-liverpool-shot-spot` (concept `pitch-areas`, Level 1), task "In two sentences, explain how the penalty-area line helps you judge where Sané shot from in the clip." and scout prompt "A full-back takes the ball near the penalty area. Which pitch lines help a scout say exactly where he is, and what do they tell the scout?". Model answer, each point with a registry source: penalty area 16.5 m and goal area 5.5 m from the goal line (IFAB Laws), and naming the third of the pitch a player is in (Mastermind page).
- **Record kind:** `chapterSha256(chapter)` hashes id, title, lessons, author and end block. `verify-content.ts --worksheet chapters/<id>` writes `test-results/verify/chapters/<id>.worksheet.json` (claims `task`, `scout-prompt`, `scout-answer/<n>`); `--record chapters/<id>` writes `content/tracks/t01-the-game/verification/<id>.json`, creating the folder, with the same refusals and `read` handling as the other content files.
- **Gate:** `chapters-verified` reads one record per chapter from `<chapters folder>/verification/<id>.json` (loaded by `loadChapters`). Messages follow the UI-SPEC line: `Chapter “<id>” wrap-up has no current verification record. A separate verifier must record it first.` and, for the other problems, `… wrap-up <problem>. A separate verifier must record it first.`
- **Freeze:** `content/frozen.lock.json` gets an optional `chapters` list. `check-frozen` reports `Chapter “<id>” was shipped and its id is frozen. Restore it; shipped ids never go away.` for a removal from the head lock or the chapters file.

## Task Commits

1. Task 1 (tracer): `2c00e13` Chapter 1 wrap-up and the chapters record kind
2. Task 2: `2cd28b8` chapters-verified gate
3. Task 3: `9c98d59` chapters freeze section
4. Follow-up: `cc3457d` two existing tests adjusted to the new real file

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The rule needs the chapter records, so `rules/index.ts` and `context.ts` changed**
- **Found during:** Task 2
- **Issue:** The plan said no edit to `rules/index.ts` or `context.ts`, but a rule only sees `RuleContext`, and `ChaptersInput` carried no records and no root to read them from.
- **Fix:** `ChaptersInput` gets an optional `verification` map (by chapter id); `loadChapters` reads `<folder>/verification/<id>.json` for each chapter id; `parseChapters` takes the records as an optional third argument, so every existing call still compiles.
- **Files modified:** `scripts/lib/content/rules/index.ts`, `scripts/lib/content/context.ts`
- **Commit:** `2cd28b8`

**2. [Rule 2 - Missing critical] A chapter needs an author for "a verifier other than the author" to mean anything**
- **Found during:** Task 1
- **Issue:** `chapters.json` has no author field, so the record could not name one and the gate could not compare.
- **Fix:** Optional `author` on a chapter in `src/schemas/chapters.ts` and `schemas/chapters.schema.json`; `chapters-verified` reports a chapter with a wrap-up and no author. The record `file` pattern for `chapters.json#<id>` was added to `src/schemas/contentVerification.ts` and `schemas/content-verification.schema.json` (additive).
- **Commit:** `2c00e13`

**3. [Rule 1 - Bug] Existing tests assumed the old one-lesson, no-end chapter file**
- **Found during:** Task 2 and the full run
- **Issue:** `chapters.test.ts` ("does not ask for a wrap-up while the chapter is not complete"), `vite-plugin.test.ts` (real Track 1 file) and `suitable.test.ts` (counts issues for a marked IFAB source, which the real chapters file now also cites) failed on the new real content.
- **Fix:** The first passes the tree's real missions, the second lists the three lessons, the third leaves the chapters file out of its context like it already does for placement and the role cards. No assertion was weakened.
- **Commits:** `2cd28b8`, `cc3457d`

**4. [Rule 1 - Bug] The first draft cited an unsuitable source**
- **Found during:** Task 1
- **Issue:** The third model-answer point cited `src-breakingthelines-watch-space`, marked `gambling-promotion` (ADR 0019); `source-suitable` flagged it.
- **Fix:** The point now states what the Mastermind page supports (defensive, middle and attacking thirds) and cites only that page.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, auth path or network surface; the new files are content JSON and validator code.

## Deferred Issues

See `deferred-items.md` (From 08-19): known full-run timeouts on `verify-content.test.ts` and `src/routes.test.ts` (both pass alone), the known `check-bundle` leak of `pitch-areas` and `pitch-markings` (no new id), and the hand-off of the wrap-up record to the independent verifier.

## Self-Check: PASSED

Created files exist (`content/_fixtures/invalid/chapters-verified/*`), commits `2c00e13`, `2cd28b8`, `9c98d59` and `cc3457d` are ancestors of HEAD, `node scripts/validate-content.ts`, `node scripts/content/freeze.ts --check` and `npx tsc --noEmit` pass.
