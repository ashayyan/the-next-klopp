# Requirements: The Next Klopp

**Defined:** 2026-11-27
**Core Value:** Every concept is shown, then touched, then practised in a short visual lesson grounded in real Premier League examples and traceable free sources, so a visual, ADHD learner actually builds professional-level football understanding.

**Scope of this requirement set:** Milestone 0 (foundations, Wave 1 research, design system, platform, golden lesson) and Milestone 1 (Track 0, Track 1, Watch Gym Level 1 — the learner starts studying). Later tracks are v2+ and get just-in-time research before they are built.

## v1 Requirements

### Setup and Toolchain

- [x] **SETUP-01**: GSD Core, agentmemory, K-Dense Scientific Agent Skills and design skills (taste-skill v2 installed project-locally, frontend-design, web-design-guidelines, ui-ux-pro-max, a dataviz skill) are installed and verified against current READMEs, recorded in `docs/SETUP.md`; promotional skills (e.g. `offer-k-dense-web`) are disabled
- [x] **SETUP-02**: Model routing (brief §5) is configured and logged in `docs/SETUP.md`; `docs/FABLE_LOG.md` exists with the 4-step escalation protocol and the 3-per-milestone cap
- [x] **SETUP-03**: Private GitHub repo `the-next-klopp` exists with protected `main`, branch-per-phase PRs, conventional commits, and CI on GitHub Actions (lint, typecheck, unit tests, build, Windows smoke job)
- [x] **SETUP-04**: The first commit carries repo guards: `.gitignore` for raw/licensed data and secrets, `.gitattributes` with `eol=lf`, a large-file/path guard, secret scanning, and `.env.example`
- [x] **SETUP-05**: The learner profile and project rules are stored in agentmemory (no raw research dumps)
- [x] **SETUP-06**: Architecture decisions are recorded in `docs/decisions/` (Vite SPA vs Next.js, router, storage engine, Vercel scope, study/dev split, path-with-spaces handling)
- [x] **SETUP-07**: Shared contract schemas (source, concept, competency, role) exist in `/schemas` before research agents spawn

### Research (Wave 1)

- [x] **RSCH-01**: Parallel research sub-agents cover the domains Milestone 0/1 needs (laws, pitch geometry, positions, formations, tactics history, how analysts watch, learning science for ADHD, role definitions, PL data sources, interactive explainer inspiration), each writing `findings.md`, `sources.json` and `visual_ideas.md` in `research/<domain>/`
- [x] **RSCH-02**: A script-generated data-coverage matrix (provider × competition × season × data type) shows which open data actually contains Premier League matches
- [x] **RSCH-03**: A Watch Gym L1 clip-supply decision is recorded (reconstruction from open data, learner local clips, YouTube link-out) with licensing checked
- [x] **RSCH-04**: Synthesis produces machine-readable `research/SOURCE_REGISTRY.json` (with read / automated_access / redistribute / derivative licence fields), `concept-map.json`, `roles.json` and `competencies.json`, plus Markdown views (`CONCEPT_MAP.md`, `CURRICULUM_DRAFT.md`, `ROLE_COMPETENCIES.md`)
- [x] **RSCH-05**: `research/GAPS.md` lists every domain deferred to just-in-time research with the track it must precede
- [x] **RSCH-06**: The learner approves a short visual summary of the concept map and curriculum draft before DESIGN.md work begins

### Design System

- [x] **DSGN-01**: 2–3 distinct visual directions are rendered as real screens (one tactics lesson, one data lesson) and screenshotted at 3 widths; the learner picks one
- [x] **DSGN-02**: `docs/DESIGN.md` covers anti-slop rules, colour system (dark/light, team A/B, ball, zones, data scales) validated for colour-blind safety, typography, spacing, motion language, lesson templates, data-viz standards and the quality bar
- [x] **DSGN-03**: Design tokens generated from DESIGN.md drive the app's Tailwind theme
- [x] **DSGN-04**: A dev component gallery shows every primitive and interaction at 3 widths, with visual baselines generated in CI only

### Pitch Standard

- [x] **PITCH-01**: One canonical pitch renderer (SVG + Canvas layer) draws standard dimensions and markings in canonical metres
- [x] **PITCH-02**: Coordinate converters for StatsBomb, Opta, Wyscout and tracking coordinates pass landmark and round-trip tests verified against provider specs
- [x] **PITCH-03**: Standard glyphs for players, ball, passes, carries, runs, pressure, zones and shapes are used everywhere, with an auto-generated notation legend always visible
- [x] **PITCH-04**: A single Scene/Frame format describes authored visuals, saved boards, quiz answers and pipeline reconstructions

### Data Pipeline

- [x] **PIPE-01**: `/pipeline` (Python 3.12, uv) downloads only allow-listed open sources, standardises them with kloppy, and writes small immutable versioned artifacts with a manifest
- [x] **PIPE-02**: One npm script (e.g. `npm run data`) runs the pipeline on Windows with no `make`
- [x] **PIPE-03**: Raw and licensed data never enter git or the Vercel bundle (size/licence gates enforced in CI)
- [x] **PIPE-04**: At least one recipe turns an open-data sequence into a canonical Scene/Frame sequence the app can play

### Platform and App Shell

- [x] **PLAT-01**: The app runs on Windows localhost with one documented command, on a fixed port
- [x] **PLAT-02**: The app shell has a home screen with one obvious next action, navigation by track/chapter, and a "What's new" changelog page
- [x] **PLAT-03**: The app is deployed to the learner's Vercel account with Deployment Protection scope "All Deployments"; a smoke script proves production and preview URLs are not public
- [x] **PLAT-04**: The deployed bundle contains no licensed raw data (deny-manifest check)

### Content Engine

- [x] **CONT-01**: Each lesson is an MDX file plus a JSON spec (steps, components, data refs, quiz items, sources, prerequisites, role tags, duration, effort)
- [x] **CONT-02**: A validator blocks shipping when a screen exceeds 60 words, Lesson Loop stages are missing or out of order, citations don't resolve to the source registry, prerequisites form a cycle, data refs are missing, or prose contains bare unsourced numbers
- [x] **CONT-03**: An interaction registry gives every interaction a props schema, an accessibility fallback and a test oracle
- [x] **CONT-04**: A generic Playwright walker completes every shipped lesson end-to-end with no per-lesson test code
- [x] **CONT-05**: `<Fact>`, `<Rule>`, `<Stat>` and `<Contested>` components bind claims to registry entries or pipeline outputs; regulations show effective date and as-of date
- [x] **CONT-06**: Shipped lesson, step and item IDs and data artifact versions are frozen; changes are additive

### Lesson Experience

- [x] **LRN-01**: Every micro-lesson runs the Lesson Loop: hook, see it, touch it, predict then reveal, do it, lock it in (2–4 retrieval questions), connect it
- [x] **LRN-02**: Learner can tap any term to open a visual glossary card
- [x] **LRN-03**: Learner can turn on focus mode to hide everything except the current step
- [x] **LRN-04**: Learner sees a time estimate per lesson and can resume from the last checkpoint
- [x] **LRN-05**: Learner can answer by tapping on a pitch or arranging a shape, not only by multiple choice
- [x] **LRN-06**: Learner can press "I'm confused here" on any screen; the location and note are saved to a local feedback file the build agents read
- [x] **LRN-07**: Learner can use keyboard navigation, reduced-motion mode, colour-blind-safe palettes and captions throughout

### Progress and Motivation

- [x] **PROG-01**: Progress, review queue, notes and feedback are stored locally (IndexedDB) and survive restarts; learner can export and import everything as JSON
- [x] **PROG-02**: Retrieval answers feed a spaced-repetition queue (FSRS) whose daily reviews are capped; overflow is quietly rescheduled with no visible backlog
- [x] **PROG-03**: Learner sees mastery rings, track badges and "days learned this month" alongside an all-time total; no streak exists anywhere in the data model
- [x] **PROG-04**: Learner can start a 3–5 minute low-energy session with one tap; finishing it counts as a full day
- [x] **PROG-05**: After any gap, learner sees a warm recap of where they were and one easy first step, never "you missed X days"
- [x] **PROG-06**: Every prediction and Watch Gym answer is recorded per skill so an "eye improving" history can be shown later

### Golden Lesson

- [x] **GOLD-01**: A tracer lesson passes through every layer (spec, MDX, data artifact, scene, interaction, citation, event, SRS card, feedback mirror, walker)
- [x] **GOLD-02**: One fully polished golden lesson passes all quality gates and becomes the reference template for later lessons

### Track 0 — Start Here

- [x] **T0-01**: Learner can take a short app tour explaining how lessons, reviews and low-energy mode work
- [x] **T0-02**: Learner can take a placement diagnostic in short resumable chunks that tests basics (including "not sure yet") and produces a provisional known / shaky / new map with no score
- [ ] **T0-06**: Learner is asked once about specialist PFSA courses, from a course list the learner has checked by hand against the PFSA page (split from T0-02 on 2026-11-30, ADR 0020; agents may not read that page)
- [x] **T0-03**: Learner can set personal goals on a goals page
- [x] **T0-04**: Learner can explore a Role Map overview with a role card for each senior role in brief §7.1
- [x] **T0-05**: Learner sees the learning loop explained visually

### Track 1 — The Game

- [ ] **T1-01**: Learner can study the Laws of the Game visually (including an interactive offside demo), pinned to the current IFAB edition and date
- [x] **T1-02**: Learner can explore pitch geometry and markings on the Pitch Standard
- [ ] **T1-03**: Learner can learn positions and numbering using Premier League examples
- [ ] **T1-04**: Learner can morph between formations on a Tactics Board v1 (drag players, save and load scenes)
- [ ] **T1-05**: Learner can scrub an interactive history-of-tactics timeline
- [ ] **T1-06**: Every Track 1 chapter ends with a Watch Gym mission, a small write/speak task, and a "what would a scout look for here?" prompt

### Watch Gym Level 1

- [x] **WG-01**: Learner can watch 10–30 second clips (open-data reconstructions or their own local files), each with one question
- [x] **WG-02**: Learner answers on a schematic pitch panel beside the clip and sees the answer revealed
- [x] **WG-03**: Learner can do a single Watch Gym clip as a low-energy session
- [x] **WG-04**: The Watch Gym data model supports Levels 2–5 without schema changes

### Quality Gates

- [x] **QA-01**: A separate verifier sub-agent, which did not write the lesson, checks every factual claim against fetched source text (Opus for metrics, regulations, finance)
- [x] **QA-02**: Every lesson passes a taste-skill screenshot review at 3 widths and follows DESIGN.md
- [x] **QA-03**: Every lesson passes accessibility checks (axe, keyboard, reduced motion, contrast) and the performance budget
- [x] **QA-04**: Every lesson is tagged with the roles and competencies it serves; role coverage is reported at each milestone
- [x] **QA-05**: E2E tests for every shipped lesson pass before merging; shipped chapters never break

## Phase 9 onward: coverage, platform and content atoms (generated)

Generated from `docs/coverage/requirements.json` and `atoms.json` (ADR 0027). COV-01 to COV-05 are blocking: nothing merges to `main` while `npm run coverage:check -- --level ship` fails for the phase being merged.

<!-- BEGIN GENERATED: scripts/coverage/roadmap.ts -->

### Platform, design, companion and process requirements (Phase 9 onward)

- [ ] **REV-01** (Phase 20): Weekly review generated from the learner's weak spots (existing v2 id).
- [ ] **EYE-01** (Phase 20): 'My eye is improving' chart from recorded per-skill predictions and Watch Gym answers (existing v2 id).
- [ ] **ROLE-02** (Phase 19): Role readiness meter, role exams (simulation plus written or spoken deliverable, rubric-graded) and portfolio status (existing v2 id).
- [ ] **LOCAL-01** (Phase 218): Pipeline support for the learner's local event and Wyscout data, paths asked before Track 15 work, never committed (existing v2 id; checkpoint raised in Phase 8, first clips in 8.1, Track 15/18 lab use later).
- [ ] **DATA-01** (Phase 215): Tracks 15-20 content incl. Python lab (Pyodide/DuckDB-WASM) (existing v2 id; delivered as content atoms).
- [ ] **RSCH-07** (Phase 15): Each brief 6.2 domain deferred in GAPS.md is researched just in time (findings, sources, visual ideas, verifier pass) before the first atom of the track it gates.
- [ ] **RSCH-08** (Phase 15): Each 6.3 seed source not yet in SOURCE_REGISTRY.json is verified (status, licence, terms) and registered in the research of the first track that needs it.
- [x] **COV-01** (Phase 9): The brief-item ledger (brief rows plus review additions) is committed and every row is owned by exactly one atom or requirement; listed minimums (roles, components) are floors the ledger may extend.
- [x] **COV-02** (Phase 9): A generated coverage matrix shows each ledger row's owner, phase and status (shipped or planned).
- [x] **COV-03** (Phase 9): npm run coverage:check fails on any unowned row, unknown requirement or phase, and any role competency lacking at least one lesson, one practice task and one assessment.
- [x] **COV-04** (Phase 9): coverage:check runs in the pre-push hook and as a required CI check.
- [x] **COV-05** (Phase 9): At every milestone close an independent reviewer re-reads the brief against the ledger and records gaps before the next milestone is planned.
- [x] **RB-01** (Phase 10): REBRAND.md records why the current look is replaced, what must survive (Pitch Standard meaning, accessibility, anti-slop rules) and the success test.
- [x] **RB-02** (Phase 10): 2-3 rebrand directions are rendered as real screens at 3 widths and the learner picks one (checkpoint, recorded in docs/decisions).
- [x] **RB-03** (Phase 10): BRAND.md defines name and wordmark use, voice and imagery rules.
- [x] **RB-04** (Phase 10): DESIGN.md is rewritten for the chosen direction and still covers every brief 9 section with the colour-blind gate passing.
- [x] **RB-05** (Phase 10): STYLE.md sets copy and microcopy rules (plain words, short sentences, no guilt or hype language).
- [x] **RB-06** (Phase 11): Tokens regenerated from the new DESIGN.md drive Tailwind and the pitch; the palette gate passes.
- [x] **RB-07** (Phase 11): Every primitive and registered interaction is re-skinned in the dev gallery at 3 widths with no shipped-lesson walker regression.
- [x] **RB-08** (Phase 11): The Pitch Standard renders in the new direction with glyph and legend meanings unchanged.
- [ ] **UI-01** (Phase 12): Home is drawn as a pitch-style drawing with one obvious next action.
- [ ] **UI-02** (Phase 12): A tracks map shows every track grouped into the brief's seven parts, with shipped and studied status.
- [ ] **UI-03** (Phase 12): The lesson shell (top bar, step rail, visual stage) is rebuilt in the new direction.
- [ ] **UI-04** (Phase 12): A motion layer applies the motion library app-wide with token durations, distinct player-run, ball-path and pressing motion, and reduced-motion fallbacks.
- [ ] **UI-05** (Phase 12): New CI-generated visual baselines cover every screen.
- [x] **PH-01** (Phase 13): The protected Vercel deployment is fully usable on the learner's phone: every shipped lesson passes a touch walker project.
- [x] **PH-02** (Phase 13): Phone layouts respect safe areas and use a bottom tab bar.
- [x] **PH-03** (Phase 13): Pitch interactions (drag, tap, scrub) work by touch with 44 px targets.
- [x] **PH-04** (Phase 13): A web app manifest lets the learner install the app on the phone home screen.
- [x] **PH-05** (Phase 13): Export and import move progress between PC localhost and the phone origin in two taps.
- [x] **FEED-01** (Phase 14): 'What's new' becomes a build feed generated from merged chapters and fixes.
- [x] **FEED-02** (Phase 14): The learner sees the build's roadmap position next to their own (chapters ahead).
- [x] **FEED-03** (Phase 14): A stable protected preview URL always serves the latest build.
- [x] **BUD-01** (Phase 17): Local companion service with streamed text chat from a local model, token pairing and an offline state.
- [x] **BUD-02** (Phase 24): Companion answers are grounded in lesson content and the source registry with citation ids or a decline, behind a 60-question eval gate (incl. contested and injection cases).
- [x] **BUD-03** (Phase 28): Read-only app-awareness tools: progress snapshot, due cards, open lesson.
- [x] **BUD-04** (Phase 32): Voice out: in-browser TTS with sentence streaming and text-only fallback.
- [ ] **BUD-05** (Phase 36): Voice in: in-browser voice activity detection and speech-to-text with barge-in.
- [x] **BUD-06** (Phase 40): Memory core: human-readable memory files with caps, injection scanning, 'what do you remember' and 'forget this'.
- [ ] **BUD-07** (Phase 45): Learning loop: proposed pedagogy skills are validated and learner-approved, never used as a fact source.
- [ ] **BUD-08** (Phase 49): Persona lock and nightly consolidation, gated by the C2 eval as a regression test.
- [ ] **BUD-09** (Phase 53): Avatar driven by TTS visemes, respecting reduced motion.
- [ ] **BUD-10** (Phase 57): Phone reach and Arabic voice, only after a separate security review.
- [ ] **LD-01** (Phase 15): Atom spec schema: 2-4 micro-lessons, a Watch Gym mission, a write-or-speak task, a scout prompt, a practice task and a competency-tagged assessment, at most one new component; the validator blocks an atom missing any (keeps the three threads running every chapter).
- [ ] **LD-02** (Phase 15): Lint: every glossary term's first use in course order has a visual definition card.
- [ ] **LD-03** (Phase 15): Lint: examples are Premier League first; a non-PL example must carry a 'why not PL' tag (other tactical school, selling model, unique open data).
- [ ] **LD-04** (Phase 15): Lint: statistics and ML appear only just in time inside football lessons, with data basics defined or linked as a prerequisite.
- [ ] **LD-05** (Phase 15): Licensing lint: quoted text is capped and always credited and linked; paid books and courses are reference-only (own-words summary plus publisher link).
- [ ] **LD-06** (Phase 15): Scope scan flags out-of-scope material (mental-health content, general data-science detours) in lessons and companion prompts.
- [ ] **LD-07** (Phase 15): Lint: the hook step is a real match moment or pitch question that plays in 15 seconds or less.
- [ ] **QA-06** (Phase 15): Metric code ships with unit tests against published source values; CI blocks a metric module without them.
- [ ] **RSCH-09** (Phase 15): Just-in-time research protocol per atom: GAPS checklist, seed-source verification, registry entry types for public threads (URL plus own-words summary) and reference-only books.
- [ ] **LD-08** (Phase 20): Each chapter ends with a mastery check over its concepts, retrofitted to shipped Track 1 chapters.
- [ ] **LD-09** (Phase 20): Mastery checks include an explain-it-back task where the learner draws or arranges the answer on the pitch.
- [ ] **LD-10** (Phase 18): Interactive Concept Map of the whole course showing mastery status; each lesson's Connect-it step opens it at 'where this shows up next'.
- [ ] **ROLE-03** (Phase 19): Each role pathway page shows the role card (purpose, responsibilities, reporting lines, decisions owned), KPIs, failure modes and career entry points.
- [ ] **ROLE-04** (Phase 19): Animated 'week in the life' timeline per role, in season and in a transfer window.
- [ ] **ROLE-05** (Phase 19): Role outputs (reports, plans, models, briefings), each with a template and a model answer.
- [ ] **ROLE-06** (Phase 19): A role's required tracks and chapters show as a highlighted path on the Concept Map.
- [ ] **ROLE-07** (Phase 19): Pathways cover club, league, federation, data and recruitment routes; the brief's role list is a floor and more roles can be added without schema change.
- [ ] **PROC-01** (Phase 16): Each shipped milestone gets a release tag (e.g. v0.1-track1), starting with Milestone 1.
- [ ] **PROC-02** (Phase 16): Rolling release: after Milestone 1 each milestone ships a chapter or track in concept-map order, building components just before first use.
- [ ] **PROC-03** (Phase 16): Ahead-of-learner guard: planning reads progress and flags when fewer than two unstudied chapters are shipped.
- [ ] **PROC-04** (Phase 16): Feedback-first planning: before each phase read /feedback, progress and mastery, fix confusion points first, adjust to weak spots, and record confusion points in agentmemory.
- [ ] **PROC-05** (Phase 16): One big-picture completeness and ordering review per milestone (Fable only via the escalation protocol, else Opus).
- [ ] **PROC-06** (Phase 16): After each milestone the learner gets a short visual digest: shipped, next, inputs needed, progress stats.
- [ ] **PLAT-05** (Phase 41): Free-text simulators (Negotiation Simulator, Team Talk and Press Conference Simulator, AI Scout Assistant Lab, Speak-It feedback) call the companion's local model through the C2/C3 contracts, with a rubric-only fallback when the companion is offline.

### Content atoms

One requirement per atom: its micro-lessons, Watch Gym mission, write-or-speak task, scout prompt, practice task and assessment ship and pass `coverage:check --level ship`.

- [ ] **ATM-T00.1.1** (Phase 7): App tour and Lesson Loop — brief rows 3
- [ ] **ATM-T00.1.2** (Phase 25): Placement and goals — brief rows 4
- [ ] **ATM-T00.2.1** (Phase 30): The Role Map — brief rows 3
- [ ] **ATM-T00.2.2** (Phase 35): Your readiness meter — brief rows 1
- [ ] **ATM-T01.1.1** (Phase 8): The pitch — brief rows 3
- [ ] **ATM-T01.2.1** (Phase 8): Match, officials and restarts — brief rows 1
- [ ] **ATM-T01.3.1** (Phase 8.1): Fouls, cards and penalties — brief rows 0
- [ ] **ATM-T01.3.2** (Phase 8.1): Offside — brief rows 0
- [ ] **ATM-T01.4.1** (Phase 8.1): Positions and numbers — brief rows 1
- [ ] **ATM-T01.5.1** (Phase 8.2): Formations — brief rows 2
- [ ] **ATM-T01.6.1** (Phase 8.2): Early tactics to catenaccio — brief rows 1
- [ ] **ATM-T01.6.2** (Phase 8.2): Total Football to the PL — brief rows 0
- [ ] **ATM-T02.1.1** (Phase 21): Thirds, zones and 18 boxes — brief rows 6
- [ ] **ATM-T02.1.2** (Phase 22): Five lanes and half-spaces — brief rows 2
- [ ] **ATM-T02.2.1** (Phase 23): Lines, width and depth — brief rows 2
- [ ] **ATM-T02.3.1** (Phase 26): Numerical and positional superiority — brief rows 2
- [ ] **ATM-T02.3.2** (Phase 27): Qualitative and socio-affective superiority — brief rows 2
- [ ] **ATM-T03.1.1** (Phase 29): The four phases — brief rows 2
- [ ] **ATM-T03.1.2** (Phase 31): Shapes in and out of possession — brief rows 4
- [ ] **ATM-T03.2.1** (Phase 33): Attacking and defensive transitions — brief rows 2
- [ ] **ATM-T03.2.2** (Phase 34): Set pieces as a phase — brief rows 1
- [ ] **ATM-T03.3.1** (Phase 37): How phases connect — brief rows 1
- [ ] **ATM-T29.1.1** (Phase 38): Goalkeeper handling and back-pass — brief rows 2
- [ ] **ATM-T29.1.2** (Phase 39): Goalkeeper time limits and penalties — brief rows 1
- [ ] **ATM-T29.2.1** (Phase 43): Positioning and angles — brief rows 1
- [ ] **ATM-T29.2.2** (Phase 44): Shots, crosses and 1v1s — brief rows 1
- [ ] **ATM-T29.2.3** (Phase 46): Distribution and the keeper — brief rows 1
- [ ] **ATM-T29.3.1** (Phase 48): Judging keepers with data — brief rows 1
- [ ] **ATM-T29.4.1** (Phase 50): First touch and passing mechanics — brief rows 1
- [ ] **ATM-T29.4.2** (Phase 51): Dribbling, shooting and heading — brief rows 1
- [ ] **ATM-T29.4.3** (Phase 54): Weak foot and scanning — brief rows 1
- [ ] **ATM-T29.5.1** (Phase 55): Technical profiles by age — brief rows 1
- [ ] **ATM-T04.1.1** (Phase 8): One question per clip — brief rows 8
- [ ] **ATM-T04.1.2** (Phase 56): Reconstructions and legal footage — brief rows 3
- [ ] **ATM-T04.2.1** (Phase 59): Tactical camera versus broadcast — brief rows 3
- [ ] **ATM-T04.2.2** (Phase 60): Where to look off the ball — brief rows 3
- [ ] **ATM-T04.2.3** (Phase 61): Three-pass rewatch — brief rows 2
- [ ] **ATM-T04.3.1** (Phase 63): Watch one player — brief rows 1
- [ ] **ATM-T04.3.2** (Phase 64): Watch one unit or phase — brief rows 1
- [ ] **ATM-T04.4.1** (Phase 65): Watch card and condensed matches — brief rows 2
- [ ] **ATM-T04.4.2** (Phase 67): Pause and predict — brief rows 1
- [ ] **ATM-T04.5.1** (Phase 68): A full half in blocks — brief rows 3
- [ ] **ATM-T04.6.1** (Phase 69): The full 90 and debrief — brief rows 4
- [ ] **ATM-T04.7.1** (Phase 71): Spot it first and clip matching — brief rows 2
- [ ] **ATM-T04.7.2** (Phase 72): My eye is improving — brief rows 2
- [ ] **ATM-T05.1.1** (Phase 73): Build-up structures — brief rows 7
- [ ] **ATM-T05.2.1** (Phase 75): Progressing the ball — brief rows 1
- [ ] **ATM-T05.2.2** (Phase 76): Overloads and isolation — brief rows 3
- [ ] **ATM-T05.2.3** (Phase 77): The third man — brief rows 2
- [ ] **ATM-T05.2.4** (Phase 79): Rotations — brief rows 1
- [ ] **ATM-T05.3.1** (Phase 80): Chance creation and finishing — brief rows 2
- [ ] **ATM-T05.4.1** (Phase 81): Positional play — brief rows 2
- [ ] **ATM-T05.4.2** (Phase 83): Relational play — brief rows 2
- [ ] **ATM-T30.1.1** (Phase 84): Attacking principles — brief rows 2
- [ ] **ATM-T30.1.2** (Phase 85): Defending principles — brief rows 1
- [ ] **ATM-T30.2.1** (Phase 87): Principles, game model, style — brief rows 1
- [ ] **ATM-T30.3.1** (Phase 88): Game state in the data — brief rows 1
- [ ] **ATM-T30.3.2** (Phase 89): How state changes tempo and risk — brief rows 1
- [ ] **ATM-T30.4.1** (Phase 91): Substitutions and chasing games — brief rows 1
- [ ] **ATM-T30.5.1** (Phase 92): Does the coach adapt? — brief rows 1
- [ ] **ATM-T30.5.2** (Phase 93): Tournaments and two-leg ties — brief rows 1
- [ ] **ATM-T06.1.1** (Phase 95): Low, mid and high blocks — brief rows 6
- [ ] **ATM-T06.1.2** (Phase 96): Line height and compactness — brief rows 2
- [ ] **ATM-T06.2.1** (Phase 97): Pressing schemes — brief rows 4
- [ ] **ATM-T06.3.1** (Phase 99): Pressing triggers — brief rows 2
- [ ] **ATM-T06.3.2** (Phase 100): Pressing traps — brief rows 1
- [ ] **ATM-T06.4.1** (Phase 101): Defending the box — brief rows 1
- [ ] **ATM-T07.1.1** (Phase 103): Counter-pressing — brief rows 4
- [ ] **ATM-T07.2.1** (Phase 104): Rest-defence — brief rows 2
- [ ] **ATM-T07.3.1** (Phase 105): Counter-attacks — brief rows 2
- [ ] **ATM-T07.4.1** (Phase 107): Measuring transitions — brief rows 1
- [ ] **ATM-T08.1.1** (Phase 108): Corners — brief rows 3
- [ ] **ATM-T08.1.2** (Phase 109): Free kicks and throw-ins — brief rows 2
- [ ] **ATM-T08.2.1** (Phase 111): Set-piece marking systems — brief rows 1
- [ ] **ATM-T08.3.1** (Phase 112): Designing a routine — brief rows 2
- [ ] **ATM-T08.3.2** (Phase 113): Set-piece data — brief rows 1
- [ ] **ATM-T08.4.1** (Phase 115): The set-piece coach — brief rows 2
- [ ] **ATM-T09.1.1** (Phase 116): Position versus role — brief rows 4
- [ ] **ATM-T09.2.1** (Phase 117): Defensive roles — brief rows 3
- [ ] **ATM-T09.3.1** (Phase 119): Midfield roles — brief rows 2
- [ ] **ATM-T09.4.1** (Phase 120): Attacking roles — brief rows 1
- [ ] **ATM-T09.5.1** (Phase 121): Role signatures in data — brief rows 2
- [ ] **ATM-T36.1.1** (Phase 123): International windows — brief rows 2
- [ ] **ATM-T36.1.2** (Phase 124): Congestion and player unions — brief rows 1
- [ ] **ATM-T36.2.1** (Phase 125): Champions League format — brief rows 1
- [ ] **ATM-T36.2.2** (Phase 127): Europa, Conference, coefficients — brief rows 1
- [ ] **ATM-T36.3.1** (Phase 128): Club World Cup — brief rows 1
- [ ] **ATM-T36.3.2** (Phase 129): World Cup 2026 format — brief rows 1
- [ ] **ATM-T36.4.1** (Phase 131): Promotion, cups, parachutes — brief rows 1
- [ ] **ATM-T36.4.2** (Phase 132): Saudi calendar and AFC — brief rows 1
- [ ] **ATM-T36.5.1** (Phase 133): Revenue by competition — brief rows 1
- [ ] **ATM-T37.1.1** (Phase 134): From the ban to the boom — brief rows 2
- [ ] **ATM-T37.1.2** (Phase 135): Leagues: WSL, NWSL, Liga F, Saudi — brief rows 1
- [ ] **ATM-T37.2.1** (Phase 136): Contracts and standards — brief rows 1
- [ ] **ATM-T37.2.2** (Phase 137): Women's football economics — brief rows 1
- [ ] **ATM-T37.3.1** (Phase 138): ACL risk and cycle-aware training — brief rows 1
- [ ] **ATM-T37.3.2** (Phase 139): Youth pathway differences — brief rows 1
- [ ] **ATM-T37.4.1** (Phase 140): UEFA Women's Champions League — brief rows 1
- [ ] **ATM-T37.4.2** (Phase 141): Women's World Cup — brief rows 1
- [ ] **ATM-T37.5.1** (Phase 142): Joint club strategy — brief rows 1
- [ ] **ATM-T37.5.2** (Phase 143): Women's coaching and director pathways — brief rows 1
- [ ] **ATM-T46.1.1** (Phase 144): The Football League era — brief rows 2
- [ ] **ATM-T46.1.2** (Phase 145): Hillsborough and all-seater — brief rows 1
- [ ] **ATM-T46.2.1** (Phase 146): The 1992 breakaway and Sky — brief rows 1
- [ ] **ATM-T46.2.2** (Phase 147): Early TV money and foreign players — brief rows 1
- [ ] **ATM-T46.3.1** (Phase 148): Bosman and its effects — brief rows 1
- [ ] **ATM-T46.3.2** (Phase 149): Foreign ownership waves — brief rows 1
- [ ] **ATM-T46.4.1** (Phase 150): FFP, PSR and big money — brief rows 1
- [ ] **ATM-T46.4.2** (Phase 151): COVID, Super League, regulation — brief rows 1
- [ ] **ATM-T46.5.1** (Phase 152): Champions and their models — brief rows 1
- [ ] **ATM-T46.5.2** (Phase 153): PL and Saudi money — brief rows 1
- [ ] **ATM-T10.1.1** (Phase 154): Building a game model — brief rows 7
- [ ] **ATM-T10.2.1** (Phase 155): Tactical periodization — brief rows 1
- [ ] **ATM-T10.2.2** (Phase 156): Constraints-led approach — brief rows 1
- [ ] **ATM-T10.2.3** (Phase 157): Session design — brief rows 2
- [ ] **ATM-T10.3.1** (Phase 158): Coaching methods and feedback — brief rows 3
- [ ] **ATM-T10.4.1** (Phase 159): FA and UEFA licences — brief rows 1
- [ ] **ATM-T11.1.1** (Phase 160): The head coach's job — brief rows 14
- [ ] **ATM-T11.2.1** (Phase 161): The weekly microcycle — brief rows 7
- [ ] **ATM-T11.3.1** (Phase 162): Building the game plan — brief rows 5
- [ ] **ATM-T11.4.1** (Phase 163): Pre-match routine and talk — brief rows 5
- [ ] **ATM-T11.4.2** (Phase 164): Reading the game live — brief rows 3
- [ ] **ATM-T11.4.3** (Phase 165): Changing shape and game state — brief rows 2
- [ ] **ATM-T11.4.4** (Phase 166): Substitution timing and logic — brief rows 2
- [ ] **ATM-T11.4.5** (Phase 167): Half-time and post-match messages — brief rows 2
- [ ] **ATM-T11.5.1** (Phase 168): Leading 25 egos — brief rows 4
- [ ] **ATM-T11.5.2** (Phase 169): Hard conversations — brief rows 3
- [ ] **ATM-T11.5.3** (Phase 170): Culture, discipline and trust — brief rows 3
- [ ] **ATM-T11.6.1** (Phase 171): Developing first-team players — brief rows 4
- [ ] **ATM-T11.7.1** (Phase 172): The press conference — brief rows 3
- [ ] **ATM-T11.7.2** (Phase 173): Losing runs and job security — brief rows 3
- [ ] **ATM-T11.8.1** (Phase 174): Klopp, Guardiola, Arteta — brief rows 5
- [ ] **ATM-T11.8.2** (Phase 175): Mourinho, Ferguson, smaller clubs — brief rows 3
- [ ] **ATM-T12.1.1** (Phase 176): Physical demands by position — brief rows 5
- [ ] **ATM-T12.1.2** (Phase 177): GPS and load monitoring — brief rows 3
- [ ] **ATM-T12.2.1** (Phase 178): Periodization and rotation — brief rows 2
- [ ] **ATM-T12.3.1** (Phase 179): Injury risk to return-to-play — brief rows 3
- [ ] **ATM-T12.4.1** (Phase 180): Recovery, nutrition, sport psychology — brief rows 3
- [ ] **ATM-T12.5.1** (Phase 181): The head of performance — brief rows 2
- [ ] **ATM-T31.1.1** (Phase 182): The medical department — brief rows 2
- [ ] **ATM-T31.1.2** (Phase 183): Concussion protocols — brief rows 1
- [ ] **ATM-T31.2.1** (Phase 184): What injury studies show — brief rows 1
- [ ] **ATM-T31.3.1** (Phase 185): Pre-signing medicals — brief rows 1
- [ ] **ATM-T31.3.2** (Phase 186): Fitness clauses in contracts — brief rows 1
- [ ] **ATM-T31.4.1** (Phase 187): Ramadan and performance — brief rows 1
- [ ] **ATM-T31.4.2** (Phase 188): Scheduling around Ramadan — brief rows 1
- [ ] **ATM-T31.5.1** (Phase 189): Heat stress and acclimatisation — brief rows 1
- [ ] **ATM-T31.5.2** (Phase 190): Saudi summers and pre-season — brief rows 1
- [ ] **ATM-T13.1.1** (Phase 191): The analysis cycle — brief rows 11
- [ ] **ATM-T13.2.1** (Phase 192): Opponent build-up and pressing — brief rows 3
- [ ] **ATM-T13.2.2** (Phase 193): Transitions, set pieces, key players — brief rows 3
- [ ] **ATM-T13.2.3** (Phase 194): The dossier and the plan — brief rows 2
- [ ] **ATM-T13.3.1** (Phase 195): Coding a match live — brief rows 3
- [ ] **ATM-T13.3.2** (Phase 196): The half-time package — brief rows 2
- [ ] **ATM-T13.4.1** (Phase 197): Team, unit and player reviews — brief rows 3
- [ ] **ATM-T13.4.2** (Phase 198): KPIs and data with video — brief rows 2
- [ ] **ATM-T13.5.1** (Phase 199): Tools of the trade — brief rows 7
- [ ] **ATM-T13.6.1** (Phase 200): Department structure and workflow — brief rows 6
- [ ] **ATM-T13.6.2** (Phase 201): Trust, adoption and hiring — brief rows 3
- [ ] **ATM-T32.1.1** (Phase 202): The referee pathway — brief rows 2
- [ ] **ATM-T32.1.2** (Phase 203): Referee assessment and fitness — brief rows 1
- [ ] **ATM-T32.2.1** (Phase 204): VAR and goal technology — brief rows 1
- [ ] **ATM-T32.3.1** (Phase 205): Handball and DOGSO — brief rows 1
- [ ] **ATM-T32.3.2** (Phase 206): Why decisions differ — brief rows 1
- [ ] **ATM-T32.4.1** (Phase 207): Cards, suspensions, appeals — brief rows 1
- [ ] **ATM-T32.4.2** (Phase 208): Wider disciplinary processes — brief rows 1
- [ ] **ATM-T32.5.1** (Phase 209): How match-fixing works — brief rows 1
- [ ] **ATM-T32.5.2** (Phase 210): Betting regulation and duties — brief rows 1
- [ ] **ATM-T14.1.1** (Phase 42): From rewatch to written output — brief rows 14
- [ ] **ATM-T14.1.2** (Phase 47): Rubrics, models, fading scaffolds — brief rows 7
- [ ] **ATM-T14.2.1** (Phase 52): Tactical analysis write-up — brief rows 2
- [ ] **ATM-T14.2.2** (Phase 58): Post-match report — brief rows 2
- [ ] **ATM-T14.2.3** (Phase 211): Opposition report — brief rows 2
- [ ] **ATM-T14.2.4** (Phase 62): Scouting report — brief rows 2
- [ ] **ATM-T14.2.5** (Phase 212): Board paper and social breakdown — brief rows 2
- [ ] **ATM-T14.3.1** (Phase 66): The 60-second match summary — brief rows 4
- [ ] **ATM-T14.3.2** (Phase 70): The three-point half-time talk — brief rows 2
- [ ] **ATM-T14.3.3** (Phase 213): Coach presentation and opposition briefing — brief rows 4
- [ ] **ATM-T14.3.4** (Phase 214): Recruitment pitch and board talk — brief rows 2
- [ ] **ATM-T14.4.1** (Phase 74): Clips, stills and report graphics — brief rows 3
- [ ] **ATM-T15.1.1** (Phase 215): Event, tracking and 360 data — brief rows 6
- [ ] **ATM-T15.1.2** (Phase 216): Providers and licences — brief rows 1
- [ ] **ATM-T15.2.1** (Phase 217): Data models and SPADL — brief rows 1
- [ ] **ATM-T15.2.2** (Phase 218): Coordinates and kloppy — brief rows 2
- [ ] **ATM-T15.2.3** (Phase 219): Data quality traps — brief rows 1
- [ ] **ATM-T16.1.1** (Phase 220): Per 90 and possession adjustment — brief rows 8
- [ ] **ATM-T16.2.1** (Phase 221): xG built from scratch — brief rows 3
- [ ] **ATM-T16.2.2** (Phase 222): Expected assists (xA) — brief rows 2
- [ ] **ATM-T16.2.3** (Phase 223): PSxG and goalkeeper metrics — brief rows 3
- [ ] **ATM-T16.3.1** (Phase 224): Expected threat (xT) — brief rows 3
- [ ] **ATM-T16.3.2** (Phase 225): VAEP: valuing every action — brief rows 2
- [ ] **ATM-T16.3.3** (Phase 226): On-ball value (OBV) — brief rows 2
- [ ] **ATM-T16.4.1** (Phase 227): Pitch control — brief rows 3
- [ ] **ATM-T16.4.2** (Phase 228): Expected possession value (EPV) — brief rows 2
- [ ] **ATM-T16.5.1** (Phase 229): PPDA and field tilt — brief rows 4
- [ ] **ATM-T16.5.2** (Phase 230): Progressive actions and packing — brief rows 4
- [ ] **ATM-T16.6.1** (Phase 231): Sample size and noise — brief rows 4
- [ ] **ATM-T16.6.2** (Phase 232): Regression and metric stability — brief rows 2
- [ ] **ATM-T17.1.1** (Phase 233): Reading a role's numbers — brief rows 15
- [ ] **ATM-T17.2.1** (Phase 234): Goalkeepers by the numbers — brief rows 1
- [ ] **ATM-T17.2.2** (Phase 235): Centre-back types — brief rows 1
- [ ] **ATM-T17.2.3** (Phase 236): Full-backs and wing-backs — brief rows 1
- [ ] **ATM-T17.2.4** (Phase 237): The 6 — brief rows 1
- [ ] **ATM-T17.3.1** (Phase 238): The 8 — brief rows 1
- [ ] **ATM-T17.3.2** (Phase 239): The 10 — brief rows 1
- [ ] **ATM-T17.3.3** (Phase 240): Wingers — brief rows 1
- [ ] **ATM-T17.3.4** (Phase 241): Strikers and their sub-roles — brief rows 1
- [ ] **ATM-T17.4.1** (Phase 242): Possession and team style — brief rows 2
- [ ] **ATM-T17.4.2** (Phase 243): League, game state, teammates — brief rows 3
- [ ] **ATM-T17.5.1** (Phase 244): Defensive and passing fakes — brief rows 5
- [ ] **ATM-T17.5.2** (Phase 245): Outcome versus expected — brief rows 3
- [ ] **ATM-T17.5.3** (Phase 246): Minutes, systems and radars — brief rows 5
- [ ] **ATM-T17.6.1** (Phase 247): Skill or luck? — brief rows 3
- [ ] **ATM-T17.6.2** (Phase 248): Comparing two players properly — brief rows 3
- [ ] **ATM-T17.7.1** (Phase 249): From numbers to a verdict — brief rows 3
- [ ] **ATM-T18.1.1** (Phase 250): Python cell and StatsBomb data — brief rows 7
- [ ] **ATM-T18.2.1** (Phase 251): Shot maps and pass networks — brief rows 2
- [ ] **ATM-T18.2.2** (Phase 252): Radars and pizza charts — brief rows 1
- [ ] **ATM-T18.3.1** (Phase 253): Build an xG model — brief rows 1
- [ ] **ATM-T18.3.2** (Phase 254): Compute xT — brief rows 1
- [ ] **ATM-T18.3.3** (Phase 255): Pitch control from tracking — brief rows 2
- [ ] **ATM-T18.4.1** (Phase 256): Labs on your local data — brief rows 1
- [ ] **ATM-T19.1.1** (Phase 257): Classification and regression — brief rows 13
- [ ] **ATM-T19.1.2** (Phase 258): Clustering players into roles — brief rows 2
- [ ] **ATM-T19.2.1** (Phase 259): Projection, ageing and translation — brief rows 4
- [ ] **ATM-T19.2.2** (Phase 260): Valuation and similarity search — brief rows 2
- [ ] **ATM-T19.2.3** (Phase 261): Injury-risk and match models — brief rows 2
- [ ] **ATM-T19.3.1** (Phase 262): Learning from tracking data — brief rows 5
- [ ] **ATM-T19.3.2** (Phase 263): Graph and sequence models — brief rows 2
- [ ] **ATM-T19.4.1** (Phase 264): How broadcast tracking works — brief rows 5
- [ ] **ATM-T19.4.2** (Phase 265): Open computer-vision tools lab — brief rows 2
- [ ] **ATM-T19.5.1** (Phase 266): LLMs drafting reports — brief rows 4
- [ ] **ATM-T19.5.2** (Phase 267): Searching players and video — brief rows 2
- [ ] **ATM-T19.5.3** (Phase 268): AI agents in recruitment — brief rows 1
- [ ] **ATM-T19.5.4** (Phase 269): Hallucination, bias, over-trust — brief rows 4
- [ ] **ATM-T19.6.1** (Phase 270): Validation and leakage — brief rows 3
- [ ] **ATM-T19.6.2** (Phase 271): Calibration, uncertainty, coach usefulness — brief rows 3
- [ ] **ATM-T19.7.1** (Phase 272): Player data rights and GDPR — brief rows 3
- [ ] **ATM-T19.7.2** (Phase 273): Wearable consent and fairness — brief rows 2
- [ ] **ATM-T19.8.1** (Phase 274): Scouting-model portfolio piece — brief rows 1
- [ ] **ATM-T40.1.1** (Phase 275): Data and video vendor map — brief rows 2
- [ ] **ATM-T40.2.1** (Phase 276): Integration, APIs and data ownership — brief rows 1
- [ ] **ATM-T40.3.1** (Phase 277): Evaluating accuracy and licences — brief rows 1
- [ ] **ATM-T40.3.2** (Phase 278): Pricing and contract terms — brief rows 1
- [ ] **ATM-T40.4.1** (Phase 279): Build versus buy — brief rows 1
- [ ] **ATM-T20.1.1** (Phase 280): The head of data role — brief rows 8
- [ ] **ATM-T20.2.1** (Phase 281): Buying data and build versus buy — brief rows 5
- [ ] **ATM-T20.2.2** (Phase 282): Warehouse, pipelines and dashboards — brief rows 5
- [ ] **ATM-T20.3.1** (Phase 283): Building the data team — brief rows 5
- [ ] **ATM-T20.4.1** (Phase 284): Winning the coach over — brief rows 3
- [ ] **ATM-T20.4.2** (Phase 285): Sporting director, recruitment, medical — brief rows 3
- [ ] **ATM-T20.4.3** (Phase 286): Models into decisions — brief rows 2
- [ ] **ATM-T20.4.4** (Phase 287): Why analytics gets ignored — brief rows 2
- [ ] **ATM-T20.5.1** (Phase 288): Research agenda and impact — brief rows 4
- [ ] **ATM-T20.6.1** (Phase 289): Liverpool's research team — brief rows 2
- [ ] **ATM-T20.6.2** (Phase 290): Brentford, Brighton and others — brief rows 3
- [ ] **ATM-T21.1.1** (Phase 78): The scout's eye — brief rows 14
- [ ] **ATM-T21.1.2** (Phase 82): By position and by age — brief rows 2
- [ ] **ATM-T21.2.1** (Phase 86): On-ball and off-ball — brief rows 3
- [ ] **ATM-T21.2.2** (Phase 90): Decisions, body shape, scanning — brief rows 3
- [ ] **ATM-T21.2.3** (Phase 94): Mistakes and communication — brief rows 2
- [ ] **ATM-T21.3.1** (Phase 98): Technical and tactical grading — brief rows 2
- [ ] **ATM-T21.3.2** (Phase 102): Physical and character — brief rows 2
- [ ] **ATM-T21.4.1** (Phase 106): Live versus video — brief rows 1
- [ ] **ATM-T21.5.1** (Phase 291): Youth scouting and relative age — brief rows 2
- [ ] **ATM-T21.6.1** (Phase 110): Grading scales — brief rows 1
- [ ] **ATM-T21.6.2** (Phase 114): Writing the scouting report — brief rows 3
- [ ] **ATM-T21.7.1** (Phase 118): Diary, trips and match selection — brief rows 3
- [ ] **ATM-T21.7.2** (Phase 122): Ethics and conduct — brief rows 1
- [ ] **ATM-T22.1.1** (Phase 292): Squad mapping — brief rows 7
- [ ] **ATM-T22.1.2** (Phase 293): Role profiles and player DNA — brief rows 3
- [ ] **ATM-T22.2.1** (Phase 294): Data-led shortlists — brief rows 3
- [ ] **ATM-T22.2.2** (Phase 295): Similarity and league strength — brief rows 4
- [ ] **ATM-T22.2.3** (Phase 296): Age curves — brief rows 2
- [ ] **ATM-T22.3.1** (Phase 297): The recruitment workflow — brief rows 2
- [ ] **ATM-T22.3.2** (Phase 298): Risk and the recruitment meeting — brief rows 4
- [ ] **ATM-T22.4.1** (Phase 299): Networks and where value hides — brief rows 3
- [ ] **ATM-T22.5.1** (Phase 300): Leading the scout network — brief rows 5
- [ ] **ATM-T22.5.2** (Phase 301): Budget, platforms and calendar — brief rows 3
- [ ] **ATM-T22.5.3** (Phase 302): Succession and agents — brief rows 2
- [ ] **ATM-T22.6.1** (Phase 303): Your scouting model project — brief rows 1
- [ ] **ATM-T41.1.1** (Phase 304): Background checks — brief rows 2
- [ ] **ATM-T41.2.1** (Phase 305): Negotiation theory for directors — brief rows 1
- [ ] **ATM-T23.1.1** (Phase 306): How a transfer happens — brief rows 24
- [ ] **ATM-T23.1.2** (Phase 307): Windows, TMS and market moves — brief rows 4
- [ ] **ATM-T23.2.1** (Phase 308): Valuation inputs — brief rows 6
- [ ] **ATM-T23.2.2** (Phase 309): Comparables and value models — brief rows 3
- [ ] **ATM-T23.2.3** (Phase 310): Asking, walk-away, expected fee — brief rows 2
- [ ] **ATM-T23.3.1** (Phase 311): Bid structure and add-ons — brief rows 7
- [ ] **ATM-T23.3.2** (Phase 312): Loan option versus obligation — brief rows 1
- [ ] **ATM-T23.3.3** (Phase 313): Avoiding overpaying — brief rows 1
- [ ] **ATM-T23.4.1** (Phase 314): When to sell, sell or keep — brief rows 4
- [ ] **ATM-T23.4.2** (Phase 315): Buyers and creating competition — brief rows 3
- [ ] **ATM-T23.4.3** (Phase 316): Sell-on and buy-back — brief rows 1
- [ ] **ATM-T23.4.4** (Phase 317): Profit on sale and selling clubs — brief rows 2
- [ ] **ATM-T23.5.1** (Phase 318): Wage bands, bonuses, image rights — brief rows 8
- [ ] **ATM-T23.5.2** (Phase 319): Contract length and release clauses — brief rows 2
- [ ] **ATM-T23.5.3** (Phase 320): Expiry risk and Bosman — brief rows 2
- [ ] **ATM-T23.5.4** (Phase 321): Wage-to-revenue and wage data — brief rows 2
- [ ] **ATM-T23.6.1** (Phase 322): Agent rules and fees — brief rows 4
- [ ] **ATM-T23.6.2** (Phase 323): Negotiation and renewals — brief rows 3
- [ ] **ATM-T23.7.1** (Phase 324): RSTP and loan rules — brief rows 5
- [ ] **ATM-T23.7.2** (Phase 325): Solidarity and training compensation — brief rows 3
- [ ] **ATM-T23.7.3** (Phase 326): Work permits — brief rows 1
- [ ] **ATM-T23.8.1** (Phase 327): Amortisation and impairment — brief rows 4
- [ ] **ATM-T23.8.2** (Phase 328): Cash flow versus accounting — brief rows 2
- [ ] **ATM-T23.8.3** (Phase 329): Squad-cost rules for deals — brief rows 3
- [ ] **ATM-T23.8.4** (Phase 330): Worked club accounts — brief rows 1
- [ ] **ATM-T23.9.1** (Phase 331): Loan strategy — brief rows 3
- [ ] **ATM-T23.9.2** (Phase 332): Monitoring loans — brief rows 3
- [ ] **ATM-T23.10.1** (Phase 333): Great sales and record deals — brief rows 3
- [ ] **ATM-T23.10.2** (Phase 334): Bad buys and expiry disasters — brief rows 2
- [ ] **ATM-T23.10.3** (Phase 335): Smart free transfers — brief rows 1
- [ ] **ATM-T34.1.1** (Phase 336): Emergency and free-agent registration — brief rows 2
- [ ] **ATM-T34.2.1** (Phase 337): UEFA squad lists — brief rows 1
- [ ] **ATM-T34.3.1** (Phase 338): Deal-sheet errors and failed registrations — brief rows 1
- [ ] **ATM-T34.4.1** (Phase 339): Work permits: UK and Saudi — brief rows 1
- [ ] **ATM-T24.1.1** (Phase 340): Academy director and EPPP — brief rows 7
- [ ] **ATM-T24.1.2** (Phase 341): Age phases and curriculum — brief rows 2
- [ ] **ATM-T24.2.1** (Phase 342): Long-term player development — brief rows 1
- [ ] **ATM-T24.2.2** (Phase 343): Relative age and maturation — brief rows 2
- [ ] **ATM-T24.2.3** (Phase 344): Youth talent ID — brief rows 1
- [ ] **ATM-T24.3.1** (Phase 345): Development plans and welfare — brief rows 2
- [ ] **ATM-T24.4.1** (Phase 346): Pathway to the first team — brief rows 5
- [ ] **ATM-T24.4.2** (Phase 347): Measuring academy success — brief rows 1
- [ ] **ATM-T24.5.1** (Phase 348): Academy as a business — brief rows 2
- [ ] **ATM-T24.6.1** (Phase 349): Producers versus sellers — brief rows 1
- [ ] **ATM-T35.1.1** (Phase 350): Why football is regulated — brief rows 2
- [ ] **ATM-T35.2.1** (Phase 351): UEFA sanctions and cases — brief rows 1
- [ ] **ATM-T35.3.1** (Phase 352): PSR history and cases — brief rows 1
- [ ] **ATM-T35.4.1** (Phase 353): LaLiga cost control — brief rows 1
- [ ] **ATM-T35.5.1** (Phase 354): Saudi financial oversight — brief rows 1
- [ ] **ATM-T35.6.1** (Phase 355): One transfer, four regimes — brief rows 1
- [ ] **ATM-T35.6.2** (Phase 356): Accounting tricks versus substance — brief rows 1
- [ ] **ATM-T25.1.1** (Phase 357): The sporting director job — brief rows 8
- [ ] **ATM-T25.2.1** (Phase 358): Club philosophy and profiles — brief rows 5
- [ ] **ATM-T25.3.1** (Phase 359): Coach profiling and shortlist — brief rows 4
- [ ] **ATM-T25.3.2** (Phase 360): Interviews and coach contracts — brief rows 2
- [ ] **ATM-T25.3.3** (Phase 361): Managing and changing the coach — brief rows 2
- [ ] **ATM-T25.4.1** (Phase 362): Department design and budgets — brief rows 6
- [ ] **ATM-T25.5.1** (Phase 363): Three-year squad map — brief rows 3
- [ ] **ATM-T25.5.2** (Phase 364): Renewals, cycles and windows — brief rows 3
- [ ] **ATM-T25.6.1** (Phase 365): Football budget and SCR — brief rows 5
- [ ] **ATM-T25.7.1** (Phase 366): Frameworks and pre-mortems — brief rows 5
- [ ] **ATM-T25.7.2** (Phase 367): Sunk cost, recency, star power — brief rows 3
- [ ] **ATM-T25.8.1** (Phase 368): Owners and the board — brief rows 3
- [ ] **ATM-T25.8.2** (Phase 369): Coach, players and agents — brief rows 3
- [ ] **ATM-T25.8.3** (Phase 370): Fans, media and crisis — brief rows 3
- [ ] **ATM-T25.9.1** (Phase 371): Multi-club ownership — brief rows 4
- [ ] **ATM-T25.10.1** (Phase 372): Case study: Brighton — brief rows 2
- [ ] **ATM-T25.10.2** (Phase 373): Case study: Brentford — brief rows 1
- [ ] **ATM-T25.10.3** (Phase 374): Case study: Liverpool, Klopp, FSG — brief rows 1
- [ ] **ATM-T25.10.4** (Phase 375): Case study: Manchester City — brief rows 1
- [ ] **ATM-T25.10.5** (Phase 376): Case study: Arsenal's rebuild — brief rows 1
- [ ] **ATM-T25.10.6** (Phase 377): Cautionary tales — brief rows 1
- [ ] **ATM-T25.10.7** (Phase 378): Midtjylland, Benfica, Red Bull — brief rows 3
- [ ] **ATM-T45.1.1** (Phase 379): AFC and Saudi licence routes — brief rows 2
- [ ] **ATM-T45.2.1** (Phase 380): Director and management education — brief rows 1
- [ ] **ATM-T45.3.1** (Phase 381): Analyst and data career routes — brief rows 1
- [ ] **ATM-T45.3.2** (Phase 382): Portfolio and proof of work — brief rows 1
- [ ] **ATM-T45.4.1** (Phase 383): Typical director backgrounds — brief rows 1
- [ ] **ATM-T45.4.2** (Phase 384): Network and the Saudi market — brief rows 1
- [ ] **ATM-T26.1.1** (Phase 385): The CEO's job — brief rows 6
- [ ] **ATM-T26.1.2** (Phase 386): Revenue streams and distribution — brief rows 6
- [ ] **ATM-T26.2.1** (Phase 387): Sponsorship and brand — brief rows 2
- [ ] **ATM-T26.2.2** (Phase 388): Fans, digital and global growth — brief rows 3
- [ ] **ATM-T26.3.1** (Phase 389): Stadium and ticketing — brief rows 2
- [ ] **ATM-T26.4.1** (Phase 390): Budget, cash and debt — brief rows 3
- [ ] **ATM-T26.4.2** (Phase 391): Ownership and investment — brief rows 1
- [ ] **ATM-T26.4.3** (Phase 392): Reading annual accounts — brief rows 1
- [ ] **ATM-T26.5.1** (Phase 393): Board and the regulator — brief rows 2
- [ ] **ATM-T26.5.2** (Phase 394): Owners' test and fan rules — brief rows 2
- [ ] **ATM-T26.6.1** (Phase 395): Leading the whole club — brief rows 3
- [ ] **ATM-T39.1.1** (Phase 396): Germany: 50+1 and licensing — brief rows 2
- [ ] **ATM-T39.2.1** (Phase 397): MLS: single entity and cap — brief rows 1
- [ ] **ATM-T39.3.1** (Phase 398): Brazil: SAF law — brief rows 1
- [ ] **ATM-T39.3.2** (Phase 399): South American export economy — brief rows 1
- [ ] **ATM-T39.4.1** (Phase 400): Multi-club and state ownership — brief rows 1
- [ ] **ATM-T39.5.1** (Phase 401): Compare the models — brief rows 1
- [ ] **ATM-T42.1.1** (Phase 402): Media landscape and obligations — brief rows 2
- [ ] **ATM-T42.2.1** (Phase 403): Crisis statements — brief rows 1
- [ ] **ATM-T42.2.2** (Phase 404): Social media policy — brief rows 1
- [ ] **ATM-T42.3.1** (Phase 405): Reporting to owners without leaking — brief rows 1
- [ ] **ATM-T42.4.1** (Phase 406): Talking to fans — brief rows 1
- [ ] **ATM-T44.1.1** (Phase 407): Stadium economics — brief rows 2
- [ ] **ATM-T44.2.1** (Phase 408): Safety and sightlines — brief rows 1
- [ ] **ATM-T44.2.2** (Phase 409): Pitch technology and climate — brief rows 1
- [ ] **ATM-T44.3.1** (Phase 410): Training ground design — brief rows 1
- [ ] **ATM-T44.4.1** (Phase 411): Megaproject delivery risk — brief rows 1
- [ ] **ATM-T44.4.2** (Phase 412): The 2034 stadium programme — brief rows 1
- [ ] **ATM-T44.5.1** (Phase 413): Stadium and facility standards — brief rows 1
- [ ] **ATM-T27.1.1** (Phase 414): The Handbook and checking rules — brief rows 14
- [ ] **ATM-T27.1.2** (Phase 415): Ownership and the regulator — brief rows 2
- [ ] **ATM-T27.2.1** (Phase 416): SCR, SSR and UEFA rules — brief rows 3
- [ ] **ATM-T27.2.2** (Phase 417): Broadcast and commercial money — brief rows 2
- [ ] **ATM-T27.2.3** (Phase 418): Reading a PL club's accounts — brief rows 1
- [ ] **ATM-T27.3.1** (Phase 419): Squad, homegrown, permits, EPPP — brief rows 5
- [ ] **ATM-T27.4.1** (Phase 420): Strategy by club type — brief rows 1
- [ ] **ATM-T27.5.1** (Phase 421): Saudi Pro League structure — brief rows 2
- [ ] **ATM-T27.5.2** (Phase 422): PACE and foreign-player rules — brief rows 2
- [ ] **ATM-T27.5.3** (Phase 423): Career paths at home — brief rows 1
- [ ] **ATM-T33.1.1** (Phase 424): FIFA and the pyramid — brief rows 2
- [ ] **ATM-T33.1.2** (Phase 425): Football Tribunal and the DRC — brief rows 1
- [ ] **ATM-T33.1.3** (Phase 426): CAS and EU courts — brief rows 1
- [ ] **ATM-T33.2.1** (Phase 427): Contract stability and breach — brief rows 1
- [ ] **ATM-T33.3.1** (Phase 428): International minor transfers — brief rows 1
- [ ] **ATM-T33.3.2** (Phase 429): Academy protection and safeguarding — brief rows 1
- [ ] **ATM-T33.4.1** (Phase 430): Third-party ownership — brief rows 1
- [ ] **ATM-T33.5.1** (Phase 431): The anti-doping system — brief rows 1
- [ ] **ATM-T33.5.2** (Phase 432): Doping cases and club duties — brief rows 1
- [ ] **ATM-T38.1.1** (Phase 433): SAFF, SPL and the ministry — brief rows 2
- [ ] **ATM-T38.1.2** (Phase 434): Club ownership and privatisation — brief rows 1
- [ ] **ATM-T38.2.1** (Phase 435): Foreign quota, lists and windows — brief rows 1
- [ ] **ATM-T38.3.1** (Phase 436): Saudi cups and Asia — brief rows 1
- [ ] **ATM-T38.3.2** (Phase 437): Club World Cup and Asian slots — brief rows 1
- [ ] **ATM-T38.4.1** (Phase 438): Vision 2030 and sport — brief rows 1
- [ ] **ATM-T38.4.2** (Phase 439): The 2034 World Cup — brief rows 1
- [ ] **ATM-T38.5.1** (Phase 440): Academies and the national team — brief rows 1
- [ ] **ATM-T38.5.2** (Phase 441): Foreign stars, wages, recruitment — brief rows 1
- [ ] **ATM-T43.1.1** (Phase 442): Super League and the Fan-led Review — brief rows 2
- [ ] **ATM-T43.1.2** (Phase 443): Club collapses — brief rows 1
- [ ] **ATM-T43.2.1** (Phase 444): The regulator: Act and licence — brief rows 1
- [ ] **ATM-T43.3.1** (Phase 445): Fan voice and heritage — brief rows 1
- [ ] **ATM-T43.4.1** (Phase 446): What Saudi could borrow — brief rows 1
- [ ] **ATM-T28.1.1** (Phase 126): A week in each role — brief rows 1
- [ ] **ATM-T28.1.2** (Phase 447): KPIs and how roles fail — brief rows 2
- [ ] **ATM-T28.1.3** (Phase 448): Role outputs and model answers — brief rows 1
- [ ] **ATM-T28.1.4** (Phase 130): Career entry points — brief rows 1
- [ ] **ATM-T28.2.1** (Phase 449): The club simulator — brief rows 3
- [ ] **ATM-T28.3.1** (Phase 450): Seat: sporting director — brief rows 5
- [ ] **ATM-T28.3.2** (Phase 451): Seat: head coach — brief rows 6
- [ ] **ATM-T28.3.3** (Phase 452): Seat: performance analysis — brief rows 4
- [ ] **ATM-T28.3.4** (Phase 453): Seat: data science — brief rows 3
- [ ] **ATM-T28.3.5** (Phase 454): Seat: head of recruitment — brief rows 4
- [ ] **ATM-T28.3.6** (Phase 455): Seat: academy director — brief rows 3
- [ ] **ATM-T28.3.7** (Phase 456): Seat: CEO — brief rows 4
- [ ] **ATM-T28.4.1** (Phase 457): Role exams — brief rows 1
- [ ] **ATM-T28.4.2** (Phase 458): Season review and portfolio — brief rows 3

<!-- END GENERATED -->

## v2 Requirements

Deferred to later milestones. Each track gets just-in-time research before it is built.

### Watching, Writing, Speaking
- **WG-L2**: Watch Gym Levels 2–5 (sequences, condensed matches, halves, full 90 minutes with live notes)
- **WRT-01**: Write & Speak track (Track 14) with fading scaffolds, Report Writer and Speak-It Coach
- **EYE-01**: "My eye is improving" chart (needs ~20 recorded attempts)
- **REV-01**: Weekly review generated from weak spots

### Tactics, Coaching, Analysis
- **TAC-01**: Tracks 2–8 (space, phases, attacking, defending, transitions, set pieces)
- **ROLE-01**: Tracks 9–13 (roles, coaching, head coach, sports science, performance analysis)

### Data and AI
- **DATA-01**: Tracks 15–20 (data, metrics, stats by position, Python lab with Pyodide/DuckDB-WASM, football AI/ML, head of data science)
- **LOCAL-01**: Pipeline support for the learner's local big-5 event and Wyscout data (paths asked before Track 15/18 work)

### Recruitment, Money, Leadership
- **REC-01**: Tracks 21–27 (scouting I/II, transfers and valuation, academy, sporting director, CEO, PL system + Saudi Pro League module)
- **CAP-01**: Track 28 capstone Club Simulator and per-role portfolios
- **ROLE-02**: Role readiness meter, role exams and portfolio status

## Out of Scope

| Feature | Reason |
|---------|--------|
| Losable streaks, hearts, XP, leaderboards, overdue counters, guilt copy | ADHD anti-patterns; brief §8 |
| Timed quizzes, hard locks, autoplay, placement scores | Pressure and gating hurt this learner (research FEATURES.md) |
| Copyrighted video stored in the repo or overlays on YouTube iframes | Licensing; no camera homography on embeds |
| FBref advanced stats | Opta stats removed 2026-01-20 (research PITFALLS.md) |
| Scraping sites whose ToS forbid it | Brief §2.2 |
| Accounts, cloud sync, multi-user | Single learner, local-first |
| Translation / non-English UI | English only (brief §1) |
| Mental-health content | Learning tool, not therapy (brief §1) |
| General data-science course | Separate course covers it (brief §1) |
| Public deployment | Deployment Protection must cover all deployments |

## Traceability

Populated during roadmap creation (2026-11-27). Each requirement maps to exactly one phase: the phase that first builds and enforces it. QA-01 to QA-05 are standing gates for every lesson, so lessons in Phases 7 and 8 must pass them.

| Requirement | Phase | Status |
|-------------|-------|--------|
| SETUP-01 | Phase 1 | Complete |
| SETUP-02 | Phase 1 | Complete |
| SETUP-03 | Phase 1 | Complete |
| SETUP-04 | Phase 1 | Complete |
| SETUP-05 | Phase 1 | Complete |
| SETUP-06 | Phase 1 | Complete |
| SETUP-07 | Phase 1 | Complete |
| PLAT-01 | Phase 1 | Complete |
| RSCH-01 | Phase 2 | Complete |
| RSCH-02 | Phase 2 | Complete |
| RSCH-03 | Phase 2 | Complete |
| RSCH-04 | Phase 2 | Complete |
| RSCH-05 | Phase 2 | Complete |
| RSCH-06 | Phase 2 | Complete |
| PITCH-01 | Phase 3 | Complete |
| PITCH-02 | Phase 3 | Complete |
| PITCH-03 | Phase 3 | Complete |
| PITCH-04 | Phase 3 | Complete |
| PIPE-01 | Phase 3 | Complete |
| PIPE-02 | Phase 3 | Complete |
| PIPE-03 | Phase 3 | Complete |
| PIPE-04 | Phase 3 | Complete |
| DSGN-01 | Phase 4 | Complete |
| DSGN-02 | Phase 4 | Complete |
| DSGN-03 | Phase 4 | Complete |
| DSGN-04 | Phase 4 | Complete |
| QA-02 | Phase 4 | Complete |
| CONT-01 | Phase 5 | Complete |
| CONT-02 | Phase 5 | Complete |
| CONT-03 | Phase 5 | Complete |
| CONT-04 | Phase 5 | Complete |
| CONT-05 | Phase 5 | Complete |
| CONT-06 | Phase 5 | Complete |
| PLAT-02 | Phase 5 | Complete |
| PLAT-03 | Phase 5 | Complete |
| PLAT-04 | Phase 5 | Complete |
| QA-01 | Phase 5 | Complete |
| QA-03 | Phase 5 | Complete |
| QA-04 | Phase 5 | Complete |
| QA-05 | Phase 5 | Complete |
| LRN-01 | Phase 6 | Complete |
| LRN-02 | Phase 6 | Complete |
| LRN-03 | Phase 6 | Complete |
| LRN-04 | Phase 6 | Complete |
| LRN-05 | Phase 6 | Complete |
| LRN-06 | Phase 6 | Complete |
| LRN-07 | Phase 6 | Complete |
| PROG-01 | Phase 6 | Complete |
| PROG-02 | Phase 6 | Complete |
| PROG-03 | Phase 6 | Complete |
| PROG-04 | Phase 6 | Complete |
| PROG-05 | Phase 6 | Complete |
| PROG-06 | Phase 6 | Complete |
| GOLD-01 | Phase 7 | Complete |
| GOLD-02 | Phase 7 | Complete |
| T0-01 | Phase 7 | Complete |
| T0-02 | Phase 7 | Complete |
| T0-03 | Phase 7 | Complete |
| T0-04 | Phase 7 | Complete |
| T0-05 | Phase 7 | Complete |
| T0-06 | Phase 8.1 | Pending |
| T1-01 | Phase 8.1 | Pending |
| T1-02 | Phase 8 | Complete |
| T1-03 | Phase 8.1 | Pending |
| T1-04 | Phase 8.2 | Pending |
| T1-05 | Phase 8.2 | Pending |
| T1-06 | Phase 8.2 | Pending |
| WG-01 | Phase 8 | Complete |
| WG-02 | Phase 8 | Complete |
| WG-03 | Phase 8 | Complete |
| WG-04 | Phase 8 | Complete |

**Coverage:**
- v1 requirements: 71 total
- Mapped to phases: 71 (100%)
- Unmapped: 0

---
*Requirements defined: 2026-11-27*
*Last updated: 2026-11-27 after roadmap creation (traceability populated)*
