# Phase 7 deferred items

## Flaky full-suite vitest run (seen in 07-03 and again in 07-04)

- **Seen:** one `npx vitest run` of the whole suite (07-04, after Task 2, 23:06 local) reported `2 failed | 2812 passed` in 2 test files. One failure sat at `record(verdicts(), "gsd-verifier/07-09", …)` followed by `expect(r.err).toBe("")`, which appears in `scripts/content/verify-content.test.ts` and `scripts/lib/content/rules/placement.test.ts`. The second failing name was not captured (only the tail of the output was kept).
- **Not reproduced:** the next three full runs (`npx vitest run`, same tree) passed with 166 files and 2814 tests, and the focused runs of `scripts/lib/content` and `scripts/content` pass.
- **Suspected cause:** a test that writes or reads the shared `content/` tree while another worker is also reading it (the suite spawns one worker per file). Not investigated further; out of scope for 07-04, which changes no verification-record code.
- **Action:** if it shows again, run `npx vitest run > file 2>&1` and record the two failing test names here.

## 07-09 placement record not written (needs an Opus run) — CLOSED 2026-11-30

- **Why open:** the 07-09 executor ran as Sonnet. `scripts/content/verify-content.ts --record placement` refuses any non-Opus model (placement holds hard facts), and recording `claude-opus-5-5` from a Sonnet run would be a false attestation. So `content/placement/verification.json` is not written and `placement.json` stays `draft`.
- **Done in 07-09 (commit eeaeb05):** every one of the 25 claims was checked against a source page fetched on 2026-11-30. Four claims were not supported by the cited page and were fixed: `formation-first-number` and `formation-adds-to-ten` now cite `src-wikipedia-formation-association-football` (the FourFourTwo page never states the notation rule); `half-space-where` and `half-space-tap` now cite the new JIT source `src-spielverlagerung-half-space` (the two home pages only list "Half-Space" in a menu), and the tap answer line now names its lane edges (Law 1: 16.5 m and 5.5 m from the posts, so y 13.84 to 24.84).
- **Next step:** re-run plan 07-09 Task 2 with an Opus executor (`--model claude-opus-5-5`). The Opus verifier should re-fetch the sources and judge them itself; the Sonnet pass found all 25 claims supported after the fixes.
- **Caveats for the Opus pass:** `post-match-work` and `hot-debrief` rest on a World Rugby page (the claim is about performance analysts in general, the learner text does not say rugby). `tracking-data-offball` cites broadcast tracking (players off camera are extrapolated). `half-space-tap` bounds are the lesson's stated convention, not a source's. PFSA and Spielverlagerung licence fields are still `unknown`.
- **Closed (Opus pass, commits 835c858 and 646756e):** gsd-verifier/07-09 ran as claude-opus-5-5, re-fetched every cited page and judged all 25 claims supported after three more answer-line trims (half-space tap now says half-spaces have no fixed lines and names the lesson's edges; event-data and tracking-data lines keep only what their one cited source states). `content/placement/verification.json` is written and placement is `shipped`.
- **Caveats resolved:** no free football page found that defines a "hot debrief" or the post-match analyst workflow in text (the UEFA performance-analysis page refused the fetch; the Newcastle post-match advert does not name coding or footage sharing), so the World Rugby course page stays; the items do not say rugby and the registry note already flags the sport. PFSA licence: its terms of use forbid robots, scraping and copying, so `automated_access` and `derivative` are now `no` (names and link only; a future re-check should be done by hand in a browser). Spielverlagerung licence: public page, robots.txt allows it, copyright footer, AGB covers the shop only, so read yes, automated yes, redistribute no, derivative conditional.

## 07-10 role-card sources that refused an automated fetch (manual check needed)

- **Seen:** 2026-11-29 22:15 UTC, one plain fetch per page. `jobsinfootball.com` returned HTTP 403 (nginx) for `src-jobsinfootball-sporting-director-role` and `src-jobsinfootball-sporting-director-structure`; `uefa.com` reset the connection twice for `src-uefa-coaching-licences`. No retry with a changed client, no archive copy, no bypass.
- **Effect:** the Opus verifier could not judge any line against these three pages, so no shipped role-card line cites them now. Lines that also had a readable source were re-cited to it; head-coach responsibilities that rested only on UEFA were replaced by lines the PL assistant-manager interview and the ESPN piece state; the CEO decision that rested only on the structure blog now cites Football365.
- **Next step:** a person can open the three pages in a browser. If they state a line the cards need, a later authoring pass can cite them again, followed by a fresh verifier run. Their registry `automated_access` stays `unknown`; it was not changed because the site terms were not read.

## 07-11 golden lesson held at draft (one prop wording issue) — RESOLVED

- **Seen:** 2026-11-29 22:34 UTC, gsd-verifier/07-11 (claude-opus-5-5). All 9 MDX claims of `pitch-dimensions` are supported by the fetched IFAB Law 1, PL Handbook K.17, Pappalardo descriptor and the published scene; `verification.json` is written (commit 41036af).
- **Issue (blocks shippable, plan 07-11 decision):** step `do-real-goal`, `scene-playback` phase 0 text in `lesson.json`: "City start deep in their own half, passing back and across to draw the press out." No cited source and no scene field states an intent or a press (the scene holds City events only). "Deep" is also loose: the five build-up passes start 34.3 m to 54.6 m from City's goal line, and one starts past halfway.
- **Suggested authoring fix:** "City start in their own half, passing back and across." The same phrase sits in `content/_fixtures/fx-pitch-answers/lesson.json` (fixture only, not learner-facing).
- **Next step:** an authoring executor edits the phase text (this changes the content hash), then plan 07-11 is re-run by a fresh Opus verifier, which re-records and marks the lesson shippable.
- **Resolved:** 2026-11-29. The text was fixed in 85f3fa7. A fresh Opus verifier re-ran 07-11 and judged 9 of 9 claims supported, with no prop issue. The lesson is shippable (commit 1c84aee).

## 07-12 study build fails the bundle content-leak gate on the placement concept id "pitch-dimensions" (pre-existing)

- **Seen:** 2026-11-30, `npm run build:vercel` after 07-12: `bundle: content-leak: assets/_virtual_tnk-start-….js (contains the id of a lesson that is not shipped: "pitch-dimensions")`. The only occurrences are the placement items' `concept:"pitch-dimensions"` and the concept and meet-in keys, all from `content/placement/placement.json`, which became `shipped` in 646756e (07-09). It is not from the Role Map slice (the role cards and the new slices never name that id).
- **Cause:** the concept id and the golden lesson id are the same string, and the lesson is `shippable`, not `shipped`, so the leak rule reads the concept id as a leaked lesson.
- **Not fixed here:** loosening the rule would weaken a gate. A fix needs a decision: either the rule skips concept ids that the build lists as concepts, or the lesson ships (status `shipped`) so the id is no longer "not shipped". Needed before the first Vercel deploy.
- **Resolved:** 2026-11-30 (07-13). `pitch-dimensions` is now `shipped`, so the concept id is no longer the id of a lesson that is not shipped. `npm run build:vercel` ends with `bundle ok: 101 files`; the study bundle holds the pitch-dimensions MDX chunk and no fixture id. The leak rule was not changed.

## 07-13 one-off full-suite vitest failure in src/routes.test.ts (not reproduced)

- **Seen:** 2026-11-30, one `npx vitest run` of the whole suite: `src/routes.test.ts > buildRoutes > resolves every lazy route to a component function` failed once, next to the expected `selection.test.ts` failure (fixed in d9a5dbc). The failure text was not captured.
- **Not reproduced:** the focused run of `src/routes.test.ts` and the next full run (183 files, 2983 passed, 11 skipped) both passed. Same family as the 07-03/07-04 flake above (heavy parallel builds in `selection.test.ts`). Not investigated; no code in this plan touches routes.

## 07-16 flaky legend walker test (not reproduced on demand, unrelated to the footer)

- **Seen:** 2026-11-30, one full `npm run e2e` run: `tests/walker/legend.spec.ts:36 the Notation legend > a collapsed legend still names every swatch and opens with its button` failed once with `expect(await entries.count()).toBeGreaterThan(0)` receiving 0 (line 44). The same test passed on the next two isolated runs and in the next full run.
- **Suspected cause:** the test reads `[data-legend-entry]` right after `data-expanded="false"` is asserted, without waiting for the entries; a race on the lazy legend render. It is a lesson page (no footer, no Track 0 code).
- **Not fixed here:** the spec is outside 07-16. A fix would wait for the entries (`await expect(entries.first()).toBeAttached()`) before counting; that does not weaken the check.
