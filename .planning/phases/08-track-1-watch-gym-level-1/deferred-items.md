# Phase 8 deferred items

## From 08-03 (orchestrator note)
- Moment facts in `pipeline/clips/moments.json` were written from memory of public records, not read from the raw zips. A wrong anchor fails the learner's run with one message listing every unresolved moment; fix at 08-30.
- The moments data version re-ids the City goal (`wyscout-2499754-city-liverpool-sane-goal` vs published `wyscout-2499754-sane-goal`). 08-30 must resolve scenes across versions or re-point missions.
- The recipe and its 17 pytest tests are unexecuted until the CI `pipeline` job at the phase PR (08-29 merge condition).

## From 08-04
- `SceneLegend` does not pass the new `lawGlyphs` / `boardGlyphs` props yet; the first interaction plan that draws ADR 0023 marks must add them.
- REQUIREMENTS: 08-04 marked T1-02 complete early; orchestrator reverted to Pending (08-09, 08-12, 08-26 still deliver it).

## From 08-06
- `SceneEventList` (text alternative) ignores `window` and lists every event; the Watch Gym player (08-08/08-11) must filter it to the clip window so the text matches the clip.
- The windowed oracle branch is only typechecked until the first windowed step runs in the walker.

## From 08-08
- `scripts/deploy-config.test.ts` ".vercelignore lists every rule of .gitignore (IN-05)" fails: `.gitignore` has `blob-report/`, `.vercelignore` does not. Neither file is touched by 08-08; left as found.
- The Watch Gym player has no Text version yet (08-11). When it adds one, the text alternative must list only events inside the mission window (08-06 note on `SceneEventList`).
- Reveal item 6 "the `InkTrace` on the key event's glyph at the question moment, and the clock moves to that moment" and item 7 (Watch it again, Next clip, That's enough) are not in 08-08; later player plans own them.
- `/watch-gym` (the list, 08-13) does not exist yet: the breadcrumb link and the unknown-id redirect (`/watch-gym?missing=1`) land on not-found until it ships; 08-13 reads `missing=1` and shows `UNKNOWN_MISSION_LINE` from `src/watch-gym/missions.ts`.

## From 08-09
- `SceneLegend` still does not pass `lawGlyphs` / `boardGlyphs`: pitch-explorer draws only the `dimension` size glyph, which the legend already lists. The first plan that draws `offside-line`, `arm-zone` or `start-ghost` must add the pass-through.
- Lessons using `pitch-explorer` (08-12) must list `src-ifab-laws-2026-27` in `sources` so the readout's Rule resolves.
- Chip placement on the penalty arc, penalty mark and goal at 375 px is left to `review:screens` and the independent reviewer.

## From 08-13
- `npm run build:vercel` fails `scripts/check-bundle.ts` with `content-leak` for the ids `pitch-areas` and `pitch-markings` in `assets/lesson-*.js` and `assets/t01-the-game-*.js`. Cause: the shipped `pitch-dimensions` lesson's "Where this leads" row names two draft lessons (08-12). Not touched by 08-13; the owner of the lesson content (08-12 follow-up or the ship gate) must drop or gate those references before the Vercel build.
- The intro-lesson line on `/watch-gym` is walked only as "follows the build" until `one-question-clips` ships (08-20); add shown and hidden-once-finished walker cases then.
- When 08-15 adds draft missions to the fixtures build, update `ORDER` in `tests/walker/watch-gym-list.spec.ts` and the three `wg-*` profiles.
- Resolved: the 08-06 and 08-08 `SceneEventList` window notes (commit `76ff209`).

## From 08-17
- `scripts/lib/content/rules.test.ts` fixtures `watch-gym-clip` and `watch-gym-verified` fail on HEAD (before 08-17): `expected.txt` holds line numbers 121 and 11, the files at HEAD give 109 and 9. The commit hook's formatter collapsed the fixture JSON arrays after 08-15 wrote the expected lines. Neither fixture is touched by 08-17; the fix is to regenerate those two `expected.txt` lines (109 and 9).
- Under a full `npx vitest run`, `src/routes.test.ts` (lazy routes) and `scripts/content/verify-content.test.ts` ("refuses any other source set to no") hit the 5 s timeout; both pass when run alone (known load flake).
- `npm run build:vercel` still fails `check-bundle` only for the known draft ids `pitch-areas` and `pitch-markings` (08-13 item); 08-17 adds no new leaked id and no `kick-off-positions` text reaches `dist/`.
- `SceneLegend` has a `lead` slot now (the Illustration label) but still no `lawGlyphs` / `boardGlyphs` pass-through: the `kick-off-positions` scene draws none of the ADR 0023 marks. The first plan that draws `offside-line`, `arm-zone` or `start-ghost` adds it.
- A scene with one frame never reaches the end in `scene-playback` (`reachedEnd` needs `to > from`); `kick-off-positions` has two identical frames (t 0 and 3) so it can be used either way, but new authored stills should use `<Visual>`.
- The `<Rule premierLeague>` card's date line and "Read the official text" link still point at the Law source (the League sources carry no `effective_date`); the verifier (08-21) should read the claim as supported by both sources.

## From 08-19
- Full `npx vitest run` again timed out (5 s) on `scripts/content/verify-content.test.ts` (three CLI-spawning cases) and `src/routes.test.ts` under load; both files pass when run alone (known load flake, 08-17 item).
- `npm run build:vercel` still fails `check-bundle` only for the known draft ids `pitch-areas` and `pitch-markings`; 08-19 adds no new leaked id (no chapter end text, mission id or chapter author reaches `dist/`).
- The chapter wrap-up record `content/tracks/t01-the-game/verification/the-pitch.json` is written by the independent verifier (08-21 or the chapter ship plan), never by the author. Until the three Chapter 1 lessons are all shippable the gate does not ask for it. The verifier reads the worksheet with `node scripts/content/verify-content.ts --worksheet chapters/the-pitch`; the `task` and `scout-prompt` claims cite the union of the model-answer sources. `src-mastermindsite-how-i-watch` has `automated_access: unknown`, so the verifier decides whether a hand check is needed.

## From 08-20
- `npm run build:vercel` `check-bundle` now also reports `one-question-clips` in `assets/WatchGymPage-*.js` (content-leak). Cause: the shipped `/watch-gym` page names its intro lesson (the "New here?" line), and the lesson now exists as a draft. Expected, not a regression; it clears when `one-question-clips` ships (after the 08-24 verifier). The `pitch-areas` and `pitch-markings` leaks are the known 08-13 items.
- The `/watch-gym` intro-lesson line walker cases (shown, hidden once finished) from the 08-13 item can be added once `one-question-clips` is shippable; it is still draft after 08-20.
- `review:screens` on `do-watch-one-clip` shows one `taste-copy` WARN (`copy-stat-strip`, a stat strip) from the embedded player's own copy at all widths; it is not a lesson-content finding and the step still reports `REVIEW: PASS`. The player owner (08-11) can look at it.
- Full `npx vitest run scripts src/content src/routes.test.ts` hit the known `src/routes.test.ts` lazy-route timeout under load; it passes alone.

## From 08-21
- `scripts/content/verify-lesson.ts` has no `read: "not-read"` path (only `verify-content.ts` has one, ADR 0017), and the lesson record schema has no `read` field. The Rogerson side of the `referee-team` VAR debate (DOI page: HTTP 403 crawler challenge) is therefore recorded as `unsupported` with the 403 response as the hashed passage and an excerpt that says it was not read. A tooling plan can add the not-read path and `read` field to lesson records; until then a person must read the abstract by hand and re-record.
- Authoring fixes the 08-21 verifier found (the verifier edits no content): `wg1-city-liverpool-scorer` reveal timing, `players-and-substitutions` three-opportunity scope (step, predict reveal and glossary `substitution-opportunity`), `referee-team` "direct red card" and the Rogerson side; plus the presentation notes in `08-21-SUMMARY.md`. Each item stays draft until fixed and re-verified.

## From the 08-21 fix loop (orchestrator)
- All three Level 1 missions and both Chapter 2 part A lessons are now supported after two author fixes and re-verification (`gsd-verifier/08-21-reverify`).
- referee-team VAR debate: both sides come from one League article (one speaker, Scholes on side 2). Supported, but an independent second source would make the debate stronger. Milestone audit flag.
- `verify-lesson.ts` has no `--manual-check` / `read` path (ADR 0017 parity gap); a tooling follow-up should add it.

## From 08-22
- Full `npm run e2e` (353 pass, 10 fail, 2 did not run) fails 8 specs on fx-pitch-answers (`walker.spec.ts` pointer, reduced-motion, keyboard x3, deep link; `accessibility.spec.ts` keyboard; `answers.spec.ts` lock-in pitch answer). Cause, not 08-22: `tests/oracles/tap-pitch.ts` throws "quiz item id “q-tap-centre-mark” names different items" because the draft lesson `one-question-clips` (08-20) reuses that quiz item id with a different item, and `content/lesson-manifest.json` lists both. Fix by renaming the id in `one-question-clips` (a content edit plus a re-verification of that lesson) or by scoping the oracle lookup to the lesson under test.
- `feedback.spec.ts` "a lesson note reaches the feedback file" fails intermittently at `expect(trigger).toBeFocused()` after the note dialog closes (2 of 3 repeats), and `own-clip.spec.ts` "axe before a file, with a file and after the check at 768 px, light theme" failed once in the full run and passed on the rerun. Neither touches the chapters, the wrap-up or the part page.
- `npm run build:vercel` still fails `check-bundle` only for the known ids `pitch-areas` and `pitch-markings` (in `assets/lesson-*.js` and `assets/t01-the-game-*.js`) and `one-question-clips` (`assets/WatchGymPage-*.js`); 08-22 adds no leaked id: no wrap-up text, fixture chapter, mission id or `fx-` id reaches `dist/`.
- The chapters module now carries a chapter's `end` block once every lesson of the chapter and its mission are in the build. For Chapter 1 that happens when `pitch-markings`, `pitch-areas` and `wg1-city-liverpool-shot-spot` ship (08-26); the wrap-up row and page appear in the study build from then on, and the chapter's `chapters-verified` record (08-19) must be current by then.

## From 08-22 (orchestrator fix)
- Fixed in e431390: `one-question-clips` reused quiz id `q-tap-centre-mark` from `fx-pitch-answers`; renamed to `q-wg-tap-centre-mark`; the 10 failing walker cases pass. Validator gap: no rule rejects a quiz item id used by two lessons; add one (08-29 gate or a follow-up).

## From 08-31
- Out-of-order state (08-23 commits d747014 and ad00b3b set the three real Level 1 missions shippable before 08-23 ran), so the fixtures build now holds six missions (`wg1-city-liverpool-shot-spot`, `fx-wg-player`, `fx-wg-tap`, `fx-wg-zone`, `wg1-city-liverpool-flank`, `wg1-city-liverpool-scorer`). Full `npm run e2e` (362 pass, 9 fail): 7 specs still expect the three fixture missions and are 08-23's to reconcile: `watch-gym-list.spec.ts` x6 (rows in curriculum order, a row opens its mission, One clip with ?low=1, wg-fresh, wg-some-played, wg-all-played) and `watch-gym.spec.ts` "after each reveal: Next clip opens the next unplayed clip". The profiles `wg-fresh`, `wg-some-played` and `wg-all-played` hold fixture ids only, so the list now offers `wg1-city-liverpool-shot-spot` first. The other 2 failures (`own-clip.spec.ts` 768 px light axe "color-contrast rule ran", `walker.spec.ts` fx-pitch-tools pointer pass "chip 1 (number 0)") passed on re-run alone: load flakes with two workers, not from 08-31.
- `scripts/lib/content/vite-plugin.test.ts` "leaves every fixture mission out of the study build's module and shell id list (T-08-17)" fails: its last assertion expects the walker `missionIds` to be the three fixture ids; the build now lists the three real missions too. 08-23 should update the expected list (add the real ids, keep the assertion).
- `npm run build:vercel` still fails `check-bundle` only for the known ids `pitch-areas`, `pitch-markings` and `one-question-clips`; 08-31 adds none and the shell and route budgets hold (entry chunk 169.7 KB gzip).
- The walker hook `?tnk-clips=none|all` (fixtures build and walker ports only) exists because every build with a mission always offers a clip when nothing is due (D-36), so the Phase 6 lesson and nothing-to-offer session cases cannot be walked otherwise. It is kept for the tab in sessionStorage like `tnk-now`. 08-23 keeps session.spec.ts and home.spec.ts reconciliation in mind: new clip cases name no mission id, so they hold with the real missions.
- The clip stage's playback readout shows the scene time (for example "0.0 s") on `/session`. The new walker case excludes the clip stage from the "no clock" text check and asserts no timer, progress bar or "N of M" text elsewhere; whether the readout should hide in session mode is a design question for the 08-23 screen review (UI-SPEC E14 loading says only "no clock or count appears", backstop).

## From 08-23
- `npm run build:vercel` exits 1 from `check-bundle` with 7 `content-leak` lines. The two new ones are in `assets/_virtual_tnk-watch-gym-*.js`: the shipped missions carry `concepts` `pitch-areas` (shot-spot) and `one-question-clips` (flank), which are draft lessons. Mission text may not change after verification, so this clears when those lessons ship (08-24, 08-26) or the check treats mission concept ids as allowed. No fixture text reaches `dist`. The ship gate (08-29) needs it green.
- Full walker with 12 workers flakes in `own-clip.spec.ts` (file chooser timeout; "color-contrast rule ran"); alone it passes 64 of 64 with `--repeat-each=4`. Use fewer workers if it recurs.
- `review:screens` cannot drive a file chooser, so "a local file playing" and "own-clip after a file" are covered by the walker axe cases only.

## From 08-24 (authoring fix loop)
- Author fixes applied for the 08-24 verifier findings. All three items stay draft; no `verification.json` was touched, so the three records are now stale.
  1. `pitch-areas` quiz `q-penalty-arc-radius` (`5bdfb3e`): the 11 m is now "the mark's distance from the midpoint between the goalposts" (Law 1.6). The sentence before it was shortened to stay within 30 words.
  2. `one-question-clips` `see-event-data` (`101f7b3`): the "Premier League 2017/18 events only" claim is split into two cited claims: one season of Premier League events with no video or tracking (`src-wyscout-public-dataset`), and that season is 2017/18 (`src-nature-pappalardo-wyscout-events`). The CC BY 4.0 claim is kept. `lesson-manifest.json` refreshed.
  3. `one-question-clips` `see-short-first` Bradbury side: not changed. The Europe PMC REST record exists (PMID 28145268, same DOI 10.1152/advan.00109.2016, abstract served by the REST API), but the Europe PMC article and abstract pages answer a bot challenge (HTTP 403, Cloudflare), so moving the registry URL there would not let a verifier read the page. The registry URL stays the PubMed page. A person must read the abstract in a browser, or a tooling plan must add a not-read path; then the side is re-recorded.
  4. `one-question-clips` quiz `q-why-question-first` (`8a0bec4`): "Analysts choose a focus" now reads "One analyst chooses a focus before watching", with no pronoun.
  5. `chapters/the-pitch` `scout-answer/3` (`b99bd21`): now says no line marks the thirds, one analyst splits the pitch into thirds, so a scout can name the third. Cites `src-mastermindsite-how-i-watch` and `src-ifab-laws-2026-27`. Shortened to the 25-word limit.
- A fresh separate Opus verifier must re-record `pitch-areas`, `one-question-clips` and `chapters/the-pitch` before any of them ships. `one-question-clips` still cannot ship until the Bradbury side is read (item 3).

## From 08-25 (Chapter 2 authoring)
- `walker.spec.ts` fx-pitch-tools "pointer pass" fails at step 4 (`touch-explore-markings`): "chip 1 (number 0) has a source-line item" (a source chip with no number outside the source line). It fails the same way at the pre-plan commit `e8af435` (checked in a throwaway worktree, with one worker), so it is not caused by 08-25. Earlier SUMMARYs called it a load flake; at one worker it now fails every time. Owner: whoever next touches the pitch-explorer readout chips.
- Full-suite load flakes seen again: `own-clip.spec.ts` keyboard only (file chooser timeout, passes alone at one worker, 16 of 16); `src/routes.test.ts` "resolves every lazy route" and `scripts/content/verify-content.test.ts` (5000 ms timeouts under the full vitest load, both pass alone, 52 of 52).
- Both new lessons (`ball-in-and-out-of-play`, `kick-off-and-dropped-ball`), the three authored scenes and the Chapter 2 wrap-up (`the-match-and-its-officials`) have no separate Opus verification record and stay `draft`. 08-27 and 08-28 must verify them. Claims in props are not claim-checked by the automated verifier: the `revealText` of `predict-bar-rebound` and the scene-playback phase texts of `do-sane-shot` and `do-kick-off-after-goal`, plus quiz explanations.

## From 08-26 (ship Chapter 1)
- Resolved: the 08-25 item "`walker.spec.ts` fx-pitch-tools pointer pass fails at step 4". It was a race between the lazy readout and the source-chip check, not a regression: the explorer's Rule chip was never numbered. Fixed in the build (`450d852`, `src/interactions/citations.ts`). Any new interaction that renders a `Rule` or `SourceChip` of its own must be listed in `interactionSources`.
- Resolved: the 08-13/08-20/08-23 `check-bundle` content-leak lines for `pitch-areas`, `pitch-markings` and `one-question-clips` (they cleared on shipping). `bundle.ts` now ignores a `concept:` prop value, so a shipped connect row may name a concept whose lesson is a draft (`06cd14f`). `npm run build:vercel` passes: `bundle ok: 161 files`.
- Open design question: after a source popover closes, focus returns to the chip and its name tooltip can cover the next line or chip until Escape. The walker dismisses it (`tests/walker/passes.ts`); the chip's owner may want it quiet on programmatic focus return.
- 08-24 presentation notes B, C, E and the PMC11505547 discussion note stay open (none blocks); the lessons are frozen now, so edits are additive with a fresh record.
- Load flakes seen again, all pass alone: `own-clip.spec.ts` (contrast rule ran; keyboard-only Select), fx-a-goal-in-ten-actions reduced-motion drag, and the vitest 5000 ms timeouts in `src/routes.test.ts`, `scripts/content/verify-content.test.ts`, `scripts/guard.test.ts`.
- `review:screens` has no profile with `the-pitch` finished; the finished wrap-up is reviewed by a click sequence.

## From 08-27 (separate verifier, Chapter 2 rest)
- `ball-in-and-out-of-play` has a fully supported record (6 of 6), but it stays draft over one text issue. The `predict-bar-rebound` revealText and the `reveal-bar-rebound` body sentence say "Only the whole ball over a line puts it out". Law 9.1 also puts the ball out when the referee stops play, and in some cases when it touches a match official. The exact fix is in `08-27-SUMMARY.md` (fix 1). After the author edit, a fresh separate verifier must re-record the lesson.
- `kick-off-and-dropped-ball` (13 of 13) and `chapters/the-match-and-its-officials` (5 of 5) have clean records.
- Optional presentation note A: the `throw-in-positions` thrower stands 2.47 m from the throw-in point.

## From 08-28 (ship Chapter 2)
- Chapter 2 shipped and frozen. Full walker in 08-28: 421 passed, 2 failed, both load flakes that pass alone (`own-clip.spec.ts:445` 768 px dark axe; `review-pitch.spec.ts:277` keyboard-only, 30 s timeout at `walkerReady`; 20 of 20 alone with `--workers=1`).
- Screen review of the part page and the Chapter 2 wrap-up passes, with one `copy-rhythm` taste WARN on the part page ("0 x every sentence about 7 words long", spread 3.2) now that two chapters stand together, and the known `copy-stat-strip` WARN on the wrap-up. Owner: 8.1 design pass (the copy comes from frozen titles, so a fix is a layout or lint-threshold decision, not a content edit).
- The finished state of a Chapter 2 wrap-up is reviewed by a click sequence; no profile holds `the-match-and-its-officials` as finished (same gap as Chapter 1).

## From 08-29 (phase gate)
- Flakes that fired in the 08-29 full walker (12.3 min, 425 passed, 1 failed): `walker.spec.ts:168` fx-pitch-answers "keyboard pass at 1440 px" failed once at `tests/oracles/tap-pitch.ts:96` (the Select showed "right wing" late). Re-run alone with `--workers=1`: 21 of 21 passed. Same family as the earlier keyboard-Select flakes (`own-clip`, `review-pitch`); a wait-for-listbox-close in `pickWithKeyboard` is the likely fix. Owner: 8.1 test hygiene.
- Real failures found and fixed at the gate (not flakes): two unit rows went stale when Chapter 2 shipped. `chapters.test.ts` ("accepts a whole wrap-up", "leaves the unsuitable-source check…") now include the real Chapter 2 entry, and `vite-plugin.test.ts` (two shell-index rows) allows a step heading that equals a lesson title (referee-team "Who runs a match?"). No assertion removed; commit e9b4dc3. Lesson for 8.1: shipping a lesson can stale `src`-independent unit fixtures, so run full `npm test` at every ship plan, not only the walker.
- Resolved: the 08-08 `.vercelignore` vs `.gitignore` row of `scripts/deploy-config.test.ts` and the 08-17 `rules.test.ts` fixture line numbers no longer fail (`npm test`: 228 files, 3914 passed, 11 skipped, 0 failed).
- Carried to 8.1 (owner in brackets):
  - `SceneLegend` does not pass `lawGlyphs` / `boardGlyphs`; the first plan that draws offside-line, arm-zone or start-ghost must add it [8.1 offside lessons].
  - Validator has no rule rejecting a quiz item id used by two lessons (08-22 fix e431390 renamed the one that hit) [8.1 validator].
  - `verify-lesson.ts` has no `--manual-check` / `read: "not-read"` path (ADR 0017 parity); Rogerson (referee-team) and Bradbury (one-question-clips) sides are recorded without a read page [8.1 tooling or a person reading both abstracts].
  - referee-team VAR debate rests on one League article for both sides; an independent second source would strengthen it [milestone audit flag].
  - After a source popover closes, focus returns to the chip and its name tooltip can cover the next line until Escape [chip owner, design question].
  - Presentation notes: 08-24 B, C, E and the PMC11505547 note; 08-27 A (throw-in thrower stands 2.47 m from the point). Lessons are frozen, so edits are additive with a fresh record [8.1 content pass].
  - Session clip stage shows a scene-time readout on `/session`; whether to hide it in session mode is a design question [8.1 design pass].
  - `review:screens` cannot drive a file chooser; "a local file playing" is covered by walker axe cases only [tooling].
  - Chapter wrap-up finished states are reviewed by click sequence because no seeded profile holds a real chapter as finished [8.1 profiles].
  - REQUIREMENTS: T1-02 was reverted to Pending in 08-04; it completes with the offside demo in 8.1, so the orchestrator or the verifier marks it at phase close [orchestrator].

## From 08-30 (learner data checkpoint)
- Status: **later / pending for 8.1.** The learner is not available to run `npm run pipeline:test` then `npm run data` during the unattended run, so the data run did not happen. This is the plan's allowed non-blocking outcome (D-29); Phase 8 ships on the published scene `wyscout/v1-809b8aff1fda`. No file under `public/data` or `pipeline` changed.
- Pre-flight is done: `npx vitest run scripts/pipeline-wiring.test.ts` passes (12 of 12), so the `wyscout-moments` recipe is registered and the moments list is valid.
- For 8.1 to pick up: the learner runs, in a terminal at the repo root, `npm run pipeline:test` (success: pytest summary with no failures) then `npm run data` (success: `run-all` ends with no RecipeError) and pastes the last five lines of each. If a RecipeError names a moment, record the moment id for a fix (moment facts in `pipeline/clips/moments.json` were written from memory of public records, see the 08-03 item). The moments data version re-ids the City goal (`wyscout-2499754-city-liverpool-sane-goal` vs published `wyscout-2499754-sane-goal`); resolve scenes across versions or re-point missions then. After a good run, 08-30 Task 3's checks apply: `npm run guard:immutable`, `npm run validate`, `npm run build:vercel`, `v1-809b8aff1fda` byte-identical, only the new version directory and `catalog.json` staged.
- The recipe and its 17 pytest tests are unexecuted until the CI `pipeline` job runs at the phase PR (a merge condition, see 08-29-SUMMARY.md).
