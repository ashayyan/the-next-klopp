# Phase 8: Track 1 & Watch Gym Level 1 - Research

**Researched:** 2026-11-30
**Domain:** Content production at scale (about 22 lessons), four new pitch interactions, a Watch Gym data model and player, one pipeline recipe, Milestone 1 close-out
**Confidence:** HIGH on the codebase gaps and budgets (read and measured this session); MEDIUM on tactics-history sources; HIGH on the 2026/27 Laws pin (IFAB page fetched this session)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

The learner delegated every grey area to Claude for this autonomous run ("pick the recommended option for every gray area and close every gray area with the best answer; research is top priority"). Every answer below is the recommended option. Locked and carried forward unchanged: ADR 0008 (clip supply), ADR 0009 (pitch layers, drag, inverse transform), ADR 0011 (spec v1 frozen, additive only), ADR 0012 (Inkworks method rules 1-8), ADR 0014 (answer glyphs), ADR 0015 + `docs/lesson-playbook.md` (golden lesson template), ADR 0016 (size glyphs, `frame` prop), ADR 0017 (what a verification record proves), ADR 0018 (frozen ids survive unship), ADR 0019 (unsuitable sources), ADR 0020 (PFSA list is its own unit), ADR 0021 (InkTrace layer); 05-CONTEXT (validator, registry, walker, verification records, build split); 06-CONTEXT D-01..D-50 (Dexie v1 with 8 tables, FSRS-6, cap 15, no streaks, copy lint, low-energy D-35..D-37, `watch-gym` attempt kind D-41, one primary home action D-50); 07-CONTEXT D-01..D-38.

#### Track 1 chapters and lesson grouping (T1-01..T1-06)
- **D-01:** Track 1 is split into six chapters, in this study order: (1) The pitch, (2) The match and its officials, (3) Fouls, restarts and offside, (4) Positions and numbers, (5) Formations, (6) A history of tactics. They follow the brief's Track 1 list (laws, pitch geometry, positions and numbering, formations, history of tactics), with the 14 law concepts split in two so no chapter is long. Concept prerequisites in `research/concept-map.json` decide lesson order inside a chapter. — **Reversibility:** costly — chapter-end activities and learner notes point at chapter ids once shipped.
- **D-02:** A chapter is a group of lessons in a new validated file `content/tracks/t01-the-game/chapters.json` (id, title, lesson ids in order, chapter-end block), with `schemas/chapters.schema.json`, a Zod mirror and a parity test, and frozen chapter ids. The lesson spec field `chapter` keeps meaning the brief Part (`part-a`, ADR 0011, frozen) and does not change. The existing part page `/tracks/t01-the-game/part-a` shows the lessons in chapter sections ("Chapter 1: The pitch"), each ending with its chapter-end row. A short ADR (next free number, 0022) records the two meanings of "chapter". Tracks with no `chapters.json` render as today.
- **D-03:** Every remaining Track 1 concept (31 of 32; `pitch-dimensions` is shipped) is covered by exactly one shipped lesson's `concepts`. A lesson covers 1 to 3 closely linked concepts and stays 5-12 minutes. Target grouping (the planner may merge or split inside these chapters, keeping every concept covered once):
  - Ch1 The pitch: `pitch-dimensions` (shipped), `pitch-markings`, `pitch-areas`.
  - Ch2 The match and its officials: `players-and-substitutions`; `referee-team` + `var-basics`; `ball-in-and-out-of-play` + `scoring-a-goal`; `kick-off-and-dropped-ball` + `throw-in` + `goal-kick-and-corner-kick` (restarts).
  - Ch3 Fouls and offside: `fouls-and-free-kicks` + `cards-and-misconduct`; `penalty-kick`; `offside-position` (the offside demo); `offside-offence`; `semi-automated-offside`.
  - Ch4 Positions and numbers: `positions-overview`; `position-vs-role`; `squad-numbers`.
  - Ch5 Formations: `formation-notation`; `back-four-formations` + `back-three-formations` (Tactics Board morph); `formation-vs-structure` + `attacking-and-defending-shapes`.
  - Ch6 A history of tactics: `first-laws-and-passing-game` + `pyramid-to-wm`; `hungary-and-the-4-2-4` + `catenaccio`; `total-football-to-sacchi`; `premier-league-era-tactics` + `possession-and-gegenpressing`.
  About 20 new lessons. Every lesson follows `docs/lesson-playbook.md` and its plan cites it. — **Reversibility:** costly — shipped lesson and quiz ids freeze (CONT-06).
- **D-04:** Rolling release by chapter: a chapter ships when all its lessons and its chapter-end block pass every gate; it is announced in `whats-new.json` then. The learner can study Chapter 1 while later chapters are built. Build order follows D-01 order, except that the Tactics Board (D-14) and the timeline (D-18) components are built before Chapters 5 and 6 need them.
- **D-05:** Law lessons use the `regulation` template, and every law figure sits in a `<Rule>` with the edition and its as-of date. Premier League differences (for example no VAR review of corners, PL handbook rules) are shown as a labelled PL badge with their own source (`src-pl-laws-2026-27`, `src-pl-handbook-2026-27`). History lessons use `case-study` or `concept`; formation lessons use `simulation` or `concept`.
- **D-06:** Lesson illustrations of a law (offside lines, restart positions, foul locations) may use `authored` scenes (Scene kind `authored`, already in `src/scene/schema.ts`) labelled on screen "Illustration, not match data". They show real Laws logic (Inkworks rule 7). Real Premier League moments come from published open-data scenes with the data credit. An authored scene is never a Watch Gym clip.

#### Laws edition pin and the offside demo (T1-01)
- **D-07:** The pinned edition is IFAB Laws of the Game 2026/27, effective 1 July 2026 (`src-ifab-laws-2026-27`, `src-ifab-law-changes-2026-27`; confirmed by web search on 2026-11-30: the IFAB's 2026/27 changes take effect from 1 July 2026, and its offside work for 2026/27 is trials of alternative concepts, not a Law change). The edition label and date come from one constant read from the registry entry, so a new edition is one change. The fresh Opus verifier re-reads Law 11 for the offside lessons.
- **D-08:** The offside demo is a new registered interaction `offside-line`: a pitch strip with the ball, the second-last defender and an attacker the learner drags (keyboard nudge fallback, plus a text fallback of number steppers for "metres ahead of the second-last defender"). One driver value: the attacker's position relative to the offside line at the moment the ball is played (Inkworks rule 1). Readout: "Offside position" / "Level: onside" / "Behind the ball: onside" / "In own half: onside", with the hands and arms zone shown as never counting, and a restart toggle (throw-in, goal kick, corner kick: no offence). Verdict logic is a pure, unit-tested model the oracle imports. It reuses `useDraggableEntity`, `constrain` and the inverse transform (ADR 0009, ADR 0016).
- **D-09:** Position versus offence is a separate lesson `offside-offence`: a scrubbed freeze at the moment the ball is played, then the learner toggles the three ways to commit the offence (interfering with play, interfering with an opponent, gaining an advantage) and the deliberate-play exception, each a `<Rule>`.
- **D-10:** The daylight offside idea and VAR accuracy debates appear only as `<Contested>` or a "trial, not the Law" note with both sides sourced (`src-fifa-cpl-daylight-offside-trial`, `src-pl-var-accuracy-2024`). The demo itself teaches only the current Law.

#### Pitch geometry and markings (T1-02)
- **D-11:** `pitch-markings` builds on the golden lesson and the Pitch Standard: a new registered interaction `pitch-explorer` where the learner taps a marking (halfway line, centre circle, penalty area, goal area, penalty mark, penalty arc, corner arc, goal) and sees its name and its Law 1 measurement in a `<Rule>`. One driver value: the selected marking id; step forward and back through the markings in Law 1 order. Measurements come from the pipeline landmarks already in the repo (`klopp-pipeline landmarks --check` in CI), never retyped. `pitch-areas` reuses it for the boxes and what each area means in the Laws.

#### Positions and numbering (T1-03)
- **D-12:** Positions are taught on the Pitch Standard with the position names used by the Premier League and the research findings (`research/positions-and-numbering/findings.md`). Every Premier League player example is pinned to a named season ("in 2025/26") and sourced, because squads change; no example claims to be current. `squad-numbers` uses the PL squad-number rules from the PL Handbook 2026/27 with its date stamp, and the traditional 1-11 numbering as history with its source.
- **D-13:** `position-vs-role` introduces the vocabulary later tracks use (position = where, role = job), linking to the Role Map only where a staff role is meant; player roles and staff roles stay separate words on screen.

#### Tactics Board v1 (T1-04)
- **D-14:** Tactics Board v1 is one component used two ways: a registered lesson interaction `tactics-board` (formation lessons) and a standalone tool page `/board`, linked from the Track 1 page and the shell. Built on the Opus model (CLAUDE.md routing: complex interactive component).
- **D-15:** Features in v1: 11 v 11 or one team on the Pitch Standard; drag any player (pointer capture, keyboard: Tab to a player, arrows nudge 1 m, Shift+arrows 5 m); pick a formation for each team from a formation library; morph between two formations with one driver value `m` from 0 to 1 (play, pause, step, scrub, slow 1/4 and 1/2: Inkworks rules 1-2) where each player moves along a straight path from its slot in formation A to its matched slot in formation B (role matching by position slot, not by shirt number); flip attacking direction; reset. Drawing runs and passing lanes is deferred (not in T1-04).
- **D-16:** The formation library is content: `content/formations/formations.json` (id, notation, slot list with canonical metre coordinates and position ids, era, sources), with a JSON Schema, Zod mirror, parity test, and validator rules (11 slots, one goalkeeper, slots inside the pitch, notation matches outfield slot count). At least: 2-3-5, WM (3-2-2-3), 4-2-4, 4-4-2, 4-3-3, 4-2-3-1, 4-1-4-1, 3-5-2, 3-4-3, 5-3-2, 5-4-1. Slot coordinates are a typical shape, labelled "typical shape; real teams vary" (formation-vs-structure).
- **D-17:** Save and load: a saved board is a Scene of kind `board` (already in the Scene schema; `src/scene/fixtures/board.json`). Saved boards live in one Zod-validated `settings` row `boards` (at most 20, each with a name and saved-at time), additive to the Phase 6 export schema with parity and round-trip tests, so `DB_VERSION` stays 1. A board can also be exported and imported as a single Scene JSON file through a file picker, validated by the Scene schema before it loads.

#### History-of-tactics timeline (T1-05)
- **D-18:** The timeline is a registered interaction `tactics-timeline`: one driver value, the year (Inkworks rule 1), from 1863 to the most recent dated entry. Dragging or stepping the year morphs eleven players between era shapes on the Pitch Standard using the Tactics Board morph engine (D-15) and moves an offside-line marker at the Law changes (three defenders to two in 1925, level is onside in 1990) and shows the 1992 back-pass rule. Honest phases (rule 3) are the dated events in the data, never an even split.
- **D-19:** Timeline data is content: `content/tactics-timeline/timeline.json` (entries: year, title, short text, formation id from D-16, team and coach where relevant, Law change flag, sources, optional `contested` with both sides), schema + Zod mirror + parity + validator rules (years ascending, formation id exists, every entry sourced). Sources come from `research/tactics-history/` and `research/formations/`. Where historians disagree (for example who first played a passing game), the entry is `contested` and shows both sides.
- **D-20:** History lessons in Chapter 6 each use the timeline in a different era window (prop `from`/`to`); the Track 1 page also lists a "Tactics timeline" activity that opens the full timeline at `/timeline` (activities pattern of Track 0, D-36 of Phase 7).

#### Chapter-end block (T1-06)
- **D-21:** Every chapter in `chapters.json` ends with a chapter-end page `/tracks/t01-the-game/part-a/chapters/<chapterId>/wrap` (about 5 minutes, effort `low`) holding three parts in this order: (1) Watch Gym mission: one Level 1 clip whose concepts belong to that chapter, played in the Watch Gym player; (2) write/speak task: one prompt ("In two sentences, explain …") written into the existing `notes` table (with `chapterId` in the note text key, no schema change), with a "Say it out loud in 30 seconds" option that records nothing; (3) "What would a scout look for here?": the learner writes a short answer first, then reveals a model answer of 2-3 points with sources. Nothing is scored. The validator checks that each chapter-end names an existing clip, a task and a scout prompt with sources.
- **D-22:** The scout prompt is asked in all six Track 1 chapters (T1-06), framed for the basics ("A scout watching a centre-back would note where he stands when the line steps up"). The model answers are claims, checked by the separate verifier with the chapter's lessons.
- **D-23:** Finishing a chapter-end page writes no FSRS cards and does not gate the Track 1 badge (as Track 0 activities, Phase 7 D-36). It counts as a study unit for the day (Phase 6 D-34).

#### Watch Gym data model (WG-04)
- **D-24:** One schema for every level: `schemas/watch-gym.schema.json` (JSON Schema 2020-12) + Zod mirror + parity test, `schemaVersion: 1`. A Watch Gym item (`mission`) has: `id` (frozen), `level` (1-5), `format` (`clip` | `sequence` | `condensed` | `half` | `full`), `title`, `concepts[]`, `chapterId?`, `status`, `author`, `media` (`reconstruction`: dataset, version and scene id from `public/data/catalog.json` plus a time window `[from, to]` in seconds; optional `local`: a description of the real moment (match, date, minute) so the learner's own file of that moment can stand in), `fallback` (required, a reconstruction reference: ADR 0008), `dataset` and `league` shown on screen, `mission` (1-3 things to watch), `questions[]` (each: `id`, `prompt`, `askAt`: `before` or a pause time, `answer`: one of `tap-point` (metres + tolerance), `pick-player` (entity id), `pick-zone` (cell ids), `choice` (options + answer id), `revealText`, `sources`), optional `blocks[]` (start, end, focus: for Level 4), optional `noteTemplate` (Level 5), `credits`. Level 1 limits (exactly one question asked `before`, window 10-30 s, format `clip`) are validator rules, not schema rules, so Levels 2-5 need no schema change. — **Reversibility:** costly — frozen mission ids and `attempts` rows point at it.
- **D-25:** WG-04 is proven by four fixture missions under `content/_fixtures/watch-gym/` (a Level 2 sequence with one player focus, a Level 3 condensed match with a 3-item watch card and two pause-and-predict questions, a Level 4 half with three 15-minute blocks, a Level 5 full match with a note template) that validate against the same schema in a test, and by the existing `watch-gym` attempt kind (Phase 6 D-41) storing their answers with no change.
- **D-26:** Missions live as one file per mission at `content/watch-gym/level-1/<mission-id>.json`, selected at build time by status like lessons (ADR 0011: drafts never reach the study build). Shipped mission ids freeze in `content/frozen.lock.json`; `check-frozen` guards them. Each shipped mission has a separate-verifier `verification.json` record (its answer and reveal text are factual claims about the moment).

#### Watch Gym Level 1 clip supply (WG-01)
- **D-27:** Clip supply follows ADR 0008 unchanged: primary = open-data reconstructions on the Pitch Standard; secondary = the learner's own local file; YouTube link-out only. A web search on 2026-11-30 found no new free or open Premier League tracking release (PL tracking stays under commercial Football DataCo / Genius Sports licences), so ADR 0008 stands. Only CC BY data ships to Vercel: Level 1 clips use Wyscout PL 2017/18 events (`wyscout/*`, CC-BY-4.0, credited).
- **D-28:** New clips come from a new pipeline recipe `wyscout-clips` that reads a committed list of moments (`pipeline/clips/watch-gym-l1.json`: match id, event window, label) and writes one Scene per moment into a new immutable Wyscout dataset version with manifest, hashes and the data credit. Executors write the recipe and its pytest tests; **agents never run python**: the tests run in the CI `pipeline` job, and the learner runs `npm run data` once at a data checkpoint (an allowed learner checkpoint: "data paths"). Agents then validate and commit the produced public artifacts. Target: 12 Level 1 clips, two per Track 1 chapter (D-21 needs one per chapter), plus a few for the Watch Gym intro lesson. Questions fit event data (who played the pass, where the shot came from, which restart, which flank, which position made the cross), never off-ball movement that events do not hold.
- **D-29:** Until the learner's data run lands, Watch Gym Level 1 ships with missions cut as windows of the already-published scene `wyscout-2499754-sane-goal` (several one-question missions on different moments of the same move), so WG-01..WG-03 and every chapter-end block work without the run. Chapter-end blocks then point at those missions and are re-pointed when the new clips ship (a chapter-end clip id is not frozen; mission ids are).
- **D-30:** Local files: the learner opens a clip file from disk with a file picker (`URL.createObjectURL`), for any mission that declares `media.local`, or in a free "Your own clip" practice mode that uses the generic Level 1 question bank with a self-check reveal (no answer key). The file is never uploaded, copied, committed or persisted; only the file name is shown for the session. A local file plays in the native `<video>` element with the same player interface as a reconstruction (`currentTime`, `seek`, `play`, `pause`, `duration`). If no file is chosen, the mission plays its reconstruction fallback (ADR 0008). The `LOCAL_MEDIA_DIR` preview middleware and persisted file handles are deferred.

#### Watch Gym player and pitch panel (WG-01, WG-02)
- **D-31:** Flow per clip: mission card with the one question shown first, before play (pretest; ADR 0008) → play the 10-30 s clip (reconstruction via `scene-playback`, or local video) with pause, step, scrub and slow speeds (Inkworks rule 2) → the pitch panel becomes active (the learner may answer during or after playback) → answer → "Show the answer" reveal → short reveal text, then "Watch it again" (replays the key window) and "Next clip" or "That's enough".
- **D-32:** The schematic pitch panel sits beside the clip at 768 px and wider and below it at 375 px. It is a plain Pitch Standard (no players unless the answer kind is `pick-player`, which shows the frozen frame at the question moment). Answer kinds reuse existing pieces: `tap-point` and `pick-zone` reuse `tap-pitch` grading (`errorM` in metres) and cells; `pick-player` reuses entity hit-testing; `choice` reuses `quiz-choice` as the keyboard and screen-reader fallback for every kind. The reveal draws `answer-yours` and `answer-correct` (ADR 0014) on the panel, plus the reveal text; never a red alarm, calm "Common mix-up" wording when wrong.
- **D-33:** Every clip shows its dataset, league, match and date and the data credit on screen (ADR 0008: a non-PL clip never says PL). Each answer writes an `attempts` row kind `watch-gym` (clipId, tap, errorM; Phase 6 D-41). Watch Gym answers do not create FSRS cards in Level 1.
- **D-34:** Routes: `/watch-gym` (Level 1 list: missions in curriculum order with a played/not played mark, no score) and `/watch-gym/:missionId` (the player). Watch Gym is reachable from the shell navigation and from the Track 4 page.
- **D-35:** One Watch Gym intro lesson ships in Track 4 (`t04-watch-gym`), id from the concept map's thread starter `one-question-clips`, covering `one-question-clips`, `answer-on-the-pitch-panel`, `reading-a-reconstruction` and `short-sessions-first` (about 6 minutes, effort `low`), following the playbook. The other Watch Gym concepts (`watch-one-player`, `watch-one-unit`, `watch-one-phase`, `story-then-structure`, `watch-in-blocks`) belong to Levels 2-5 and are deferred.

#### Low-energy clip (WG-03)
- **D-36:** A single clip counts as a low-energy session. The Phase 6 D-36 low-energy picker gains one step: due reviews (up to 6) first; if none are due, one Watch Gym Level 1 clip (the next unplayed one in order, else the least recently played); then the low-effort lesson; then early reviews. One pure-selector rule with a test. Playing any clip from `/watch-gym` also counts the day with `studyDays.lowEnergy` set when started from the "One clip, about 2 min" button on that page. No timer is shown (D-37 of Phase 6).

#### PFSA question (T0-06)
- **D-37:** Learner-gated, no agent fetch. Agents must never fetch or read the PFSA page (registry `automated_access: no`, ADR 0017, ADR 0020). The PFSA list (`content/pfsa/pfsa.json`) stays `draft`, so the study and Vercel builds carry `PFSA = null`, the question stays hidden on `/goals` and the placement map, and no draft course name reaches a study chunk (`check-bundle.ts` leak check). It ships only after: (1) the learner confirms by hand in a browser that the course list matches the PFSA page; (2) a fresh Opus verifier (not the author) records the list with `verify-content.ts --manual-check src-pfsa-course-list`; (3) the status flips to `shipped` and `content:freeze` freezes the course ids. Planning puts this as a `checkpoint:human-verify` task that does not block the rest of Phase 8; if the learner has not confirmed by the end of the phase, T0-06 stays open and the question stays hidden.

#### Milestone 1 close-out
- **D-38:** Every shipped Milestone 1 lesson (Track 0, Track 1, Watch Gym intro) and every shipped Watch Gym mission passes the walker, a separate-verifier fact check (`verification.json`; Opus for regulation lessons, per 05-CONTEXT), axe zero violations, keyboard-only and reduced-motion walks, the performance budget (never raised), Inkworks rules 1-8 on every new visual (with `InkTrace` on the live target, ADR 0021), and `npm run review:screens` at 375, 768 and 1440 in both themes with findings fixed. `npm run report:roles` regenerates `docs/reports/role-coverage.json`. A final `whats-new.json` entry announces Milestone 1: "Track 1 and Watch Gym Level 1 are ready. You can start studying."
- **D-39:** New interactions (`offside-line`, `pitch-explorer`, `tactics-board`, `tactics-timeline`, the Watch Gym pitch panel) register like every interaction: Zod props, lazy component, keyboard/text fallback, walker oracle that imports the pure model, one driver value exposed to the oracle, reduced-motion safe. New glyphs or legend words go through a decision record (ADR 0009 rule), reusing existing glyphs first.
- **D-40:** New glossary terms (for example `offside-position`, `second-last-defender`, `formation`, `wing-back`, `catenaccio`) go into `content/glossary.json` with sources, drafted by Haiku and checked by the verifier.

#### Decided autonomously
- [Layout] `content/tracks/t01-the-game/part-a/<lesson-id>/`, `content/tracks/t01-the-game/chapters.json`, `content/tracks/t04-watch-gym/part-a/one-question-clips/`, `content/watch-gym/level-1/`, `content/formations/`, `content/tactics-timeline/`, `src/interactions/{offside-line,pitch-explorer,tactics-board,tactics-timeline}/`, `src/watch-gym/` (player, panel, selector), `src/routes/{board,timeline,watch-gym}/`, `pipeline/clips/` — cheap to move before ship.
- [Tooling] No new runtime dependency expected; any new one passes the Phase 4 legitimacy gate with an exact pin.
- [Model routing] Opus: Tactics Board, offside demo, regulation fact checks; Sonnet: lessons, other components, tests, pipeline recipe; Haiku: glossary, quiz variants, link checks.
- [Process] Order: chapters.json + ADR 0022 → Watch Gym schema + fixtures (WG-04) → Watch Gym player + panel + routes on the published scene (WG-01..03) → Watch Gym intro lesson → Chapter 1 lessons + `pitch-explorer` + chapter-end → Chapter 2 → `offside-line` + Chapter 3 → Chapter 4 → formation library + Tactics Board + `/board` + Chapter 5 → timeline data + `tactics-timeline` + `/timeline` + Chapter 6 → `wyscout-clips` recipe (CI-tested) + learner data checkpoint + clip re-pointing → T0-06 human checkpoint (non-blocking) → Milestone 1 close-out.

### Claude's Discretion
- Exact lesson titles, step plans and wording within DESIGN.md voice rules and the playbook.
- Final concept grouping inside each chapter (D-03), keeping every concept covered once and lessons 5-12 minutes.
- Which Wyscout moments become clips and which question each asks, within D-28.
- Morph slot-matching details and the formation coordinates, within D-15/D-16.
- Layout of the Watch Gym list and player at 375 px.

### Deferred Ideas (OUT OF SCOPE)
- Watch Gym Levels 2-5 content and player features: watch card, pause-and-predict sequences, block timer, live watch notebook, "where to look" coaching overlay.
- Watch Gym fun layer: "spot it first" challenges, matching clips to concepts, the "my eye is improving" graph (data is recorded now). No prediction streaks (no-streak rule).
- Lessons for `watch-one-player`, `watch-one-unit`, `watch-one-phase`, `story-then-structure`, `watch-in-blocks` (Level 2+).
- Non-PL tracking clips (DFL) for off-ball questions; StatsBomb and Last Row local-only clips for the study build.
- `LOCAL_MEDIA_DIR` preview middleware with Range support, and persisted `FileSystemFileHandle` for local clips.
- YouTube embed beside a separate pitch panel (ADR 0008 keeps link-out only).
- Tactics Board drawing of runs and passing lanes, the Phase Animator, opponent-relative shapes.
- Audio recording for speak tasks (Speak-It Coach, Track 14).
- Chapter mastery checks with an "explain it back" task; weekly review from weak spots.
- FSRS cards from Watch Gym answers.
- Timeline beyond the entries the research covers; 3D views.

The approved UI contract `08-UI-SPEC.md` is also binding (screens, copy, glyphs, ADR 0023, one-primary rule, Inkworks V1-V7, copy-lint scope adds `src/watch-gym`).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| T1-01 | Laws of the Game taught visually, interactive offside demo, pinned to the current IFAB edition and date | Pattern 6 (offside verdict model, both modes), Pitfall 2 (`<Rule>` needs `effective_date`; only `src-ifab-laws-2026-27` has one), External facts (Law 11 unchanged in 2026/27, verified on the IFAB page), Pattern 11 (authored scenes have no home yet) |
| T1-02 | Explore pitch geometry and markings on the Pitch Standard | Pattern 7 (`pitch-explorer` reads `LAW1` in `src/pitch/geometry.ts`, not the landmarks file), Pitfall 6 |
| T1-03 | Positions and numbering with PL examples | Pattern 10 (season-pinned examples; Handbook Section M excerpts exist; the published Sané scene names real City players and positions) |
| T1-04 | Tactics Board v1: drag, morph, save and load | Pattern 8 (morph engine, generic clock, `boards` row without importing the scene schema into the progress schema), Pitfall 5 |
| T1-05 | Scrub a history-of-tactics timeline | Pattern 9 (timeline model, optional formation per entry, source confidence per entry), External facts (history sources) |
| T1-06 | Every Track 1 chapter ends with a WG mission, write/speak task and scout prompt | Pattern 3 (`chapters.json`, wrap storage, done marker), Pitfall 9 |
| WG-01 | 10-30 s clips (reconstruction or local file), one question each | Pattern 4 (schema), Pattern 5 (windowed clock, local video adapter, CSP already allows `blob:` media), Pitfall 7 (one published scene is 18.97 s long) |
| WG-02 | Answer on a schematic pitch panel, answer revealed | Pattern 5 (answer kinds mapped to `gradeTap`/cells; attempt mapping with no schema change) |
| WG-03 | One clip as a low-energy session | Pattern 12 (`sessionContent` gains a `clip` kind; `UnitKind` additive), Pitfall 8 |
| WG-04 | Data model supports Levels 2-5 without schema change | Pattern 4 (one schema, Level 1 limits as validator rules, 4 fixtures, attempt mapping) |
| T0-06 | PFSA question, learner-gated | Pattern 13 (non-blocking human checkpoint; existing ADR 0020 path; no new code) |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Stack locked (Vite 8.4.0, React 19.3.1, TypeScript 7.0.2, Tailwind 4.3.5, zod 4.6.7, Dexie 4.4.7, motion 14.14.0, zustand 5.1.0, Playwright 1.65.1, Vitest 5.1.2, Biome 2.6.9). Any change needs a decision record. **Phase 8 adds no dependency** (08-CONTEXT and 08-UI-SPEC both say so).
- Windows-first: npm scripts only, quote paths (the repo path has spaces), `eol=lf`, no `make`.
- **Agents never run python in any form.** The learner runs `npm run data` at a data checkpoint; pytest runs in the CI `pipeline` job.
- Sources free and legal, every claim traceable to the registry, contested topics show both sides, paraphrase and credit. Never fetch a source whose registry `automated_access` is `no` (PFSA). Never work around a 403 or a bot challenge. Never cite a gambling-promoting source (ADR 0019).
- Design: DESIGN.md strictly, no AI-slop, one accent fill per screen state, Inkworks rules (ADR 0012, 0021); skills `design-taste-frontend` and `frontend-design` for UI work.
- Model routing: Opus for the Tactics Board, the offside demo and regulation fact checks; Sonnet for lessons, most components, tests, the pipeline recipe; Haiku for glossary, quiz variants, link checks.
- Rolling release: never break a shipped chapter; E2E must pass before merging; keep two chapters ahead of the learner.
- Ports: 5173 never used by automation; 4173 study preview, 4174 walker, 4175/4176 review overrides.
- Security: no secrets, the repo is public (no learner name, no Vercel slugs), never commit screenshots, `test-results/`, `feedback/` or the git-ignored brief.
- GSD workflow: file edits go through a GSD command; the orchestrator commits (this agent did not commit).

## Summary

Phase 8 is mostly content, but **two infrastructure limits will fail it before the first new lesson ships**, and both were measured this session. (1) **Bundle headroom:** every lesson adds about 0.8 KB gzip to every lesson route and to `/`, because the lesson summaries, step headings, citations, source slice and glossary slice of all included lessons live in one shell-level virtual module (measured: the `ShellFooter` chunk holding `virtual:tnk-lessons` is 16.8 KB raw / 5.4 KB gzip for 3 shipped lessons; the lesson summary array alone is 1,069 B gzip). The tightest lesson route sits at 299.9 KB of 300 and `/` at 211.3 KB of 220 (07 deferred-items, 07-21). About 22 new lessons would add roughly 15-18 KB to every route. Budgets are never raised (ADR 0021), so **the first plan must make per-lesson shell cost O(1)** by moving per-lesson data into lazy per-lesson or per-track modules. (2) **CI time:** the required `build` job ran 12 min 10 s on the last `main` run with `workers: 1` and a 20-minute timeout; the walker runs 7 tests per lesson. Quadrupling the walked lessons will exceed 20 minutes. The walker needs parallel workers or shards behind a gate job that keeps the required check name `build` (ADR 0007).

The rest is spending existing seams, with a short list of mismatches between locked decisions and the code, each verified this session: only `src-ifab-laws-2026-27` has an `effective_date`, so a `<Rule>` citing `src-ifab-offside` fails `rule-dates`; there is no home for `authored` scenes (no lesson has ever used one, `dataRef` must point at a catalog file, and `shipDirs` allows only `wyscout` and `dfl`); D-11's "measurements from the pipeline landmarks" points at a converter-parity fixture, while the Law 1 values live in `LAW1` (`src/pitch/geometry.ts`); the playback store clamps to `[0, duration]` and has no window; the activities file and its route enum are Track-0-only; `UnitKind` and `lastUnit.kind` have no Watch Gym or chapter-end value; the one published scene is 18.97 s long and holds Manchester City events only; and the playbook requires every lesson's do step to use a real PL moment from published data, while only one PL scene is published. That last point means **the learner's data run should move to the start of the phase**, not the end (D-Process puts it near the end).

**Primary recommendation:** Split the phase into three shippable sub-phases (8: foundations + Watch Gym L1 + Chapters 1-2; 8.1: offside + Chapters 3-4; 8.2: formations, board, timeline, Chapters 5-6, close-out), each ending with a PR to `main` so the learner studies early chapters. Start 8 with a "budget and CI headroom" plan and a "gap-closing" plan before any lesson is written, and run the `wyscout-moments` recipe plus the learner data checkpoint in Wave 1, in parallel with the foundations.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Lessons, chapters, missions, formations, timeline (content) | Build / CI (schemas, validator rules, verifier records) | Browser (renders lazily) | Every fact is checked at build time; the runtime only renders |
| Which content a build includes | Build (`select.ts` `selectContent`, Vite plugin virtual modules) | — | Study and Vercel builds ship only `shipped`; walker build adds fixtures |
| Per-lesson metadata delivery | Build (lazy per-lesson or per-track virtual modules) | Shell (an O(1) index only) | Shell and lesson-route budgets (Pitfall 1) |
| Offside verdict, morph, timeline state, pitch-explorer readout | Browser (pure TS models) | Walker oracles import the same models | One driver value; tests and UI cannot disagree (D-39) |
| Watch Gym player (clip clock, local video, panel, grading) | Browser (lazy route chunk `src/watch-gym/`) | Dexie `attempts` kind `watch-gym` | No server; local file never leaves the browser |
| Saved boards, chapter-end done marker | Browser (Dexie `settings` rows, additive) | Export file (parity + round trip) | `DB_VERSION` stays 1 (D-17) |
| Wrap-up sentences and scout answers | Browser (Dexie `notes`) | Export file | D-21: no schema change |
| Low-energy picker | Browser (pure selector `sessionContent`) | Home reads ids only | Home has no zod and stays in the shell budget |
| New Wyscout clips | Pipeline (Python, learner-run, CI-tested) | `public/data/wyscout/<new version>/` + catalog | Agents never run python (D-28) |
| Edition pin | Registry entry (`src-ifab-laws-2026-27`) | One TS constant derived at build | D-07: a new edition is one change |

## Standard Stack

### Core
No new libraries. Everything is installed and pinned [VERIFIED: package.json read this session].

| Library | Version | Purpose in Phase 8 | Why Standard |
|---------|---------|--------------------|--------------|
| zod | 4.6.7 | Schemas: watch-gym, chapters, formations, timeline, `boards` and `chapterEnds` settings rows, interaction props | Existing validator and JSON Schema parity pattern |
| zustand | 5.1.0 | Scene clock store (extended with a window), morph and timeline clocks | Phase 3 playback store already uses `zustand/vanilla` [VERIFIED: src/scene/playback/store.ts line 5] |
| d3-interpolate / d3-ease | 3.0.2 / 3.0.2 | Morph interpolation and `--ease-morph` | Already dependencies |
| @base-ui/react | 1.9.0 | Slider, Select, Dialog, AlertDialog, Toast, RadioGroup, Switch, NumberField | Existing wrappers in `src/ui/` (08-UI-SPEC inventory) |
| dexie / dexie-react-hooks | 4.4.7 / 4.4.0 | `attempts` kind `watch-gym`; `settings` rows; `notes` | Phase 6 store |
| react-router | 8.5.3 | Lazy routes `/watch-gym`, `/watch-gym/:missionId`, `/watch-gym/own-clip`, `/board`, `/timeline`, wrap route | Pattern of `src/routes.ts` |
| Native `<video>`, `URL.createObjectURL`, `<input type="file">`, Blob download | browser | Local clip playback, board export/import | No library needed; CSP already has `media-src 'self' blob:` [VERIFIED: vercel.json read via node this session] |
| Python pipeline (kloppy 3.19.1 etc.) | pinned in `pipeline/uv.lock` | New `wyscout-moments` recipe | Learner-run; CI `pipeline` job runs pytest |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Own morph on the scene clock | `motion` layout animation | Morph must be `state = f(m)` and scrubbable (CLAUDE.md decision 1); motion tweens are not scrubbable |
| `@dnd-kit` for board drag | `useDraggableEntity` | dnd-kit is DOM-list oriented; the pitch drag is SVG with an inverse transform (ADR 0009) |
| A Dexie table for boards | `settings` row `boards` | A table needs `version(2)` and an export bump; D-17 forbids |
| `public/data/authored/**` dataset for authored scenes | `content/scenes/*.json` + lazy virtual module (Pattern 11) | A new public dataset dir breaks `deny-manifest.json` `shipDirs` and `check-immutable` versioning, and is not a pipeline output |
| Raising `timeout-minutes` only | Walker sharding with a `build` gate job | Timeout alone grows feedback time linearly with lessons; shards keep CI under 20 min |

**Installation:** none. **Version verification:** `node --version` v24.21.0, `npm --version` 11.19.0, `npx playwright --version` 1.65.1, `uv --version` 0.12.5 (learner-run only), `node scripts/validate-content.ts` gives "6 lessons checked, no problems." (baseline, this session).

## Package Legitimacy Audit

No external package is installed in this phase, so the gate has nothing to check. If a plan later adds one, it runs `gsd_run query package-legitimacy check --ecosystem npm <pkg>` and `npm view <pkg> scripts.postinstall`, and installs with `--save-exact`.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| (none) | — | — | — | — | — | No install |

**Packages removed due to SLOP verdict:** none. **Packages flagged as suspicious [SUS]:** none.

## Architecture Patterns

### System Architecture Diagram

```
 research/*.json (concept map, registry, findings)        learner (data checkpoint, once)
        |                                                    npm run data --> pipeline (python, uv)
        v                                                        reads pipeline/clips/moments.json
 content authors (Sonnet/Haiku)          separate verifier (Opus)    |  writes immutable
   lessons (MDX+spec)                     verification.json per        v  public/data/wyscout/v2-<hash>/
   chapters.json (wrap blocks)            lesson / mission /         scenes + manifest + catalog entry
   watch-gym/level-1/*.json               chapters / timeline                 |
   formations.json, timeline.json                |                            |
   content/scenes/*.json (authored)              v                            v
        |                         scripts/validate-content.ts  <--- public/data/catalog.json (scene ids, hashes)
        |                           rules: chapters, chapter-end, watch-gym-*, formations, timeline,
        |                           rule-dates, source-suitable, *-verified, bare-number ...
        v
 Vite plugin (build time, selectContent by status)
   virtual:tnk-lessons     (shell: O(1) index only after Pitfall 1 fix)
   virtual:tnk-lesson-spec/<id>, per-lesson meta module (lazy)
   virtual:tnk-track1      (lazy: chapters, activities)       virtual:tnk-watch-gym (lazy: missions)
   virtual:tnk-formations / tnk-timeline (lazy)                virtual:tnk-scene/<id> (lazy authored scenes)
        |
        v
 routes (lazy)                                             browser
   /tracks/t01-the-game/part-a  -> chapter sections -> wrap row -> /.../chapters/<id>/wrap
   /learn/:id  -> LessonFrame -> InteractionSlot -> registry
        pitch-explorer | offside-line | tactics-board | tactics-timeline | scene-playback ...
   /watch-gym -> list (played = any watch-gym attempt)   /watch-gym/:id -> WatchGymPlayer
        MissionCard -> ClipStage {reconstruction adapter | local <video> adapter}
                    -> PitchPanel {tap-point | pick-zone | pick-player} -> grade -> RevealPanel
   /session  -> sessionContent(due | clip | lesson | early)   /board, /timeline (tool pages)
        |
        v
 Dexie "tnk" v1: attempts(kind watch-gym) | settings(boards, chapterEnds, lastUnit) | notes | studyDays
        -> export JSON (additive keys, parity, round trip); never FSRS cards from Watch Gym or wrap-ups
```

### Recommended Project Structure
```
content/
├── tracks/t01-the-game/chapters.json            # NEW (D-02)
├── tracks/t01-the-game/activities.json          # NEW: /board, /timeline rows
├── tracks/t01-the-game/part-a/<lesson-id>/      # about 21 lessons
├── tracks/t04-watch-gym/part-a/one-question-clips/
├── tracks/t04-watch-gym/activities.json         # NEW: /watch-gym row
├── watch-gym/level-1/<mission-id>.json + <mission-id>.verification.json (or a folder per mission)
├── _fixtures/watch-gym/{l2-sequence,l3-condensed,l4-half,l5-full}.json   # WG-04 (no lesson.json, so discovery ignores them)
├── formations/formations.json (+ verification.json)
├── tactics-timeline/timeline.json (+ verification.json)
├── scenes/<authored-scene-id>.json              # NEW home for authored scenes (Pattern 11)
schemas/{watch-gym,chapters,formations,timeline}.schema.json  # + Zod mirrors in src/schemas/
src/interactions/{pitch-explorer,offside-line,tactics-board,tactics-timeline}/{model.ts,*.tsx,model.test.ts}
src/watch-gym/{WatchGymPlayer,MissionCard,ClipStage,PitchPanel,RevealPanel,LocalClipPicker}.tsx, grade.ts, select.ts
src/routes/{watch-gym,board,timeline}/, src/routes/tracks/{ChapterSection,WrapRow,WrapPage}.tsx
src/pitch/glyphs/{lawRegistry.ts,boardRegistry.ts}, sizeRegistry.ts (+ dimension)
tests/oracles/{pitch-explorer,offside-line,tactics-board,tactics-timeline}.ts
tests/walker/{watch-gym,wrap,board,timeline,chapters}.spec.ts, profiles/{wg-*,boards-20,chapter1-done,low-energy-clip}.json
pipeline/clips/moments.json, pipeline/src/klopp_pipeline/recipes/wyscout_moments.py, pipeline/tests/test_recipe_wyscout_moments.py
docs/decisions/{0022-two-meanings-of-chapter,0023-law-board-and-measure-glyphs,0024-authored-scenes-home,0025-walker-ci-shards,0026-shell-o1-lesson-index}.md
```

### Pattern 1: Shell and lesson-route headroom first (blocks everything)

**Measured this session** (study build `npx vite build --outDir <scratch>`): the chunk that carries `virtual:tnk-lessons` is `ShellFooter-*.js`, 16,811 B raw / 5,423 B gzip, holding the summary array of 3 lessons (3,646 B raw / 1,069 B gzip), step headings for every lesson (about 1,555 B raw), the sources slice (2,691 B raw / 1,117 B gzip), citations, concept summaries, the glossary slice and What's new [VERIFIED: measured in scratch build]. `tests/walker/perf.ts` sums the gzip size of every `.js` file a page loaded [VERIFIED: tests/walker/perf.ts line 3 comment], so this chunk counts against both `/` and every lesson route.

Budgets [VERIFIED: tests/walker/perf-budget.json lines 2-5]: `"shellEntryKbGzip": 220`, `"lessonRouteKbGzip": 300`, `"mdxChunkKbGzip": 20`, `"interactionChunkKbGzip": 60`. State at the end of Phase 7: `how-the-app-works` route 299.9 KB, other lesson routes 297.8-298.6 KB, `/` 211.3 KB [CITED: 07 deferred-items.md, 07-21 item 8]. Phase 7 already saw "The loop lesson adds about 0.8 KB to every lesson route" [CITED: 07 deferred-items.md, 07-19 re-run].

**What to do (first plan of the phase):**
1. Keep in the shell only what home and the app bar need, per lesson: `id`, `track`, `chapter`, `order`, `title`, `effort`, `durationMin`, `prerequisites`, `shipped` (an index, a few dozen bytes per lesson).
2. Move step headings, citations, the sources slice, concept summaries and the glossary slice into lazy modules loaded by the route that needs them: per lesson (`virtual:tnk-lesson-meta/<id>`, next to the existing `virtual:tnk-lesson-spec/<id>` split from 07-19) and per track for browse pages.
3. Add a measurement test: build the fixtures build with N synthetic shipped lessons (for example 25, generated in a temp dir) and assert the shell and the tightest lesson route grow by less than about 50 B gzip per lesson. This proves O(1) before content lands.
4. Record it as an ADR (budgets unchanged).

### Pattern 2: CI walker scaling (blocks the first chapter ship)

[VERIFIED: .github/workflows/ci.yml lines 69-84] the `build` job runs `npx vite build`, `node scripts/check-bundle.ts`, `node scripts/content/build-fixtures.ts`, `npx playwright test -c playwright.walker.config.ts` with `timeout-minutes: 20`. [VERIFIED: playwright.walker.config.ts line 15] `workers: ci ? 1 : undefined`. The last `main` run's `build` job took 12 min 10 s (09:05:51 to 09:18:01) [VERIFIED: `gh run view 46387352753`]. The walker runs per lesson: perf, pointer, reduced-motion, keyboard at 3 widths, deep link (7 tests) [VERIFIED: tests/walker/walker.spec.ts lines 126-174].

**Recommendation:** a matrix job `walker` with `--shard=i/4` (Playwright's built-in sharding) after one shared build artifact, and keep a job named `build` that `needs: [walker]` and fails unless every shard passed, so the six required check names stay as ADR 0007 lists them. Alternative with no topology change: `workers: 2` in CI (the container has 2+ vCPUs on hosted runners [ASSUMED]) and `timeout-minutes: 40`. Either way record an ADR; this is CI time, not a performance budget.

### Pattern 3: Chapters, wrap-up storage and the part page

`chapters.json` (D-02) sketch:
```ts
// src/schemas/chapters.ts (sketch; limits from 08-UI-SPEC typography rules)
const chapterEnd = z.strictObject({
  missionId: kebabId,                       // not frozen (D-29); validator: mission exists and shares a chapter concept
  task: z.strictObject({ prompt: text(200) }),            // ≤25 words (validator)
  scout: z.strictObject({
    prompt: text(240),                                    // ≤30 words (validator)
    modelAnswer: z.array(z.strictObject({ text: text(200), sources: idList.min(1) })).min(2).max(3),
  }),
});
export const chaptersSchema = z.strictObject({
  schemaVersion: z.literal(1),
  track: z.literal("t01-the-game"),
  chapters: z.array(z.strictObject({
    id: kebabId, title: text(32), lessons: idList.min(1), end: chapterEnd,
  })).min(1).max(12),
});
```
Rules: every listed lesson exists and is in this track; every Track 1 concept appears in exactly one shipped lesson's `concepts` (UI-SPEC terminal copy "Track 1 concept … is in no shipped lesson, or in two."); each chapter end names a mission, a task and a scout prompt with sources; chapter ids never equal a lesson id; chapter ids freeze in a `chapters` section of `content/frozen.lock.json` (extend `freeze.ts` and `check-frozen.ts`, as 07-20 did for `placement` and `roleCards`). A shipped chapter is one whose every lesson is shipped (derive it; do not store a second status).

**Verification:** the scout model answers are claims (D-22). Add a content-hash kind `chapters` to `scripts/lib/content/contentHash.ts` (today `ContentKind = "placement" | "role-cards" | "pfsa"`, line 13) and a `--record chapters` path in `verify-content.ts`, plus a `chapters-verified` rule like `placement-verified`. Because a chapter's model answers are written per chapter, the record must cover only shipped chapters' answers, or hash per chapter (recommend: one record per chapter keyed `chapters/<chapterId>`).

**Wrap-up storage (D-21, D-23), no Dexie schema change:**
- Notes: `notes` is indexed `"++id, lessonId"` [VERIFIED: src/progress/db.ts line 23] and `noteRowSchema` has `lessonId: id.optional()`, `stepId: id.optional()`, `text` up to 2000 [VERIFIED: src/progress/schema.ts lines 283-289]. Write one row per part with `lessonId: "wrap:<chapterId>"` and `stepId: "explain"` or `"scout"`, upserted by `(lessonId, stepId)`. `id` is `z.string().min(1).max(120)` with no pattern [VERIFIED: src/progress/schema.ts line 30], so the colon is legal; check `schemas/progress-export.schema.json` uses the same unpatterned id before relying on it [ASSUMED].
- Done marker: add an additive settings row `chapterEnds: { version: 1, done: Record<chapterId, instant> }` to `settingRowSchema` (union at lines 126-137) and to the export JSON Schema, with parity and round-trip tests, as Phase 7 did for `placement` and `goals`. `no-streak.test.ts` collects keys, so avoid words like `consecutive`.
- Study unit: `recordStudyUnit` takes a `UnitKind`; `export type UnitKind = "lesson-screen" | "review" | "short-session" | "placement";` [VERIFIED: src/progress/studyDays.ts line 10] and `lastUnitValue.kind` is `z.enum(["lesson-screen", "review", "short-session", "placement"])` [VERIFIED: src/progress/schema.ts line 55]. Add `"watch-gym"` and `"chapter-end"` additively (Zod, JSON Schema, parity) and check every consumer of `lastUnit.kind` (home next action) has a fallback for the new values.

**Part page:** `ChapterPage.tsx` renders one part's lessons [VERIFIED: src/routes/tracks/ChapterPage.tsx lines 1-73 read via grep]. Add chapter sections only when the track has a chapters module; the chapters data goes in a lazy module imported by `ChapterPage` and `WrapPage`, never in the shell.

**Activities:** the activities file and rule are Track-0-only: `const FILE = "content/tracks/t00-start-here/activities.json";` [VERIFIED: scripts/lib/content/rules/activities.ts line 12] and the route enum is `"route": { "enum": ["/start/placement", "/goals", "/roles"] }` [VERIFIED: schemas/activities.schema.json line 25]. Generalise to `content/tracks/<track>/activities.json`, extend the route enum additively with `/board`, `/timeline`, `/watch-gym`, and pick real concept ids for each (the field is required): for example `back-four-formations` for the board, `first-laws-and-passing-game` for the timeline, `one-question-clips` for Watch Gym.

### Pattern 4: Watch Gym schema (WG-04)

One discriminated schema; Level 1 limits are validator rules. Sketch:
```ts
// src/schemas/watchGym.ts (sketch)
const window = z.tuple([seconds, seconds]);                       // validator: from < to, inside the scene
const reconstruction = z.strictObject({ dataset: kebabId, version: versionTag, scene: kebabId, window });
const answer = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("tap-point"), x: pitchX, y: pitchY, tolerance: toleranceMetres }),
  z.strictObject({ kind: z.literal("pick-player"), entity: kebabId, at: seconds }),           // frozen frame time
  z.strictObject({ kind: z.literal("pick-zone"), cells: z.array(cellId).min(1).max(24), zoneName: text(40),
                   attack: attackDirection }),
  z.strictObject({ kind: z.literal("choice"), options: z.array(option).min(2).max(4), answer: kebabId }),
]);
const question = z.strictObject({
  id: kebabId, prompt: text(160), askAt: z.union([z.literal("before"), seconds]),
  answer, revealText: text(300), sources: idList.min(1),
});
export const missionSchema = z.strictObject({
  schemaVersion: z.literal(1), id: kebabId, level: z.number().int().min(1).max(5),
  format: z.enum(["clip", "sequence", "condensed", "half", "full"]),
  title: text(60), concepts: idList.min(1), chapterId: kebabId.optional(),
  status: z.enum(LESSON_STATUSES), author: text(120),
  media: z.strictObject({ reconstruction: reconstruction.optional(),
                          local: z.strictObject({ match: text(80), date: isoDate, minute: z.number().int().min(0).max(130) }).optional() }),
  fallback: reconstruction,                                   // required (ADR 0008)
  dataset: kebabId, league: text(60),
  mission: z.array(text(80)).min(1).max(3),
  questions: z.array(question).min(1).max(30),
  blocks: z.array(z.strictObject({ start: seconds, end: seconds, focus: text(80) })).max(12).optional(),
  noteTemplate: z.array(text(120)).max(12).optional(),
  credits: text(400),
});
```
- `pick-zone` "cell ids": use the tap-pitch grid. `cells.ts` names 6 columns × 4 rows from the attacking team's frame (`CELL_COLUMNS` lines 14-21, `CELL_ROWS` line 24, `Cell { col, row }` line 30) [VERIFIED: src/interactions/tap-pitch/cells.ts read]. Encode a cell id as `c<col>-r<row>` and let the answer be a **set** of cells with one `zoneName` ("left wing"). "Which flank?" is then one row across all six columns: `cells: ["c0-r0","c1-r0",…,"c5-r0"]`. The learner taps one cell; correct when it is in the set. Reveal: "The answer is the {zoneName}." This keeps D-24's "cell ids" wording and reuses `cellOf`, `cellPolygon`, `cellName`.
- Level 1 validator rules (UI-SPEC terminal copy exists): exactly one question, `askAt: "before"`, window length 10-30 s, `format: "clip"`, answer kind in `tap-point | pick-zone | pick-player` (UI-SPEC "Decided"), question ≤20 words, each mission item ≤10 words and 1-3 items, reveal ≤40 words, title ≤60 characters; scene exists in `public/data/catalog.json`; window inside the scene's duration; `fallback` present; dataset in the shippable set (`wyscout`, `dfl`); sources exist and pass `source-suitable`; league wording never says Premier League for non-PL data (ADR 0008).
- Fixtures (D-25): four files in `content/_fixtures/watch-gym/` validated in a Vitest test against the same schema. Discovery only treats folders with `lesson.json` as lessons [VERIFIED: scripts/lib/content/discover.ts lines 39-43], so these files are invisible to the lesson walker; the Watch Gym loader must exclude `_fixtures` from study and Vercel builds explicitly (fixture-leak rule).
- Verification: content-hash kind `watch-gym` per mission; `--record watch-gym/<id>`; `watch-gym-verified` rule; Opus not required unless a mission quotes a Law (recommend Opus for all missions anyway: few, and the answers are hard facts about event data).

**Attempt mapping with no progress-schema change (D-25, D-33).** The kind is [VERIFIED: src/progress/schema.ts lines 264-273]:
```ts
z.strictObject({
  ...attemptShared,
  kind: z.literal("watch-gym"),
  lessonId: id.optional(),
  payload: z.strictObject({
    clipId: id,
    tap: point.optional(),
    errorM: z.number().min(0).optional(),
  }),
}),
```
and `attemptShared` carries `itemId`, `correct`, `ms`, `choiceId`, `skills`, `at` (lines 211-224). Map: `payload.clipId` = mission id; `itemId` = question id (Level 3 has two); `tap-point` → `payload.tap` + `payload.errorM`; `pick-zone` → `choiceId` = cell id; `pick-player` → `choiceId` = entity id; `choice` → `choiceId`; "Show the answer" → `correct: false` with **no** `payload.tap` and **no** `choiceId` (a graded check always has one of them, so "shown" is derivable); own clip → `clipId: "own-clip"` (reserve the id; validator refuses a mission with that id), `correct: false`, no `errorM` (UI-SPEC). A unit test asserts every fixture question's answer kind round-trips through this mapping with `attemptRowSchema.parse`. That is the WG-04 proof on the storage side.

### Pattern 5: Watch Gym player

- **Windowed clock.** `createPlaybackStore` clamps `t` to `[0, duration]` (`clamp(t, 0, duration)`, store.ts line 73) and `duration` comes from `sceneDuration(s)` (line 62) [VERIFIED: src/scene/playback/store.ts grep this session]. Add an optional `window: { from, to }` to the store factory: `t` clamps to the window, keyframes filter to it, `ended` at `to`, Replay to `from`, the scrubber spans the window. Unit tests: play stops at `to`; step never leaves the window; reduced-motion stepped mode holds only window keyframes.
- **Generic clock.** The morph and the timeline also need the clock (D-15, D-18) but have no Scene. Factor a `createClock({ duration, keyframes, speeds })` core out of `createPlaybackStore` and keep `createPlaybackStore(scene)` as a thin wrapper, so existing tests stay green and `PlaybackBar` works for all three.
- **Two adapters, one interface** `{ currentTime, seek, play, pause, duration }` (D-30): the reconstruction adapter wraps the store; the local adapter wraps a `<video>` element (`controls` off, `playbackRate` for 1/4 and 1/2, `currentTime` for scrub, `requestAnimationFrame` or `timeupdate` for the readout). Revoke the object URL on unmount or file change. CSP already allows it: `media-src 'self' blob:` [VERIFIED: vercel.json CSP read via node this session].
- **Panel.** `tap-point` reuses `gradeTap` / `toleranceOf` / `describeGap`; `pick-zone` reuses `cellOf` and the cell look; text versions reuse `TapPitchFallback` cells and `QuizOption` radio lists [VERIFIED: exports listed from src/interactions/tap-pitch/grade.ts and cells.ts]. `gradeTap` takes a `TapPitchItem` [VERIFIED: grade.ts line 176], so write a small adapter `missionAnswerToTapItem()` instead of a second grader.
- **pick-player frozen frame:** the published scene's frames hold 2-3 positions each (the actor, the ball, the previous actor) [VERIFIED: frames of scene-wyscout-2499754-sane-goal read with node]. A "frozen frame at the question moment" therefore shows one or two discs. For `pick-player`, draw each team-A entity at its **last event location at or before `at`** (a derived frame), labelled "Positions at their last touch", or restrict `pick-player` questions to "who played this pass" moments where the candidates are the event actors. The validator must check the answer entity exists in the scene.
- **Routes and data:** a lazy module `virtual:tnk-watch-gym` (missions in curriculum order, shipped only) imported by `/watch-gym/**`, `/session` and the wrap page. Home needs only "is there any shipped mission, and which is next": pass mission ids in order (tiny) through the shell index, not mission bodies.
- **Played state:** any `attempts` row with `kind: "watch-gym"` and that `payload.clipId` (`attempts` indexes `kind`) [VERIFIED: src/progress/db.ts line 21].

### Pattern 6: `offside-line` verdict model (T1-01)

Law 11 facts available as registry excerpts on `src-ifab-offside`: `not-an-offence`, `position-definition`, `level-is-onside`, `hands-arms-ignored`, `active-play`, `first-contact`, `gaining-advantage`, `deliberate-play`, `no-offence-restarts`, `indirect-free-kick` [VERIFIED: node query of research/SOURCE_REGISTRY.json; entry text read at research/laws-of-the-game/sources.json lines 538-575]. Model in integer decimetres to avoid float drift (0.1 m snap):
```ts
// src/interactions/offside-line/model.ts (sketch, values from Law 11 and 08-UI-SPEC)
export const HALFWAY_DM = 525;                     // 52.5 m
export type Restart = "open-play" | "throw-in" | "goal-kick" | "corner-kick";
export function offsideLineDm(ballDm: number, opponentsDm: readonly number[]): number {
  const sorted = [...opponentsDm].sort((a, b) => b - a);   // nearest their goal line first
  const secondLast = sorted[1] ?? sorted[0] ?? 0;
  return Math.max(secondLast, ballDm);                     // ball nearer the goal line sets the line
}
export function verdict(attackerDm: number, ballDm: number, opponentsDm: readonly number[]) {
  if (attackerDm <= HALFWAY_DM) return "own-half";         // "excluding the halfway line": on it counts as own half
  if (attackerDm <= ballDm) return "not-ahead-of-ball";
  const line = offsideLineDm(ballDm, opponentsDm);
  if (attackerDm === line) return "level";
  if (attackerDm < line) return "short";
  return "offside-position";
}
export const NO_OFFENCE_RESTARTS: readonly Restart[] = ["throw-in", "goal-kick", "corner-kick"];
```
Tests at each honest threshold: halfway 52.5 m, `ballX`, line ±0.1 m, level, a goalkeeper off his line (second-last becomes an outfield player or the keeper), restarts. The readout strings are the UI-SPEC copy ("Not ahead of the ball: onside", because `copy-lint` bans "behind" in `src/interactions`). Offence mode needs five authored variants (Pattern 11) built from the same model; the verdict appears once `t` passes the variant's decisive event.

### Pattern 7: `pitch-explorer` reads `LAW1`, not the landmarks fixture

D-11 says measurements come "from the pipeline landmarks". The landmarks file is a provider-coordinate parity fixture (`kloppyVersion`, `generatedBy`, `cases` of provider points such as `"centre spot"` → `[52.5, 34]`) [VERIFIED: node read of src/pitch/fixtures/landmarks.json keys]. It does not hold Law 1 marking measurements. The single source of Law 1 values is [VERIFIED: src/pitch/geometry.ts lines 20-31]:
```ts
export const LAW1 = {
  goalWidth: 7.32,
  goalAreaDepth: 5.5,
  goalAreaWidth: 18.32,
  penaltyAreaDepth: 16.5,
  penaltyAreaWidth: 40.32,
  penaltyMarkDistance: 11,
  centreCircleRadius: 9.15,
  penaltyArcRadius: 9.15,
  cornerArcRadius: 1,
  goalDrawDepth: 2,
} as const;
```
with registry excerpt ids in its header comment (`law1-goal-size`, `law1-goal-area`, `law1-penalty-area`, `law1-penalty-mark`, `law1-centre-circle`, `law1-penalty-arc`, `law1-corner-area`). `goalDrawDepth` is a drawing convention, not a Law value, and must never appear in the readout. Goal height (2.44 m) is not in `LAW1`; add it with its excerpt if the `goal` marking shows a height. Read the explorer readout from `LAW1`, and add a unit test that each value equals its registry excerpt's figure (playbook §5.1). The landmarks `--check` in CI still protects the coordinate converters, which the explorer's pitch drawing relies on. Record this reading of D-11 in the plan.

### Pattern 8: Tactics Board morph and saved boards (T1-04)

- **Slot matching:** each formation slot carries a position id (`gk`, `rcb`, `cb`, `lcb`, `rb`, `lb`, `rwb`, `lwb`, `dm`, `rcm`, `cm`, `lcm`, `am`, `rw`, `lw`, `cf`, …). Match A to B by position id first, then by nearest remaining slot within the same line family (defence, midfield, attack), then globally by minimum total distance (with 11 slots, a small Hungarian or greedy-with-swap is enough; pure, tested). Never by shirt number (D-15).
- **Line stagger:** UI-SPEC gives the windows: with K lines, line k runs over `m` from `k·s` to `k·s + (1 − (K − 1)·s)`, `s = 60 / 640` (`--stagger-line` ÷ `--duration-morph`), per-player `--ease-morph`. Implement `positionAt(m, slotA, slotB, lineIndex, K)` as a pure function; the oracle samples `m = 0, 0.5, 1`.
- **Saved boards without the scene schema in the progress schema:** `src/progress/schema.ts` says it "defines its own small helpers instead of importing src/schemas/contracts.ts, which pulls in the scene schema and would reach the shell chunk" [VERIFIED: src/progress/schema.ts lines 7-8]. So the `boards` settings value must not import `sceneSchema`. Store `{ version: 1, items: [{ id, name ≤40, savedAt, scene: <bounded JSON> }] ≤20 }` with the scene as a size-capped opaque object in the progress schema, and parse it with `sceneSchema` (kind `board`) in the lazy board chunk on load, on import and in a unit test. Mirror in `schemas/progress-export.schema.json` with parity and round-trip tests.
- **Board file import:** check `file.size` (for example ≤256 KB) before `file.text()`, `JSON.parse` in try/catch, `sceneSchema.safeParse`, require `kind === "board"`, then load. The board on screen stays unchanged on any failure (UI-SPEC copy).
- **Formation library validator:** 11 slots, exactly one `gk`, every slot inside 0..105 × 0..68, outfield line counts equal the notation digits and sum to 10 (WM "3-2-2-3"). Add a sweeper shape for catenaccio (for example `1-3-3-3` or `5-3-2` with a `sw` slot) because the timeline needs it; this is within D-16's "at least" list.

### Pattern 9: Timeline model (T1-05)

- `timeline.json` entries: `year`, `title ≤48 chars`, `text ≤40 words`, `formation?` (optional: Law entries such as 1925, 1990, 1992 do not change the shape; the XI holds the latest entry that has a formation), `team?`, `coach?`, `law?: "offside-1925" | "offside-1990" | "back-pass-1992"`, `sources` (min 1), `contested?: { sides: [{ text, sources }, { text, sources }] }`, `confidence?: "low"` for single-secondary-source entries.
- Pure `stateAt(year)`: latest shape entry ≤ year; morph window `[Y − 1, Y]` before each shape entry (UI-SPEC "Decided"); offside counting rule: 3 opponents before 1925, 2 from 1925, level onside from 1990; back-pass chip from 1992. Tests at 1863, 1924, 1925, 1989, 1990, 1992 and the last entry.
- Sources: `src-ifab-history-offside-law` (`offside-1925-three-to-two`, `offside-1990-level-is-onside`) and `src-ifab-history-back-pass-law` (`backpass-1992-introduced`) exist [VERIFIED: node query of the registry this session]. Both have `automated_access: unknown` ("site terms not checked"), so the verifier may fetch but should note it.
- Verification: content-hash kind `timeline` and a record (the entries are history claims used by Chapter 6 lessons).

### Pattern 10: Positions and numbering content

`src-pl-handbook-2026-27` carries the Section M excerpts `m1-different-number-each`, `m2-in-season-joiners`, `m3-start-at-one-consecutive`, `m4-keep-number-all-season`, `m5-number-reallocation`, `m7-number-on-back`, `m8-number-on-shorts`, `m10-goalkeeper-kit` [VERIFIED: registry node query]. It has no `effective_date`, so these are `<Fact>`, not `<Rule>` (playbook §3.3). The published Sané scene names real City players with Wyscout labels (Mangala, Danilo, Stones, Walker, De Bruyne, Sané, Mendy) [VERIFIED: scene file read], a usable PL do-step for positions (one season, 2017/18, credited). Any "in 2025/26" example needs its own source (D-12).

### Pattern 11: A home for authored scenes (D-06, offence mode)

No lesson uses an authored scene today: the only `"authored"` scene JSON files are `src/scene/fixtures/authored.json` and a dev-directions scene [VERIFIED: grep of content, public/data and src]. Lesson props reference scenes by `dataRef`, `/^[a-z0-9-]+\/v\d+-[a-z0-9]+\/[A-Za-z0-9._-]+$/` [VERIFIED: src/schemas/lesson.ts line 61], resolved through `public/data/catalog.json`, and `deploy/deny-manifest.json` lists `"shipDirs": ["public/data/wyscout/**", "public/data/dfl/**"]` [VERIFIED: deny-manifest read via cat]. Recommend: authored scenes live in `content/scenes/<id>.json` (Scene kind `authored`, `source.type: "authored"`, `sourceIds` pointing at Law excerpts, `shippable: true`), each emitted as its own lazy module `virtual:tnk-scene/<id>`, referenced by an additive prop form (for example `scene: "authored:<id>"` accepted by a widened `sceneRef` union in the interaction schemas and `<Visual scene>`). Validator: scene parses with `sceneSchema`, kind is `authored`, it is cited by a shipped lesson only if the lesson shows "Illustration, not match data." (UI-SPEC E15). For the offside offence variants, generating the five scenes in TS from the verdict model (`variants.ts`, validated by `sceneSchema` in a unit test) is simpler and avoids content files. ADR needed (call it 0024).

### Pattern 12: Low-energy clip (WG-03)

[VERIFIED: src/progress/session.ts lines 30-35]:
```ts
export type SessionKind = "due" | "lesson" | "early";

export type SessionContent =
  | { kind: "due"; ids: string[] }
  | { kind: "lesson"; lessonId: string }
  | { kind: "early"; ids: string[] };
```
Add `{ kind: "clip"; missionId: string }` and an input `nextClip: string | null` (the next unplayed mission in order, else the least recently played). Order: due → clip → low-effort lesson → early (D-36). Tests: no due + a clip → clip; no due + no shipped mission → lesson (Phase 6 order unchanged, UI-SPEC E14 empty); due present → due. Home computes `nextClip` from the shell mission index plus the latest `watch-gym` attempt per clip; keep it hand-read like `homeSnapshot.ts` (no zod on home). A clip in a session counts `recordStudyUnit("short-session", …)` (sets `lowEnergy`); a clip from the list counts `"watch-gym"` (new kind), except from "One clip, about 2 min", which counts `"short-session"`.

### Pattern 13: T0-06 (no new code)

ADR 0020 built the path: `content/pfsa/pfsa.json` with its own status, `pfsa-verified` requiring `read: "manual-check"`, the content-leak gate on draft course names, and the freeze section [CITED: docs/decisions/0020-pfsa-list-own-unit.md]. The plan is one `checkpoint:human-verify` task: (1) the learner opens the page in a browser and confirms the names; (2) a fresh Opus verifier runs `verify-content.ts --record pfsa --manual-check src-pfsa-course-list`; (3) flip to `shipped`; (4) `npm run content:freeze`; (5) rebuild and confirm `/goals` and the placement map show the question. Non-blocking: no other plan depends on it. Agents never fetch the page.

### Pattern 14: `wyscout-moments` recipe (D-28), moved early

- Generalise D-28's `wyscout-clips` to "moments", so the same run supplies Watch Gym clips **and** lesson do-steps (restarts, a corner, a throw-in, a penalty, a goal; playbook §2.6 requires a real PL moment in each lesson's do step, and only one PL scene is published).
- Moments file `pipeline/clips/moments.json`: `{ id, matchId, anchorEventId, before_s, after_s, label, purpose: "watch-gym" | "lesson" }`. Picking ids needs the raw events, which agents can only read with Node (python is banned). Option A (recommended): anchor by facts a person can check (`home`, `away`, `date`, `period`, `minute`, `kind: "goal" | "corner" | "throw-in" | "penalty" | "free-kick"`), and let the recipe resolve the event id during the learner's run, failing loudly on zero or two matches. Option B: a Node helper that streams the cached `events.zip` with `node:zlib` to list candidate ids (read-only, no python).
- The existing recipe keeps one team's passes and shots and stops at the first opponent event [VERIFIED: pipeline/src/klopp_pipeline/recipes/wyscout_goal.py docstring lines 1-12]. The Scene event union has `pass | carry | run | shot | pressure` and no restart subtype [VERIFIED: src/scene/schema.ts lines 73-89]. So "Which restart was this?" cannot be read from the scene: state the restart in the mission prompt or reveal text with its Wyscout event as the cited fact, or add an optional `restart` field to pass events (Scene v1 additive change touching `schemas/scene.schema.json`, the Zod mirror, the pydantic model and the parity test). Recommend the first (no Scene change in Phase 8).
- Tests use `pipeline/tests/synthetic.py` (the Wyscout recipe tests already run "on synthetic Wyscout-shaped data (no provider records, no network)" [VERIFIED: pipeline/tests/test_recipe_wyscout.py line 1]); no fixture recording is needed, so no python is run by agents.
- Output: a new immutable version directory under `public/data/wyscout/`, catalog entry, manifest with hashes and credit; `check-immutable` guards version dirs; data limits `dataFileBytes` 1,048,576 and `dataTotalBytes` 5,242,880 (deny-manifest `limits`) [VERIFIED: deploy/deny-manifest.json read via cat]; 12-20 scenes at about 9 KB each fit.

### Anti-Patterns to Avoid
- Adding per-lesson data to `virtual:tnk-lessons` (shell) — every lesson then taxes every route.
- Importing `sceneSchema` (or `src/schemas/contracts.ts`) into `src/progress/schema.ts` — it lands on every lesson route.
- A `<Rule>` citing any source except `src-ifab-laws-2026-27` (the only entry with an `effective_date`).
- Free-text football claims in props, reveal text, mission `revealText`, scout model answers or timeline text without a verifier record.
- Off-ball questions on event data ("where was the left-back?") — events do not hold it (D-28).
- Treating `askAt: "before"` + a 10-30 s window as schema rules — they are Level 1 validator rules (D-24).
- Storing derived state ("played", "chapter shipped"): derive from attempts and lesson statuses.
- Exact-line questions near a marking on event data (Pitfall 7).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Tap grading, tolerance, gap text | New grader for the panel | `gradeTap`, `toleranceOf`, `describeGap`, `cellOf`, `cellName` (tap-pitch) | Same metres, same copy, already tested |
| Pitch drag, keyboard nudge | New pointer code | `useDraggableEntity` (+ `constrain`, `onTap`), `nudgeTracker` | Orientation-agnostic, inverse transform (ADR 0009) |
| Playback clock and bar | A second timeline engine | `createPlaybackStore` → factored `createClock`, `PlaybackBar`, `keys.ts` | Step, scrub, 1/4, 1/2, reduced-motion stepped mode exist |
| Content validation | Ad hoc scripts | `runOnce` rules + loaders in `scripts/lib/content/context.ts` + invalid fixtures (`content/_fixtures/invalid/<rule>/`) | The generic fixture test picks up new rule folders |
| Verification records | Hand-written JSON | `verify-lesson.ts` / `verify-content.ts` with new kinds | Hashes, author ≠ verifier, Opus check, `read` field (ADR 0017) |
| Frozen ids | Manual lists | `content:freeze` + `check-frozen` with new sections (chapters, missions) | Same guard as lessons, placement, role cards |
| Emphasis on moving visuals | New highlight marks | `InkTrace` (ADR 0021) | One emphasis mark across the app |
| Source chips outside lessons | New popover | `SourceChip` + a `ClaimScope` provider fed by a lazy sources slice | Keeps sources out of the shell (07 Pattern 12) |
| Local video | A player library | Native `<video>` + object URL | No dependency; CSP ready |
| Day counting | Own date logic | `recordStudyUnit`, `dayKey(now())` | Walker can move time |

**Key insight:** the hard parts of Phase 8 are (a) two capacity limits (bundle and CI) that grow with lesson count and (b) about twenty authoring-plus-verification cycles. The code is mostly reuse; plan for throughput, not invention.

## Common Pitfalls

### Pitfall 1: Each new lesson grows every route
**What goes wrong:** the first new Track 1 lesson pushes `how-the-app-works` past 300 KB gzip and the walker perf test fails; later, `/` passes 220 KB.
**Why:** per-lesson summaries, headings, citations, sources and glossary slices of all included lessons live in the shell-level virtual module (measured above).
**How to avoid:** Pattern 1 as the first plan, with a synthetic-N-lessons growth test. Never raise a budget.
**Warning signs:** walker `performance budget (perf)` failures by fractions of a KB on routes the plan did not touch.

### Pitfall 2: `<Rule>` on any source but the IFAB booklet fails `rule-dates`
**What goes wrong:** offside lessons cite `src-ifab-offside` in a `<Rule>`; validation fails.
**Why:** `rule-dates` requires `effective_date` and `as_of` on every cited entry [VERIFIED: scripts/lib/content/rules/claims.ts lines 86-108]; in `research/laws-of-the-game/sources.json` only line 31 (the `src-ifab-laws-2026-27` entry) carries `"effective_date": "2026-07-01"`, while the `src-ifab-offside` entry (lines 538-568) has `"as_of": "2026-11-27"` and no `effective_date` [VERIFIED: read this session]. Same for `src-pl-laws-2026-27`, `src-pl-handbook-2026-27`, `src-ifab-law-changes-2026-27`.
**How to avoid:** either cite `src-ifab-laws-2026-27` (add Law 11 excerpts to it; the PDF holds Law 11 on pp.109-112 per the offside entry's note) or add `effective_date: 2026-07-01` to `src-ifab-offside` in the research sources file and rebuild the registry with `node scripts/research/build-registry.ts` (the page is titled "Laws of the Game 2026/27", and the IFAB states the edition takes effect 1 July 2026). PL differences are `<Fact>` + the "Premier League rule" badge, never `<Rule>` (UI-SPEC wording "a `<Rule>` whose Premier League rule differs" must be read as a `<Fact>` beside the IFAB `<Rule>`).
**Warning signs:** `rule-dates` issues naming `src-ifab-offside` or a PL source.

### Pitfall 3: CI `build` job times out
**What goes wrong:** with about 25 walked lessons, the single-worker walker runs past 20 minutes; the required check goes red on every PR.
**How to avoid:** Pattern 2 before Chapter 1 ships; keep the job name `build`.

### Pitfall 4: Authored scenes have no path to a lesson
**What goes wrong:** D-06 illustrations and the offence-mode variants cannot be referenced; executors improvise a `public/data/authored/` dir and `check-bundle` or `check-immutable` fails.
**How to avoid:** Pattern 11 decided in Wave 0 with its ADR.

### Pitfall 5: The scene schema leaks into every lesson route
**What goes wrong:** the `boards` row imports `sceneSchema` into `src/progress/schema.ts`, which loads with `recordAnswer` on lesson routes.
**How to avoid:** opaque bounded scene in the progress schema; parse with `sceneSchema` in the lazy board chunk (Pattern 8).

### Pitfall 6: `pitch-explorer` reads the wrong file
**What goes wrong:** an executor follows D-11 literally, finds no Law 1 measurements in `landmarks.json`, and retypes values in the component.
**How to avoid:** read `LAW1`; test values against the registry excerpts (Pattern 7). Never show `goalDrawDepth`.

### Pitfall 7: Event-data clips are short, one-team and coarse
**What goes wrong:** D-29 asks for several one-question missions on the Sané move, but the scene runs 0 to 18.97 s (11 frames, last at 18.97) [VERIFIED: scene frames read], so every 10-30 s window overlaps heavily; the scene holds only Manchester City entities (one team block) [VERIFIED: scene `teams`], so no question can be about Liverpool; Wyscout locations come from a coarse grid [ASSUMED: integer 0-100 percentages per the Pappalardo paper, not re-read this session], so a question about a point on a line (the shot start is exactly `{"x":99.5,"y":24.84}`, the goal-area corner) cannot be answered honestly.
**How to avoid:** for D-29 use three or four windows such as `[0, 12]` (build-up), `[6, 18.97]` (the break), `[8.5, 18.97]` (cross and shot), each with a different question (flank of the attack as `pick-zone`; who made the final pass as `pick-player`; where the shot came from as `tap-point` with tolerance ≥3 m). Never ask about a point within a grid step of a line.

### Pitfall 8: New unit kinds break home's next action
**What goes wrong:** `lastUnit.kind` gains `watch-gym`/`chapter-end`, and a `switch` in home's next-action code has no case, so home renders nothing or the wrong action.
**How to avoid:** grep every reader of `lastUnit` and add tests for the new kinds; keep the Zod enum, JSON Schema and parity in step.

### Pitfall 9: The wrap-up row and What's new announce content that is not there
**What goes wrong:** `announcedOnly` keeps any entry with `lessonIds.length === 0` [VERIFIED: scripts/lib/content/vite-plugin.ts announcedOnly read via sed], so a "Watch Gym Level 1 is ready" entry with no lesson ids shows in builds with no shipped mission.
**How to avoid:** give it `lessonIds: ["one-question-clips"]`; give each chapter entry its lesson ids; the Milestone 1 entry lists all Track 1 lesson ids.

### Pitfall 10: Prerequisite on an unshipped lesson hides a shipped one
**What goes wrong:** `nextAction` offers a lesson only when every prerequisite is completed [VERIFIED: src/content/nextAction.ts line 60 via grep]; a shipped lesson whose prerequisite is a draft never becomes the next action. The concept map makes `answer-on-the-pitch-panel` need `pitch-markings` and `pyramid-to-wm` need `formation-notation` and `offside-position` [VERIFIED: node query of research/concept-map.json].
**How to avoid:** ship the Watch Gym intro lesson after `pitch-markings` (D-Process puts it before Chapter 1; move it after); list only lesson ids that ship earlier as `prerequisites`; add a validator rule: a shipped lesson's prerequisites are shipped.

### Pitfall 11: Walker profiles shift when clips or lessons ship
**What goes wrong:** once a mission ships, `low-lesson` and other profiles get a clip from the short session instead of the low-effort lesson; once Track 1 lessons ship, "next lesson" expectations move (seen in 07-13 and 07-20).
**How to avoid:** add the UI-SPEC profiles (`wg-fresh`, `wg-some-played`, `wg-all-played`, `boards-20`, `chapter1-done`, `low-energy-clip`), update expectations by profile in the ship plan, remove no assertion.

### Pitfall 12: Sources that refuse automated fetches or promote gambling
**What goes wrong:** findings cite `src-jobsinfootball-532` (jobsinfootball returned 403 in 07-10) and `src-breakingthelines-watch-space` (marked `gambling-promotion`, ADR 0019).
**How to avoid:** extend `source-suitable` to missions, chapters (scout answers), formations and timeline files; re-cite claims from refused pages (no retries, no archive copies); record `not-read` honestly (ADR 0017).

### Pitfall 13: Flaky tests mistaken for regressions
Known flakes (did not fire in the last runs): `legend.spec.ts:36` race, `answers.spec.ts:107`, `pitch-size.spec.ts:192`, `routes.test.ts` and `selection.test.ts` under parallel load [CITED: 07 deferred-items.md]. Fix the legend race (wait for entries before counting) in Wave 0 since walker volume grows; record failing names when they fire.

### Pitfall 14: The data checkpoint at the end starves lessons
**What goes wrong:** lessons need real PL moments for their do steps, and Watch Gym needs 12 clips, but D-Process runs the data step last.
**How to avoid:** write and CI-test the recipe in Wave 1 and ask the learner for `npm run data` as soon as it is green; Chapter 1 and the D-29 missions use the published Sané scene meanwhile.

## Code Examples

### Session picker with a clip
```ts
// src/progress/session.ts (additive; existing order kept for "lesson" and "early")
export type SessionContent =
  | { kind: "due"; ids: string[] }
  | { kind: "clip"; missionId: string }
  | { kind: "lesson"; lessonId: string }
  | { kind: "early"; ids: string[] };

export function sessionContent(input: SessionInput): SessionContent | null {
  const due = lowestFirst(input.due, MAX_DUE);
  if (due.length > 0) return { kind: "due", ids: due };
  if (input.nextClip) return { kind: "clip", missionId: input.nextClip };
  if (input.nextLesson && isLowEffort(input.nextLesson)) return { kind: "lesson", lessonId: input.nextLesson.id };
  const early = lowestFirst(input.learned, MAX_EARLY);
  return early.length > 0 ? { kind: "early", ids: early } : null;
}
```

### Next clip (pure)
```ts
export function nextClip(order: readonly string[], lastPlayed: ReadonlyMap<string, string>): string | null {
  const unplayed = order.find((id) => !lastPlayed.has(id));
  if (unplayed) return unplayed;
  let oldest: string | null = null;
  for (const id of order) {
    const at = lastPlayed.get(id) as string;
    if (oldest === null || at < (lastPlayed.get(oldest) as string)) oldest = id;
  }
  return oldest;
}
```

### Morph position (pure)
```ts
export function lineProgress(m: number, line: number, lines: number, s = 60 / 640): number {
  const span = 1 - (lines - 1) * s;
  const local = (m - line * s) / span;
  return Math.min(1, Math.max(0, local));        // then apply --ease-morph to this value
}
```

## External facts checked this session

| Fact | Status | Source |
|------|--------|--------|
| 2026/27 Law changes cover Laws 3, 4, 5, 6, 7, 8, 10, 12, 14, 15, 16, 17 and the VAR protocol; **Law 11 text is not changed**; SAOT is permitted through Law 5; trials listed: goalkeeper injury, VAR review of an attacking offence before the ball is in play, cooling-off periods, deliberate heading | Fetched 2026-11-30 | [CITED: https://theifab.com/law-changes/latest/] |
| "Only the captain" guidelines become compulsory from 1 July 2027 (relevant to the referee-team lesson: say "from 2027/28", not now) | Fetched 2026-11-30 | [CITED: https://theifab.com/law-changes/latest/] |
| The edition takes effect 1 July 2026 | Registry `src-ifab-laws-2026-27` `effective_date` "2026-07-01"; search summaries agree | [VERIFIED: research/laws-of-the-game/sources.json line 31] [CITED: IFAB news page] |
| January 2026 ABM did not adopt "daylight" offside; it agreed to continue offside trials; the Canadian Premier League trial continues; reports mention a "torso" alternative | Search summaries | [CITED: https://inside.fifa.com/news/ifab-annual-business-meeting-supports-measures-improve-match-flow-reduce-disruptions] (official); torso detail [ASSUMED, trade press only] |
| No new free PL tracking release; ADR 0008 stands | CONTEXT D-27 web check 2026-11-30 | [CITED: 08-CONTEXT D-27] |
| Wyscout PL 2017/18 events under CC BY 4.0 | Registry licence block, ADR 0008 | [CITED: research/SOURCE_REGISTRY.json `src-wyscout-public-dataset`] |
| StatsBomb data may not be provided to third parties (clause 1.2.1), so it never ships | ADR 0008 | [CITED: docs/decisions/0008-watch-gym-l1-clip-supply.md] |
| Brazil 1958 and the 4-2-4 | Only Wikipedia and FourFourTwo (via PressReader) found; FIFA's own history page not found | [ASSUMED] for the formation detail; keep the entry `confidence: "low"` or anchor 4-2-4 on the Wikipedia formation article plus a second source the verifier finds |

Next IFAB edition: the AGM usually meets in late February or early March and changes take effect on 1 July [ASSUMED]. Phase 8 ships under 2026/27; the one edition constant makes the next update a single change.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Offside "level is offside" | Level with the second-last opponent is onside | 1990 (IFAB history) | Timeline chip at 1990 |
| Three opponents for onside | Two opponents | 1925 | Timeline offside line jumps |
| Keeper may handle a back-pass | Deliberate back-pass may not be handled | 1992 | Timeline chip from 1992 |
| Assistant flags only | Semi-automated offside in the PL | 12 April 2025 (`src-pl-saot-explainer#saot-start`) | `semi-automated-offside` lesson |
| "Daylight" offside proposal | Not adopted; trials continue | ABM Jan 2026 / AGM 28 Feb 2026 | `<Contested>` + "A trial, not the Law." only |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Hosted runners give the Playwright container 2+ vCPUs, so `workers: 2` speeds the walker | Pattern 2 | Use sharding instead; no gate weakens |
| A2 | `schemas/progress-export.schema.json` uses an unpatterned id for `notes.lessonId`, so `"wrap:<chapterId>"` passes | Pattern 3 | Use a kebab form such as `wrap-<chapterId>` |
| A3 | Wyscout raw coordinates are integer percentages (coarse grid) | Pitfall 7 | Tolerance rule may be looser than needed; no harm |
| A4 | Brazil 1958 played a 4-2-4 (secondary sources only) | External facts | The verifier must find a second source or the entry stays low-confidence/contested |
| A5 | The "torso" offside alternative is under trial | External facts | Do not teach it; the lesson only says "trials continue" |
| A6 | IFAB's next edition follows the usual Feb/Mar AGM, effective 1 July 2027 | External facts | A re-verify step before close-out covers it |
| A7 | About 0.8 KB gzip per lesson of shell growth holds for Track 1 lessons (Track 0 measurement) | Pitfall 1 | Growth test in Pattern 1 measures it |
| A8 | The plan count estimate (40-46) | Plan size | Planner adjusts; sub-phase split absorbs it |

## Open Questions (with recommendations)

1. **Sub-phase split or one phase?** What we know: about 22 lessons, 4 interactions, player, recipe, close-out; Phase 7 needed 21 plans for 3 lessons plus Track 0 features. Recommendation: three sub-phases (8, 8.1, 8.2) each ending in a PR to `main` (ADR 0007 allows PRs from `gsd/phase-*` branches). If the orchestrator keeps one phase, add mid-phase PR checkpoints at each chapter ship so the learner can study.
2. **Restart identity in scenes.** Recommendation: no Scene change; state restarts in prompts and reveal text, cited to the Wyscout event (Pattern 14).
3. **`chapters` verification granularity.** Recommendation: one record entry per chapter so a later chapter's answers do not stale an earlier record.
4. **D-11 wording vs `LAW1`.** Recommendation: read `LAW1` (Pattern 7) and record the reading in the plan; no ADR needed.
5. **Where Track 1 "Tactics Board" and "Tactics timeline" activity concepts point.** Recommendation: `back-four-formations` and `first-laws-and-passing-game`; validator requires an existing concept.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | All scripts, build, validator | ✓ | v24.21.0 | — |
| npm | Scripts | ✓ | 11.19.0 | — |
| Playwright + Chrome | Walker, review:screens | ✓ | 1.65.1 | CI container Chromium |
| gh CLI | CI status, PRs (learner logged in) | ✓ | 2.102.0 | — |
| uv + Python 3.12 | `npm run data` (learner only) | ✓ (learner machine) | uv 0.12.5 (CLAUDE.md suggests `uv self update` to 0.13.x) | CI `pipeline` job runs pytest; agents never run python |
| GitHub Actions | Required checks, pipeline pytest | ✓ (last runs green on 2026-11-30) | — | — |
| Raw Wyscout cache | Recipe input | ✓ `pipeline/data/raw` (99 MB, git-ignored) | — | `npm run data:fetch` by the learner |

**Missing dependencies with no fallback:** none. **Missing with fallback:** none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (node env) + Playwright 1.65.1 walker (`playwright.walker.config.ts`, port 4174) + pytest in CI `pipeline` job |
| Config file | `vitest.config.ts`, `playwright.walker.config.ts`, `pipeline/pyproject.toml` |
| Quick run command | `npx vitest run <touched folders>` + `npm run typecheck` + `npm run lint` |
| Full suite command | `npm test && npm run validate && npm run e2e` |
| Phase gate | also `npm run build:vercel`, `npm run guard:bundle`, `npm run guard:frozen`, `npm run palette`, `npm run tokens:check`, `npm run report:roles:check`, `npm run review:screens` (375/768/1440, both themes) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| (all) | Shell and lesson-route cost is O(1) per lesson | unit + e2e | `npx vitest run scripts/lib/content/vite-plugin.test.ts` (new N-lesson growth test); walker perf tests | ❌ Wave 0 |
| (all) | Walker fits CI time | CI | `build` gate job green under 20 min | ❌ Wave 0 (ci.yml) |
| T1-01 | Offside verdict at every threshold, restarts, keeper off line | unit | `npx vitest run src/interactions/offside-line` | ❌ Wave 0 |
| T1-01 | Offside oracle: drag, keys, stepper drive one value | e2e | `npm run e2e -- -g "offside"` | ❌ |
| T1-01 | `<Rule>` sources carry dates; edition constant equals the registry entry | unit + validate | `npx vitest run scripts/lib/content/rules/claims.test.ts`; `npm run validate` | partial (rule exists) |
| T1-01 | Law lessons verified by Opus | gate | `npm run validate` (`shippable` rule) | ✅ rule exists |
| T1-02 | `pitch-explorer` readout equals `LAW1`; `LAW1` equals registry excerpts | unit | `npx vitest run src/interactions/pitch-explorer src/pitch/geometry.test.ts` | ❌ / partial |
| T1-02 | Explorer oracle: every marking selected | e2e | `npm run e2e` (walker) | ❌ |
| T1-03 | Positions lessons: claims, season-pinned examples | validate + verifier | `npm run validate` | ✅ rules exist |
| T1-04 | Formations schema parity and rules (11 slots, one gk, notation sums) | unit | `npm run validate:schemas`; `npx vitest run scripts/lib/content/rules/formations.test.ts` | ❌ |
| T1-04 | Slot matching and stagger windows | unit | `npx vitest run src/interactions/tactics-board` | ❌ |
| T1-04 | `boards` row: parity, round trip, 20 cap, scene parse in board chunk, file import rejects bad JSON | unit | `npx vitest run src/progress/schema.test.ts src/progress/export.test.ts src/interactions/tactics-board` | ❌ (extend) |
| T1-04 | Board save, load, delete, export, import; keyboard drag | e2e | `npm run e2e -- tests/walker/board.spec.ts` | ❌ |
| T1-05 | Timeline schema and rules (years ascending, formation exists, sourced) | unit | `npx vitest run scripts/lib/content/rules/timeline.test.ts` | ❌ |
| T1-05 | `stateAt(year)` at 1863/1924/1925/1990/1992/last | unit | `npx vitest run src/interactions/tactics-timeline` | ❌ |
| T1-05 | Timeline oracle and `/timeline` | e2e | `npm run e2e -- tests/walker/timeline.spec.ts` | ❌ |
| T1-06 | `chapters.json` parity; coverage (each Track 1 concept once); chapter-end completeness; ids frozen | unit | `npx vitest run scripts/lib/content/rules/chapters.test.ts scripts/check-frozen.test.ts scripts/content/freeze.test.ts` | ❌ |
| T1-06 | Wrap page: notes upsert, done marker, unit counted, no card | unit + e2e | `npx vitest run src/routes/tracks`; `npm run e2e -- tests/walker/wrap.spec.ts` | ❌ |
| WG-01 | Mission schema parity; Level 1 limits; scene exists; window inside scene; fallback | unit | `npm run validate:schemas`; `npx vitest run scripts/lib/content/rules/watch-gym.test.ts` | ❌ |
| WG-01 | Windowed clock (stop at `to`, step inside window) | unit | `npx vitest run src/scene/playback/store.test.ts` | ✅ extend |
| WG-01 | Local file plays (walker sets a small test video through the file input) | e2e | `npm run e2e -- tests/walker/watch-gym.spec.ts` | ❌ |
| WG-02 | Panel grading per kind; attempt mapping parses with `attemptRowSchema` | unit | `npx vitest run src/watch-gym` | ❌ |
| WG-02 | Answer, check, reveal, "Show the answer", text version, one primary | e2e | `npm run e2e -- tests/walker/watch-gym.spec.ts tests/walker/accessibility.spec.ts` | ❌ / extend |
| WG-03 | `sessionContent` order with clips; `nextClip` | unit | `npx vitest run src/progress/session.test.ts` | ✅ extend |
| WG-03 | `/session` with a clip; "Finish the session" → day counted low-energy | e2e | `npm run e2e -- tests/walker/session.spec.ts` (profile `low-energy-clip`) | ✅ extend |
| WG-04 | Four fixtures (L2-L5) validate against the one schema; their answers map to attempts | unit | `npx vitest run src/schemas/watchGym.test.ts` | ❌ |
| T0-06 | PFSA hidden while draft; leak gate; ships after manual check | unit + manual | `npx vitest run scripts/lib/content/rules/pfsa.test.ts scripts/check-bundle.test.ts`; human checkpoint | ✅ |
| Close-out | Every shipped lesson walked; roles report; What's new | gate | `npm run e2e`; `npm run report:roles:check`; `npm run validate` | ✅ |
| Close-out | Copy lint covers `src/watch-gym` | unit | `npx vitest run src/progress/copy-lint.test.ts` | ✅ extend (`SCANNED` lines 194-200) |

### Sampling Rate
- **Per task commit:** `npx vitest run <touched folders>` + `npm run typecheck` + `npm run lint` (+ `npm run validate` when content changed)
- **Per wave merge:** `npm test`, `npm run validate`, `npm run build:vercel` (includes `check-bundle`), `npm run e2e`
- **Per chapter ship:** the playbook §8 list plus `npm run review:screens` for every new step and `npm run guard:frozen`
- **Phase gate:** full suite green, then `/gsd-verify-work`

### Wave 0 Gaps
- [ ] N-lesson growth test and shell/per-lesson module split (Pattern 1)
- [ ] CI walker shards or workers with a `build` gate job (Pattern 2)
- [ ] `schemas/{watch-gym,chapters,formations,timeline}.schema.json` + Zod mirrors + parity in `schemas/schemas.test.ts`
- [ ] Validator rules + invalid fixtures: `chapters`, `chapter-end`, `watch-gym-*`, `formations`, `tactics-timeline`, `prereq-shipped`; `source-suitable` coverage of the new files
- [ ] Content-hash kinds `watch-gym`, `chapters`, `timeline` (and `formations` if its notes cite sources) + `verify-content.ts` paths
- [ ] Freeze sections `chapters`, `missions`
- [ ] Oracles `tests/oracles/{pitch-explorer,offside-line,tactics-board,tactics-timeline}.ts` registered in `tests/oracles/index.ts`
- [ ] Walker profiles `wg-fresh`, `wg-some-played`, `wg-all-played`, `boards-20`, `chapter1-done`, `low-energy-clip`
- [ ] A tiny test video asset for the local-file walker test, git-tracked under `tests/` (not `public/`)
- [ ] Fix the `legend.spec.ts:36` race before walker volume grows
- [ ] Framework install: none

## Plan size estimate and wave split

**Estimate: 40-46 plans** (Phase 7: 21 plans for 3 lessons plus Track 0 features; content plans ran 60-120 min each). Per chapter: 1-2 authoring plans (2-3 lessons each, Sonnet), 1 verification plan (fresh Opus, regulation chapters), 1 ship plan (status flip, freeze, What's new, review:screens, walker profiles, wrap content). Recommended split into three sub-phases, each ending with a PR to `main` so the learner studies:

**Phase 8 (about 18 plans): foundations, Watch Gym L1, Chapters 1-2**
- Wave 0 (parallel where files do not overlap): (1) shell O(1) lesson index + growth test + ADR; (2) CI walker shards + legend race fix + ADR; (3) gap closing: `rule-dates` source decision for Law 11, authored-scene home + ADR 0024, generic clock + windowed store, `UnitKind`/`lastUnit` additive, activities generalisation; (4) ADR 0023 glyphs + `Pitch crop` + palette row; (5) `chapters.json` schema/rules/freeze + ADR 0022 + part-page sections + wrap route skeleton.
- Wave 1: (6) Watch Gym schema, rules, fixtures, attempt mapping (WG-04); (7) `wyscout-moments` recipe + synthetic pytest + moments list (Sonnet) → **learner data checkpoint as soon as CI is green**; (8) `pitch-explorer` (Sonnet).
- Wave 2: (9) Watch Gym player, panel, list, own-clip routes, nav (Opus or Sonnet); (10) low-energy picker + session + home; (11) D-29 missions on the Sané scene + verification → **ship Watch Gym L1 (WG-01..04)**.
- Wave 3: (12) Chapter 1 lessons `pitch-markings`, `pitch-areas`; (13) WG intro lesson (after `pitch-markings`); (14) Ch1 wrap content + Opus verification; (15) **ship Chapter 1** → PR to main.
- Wave 4: (16-17) Chapter 2 lessons (4); (18) Ch2 verification + wrap + **ship Chapter 2** → PR.

**Phase 8.1 (about 11 plans): offside, Chapters 3-4, clip re-pointing**
- (1) `offside-line` position mode (Opus); (2) offence mode + authored variants (Opus); (3-4) Chapter 3 lessons (5); (5) Ch3 Opus verification + wrap + ship; (6-7) Chapter 4 lessons (3) + verification + wrap + ship; (8) new clips from the learner's run: missions, verification, re-point chapter ends; (9) T0-06 checkpoint (non-blocking, may sit here or anywhere); PR.

**Phase 8.2 (about 14 plans): formations, board, timeline, Chapters 5-6, close-out**
- (1) formation library + rules + verification; (2) morph engine + `tactics-board` interaction (Opus); (3) `/board` save/load/export/import (Opus); (4-5) Chapter 5 lessons + verification + wrap + ship; (6) timeline data + verification; (7) `tactics-timeline` + `/timeline`; (8-9) Chapter 6 lessons + verification + wrap + ship; (10) Milestone 1 sweep: re-verify IFAB edition, `review:screens` on every shipped Milestone 1 lesson and route, separate-verifier re-check of stale records; (11) roles report, Milestone What's new entry, phase gate; PR.

If the orchestrator keeps a single Phase 8, use the same waves and add a "PR to main" checkpoint after each chapter ship.

## Security Domain

### Applicable ASVS Categories (level 1)

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No accounts; Vercel Authentication protects deployments (ADR 0004) |
| V3 Session Management | no | No sessions |
| V4 Access Control | no | Single local learner |
| V5 Input Validation | yes | Zod strict schemas for every content file at build; board file import: size cap, `JSON.parse` in try/catch, `sceneSchema.safeParse`, kind `board`; text inputs capped (40/300/400 chars); React escapes file and board names |
| V6 Cryptography | no | SHA-256 content hashes only (existing helper) |
| V8 Data Protection | yes | Local video never uploaded, copied or persisted; object URL revoked; notes and boards stay in IndexedDB and the user's own export file |
| V12 Files and Resources | yes | Accept only browser-playable video by type; board JSON ≤ size cap; no file path stored |
| V14 Configuration | yes | CSP unchanged (`media-src 'self' blob:` already present); no new origin |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Malicious or huge board file | Tampering / DoS | Size check before read, strict Zod, board unchanged on failure |
| Forged progress import with oversized `boards` | DoS | `boards` ≤20 items, bounded scene size in the export schema |
| Draft PFSA names or draft mission text in a study chunk | Information disclosure | `check-bundle` content-leak extended to draft mission titles and chapter titles of unshipped chapters |
| Licensed data shipped (StatsBomb, Last Row) | Legal | Deny-manifest; missions limited to `wyscout`/`dfl` datasets by validator |
| Learner sent to gambling pages via source chips | Policy | `source-suitable` extended to new content files (ADR 0019) |
| Agent fetching a robots-forbidden page | Policy | `automated_access: no` → manual check only (ADR 0017, 0020) |

## Sources

### Primary (HIGH confidence)
- Codebase files read this session: `src/scene/schema.ts`, `src/progress/schema.ts`, `src/progress/studyDays.ts`, `src/progress/session.ts`, `src/progress/db.ts`, `src/pitch/geometry.ts`, `src/schemas/lesson.ts`, `src/interactions/registry.ts`, `src/interactions/tap-pitch/cells.ts`, `scripts/lib/content/rules/{claims,prereq,ids,activities}.ts`, `scripts/lib/content/{discover,vite-plugin}.ts`, `tests/walker/perf-budget.json`, `playwright.walker.config.ts`, `.github/workflows/ci.yml`, `schemas/activities.schema.json`, `research/laws-of-the-game/sources.json`, `docs/lesson-playbook.md`, ADRs 0008, 0017, 0019, 0020, 0021, 0007.
- Measurements: scratch study build (chunk sizes), `gh run view 46387352753` (job times), `node scripts/validate-content.ts` baseline.
- IFAB Law changes 2026/27 page, fetched 2026-11-30: https://theifab.com/law-changes/latest/

### Secondary (MEDIUM confidence)
- FIFA/IFAB ABM 2026 news (search summary): https://inside.fifa.com/news/ifab-annual-business-meeting-supports-measures-improve-match-flow-reduce-disruptions
- IFAB 2026/27 measures news (search summary): https://www.theifab.com/news/the-ifab-introduces-further-measures-to-improve-match-flow-and-player-behaviour
- Research findings: `research/{laws-of-the-game,tactics-history,formations,positions-and-numbering,how-analysts-watch}/findings.md` (each claim carries its registry id)

### Tertiary (LOW confidence)
- Brazil 1958 4-2-4: Wikipedia (Vicente Feola), FourFourTwo via PressReader (search results only)
- "Torso" offside trial: trade press (GB News, World Soccer Talk) via search

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new dependency; versions read from package.json and the tools.
- Architecture and gaps: HIGH — every gap tied to a file and line read or a measurement this session.
- Budgets and CI: HIGH on the measurement, MEDIUM on the per-lesson extrapolation (A7).
- Laws facts: HIGH (IFAB page fetched); history facts: MEDIUM to LOW per entry (verifier decides).
- Plan size: MEDIUM.

**Research date:** 2026-11-30
**Valid until:** 2026-12-30 for the code findings; re-check the IFAB edition before close-out (next AGM early 2027).
