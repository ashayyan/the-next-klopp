# Phase 6: Learner Experience & Progress - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 6 turns the Phase 5 lesson frame into the learner-facing runtime and adds a quiet, honest, local progress system:

- the Lesson Loop runtime with a time estimate and resume from the last checkpoint (LRN-01, LRN-04)
- tappable glossary terms that open a visual card (LRN-02)
- focus mode that keeps only the current step (LRN-03)
- answers by tapping the pitch and by arranging a shape, beside multiple choice (LRN-05)
- "I'm confused here" on every screen, saved with its location to a local feedback file the build agents read (LRN-06)
- keyboard, reduced motion, colour-blind-safe palettes and captions across the runtime (LRN-07)
- local storage in IndexedDB with JSON export and import (PROG-01)
- an FSRS review queue with a daily cap and quiet rescheduling of overflow (PROG-02)
- mastery rings, track badges, "days learned this month" and an all-time total, with no streak in the data model (PROG-03)
- a one-tap 3 to 5 minute low-energy session that counts as a full day (PROG-04)
- a warm welcome back with one easy first step after any gap (PROG-05)
- every prediction and answer recorded per skill (PROG-06)

Out of scope: real curriculum lessons, the golden lesson, app tour, placement diagnostic and goals page (Phase 7); Watch Gym player and clips, Tactics Board v1 (Phase 8); the "eye improving" history view (only the data is recorded now). Phase 6 proves everything on fixture lessons.

Requirements: LRN-01, LRN-02, LRN-03, LRN-04, LRN-05, LRN-06, LRN-07, PROG-01, PROG-02, PROG-03, PROG-04, PROG-05, PROG-06.

</domain>

<decisions>
## Implementation Decisions

The learner delegated every grey area to Claude for this autonomous run. Every answer below is the recommended option, grounded in the evidence listed under Specific Ideas. The decisions in 05-CONTEXT (lesson spec v1, Lesson Loop stage order, interaction registry with fallback and oracle, generic walker, study/dev build split) carry forward unchanged.

### Storage and data model (PROG-01)
- **D-01:** Dexie 4.4.7 + `dexie-react-hooks` 4.4.0 + `dexie-export-import` 4.4.2 (ADR 0003, exact pins through the Phase 4 dependency gate). One database `tnk`, schema `version(1)` from the first release, with an upgrade test for every later version. — **Reversibility:** one-way — the schema lives on the learner's machine; any change needs a Dexie migration and an export-format version.
- **D-02:** Tables in v1: `settings` (key/value), `lessonProgress` (per lesson: lessonVersion, current stepId, done step ids, startedAt, finishedAt), `cards` (FSRS card state with `modelVersion`, item ref, skills), `reviewLogs` (every FSRS revlog, never deleted), `attempts` (every answer: predict, quiz, review, tap-pitch, arrange-shape, later watch-gym), `studyDays` (local date key, units done, minutes, `lowEnergy` flag), `notes`, `feedback`. Dates stored as ISO strings behind one adapter (ADR 0003).
- **D-03:** No streak field anywhere. A schema test walks every Dexie table definition, the export JSON Schema and the Zod types and fails on any key matching `/streak|consecutive|missed|overdue|backlog/i`. `studyDays` stores days, never runs of days.
- **D-04:** Export is `dexie-export-import` JSON wrapped with a `meta` row (`format: "tnk-progress"`, `exportSchemaVersion: 1`, `appVersion`, `exportedAt`). Import validates every table's rows with Zod before writing, shows the counts it will restore in a confirm dialog, then clears and replaces (a fresh profile is the target case). Merge import is deferred. A JSON Schema `schemas/progress-export.schema.json` mirrors the Zod schema with the usual parity test. — **Reversibility:** costly — exported files in the learner's hands must stay importable; later versions add an upgrade step, never drop v1.
- **D-05:** Call `navigator.storage.persist()` once on first write. The progress page shows a quiet "Last backup: {date}" line and an Export button; after 14 days without an export the line gains one calm sentence. No modal, no nag on other pages.
- **D-06:** Ephemeral UI state (focus mode while toggling, the session runner, scene clock) stays in Zustand; anything that must survive a restart goes to Dexie. Theme stays in localStorage as Phase 4 built it.
- **D-07:** One clock module (`now()`) used by progress, FSRS and day counting, so tests and the walker can move time. The walker build (`VITE_INCLUDE_FIXTURES=1`) exposes a setter; the study and Vercel builds do not (check-bundle marker).
- **D-08:** A day is the local calendar date with a 04:00 rollover (late-night study counts for the day it started), computed in the learner's time zone.

### Lesson runtime, time estimate and resume (LRN-01, LRN-04)
- **D-09:** The runtime keeps the Phase 5 stage order and frame. Phase 6 adds persistence: every screen change writes `lessonProgress.stepId` and the done set. Every screen is a checkpoint (screens are under 60 words, so losing one is cheap).
- **D-10:** Reopening an unfinished lesson opens at the saved screen with a one-line note "Picked up where you left off" and a quiet "Start from the beginning" link. A saved step id the lesson no longer has (lesson version changed) falls back to the first screen of the same stage, else screen 1; frozen step ids (CONT-06) make this rare.
- **D-11:** Time estimate: the lesson card and top bar show "About {durationMin} min" from the spec; inside the lesson the top bar shows "About {n} min left", computed from the share of remaining screens and rounded up to whole minutes. No countdown, no clock that ticks.
- **D-12:** The lock-in stage uses the spec's `quiz[]` (2 to 4 items per lesson, enforced by a validator rule `lock-in-count`). Answers there create FSRS cards (D-24).

### Glossary (LRN-02)
- **D-13:** Terms live in `content/glossary.json` (JSON Schema `schemas/glossary.schema.json` + Zod mirror): `id`, `term`, `definition` (at most 30 words, validator rule), `sources[]` (registry ids, required because a definition is a factual claim), optional `concept` (concept-map id), optional `visual` (a scene file ref or a glyph id from the Pitch Standard), `aliases[]`. Additive-only after Phase 6 (frozen ids).
- **D-14:** Lesson MDX marks a term with `<Term id="…">words</Term>`, rendered by the existing `GlossaryTerm`. The validator fails an unknown id (rule `glossary-term`). Only terms a shipped lesson uses enter the study bundle (same virtual-module selection as ADR 0011).
- **D-15:** Phase 6 seeds only the terms the fixture lessons use. Real glossary entries arrive with Phase 7 and 8 lessons (Haiku drafts, verifier checks, per CLAUDE.md model routing).

### Focus mode (LRN-03)
- **D-16:** Focus mode hides exactly what DESIGN.md section 6 lists (step rail, lesson time, source line, Theme) and keeps step heading, body, visual, legend, controls, CTA, the focus switch and "I'm confused here". It persists per device in Dexie `settings` and applies to every lesson until switched off.
- **D-17:** No single-character keyboard shortcuts (WCAG 2.1.4); focus mode is a switch in the tab order. Glossary cards still open in focus mode.

### Pitch answers (LRN-05)
- **D-18:** Two new registered interactions, each with props schema, text fallback and walker oracle (CONT-03): `tap-pitch` (tap a point or zone on the Pitch Standard; graded by a zone polygon or a distance tolerance in canonical metres; fallback: pick the zone from a labelled list or a 6 x 4 grid of named cells) and `arrange-shape` (drag N discs into a shape; graded by optimal one-to-one matching of discs to target spots with a per-player tolerance in metres; fallback: the DragTable pattern, each player placed by grid cell). Both reuse `useDraggableEntity`, the inverse transform and keyboard nudge from Phase 3.
- **D-19:** Quiz items gain the types `tap-pitch` and `arrange-shape` as an additive change to the lesson spec v1 enum (CONT-06 allows additions). The answer key is in canonical metres, so it survives orientation changes (horizontal/vertical).
- **D-20:** Reveal follows DESIGN.md motion: the answer marker draws in over `--duration-draw`, the learner's answer stays visible, the gap is named in words ("About 6 m short of the spot"), no shake or confetti.

### "I'm confused here" (LRN-06)
- **D-21:** Every note is written to Dexie `feedback` first. A Vite plugin adds `POST /__tnk/feedback` on both the dev server and the local preview server (`configureServer` and `configurePreviewServer`), which appends one JSON line to `feedback/<YYYY-MM>.jsonl` (already git-ignored). The plugin accepts only localhost requests, validates the body with Zod, caps the note at 1,000 characters and the file at a size limit. It is absent from the Vercel build, where notes stay in Dexie and travel through export; `npm run feedback:import -- <export.json>` appends them to `feedback/`.
- **D-22:** A feedback record holds: id, createdAt, route, lessonId, lessonVersion, stepId, stage, interaction id, scene `t` when a scene is on screen, focus mode, theme, viewport width, app version, and the note. No name, no account, nothing from outside the app.
- **D-23:** The button keeps its Phase 4 look; the honest helper text changes to say where the note goes ("Saved on this computer for the build team to read").

### Review queue and FSRS (PROG-02)
- **D-24:** ts-fsrs 6.0.1 through one adapter module. Model FSRS-6 selected explicitly (`version: 'FSRS-6'` on `DefaultScheduler`, or `FSRS6Model` if the option name differs; the planner confirms in the API reference). `modelVersion` is stored on every card and every log row; logs are kept so a later move to FSRS-7 can rebuild state from history. Reason: FSRS-6 schedules whole days, which fits a "today" queue; FSRS-7 returns fractional-day intervals and its maturity is not independently verified. — **Reversibility:** costly — changing the model means replaying every review log.
- **D-25:** Parameters: `desiredRetention` 0.9, `enableFuzz` true, `maximumInterval` 365 days, short-term learning steps off (the lesson itself is the first exposure, reviews start the next day). Default weights; weight training is deferred.
- **D-26:** Grading is automatic from correctness, no four-button self-rating: correct = Good, wrong = Again. A correct answer after "Show the answer" counts as Again. This keeps each review to one decision.
- **D-27:** One card per lock-in quiz item, created when the lesson's lock-in screen is answered; the in-lesson answer is the card's first review.
- **D-28:** Daily cap 15 reviews (setting, range 5 to 30). When more are due, today's queue takes the 15 with the lowest current retrievability; the rest keep their FSRS memory state and get a new `due` spread over the next days at no more than the cap per day. Nothing shows the number left over, anywhere.
- **D-29:** Queue order interleaves: consecutive cards come from different lessons, and from different tracks when possible.
- **D-30:** The review screen follows the DESIGN.md Review template: "Card 4 of 12 today", one card, feedback in icon and words, "Stop for today" always available and counted as a valid day. When the capped queue ends: "Done for today" and one next step; no "keep going" into tomorrow's cards.

### Progress visuals (PROG-03)
- **D-31:** A `/progress` page and a compact summary on home. Concept state comes from FSRS stability, which does not drop while the learner is away: `new` (no cards), `learning`, `secure` (every card of the concept has stability at least 21 days). A lesson's mastery ring shows the share of its cards secure and learning; a chapter ring aggregates its lessons. Rings never shrink because time passed.
- **D-32:** A track badge is earned when every shipped lesson in the track is finished, and is never taken away. A newly shipped lesson in a finished track shows as "new lesson", not as a lost badge.
- **D-33:** "Days learned this month: N" beside "All-time: M days". No calendar grid, no run length, no gaps drawn.
- **D-34:** A day counts when the learner completes any one unit: a lesson screen past the hook, one review answered, or a low-energy session. No minimum minutes.

### Low-energy session (PROG-04)
- **D-35:** Home shows one quiet secondary button "Short session, about 4 min" next to the one primary action. One tap starts it, with no setup.
- **D-36:** Content, in order of preference: up to 6 due review cards (lowest retrievability first); if none are due, the next lesson when its spec says `effort: "low"` and 5 minutes or less; otherwise up to 4 early reviews of learned cards (FSRS handles early review). Never a new hard lesson.
- **D-37:** The session ends when its items are done, or the learner taps "That's enough"; either way the day counts in full and `studyDays.lowEnergy` is set. No visible timer.

### Welcome back and recap (PROG-05)
- **D-38:** On any visit on a new day after the last study day, home shows a recap card in place of the plain next action: "Last time: {lesson title}, {stage} screen {n}", and one easy first step (resume that screen, or 3 review cards). After 7 days or more the heading becomes "Welcome back". The number of days away is never shown or stored as a gap.
- **D-39:** The overflow rescheduling of D-28 runs at that moment, before the queue is built.
- **D-40:** Copy lint gains banned phrases in learner-facing strings: "missed", "streak", "overdue", "behind", "in a row", "you haven't", "backlog", "catch up".

### Per-skill recording (PROG-06)
- **D-41:** Every answer writes an `attempts` row: kind, lessonId, lessonVersion, itemId or stepId, skills (the lesson's concept and competency ids, or the item's own `skills[]`, an additive optional field), correct, error in metres for pitch answers, time to answer, the prediction text or choice id, at. Phase 8 Watch Gym answers use the same row with kind `watch-gym` and a clip id; a fixture proves the shape fits with no schema change.

### Accessibility and captions (LRN-07)
- **D-42:** Keyboard, reduced motion and the palette gate already run in the walker; Phase 6 adds the new screens (review, progress, home recap, import dialog) to the walker and `review:screens`, plus a keyboard-only pass of `tap-pitch` and `arrange-shape` through their fallbacks.
- **D-43:** Captions: every moving visual has a caption line under it that states the current phase in words and changes with the driver value (an `aria-live="polite"` region that speaks only on step and scrub, not every frame during play). A `captions` setting, on by default. Video clips (Phase 8) will use WebVTT tracks; the same setting controls them.

### Inkworks method in Phase 6 (ADR 0012)
- **D-44:** Predict-then-reveal, tap-pitch and arrange-shape scenes take one driver value: the answer state plus the scene `t`. The reveal is a step the learner presses, never a timer; under reduced motion it swaps at once.
- **D-45:** Honest phases: a scene in a predict step pauses at a phase boundary taken from the football (the event before the decision), and the caption names that phase.
- **D-46:** One meaning per colour: the learner's answer and the correct answer use two distinct tokens plus two shapes (ring for "your answer", filled marker for "the answer"), the same in pitch, legend, caption and feedback text.
- **D-47:** Numbered callouts on reveal (at most 3), laid out to clear discs and each other, with a compact list at 375 px.
- **D-48:** Progress visuals obey the same rules: rings and counts are static (no count-up, no fill animation the learner did not start), every ring has its number in text, colour from the data scales, rounding stated when used.
- **D-49:** 3D is not used in Phase 6. The Inkworks kit's Python tools (`smoke.py`, `shoot.py`, `record.py`, `new_project.py`, `serve.py`) are not used in this repo; Playwright and `review:screens` do that job, and no python runs.

### Home next action
- **D-50:** `nextAction()` keeps its signature and gets real progress. Home shows exactly one primary action, chosen in this order: resume an unfinished lesson; today's reviews when any are due; the next lesson whose prerequisites are finished. The low-energy button is the only secondary action.

### Decided autonomously
- [Layout] `src/progress/` (db, adapters, fsrs, queue, days, export), `src/routes/progress/`, `src/routes/review/`, `src/interactions/tap-pitch/`, `src/interactions/arrange-shape/`, `scripts/lib/feedback/` (Vite plugin) — cheap to move.
- [Tooling] `fake-indexeddb` (exact pin, legitimacy gate) for Vitest; `ts-fsrs` 6.0.1 exact.
- [Process] Order: clock + Dexie schema + export/import → lesson progress and resume → feedback plugin and button → glossary and focus mode → FSRS adapter, queue and review route → pitch answer interactions → progress page, days, badges → low-energy and welcome back → walker and review:screens coverage.

### Claude's Discretion
- Exact wording of recap, welcome-back and done-for-today lines within the DESIGN.md voice rules.
- Grid cell naming for pitch fallbacks, tolerance defaults per interaction (props override).
- Visual layout of the progress page inside the floodlit stage.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md` — Phase 6 goal, 5 success criteria, research flag (FSRS-6 vs FSRS-7, cap defaults), and the ADR 0012 cross-cutting constraint line above Phase 6
- `.planning/REQUIREMENTS.md` — LRN-01..07, PROG-01..06
- `.planning/PROJECT.md` — Lesson Loop, honest gamification, low-energy and welcome-back rules
- `.claude/CLAUDE.md` — stack decisions 1 (motion), 3 (Dexie), 4 (SRS ts-fsrs, FSRS-6, cap, no overdue counter), 7 (no COOP/COEP), 10 (testing), 12 (Windows scripts)

### Decisions (ADRs)
- `docs/decisions/0003-dexie-indexeddb-storage.md` — Dexie, export/import as sync, persist(), ISO dates behind one adapter
- `docs/decisions/0005-study-dev-server-split.md` — ports and per-origin databases
- `docs/decisions/0009-pitch-layer-api.md` — pitch layers, drag, inverse transform
- `docs/decisions/0011-lessons-as-data.md` — spec v1 frozen, additive changes, build-time selection
- `docs/decisions/0012-inkworks-method.md` — the eight method rules for every moving visual

### Design
- `docs/DESIGN.md` §1 (anti-slop, voice), §3.6 (motion, reduced motion), §4 (Pitch Standard), §5 (interaction rules, Quiz/Flashcards/Spaced-Repetition Review entry), §6 (focus mode, Review template), §8 (quality bar, review:screens)

### Prior phases
- `.planning/phases/05-content-engine-app-shell-deploy/05-CONTEXT.md` — runtime frame, registry, walker, build split
- `.planning/phases/05-content-engine-app-shell-deploy/05-UI-SPEC.md` — lesson runtime and shell copy
- `.planning/phases/04-design-direction-system/04-CONTEXT.md` and `04-UI-SPEC.md` — primitives incl. focus toggle, confusion button, glossary card, progress ring, badge
- `.planning/phases/03-pitch-standard-data-pipeline/03-CONTEXT.md` — canonical metres, Scene format, playback clock

### Research and evidence
- `research/learning-science-adhd/findings.md` and `research/learning-science-adhd/sources.json` — retrieval, spacing, pretesting, rewards, streaks (contested)
- `research/concept-map.json` — concept ids and summaries (skills for PROG-06, glossary concept links)
- `schemas/lesson.schema.json`, `src/schemas/lesson.ts` — quiz item schema to extend additively

### External
- Inkworks skill: `C:\Users\MrrightClick\.agents\skills\inkworks\SKILL.md`, `references/look.md`, `references/lessons.md` (method only; look and Python tools not adopted)
- ts-fsrs README and guides: https://github.com/open-spaced-repetition/ts-fsrs , https://open-spaced-repetition.github.io/ts-fsrs/guide/model

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/content/runtime/LessonFrame.tsx`, `context.ts`, `stages.ts`, `StepNav.tsx`, `LessonComplete.tsx`: the frame already tracks `?step=`, a done set and a per-visit `visit` map; Phase 6 backs them with Dexie.
- `src/content/nextAction.ts`: pure selector built so Phase 6 can pass real progress.
- `src/ui/lesson/`: `ShellBar` (has `focus`/`onFocusChange` props waiting for Phase 6), `FocusToggle`, `ConfusionButton` (note popover that does not save yet), `GlossaryCard`/`GlossaryTerm`, `ProgressRing`, `Badge`, `QuizOption`, `StepRail`.
- `src/interactions/registry.ts` + `schemas.ts` + `tests/oracles/*`: register `tap-pitch` and `arrange-shape` the same way; `drag-player` (`DragPlayer`, `DragTable`) is the template for drag plus text fallback; `predict-then-reveal` for the reveal step.
- `src/pitch/` (`Pitch`, `useDraggableEntity`, `drag.ts`, `nudgeTracker.ts`, `view.ts`, glyphs, legend) and `src/scene/playback/` (Zustand clock store, `PlaybackBar`).
- `tests/walker/` (walker spec, drivers, motion, perf) and `scripts/lib/content/rules/` (validator rules) for new rules `lock-in-count`, `glossary-term`, glossary definition length.
- `scripts/lib/content/vite-plugin.ts` (`virtual:tnk-lessons`) to carry the glossary slice.

### Established Patterns
- JSON Schema + Zod mirror + parity test; generated files with `--check`; Node scripts run as `node file.ts`.
- Study/Vercel builds include shipped lessons only; fixtures build to `dist-walker/` with `VITE_INCLUDE_FIXTURES=1`; `check-bundle` markers keep dev-only code out.
- Ports: 5173 dev (learner may hold it, never use in automation), 4173 study, 4174 walker.
- `feedback/` is already git-ignored and covered by `scripts/deploy-config.test.ts` and `scripts/repo-files.test.ts`.

### Integration Points
- `src/routes.ts`: add `/review`, `/progress`, session route for low energy.
- `src/routes/home.tsx`: recap card, one primary action, low-energy button.
- `vite.config.ts`: feedback plugin (serve + preview).
- `package.json`: dexie, dexie-react-hooks, dexie-export-import, ts-fsrs, fake-indexeddb (dev).
- No Dexie, ts-fsrs or IndexedDB code exists yet.

</code_context>

<specifics>
## Specific Ideas

Evidence behind the decisions (most learning-science studies did not sample ADHD; extrapolation is labelled in `research/learning-science-adhd/findings.md`):

- Retrieval practice and spacing are the two high-utility techniques (Dunlosky et al. 2013; Agarwal et al. 2021; Cepeda et al. 2006) — D-12, D-24..D-30. Retrieval helped students with ADHD as much as controls in one small study (Minear et al. 2023), and adults with ADHD under-use self-testing (Knouse et al. 2011), so the app schedules it for them.
- Pretesting: a wrong guess before study still improves later learning (Richland et al. 2009) — predict screens record every guess and never punish it (D-41, D-20).
- Interleaving: moderate overall effect, Hedges' g = 0.42 over 59 studies, strongest for similar categories (Brunmair and Richter 2019, Psychological Bulletin, doi 10.1037/bul0000209, https://pubmed.ncbi.nlm.nih.gov/31556629/) — D-29.
- FSRS desired retention: workload rises steeply as retention rises, with a learner-specific minimum (FSRS wiki "The optimal retention", https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention); 0.9 is the library default and a safe start for one learner with a cap — D-25, D-28.
- FSRS-7 defaults in ts-fsrs v6, uses 34 weights and fractional-day intervals; FSRS-6 returns whole days (ts-fsrs model guide, https://open-spaced-repetition.github.io/ts-fsrs/guide/model; README options `desiredRetention`, `maximumInterval`, `enableFuzz`, `learningSteps`, `https://raw.githubusercontent.com/open-spaced-repetition/ts-fsrs/main/packages/fsrs/README.md`) — D-24, D-25.
- Missing one day did not materially affect habit formation (Lally et al. 2010, European Journal of Social Psychology 40(6), https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit); a broken streak can trigger the "what the hell" abandonment pattern (secondary: https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs) — D-03, D-33, D-38, D-40.
- Expected tangible rewards lower intrinsic motivation while competence feedback raises it (Deci et al. 1999); streaks are contested in the project's own findings — D-31..D-33 use competence (stability), not points.
- Fresh-start effect: temporal landmarks such as a new week or month raise goal pursuit by moving past lapses into an earlier "mental account" (Dai, Milkman and Riis 2014, Management Science 60(10), https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf) — D-33 "this month", D-38 welcome back as a new start.
- Resuming an interrupted task costs time that grows with the interruption, and a visible cue of where you were shortens it (Altmann and Trafton memory-for-goals; Monk, Trafton and Boehm-Davis 2008, https://www.interruptions.net/literature/Altmann-CogSci02.pdf) — D-09, D-10, D-38 recap names the exact screen.
- Delay discounting is moderately stronger in ADHD (Faraone et al. 2021): quick feedback inside the lesson, one decision per review card (D-26).
- Session length rules of thumb have thin support (Bradbury 2016), so any session length counts (D-34, D-37).

</specifics>

<deferred>
## Deferred Ideas

- "Eye improving" history view over the `attempts` data — Phase 8 or later (data recorded now).
- FSRS weight training from the learner's logs (`@open-spaced-repetition/binding`) — after enough reviews exist.
- Merge import (combine two profiles) — later; v1 import replaces.
- Optional if-then planning prompt for low-motivation days (Gollwitzer 2006; ADHD evidence thin) — not in Phase 6 requirements; backlog.
- Reminders or notifications — not in scope; would need learner consent and a design for no-guilt wording.
- Audio notes (Speak-It Coach Blobs in Dexie) — later phase.
- App tour and placement diagnostic — Phase 7.

</deferred>

---

*Phase: 06-learner-experience-progress*
*Context gathered: 2026-11-29*
