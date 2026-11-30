# Phase 8: Track 1 & Watch Gym Level 1 - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 8 ships the rest of Track 1 (The game) and Watch Gym Level 1, so the learner can study the basics of football and start training their eye. It closes Milestone 1.

- Laws of the Game taught visually, with an interactive offside demo pinned to the current IFAB edition and its date (T1-01)
- pitch geometry and markings on the Pitch Standard, building on the shipped golden lesson `pitch-dimensions` (T1-02)
- positions and numbering with Premier League examples (T1-03)
- Tactics Board v1: drag players, morph between formations, save and load scenes (T1-04)
- an interactive history-of-tactics timeline the learner can scrub (T1-05)
- every Track 1 chapter ends with a Watch Gym mission, a small write/speak task and a "what would a scout look for here?" prompt (T1-06)
- Watch Gym Level 1: 10-30 second clips (open-data reconstructions or the learner's own local file), one question each, answered on a schematic pitch panel beside the clip, answer revealed (WG-01, WG-02)
- a single clip as a low-energy session (WG-03)
- a Watch Gym data model that holds Levels 2-5 with no schema change, proven by fixture missions (WG-04)
- the once-only PFSA question, learner-gated (T0-06)
- Milestone 1 close-out: walker, separate-verifier fact check and screenshot review on every shipped Milestone 1 lesson, role-coverage report, "What's new" announcement

Out of scope: Watch Gym Levels 2-5 content and their player features (block timer, watch card, live notebook, coaching overlay); Tactics Board drawing of runs and passing lanes and the Phase Animator; audio recording (Speak-It Coach, Track 14); chapter mastery checks; the "my eye is improving" view; new Dexie tables; YouTube embeds; any python run by an agent.

Requirements: T1-01, T1-02, T1-03, T1-04, T1-05, T1-06, WG-01, WG-02, WG-03, WG-04, T0-06.

</domain>

<decisions>
## Implementation Decisions

The learner delegated every grey area to Claude for this autonomous run ("pick the recommended option for every gray area and close every gray area with the best answer; research is top priority"). Every answer below is the recommended option. Locked and carried forward unchanged: ADR 0008 (clip supply), ADR 0009 (pitch layers, drag, inverse transform), ADR 0011 (spec v1 frozen, additive only), ADR 0012 (Inkworks method rules 1-8), ADR 0014 (answer glyphs), ADR 0015 + `docs/lesson-playbook.md` (golden lesson template), ADR 0016 (size glyphs, `frame` prop), ADR 0017 (what a verification record proves), ADR 0018 (frozen ids survive unship), ADR 0019 (unsuitable sources), ADR 0020 (PFSA list is its own unit), ADR 0021 (InkTrace layer); 05-CONTEXT (validator, registry, walker, verification records, build split); 06-CONTEXT D-01..D-50 (Dexie v1 with 8 tables, FSRS-6, cap 15, no streaks, copy lint, low-energy D-35..D-37, `watch-gym` attempt kind D-41, one primary home action D-50); 07-CONTEXT D-01..D-38.

### Track 1 chapters and lesson grouping (T1-01..T1-06)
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

### Laws edition pin and the offside demo (T1-01)
- **D-07:** The pinned edition is IFAB Laws of the Game 2026/27, effective 1 July 2026 (`src-ifab-laws-2026-27`, `src-ifab-law-changes-2026-27`; confirmed by web search on 2026-11-30: the IFAB's 2026/27 changes take effect from 1 July 2026, and its offside work for 2026/27 is trials of alternative concepts, not a Law change). The edition label and date come from one constant read from the registry entry, so a new edition is one change. The fresh Opus verifier re-reads Law 11 for the offside lessons.
- **D-08:** The offside demo is a new registered interaction `offside-line`: a pitch strip with the ball, the second-last defender and an attacker the learner drags (keyboard nudge fallback, plus a text fallback of number steppers for "metres ahead of the second-last defender"). One driver value: the attacker's position relative to the offside line at the moment the ball is played (Inkworks rule 1). Readout: "Offside position" / "Level: onside" / "Behind the ball: onside" / "In own half: onside", with the hands and arms zone shown as never counting, and a restart toggle (throw-in, goal kick, corner kick: no offence). Verdict logic is a pure, unit-tested model the oracle imports. It reuses `useDraggableEntity`, `constrain` and the inverse transform (ADR 0009, ADR 0016).
- **D-09:** Position versus offence is a separate lesson `offside-offence`: a scrubbed freeze at the moment the ball is played, then the learner toggles the three ways to commit the offence (interfering with play, interfering with an opponent, gaining an advantage) and the deliberate-play exception, each a `<Rule>`.
- **D-10:** The daylight offside idea and VAR accuracy debates appear only as `<Contested>` or a "trial, not the Law" note with both sides sourced (`src-fifa-cpl-daylight-offside-trial`, `src-pl-var-accuracy-2024`). The demo itself teaches only the current Law.

### Pitch geometry and markings (T1-02)
- **D-11:** `pitch-markings` builds on the golden lesson and the Pitch Standard: a new registered interaction `pitch-explorer` where the learner taps a marking (halfway line, centre circle, penalty area, goal area, penalty mark, penalty arc, corner arc, goal) and sees its name and its Law 1 measurement in a `<Rule>`. One driver value: the selected marking id; step forward and back through the markings in Law 1 order. Measurements come from the pipeline landmarks already in the repo (`klopp-pipeline landmarks --check` in CI), never retyped. `pitch-areas` reuses it for the boxes and what each area means in the Laws.

### Positions and numbering (T1-03)
- **D-12:** Positions are taught on the Pitch Standard with the position names used by the Premier League and the research findings (`research/positions-and-numbering/findings.md`). Every Premier League player example is pinned to a named season ("in 2025/26") and sourced, because squads change; no example claims to be current. `squad-numbers` uses the PL squad-number rules from the PL Handbook 2026/27 with its date stamp, and the traditional 1-11 numbering as history with its source.
- **D-13:** `position-vs-role` introduces the vocabulary later tracks use (position = where, role = job), linking to the Role Map only where a staff role is meant; player roles and staff roles stay separate words on screen.

### Tactics Board v1 (T1-04)
- **D-14:** Tactics Board v1 is one component used two ways: a registered lesson interaction `tactics-board` (formation lessons) and a standalone tool page `/board`, linked from the Track 1 page and the shell. Built on the Opus model (CLAUDE.md routing: complex interactive component).
- **D-15:** Features in v1: 11 v 11 or one team on the Pitch Standard; drag any player (pointer capture, keyboard: Tab to a player, arrows nudge 1 m, Shift+arrows 5 m); pick a formation for each team from a formation library; morph between two formations with one driver value `m` from 0 to 1 (play, pause, step, scrub, slow 1/4 and 1/2: Inkworks rules 1-2) where each player moves along a straight path from its slot in formation A to its matched slot in formation B (role matching by position slot, not by shirt number); flip attacking direction; reset. Drawing runs and passing lanes is deferred (not in T1-04).
- **D-16:** The formation library is content: `content/formations/formations.json` (id, notation, slot list with canonical metre coordinates and position ids, era, sources), with a JSON Schema, Zod mirror, parity test, and validator rules (11 slots, one goalkeeper, slots inside the pitch, notation matches outfield slot count). At least: 2-3-5, WM (3-2-2-3), 4-2-4, 4-4-2, 4-3-3, 4-2-3-1, 4-1-4-1, 3-5-2, 3-4-3, 5-3-2, 5-4-1. Slot coordinates are a typical shape, labelled "typical shape; real teams vary" (formation-vs-structure).
- **D-17:** Save and load: a saved board is a Scene of kind `board` (already in the Scene schema; `src/scene/fixtures/board.json`). Saved boards live in one Zod-validated `settings` row `boards` (at most 20, each with a name and saved-at time), additive to the Phase 6 export schema with parity and round-trip tests, so `DB_VERSION` stays 1. A board can also be exported and imported as a single Scene JSON file through a file picker, validated by the Scene schema before it loads.

### History-of-tactics timeline (T1-05)
- **D-18:** The timeline is a registered interaction `tactics-timeline`: one driver value, the year (Inkworks rule 1), from 1863 to the most recent dated entry. Dragging or stepping the year morphs eleven players between era shapes on the Pitch Standard using the Tactics Board morph engine (D-15) and moves an offside-line marker at the Law changes (three defenders to two in 1925, level is onside in 1990) and shows the 1992 back-pass rule. Honest phases (rule 3) are the dated events in the data, never an even split.
- **D-19:** Timeline data is content: `content/tactics-timeline/timeline.json` (entries: year, title, short text, formation id from D-16, team and coach where relevant, Law change flag, sources, optional `contested` with both sides), schema + Zod mirror + parity + validator rules (years ascending, formation id exists, every entry sourced). Sources come from `research/tactics-history/` and `research/formations/`. Where historians disagree (for example who first played a passing game), the entry is `contested` and shows both sides.
- **D-20:** History lessons in Chapter 6 each use the timeline in a different era window (prop `from`/`to`); the Track 1 page also lists a "Tactics timeline" activity that opens the full timeline at `/timeline` (activities pattern of Track 0, D-36 of Phase 7).

### Chapter-end block (T1-06)
- **D-21:** Every chapter in `chapters.json` ends with a chapter-end page `/tracks/t01-the-game/part-a/chapters/<chapterId>/wrap` (about 5 minutes, effort `low`) holding three parts in this order: (1) Watch Gym mission: one Level 1 clip whose concepts belong to that chapter, played in the Watch Gym player; (2) write/speak task: one prompt ("In two sentences, explain …") written into the existing `notes` table (with `chapterId` in the note text key, no schema change), with a "Say it out loud in 30 seconds" option that records nothing; (3) "What would a scout look for here?": the learner writes a short answer first, then reveals a model answer of 2-3 points with sources. Nothing is scored. The validator checks that each chapter-end names an existing clip, a task and a scout prompt with sources.
- **D-22:** The scout prompt is asked in all six Track 1 chapters (T1-06), framed for the basics ("A scout watching a centre-back would note where he stands when the line steps up"). The model answers are claims, checked by the separate verifier with the chapter's lessons.
- **D-23:** Finishing a chapter-end page writes no FSRS cards and does not gate the Track 1 badge (as Track 0 activities, Phase 7 D-36). It counts as a study unit for the day (Phase 6 D-34).

### Watch Gym data model (WG-04)
- **D-24:** One schema for every level: `schemas/watch-gym.schema.json` (JSON Schema 2020-12) + Zod mirror + parity test, `schemaVersion: 1`. A Watch Gym item (`mission`) has: `id` (frozen), `level` (1-5), `format` (`clip` | `sequence` | `condensed` | `half` | `full`), `title`, `concepts[]`, `chapterId?`, `status`, `author`, `media` (`reconstruction`: dataset, version and scene id from `public/data/catalog.json` plus a time window `[from, to]` in seconds; optional `local`: a description of the real moment (match, date, minute) so the learner's own file of that moment can stand in), `fallback` (required, a reconstruction reference: ADR 0008), `dataset` and `league` shown on screen, `mission` (1-3 things to watch), `questions[]` (each: `id`, `prompt`, `askAt`: `before` or a pause time, `answer`: one of `tap-point` (metres + tolerance), `pick-player` (entity id), `pick-zone` (cell ids), `choice` (options + answer id), `revealText`, `sources`), optional `blocks[]` (start, end, focus: for Level 4), optional `noteTemplate` (Level 5), `credits`. Level 1 limits (exactly one question asked `before`, window 10-30 s, format `clip`) are validator rules, not schema rules, so Levels 2-5 need no schema change. — **Reversibility:** costly — frozen mission ids and `attempts` rows point at it.
- **D-25:** WG-04 is proven by four fixture missions under `content/_fixtures/watch-gym/` (a Level 2 sequence with one player focus, a Level 3 condensed match with a 3-item watch card and two pause-and-predict questions, a Level 4 half with three 15-minute blocks, a Level 5 full match with a note template) that validate against the same schema in a test, and by the existing `watch-gym` attempt kind (Phase 6 D-41) storing their answers with no change.
- **D-26:** Missions live as one file per mission at `content/watch-gym/level-1/<mission-id>.json`, selected at build time by status like lessons (ADR 0011: drafts never reach the study build). Shipped mission ids freeze in `content/frozen.lock.json`; `check-frozen` guards them. Each shipped mission has a separate-verifier `verification.json` record (its answer and reveal text are factual claims about the moment).

### Watch Gym Level 1 clip supply (WG-01)
- **D-27:** Clip supply follows ADR 0008 unchanged: primary = open-data reconstructions on the Pitch Standard; secondary = the learner's own local file; YouTube link-out only. A web search on 2026-11-30 found no new free or open Premier League tracking release (PL tracking stays under commercial Football DataCo / Genius Sports licences), so ADR 0008 stands. Only CC BY data ships to Vercel: Level 1 clips use Wyscout PL 2017/18 events (`wyscout/*`, CC-BY-4.0, credited).
- **D-28:** New clips come from a new pipeline recipe `wyscout-clips` that reads a committed list of moments (`pipeline/clips/watch-gym-l1.json`: match id, event window, label) and writes one Scene per moment into a new immutable Wyscout dataset version with manifest, hashes and the data credit. Executors write the recipe and its pytest tests; **agents never run python**: the tests run in the CI `pipeline` job, and the learner runs `npm run data` once at a data checkpoint (an allowed learner checkpoint: "data paths"). Agents then validate and commit the produced public artifacts. Target: 12 Level 1 clips, two per Track 1 chapter (D-21 needs one per chapter), plus a few for the Watch Gym intro lesson. Questions fit event data (who played the pass, where the shot came from, which restart, which flank, which position made the cross), never off-ball movement that events do not hold.
- **D-29:** Until the learner's data run lands, Watch Gym Level 1 ships with missions cut as windows of the already-published scene `wyscout-2499754-sane-goal` (several one-question missions on different moments of the same move), so WG-01..WG-03 and every chapter-end block work without the run. Chapter-end blocks then point at those missions and are re-pointed when the new clips ship (a chapter-end clip id is not frozen; mission ids are).
- **D-30:** Local files: the learner opens a clip file from disk with a file picker (`URL.createObjectURL`), for any mission that declares `media.local`, or in a free "Your own clip" practice mode that uses the generic Level 1 question bank with a self-check reveal (no answer key). The file is never uploaded, copied, committed or persisted; only the file name is shown for the session. A local file plays in the native `<video>` element with the same player interface as a reconstruction (`currentTime`, `seek`, `play`, `pause`, `duration`). If no file is chosen, the mission plays its reconstruction fallback (ADR 0008). The `LOCAL_MEDIA_DIR` preview middleware and persisted file handles are deferred.

### Watch Gym player and pitch panel (WG-01, WG-02)
- **D-31:** Flow per clip: mission card with the one question shown first, before play (pretest; ADR 0008) → play the 10-30 s clip (reconstruction via `scene-playback`, or local video) with pause, step, scrub and slow speeds (Inkworks rule 2) → the pitch panel becomes active (the learner may answer during or after playback) → answer → "Show the answer" reveal → short reveal text, then "Watch it again" (replays the key window) and "Next clip" or "That's enough".
- **D-32:** The schematic pitch panel sits beside the clip at 768 px and wider and below it at 375 px. It is a plain Pitch Standard (no players unless the answer kind is `pick-player`, which shows the frozen frame at the question moment). Answer kinds reuse existing pieces: `tap-point` and `pick-zone` reuse `tap-pitch` grading (`errorM` in metres) and cells; `pick-player` reuses entity hit-testing; `choice` reuses `quiz-choice` as the keyboard and screen-reader fallback for every kind. The reveal draws `answer-yours` and `answer-correct` (ADR 0014) on the panel, plus the reveal text; never a red alarm, calm "Common mix-up" wording when wrong.
- **D-33:** Every clip shows its dataset, league, match and date and the data credit on screen (ADR 0008: a non-PL clip never says PL). Each answer writes an `attempts` row kind `watch-gym` (clipId, tap, errorM; Phase 6 D-41). Watch Gym answers do not create FSRS cards in Level 1.
- **D-34:** Routes: `/watch-gym` (Level 1 list: missions in curriculum order with a played/not played mark, no score) and `/watch-gym/:missionId` (the player). Watch Gym is reachable from the shell navigation and from the Track 4 page.
- **D-35:** One Watch Gym intro lesson ships in Track 4 (`t04-watch-gym`), id from the concept map's thread starter `one-question-clips`, covering `one-question-clips`, `answer-on-the-pitch-panel`, `reading-a-reconstruction` and `short-sessions-first` (about 6 minutes, effort `low`), following the playbook. The other Watch Gym concepts (`watch-one-player`, `watch-one-unit`, `watch-one-phase`, `story-then-structure`, `watch-in-blocks`) belong to Levels 2-5 and are deferred.

### Low-energy clip (WG-03)
- **D-36:** A single clip counts as a low-energy session. The Phase 6 D-36 low-energy picker gains one step: due reviews (up to 6) first; if none are due, one Watch Gym Level 1 clip (the next unplayed one in order, else the least recently played); then the low-effort lesson; then early reviews. One pure-selector rule with a test. Playing any clip from `/watch-gym` also counts the day with `studyDays.lowEnergy` set when started from the "One clip, about 2 min" button on that page. No timer is shown (D-37 of Phase 6).

### PFSA question (T0-06)
- **D-37:** Learner-gated, no agent fetch. Agents must never fetch or read the PFSA page (registry `automated_access: no`, ADR 0017, ADR 0020). The PFSA list (`content/pfsa/pfsa.json`) stays `draft`, so the study and Vercel builds carry `PFSA = null`, the question stays hidden on `/goals` and the placement map, and no draft course name reaches a study chunk (`check-bundle.ts` leak check). It ships only after: (1) the learner confirms by hand in a browser that the course list matches the PFSA page; (2) a fresh Opus verifier (not the author) records the list with `verify-content.ts --manual-check src-pfsa-course-list`; (3) the status flips to `shipped` and `content:freeze` freezes the course ids. Planning puts this as a `checkpoint:human-verify` task that does not block the rest of Phase 8; if the learner has not confirmed by the end of the phase, T0-06 stays open and the question stays hidden.

### Milestone 1 close-out
- **D-38:** Every shipped Milestone 1 lesson (Track 0, Track 1, Watch Gym intro) and every shipped Watch Gym mission passes the walker, a separate-verifier fact check (`verification.json`; Opus for regulation lessons, per 05-CONTEXT), axe zero violations, keyboard-only and reduced-motion walks, the performance budget (never raised), Inkworks rules 1-8 on every new visual (with `InkTrace` on the live target, ADR 0021), and `npm run review:screens` at 375, 768 and 1440 in both themes with findings fixed. `npm run report:roles` regenerates `docs/reports/role-coverage.json`. A final `whats-new.json` entry announces Milestone 1: "Track 1 and Watch Gym Level 1 are ready. You can start studying."
- **D-39:** New interactions (`offside-line`, `pitch-explorer`, `tactics-board`, `tactics-timeline`, the Watch Gym pitch panel) register like every interaction: Zod props, lazy component, keyboard/text fallback, walker oracle that imports the pure model, one driver value exposed to the oracle, reduced-motion safe. New glyphs or legend words go through a decision record (ADR 0009 rule), reusing existing glyphs first.
- **D-40:** New glossary terms (for example `offside-position`, `second-last-defender`, `formation`, `wing-back`, `catenaccio`) go into `content/glossary.json` with sources, drafted by Haiku and checked by the verifier.

### Decided autonomously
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

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md` — Phase 8 goal and 6 success criteria
- `.planning/REQUIREMENTS.md` — T1-01..T1-06, WG-01..WG-04, T0-06
- `.planning/PROJECT.md` — Lesson Loop, honest gamification, low-energy rules
- `.claude/CLAUDE.md` — stack, model routing, constraints
- Brief (git-ignored, never commit or quote at length): `THE_NEXT_KLOPP_MASTER_PROMPT 1.md` §7 (three threads, Track 1, Track 4 levels), §8 (low-energy, enjoyment-first watching), §9.5 (Tactics Board, Watch Gym Player)

### Decisions (ADRs)
- `docs/decisions/0003-dexie-indexeddb-storage.md` — storage and export
- `docs/decisions/0005-study-dev-server-split.md` — builds and ports
- `docs/decisions/0007-branch-protection.md` — six required checks stay
- `docs/decisions/0008-watch-gym-l1-clip-supply.md` — clip supply, deny-manifest, required `fallback`
- `docs/decisions/0009-pitch-layer-api.md` — pitch layers, drag, inverse transform, glyph rule
- `docs/decisions/0011-lessons-as-data.md` — spec v1 frozen, `chapter` = part
- `docs/decisions/0012-inkworks-method.md` — eight method rules
- `docs/decisions/0014-answer-notation-glyphs.md` — `answer-yours`, `answer-correct`
- `docs/decisions/0015-golden-lesson-reference-template.md` — template and known limits
- `docs/decisions/0016-pitch-size-glyphs.md` — `frame` prop, `constrain`
- `docs/decisions/0017-content-record-trust.md` — `--manual-check`, `read` field
- `docs/decisions/0018-unship-keeps-frozen-ids.md`
- `docs/decisions/0019-unsuitable-sources.md` — `source-suitable`
- `docs/decisions/0020-pfsa-list-own-unit.md` — T0-06 path
- `docs/decisions/0021-inkworks-layer-phase-7-visuals.md` — `InkTrace`, lazy chunks, budgets never raised

### Design and authoring
- `docs/DESIGN.md` §1 (voice), §3.6 (motion), §4 (Pitch Standard), §5 (interactions), §6 (templates), §8 (quality bar)
- `docs/lesson-playbook.md` — every lesson plan cites it

### Prior phases
- `.planning/phases/05-content-engine-app-shell-deploy/05-CONTEXT.md`
- `.planning/phases/06-learner-experience-progress/06-CONTEXT.md` — D-34..D-37 (days, low energy), D-41 (`watch-gym` attempts), D-50
- `.planning/phases/07-golden-lesson-track-0/07-CONTEXT.md` — golden lesson, activities pattern D-36
- `.planning/phases/03-pitch-standard-data-pipeline/03-CONTEXT.md` — Scene format, recipes, immutable versions

### Research and content inputs
- `research/concept-map.json`, `research/curriculum-config.json`, `research/CURRICULUM_DRAFT.md` — Track 1 and Track 4 concepts and order
- `research/laws-of-the-game/findings.md`, `visual_ideas.md` — offside line, position vs offence, VAR, edition tags
- `research/pitch-geometry/findings.md`
- `research/positions-and-numbering/findings.md`
- `research/formations/findings.md`, `visual_ideas.md` — Tactics Board v1 ideas
- `research/tactics-history/findings.md`, `visual_ideas.md` — scrubbable timeline, offside 1925/1990
- `research/how-analysts-watch/findings.md` — Watch Gym questions and habits
- `research/pl-data-sources/coverage-matrix.json` — what open PL data holds
- `research/SOURCE_REGISTRY.json` — `src-ifab-laws-2026-27`, `src-ifab-law-changes-2026-27`, `src-ifab-offside`, `src-ifab-history-offside-law`, `src-ifab-history-back-pass-law`, `src-pl-laws-2026-27`, `src-pl-handbook-2026-27`, `src-pl-saot-explainer`, `src-pfsa-course-list` (never fetched by agents)
- `public/data/catalog.json` — published scene `wyscout/v1-809b8aff1fda`
- `pipeline/src/klopp_pipeline/recipes/wyscout_goal.py` — the recipe the new `wyscout-clips` recipe extends

### External (checked 2026-11-30)
- IFAB Law changes 2026/27: https://theifab.com/law-changes/latest/ (effective 1 July 2026)
- IFAB news on 2026/27 measures and offside trials: https://www.theifab.com/news/the-ifab-introduces-further-measures-to-improve-match-flow-and-player-behaviour
- Premier League on 2026/27 Laws: https://www.premierleague.com/en/news/4688755/whats-new-in-202627-laws-of-the-game

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/interactions/` registry and `tap-pitch` (grading in metres, cells), `drag-player`, `arrange-shape`, `quiz-choice`, `predict-then-reveal`, `scene-playback`, `pitch-size` (drag corner with `constrain`, steppers fallback) — templates for the new interactions and the pitch panel.
- `src/pitch/` (Pitch Standard, `useDraggableEntity`, inverse transform, glyph registries incl. answer and size), `src/inkworks/InkTrace.tsx`.
- `src/scene/schema.ts` — Scene kinds `authored`, `board`, `quiz-answer`, `reconstruction`; `src/scene/fixtures/board.json` is a saved-board example; `src/scene/playback/` (store, loop, PlaybackBar, keys) for clip playback.
- `src/progress/schema.ts` — `watch-gym` attempt kind with `clipId`, `tap`, `errorM` already defined; settings rows pattern (placement, goals) for `boards`.
- `src/content/nextAction.ts`, `homeAction.ts`, session route — low-energy picker to extend (D-36).
- `src/routes/tracks/ChapterPage.tsx`, `TrackPage.tsx` — part page to render chapter sections and chapter-end rows; Track 0 `activities.json` pattern for `/board` and `/timeline` entries.
- `scripts/validate-content.ts`, `scripts/lib/content/rules/`, `scripts/check-frozen.ts`, `scripts/check-bundle.ts`, `verify-content.ts`, `npm run review:screens`, `npm run report:roles`, `npm run content:freeze`.
- `content/tracks/t01-the-game/part-a/pitch-dimensions/` — reference lesson to copy.

### Established Patterns
- JSON Schema + Zod mirror + parity test for every content file; frozen ids; additive-only changes.
- Separate verifier writes `verification.json`; Opus for regulation claims; validator rejects shippable without a current record.
- Study and Vercel builds ship only `shipped` content; walker build adds fixtures and drafts.
- Pipeline versions are immutable and hashed; only `public/data/wyscout/**` and `public/data/dfl/**` may ship (deny-manifest).
- Ports: 5173 never used by automation; 4173 study, 4174 walker. No python runs by agents.

### Integration Points
- `src/routes.ts`: `/board`, `/timeline`, `/watch-gym`, `/watch-gym/:missionId`, chapter-end route under the part page.
- `src/progress/schema.ts`, `schemas/progress-export.schema.json`: additive `boards` settings row.
- `virtual:tnk-lessons` / content selection: Watch Gym missions, chapters, formations, timeline selected by status.
- `public/data/catalog.json`: new Wyscout dataset version after the learner's data run.

</code_context>

<specifics>
## Specific Ideas

- Offside demo readout uses the Law's own cases: level is onside; behind the ball, in own half, and from a throw-in, goal kick or corner are never offside; arms and hands never count.
- The timeline's offside-line marker jumps at 1925 (three defenders to two) and 1990 (level is onside), with the 1992 back-pass rule shown.
- Conte's Chelsea 2016/17 (back three in possession, back five without the ball) is a candidate Premier League example for formation-vs-structure (`research/formations/visual_ideas.md`).
- Watch Gym questions fit event data: "Which flank did the attack come from?", "Where was the shot taken from?", "Which restart was this?"
- Model scout answers stay short: 2-3 points, each sourced.

</specifics>

<deferred>
## Deferred Ideas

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

</deferred>

---

*Phase: 08-track-1-watch-gym-level-1*
*Context gathered: 2026-11-30*

## Scope split (2026-11-30, after research)

08-RESEARCH.md measured about 40-46 plans for the whole of Track 1 and Watch Gym Level 1. Following its recommendation (Open Question 1), the work is split into three phases, each ending with a PR to main. All decisions above stay locked and apply to all three; Phases 8.1 and 8.2 read this file as their CONTEXT.

- **Phase 8 (this phase):** budget and CI headroom (O(1) lesson index, walker shards), gap closing (rule dates, authored-scene home, windowed clock, unit kinds, activities), ADR 0022 chapters and ADR 0023 glyphs, Watch Gym schema and fixtures (WG-04), `wyscout-moments` recipe and learner data checkpoint, `pitch-explorer`, Watch Gym player, panel, routes and low-energy clip (WG-01..03), missions on the published scene, Chapter 1 and Chapter 2 with their chapter ends. Requirements: T1-02, WG-01..04.
- **Phase 8.1:** `offside-line` (position and offence), Chapter 3, Chapter 4, re-pointing to new clips, T0-06 checkpoint. Requirements: T1-01, T1-03, T0-06.
- **Phase 8.2:** formation library, Tactics Board v1 and `/board`, Chapter 5, timeline data, `tactics-timeline` and `/timeline`, Chapter 6, Milestone 1 close-out. Requirements: T1-04, T1-05, T1-06.
