---
status: complete
phase: 06-learner-experience-progress
source: [06-VERIFICATION.md human_verification, 06-VALIDATION.md Manual-Only Verifications]
started: 2026-11-29T19:25:00Z
updated: 2026-11-29T19:35:00Z
mode: automated stand-ins (same pattern as 05-VERIFICATION.md). The learner may still try each item by hand.
---

## Current Test

[testing complete]

## Evidence runs (HEAD 70257f2)

| Run | Result |
| --- | ------ |
| `node scripts/content/build-fixtures.ts` then `npx playwright test -c playwright.walker.config.ts` (port 4174, all specs) | `129 passed (2.9m)` |
| `npx vitest run src/progress/settings.test.ts` | `Tests 9 passed (9)` |
| `node scripts/design/check-palette.ts` | `PASS floodlit dark` (teams 24.4 protan / 27.4, categorical 9.1 / 18.6, diverging 12.7), `PASS floodlit light` (teams 21.9 / 31.2, categorical 11 / 18.7, diverging 13.5) |
| `npx vite --port 4176 --strictPort` plus one Playwright click-through | one JSON line written to `feedback/2026-11.jsonl` (see test 3) |

## Tests

### 1. Daily review cap of 15
expected: The cap defaults to 15 (locked, 06-CONTEXT D-28), the learner can change it in settings (5 to 30), and the queue obeys the new value.
result: pass (default; learner may tune later)
evidence:
- `src/progress/settings.test.ts` "has the version 1 defaults: focus off, captions on, 15 reviews a day"; "deletes today's queue when no card of it was answered, so the new cap applies at once"; "keeps today's queue once a card was answered: the new cap applies from the next learner day". 9 of 9 pass.
- Walker `progress: reviews a day changes the queue`: the "Reviews a day" control lists 5, 10, 15, 20, 25, 30; picking 10 stores `reviewCap = 10`; `/review` then opens "Card 1 of 7 today" (all seven due cards fit). Passed in the 129.
- Walker `review: limit 3` and the overflow unit tests (`overflow.test.ts`, `queue.test.ts`) show the cap bounds the day and the rest is rescheduled with no count.

### 2. Study one lesson end to end, with resume
expected: Lesson Loop order, time estimate, glossary, focus mode, tap-pitch, arrange-shape, reveal after a tap, and close-and-reopen resume.
result: pass
evidence: The walker drives the three fixture lessons (`fx-a-goal-in-ten-actions`, `fx-pitch-answers`, `fx-pitch-tools`) through every screen at 375, 768 and 1440 px: `walker.spec.ts` pointer pass, reduced-motion pass, keyboard pass x3, deep link and history replace, performance budget (fx-pitch-answers: LCP 408 ms, long tasks 0 ms, CLS 0.000, JS 274.0 KB gzip, slowest input 24 ms). Plus `tap-pitch.spec.ts` (handle placed by arrows, wrong tap reveals key, gap line and gap in words), `pitch-answers.spec.ts` (arrange-shape completes by taps at 375 and 1440, Check shape blocks until players are placed), `reveal.spec.ts` (no stored tap: real pass and no gap line; after a tap: ring, diamond, gap line and gap in words; the stored tap survives a reload), `glossary.spec.ts`, `lesson-runtime.spec.ts` (focus mode), and resume: `resume: a reopened lesson opens the saved screen`, `resume: an explicit ?step= wins`, `resume: the note and Start from the beginning`, `resume: the note goes after one screen change`. All in the 129 passed.
note: Felt pacing on the learner's own device is still a learner judgement; this stand-in proves the flow works at every width and input mode.

### 3. "I'm confused here" reaches feedback/*.jsonl on the real server
expected: One JSON line with the note and location appears in the real `feedback/` folder.
result: pass
evidence: Started the dev server with `npx vite --port 4176 --strictPort` (not 5173). A Playwright (Chrome) run opened `http://localhost:4176/tracks`, clicked "I'm confused here", typed a note, pressed "Save note", and saw "Note saved on this computer." The real `feedback/2026-11.jsonl` (the folder did not exist before) then held exactly one line: `{"id":1,"createdAt":"2026-11-29T16:28:11.845Z","route":"/tracks","focus":false,"theme":"system","viewportWidth":1280,"appVersion":"0.0.0","note":"uat stand-in note 1795969690835"}`. Only D-22 fields, no name, account or email. The server was stopped afterwards (port 4176 free). Walker `confused:` specs (lesson note, shell note, bar at 320) also pass against the temp folder.
cleanup: the file is git-ignored (`feedback/`) and was never staged. The delete of that test file was declined by the harness permission check in this run, so `feedback/2026-11.jsonl` (one line, labelled "uat stand-in note") remains on disk for the learner or orchestrator to remove.

### 4. Multi-day return and low-energy session
expected: Warm recap and one easy first step with no "missed" or overdue wording or backlog number; a 3 to 5 minute session counts as a full day; "That's enough" is a calm exit below Start; the empty review offers "Browse the tracks" with no count.
result: pass
evidence: Walker profile `away-8-days` drives `home: welcome back after a week` ("Welcome back", no days-away number) and `home: picking up after two days`; `progress.spec.ts` and `review.spec.ts` use the same profile. Short-session specs: `short session: one tap from home`, `a low-effort lesson`, `nothing to offer`, `finishing the cards ends it`, `no time on the pages and no axe violations at 375, 768 and 1440`; `review: nothing due` asserts the "Browse the tracks" link to `/tracks` and no numbers on the page; `progress: a lesson screen counts the day`. Guards: `copy-lint.test.ts` and `no-streak.test.ts` (no `streak|consecutive|missed|overdue|backlog` in strings or schema). The fake-clock walker stands in for real elapsed days. All in the 129 and the 2625 unit tests.

### 5. Colour-blind legibility and captions
expected: Rings, badges, the Notation legend and the reveal pitch stay legible without colour; captions under every moving visual are useful.
result: pass
evidence:
- Walker `colour: achromatopsia keeps Your answer and The answer apart by shape` (accessibility.spec.ts): the ring "Your answer" and the diamond "The answer" differ by shape (ADR 0014, `docs/decisions/0014-answer-notation-glyphs.md`); the 06-17 achromatopsia captures of a revealed tap-pitch and arrange-shape were looked at and match. `legend.spec.ts`: legend lists "Your answer" only after a tap, starts collapsed under 768 px, a collapsed legend still names every swatch and opens with its button.
- `node scripts/design/check-palette.ts`: both themes PASS (protan teams 24.4 and 21.9, above the floor).
- Captions: `captions: change only at event boundaries and stay silent during play`, `captions: step forward speaks the line on show`, `captions: the setting turns them off and the text version still lists every event`; `progress: captions and focus switches persist`.
note: A person with colour-vision deficiency has not looked at it. The shape test and palette numbers stand in.

## Summary

total: 5
passed: 5
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps

[none]
