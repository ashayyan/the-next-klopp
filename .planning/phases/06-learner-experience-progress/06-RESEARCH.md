# Phase 6: Learner Experience & Progress - Research

**Researched:** 2026-11-29
**Domain:** Local-first learner runtime on a Vite 8 / React 19 SPA: Dexie 4 storage and JSON backup, ts-fsrs 6 review queue (FSRS-6), pitch-answer interactions (tap, arrange) on the existing SVG Pitch, a dev/preview feedback endpoint, and a no-guilt progress surface.
**Confidence:** HIGH on the library APIs (read from the installed packages and run), MEDIUM on cap tuning and browser storage behaviour (simulation and docs, not field data).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

The learner delegated every grey area to Claude for this autonomous run. Every answer below is the recommended option, grounded in the evidence listed under Specific Ideas. The decisions in 05-CONTEXT (lesson spec v1, Lesson Loop stage order, interaction registry with fallback and oracle, generic walker, study/dev build split) carry forward unchanged.

#### Storage and data model (PROG-01)
- **D-01:** Dexie 4.4.7 + `dexie-react-hooks` 4.4.0 + `dexie-export-import` 4.4.2 (ADR 0003, exact pins through the Phase 4 dependency gate). One database `tnk`, schema `version(1)` from the first release, with an upgrade test for every later version. — **Reversibility:** one-way — the schema lives on the learner's machine; any change needs a Dexie migration and an export-format version.
- **D-02:** Tables in v1: `settings` (key/value), `lessonProgress` (per lesson: lessonVersion, current stepId, done step ids, startedAt, finishedAt), `cards` (FSRS card state with `modelVersion`, item ref, skills), `reviewLogs` (every FSRS revlog, never deleted), `attempts` (every answer: predict, quiz, review, tap-pitch, arrange-shape, later watch-gym), `studyDays` (local date key, units done, minutes, `lowEnergy` flag), `notes`, `feedback`. Dates stored as ISO strings behind one adapter (ADR 0003).
- **D-03:** No streak field anywhere. A schema test walks every Dexie table definition, the export JSON Schema and the Zod types and fails on any key matching `/streak|consecutive|missed|overdue|backlog/i`. `studyDays` stores days, never runs of days.
- **D-04:** Export is `dexie-export-import` JSON wrapped with a `meta` row (`format: "tnk-progress"`, `exportSchemaVersion: 1`, `appVersion`, `exportedAt`). Import validates every table's rows with Zod before writing, shows the counts it will restore in a confirm dialog, then clears and replaces (a fresh profile is the target case). Merge import is deferred. A JSON Schema `schemas/progress-export.schema.json` mirrors the Zod schema with the usual parity test. — **Reversibility:** costly — exported files in the learner's hands must stay importable; later versions add an upgrade step, never drop v1.
- **D-05:** Call `navigator.storage.persist()` once on first write. The progress page shows a quiet "Last backup: {date}" line and an Export button; after 14 days without an export the line gains one calm sentence. No modal, no nag on other pages.
- **D-06:** Ephemeral UI state (focus mode while toggling, the session runner, scene clock) stays in Zustand; anything that must survive a restart goes to Dexie. Theme stays in localStorage as Phase 4 built it.
- **D-07:** One clock module (`now()`) used by progress, FSRS and day counting, so tests and the walker can move time. The walker build (`VITE_INCLUDE_FIXTURES=1`) exposes a setter; the study and Vercel builds do not (check-bundle marker).
- **D-08:** A day is the local calendar date with a 04:00 rollover (late-night study counts for the day it started), computed in the learner's time zone.

#### Lesson runtime, time estimate and resume (LRN-01, LRN-04)
- **D-09:** The runtime keeps the Phase 5 stage order and frame. Phase 6 adds persistence: every screen change writes `lessonProgress.stepId` and the done set. Every screen is a checkpoint (screens are under 60 words, so losing one is cheap).
- **D-10:** Reopening an unfinished lesson opens at the saved screen with a one-line note "Picked up where you left off" and a quiet "Start from the beginning" link. A saved step id the lesson no longer has (lesson version changed) falls back to the first screen of the same stage, else screen 1; frozen step ids (CONT-06) make this rare.
- **D-11:** Time estimate: the lesson card and top bar show "About {durationMin} min" from the spec; inside the lesson the top bar shows "About {n} min left", computed from the share of remaining screens and rounded up to whole minutes. No countdown, no clock that ticks.
- **D-12:** The lock-in stage uses the spec's `quiz[]` (2 to 4 items per lesson, enforced by a validator rule `lock-in-count`). Answers there create FSRS cards (D-24).

#### Glossary (LRN-02)
- **D-13:** Terms live in `content/glossary.json` (JSON Schema `schemas/glossary.schema.json` + Zod mirror): `id`, `term`, `definition` (at most 30 words, validator rule), `sources[]` (registry ids, required because a definition is a factual claim), optional `concept` (concept-map id), optional `visual` (a scene file ref or a glyph id from the Pitch Standard), `aliases[]`. Additive-only after Phase 6 (frozen ids).
- **D-14:** Lesson MDX marks a term with `<Term id="…">words</Term>`, rendered by the existing `GlossaryTerm`. The validator fails an unknown id (rule `glossary-term`). Only terms a shipped lesson uses enter the study bundle (same virtual-module selection as ADR 0011).
- **D-15:** Phase 6 seeds only the terms the fixture lessons use. Real glossary entries arrive with Phase 7 and 8 lessons (Haiku drafts, verifier checks, per CLAUDE.md model routing).

#### Focus mode (LRN-03)
- **D-16:** Focus mode hides exactly what DESIGN.md section 6 lists (step rail, lesson time, source line, Theme) and keeps step heading, body, visual, legend, controls, CTA, the focus switch and "I'm confused here". It persists per device in Dexie `settings` and applies to every lesson until switched off.
- **D-17:** No single-character keyboard shortcuts (WCAG 2.1.4); focus mode is a switch in the tab order. Glossary cards still open in focus mode.

#### Pitch answers (LRN-05)
- **D-18:** Two new registered interactions, each with props schema, text fallback and walker oracle (CONT-03): `tap-pitch` (tap a point or zone on the Pitch Standard; graded by a zone polygon or a distance tolerance in canonical metres; fallback: pick the zone from a labelled list or a 6 x 4 grid of named cells) and `arrange-shape` (drag N discs into a shape; graded by optimal one-to-one matching of discs to target spots with a per-player tolerance in metres; fallback: the DragTable pattern, each player placed by grid cell). Both reuse `useDraggableEntity`, the inverse transform and keyboard nudge from Phase 3.
- **D-19:** Quiz items gain the types `tap-pitch` and `arrange-shape` as an additive change to the lesson spec v1 enum (CONT-06 allows additions). The answer key is in canonical metres, so it survives orientation changes (horizontal/vertical).
- **D-20:** Reveal follows DESIGN.md motion: the answer marker draws in over `--duration-draw`, the learner's answer stays visible, the gap is named in words ("About 6 m short of the spot"), no shake or confetti.

#### "I'm confused here" (LRN-06)
- **D-21:** Every note is written to Dexie `feedback` first. A Vite plugin adds `POST /__tnk/feedback` on both the dev server and the local preview server (`configureServer` and `configurePreviewServer`), which appends one JSON line to `feedback/<YYYY-MM>.jsonl` (already git-ignored). The plugin accepts only localhost requests, validates the body with Zod, caps the note at 1,000 characters and the file at a size limit. It is absent from the Vercel build, where notes stay in Dexie and travel through export; `npm run feedback:import -- <export.json>` appends them to `feedback/`.
- **D-22:** A feedback record holds: id, createdAt, route, lessonId, lessonVersion, stepId, stage, interaction id, scene `t` when a scene is on screen, focus mode, theme, viewport width, app version, and the note. No name, no account, nothing from outside the app.
- **D-23:** The button keeps its Phase 4 look; the honest helper text changes to say where the note goes ("Saved on this computer for the build team to read").

#### Review queue and FSRS (PROG-02)
- **D-24:** ts-fsrs 6.0.1 through one adapter module. Model FSRS-6 selected explicitly (`version: 'FSRS-6'` on `DefaultScheduler`, or `FSRS6Model` if the option name differs; the planner confirms in the API reference). `modelVersion` is stored on every card and every log row; logs are kept so a later move to FSRS-7 can rebuild state from history. Reason: FSRS-6 schedules whole days, which fits a "today" queue; FSRS-7 returns fractional-day intervals and its maturity is not independently verified. — **Reversibility:** costly — changing the model means replaying every review log.
- **D-25:** Parameters: `desiredRetention` 0.9, `enableFuzz` true, `maximumInterval` 365 days, short-term learning steps off (the lesson itself is the first exposure, reviews start the next day). Default weights; weight training is deferred.
- **D-26:** Grading is automatic from correctness, no four-button self-rating: correct = Good, wrong = Again. A correct answer after "Show the answer" counts as Again. This keeps each review to one decision.
- **D-27:** One card per lock-in quiz item, created when the lesson's lock-in screen is answered; the in-lesson answer is the card's first review.
- **D-28:** Daily cap 15 reviews (setting, range 5 to 30). When more are due, today's queue takes the 15 with the lowest current retrievability; the rest keep their FSRS memory state and get a new `due` spread over the next days at no more than the cap per day. Nothing shows the number left over, anywhere.
- **D-29:** Queue order interleaves: consecutive cards come from different lessons, and from different tracks when possible.
- **D-30:** The review screen follows the DESIGN.md Review template: "Card 4 of 12 today", one card, feedback in icon and words, "Stop for today" always available and counted as a valid day. When the capped queue ends: "Done for today" and one next step; no "keep going" into tomorrow's cards.

#### Progress visuals (PROG-03)
- **D-31:** A `/progress` page and a compact summary on home. Concept state comes from FSRS stability, which does not drop while the learner is away: `new` (no cards), `learning`, `secure` (every card of the concept has stability at least 21 days). A lesson's mastery ring shows the share of its cards secure and learning; a chapter ring aggregates its lessons. Rings never shrink because time passed.
- **D-32:** A track badge is earned when every shipped lesson in the track is finished, and is never taken away. A newly shipped lesson in a finished track shows as "new lesson", not as a lost badge.
- **D-33:** "Days learned this month: N" beside "All-time: M days". No calendar grid, no run length, no gaps drawn.
- **D-34:** A day counts when the learner completes any one unit: a lesson screen past the hook, one review answered, or a low-energy session. No minimum minutes.

#### Low-energy session (PROG-04)
- **D-35:** Home shows one quiet secondary button "Short session, about 4 min" next to the one primary action. One tap starts it, with no setup.
- **D-36:** Content, in order of preference: up to 6 due review cards (lowest retrievability first); if none are due, the next lesson when its spec says `effort: "low"` and 5 minutes or less; otherwise up to 4 early reviews of learned cards (FSRS handles early review). Never a new hard lesson.
- **D-37:** The session ends when its items are done, or the learner taps "That's enough"; either way the day counts in full and `studyDays.lowEnergy` is set. No visible timer.

#### Welcome back and recap (PROG-05)
- **D-38:** On any visit on a new day after the last study day, home shows a recap card in place of the plain next action: "Last time: {lesson title}, {stage} screen {n}", and one easy first step (resume that screen, or 3 review cards). After 7 days or more the heading becomes "Welcome back". The number of days away is never shown or stored as a gap.
- **D-39:** The overflow rescheduling of D-28 runs at that moment, before the queue is built.
- **D-40:** Copy lint gains banned phrases in learner-facing strings: "missed", "streak", "overdue", "behind", "in a row", "you haven't", "backlog", "catch up".

#### Per-skill recording (PROG-06)
- **D-41:** Every answer writes an `attempts` row: kind, lessonId, lessonVersion, itemId or stepId, skills (the lesson's concept and competency ids, or the item's own `skills[]`, an additive optional field), correct, error in metres for pitch answers, time to answer, the prediction text or choice id, at. Phase 8 Watch Gym answers use the same row with kind `watch-gym` and a clip id; a fixture proves the shape fits with no schema change.

#### Accessibility and captions (LRN-07)
- **D-42:** Keyboard, reduced motion and the palette gate already run in the walker; Phase 6 adds the new screens (review, progress, home recap, import dialog) to the walker and `review:screens`, plus a keyboard-only pass of `tap-pitch` and `arrange-shape` through their fallbacks.
- **D-43:** Captions: every moving visual has a caption line under it that states the current phase in words and changes with the driver value (an `aria-live="polite"` region that speaks only on step and scrub, not every frame during play). A `captions` setting, on by default. Video clips (Phase 8) will use WebVTT tracks; the same setting controls them.

#### Inkworks method in Phase 6 (ADR 0012)
- **D-44:** Predict-then-reveal, tap-pitch and arrange-shape scenes take one driver value: the answer state plus the scene `t`. The reveal is a step the learner presses, never a timer; under reduced motion it swaps at once.
- **D-45:** Honest phases: a scene in a predict step pauses at a phase boundary taken from the football (the event before the decision), and the caption names that phase.
- **D-46:** One meaning per colour: the learner's answer and the correct answer use two distinct tokens plus two shapes (ring for "your answer", filled marker for "the answer"), the same in pitch, legend, caption and feedback text.
- **D-47:** Numbered callouts on reveal (at most 3), laid out to clear discs and each other, with a compact list at 375 px.
- **D-48:** Progress visuals obey the same rules: rings and counts are static (no count-up, no fill animation the learner did not start), every ring has its number in text, colour from the data scales, rounding stated when used.
- **D-49:** 3D is not used in Phase 6. The Inkworks kit's Python tools (`smoke.py`, `shoot.py`, `record.py`, `new_project.py`, `serve.py`) are not used in this repo; Playwright and `review:screens` do that job, and no python runs.

#### Home next action
- **D-50:** `nextAction()` keeps its signature and gets real progress. Home shows exactly one primary action, chosen in this order: resume an unfinished lesson; today's reviews when any are due; the next lesson whose prerequisites are finished. The low-energy button is the only secondary action.

#### Decided autonomously
- [Layout] `src/progress/` (db, adapters, fsrs, queue, days, export), `src/routes/progress/`, `src/routes/review/`, `src/interactions/tap-pitch/`, `src/interactions/arrange-shape/`, `scripts/lib/feedback/` (Vite plugin) — cheap to move.
- [Tooling] `fake-indexeddb` (exact pin, legitimacy gate) for Vitest; `ts-fsrs` 6.0.1 exact.
- [Process] Order: clock + Dexie schema + export/import → lesson progress and resume → feedback plugin and button → glossary and focus mode → FSRS adapter, queue and review route → pitch answer interactions → progress page, days, badges → low-energy and welcome back → walker and review:screens coverage.

### Claude's Discretion
- Exact wording of recap, welcome-back and done-for-today lines within the DESIGN.md voice rules.
- Grid cell naming for pitch fallbacks, tolerance defaults per interaction (props override).
- Visual layout of the progress page inside the floodlit stage.

### Deferred Ideas (OUT OF SCOPE)
- "Eye improving" history view over the `attempts` data — Phase 8 or later (data recorded now).
- FSRS weight training from the learner's logs (`@open-spaced-repetition/binding`) — after enough reviews exist.
- Merge import (combine two profiles) — later; v1 import replaces.
- Optional if-then planning prompt for low-motivation days (Gollwitzer 2006; ADHD evidence thin) — not in Phase 6 requirements; backlog.
- Reminders or notifications — not in scope; would need learner consent and a design for no-guilt wording.
- Audio notes (Speak-It Coach Blobs in Dexie) — later phase.
- App tour and placement diagnostic — Phase 7.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| LRN-01 | Lesson Loop with time estimate | Time-left formula and resume gating (Architecture Pattern 4); `lock-in-count` rule and fixture conformance (Pitfall 9) |
| LRN-02 | Tap a term for a visual glossary card | `<Term>` MDX component, glossary virtual-module slice, validator rules, nowrap pitfall (Pattern 9, Pitfall 12) |
| LRN-03 | Focus mode | Dexie `settings` read before first render, no flash (Pattern 4, Pitfall 5) |
| LRN-04 | Resume from last checkpoint | Saved-step resolution, `?step=` precedence, frame stays sync (Pattern 4) |
| LRN-05 | Answer by tapping a pitch or arranging a shape | Pure grading modules, tap-then-tap, `onClick` not pointerup, matching algorithm, cell naming (Patterns 6, 7; Pitfalls 6, 7) |
| LRN-06 | "I'm confused here" saved with location to a local feedback file | Dexie-first write, Vite plugin verified on preview, feedback context store, security (Patterns 5, 8; Security) |
| LRN-07 | Keyboard, reduced motion, colour-blind-safe palettes, captions | Caption store selector and live-region triggers, walker passes (Pattern 10; Validation) |
| PROG-01 | IndexedDB persistence, JSON export/import | Dexie schema v1, export format with `meta`, import via validated re-serialisation, FileReader shim for Vitest (Patterns 1, 2) |
| PROG-02 | FSRS queue, daily cap, quiet overflow | Verified ts-fsrs v6 API, UTC day-math pitfall, learner-day normalisation, cap simulation (Patterns 3; Pitfalls 1-4) |
| PROG-03 | Mastery rings, badges, days learned, no streak | Stability-based state, spec-based denominator, no-streak schema test (Pattern 11, Pitfall 10) |
| PROG-04 | One-tap low-energy session | Session content selection as pure function (Pattern 12) |
| PROG-05 | Welcome back and recap | Recap derivation from `lessonProgress`/`studyDays`, overflow runs first (Pattern 12) |
| PROG-06 | Every answer recorded per skill | `attempts` shape, kinds, watch-gym fit (Pattern 1) |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Stack is locked from the live registry (2026-11-27): Vite 8.4.0, React 19.3.1, Tailwind 4.3.5 tokens, `motion` 14, zod 4.6.7, zustand 5.1.0, Dexie 4.4.7 family, ts-fsrs 6.0.1, Playwright 1.65.1, Vitest 5.1.2, Biome 2.6.9, TypeScript 7.0.2. Any change needs a decision record in `docs/decisions/`.
- Windows first: npm scripts only, no `make`, no bash chains in `package.json`, paths with spaces quoted, `.gitattributes` `eol=lf`.
- Use the FSRS v6 API (`DefaultScheduler`, `newCard`, `review`), never the v5 `fsrs()` / `createEmptyCard`. Select FSRS-6 explicitly, store `modelVersion` on every card and log row, keep all logs. Cap the daily queue, no overdue counter, count a 3-5 minute session as a full day.
- Do not enable COOP/COEP. Do not use Next.js, `typescript-eslint`, `@use-gesture`, `@dnd-kit/core` for SVG pitch drag. Custom pointer-capture hook and `@base-ui/react` only.
- Dev-only Vite middleware appends feedback to `feedback/*.jsonl`; the Vercel build has no such endpoint, so the button falls back to Dexie plus export.
- Required skills for UI work: `design-taste-frontend`, `frontend-design` (config `agent_skills`). Taste rules: no card grids, one accent fill, no emoji, DESIGN.md strictly.
- Security: no secrets in the repo, public repo, learner logs into Vercel themselves.
- The repo is public: no learner name, no Vercel ids or URLs, no `NEW_PROJECT_INPUT.md` content in committed files.

## Summary

Phase 6 adds no new architecture, it adds a persistence layer under an existing, well-factored runtime. Everything the UI-SPEC needs already has a seam: `LessonFrame` keeps `done`, `visit` and `?step=` state that Phase 6 backs with Dexie; `ShellBar` and `FocusToggle` already accept `focus`/`onFocusChange`; `nextAction()` is pure and accepts a `completed` set; the interaction registry, oracles and generic walker take new interactions additively. The risky parts are not in the UI: they are in three library behaviours that differ from what training memory and the CONTEXT assume, all now verified by running the packages.

First, ts-fsrs 6.0.1 uses renamed card fields (`dueAt`, `lastReviewAt`, `scheduledDays`, `scheduleStatus`, `cardId`; revlog `reviewTime`) and its `review()` rejects ISO strings (it throws `Expected valid Date fields`), so the adapter must rehydrate dates on every read. FSRS-6 is selected with `DefaultScheduler({ version: 'FSRS-6', ... })`, which resolves the CONTEXT open question. Second, ts-fsrs counts elapsed days as UTC calendar-day differences (`Date.UTC` of the UTC year, month and date), which for a learner in UTC+3 puts the day boundary at 03:00 local, not at the 04:00 rollover of D-08. The fix is cheap and removes a whole class of off-by-one bugs: feed the scheduler the learner's day key at noon UTC instead of the real instant. Third, `dexie-export-import` references `self` and `FileReader` at import and use time, which do not exist in Vitest's node environment (the repo has no jsdom and no testing-library), so tests need a six-line shim; and its importer accepts a different JSON parse than `JSON.parse`, so the import path must re-serialise validated data instead of passing the original file text to `importInto`.

Two cross-cutting budget and test-shape facts also shape the plan. The `/` route already ships about 160 KB gzip of a 180 KB budget, and Dexie plus its React hooks are about 34 KB gzip, so Phase 6 must either amend the shell budget through a decision record or it fails its own performance gate; `dexie-export-import` (about 36 KB gzip) and `ts-fsrs` (about 11 KB gzip) must stay lazy. And the repo's component tests are node-only static markup with no DOM environment, so every rule in this phase (grading, matching, queue, day maths, export, gap wording, caption selection) must live in pure modules that Vitest can run, with hooks and interactions proven by the Playwright walker.

**Primary recommendation:** Build `src/progress/` as a pure-core-plus-thin-Dexie-adapter layer (clock, day key, FSRS adapter in learner-day space, queue, export), keep every grading and selection rule a pure function with a Vitest test, prove all UI and storage behaviour in the walker by importing synthetic profile JSON through the real import dialog (no test hooks in the bundle) and `page.clock`, and amend the shell performance budget in one decision record before the first Dexie import lands.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Progress storage, queue state, attempts | Browser / Client (IndexedDB via Dexie) | — | No server exists on Vercel; all learner data stays on the learner's machine (ADR 0003) |
| FSRS scheduling and retrievability | Browser / Client (lazy module) | — | Pure maths on stored cards; runs only at answer and queue-build time |
| Day counting, 04:00 rollover | Browser / Client (pure `days.ts`) | — | Needs the learner's local time zone |
| JSON export and import | Browser / Client (lazy chunk) | Node script (`feedback:import`) | File picker and Blob download in the browser; the CLI only reads an export |
| Feedback file append | Dev / preview server (Vite plugin, Node) | Browser (Dexie fallback, export) | Only a local Node process can write `feedback/*.jsonl`; absent on Vercel by design |
| Glossary and `lock-in-count` validation | Build / CI (content validator, Node) | Browser (renders `<Term>`, card) | Facts and counts are checked at build time; the runtime only renders |
| Pitch answer grading | Browser / Client (pure `grade.ts`) | Walker oracle imports the same module | One implementation for app and oracle prevents drift |
| Captions and live regions | Browser / Client | — | Reads the per-scene playback store |
| Static assets, SPA rewrite | CDN / Static (Vercel) | — | Unchanged from Phase 5 |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| dexie | 4.4.7 | IndexedDB wrapper, schema versioning, `liveQuery` | Locked by ADR 0003; legitimacy gate OK [VERIFIED: gsd-tools package-legitimacy check, npm registry] |
| dexie-react-hooks | 4.4.0 | `useLiveQuery` for reactive reads | Locked; peer `dexie >=4.2.0-alpha.1 <5.0.0`, `react >=16` [VERIFIED: npm registry] |
| dexie-export-import | 4.4.2 | `exportDB` (and `importInto` fed validated data) | Locked; peer `dexie ^4.4.7` [VERIFIED: npm registry] |
| ts-fsrs | 6.0.1 | FSRS-6 scheduling, retrievability | Locked; official TypeScript FSRS [CITED: github.com/open-spaced-repetition/ts-fsrs README] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| fake-indexeddb | 6.2.8 (dev) | IndexedDB in Vitest (node), one `new IDBFactory()` per test | Every Dexie test; verified isolated factories work [VERIFIED: scratch run] |
| zod | 4.6.7 (installed) | Row, export, feedback-body and glossary schemas | Already the project validator; JSON Schema parity via the existing Ajv test |
| zustand | 5.1.0 (installed) | Session runner, feedback-context registry, transient UI state | D-06 |
| @base-ui/react | 1.9.0 (installed) | Popover, Switch, Select, AlertDialog, Toast, Meter | Existing wrappers in `src/ui/` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `useLiveQuery` | `liveQuery` + `useSyncExternalStore` | Saves 4.4 KB gzip; costs a hand-rolled hook. Take this only if the budget decision (Open Question 1) goes the wrong way |
| `importInto` on validated data | Own `bulkAdd` inside one transaction | Drops the FileReader shim and `$types` quirk; loses the verified auto-increment handling. Either is acceptable, the first honours D-01 and D-04 |
| Real Dexie in production fallback | In-memory repository when IndexedDB is missing | Needed for the `no-indexeddb` profile; about 100 lines behind one interface |

**Installation (executor, through the Phase 4 dependency gate, exact pins):**
```bash
npm install --save-exact dexie@4.4.7 dexie-react-hooks@4.4.0 dexie-export-import@4.4.2 ts-fsrs@6.0.1
npm install --save-dev --save-exact fake-indexeddb@6.2.8
```

**Version verification:** read this session with `npm view` and a scratch install under the session scratchpad (never in the repo). dexie 4.4.7 (published 2026-10-19), dexie-react-hooks 4.4.0 (2026-03-18), dexie-export-import 4.4.2 (2026-10-23 modified), ts-fsrs 6.0.1 (2026-11-22; 6.0.0 on 2026-10-28), fake-indexeddb 6.2.8 (2026-11-08). `ts-fsrs` depends on `@open-spaced-repetition/srs-kit` 1.0.1 (new transitive dependency, created 2026-07-23, 78,010 weekly downloads, same GitHub repository).

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| dexie | npm | 11+ yrs | 3,536,128/wk | github.com/dexie/Dexie.js | OK | Approved |
| dexie-react-hooks | npm | 6+ yrs | 707,463/wk | github.com/dexie/Dexie.js | OK | Approved |
| dexie-export-import | npm | 7+ yrs (created 2018-11-02) | 89,019/wk | github.com/dexie/Dexie.js | OK | Approved |
| ts-fsrs | npm | 3.7 yrs (created 2023-03-05) | 367,119/wk | github.com/open-spaced-repetition/ts-fsrs | SUS (reason: `too-new`, the 6.0.1 release is 7 days old; the package is not new) | Flagged, planner adds `checkpoint:human-verify` |
| @open-spaced-repetition/srs-kit (transitive of ts-fsrs) | npm | 4 months (created 2026-07-23) | 78,010/wk | github.com/open-spaced-repetition/ts-fsrs | SUS (`too-new`) | Flagged, covered by the same checkpoint |
| fake-indexeddb | npm | 11+ yrs (created 2015-05-09) | 13,081,107/wk | github.com/dumbmatter/fakeIndexedDB | SUS (`too-new`, the 6.2.8 release is 21 days old) | Flagged, planner adds `checkpoint:human-verify` |

**Packages removed due to SLOP verdict:** none.
**Packages flagged as suspicious (SUS):** ts-fsrs (and its dependency srs-kit), fake-indexeddb. All three flags come from the release-recency signal only. No postinstall script exists on any of them (`postinstall: null` in every seam result). The verification checkpoint should confirm the lockfile resolves `ts-fsrs` to 6.0.1 with `srs-kit` 1.0.1, that `npm ci` runs no install scripts, and that the maintainers match the repository (ts-fsrs: ishiko732; srs-kit: ishiko732, joshdavham, jarrett-ye). The Phase 4 dependency gate already requires the lockfile diff review.

Package names come from ADR 0003 and the locked CONTEXT, an authoritative project source, and each was checked against the registry and the legitimacy seam this session.

## Architecture Patterns

### System Architecture Diagram

```
 learner action                      build agents (read only)
      |                                         ^
      v                                         |
 +--------------------+   POST /__tnk/feedback  |   feedback/<YYYY-MM>.jsonl
 | UI (React routes,  |---(dev + preview only)--+--- Vite plugin (Node):
 | LessonFrame, Review|        | ignore result       loopback+Host+Origin checks,
 | Progress, Home)    |        |                     Zod, size caps, fixed filename
 +----+----------+----+        v
      |          |       (on Vercel: 404/405, ignored; note stays in Dexie)
      | reads    | writes (one Dexie transaction per answer)
      v          v
 +--------------------------------------------+
 | src/progress (pure cores + thin adapters)  |
 |  clock.now()  days.dayKey(now, tz, 04:00)  |
 |  fsrs adapter (learner-day space, ISO<->Date)
 |  queue (cap, interleave, overflow spread)  |
 |  grade (tap, arrange: pure, shared w/ oracle)
 |  mastery (stability -> new/learning/secure)|
 +----------------------+---------------------+
                        v
        Dexie db "tnk" v1: settings, lessonProgress, cards, reviewLogs,
        attempts, studyDays, notes, feedback      (IndexedDB, per origin)
                        |
        export: exportDB + meta -> .json download (lazy chunk)
        import: file -> JSON.parse -> Zod (all tables) -> confirm dialog
                -> importInto(re-serialised validated JSON) in one transaction
```

### Recommended Project Structure
```
src/progress/
├── clock.ts          # now() + setNow (test only), no Date.now() elsewhere
├── days.ts           # dayKey(now, tz) with 04:00 rollover, learnerDayDate(key), month key
├── db.ts             # Dexie class `tnk`, version(1), open() with failure states
├── repo.ts           # ProgressRepo interface; dexieRepo, memoryRepo (no-indexeddb fallback)
├── schema.ts         # Zod rows + export schema (+ schemas/progress-export.schema.json)
├── fsrs.ts           # lazy scheduler promise, review(), retrievability(), ISO<->Date
├── queue.ts          # buildQueue, interleave, spreadOverflow, sessionContent (pure)
├── mastery.ts        # cardState, ringCounts, trackBadge (pure)
├── answers.ts        # recordAnswer(): one transaction (attempt, card, log, studyDay)
├── export.ts         # lazy: exportProgress(), parseImport(), applyImport()
├── ProgressProvider.tsx  # opens db, exposes status loading|ready|unavailable|stale
└── feedbackContext.ts    # zustand registry: lesson frame and scene clock register context
src/interactions/tap-pitch/   {TapPitch, TapPitchFallback, grade.ts, cells.ts}
src/interactions/arrange-shape/ {ArrangeShape, ArrangeShapeFallback, grade.ts, match.ts}
scripts/lib/feedback/plugin.ts   # Vite plugin: configureServer + configurePreviewServer
scripts/feedback-import.ts       # npm run feedback:import
tests/walker/profiles/*.json     # synthetic exports: fresh, mid-lesson, reviews-due, away-8-days, all-done
```

### Pattern 1: Dexie schema v1 and the answer transaction
**What:** One database `tnk`, `version(1)` with these stores. Indexes chosen from the queries the UI-SPEC needs (due today, per-lesson cards, per-skill attempts, newest feedback):
```ts
db.version(1).stores({
  settings: "key",
  lessonProgress: "lessonId",
  cards: "cardId, dueDay, lessonId",
  reviewLogs: "++id, cardId, reviewedAt",
  attempts: "++id, lessonId, kind, at, *skills",
  studyDays: "day",
  notes: "++id, lessonId",
  feedback: "++id, createdAt",
});
```
[VERIFIED: scratch run, this schema string and the `*skills` multi-entry index query worked on Dexie 4.4.7 with fake-indexeddb]. `cardId` is the application key `"{lessonId}/{itemId}"` (frozen quiz item ids make it stable; ts-fsrs accepts a custom `cardId`, verified). `dueDay` is a derived `YYYY-MM-DD` learner-day string so "due today" is `where("dueDay").belowOrEqual(today)` and a card reviewed at 22:00 is due all of the target day, not from 22:00 onward.
**Answer write:** one `db.transaction("rw", [attempts, cards, reviewLogs, studyDays, lessonProgress], ...)` per answer. Resolve the scheduler promise (`await getScheduler()`) before opening the transaction: `DefaultScheduler()` is async, `review()` is synchronous, and awaiting a non-Dexie promise inside a Dexie transaction can let it commit early [CITED: dexie.org/docs/dexie-react-hooks/useLiveQuery() states use only Dexie APIs for async work inside queriers; same rule for transactions, ASSUMED to apply].
**Attempts row (D-41):** `{ id, kind, lessonId, lessonVersion, itemId?, stepId?, skills[], correct, errorM?, ms, choiceId?, predictionText?, at, payload? }`. D-02 lists `review` as a kind. Recommendation: lesson answers use `predict | quiz | tap-pitch | arrange-shape`; a review-queue answer uses `review` plus `itemType` naming the item type. `watch-gym` carries `payload: { clipId, tap: {x,y}, errorM }`; the schema must be a Zod discriminated union so the Phase 8 fixture parses with no change.
**No-streak test:** collect keys from `db.tables[*].schema` (`primKey.keyPath`, `indexes[*].keyPath`), from `z.toJSONSchema()` of every Zod row/export schema (recursive `properties` names), and from the checked-in `schemas/progress-export.schema.json`; fail on `/streak|consecutive|missed|overdue|backlog/i`. Keys only, not values (notes may contain any word).

### Pattern 2: Export and import
**Export:** `exportDB(db, { prettyJson: false })` returns a `text/json` Blob whose top level is `{ formatName: "dexie", formatVersion: 1, data: { databaseName, databaseVersion, tables, data } }` [VERIFIED: scratch run]. Add the D-04 `meta` as an extra top-level key: `peakImportFile` and `importInto` both accept an extra top-level key [VERIFIED: scratch run]. So the file is `{ formatName, formatVersion, meta: { format: "tnk-progress", exportSchemaVersion: 1, appVersion, exportedAt }, data }` and stays importable by Dexie tooling. Rows can carry a `$types` annotation (for example `"$types":{"skills":"arrayNonindexKeys"}` on array fields) [VERIFIED: scratch run]; Zod row schemas must strip it.
**Import (never pass the original text to `importInto`):** read file (size cap) → `JSON.parse` → check `meta.format` and `exportSchemaVersion` (newer = refuse with the UI-SPEC copy) → Zod-validate every table's rows (strict objects, string length caps, row-count caps, upgrade transform for older `exportSchemaVersion`) → confirm dialog with counts → `importInto(db, new Blob([JSON.stringify(validated)]), { clearTablesBeforeImport: true, acceptNameDiff: true, acceptVersionDiff: true })`. Reasons: (1) `importInto` throws `Database version differs` for an older export unless `acceptVersionDiff: true` [VERIFIED: scratch run], and Dexie upgrade hooks do not run on imported rows, so old-version rows need our own upgrade step; (2) `importInto` uses a different streaming parser than `JSON.parse`, so duplicate-key or odd-token files could validate under one parser and import under the other; feeding it our own serialisation of the validated object removes the differential; (3) an unknown extra table is refused by the library (`Table evil does not exist`) and a changed primary key is refused (`Primary key differs for table attempts`) [VERIFIED: scratch run]; the whole import is one transaction, and auto-increment continues after import (next id was 3 after importing ids 1 and 2) [VERIFIED: scratch run].
**Chunking:** `dexie-export-import` is about 36 KB gzip; load it with `import()` only when Export or Import is pressed, and in `scripts/feedback-import.ts` (which only reads JSON and needs no Dexie at all).
**Vitest shim (node env):** `dexie-export-import` evaluates `'FileReaderSync' in self` at import time and calls `new FileReader()` in `importInto`. Both fail in node. A setup file with `globalThis.self = globalThis` and a `FileReader` class whose `readAsArrayBuffer(blob)` calls `blob.arrayBuffer()` and then `onload({ target: { result } })` makes `exportDB`, `peakImportFile` and `importInto` work [VERIFIED: scratch run]. It must be imported before the library (ESM import order; a statement in the same file runs after hoisted imports).

### Pattern 3: ts-fsrs 6.0.1, verified API
```ts
// src/progress/fsrs.ts (sketch; every call below was run this session)
import { DefaultScheduler, Rating } from "ts-fsrs";
let scheduler: ReturnType<typeof create> | undefined;
const create = () => DefaultScheduler({
  version: "FSRS-6",          // resolves the CONTEXT open question: option name is `version`
  desiredRetention: 0.9,
  enableShortTerm: false,     // no learning steps: new card + Good = 3 days, Again = 1 day, Easy = 8 days
  enableFuzz: true,           // deterministic for the same card and time (verified)
  maximumInterval: 365,
});
export const getScheduler = () => (scheduler ??= create());
```
- `DefaultSchedulerVersion` is `'FSRS-3' | 'FSRS-4' | 'FSRS-4.5' | 'FSRS-5' | 'FSRS-6' | 'FSRS-7'`; default is FSRS-7 when `version` is omitted [VERIFIED: ts-fsrs dist/index.d.mts:708,709-727 `/** FSRS model and parameter migration version; defaults to FSRS-7. */ readonly version?: Version;`]. `FSRS6Model` exists under `ts-fsrs/models/fsrs-6` but is not needed.
- Resolved config with those options: `{"weights":[0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542],"enableShortTerm":false,"fractionalDays":false,"desiredRetention":{"1":0.9,"2":0.9,"3":0.9,"4":0.9},"enableFuzz":true,"maximumInterval":365,...}` (21 weights, whole days) [VERIFIED: scratch run].
- **Card shape (v6, not v5):** `{ stability, difficulty, state, scheduleStatus, dueAt, lastReviewAt, cardId, reps, lapses, scheduledDays, learningStep }`. Revlog: `{ stability, difficulty, dueAt, lastReviewAt, reviewTime, scheduleStatus, rating, state, cardId, scheduledDays, learningStep }` (the revlog holds the state before the review) [VERIFIED: scratch run; migration table at open-spaced-repetition.github.io/ts-fsrs/guide/migration].
- **Dates:** `newCard`/`review` return `Date` objects. `review({ card })` with ISO strings throws `Expected valid Date fields` [VERIFIED: scratch run]. Adapter: `toStored(card)` (Dates to ISO, plus `modelVersion: "FSRS-6"`, `dueDay`) and `fromStored(row)` (ISO to `Date`). One file, as ADR 0003 says.
- **Grade:** `Rating.Good` (3) for correct, `Rating.Again` (1) for wrong. `Rating.Manual` throws `Expected grade`.
- **Retrievability:** `scheduler.model.forgettingCurve(card, elapsedDays)` returns 0..1 (0.909 at 2 days for stability 2.3065; a card with stability 0 returns 0) [VERIFIED: scratch run]. `elapsedDays = scheduler.chrono.difference(card.lastReviewAt, now)`.
- **Early and same-day review:** a review one hour later leaves stability unchanged; one day early works (Good gave 8 days at stability 7.3) [VERIFIED: scratch run]. D-36 early reviews need no special path.
- **Clock going backwards throws** `elapsedDays must be finite and non-negative` [VERIFIED: scratch run]. Clamp `now` to at least `lastReviewAt` in the adapter (the walker's `page.clock` and Vitest fake timers can move time back).
- **Overwriting `dueAt` is safe:** the next review's elapsed time comes from `lastReviewAt`, not `dueAt` (same result with a moved `dueAt`, verified). D-28 overflow spreading is therefore a plain field write.
- `review()` does not mutate its input and returns `{ card, revlog }`; persist both.

### Pattern 3b: learner-day space (the fix for UTC day maths)
`scheduler.chrono.difference` is `dateDiffInDays`, which compares `Date.UTC(year, month, date)` of the two instants' UTC parts [VERIFIED: printed function body from the installed `srs-kit` chrono]. Real instants therefore put the FSRS day boundary at 00:00 UTC, which is 03:00 in Asia/Riyadh, not the D-08 04:00 rollover. Recommendation: never pass real instants to the scheduler. Pass `learnerDayDate(dayKey(now, tz))` = `new Date(`${key}T12:00:00.000Z`)`. Then elapsed days equal the exact difference of learner-day keys, `card.dueAt` lands on noon UTC of the due day (so `dueDay = dueAt.toISOString().slice(0, 10)` is exact), DST cannot shift it, and fuzz stays deterministic. Keep the real timestamp separately in `reviewLogs.reviewedAt` and `attempts.at`. The test for the adapter asserts that a review at 23:30 and one at 04:30 local the next calendar day are the same learner day (elapsed 0), and 03:59 versus 04:00 straddle a day.

### Pattern 4: Lesson runtime persistence, resume, time left, focus
- **Gate the frame, keep it sync.** `LessonFrame` computes `index` synchronously from `?step=` (`resolveStepIndex`, `LessonFrame.tsx:39-48`) and a lazy chunk renders after. Reading Dexie inside it would flash screen 1. Read `lessonProgress` and `settings` (focus, captions) once in the route (React Router `loader` on `/learn/:lessonId`, or the `ProgressProvider` snapshot) and pass `saved` and `focus` as props. Precedence: explicit `?step=` wins, then the saved step if the lesson still has it, then the first screen of the same stage, then screen 1 (D-10 and UI-SPEC). The `LessonPage` tests can pass `saved` directly.
- **Write on every screen change** from `goTo` and on `markStepDone`: `lessonProgress.put({ lessonId, lessonVersion, stepId, doneStepIds, startedAt, finishedAt? })`. Fire and forget, errors flip the provider to `unavailable` (no toast, no flash of "Saved").
- **Restoring `done`:** the done set seeds `useState` from `saved.doneStepIds`. A revisited done step shows its interaction unanswered but with the CTA available (the learner's attempts are in `attempts`). Open Question 3 asks whether to restore the answered view.
- **Time left:** `Math.max(1, Math.ceil(durationMin * (steps.length - index) / steps.length))`, remaining counting the current screen. Pure function with a test (`timeLeftMin`). `ShellBar` gets `minutes` replaced by a `timeLabel` string (home and chapter keep "About {n} min").
- **Focus mode:** `FocusToggle` already exists and `ShellBar` renders it when `focus` and `onFocusChange` are both passed. Persist to `settings.key = "focus"`. Apply before first paint through the same snapshot, and mirror `data-focus` on the frame root. Announce with the existing `screen-announcer` polite region.

### Pattern 5: Feedback endpoint (verified on `vite preview`)
Experiment (this session, `vite.preview()` from the repo's Vite 8.4.0, port 4199): a plugin with `configurePreviewServer(server) { server.middlewares.use("/__tnk/feedback", handler) }` received the POST, `req.url` was `/` (mount path stripped), `req.socket.remoteAddress` was `::1`, `host` was `localhost:4199`, and a GET to the same path fell through to the static server [VERIFIED: scratch run; types `PreviewServerHook` and `configurePreviewServer?: ObjectHook<PreviewServerHook>` at node_modules/vite/dist/node/index.d.ts:2016, 2239]. The plugin needs no `apply` field: server hooks never run in `vite build`, so the Vercel build cannot contain the endpoint. The client call sits in the bundle on every build, so it must treat any failure (network, 404, 405) as silent and stop retrying after the first failure in a page session.
Handler rules (also in Security): method POST only; `Content-Type: application/json` required (forces a CORS preflight that the server never answers, which blocks cross-site form posts); `remoteAddress` in `{127.0.0.1, ::1, ::ffff:127.0.0.1}`; `Host` header equals `localhost:<port>` or `127.0.0.1:<port>` (defeats DNS rebinding); `Origin` absent or equal to the same host; body cap (for example 16 KB, destroy the request on overflow); Zod strict body; note max 1,000 characters; output path `join(root, "feedback", `${YYYY-MM}.jsonl`)` built from the server clock only; per-file cap (for example 5 MB) then respond 413; `JSON.stringify` one line (newlines in the note are escaped); log one line per note and per refusal using the UI-SPEC terminal copy. Accept a `dir` option so the walker's preview writes to a temp directory and never into the real `feedback/` (otherwise every walker run would append notes to the learner's file).
`scripts/feedback-import.ts`: read an export, validate with the same Zod export schema, append `feedback` rows to the right month files, skipping ids already present by a stable key (`id` + `createdAt`), print the UI-SPEC lines.

### Pattern 6: `tap-pitch` on the existing Pitch (additive changes only)
**Verified building blocks:** the top `<svg>` of `Pitch` carries `onPointerMove` only and no click; handles use `useDraggableEntity` with `getScreenCTM().inverse()` on `[data-canonical-root]` [VERIFIED: src/pitch/Pitch.tsx and useDraggableEntity.ts read this session]. Canonical coordinates are x along the length, y across the width; in horizontal orientation x is rightwards and y downwards, in vertical orientation canonical x runs bottom to top and screen x equals canonical y [VERIFIED: src/pitch/view.ts:44-60, `cssMatrix: [0, -s, s, 0, s * r, s * (L + r)]`]. So for a team attacking +x, "left" is the smaller canonical y in both orientations.
**Required additive changes:**
1. `Pitch` gains an optional `onPitchClick?: (p: Pt) => void`, called from an `onClick` on the top SVG using the same inverse-CTM conversion `handlePointerMove` uses. Use `click`, not `pointerup`: on a touch device a scroll that starts on the pitch must not place an answer, and a click is only dispatched for a tap.
2. `useDraggableEntity` gains `onTap?: (p: Pt) => void`, fired on pointer-up when the pointer did not move (today `onPointerUp` calls `onEnd` only if `moved`). That is the select half of tap-then-tap for `arrange-shape` and the "tap the ring" no-op for `tap-pitch`.
3. A `DraggableHandle`-like handle for "Your answer" (not tied to a scene entity), or reuse of the hook directly in the interaction. Start position is the centre spot, drawn dashed and unplaced until the first arrow key or tap, per UI-SPEC.
**Grading is a pure module** (`tap-pitch/grade.ts`): `gradeTap(answer, tap) → { correct, errorM, along, across }`, `describeGap(grade, attack) → string` using the UI-SPEC rules (inside tolerance, short/beyond when along ≥ 2 × across, touchline when across ≥ 2 × along, otherwise "from the spot"; zone: distance to nearest edge), rounded to whole metres with "About". The attacking direction needs a prop (recommend `attack: "plus-x" | "minus-x"`, default `plus-x`) because "short of the spot" and the cell names depend on it; the prompt text already names it. `cells.ts` names the 6 × 4 grid and maps a point or a cell to its centre; test both attack directions.

### Pattern 7: `arrange-shape` matching
- **Correct iff a perfect one-to-one matching exists whose every pair is within tolerance.** With n ≤ 11 use a boolean bitmask DP or augmenting-path bipartite matching on the "within tolerance" graph. Do not decide correctness from the minimum-total-distance assignment: it can assign badly and mark a valid shape wrong.
- **Display matching** (gap lines, counts, callouts): the minimum-total-distance assignment, by bitmask DP over targets (O(n² · 2ⁿ), about 250 thousand steps at n = 11), tie-broken by the smaller maximum. "{k} of {n} players within {tolerance} m" counts matched pairs within tolerance. Callouts: the three largest over-tolerance gaps, numbered 1 to 3.
- **Fallback grading** widens the tolerance to half the grid-cell diagonal (about 12 m) and says so on screen (UI-SPEC). The oracle imports the same `grade.ts` to choose cells so app and oracle cannot drift.
- **Callout placement** reuses `src/pitch/glyphs/placement.ts` `placeBadge` (Phase 4 order); the walker asserts no overlap at 375, 768 and 1440 using bounding boxes in screen space.

### Pattern 8: Feedback context registry
`ConfusionButton` lives in `ShellBar` and the app bar, outside the scene. The playback store is a per-scene factory, not a singleton (`src/scene/playback/store.ts:56-58`), so the button cannot read scene `t` directly. Add `src/progress/feedbackContext.ts`: a tiny zustand store holding `{ route, lessonId, lessonVersion, stepId, stage, interactionId, getSceneT: (() => number) | null }`. `LessonFrame` sets the first five on every screen change; `ScenePlayback` registers `getSceneT` while mounted and clears it on unmount. The button reads `getState()` at save time and builds the D-22 record, adding focus mode, theme, `window.innerWidth` and the app version (inject from `package.json` through a Vite `define`, never read `process.env` in the browser).

### Pattern 9: Glossary and `<Term>`
Add `Term` to `lessonComponents` (`src/content/mdx/components.tsx`) rendering `GlossaryTerm` with data from a glossary slice of `virtual:tnk-lessons` (same selection as ADR 0011: only terms a shipped lesson uses; fixtures build includes fixtures' terms). New validator rules: `glossary-term` (unknown id; more than 3 marked per step; only first use marked), `glossary-definition` (30 words, using the shared `countWords`), `glossary-sources` (at least one registry id that exists), `lock-in-count` (see Pitfall 9). Sources resolve to publisher and title through the existing cited-sources slice (`buildSourcesSlice`). `GlossaryTerm` currently has `whitespace-nowrap` (see Pitfall 12).

### Pattern 10: Captions
`SceneCaption` reads the playback store through a selector that returns the integer index of the latest event at or before `t` (`useStore(store, (s) => eventIndexAt(scene, s.t))`). A zustand selector returning a primitive re-renders only when the index changes, so the visible caption changes at event boundaries and never per frame. Event words come from the existing exported `describeEvent(scene, event)` (`SceneEventList.tsx`). The polite live region is a separate visually hidden element updated from a store subscription: set its text when `playing` becomes false (pause or end), or when the index changes while not playing (step forward or back, scrub release); never while playing. `phases[]` is an additive optional prop on `scene-playback` (and on predict screens) anchored on event indices. The `captions` setting reads from Dexie `settings` before first render like focus mode; off removes both elements.

### Pattern 11: Mastery and badges (pure)
`cardState(card)`: `secure` when `stability >= 21`, otherwise `learning` (a card exists only after its first review, so "new" cards never sit in the table). Denominator question: the UI-SPEC shows "{s} of {c} cards secure, {l} learning" and "Not started." plus a track in `--surface-panel` for "cards still new", which only makes sense if `c` comes from the lessons' lock-in item counts (spec-based), not from existing card rows. Recommendation: `c` = number of lock-in items across the shipped lessons of the part; `Not started.` when `s + l = 0`. Stability drops only on a lapse (a wrong answer), never because time passed, so rings do not shrink from absence. Badges: `finishedLessons` set (from `lessonProgress.finishedAt`); a track badge is stored as an earned fact (`settings` key `badge:{trackId}` with the date and the lesson-id list at that time) so a later shipped lesson reads "new lesson" and never un-earns it.

### Pattern 12: Queue, session, recap (pure functions, all in `queue.ts`)
- `dueToday(cards, todayKey)`: cards with `dueDay <= todayKey`.
- `buildQueue(cards, today, cap, now)`: sort by retrievability ascending (ties by `dueDay`, then `cardId`), take `cap`, then **interleave** greedily so a card never follows one from the same lesson, and prefers a different track, when any alternative remains.
- `spreadOverflow(cards, today, cap)`: for cards beyond the cap, assign `dueDay` starting tomorrow, never more than `cap` due per target day counting cards already due there. Idempotent: a second run on the same day changes nothing, because the remaining count is at or under the cap.
- **Snapshot the day's queue.** If `n` is recomputed from `dueDay <= today`, "Card 4 of 12" shrinks as cards are answered. Store `settings.key = "queue"` as `{ day, ids, answered }` at first build of the learner day and reuse it all day. `?limit=3` slices it.
- `sessionContent(...)` returns one of `{ kind: "due", ids ≤ 6 } | { kind: "lesson", lessonId } | { kind: "early", ids ≤ 4 } | null` by the D-36 order (null hides the home button).
- `recap(...)`: first visit on a new learner day after the last `studyDays.day`; the cue line variants come from `lessonProgress` and the last study unit; "Welcome back" when the gap is 7 or more learner days; the gap is computed and discarded, never stored or shown. Run `spreadOverflow` first (D-39).

### Anti-Patterns to Avoid
- **v5 field names or `fsrs()`/`createEmptyCard`**: the project forbids them and they do not exist in the v6 card.
- **Passing real instants to the scheduler**: UTC day boundary mismatch (Pattern 3b).
- **`dexie-export-import` `importInto` on the raw file text**: parser differential (Pattern 2).
- **Awaiting the scheduler inside a Dexie transaction**: resolve it first.
- **A global `Date.now()` or `new Date()` in progress code**: only `clock.now()`, so tests and `page.clock` agree.
- **Test hooks in the production bundle**: seed profiles by importing JSON through the real dialog and move time with `page.clock`; both were verified to work, so no `window.__tnk` setter and no new `DEV_ONLY_MARKERS` entries are needed. If the planner still keeps D-07's setter, add its marker to `DEV_ONLY_MARKERS` (`scripts/lib/bundle.ts:38`) in the same commit.
- **Recomputing "n of m today" from live due state**: snapshot the queue.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Spaced-repetition maths | Own SM-2 or interval table | ts-fsrs `DefaultScheduler` FSRS-6 | Retention curve, fuzz, difficulty are non-trivial and the project locks FSRS |
| IndexedDB access and change observation | Raw `indexedDB` with callbacks | Dexie + `liveQuery` | Cross-tab change observation, schema versioning |
| JSON backup of all tables | Custom serialiser for every table | `exportDB` | Verified format, handles typed values; validate on the way in |
| Popover, switch, select, dialog, toast | New primitives | Existing `src/ui/*` Base UI wrappers | Phase 4 set, a11y verified |
| Pitch pointer to canonical metres | Own matrix maths | `getScreenCTM().inverse()` on `[data-canonical-root]` as the hook does | Orientation-agnostic and already tested |
| Callout label placement | New collision code | `placeBadge` in `src/pitch/glyphs/placement.ts` | Phase 4 order and tests |
| Event sentences for captions | New text builder | `describeEvent` in `SceneEventList.tsx` | Same words as the text version |
| Word counting for validator limits | Regex split | `countWords` in `scripts/lib/words.ts` | The one rule every limit uses |
| Optimal assignment for n ≤ 11 | A general library | 25-line bitmask DP | No dependency, exact, testable |
| Fresh IndexedDB per test | Global `fake-indexeddb/auto` shared state | `new Dexie(name, { indexedDB: new IDBFactory(), IDBKeyRange })` | Verified isolated per factory |

**Key insight:** every "hard" piece here is either a library the project already chose or a small pure function (matching, gap wording, queue interleave, day key) whose correctness is cheap to prove with a unit test and expensive to get wrong in a browser-only test.

## Runtime State Inventory

Not applicable. Phase 6 is additive (new tables, new routes) and renames nothing. One related fact for the planner: the learner's progress origin is `localhost:4173` (ADR 0005), so nothing from earlier phases exists in IndexedDB yet; no data migration is needed for v1, only the upgrade-test scaffold for later versions.

## Common Pitfalls

### Pitfall 1: v6 card fields and Date rehydration
**What goes wrong:** code written from v5 memory reads `card.due` / `scheduled_days`, or stores ISO strings and calls `review()` on them, which throws `Expected valid Date fields`.
**Why it happens:** the README quickstart shows Date objects; Dexie returns whatever was stored.
**How to avoid:** one adapter file converts both ways; a unit test round-trips `newCard → review → toStored → JSON → fromStored → review`.
**Warning signs:** `SRSSchemaError` in the console on the second review of any card.

### Pitfall 2: UTC calendar-day maths in the scheduler
**What goes wrong:** a learner in UTC+3 who studies after midnight sees a card "due tomorrow" at 03:00 instead of 04:00, or two reviews hours apart count as different days.
**How to avoid:** learner-day space (Pattern 3b). **Warning signs:** `elapsed` differs from the day-key difference in a test around 03:00 local.

### Pitfall 3: Backwards clock
**What goes wrong:** `page.clock` or a walker profile whose "now" is earlier than a card's `lastReviewAt` makes `review()` throw `elapsedDays must be finite and non-negative` and the answer is lost.
**How to avoid:** clamp in the adapter; log nothing user-visible.

### Pitfall 4: Cap versus intake
**What goes wrong:** a flat cap that is lower than the steady-state workload delays reviews and lowers real recall without any visible sign (by design nothing is shown).
**Evidence:** seeded simulation with ts-fsrs 6.0.1 FSRS-6, desired retention 0.9, fuzz on, max interval 365, recall probability equal to the model's retrievability, the learner studies every day, three lock-in cards per day (one lesson a day), overdue cards pushed to the next day with room: uncapped reviews per day averaged 14.0 in days 150-180 and 20.7 in days 335-365 (max 29); a cap of 15 gave mean retrievability at review 0.881 over a year versus 0.889 uncapped, cap 10 gave 0.829, cap 20 gave 0.889. At six cards per day (two lessons a day) uncapped load was 43.0 a day (max 54) and cap 15 dropped mean retrievability at review to 0.789 versus 0.890 uncapped, and cap 30 gave 0.880. A desired retention of 0.85 versus 0.9 cut the 180-day load from 15.5 to 11.5 reviews a day [VERIFIED: local simulation scripts in the session scratchpad, seeded; assumptions: daily study, model-true recall, naive spread]. **Conclusion:** keep the default 15 (sustainable for about one lesson a day for a year), keep 5-30 in settings, and have the planner note in the plan that the cap is a deliberate trade, not a bug, when intake exceeds it. Confirming the default with the learner (ROADMAP research flag) belongs at the Phase 6 UAT, not before planning.

### Pitfall 5: First-render flash
**What goes wrong:** focus mode, captions or the saved step load asynchronously from Dexie, so the lesson paints in the wrong state and then jumps (CLS, and the walker's CLS gate is 0.1).
**How to avoid:** read once before render (route loader or provider snapshot), never in an effect.

### Pitfall 6: `pointerup` instead of `click` for tap answers
**What goes wrong:** a scroll gesture that starts on the pitch places an answer on a phone.
**How to avoid:** `onClick` on the top SVG for tap-to-place (Pattern 6); handles keep `touchAction: none` only on their own hit circles (already so).

### Pitfall 7: Wrong "left" for the attacking team
**What goes wrong:** cell names and "towards the left touchline" are mirrored for a team attacking −x.
**How to avoid:** `attack` prop and `cells.ts` tests for both directions, in both orientations (the data is canonical, so one pure test covers both).

### Pitfall 8: Walker writes into the real feedback file
**How to avoid:** plugin `dir` option set to a temp directory in the walker config; assert the real `feedback/` is untouched after `npm run e2e`.

### Pitfall 9: `lock-in-count` versus the existing fixtures
**What goes wrong:** the rule needs 2 to 4 lock-in questions. `fx-pitch-tools` has one lock-in step (`lock-in-pitch`) and `fx-a-goal-in-ten-actions` has two lock-in steps plus a `do`-stage `quiz-choice` item (three items in `quiz[]`) [VERIFIED: fixture lesson.json files read this session]. Counting `quiz[].length` and counting items referenced by `lock-in` steps give different answers.
**How to avoid:** define "lock-in question" as a quiz item referenced by a step whose `stage` is `lock-in`; only those create cards (D-27); the `do`-stage item is practice only. Add a second lock-in to `fx-pitch-tools`; add a new invalid fixture `content/_fixtures/invalid/lock-in-count`. Fixture lessons are `draft`, so additive edits do not touch `content/frozen.lock.json`.

### Pitfall 10: Cards table and "new" state
**What goes wrong:** the ring's "still new" part and "Not started." cannot be computed from the `cards` table, because a card exists only after its first review.
**How to avoid:** denominator from the spec (Pattern 11).

### Pitfall 11: Shell and lesson performance budget
**What goes wrong:** `npm run e2e` fails the perf pass. Current numbers: `/` loads `index` (155.3 KB gzip) plus `home` and the lessons slice, about 160 KB of the 180 KB `shellEntryKbGzip`; the lesson route measured 218.0 KB of the 300 KB `lessonRouteKbGzip` [VERIFIED: gzip of dist-walker/assets chunks this session and 05-VERIFICATION.md]. Dexie is about 29.5 KB gzip, dexie-react-hooks 4.4 KB, ts-fsrs 10.6 KB, dexie-export-import 36.3 KB [VERIFIED: gzip of the packages' ESM files this session]. Loading Dexie on `/` (needed for the next action and recap) puts that route near 195 KB.
**How to avoid:** (a) lazy-load `dexie-export-import`, `ts-fsrs` and the review and progress routes; (b) amend `shellEntryKbGzip` (recommended 220) through one decision record, because DESIGN.md section 8 and `scripts/design/perf-budget.test.ts` tie the numbers together; (c) re-measure with the walker perf pass after the Dexie import lands. Current file content: `{"shellEntryKbGzip": 180, "lessonRouteKbGzip": 300, ...}` [VERIFIED: tests/walker/perf-budget.json:2-3].

### Pitfall 12: `GlossaryTerm` is `whitespace-nowrap`
**What goes wrong:** a 40-character term (the UI-SPEC limit) cannot wrap in a 288 px column at 320 px and causes sideways scroll (`no-overflow`).
**How to avoid:** drop `whitespace-nowrap` on the trigger (an `inline` button wraps) and keep the definition and title as they are; add a walker check at 320.

### Pitfall 13: Vitest has no DOM
**What goes wrong:** a plan task says "component test with testing-library"; the repo has neither jsdom nor testing-library, and the existing tests use `// @vitest-environment node` with `renderToStaticMarkup` [VERIFIED: LessonFrame.test.tsx, DragPlayer.test.tsx headers].
**How to avoid:** put logic in pure modules; test markup statically; prove interaction and hooks in the walker. Do not add jsdom.

### Pitfall 14: Dexie upgrade and multi-tab states
`db.on("blocked")` fires in the tab trying to upgrade while another holds a connection; `db.on("versionchange")` fires in the old tab, and Dexie's default closes the connection [CITED: node_modules dexie.d.ts:497-498, 505-506 event names; behaviour ASSUMED from Dexie docs]. Map both to the UI-SPEC "The app was updated in another tab" panel. `MissingAPIError` is thrown by `open()` when `indexedDB` is undefined, and later operations throw `DatabaseClosedError` [VERIFIED: scratch run in node].

## Code Examples

### Learner-day normalisation and adapter (sketch of the verified calls)
```ts
// Source: calls verified against ts-fsrs 6.0.1 this session
import { Rating, type DefaultSchedulerCard } from "ts-fsrs";

const dayAsDate = (key: string) => new Date(`${key}T12:00:00.000Z`);

export async function answerCard(stored: StoredCard | undefined, id: string, correct: boolean, todayKey: string) {
  const s = await getScheduler();                 // resolve before any Dexie transaction
  let now = dayAsDate(todayKey);
  const card = stored ? fromStored(stored) : s.newCard({ now, cardId: id });
  if (card.lastReviewAt && now < card.lastReviewAt) now = card.lastReviewAt; // clock went back
  const { card: next, revlog } = s.review({ card, grade: correct ? Rating.Good : Rating.Again, now });
  return { card: toStored(next, "FSRS-6"), revlog: toStoredLog(revlog, "FSRS-6") };
}
```

### Retrievability for queue ordering
```ts
// Source: verified, forgettingCurve(card, elapsedDays) -> 0..1
const elapsed = s.chrono.difference(card.lastReviewAt, dayAsDate(todayKey)); // whole learner days
const r = s.model.forgettingCurve(card, elapsed);
```

### Isolated Dexie per Vitest test
```ts
// Source: verified, fake-indexeddb 6.2.8
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import Dexie from "dexie";
const db = new Dexie("tnk", { indexedDB: new IDBFactory(), IDBKeyRange });
```

### Preview-server plugin skeleton
```ts
// Source: verified on vite preview (Vite 8.4.0); security checks are the Pattern 5 list
import type { Plugin } from "vite";
export function feedbackPlugin(options: { dir?: string } = {}): Plugin {
  const attach = (server: { middlewares: { use: (path: string, fn: unknown) => void } }) => {
    server.middlewares.use("/__tnk/feedback", handler(options));
  };
  return { name: "tnk-feedback", configureServer: attach, configurePreviewServer: attach };
}
```

### Playwright seeds without test hooks
```ts
// Source: verified in Playwright 1.65.1 with installed Chrome this session
await page.addInitScript(() => {            // the `no-indexeddb` profile
  Object.defineProperty(window, "indexedDB", { value: undefined, configurable: true });
});
await page.clock.setFixedTime(new Date("2026-12-10T09:00:00+03:00")); // new Date() in the page follows
// other profiles: open /progress, setInputFiles on the import input with tests/walker/profiles/<name>.json,
// press "Replace with this file"; this also exercises PROG-01 import on every run.
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| ts-fsrs v5 `fsrs()`, `createEmptyCard`, `due`, `last_review` | v6 `DefaultScheduler()`, `newCard`, `dueAt`, `lastReviewAt`, `cardId` | 6.0.0, 2026-10-28 | All v5 tutorials are wrong for field names |
| FSRS-6 as library default | FSRS-7 default in v6, FSRS-6 via `version: 'FSRS-6'` | 6.0.0 | Selecting FSRS-6 is explicit; FSRS-7 not in Anki per a 2026-06-05 forum thread (low authority) [CITED: forums.ankiweb.net/t/when-will-anki-integrate-fsrs-7/69997, MEDIUM-LOW] |
| Custom export formats | `dexie-export-import` JSON with `$types` | stable | Strip `$types` when validating |

**Deprecated/outdated:** v5 scheduler API (flagged `@deprecated` in the v6 typings, "Select FSRS-6 explicitly when retaining the legacy model" [VERIFIED: ts-fsrs dist/index.d.mts:354]).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A non-Dexie `await` inside a Dexie transaction can commit it early, so the scheduler promise is resolved first | Pattern 1 | Low: resolving first is harmless either way |
| A2 | Chromium grants `persist()` without a prompt on `localhost` by heuristics and Firefox prompts | Pattern 2, D-05 | Low: the UI-SPEC line for a refused request exists; behaviour only changes which line shows |
| A3 | On Vercel a POST to `/__tnk/feedback` returns 404 or 405 and the client ignores it | Pattern 5 | Low: failure is ignored by design |
| A4 | `db.on("versionchange")` closes the connection by default in Dexie 4 and `blocked` fires in the upgrading tab | Pitfall 14 | Medium: if wrong, the "updated in another tab" panel shows at the wrong time; verify in the walker with two pages |
| A5 | Recommended `shellEntryKbGzip` 220 (any value that fits the measured total plus margin works) | Pitfall 11 | Medium: needs a decision record and a re-measure after the Dexie import |
| A6 | Cap simulation numbers hold for the real learner (daily study, model-true recall) | Pitfall 4 | Medium: they size the default only; the setting is adjustable |
| A7 | `ts-fsrs` and `fake-indexeddb` SUS flags are release-recency only | Package Legitimacy Audit | Low: human checkpoint required by protocol |
| A8 | FSRS-7 is not yet in Anki (forum post, no maintainer source) | State of the Art | Low: the FSRS-6 choice stands on whole-day intervals alone |

## Open Questions (RESOLVED)

All six resolved by the orchestrator under learner delegation on 2026-11-29; each recommendation below was adopted in the plans.

1. **RESOLVED (06-01 (ADR 0013, 220 KB)):** **Shell performance budget.**
   - What we know: `/` is about 160 KB of 180 KB gzip; Dexie plus hooks add about 34 KB gzip on the home route.
   - What's unclear: whether the project prefers raising the budget or shaving elsewhere (zod, Base UI pieces in the index chunk).
   - Recommendation: amend `shellEntryKbGzip` to 220 in one decision record (DESIGN.md section 8 row, `perf-budget.json`, `perf-budget.test.ts`) and keep the other three limits.
2. **RESOLVED (06-01 (`kind: "review"` + `itemType`)):** **`attempts.kind` for review answers.** D-02 lists `review` as a kind; D-41 also wants the item type. Recommendation: `kind: "review"` plus `itemType`.
3. **RESOLVED (accepted for v1, no plan change):** **Restoring answered state on a revisited step.** Done steps show the CTA but a blank interaction. Recommendation: accept for v1 (the answer is in `attempts`); revisit if the walker UAT finds it confusing.
4. **RESOLVED (06-10 (lock-in only)):** **Do `do`-stage quiz items create cards?** Recommendation: no, lock-in only (Pitfall 9).
5. **RESOLVED (06-14 (spec-based denominator)):** **Spec-based ring denominator** (Pattern 11). Recommendation: lock-in item count of shipped lessons in the part; confirm against the UI-SPEC "Not started." wording during planning.
6. **RESOLVED (06-17 (repo Vitest scan + review:screens)):** **Copy-lint scope for D-40.** Words like "missed" and "behind" are legitimate football vocabulary in lesson content (a missed penalty, a run behind the line). Recommendation: lint shell, progress, review and runtime strings (`src/routes`, `src/ui`, `src/progress`, `src/content/runtime`) and the visible text of non-lesson screens in `review:screens`, not `content/**`; implement as a repo-owned Vitest scan plus a check in `scripts/review/lib.ts`, because `copy-lint.mjs` lives in the design-taste skill folder, not in repo-owned code.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | everything | yes | 24.21.0 | — |
| npm | install | yes | via Node 24 | — |
| Chrome (Playwright `channel: "chrome"`) | walker, `review:screens` | yes | launched headless this session | CI Playwright image |
| Playwright | walker | yes | 1.65.1 (`node_modules/playwright-core/index.mjs`) | — |
| Vite preview on 4174 | walker | yes | `playwright.walker.config.ts` | — |
| `fake-indexeddb` | Vitest | not installed yet | 6.2.8 verified in scratch | — |
| Python | not used (D-49) | not required | — | — |

Port 5173 is the learner's and is never used in automation; the walker uses 4174, study uses 4173; the scratch preview experiment used 4199.

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none (fake-indexeddb is a normal install through the gate).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (node environment, no DOM) + Playwright 1.65.1 walker |
| Config file | `vitest.config.ts` (`include`: `src/**/*.test.{ts,tsx}`, `scripts/**/*.test.ts`, `schemas/**/*.test.ts`), `playwright.walker.config.ts` |
| Quick run command | `npx vitest run src/progress src/interactions scripts/lib/feedback` |
| Full suite command | `npm test` then `npm run e2e` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PROG-01 | Dexie v1 schema, answer transaction, export then import into a fresh db restores every table, newer version refused, invalid row refused with nothing written | unit (fake-indexeddb + FileReader shim) | `npx vitest run src/progress/export.test.ts src/progress/db.test.ts` | Wave 0 |
| PROG-01 | Upgrade test scaffold: open v1 db with old schema, reopen with the class | unit | `npx vitest run src/progress/upgrade.test.ts` | Wave 0 |
| PROG-01 | Export then import through the real dialog restores profile | e2e | `npm run e2e -- -g "export then import"` | Wave 0 |
| PROG-01 | Survive restart: reload keeps progress | e2e | `npm run e2e -- -g "resume"` | Wave 0 |
| PROG-02 | Adapter: v6 fields, ISO round-trip, clamp backwards clock, learner-day boundaries (03:59/04:00, 23:30 to 04:30) | unit | `npx vitest run src/progress/fsrs.test.ts src/progress/days.test.ts` | Wave 0 |
| PROG-02 | Queue: cap, retrievability order, interleave, overflow spread idempotent, snapshot | unit | `npx vitest run src/progress/queue.test.ts` | Wave 0 |
| PROG-02 | `/review` flow, "Stop for today", done and empty views, `?limit=3`, no leftover count anywhere | e2e | `npm run e2e -- -g "review"` | Wave 0 |
| PROG-03 | Mastery counts, badge never taken away, no streak key anywhere | unit | `npx vitest run src/progress/mastery.test.ts src/progress/no-streak.test.ts` | Wave 0 |
| PROG-03 | `/progress` renders rings with numbers, no primary button | e2e + `npm run review:screens` | `npm run e2e -- -g "progress"` | Wave 0 |
| PROG-04 | `sessionContent` order and null case | unit | `npx vitest run src/progress/queue.test.ts` | Wave 0 |
| PROG-04 | One tap from home runs `/session`, counts a day | e2e | `npm run e2e -- -g "short session"` | Wave 0 |
| PROG-05 | Recap variants, 7-day heading, no day count, overflow ran first | unit + e2e (`away-8-days` profile) | `npx vitest run src/progress/recap.test.ts`; `npm run e2e -- -g "welcome back"` | Wave 0 |
| PROG-06 | Attempts row for each kind; watch-gym fixture parses with no schema change | unit | `npx vitest run src/progress/schema.test.ts` | Wave 0 |
| LRN-01 | `timeLeftMin`, `lock-in-count` rule, fixtures conform | unit | `npx vitest run src/content scripts/lib/content/rules.test.ts`; `npm run validate` | Wave 0 |
| LRN-02 | Glossary schema parity, rules `glossary-term/definition/sources`, `<Term>` renders, card opens at 320 without overflow | unit + e2e | `npm run validate:schemas`; `npm run e2e -- -g "glossary"` | Wave 0 |
| LRN-03 | Focus mode hides exactly the listed regions, persists, announces | e2e | `npm run e2e -- -g "focus"` | Wave 0 |
| LRN-04 | Resume at saved screen, note, "Start from the beginning", changed-lesson fallback, `?step=` wins | unit (`resolveSaved`) + e2e | `npx vitest run src/content/runtime`; `npm run e2e -- -g "resume"` | Wave 0 |
| LRN-05 | `gradeTap`, `describeGap`, cells for both attack directions, matching (feasible versus min-sum), fallback tolerance | unit | `npx vitest run src/interactions/tap-pitch src/interactions/arrange-shape` | Wave 0 |
| LRN-05 | Pointer, tap-then-tap, keyboard, fallbacks complete both interactions | e2e (oracles `tests/oracles/tap-pitch.ts`, `arrange-shape.ts`) | `npm run e2e` | Wave 0 |
| LRN-06 | Plugin: refuses non-loopback, bad Host, bad Origin, bad content type, oversize; writes one line; filename from clock | unit (call handler with fake req/res) | `npx vitest run scripts/lib/feedback` | Wave 0 |
| LRN-06 | Button writes Dexie, toast, error state; walker preview writes to temp dir, real `feedback/` untouched | e2e | `npm run e2e -- -g "confused"` | Wave 0 |
| LRN-06 | `feedback:import` appends once, repeat run reports duplicates | unit | `npx vitest run scripts/feedback-import.test.ts` | Wave 0 |
| LRN-07 | Axe on every screen incl. `/progress`, `/review`, `/session`, import dialog; reduced motion; keyboard-only fallbacks; palette gate rows for `--answer-key` | e2e + palette | `npm run e2e`; `npm run palette`; `npm run tokens:check` | Extend existing |
| LRN-07 | Caption selector returns index only at event boundaries; live region only on discrete triggers | unit (selector) + e2e | `npx vitest run src/scene/playback`; `npm run e2e -- -g "caption"` | Wave 0 |
| All | Copy bans (D-40) | unit | `npx vitest run src/progress/copy-lint.test.ts` | Wave 0 |
| All | Bundle: no feedback endpoint code path in `dist` besides the client call, budgets | gate | `npm run build:vercel`; `npm run e2e` perf pass | Existing |

### Sampling Rate
- **Per task commit:** `npx vitest run <the touched folder>` plus `npm run typecheck` and `npm run lint`.
- **Per wave merge:** `npm test`, `npm run validate`, `npm run guard:bundle` after a build.
- **Phase gate:** `npm test`, `npm run e2e`, `npm run review:screens`, `npm run palette`, `npm run tokens:check` all green before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `src/progress/*.test.ts` (fsrs, days, queue, mastery, export, upgrade, schema, no-streak, recap, copy-lint) with a shared `testDb()` helper (`new IDBFactory()`) and a `setup-filereader.ts` shim imported first.
- [ ] `src/interactions/tap-pitch/grade.test.ts`, `cells.test.ts`; `src/interactions/arrange-shape/match.test.ts`, `grade.test.ts`.
- [ ] `scripts/lib/feedback/plugin.test.ts`, `scripts/feedback-import.test.ts`.
- [ ] New validator rules and invalid fixtures: `lock-in-count`, `glossary-term`, `glossary-definition`, `glossary-sources`; `schemas/glossary.schema.json`, `schemas/progress-export.schema.json` plus parity tests in `schemas/schemas.test.ts`.
- [ ] Fixture lesson `fx-pitch-answers` (template `simulation`, `effort: "low"`, about 4 min) and a second lock-in for `fx-pitch-tools`; regenerate `content/lesson-manifest.json` with `npm run validate -- --write`.
- [ ] Walker: `tests/oracles/tap-pitch.ts`, `arrange-shape.ts` registered in `tests/oracles/index.ts`; `tests/walker/profiles/*.json` produced by a Node script that uses the real adapters; new passes for resume, export/import, review, session, progress, welcome back, no-indexeddb.
- [ ] `check-palette.ts` rows for `--answer-key` and `--answer-yours`; regenerate tokens and DESIGN.md section 3.1.
- [ ] Framework install: `npm install --save-exact ...` through the dependency gate (see Standard Stack).

## Security Domain

### Applicable ASVS Categories (level 1)

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No accounts, no server auth |
| V3 Session Management | no | No sessions |
| V4 Access Control | yes (dev endpoint) | Loopback, Host and Origin checks on `/__tnk/feedback` |
| V5 Input Validation | yes | Zod strict schemas for the import file, every table, the feedback body and the glossary; length and row caps |
| V6 Cryptography | no | None used; no secrets stored |
| V8 Data Protection | yes | Learner notes and attempts stay local, `feedback/` git-ignored, exports downloaded by the learner only |
| V12 Files and Resources | yes | Import size and type cap, `.json` picker, fixed server-side filename, per-file size cap |
| V13 API | yes (dev) | Method, content-type, body-size limits on the dev/preview endpoint |
| V14 Configuration | yes | Existing CSP unchanged (`connect-src 'self'` allows the same-origin POST); no new inline script |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Hostile or corrupt import JSON (huge file, wrong shape, duplicate keys, prototype keys, wrong version) | Tampering, DoS | Size cap before read; `JSON.parse` then Zod strict per table with row and string caps; refuse newer `exportSchemaVersion`; feed `importInto` the re-serialised validated object only; one transaction; confirm dialog with counts |
| Import replaces learner data by mistake | Tampering | AlertDialog, safe action focused (WCAG 3.3.4), nothing written until Replace |
| Cross-site POST to `localhost:4173/__tnk/feedback` from a page the learner visits | Tampering, Spoofing | Require `application/json` (forces unanswered preflight), same-host `Origin`, `Host` equals localhost, loopback socket |
| DNS rebinding to 127.0.0.1 | Spoofing | Host header allow-list (`localhost`, `127.0.0.1` with the server port) |
| Path traversal through the filename | Tampering | Filename built from the server clock (`YYYY-MM`), never from the request; resolved under `<root>/feedback` |
| Log injection and prompt injection into build agents that read `feedback/*.jsonl` | Tampering, Elevation | `JSON.stringify` keeps one note on one line; agents must treat note text as data (untrusted-input boundary), never as instructions |
| Disk fill from repeated posts | DoS | Body cap, note cap 1,000 chars, per-file cap, 413 afterwards |
| Stored XSS through notes, glossary text or lesson-controlled strings | Tampering | React renders text; glossary sources link only through the existing URL allow-list (`isAllowedUrl`), new tab with `rel="noopener noreferrer"` |
| Personal data in a public repo | Information disclosure | `feedback/` ignored (already covered by `scripts/deploy-config.test.ts`); walker profiles are synthetic; no exports committed |
| Test hooks reaching production | Elevation | None needed (profiles via import, time via `page.clock`); if D-07's setter is kept, add its marker to `DEV_ONLY_MARKERS` |

## Sources

### Primary (HIGH confidence)
- Installed packages read and executed this session (scratch install outside the repo): ts-fsrs 6.0.1 (README, `dist/index.d.mts`, runtime behaviour), `@open-spaced-repetition/srs-kit` 1.0.1 chrono source, dexie 4.4.7, dexie-react-hooks 4.4.0, dexie-export-import 4.4.2, fake-indexeddb 6.2.8.
- Repo files read: `src/interactions/{registry,schemas,types}.ts`, `src/content/runtime/{LessonFrame,InteractionSlot,context}.tsx|ts`, `src/content/nextAction.ts`, `src/pitch/{Pitch.tsx,view.ts,useDraggableEntity.ts,drag.ts}`, `src/pitch/glyphs/PlayerGlyph.tsx`, `src/scene/playback/store.ts`, `src/interactions/scene-playback/SceneEventList.tsx`, `src/schemas/lesson.ts`, `schemas/lesson.schema.json`, `tests/walker/*`, `tests/oracles/*`, `vite.config.ts`, `vercel.json`, `scripts/lib/bundle.ts`, `tests/walker/perf-budget.json`, fixtures, ADR 0003 and 0005.
- node_modules/vite/dist/node/index.d.ts (PreviewServer hooks); live `vite.preview()` experiment on port 4199.
- Playwright 1.65.1 headless Chrome experiment (`addInitScript`, `page.clock.setFixedTime`).
- Seam: `gsd-tools query package-legitimacy check` and `npm view` for every package above.

### Secondary (MEDIUM confidence)
- https://open-spaced-repetition.github.io/ts-fsrs/guide/model and /guide/migration (v6 field rename table, `replay()` from `ts-fsrs/reschedule`, FSRS-6 whole-day intervals; the migration page was read up to character 100,000 of 111,132).
- https://dexie.org/docs/dexie-react-hooks/useLiveQuery() (signature, `undefined` while loading, errors go to an error boundary).
- https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist (secure context, Promise<boolean>, not in workers).
- WCAG 2.2: 2.1.4, 2.5.7, 2.5.8, 3.3.4, 4.1.3 (https://www.w3.org/TR/WCAG22/) as cited in the UI-SPEC.

### Tertiary (LOW confidence)
- https://forums.ankiweb.net/t/when-will-anki-integrate-fsrs-7/69997 (2026-06-05, non-maintainer post: FSRS-7 unreleased in Anki).
- Web search summary on FSRS-7 (34 weights, continuous intervals): third-party package readme and an arXiv paper; not an official release note.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, versions and APIs executed locally.
- Architecture: HIGH for seams (read from code), MEDIUM for the budget decision and multi-tab behaviour.
- Pitfalls: HIGH for the three library findings (reproduced), MEDIUM for cap tuning (simulation).

**Research date:** 2026-11-29
**Valid until:** 2026-12-13 for ts-fsrs (fast-moving, 6.0.1 is 7 days old); 2026-12-29 for the rest.
