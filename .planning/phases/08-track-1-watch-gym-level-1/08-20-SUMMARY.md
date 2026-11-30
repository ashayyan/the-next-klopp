---
phase: 08-track-1-watch-gym-level-1
plan: "20"
subsystem: watch-gym-intro-lesson
tags: [lesson, track-4, watch-gym, connect-row, glossary, wg-01, wg-02]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-11 watch-gym-clip interaction (embedded player); 08-15 mission wg1-city-liverpool-flank and the mission trust path; 08-16 /watch-gym page"
provides:
  - "Draft Track 4 lesson one-question-clips ('One question per clip', Concept template, 6 min, effort low) covering one-question-clips, answer-on-the-pitch-panel, reading-a-reconstruction and short-sessions-first, 13 steps"
  - "ConnectRow gains an additive to prop for app routes (isAppPath only), used as <ConnectRow to=\"/watch-gym\"> 'Open the Watch Gym'"
  - "Glossary entries event-data and reconstruction (concept reading-a-reconstruction, two registry sources each)"
affects: [08-24, 08-26]

actuals:
  tokens: 6700
  tasks: 2
  commits: 1
plan_head_before: abefdd500c5bb4f604ca7def770c79ab828421f0
plan_head_after: 900d4af1b0e9c67d825b333289cbfd35290222a2

tech-stack:
  added: []
  patterns:
    - "A route form of ConnectRow: concept absent and to present gives a link row (safe app path) or a plain row, never Coming next; link-scheme validates the to attribute like href and src"

key-files:
  created:
    - content/tracks/t04-watch-gym/part-a/one-question-clips/lesson.json
    - content/tracks/t04-watch-gym/part-a/one-question-clips/lesson.mdx
  modified:
    - src/content/mdx/ConnectRow.tsx
    - src/content/mdx/ConnectRow.test.tsx
    - scripts/lib/content/rules/ids.ts
    - scripts/lib/content/rules/safety.ts
    - scripts/lib/content/rules.test.ts
    - content/glossary.json
    - content/lesson-manifest.json
    - .planning/phases/08-track-1-watch-gym-level-1/deferred-items.md

key-decisions:
  - "The lesson teaches question-first with the pretesting evidence (richland, jarmac, mastermind) and carries the lecture-only caveat inside the wrapped claim ('football clips were not tested')"
  - "The pitch-panel claim cites the team-sport meta-analysis (no significant gain from sport-specific responses) and says plainly that Watch Gym uses the pitch because it matches the game, not because it is proven better"
  - "Short sessions are a Contested block with both sides (six-minute median engagement in lecture video versus the thinly supported 10 to 15 minute limit); the lesson promises no length, score or count"
  - "The predict step asks whose side positions follow (attacking team), which sets up the mission's lane rule and is sourced to the Wyscout data descriptor excerpt in the reveal body claim"
  - "Touch uses tap-pitch on the centre mark (a point answer, tolerance 3 m), the same gesture as the clip panel"

requirements-completed: [WG-01, WG-02]

coverage:
  - id: D1
    description: "Draft lesson one-question-clips validates (13 steps, one per Lesson Loop stage, claims wrapped and sourced, glossary terms, quiz refs) and lists prerequisites the-lesson-loop and pitch-markings"
    requirement: WG-01
    verification:
      - kind: command
        ref: "node scripts/validate-content.ts (11 lessons checked, no problems)"
        status: pass
    human_judgment: false
  - id: D2
    description: "ConnectRow to form: only a root-relative app path links, anything else is a plain row; link-scheme rejects a scheme or protocol-relative to; the unknown-ids rule skips the concept check when to is given"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "src/content/mdx/ConnectRow.test.tsx (routeTarget, 3 cases); scripts/lib/content/rules.test.ts (ConnectRow to)"
        status: pass
      - kind: command
        ref: "npx vitest run src/content/mdx (64 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every step of the lesson passes the screen review at 375, 768 and 1440 in both themes, and the embedded clip step has no accent fill of its own, so the lesson CTA is the only primary"
    requirement: WG-02
    verification:
      - kind: command
        ref: "npm run review:screens -- /learn/one-question-clips?step=<id> --fixtures --port 4175 --widths 375,768,1440 --theme both (13 steps, all REVIEW: PASS)"
        status: pass
      - kind: command
        ref: "headless check of /learn/one-question-clips?step=do-watch-one-clip: 0 primary buttons before and after the tap, exactly 1 after Check answer (Continue to Lock it in)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The facts about learning and about the Wyscout data are true of the sources and the lesson reads well for a first-time learner"
    requirement: WG-01
    verification: []
    human_judgment: true
    rationale: "The separate Opus verifier (08-24) checks every claim, the step props, quiz explanations and glossary lines against the registry; tone and difficulty are judged when the learner reaches the lesson"
---

# Phase 8 Plan 20: Watch Gym intro lesson Summary

**Draft Track 4 lesson "One question per clip" teaches question-first viewing, the pitch-panel answer, event-data reconstructions and short sessions, embeds the real mission `wg1-city-liverpool-flank`, and links to the Watch Gym through a new route form of `ConnectRow`.**

## Performance

- **Tasks:** 2 (1 tracer, 1 auto review). **Commits:** 1 plus this SUMMARY commit.
- **Files:** 9 changed in the task commit (2 lesson files, ConnectRow and its test, two validator rule edits and a rules test, glossary, manifest).

## Accomplishments

- **Lesson** `content/tracks/t04-watch-gym/part-a/one-question-clips/`: status `draft`, author `gsd-executor/08-20`, roles and competencies merged from the four concept-map nodes, prerequisites `["the-lesson-loop", "pitch-markings"]`. Steps: `hook-ask-first`, `see-question-first`, `see-answer-on-pitch`, `see-event-data`, `see-short-first`, `touch-tap-centre-mark` (`tap-pitch`), `predict-whose-side` and `reveal-whose-side` (`predict-then-reveal`), `do-watch-one-clip` (`watch-gym-clip` with `{ missionId: "wg1-city-liverpool-flank" }`), three lock-in steps (`quiz-choice`), `connect-open-watch-gym`.
- **Claims:** every claim is a `<Fact>` or inside `<Contested>` with a registry source (mastermind, richland, jarmac, mdpi, wyscout dataset, Pappalardo article, acm-guo, aps-bradbury). No score, streak or count is promised. The data credit line appears in the do step.
- **ConnectRow `to`:** `routeTarget()` accepts only `isAppPath` strings; `ConnectRowView` gets a `plain` flag so a refused route is a plain row, never "Coming next".
- **Glossary:** `event-data` and `reconstruction`, each with the Pappalardo article and the dataset record as sources.

## Task Commits

1. Task 1 (tracer): `900d4af` Watch Gym intro lesson with an app-route ConnectRow (verify re-run: validate and `vitest run src/content/mdx` pass).
2. Task 2: no tracked diff by design. The lesson and the mission were set to `shippable` in the working tree, reviewed, and restored to `draft`; `git diff HEAD -- content/watch-gym` is empty.

## Screen review (Task 2)

Run on port 4175 (`--fixtures`, widths 375, 768, 1440, both themes). Every step reported `REVIEW: PASS`:

| Step | Result |
| ---- | ------ |
| hook-ask-first | REVIEW: PASS |
| see-question-first | REVIEW: PASS |
| see-answer-on-pitch | REVIEW: PASS |
| see-event-data | REVIEW: PASS |
| see-short-first | REVIEW: PASS |
| touch-tap-centre-mark | REVIEW: PASS |
| predict-whose-side | REVIEW: PASS |
| reveal-whose-side | REVIEW: PASS |
| do-watch-one-clip | REVIEW: PASS (0 fail, 1 warn, see below) |
| lock-in-question-first | REVIEW: PASS |
| lock-in-clip-source | REVIEW: PASS |
| lock-in-session-length | REVIEW: PASS |
| connect-open-watch-gym | REVIEW: PASS |

The one warning is `taste-copy` `copy-stat-strip` on the embedded player at all widths; it comes from the player's own copy, not from lesson content (logged in `deferred-items.md`). A headless run on a second preview (port 4176, stopped afterwards) confirmed the do step has 0 `[data-variant="primary"]` buttons before and after the tap and exactly 1 after "Check answer" (the lesson CTA, "Continue to Lock it in"); the connect step shows one link to `/watch-gym`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] The `link-scheme` rule did not read the `to` attribute**
- **Found during:** Task 1
- **Issue:** Threat T-08-48 says the existing `link-scheme` rule still runs on `ConnectRow to`, but it only read `href` and `src`, so a `to="javascript:..."` or `to="//host"` would pass validation.
- **Fix:** `link-scheme` now also checks `to`; `unknown-ids` skips the concept check for a `<ConnectRow to>` with no `concept`. Test cases added to `scripts/lib/content/rules.test.ts`.
- **Files modified:** `scripts/lib/content/rules/safety.ts`, `scripts/lib/content/rules/ids.ts`, `scripts/lib/content/rules.test.ts`
- **Commit:** `900d4af`

**2. [Rule 3 - Blocking] `lesson-manifest.json` regenerated with `--write` is unformatted**
- **Issue:** `node scripts/validate-content.ts --write` expands arrays, which would churn 500 lines of existing entries.
- **Fix:** ran `biome format --write` on the manifest so the diff is only the 247 new lines.

**Total deviations:** 2 auto-fixed (1 missing critical, 1 blocking). **Impact:** none on scope; the validator edit closes the planned T-08-48 mitigation.

## Known Stubs

None.

## Issues Encountered

- `npm run build:vercel` `check-bundle` now also reports `one-question-clips` in `assets/WatchGymPage-*.js` (the shipped `/watch-gym` page names its intro lesson, now a draft). Expected; it clears when the lesson ships. Logged with the known `pitch-areas` and `pitch-markings` leaks in `deferred-items.md`.
- The known `src/routes.test.ts` lazy-route timeout appeared under a large parallel run and passed alone.

## Next Phase Readiness

Ready for 08-24 (independent Opus verification). The verifier should read step props and quiz explanations too: the reveal text in `predict-whose-side` repeats the attacking-team point that `reveal-whose-side` states in a wrapped claim, and the lock-in explanations restate the pretesting and event-data claims.

## Self-Check: PASSED

- Lesson files, glossary entries and ConnectRow change exist; commit `900d4af` is on the branch; `node scripts/validate-content.ts` reports no problems; both files restored to `draft`.
