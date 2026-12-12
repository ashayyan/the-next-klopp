# Roadmap: The Next Klopp

## Overview

The Next Klopp is built in eight phases that take the project from an empty folder to a learner who is studying. Phase 1 fixes the toolchain, the guarded repo and the shared schemas. Phase 2 runs the Wave 1 research sprint and ends at the first learner checkpoint (approve the concept map and curriculum draft). Phase 3 builds the one canonical pitch and the open-data pipeline that feed a single Scene/Frame format. Phase 4 renders 2-3 visual directions, ends at the second learner checkpoint (pick one), then writes DESIGN.md, tokens and the component gallery. Phase 5 builds the content engine (MDX + JSON lessons, validator, claim components, Playwright walker, quality gates) and the app shell, and proves Vercel protection. Phase 6 builds the learner-facing runtime and the quiet, ADHD-safe progress system. Phase 7 pushes a tracer lesson through every layer, polishes it into the golden lesson, and ships Track 0 (Start Here). Phase 8 ships Track 1 (The Game) and Watch Gym Level 1, so the learner can study football and start training their eye.

Brief Milestone 0 ends with the golden lesson (first half of Phase 7). Brief Milestone 1 is Track 0 (second half of Phase 7), Track 1 and Watch Gym Level 1 (Phase 8). The learner can start studying as soon as Phase 7 ships.

The quality gates (QA-01 to QA-05) are standing gates for every lesson. Each is mapped to the phase that first builds its mechanism: QA-02 in Phase 4, QA-01, QA-03, QA-04 and QA-05 in Phase 5. Lessons in Phases 7 and 8 must pass all of them.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Setup & Contracts** - Verified toolchain, guarded private repo with CI, running app skeleton, decision records and shared schemas (completed 2026-11-28)
- [x] **Phase 2: Research Wave 1** - Parallel research, data-coverage matrix, clip-supply decision, machine-readable registry and concept map, learner approval checkpoint (completed 2026-11-28)
- [x] **Phase 3: Pitch Standard & Data Pipeline** - Canonical pitch renderer, coordinate converters, glyphs and legend, Scene/Frame format, kloppy pipeline with licence gates (completed 2026-11-28)
- [x] **Phase 4: Design Direction & System** - 2-3 rendered directions, learner pick, DESIGN.md, tokens, component gallery, screenshot-review gate (completed 2026-11-28)
- [x] **Phase 5: Content Engine, App Shell & Deploy** - Lesson-as-data engine, validator, claim components, Playwright walker, quality gates, shell, protected Vercel deploy (completed 2026-11-29)
- [x] **Phase 6: Learner Experience & Progress** - Lesson Loop runtime, glossary, focus mode, confusion button, accessibility, local progress, capped FSRS queue, low-energy and welcome-back (completed 2026-11-29)
- [x] **Phase 7: Golden Lesson & Track 0** - Tracer lesson through every layer, polished golden lesson, app tour, placement diagnostic, goals page, Role Map (completed 2026-11-30)
- [x] **Phase 8: Track 1 & Watch Gym Level 1** - Budget and CI headroom, chapters, Watch Gym Level 1 (clips answered on a pitch panel), Track 1 Chapters 1-2 (pitch, match and officials) (completed 2026-12-04)
- [x] **Phase 9: Coverage ledger and gate** - Brief ledger (1,502 rows), 438 atoms, Phases 9-458 generated, two-level coverage gate in pre-push and CI (completed 2026-12-04)
- Phases 10-458 are listed in the generated block below (`docs/coverage/phases.json`); they are not repeated here.
- [ ] **Phase 8.1: Offside & Chapters 3-4** (INSERTED) - Interactive offside demo, Chapters 3-4 (fouls and offside, positions and numbers), new clips from the learner's data run, PFSA question
- [ ] **Phase 8.2: Board, timeline, Chapters 5-6 & close-out** (INSERTED) - Tactics Board v1, tactics timeline, Chapters 5-6 (formations, history of tactics), Milestone 1 close-out

## Phase Details

### Phase 1: Setup & Contracts
**Goal:** As a learner who relies on Claude to build everything, I want to have a verified toolchain, a guarded private repo and a running app skeleton, so that every later phase builds on safe, reproducible foundations.
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: SETUP-01, SETUP-02, SETUP-03, SETUP-04, SETUP-05, SETUP-06, SETUP-07, PLAT-01
**Success Criteria** (what must be TRUE):
  1. `docs/SETUP.md` lists every required tool (GSD Core, agentmemory, K-Dense Scientific Agent Skills, taste-skill v2 installed project-locally, frontend-design, web-design-guidelines, ui-ux-pro-max, a dataviz skill) with the version verified against its current README, shows `offer-k-dense-web` as disabled, and records the model-routing table; `docs/FABLE_LOG.md` holds the 4-step escalation protocol and the 3-per-milestone cap.
  2. Learner runs one documented command (`npm run dev`) on Windows and opens the app skeleton at a fixed port; the same skeleton builds from a clean clone in CI, including a Windows smoke job.
  3. The private repo `the-next-klopp` exists with protected `main`, and a PR must pass lint, typecheck, unit tests, build and the Windows smoke job; a test commit containing a raw-data file, an oversized file or a fake secret is rejected by the repo guards (`.gitignore`, `.gitattributes` with `eol=lf`, size/path guard, secret scanning, `.env.example` present).
  4. Querying agentmemory returns the learner profile and the project rules, and no raw research dumps are stored in it.
  5. `docs/decisions/` holds a record for each of: Vite SPA vs Next.js, router, storage engine, Vercel scope, study/dev server split, path-with-spaces handling; `/schemas` holds source, concept, competency and role schemas that sample fixtures validate against, before any research agent is spawned.
**Plans**: 9/9 plans complete in 5 waves

Plans:
**Wave 1**
- [x] 01-01-PLAN.md — Guard-first commit on the phase branch, private repo created, branch-per-phase on (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01-02-PLAN.md — Pinned Vite/React/TS stack, home route on fixed ports 4173/5173, smoke script (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01-03-PLAN.md — Biome + Vitest config, dev-only /dev and not-found routes, README one-command start (wave 3)
- [x] 01-07-PLAN.md — Project-local skills + K-Dense subset, agent_skills fix, model routing, FABLE_LOG, pipeline stub (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 01-04-PLAN.md — Guard tests, conventional-commit check, husky hooks proven by verify-setup (wave 4)
- [x] 01-05-PLAN.md — Source/concept/competency/role JSON Schemas, Zod mirrors, dual-validator fixtures test (wave 4)
- [x] 01-06-PLAN.md — ADRs 0001-0006 with a structure test (wave 4)
- [x] 01-08-PLAN.md — docs/SETUP.md toolchain record, learner profile and rules stored in agentmemory (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 01-09-PLAN.md — CI workflow, branch protection attempt + ADR 0007, Phase 1 PR with six green checks (wave 5)
**Research flag**: none (standard patterns). Two decisions need the learner's confirmation at the next checkpoint: study vs dev server split (D6) and moving the project to a path without spaces (D10).

### Phase 2: Research Wave 1
**Goal:** As a learner, I want to review and approve a short visual summary of the research Milestones 0 and 1 depend on, so that no design or lesson work starts on unverified football, licensing or learning-science ground.
**Mode:** mvp
**Depends on**: Phase 1 (schemas, repo, skills, agentmemory)
**Requirements**: RSCH-01, RSCH-02, RSCH-03, RSCH-04, RSCH-05, RSCH-06
**Success Criteria** (what must be TRUE):
  1. Every Wave 1 domain (laws, pitch geometry, positions, formations, tactics history, how analysts watch, learning science for ADHD, role definitions, PL data sources, interactive explainer inspiration) has `research/<domain>/findings.md`, `sources.json` and `visual_ideas.md`, and every `sources.json` entry validates against the source schema.
  2. A script-generated data-coverage matrix (provider x competition x season x data type) states for each cell whether Premier League matches exist, and a recorded Watch Gym L1 clip-supply decision names the chosen route (open-data reconstruction, learner local clips, YouTube link-out) with its licence evidence.
  3. `research/SOURCE_REGISTRY.json` (with read / automated_access / redistribute / derivative licence fields and a defined fetched-excerpt format the verifier can check), `concept-map.json`, `roles.json` and `competencies.json` validate against the schemas; `CONCEPT_MAP.md`, `CURRICULUM_DRAFT.md` and `ROLE_COMPETENCIES.md` regenerate from them; FBref advanced stats are recorded as a removed source.
  4. `research/GAPS.md` lists every domain deferred to just-in-time research together with the track it must precede.
  5. Learner reads a short visual summary of the concept map and curriculum draft and approves it (or sends feedback) before any DESIGN.md work begins.
**Plans**: 21/21 plans complete in 9 waves

Plans:
**Wave 1**
- [x] 02-01-PLAN.md — Research gate, seed source ids, excerpt hash CLI, research contract README (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02-02-PLAN.md — Coverage-matrix script (`klopp-pipeline coverage`), fixtures, committed PL matrix (wave 2)
- [x] 02-05-PLAN.md — Research: laws-of-the-game (wave 2)
- [x] 02-06-PLAN.md — Research: pitch-geometry (wave 2)
- [x] 02-07-PLAN.md — Research: positions-and-numbering (wave 2)
- [x] 02-08-PLAN.md — Research: formations (wave 2)
- [x] 02-09-PLAN.md — Research: tactics-history (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 02-03-PLAN.md — Graph library and Markdown view generator on fixtures (wave 3)
- [x] 02-10-PLAN.md — Research: how-analysts-watch (wave 3)
- [x] 02-11-PLAN.md — Research: learning-science-adhd (K-Dense skills) (wave 3)
- [x] 02-12-PLAN.md — Research: role-definitions (wave 3)
- [x] 02-13-PLAN.md — Research: pl-data-sources (licences, terms, coverage summary) (wave 3)
- [x] 02-14-PLAN.md — Research: interactive-explainers (inspiration audit, Okabe-Ito source) (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 02-04-PLAN.md — Self-contained summary page generator (dagre layout, CSP, five screens) (wave 4)
- [x] 02-15-PLAN.md — SOURCE_REGISTRY.json merge, aliases, just-in-time seeds (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 02-16-PLAN.md — ADR 0008 Watch Gym L1 clip supply with licence evidence (wave 5)
- [x] 02-17-PLAN.md — roles.json and competencies.json (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 02-18-PLAN.md — Concept map Band 1 (Tracks 0-4) and derive-links (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 02-19-PLAN.md — Concept map Bands 2-3 (Tracks 5-28) and thread starters (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 02-20-PLAN.md — gaps.json and GAPS.md, generated views, real summary page, full gate (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 02-21-PLAN.md — Independent Opus review, APPROVAL.md, Tracks 0-4 approved, memory verdicts (wave 9)

**Checkpoint**: learner approval (RSCH-06) gates Phase 4.
**Research flag**: needs deeper research on Watch Gym footage supply, Premier League coverage in open data, and per-source terms of service (Transfermarkt, Understat, Capology, Wyscout, StatsBomb LICENSE, YouTube embeds). Each domain gets a time/size cap and a stop rule so the sprint converges.

### Phase 3: Pitch Standard & Data Pipeline
**Goal:** As a learner, I want one canonical pitch and a reproducible open-data pipeline that feed the same Scene/Frame format, so that every board, quiz and replay I see is geometrically correct and traceable to data.
**Mode:** mvp
**Depends on**: Phase 1 (schemas, repo guards); consumes Phase 2 findings (provider specs, coverage matrix) but does not wait for the RSCH-06 approval, since it does not touch DESIGN.md. Phases 2 and 3 can run in parallel.
**Requirements**: PITCH-01, PITCH-02, PITCH-03, PITCH-04, PIPE-01, PIPE-02, PIPE-03, PIPE-04
**Success Criteria** (what must be TRUE):
  1. A dev route draws the full pitch (standard dimensions and markings, canonical metres) with an SVG layer and a Canvas layer, and shows players, ball, passes, carries, runs, pressure, zones and shapes with the standard glyphs next to an auto-generated notation legend that is always visible.
  2. StatsBomb, Opta, Wyscout and tracking coordinate converters pass landmark and round-trip tests built from the provider specs, including a left/right asymmetry test, so the same landmark lands on the same spot of the pitch whichever provider it came from.
  3. `npm run data` runs the pipeline on Windows with no `make`: it downloads only allow-listed open sources, standardises them with kloppy and writes small immutable versioned artifacts with a manifest; raw data stays git-ignored, and CI fails when raw or licensed data, or an oversized file, is staged or would enter the bundle.
  4. At least one open-data sequence recipe produces a Scene/Frame sequence that plays back on the canonical pitch, and the same Scene/Frame format also holds a hand-authored board, a quiz answer and a reconstruction (one fixture of each renders).
**Plans**: 11/11 plans complete in 6 waves

Plans:
**Wave 1**
- [x] 03-01-PLAN.md — Canonical pitch renderer: Law 1 geometry, one view matrix, Pitch + CanvasLayer, tokens, dev-only /dev/pitch (wave 1)
- [x] 03-02-PLAN.md — Scene/Frame format v1: JSON Schema + Zod + integrity, presence semantics, f(t) sampler, four kind fixtures, pinned deps (wave 1)
- [x] 03-03-PLAN.md — Provider converters ported from kloppy 3.19.1 with a kloppy-generated parity fixture and pytest network block (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 03-04-PLAN.md — Glyph registry and glyphs, always-visible auto legend, every fixture kind on /dev/pitch (wave 2)
- [x] 03-05-PLAN.md — Pipeline allow-list fetch, Wyscout standardise, wyscout-goal recipe, pydantic Scene parity (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 03-06-PLAN.md — Immutable versioned artifacts with manifests, publish + catalog, `npm run data`, committed Wyscout scene (wave 3)
- [x] 03-07-PLAN.md — Playback: Zustand clock, rAF loop, playback bar, keyboard, motion modes, 22-player stress scene (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 03-08-PLAN.md — Licence and size gates: deny-manifest, check-bundle, check-immutable, guard + .gitignore, CI wiring and pipeline job (wave 4)
- [x] 03-09-PLAN.md — Drag spike on the board, keyboard nudge, converter probe, provider landmarks overlay (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 03-10-PLAN.md — Published artifact on /dev/pitch, load states, local-only StatsBomb freeze-frame recipe (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 03-11-PLAN.md — Headless Edge browser checks (backstops, screenshots) and ADR 0009 pitch layer API (wave 6)
**UI hint**: yes
**Research flag**: needs deeper research on provider coordinate specs (encode from the specs, not from memory) and metric reference values. Includes a spike on the pitch layer API against three consumers: static markings, Tactics Board drag, 22-player playback.

### Phase 4: Design Direction & System
**Goal:** As a learner, I want to pick a visual direction from real rendered screens and get a design system that enforces it, so that every lesson looks designed, accessible and consistent instead of generic.
**Mode:** mvp
**Depends on**: Phase 2 (approved research, RSCH-06), Phase 3 (pitch renderer used to render the directions)
**Requirements**: DSGN-01, DSGN-02, DSGN-03, DSGN-04, QA-02
**Success Criteria** (what must be TRUE):
  1. Learner opens 2-3 distinct visual directions, each a real tactics-lesson screen and a real data-lesson screen with screenshots at 3 widths, picks one, and the pick is recorded in `docs/decisions/`.
  2. `docs/DESIGN.md` covers anti-slop rules, the colour system (dark/light, team A/B, ball, zones, data scales) with a colour-blind-safety script that passes, typography, spacing, motion language, lesson templates, data-viz standards and the quality bar.
  3. Design tokens are generated from DESIGN.md and drive the Tailwind theme: changing a token and regenerating visibly changes the app and the pitch.
  4. A dev gallery (`/dev/gallery`) shows every primitive and interaction at 3 widths, and visual baselines are generated only by CI on Linux, never overwritten by a local run.
  5. A screenshot-review command captures any screen at 3 widths and runs the taste-skill review against DESIGN.md, producing a pass/fail report.
**Plans**: 17/17 plans complete in 15 waves

Plans:
**Wave 1**
- [x] 04-01-PLAN.md — Token generator, three direction token sets, src/index.css on generated tokens (wave 1)
- [x] 04-02-PLAN.md — Pitch legibility fixes: badge and chip placement, 22 px discs (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 04-03-PLAN.md — Palette gate: colour maths, CVD and contrast checks in CI (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 04-04-PLAN.md — Phase dependencies behind an automated legitimacy gate, self-hosted OFL fonts (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 04-05-PLAN.md — review:screens CLI part 1 (capture, DOM checks, report, exit codes), Playwright config, token spec (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 04-06-PLAN.md — review:screens part 2 (taste skill, style and token checks, reduced motion, fonts, CVD captures) (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 04-07-PLAN.md — Tactics screen in three directions, City scene, morph, Button and Segmented (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 04-08-PLAN.md — Lesson chrome: shell bar, step rail, focus mode, theme menu, confusion and glossary popovers (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 04-09-PLAN.md — Data screen in three directions, derived values, linked chart and table, six clean reviews (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 04-10-PLAN.md — Independent pick by a fresh Opus reviewer, ADR 0010, learner follow-up (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 04-11-PLAN.md — DESIGN.md as token source, sections 2-3, app theme script (wave 10)

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 04-12-PLAN.md — DESIGN.md sections 1, 4-8 and lock tests (wave 11)

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 04-13-PLAN.md — Collapse to the chosen system: delete direction tokens, prune losing compositions and fonts (wave 12)
- [x] 04-14-PLAN.md — /dev/gallery: frames, themes, deep links, Foundations, Pitch, Interactions (wave 12)

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 04-15-PLAN.md — Gallery Controls and Overlays primitives on Base UI (wave 13)

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 04-16-PLAN.md — Gallery Lesson and Data primitives, full 37-id inventory (wave 14)

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 04-17-PLAN.md — CI-only Linux visual baselines, update-snapshots workflow, pitch-fixes spec, phase gate (wave 15)
**UI hint**: yes
**Checkpoint**: learner picks the direction (DSGN-01) before DESIGN.md is written; delegated to an independent reviewer for this autonomous run (04-10), learner may override.
**Research flag**: none (standard patterns).

### Phase 5: Content Engine, App Shell & Deploy
**Goal:** As a learner, I want lessons authored as validated data that render in a navigable app protected on Vercel, so that every shipped lesson is traceable, tested, never public and never broken.
**Mode:** mvp
**Depends on**: Phase 4 (DESIGN.md, tokens, gallery), Phase 3 (Scene/Frame, pipeline artifacts), Phase 2 (source registry, roles)
**Requirements**: CONT-01, CONT-02, CONT-03, CONT-04, CONT-05, CONT-06, PLAT-02, PLAT-03, PLAT-04, QA-01, QA-03, QA-04, QA-05
**Success Criteria** (what must be TRUE):
  1. A lesson written as an MDX file plus a JSON spec renders in the app, and the validator blocks shipping with a clear message for each of: a screen over 60 words, a missing or out-of-order Lesson Loop stage, a citation not in the source registry, a prerequisite cycle, a missing data ref, a bare unsourced number in prose.
  2. `<Fact>`, `<Rule>`, `<Stat>` and `<Contested>` show their source (regulations also show effective date and as-of date), and each registered interaction ships with a props schema, an accessibility fallback and a test oracle.
  3. The generic Playwright walker completes a fixture lesson end-to-end with no per-lesson test code and runs axe, keyboard, reduced-motion, contrast and performance-budget checks; CI blocks merging when any fails or when a frozen lesson, step or item ID or data artifact version changes non-additively.
  4. A lesson cannot be marked shippable without a verification record from a verifier other than its author (checked against fetched source excerpts) and without role and competency tags; a role-coverage report generates.
  5. Learner opens the home screen with one obvious next action, navigates by track and chapter, and reads the "What's new" page; the app is deployed to the learner's Vercel account with protection scope "All Deployments", a smoke script proves the production URL and a PR preview URL are not public, and a deny-manifest check fails the build if licensed raw data is in the deployed bundle.
**Plans**: 20/20 plans complete in 13 waves

Plans:
**Wave 1**
- [x] 05-01-PLAN.md — Tracer: deps gate, MDX + virtual:tnk-lessons, fixture renders at /learn, build-time selection (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 05-02-PLAN.md — Lesson, verification and What's new schemas v1; curriculum, sources and order in the virtual module; ADR 0011 (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 05-03-PLAN.md — Validator CLI, manifest, shared countWords, structural and safety rules, pre-commit and CI test job (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 05-04-PLAN.md — Generic walker with axe, required build job in the Playwright image, review:screens --fixtures (wave 4)
- [x] 05-06-PLAN.md — Rules: screen-words, heading-words, loop-stage, unknown-ids, duration, prereq-cycle, template-unbuilt (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 05-05-PLAN.md — Lesson frame: rail mapping, step nav and CTA copy, deep links, focus, complete view, layout (wave 5)
- [x] 05-08-PLAN.md — Registry effective_date, claim extractor, rule-dates, citation, data-ref, bare-number (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 05-07-PLAN.md — Lesson states: StatusPanel, loading, failed chunk, unknown ids, dev badges (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 05-09-PLAN.md — Claim components: chips, popover, source line, Rule, Contested, Stat, Visual scene (wave 7)
- [x] 05-10-PLAN.md — Shell A: app bar, home with nextAction, not-found, route error (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 05-11-PLAN.md — Interaction registry, slot, quiz-choice, predict-then-reveal, interaction rules (wave 8)
- [x] 05-17-PLAN.md — Shell B: tracks, track, part, What's new, shell review (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 05-12-PLAN.md — order-sequence, scene-playback, drag-player, converter-probe, second fixture (wave 9)
- [x] 05-13-PLAN.md — Shippable gate: content hash, verification rules, verifier helper, What's new rule (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 05-14-PLAN.md — Walker keyboard pass at three widths, reduced-motion pass, axe on every state (wave 10)
- [x] 05-16-PLAN.md — Frozen ids (content:freeze, check-frozen in guards) and role-coverage report (wave 10)

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 05-15-PLAN.md — Performance budget, word-count parity, full fixture review (wave 11)
- [x] 05-19-PLAN.md — build:vercel with content-leak gate, vercel.json, .vercelignore, smoke:protection (wave 11)

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 05-18-PLAN.md — Fresh Opus verifier writes the fixture's verification record; fixture becomes shippable (wave 12)

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 05-20-PLAN.md — Live Vercel: protection before first deploy, production and preview proven protected, docs (wave 13)
**UI hint**: yes
**Checkpoint**: learner logs into Vercel and `gh` themselves; Claude never handles their passwords.
**Research flag**: needs deeper research on Vercel plan availability for the "All Deployments" protection scope (verify in the dashboard, then with `curl -I`).

**Cross-cutting constraint (Phases 6–8, ADR 0012, learner choice 2026-11-28):** every visual explainer, pitch scene, chart and interaction follows the Inkworks method in the floodlit look: one driver value; step, scrub and slow motion; honest phases; one meaning per colour; numbered callouts that never pile up; show the inside; real behaviour with flagged rounding; 3D (Inkworks kit) only where a lesson needs it. Planning, plan checks, UI review and `review:screens` check against it.

### Phase 6: Learner Experience & Progress
**Goal:** As a learner with ADHD, I want a lesson runtime that guides me through the Lesson Loop and a quiet, honest progress system, so that I can study at any energy level without guilt or pressure.
**Mode:** mvp
**Depends on**: Phase 5 (content engine, shell, walker)
**Requirements**: LRN-01, LRN-02, LRN-03, LRN-04, LRN-05, LRN-06, LRN-07, PROG-01, PROG-02, PROG-03, PROG-04, PROG-05, PROG-06
**Success Criteria** (what must be TRUE):
  1. A lesson plays hook, see it, touch it, predict then reveal, do it, lock it in (2-4 retrieval questions), connect it, in that order, with a time estimate shown; the learner can tap any term for a visual glossary card, turn on focus mode to hide everything but the current step, answer by tapping a pitch or arranging a shape, and close and reopen the lesson to resume from the last checkpoint.
  2. Learner presses "I'm confused here" on any screen, the note and location are saved, and they appear in the local feedback file the build agents read; keyboard-only navigation, reduced-motion mode, colour-blind-safe palettes and captions work throughout the lesson runtime.
  3. Progress, review queue, notes and feedback survive a restart (IndexedDB); exporting to JSON and importing into a fresh profile restores everything; the learner sees mastery rings, track badges and "days learned this month" beside an all-time total, and a schema test proves no streak field exists anywhere.
  4. Retrieval answers feed an FSRS review queue with a daily cap; after a long break the overflow is quietly rescheduled and no backlog count is shown; every prediction and Watch Gym answer is recorded per skill.
  5. Learner starts a 3-5 minute low-energy session with one tap and finishing it counts as a full day; after any gap the learner sees a warm recap of where they were and one easy first step, never "you missed X days".
**Plans**: 17/17 plans complete in 11 waves

Plans:
**Wave 1**
- [x] 06-01-PLAN.md — Storage tracer: pinned Dexie and ts-fsrs, tnk db version 1 with eight tables, resume after reopen, ADR 0013 shell budget 220, no-streak test (wave 1)
- [x] 06-05-PLAN.md — Glossary: content/glossary.json, <Term> cards with source and visual, glossary validator rules (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 06-02-PLAN.md — Focus mode, resume note and "Start from the beginning", "About {n} min left" (wave 2)
- [x] 06-03-PLAN.md — /progress backup: export and import with validation and confirm, Progress nav link, walker seed and clock hooks (wave 2)
- [x] 06-06-PLAN.md — Lesson spec: tap-pitch and arrange-shape quiz items, skills, lock-in-count rule (wave 2)
- [x] 06-07-PLAN.md — Answer notation tokens and glyphs, callout placer, ADR 0014, onPitchClick and onTap (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 06-04-PLAN.md — "I'm confused here" saves locally and to feedback/*.jsonl via the dev/preview plugin, feedback:import (wave 3)
- [x] 06-08-PLAN.md — tap-pitch interaction, text version, oracle, fixture fx-pitch-answers (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 06-09-PLAN.md — arrange-shape interaction with matching, tap-then-tap, callouts (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 06-10-PLAN.md — Answers recorded per skill; lock-in answers become FSRS-6 cards; learner days (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 06-11-PLAN.md — Captions under every moving visual, phases from scene events, captions setting (wave 6)
- [x] 06-12-PLAN.md — /review: capped, interleaved queue, one card at a time, done and empty views (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 06-13-PLAN.md — Pitch review cards, Show the answer, quiet overflow after a break (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 06-14-PLAN.md — /progress: days learned, mastery rings, track badges, settings (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 06-15-PLAN.md — Home: one next action from real progress, recap and welcome back (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 06-16-PLAN.md — One-tap short session that counts as a full day (wave 10)

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 06-17-PLAN.md — List-row progress, D-40 copy lint, phase-wide accessibility sweep and review:screens (wave 11)
**UI hint**: yes
**Research flag**: needs deeper research on FSRS-6 vs FSRS-7 (store `modelVersion` on every card and log) and on review-cap tuning defaults to confirm with the learner.

### Phase 7: Golden Lesson & Track 0
**Goal:** As a learner, I want one fully polished golden lesson and a Start Here track that finds my starting point, so that I begin studying on a trusted quality bar with a map of my own gaps and goals.
**Mode:** mvp
**Depends on**: Phase 6 (runtime and progress), Phase 3 (Scene/Frame, data recipe), Phase 2 (concept map, roles)
**Requirements**: GOLD-01, GOLD-02, T0-01, T0-02, T0-03, T0-04, T0-05
**Success Criteria** (what must be TRUE):
  1. A tracer lesson passes through every layer (spec, MDX, data artifact, scene, interaction, citation, event, SRS card, feedback mirror, walker), and the walker proves it in CI.
  2. Learner plays the golden lesson start to finish in one short session; it passes every quality gate (separate-verifier fact check, taste-skill review at 3 widths, accessibility and performance, role tags, regulation date-stamps) and is recorded as the reference template for later lessons.
  3. Learner takes an app tour that explains how lessons, reviews and low-energy mode work, and sees the learning loop explained visually.
  4. Learner takes a placement diagnostic in short resumable chunks that tests basics (including "not sure yet"), ends with a provisional known / shaky / new map and no score, and sets personal goals on a goals page. (The once-only PFSA question moved to Phase 8 as T0-06 on 2026-11-30: it ships only after the learner checks the PFSA page by hand.)
  5. Learner explores a Role Map overview with one role card for each senior role in brief section 7.1.
**Plans**: 21/21 plans complete in 10 waves

Plans:
**Wave 1**
- [x] 07-01-PLAN.md — Tracer: draft golden lesson pitch-dimensions walked through ten layers (reference clause, pitch-size steppers, layers spec) (wave 1)
- [x] 07-02-PLAN.md — Placement items as content: 24 items in 4 parts, schema trio, rules, PFSA source, verify-content helper (wave 1)
- [x] 07-03-PLAN.md — Placement and goals storage rows: additive attempt kind and settings rows, export round trip, readGoals/writeGoals (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 07-04-PLAN.md — pitch-size drag in a fixed frame, zones, size glyphs, SizeStill, ADR 0016 (wave 2)
- [x] 07-05-PLAN.md — Take a placement part: classify, resume, feedback, read-only map, lazy virtual:tnk-start (wave 2)
- [x] 07-06-PLAN.md — Role cards as content: 15 roles, 8 full senior cards, schema trio, rules (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 07-07-PLAN.md — Golden lesson polish: full D-03 step plan, glossary, ConnectRow, 3-width review (wave 3)
- [x] 07-08-PLAN.md — Placement map overrides, retake links and the once-only PFSA card (wave 3)
- [x] 07-09-PLAN.md — Fresh verifier: placement items (wave 3)
- [x] 07-10-PLAN.md — Fresh verifier: role cards (wave 3)
- [x] 07-12-PLAN.md — Role Map /roles: org chart, list form, full and short cards, target role (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 07-11-PLAN.md — Fresh verifier: golden lesson (wave 4)
- [x] 07-14-PLAN.md — Goals page /goals: target role, why, if-then plan, PFSA answer (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 07-13-PLAN.md — Ship the golden lesson; ADR 0015 reference template; lesson playbook (wave 5)
- [x] 07-16-PLAN.md — Track 0 page with activities.json; shell footer on every shell page (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 07-15-PLAN.md — App tour lesson on practice copies; review: false; app-meta shippable exemption (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 07-17-PLAN.md — Lesson Loop lesson with the loop-steps diagram (wave 7)
- [x] 07-18-PLAN.md — Skip to the quick check; first-visit home; once-only Find your starting point (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 07-19-PLAN.md — Fresh verifier: tour and loop lessons (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 07-20-PLAN.md — Ship Track 0; home walker proofs; frozen placement and role-card ids (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 07-21-PLAN.md — Phase gate: all checks, review sweep, deferred findings, axe matrix, validation map (wave 10)

**Cross-cutting constraints:** <!-- gsd:generated -->
- No fetched passage is stored anywhere in the repository; the verdicts file stays under git-ignored test-results/
- No fetched passage is stored anywhere in the repository

**UI hint**: yes
**Research flag**: needs deeper research on placement pedagogy (3-4 chunks, confidence plus correctness, no score). The golden lesson topic is chosen at plan time; the first Track 1 lesson is a good candidate.

### Phase 8: Track 1 & Watch Gym Level 1
**Goal:** As a learner, I want to study the laws, pitch, positions, formations and tactics history and then train my eye on short clips, so that I can start learning football properly and begin rebuilding how I watch matches.
**Mode:** mvp
**Depends on**: Phase 7 (golden lesson template, Track 0), Phase 3 (pitch recipe for reconstructions), Phase 6 (runtime)
**Split (2026-11-30):** research measured about 40-46 plans, so Phase 8 was split into 8, 8.1 and 8.2, each ending with a PR to main so the learner studies early chapters while later ones are built (08-RESEARCH.md, Open Question 1). Phase 8 keeps the foundations, Watch Gym Level 1 and Chapters 1-2.
**Requirements**: T1-02, WG-01, WG-02, WG-03, WG-04
**Success Criteria** (what must be TRUE):
  1. Adding a lesson no longer grows every route: shell and lesson-route budgets hold (220 KB and 300 KB gzip) with a growth test, and the CI walker is sharded behind the required `build` check.
  2. Learner explores pitch geometry and markings on the Pitch Standard (Chapter 1) and studies the match and its officials pinned to the current IFAB edition and its date (Chapter 2); both chapters ship and are announced.
  3. Learner watches a 10-30 second clip (an open-data reconstruction or their own local file), sees one question, answers it on a schematic pitch panel beside the clip, and sees the answer revealed; a single clip also runs as a one-tap low-energy session; a fixture mission for Levels 2-5 validates against the Watch Gym data model with no schema change.
  4. Chapters 1 and 2 each end with a Watch Gym mission, a small write/speak task and a "what would a scout look for here?" prompt.
  5. The `wyscout-moments` recipe is tested in CI and the learner data checkpoint is raised, so new clips can follow in 8.1.
**Plans:** 32/32 plans executed

Plans:
**Wave 1**
- [x] 08-01-PLAN.md — O(1) shell lesson index, growth test, ADR 0026 (wave 1)
- [x] 08-02-PLAN.md — CI walker shards behind the `build` gate, legend race fix, ADR 0025 (wave 1)
- [x] 08-03-PLAN.md — `wyscout-moments` recipe, moments list, synthetic pytest, wiring test (wave 1)
- [x] 08-04-PLAN.md — ADR 0023 glyphs (`dimension`, `offside-line`, `arm-zone`, `start-ghost`), Pitch `crop`, palette row (wave 1)
- [x] 08-05-PLAN.md — Progress: `watch-gym`/`chapter-end` unit kinds, `chapterEnds` row (wave 1)
- [x] 08-06-PLAN.md — Windowed scene clock and `scene-playback` `window` prop (wave 1)
- [x] 08-07-PLAN.md — Watch Gym data model: schema, Level 1 rules and fixtures, attempt mapping (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 08-08-PLAN.md — Watch Gym player tracer: mission route, clip window, tap-point panel, reveal, attempt (wave 2)
- [x] 08-09-PLAN.md — `pitch-explorer` interaction (T1-02) (wave 2)
- [x] 08-32-PLAN.md — WG-04 proof: Levels 2-5 fixtures and `nextClip`, split from 08-07 (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 08-10-PLAN.md — `chapters.json`, part page chapter sections, ADR 0022 (wave 3)
- [x] 08-11-PLAN.md — Panel kinds pick-zone and pick-player, Text version, player modes, `watch-gym-clip` interaction (wave 3)
- [x] 08-12-PLAN.md — Chapter 1 lessons `pitch-markings`, `pitch-areas` (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 08-13-PLAN.md — `/watch-gym` list and nav item (wave 4)
- [x] 08-14-PLAN.md — Per-track activities + Track 4 row; rules `chapters`, `chapter-end`, `prereq-shipped` (wave 4)
- [x] 08-15-PLAN.md — Missions on the published scene; mission records and freeze (wave 4)
- [x] 08-16-PLAN.md — Rule dates for Law 11 and VAR; Chapter 2 lessons `players-and-substitutions`, `referee-team` (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 08-17-PLAN.md — Authored-scene home, ADR 0024 (wave 5)
- [x] 08-18-PLAN.md — Local file playback and "Your own clip" page (wave 5)
- [x] 08-19-PLAN.md — Chapter 1 wrap-up block; chapter records and freeze (wave 5)
- [x] 08-20-PLAN.md — Watch Gym intro lesson `one-question-clips` (wave 5)
- [x] 08-21-PLAN.md — Opus verifier: missions and Chapter 2 part A (wave 5)
- [x] 08-31-PLAN.md — One clip as a low-energy session (WG-03), split from 08-13 (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 08-22-PLAN.md — Wrap-up page and wrap-up row (wave 6)
- [x] 08-23-PLAN.md — Ship Watch Gym Level 1 (wave 6)
- [x] 08-24-PLAN.md — Opus verifier: Chapter 1, its wrap-up and the intro lesson (wave 6)
- [x] 08-25-PLAN.md — Chapter 2 lessons `ball-in-and-out-of-play`, `kick-off-and-dropped-ball`, Chapter 2 entry (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 08-26-PLAN.md — Ship Chapter 1 and the intro lesson; announce Chapter 1 and Watch Gym (wave 7)
- [x] 08-27-PLAN.md — Opus verifier: rest of Chapter 2 and its wrap-up (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 08-28-PLAN.md — Ship Chapter 2 and announce it (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 08-29-PLAN.md — Phase gate, open-axis sweep, validation map (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 08-30-PLAN.md — Learner data checkpoint, non-blocking (wave 10)

**Cross-cutting constraints:** <!-- gsd:generated -->
- { statement: 'every new lesson step stays at or under 60 words (step-words)', verification: backstop }
- { statement: 'a chapter entry appears only when every lesson and the wrap-up of that chapter pass every gate', verification: backstop }

**UI hint**: yes
**Research flag**: none new (depends on the Phase 2 clip-supply decision and Wave 1 findings).

### Phase 8.1: Offside & Chapters 3-4 (INSERTED)
**Goal:** As a learner, I want an interactive offside demo and the chapters on fouls, offside, positions and numbers, so that I can read the laws that decide matches and know who plays where.
**Mode:** mvp
**Depends on**: Phase 8 (chapters, Watch Gym player, budgets)
**Requirements**: T1-01, T1-03, T0-06
**Success Criteria** (what must be TRUE):
  1. Learner studies the Laws of the Game visually, including an interactive offside demo (position and offence) pinned to the current IFAB edition and its date (Chapter 3).
  2. Learner studies positions and numbering with Premier League examples (Chapter 4).
  3. Chapters 3 and 4 each end with a Watch Gym mission, a small write/speak task and a scout prompt, and ship when every gate passes.
  4. When the learner's data run has produced new clips, missions and chapter ends are re-pointed to them and verified.
  5. Once the learner confirms the PFSA course list matches the PFSA page, a fresh verifier records it as a manual check, the list ships, and the once-only PFSA question appears on /goals and the placement map (T0-06). Until then the question stays hidden and no draft course name reaches the study build. This item never blocks the phase.
**Plans:** 24/36 plans executed

Plans:
**Wave 1**
- [x] 08.1-01-PLAN.md — Lesson-route headroom projection and reclaim before authoring (wave 1)
- [x] 08.1-02-PLAN.md — Hygiene: quiz-id-unique rule, verify-lesson --manual-check parity, keyboard pick fix (wave 1)
- [x] 08.1-03-PLAN.md — Coverage ledger: competency ids, slug fix, MP-14-04/MP-16-04/LOCAL-01 to Phase 218, ADR 0036 (wave 1)
- [x] 08.1-04-PLAN.md — Offside verdict model `model.ts`, TDD at the Law thresholds (wave 1)
- [x] 08.1-05-PLAN.md — Offside law glyphs, legend pass-through, DESIGN.md/STYLE.md entries, ADR 0037 (wave 1)
- [x] 08.1-06-PLAN.md — `itemIdsOf` helper: judge frames count as lock-in items, ADR 0038 (wave 1)
- [x] 08.1-07-PLAN.md — Session clip read-out and popover tooltip carried items (wave 1)
- [x] 08.1-08-PLAN.md — Glossary terms for Chapters 3-4 (wave 1)
- [x] 08.1-09-PLAN.md — Four draft Watch Gym missions on `wyscout/v1-cdc7979a5ddd` (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 08.1-10-PLAN.md — `offside-line` registration and position mode, oracle, gallery entry (wave 2)
- [x] 08.1-11-PLAN.md — Lesson figure options: crop, offside overlay, compare, CardMark, trial badge (wave 2)
- [x] 08.1-12-PLAN.md — Opus verifier: the four new missions (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 08.1-13-PLAN.md — `offside-line` offence mode and six authored variants (wave 3)
- [x] 08.1-14-PLAN.md — Case study template with Beats and scroll scrub, ADR 0039 (wave 3)
- [x] 08.1-15-PLAN.md — Zone-graded `arrange-shape` with zone-mode Text version (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 08.1-16-PLAN.md — `offside-line` judge mode, the Chapter 3 assessment (wave 4)
- [x] 08.1-17-PLAN.md — Chapter 3 lessons `fouls-and-free-kicks`, `cards-and-misconduct` (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 08.1-18-PLAN.md — Chapter 3 lessons `penalty-kick`, `offside-position` (wave 5)
- [x] 08.1-19-PLAN.md — Opus verifier: `fouls-and-free-kicks`, `cards-and-misconduct` (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 08.1-20-PLAN.md — Chapter 3 lesson `offside-offence` (wave 6)
- [x] 08.1-21-PLAN.md — Opus verifier: `penalty-kick`, `offside-position` (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 08.1-22-PLAN.md — Chapter 3 lesson `semi-automated-offside` and the Chapter 3 entry (wave 7)
- [x] 08.1-23-PLAN.md — Opus verifier: `offside-offence` (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 08.1-24-PLAN.md — Opus verifier: `semi-automated-offside` and the Chapter 3 wrap-up (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [ ] 08.1-25-PLAN.md — Ship Chapter 3 and its mission; announce it (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [ ] 08.1-26-PLAN.md — Chapter 4 lessons `positions-overview`, `position-vs-role` (wave 10)

**Wave 11** *(blocked on Wave 10 completion)*
- [ ] 08.1-27-PLAN.md — Chapter 4 lesson `squad-numbers` and the Chapter 4 entry (wave 11)
- [ ] 08.1-28-PLAN.md — Opus verifier: `positions-overview`, `position-vs-role` (wave 11)

**Wave 12** *(blocked on Wave 11 completion)*
- [ ] 08.1-29-PLAN.md — Opus verifier: `squad-numbers` and the Chapter 4 wrap-up (wave 12)

**Wave 13** *(blocked on Wave 12 completion)*
- [ ] 08.1-30-PLAN.md — Ship Chapter 4 and its mission; announce it; coverage ship level (wave 13)

**Wave 14** *(blocked on Wave 13 completion)*
- [ ] 08.1-31-PLAN.md — Re-point step 1: ship the two re-point missions, write the proposal (wave 14)

**Wave 15** *(blocked on Wave 14 completion)*
- [ ] 08.1-32-PLAN.md — Re-point step 2: Opus verifier applies the proposal and records Chapter 1-2 ends (wave 15)

**Wave 16** *(blocked on Wave 15 completion)*
- [ ] 08.1-33-PLAN.md — Re-point step 3: walker, finished-stays-finished, Phase 8 rows closed (wave 16)

**Wave 17** *(blocked on Wave 16 completion)*
- [ ] 08.1-34-PLAN.md — PFSA hidden path proof and non-blocking learner checkpoint (wave 17)
- [ ] 08.1-36-PLAN.md — Lesson-bundle perf trim: closure attribution, 2 KB reclaim, headroom in CI (wave 17)

**Wave 18** *(blocked on Wave 17 completion)*
- [ ] 08.1-35-PLAN.md — Phase gate, CI parity, VALIDATION.md and deferred items (wave 18)
**UI hint**: yes

### Phase 8.2: Board, timeline, Chapters 5-6 & close-out (INSERTED)
**Goal:** As a learner, I want to morph formations on a tactics board and scrub a history of tactics, so that I can finish Track 1 and start Milestone 1 study with every lesson checked.
**Mode:** mvp
**Depends on**: Phase 8.1
**Requirements**: T1-04, T1-05, T1-06
**Success Criteria** (what must be TRUE):
  1. Learner morphs between formations on Tactics Board v1 by dragging players, and saves and loads scenes (Chapter 5).
  2. Learner scrubs an interactive history-of-tactics timeline (Chapter 6 and /timeline).
  3. Every Track 1 chapter (1-6) ends with a Watch Gym mission, a small write/speak task and a "what would a scout look for here?" prompt.
  4. Every shipped Milestone 1 lesson (Track 0, Track 1, Watch Gym) passes the walker, the separate-verifier fact check and the screenshot review; the role-coverage report is generated, and the "What's new" page announces the milestone so the learner can start studying.
**Plans**: TBD
**UI hint**: yes

## Phases 9 onward (generated)

Phases 9 to 458 come from the coverage ledger (ADR 0027): `docs/coverage/phases.json`, `atoms.json` and `requirements.json`. Every brief item and every beyond-brief item (ADR 0029) has a requirement and a phase here; `docs/coverage/coverage-matrix.md` shows each row's status. Do not edit between the markers: change the JSON and run `npm run coverage:write`.

Content phases are one atom each (`T<track>.<chapter>.<atom>`): 2–4 micro-lessons of 5–8 minutes, one Watch Gym mission, one write-or-speak task, one scout prompt, one practice task, one assessment tagged to competencies, at most one new component, and the atom's own just-in-time research (its new concepts join `research/concept-map.json` with real sources). Atom details live in `docs/coverage/atoms.json`.

<!-- BEGIN GENERATED: scripts/coverage/roadmap.ts -->

### Phase list (9 onward, study order)

- [x] **Phase 9: Coverage ledger and gate**
- [x] **Phase 10: Rebrand: direction and design documents**
- [x] **Phase 11: Re-skin: tokens, primitives and pitch**
- [ ] **Phase 12: Screens and motion**
- [x] **Phase 13: Phone and touch**
- [x] **Phase 14: Build feed and stable preview**
- [ ] **Phase 15: Atom kit: spec, research protocol and content lint**
- [ ] **Phase 16: Milestone process**
- [x] **Phase 17: Companion: text chat shell and pairing**
- [ ] **Phase 18: Concept Map**
- [ ] **Phase 19: Role pathway shell**
- [ ] **Phase 20: Mastery checks and review loop**
- [ ] **Phase 21: T02.1.1 Thirds, zones and 18 boxes**
- [ ] **Phase 22: T02.1.2 Five lanes and half-spaces**
- [ ] **Phase 23: T02.2.1 Lines, width and depth**
- [x] **Phase 24: Companion: grounded answers and evaluation gate**
- [ ] **Phase 25: T00.1.2 Placement and goals**
- [ ] **Phase 26: T02.3.1 Numerical and positional superiority**
- [ ] **Phase 27: T02.3.2 Qualitative and socio-affective superiority**
- [x] **Phase 28: Companion: app-awareness tools**
- [ ] **Phase 29: T03.1.1 The four phases**
- [ ] **Phase 30: T00.2.1 The Role Map**
- [ ] **Phase 31: T03.1.2 Shapes in and out of possession**
- [x] **Phase 32: Companion: voice out**
- [ ] **Phase 33: T03.2.1 Attacking and defensive transitions**
- [ ] **Phase 34: T03.2.2 Set pieces as a phase**
- [ ] **Phase 35: T00.2.2 Your readiness meter**
- [ ] **Phase 36: Companion: voice in**
- [ ] **Phase 37: T03.3.1 How phases connect**
- [ ] **Phase 38: T29.1.1 Goalkeeper handling and back-pass**
- [ ] **Phase 39: T29.1.2 Goalkeeper time limits and penalties**
- [x] **Phase 40: Companion: memory core**
- [ ] **Phase 41: Local-model simulators**
- [ ] **Phase 42: T14.1.1 From rewatch to written output**
- [ ] **Phase 43: T29.2.1 Positioning and angles**
- [ ] **Phase 44: T29.2.2 Shots, crosses and 1v1s**
- [ ] **Phase 45: Companion: learning loop and skill library**
- [ ] **Phase 46: T29.2.3 Distribution and the keeper**
- [ ] **Phase 47: T14.1.2 Rubrics, models, fading scaffolds**
- [ ] **Phase 48: T29.3.1 Judging keepers with data**
- [ ] **Phase 49: Companion: persona evolution and dreaming**
- [ ] **Phase 50: T29.4.1 First touch and passing mechanics**
- [ ] **Phase 51: T29.4.2 Dribbling, shooting and heading**
- [ ] **Phase 52: T14.2.1 Tactical analysis write-up**
- [ ] **Phase 53: Companion: avatar**
- [ ] **Phase 54: T29.4.3 Weak foot and scanning**
- [ ] **Phase 55: T29.5.1 Technical profiles by age**
- [ ] **Phase 56: T04.1.2 Reconstructions and legal footage**
- [ ] **Phase 57: Companion: phone reach and Arabic voice**
- [ ] **Phase 58: T14.2.2 Post-match report**
- [ ] **Phase 59: T04.2.1 Tactical camera versus broadcast**
- [ ] **Phase 60: T04.2.2 Where to look off the ball**
- [ ] **Phase 61: T04.2.3 Three-pass rewatch**
- [ ] **Phase 62: T14.2.4 Scouting report**
- [ ] **Phase 63: T04.3.1 Watch one player**
- [ ] **Phase 64: T04.3.2 Watch one unit or phase**
- [ ] **Phase 65: T04.4.1 Watch card and condensed matches**
- [ ] **Phase 66: T14.3.1 The 60-second match summary**
- [ ] **Phase 67: T04.4.2 Pause and predict**
- [ ] **Phase 68: T04.5.1 A full half in blocks**
- [ ] **Phase 69: T04.6.1 The full 90 and debrief**
- [ ] **Phase 70: T14.3.2 The three-point half-time talk**
- [ ] **Phase 71: T04.7.1 Spot it first and clip matching**
- [ ] **Phase 72: T04.7.2 My eye is improving**
- [ ] **Phase 73: T05.1.1 Build-up structures**
- [ ] **Phase 74: T14.4.1 Clips, stills and report graphics**
- [ ] **Phase 75: T05.2.1 Progressing the ball**
- [ ] **Phase 76: T05.2.2 Overloads and isolation**
- [ ] **Phase 77: T05.2.3 The third man**
- [ ] **Phase 78: T21.1.1 The scout's eye**
- [ ] **Phase 79: T05.2.4 Rotations**
- [ ] **Phase 80: T05.3.1 Chance creation and finishing**
- [ ] **Phase 81: T05.4.1 Positional play**
- [ ] **Phase 82: T21.1.2 By position and by age**
- [ ] **Phase 83: T05.4.2 Relational play**
- [ ] **Phase 84: T30.1.1 Attacking principles**
- [ ] **Phase 85: T30.1.2 Defending principles**
- [ ] **Phase 86: T21.2.1 On-ball and off-ball**
- [ ] **Phase 87: T30.2.1 Principles, game model, style**
- [ ] **Phase 88: T30.3.1 Game state in the data**
- [ ] **Phase 89: T30.3.2 How state changes tempo and risk**
- [ ] **Phase 90: T21.2.2 Decisions, body shape, scanning**
- [ ] **Phase 91: T30.4.1 Substitutions and chasing games**
- [ ] **Phase 92: T30.5.1 Does the coach adapt?**
- [ ] **Phase 93: T30.5.2 Tournaments and two-leg ties**
- [ ] **Phase 94: T21.2.3 Mistakes and communication**
- [ ] **Phase 95: T06.1.1 Low, mid and high blocks**
- [ ] **Phase 96: T06.1.2 Line height and compactness**
- [ ] **Phase 97: T06.2.1 Pressing schemes**
- [ ] **Phase 98: T21.3.1 Technical and tactical grading**
- [ ] **Phase 99: T06.3.1 Pressing triggers**
- [ ] **Phase 100: T06.3.2 Pressing traps**
- [ ] **Phase 101: T06.4.1 Defending the box**
- [ ] **Phase 102: T21.3.2 Physical and character**
- [ ] **Phase 103: T07.1.1 Counter-pressing**
- [ ] **Phase 104: T07.2.1 Rest-defence**
- [ ] **Phase 105: T07.3.1 Counter-attacks**
- [ ] **Phase 106: T21.4.1 Live versus video**
- [ ] **Phase 107: T07.4.1 Measuring transitions**
- [ ] **Phase 108: T08.1.1 Corners**
- [ ] **Phase 109: T08.1.2 Free kicks and throw-ins**
- [ ] **Phase 110: T21.6.1 Grading scales**
- [ ] **Phase 111: T08.2.1 Set-piece marking systems**
- [ ] **Phase 112: T08.3.1 Designing a routine**
- [ ] **Phase 113: T08.3.2 Set-piece data**
- [ ] **Phase 114: T21.6.2 Writing the scouting report**
- [ ] **Phase 115: T08.4.1 The set-piece coach**
- [ ] **Phase 116: T09.1.1 Position versus role**
- [ ] **Phase 117: T09.2.1 Defensive roles**
- [ ] **Phase 118: T21.7.1 Diary, trips and match selection**
- [ ] **Phase 119: T09.3.1 Midfield roles**
- [ ] **Phase 120: T09.4.1 Attacking roles**
- [ ] **Phase 121: T09.5.1 Role signatures in data**
- [ ] **Phase 122: T21.7.2 Ethics and conduct**
- [ ] **Phase 123: T36.1.1 International windows**
- [ ] **Phase 124: T36.1.2 Congestion and player unions**
- [ ] **Phase 125: T36.2.1 Champions League format**
- [ ] **Phase 126: T28.1.1 A week in each role**
- [ ] **Phase 127: T36.2.2 Europa, Conference, coefficients**
- [ ] **Phase 128: T36.3.1 Club World Cup**
- [ ] **Phase 129: T36.3.2 World Cup 2026 format**
- [ ] **Phase 130: T28.1.4 Career entry points**
- [ ] **Phase 131: T36.4.1 Promotion, cups, parachutes**
- [ ] **Phase 132: T36.4.2 Saudi calendar and AFC**
- [ ] **Phase 133: T36.5.1 Revenue by competition**
- [ ] **Phase 134: T37.1.1 From the ban to the boom**
- [ ] **Phase 135: T37.1.2 Leagues: WSL, NWSL, Liga F, Saudi**
- [ ] **Phase 136: T37.2.1 Contracts and standards**
- [ ] **Phase 137: T37.2.2 Women's football economics**
- [ ] **Phase 138: T37.3.1 ACL risk and cycle-aware training**
- [ ] **Phase 139: T37.3.2 Youth pathway differences**
- [ ] **Phase 140: T37.4.1 UEFA Women's Champions League**
- [ ] **Phase 141: T37.4.2 Women's World Cup**
- [ ] **Phase 142: T37.5.1 Joint club strategy**
- [ ] **Phase 143: T37.5.2 Women's coaching and director pathways**
- [ ] **Phase 144: T46.1.1 The Football League era**
- [ ] **Phase 145: T46.1.2 Hillsborough and all-seater**
- [ ] **Phase 146: T46.2.1 The 1992 breakaway and Sky**
- [ ] **Phase 147: T46.2.2 Early TV money and foreign players**
- [ ] **Phase 148: T46.3.1 Bosman and its effects**
- [ ] **Phase 149: T46.3.2 Foreign ownership waves**
- [ ] **Phase 150: T46.4.1 FFP, PSR and big money**
- [ ] **Phase 151: T46.4.2 COVID, Super League, regulation**
- [ ] **Phase 152: T46.5.1 Champions and their models**
- [ ] **Phase 153: T46.5.2 PL and Saudi money**
- [ ] **Phase 154: T10.1.1 Building a game model**
- [ ] **Phase 155: T10.2.1 Tactical periodization**
- [ ] **Phase 156: T10.2.2 Constraints-led approach**
- [ ] **Phase 157: T10.2.3 Session design**
- [ ] **Phase 158: T10.3.1 Coaching methods and feedback**
- [ ] **Phase 159: T10.4.1 FA and UEFA licences**
- [ ] **Phase 160: T11.1.1 The head coach's job**
- [ ] **Phase 161: T11.2.1 The weekly microcycle**
- [ ] **Phase 162: T11.3.1 Building the game plan**
- [ ] **Phase 163: T11.4.1 Pre-match routine and talk**
- [ ] **Phase 164: T11.4.2 Reading the game live**
- [ ] **Phase 165: T11.4.3 Changing shape and game state**
- [ ] **Phase 166: T11.4.4 Substitution timing and logic**
- [ ] **Phase 167: T11.4.5 Half-time and post-match messages**
- [ ] **Phase 168: T11.5.1 Leading 25 egos**
- [ ] **Phase 169: T11.5.2 Hard conversations**
- [ ] **Phase 170: T11.5.3 Culture, discipline and trust**
- [ ] **Phase 171: T11.6.1 Developing first-team players**
- [ ] **Phase 172: T11.7.1 The press conference**
- [ ] **Phase 173: T11.7.2 Losing runs and job security**
- [ ] **Phase 174: T11.8.1 Klopp, Guardiola, Arteta**
- [ ] **Phase 175: T11.8.2 Mourinho, Ferguson, smaller clubs**
- [ ] **Phase 176: T12.1.1 Physical demands by position**
- [ ] **Phase 177: T12.1.2 GPS and load monitoring**
- [ ] **Phase 178: T12.2.1 Periodization and rotation**
- [ ] **Phase 179: T12.3.1 Injury risk to return-to-play**
- [ ] **Phase 180: T12.4.1 Recovery, nutrition, sport psychology**
- [ ] **Phase 181: T12.5.1 The head of performance**
- [ ] **Phase 182: T31.1.1 The medical department**
- [ ] **Phase 183: T31.1.2 Concussion protocols**
- [ ] **Phase 184: T31.2.1 What injury studies show**
- [ ] **Phase 185: T31.3.1 Pre-signing medicals**
- [ ] **Phase 186: T31.3.2 Fitness clauses in contracts**
- [ ] **Phase 187: T31.4.1 Ramadan and performance**
- [ ] **Phase 188: T31.4.2 Scheduling around Ramadan**
- [ ] **Phase 189: T31.5.1 Heat stress and acclimatisation**
- [ ] **Phase 190: T31.5.2 Saudi summers and pre-season**
- [ ] **Phase 191: T13.1.1 The analysis cycle**
- [ ] **Phase 192: T13.2.1 Opponent build-up and pressing**
- [ ] **Phase 193: T13.2.2 Transitions, set pieces, key players**
- [ ] **Phase 194: T13.2.3 The dossier and the plan**
- [ ] **Phase 195: T13.3.1 Coding a match live**
- [ ] **Phase 196: T13.3.2 The half-time package**
- [ ] **Phase 197: T13.4.1 Team, unit and player reviews**
- [ ] **Phase 198: T13.4.2 KPIs and data with video**
- [ ] **Phase 199: T13.5.1 Tools of the trade**
- [ ] **Phase 200: T13.6.1 Department structure and workflow**
- [ ] **Phase 201: T13.6.2 Trust, adoption and hiring**
- [ ] **Phase 202: T32.1.1 The referee pathway**
- [ ] **Phase 203: T32.1.2 Referee assessment and fitness**
- [ ] **Phase 204: T32.2.1 VAR and goal technology**
- [ ] **Phase 205: T32.3.1 Handball and DOGSO**
- [ ] **Phase 206: T32.3.2 Why decisions differ**
- [ ] **Phase 207: T32.4.1 Cards, suspensions, appeals**
- [ ] **Phase 208: T32.4.2 Wider disciplinary processes**
- [ ] **Phase 209: T32.5.1 How match-fixing works**
- [ ] **Phase 210: T32.5.2 Betting regulation and duties**
- [ ] **Phase 211: T14.2.3 Opposition report**
- [ ] **Phase 212: T14.2.5 Board paper and social breakdown**
- [ ] **Phase 213: T14.3.3 Coach presentation and opposition briefing**
- [ ] **Phase 214: T14.3.4 Recruitment pitch and board talk**
- [ ] **Phase 215: T15.1.1 Event, tracking and 360 data**
- [ ] **Phase 216: T15.1.2 Providers and licences**
- [ ] **Phase 217: T15.2.1 Data models and SPADL**
- [ ] **Phase 218: T15.2.2 Coordinates and kloppy**
- [ ] **Phase 219: T15.2.3 Data quality traps**
- [ ] **Phase 220: T16.1.1 Per 90 and possession adjustment**
- [ ] **Phase 221: T16.2.1 xG built from scratch**
- [ ] **Phase 222: T16.2.2 Expected assists (xA)**
- [ ] **Phase 223: T16.2.3 PSxG and goalkeeper metrics**
- [ ] **Phase 224: T16.3.1 Expected threat (xT)**
- [ ] **Phase 225: T16.3.2 VAEP: valuing every action**
- [ ] **Phase 226: T16.3.3 On-ball value (OBV)**
- [ ] **Phase 227: T16.4.1 Pitch control**
- [ ] **Phase 228: T16.4.2 Expected possession value (EPV)**
- [ ] **Phase 229: T16.5.1 PPDA and field tilt**
- [ ] **Phase 230: T16.5.2 Progressive actions and packing**
- [ ] **Phase 231: T16.6.1 Sample size and noise**
- [ ] **Phase 232: T16.6.2 Regression and metric stability**
- [ ] **Phase 233: T17.1.1 Reading a role's numbers**
- [ ] **Phase 234: T17.2.1 Goalkeepers by the numbers**
- [ ] **Phase 235: T17.2.2 Centre-back types**
- [ ] **Phase 236: T17.2.3 Full-backs and wing-backs**
- [ ] **Phase 237: T17.2.4 The 6**
- [ ] **Phase 238: T17.3.1 The 8**
- [ ] **Phase 239: T17.3.2 The 10**
- [ ] **Phase 240: T17.3.3 Wingers**
- [ ] **Phase 241: T17.3.4 Strikers and their sub-roles**
- [ ] **Phase 242: T17.4.1 Possession and team style**
- [ ] **Phase 243: T17.4.2 League, game state, teammates**
- [ ] **Phase 244: T17.5.1 Defensive and passing fakes**
- [ ] **Phase 245: T17.5.2 Outcome versus expected**
- [ ] **Phase 246: T17.5.3 Minutes, systems and radars**
- [ ] **Phase 247: T17.6.1 Skill or luck?**
- [ ] **Phase 248: T17.6.2 Comparing two players properly**
- [ ] **Phase 249: T17.7.1 From numbers to a verdict**
- [ ] **Phase 250: T18.1.1 Python cell and StatsBomb data**
- [ ] **Phase 251: T18.2.1 Shot maps and pass networks**
- [ ] **Phase 252: T18.2.2 Radars and pizza charts**
- [ ] **Phase 253: T18.3.1 Build an xG model**
- [ ] **Phase 254: T18.3.2 Compute xT**
- [ ] **Phase 255: T18.3.3 Pitch control from tracking**
- [ ] **Phase 256: T18.4.1 Labs on your local data**
- [ ] **Phase 257: T19.1.1 Classification and regression**
- [ ] **Phase 258: T19.1.2 Clustering players into roles**
- [ ] **Phase 259: T19.2.1 Projection, ageing and translation**
- [ ] **Phase 260: T19.2.2 Valuation and similarity search**
- [ ] **Phase 261: T19.2.3 Injury-risk and match models**
- [ ] **Phase 262: T19.3.1 Learning from tracking data**
- [ ] **Phase 263: T19.3.2 Graph and sequence models**
- [ ] **Phase 264: T19.4.1 How broadcast tracking works**
- [ ] **Phase 265: T19.4.2 Open computer-vision tools lab**
- [ ] **Phase 266: T19.5.1 LLMs drafting reports**
- [ ] **Phase 267: T19.5.2 Searching players and video**
- [ ] **Phase 268: T19.5.3 AI agents in recruitment**
- [ ] **Phase 269: T19.5.4 Hallucination, bias, over-trust**
- [ ] **Phase 270: T19.6.1 Validation and leakage**
- [ ] **Phase 271: T19.6.2 Calibration, uncertainty, coach usefulness**
- [ ] **Phase 272: T19.7.1 Player data rights and GDPR**
- [ ] **Phase 273: T19.7.2 Wearable consent and fairness**
- [ ] **Phase 274: T19.8.1 Scouting-model portfolio piece**
- [ ] **Phase 275: T40.1.1 Data and video vendor map**
- [ ] **Phase 276: T40.2.1 Integration, APIs and data ownership**
- [ ] **Phase 277: T40.3.1 Evaluating accuracy and licences**
- [ ] **Phase 278: T40.3.2 Pricing and contract terms**
- [ ] **Phase 279: T40.4.1 Build versus buy**
- [ ] **Phase 280: T20.1.1 The head of data role**
- [ ] **Phase 281: T20.2.1 Buying data and build versus buy**
- [ ] **Phase 282: T20.2.2 Warehouse, pipelines and dashboards**
- [ ] **Phase 283: T20.3.1 Building the data team**
- [ ] **Phase 284: T20.4.1 Winning the coach over**
- [ ] **Phase 285: T20.4.2 Sporting director, recruitment, medical**
- [ ] **Phase 286: T20.4.3 Models into decisions**
- [ ] **Phase 287: T20.4.4 Why analytics gets ignored**
- [ ] **Phase 288: T20.5.1 Research agenda and impact**
- [ ] **Phase 289: T20.6.1 Liverpool's research team**
- [ ] **Phase 290: T20.6.2 Brentford, Brighton and others**
- [ ] **Phase 291: T21.5.1 Youth scouting and relative age**
- [ ] **Phase 292: T22.1.1 Squad mapping**
- [ ] **Phase 293: T22.1.2 Role profiles and player DNA**
- [ ] **Phase 294: T22.2.1 Data-led shortlists**
- [ ] **Phase 295: T22.2.2 Similarity and league strength**
- [ ] **Phase 296: T22.2.3 Age curves**
- [ ] **Phase 297: T22.3.1 The recruitment workflow**
- [ ] **Phase 298: T22.3.2 Risk and the recruitment meeting**
- [ ] **Phase 299: T22.4.1 Networks and where value hides**
- [ ] **Phase 300: T22.5.1 Leading the scout network**
- [ ] **Phase 301: T22.5.2 Budget, platforms and calendar**
- [ ] **Phase 302: T22.5.3 Succession and agents**
- [ ] **Phase 303: T22.6.1 Your scouting model project**
- [ ] **Phase 304: T41.1.1 Background checks**
- [ ] **Phase 305: T41.2.1 Negotiation theory for directors**
- [ ] **Phase 306: T23.1.1 How a transfer happens**
- [ ] **Phase 307: T23.1.2 Windows, TMS and market moves**
- [ ] **Phase 308: T23.2.1 Valuation inputs**
- [ ] **Phase 309: T23.2.2 Comparables and value models**
- [ ] **Phase 310: T23.2.3 Asking, walk-away, expected fee**
- [ ] **Phase 311: T23.3.1 Bid structure and add-ons**
- [ ] **Phase 312: T23.3.2 Loan option versus obligation**
- [ ] **Phase 313: T23.3.3 Avoiding overpaying**
- [ ] **Phase 314: T23.4.1 When to sell, sell or keep**
- [ ] **Phase 315: T23.4.2 Buyers and creating competition**
- [ ] **Phase 316: T23.4.3 Sell-on and buy-back**
- [ ] **Phase 317: T23.4.4 Profit on sale and selling clubs**
- [ ] **Phase 318: T23.5.1 Wage bands, bonuses, image rights**
- [ ] **Phase 319: T23.5.2 Contract length and release clauses**
- [ ] **Phase 320: T23.5.3 Expiry risk and Bosman**
- [ ] **Phase 321: T23.5.4 Wage-to-revenue and wage data**
- [ ] **Phase 322: T23.6.1 Agent rules and fees**
- [ ] **Phase 323: T23.6.2 Negotiation and renewals**
- [ ] **Phase 324: T23.7.1 RSTP and loan rules**
- [ ] **Phase 325: T23.7.2 Solidarity and training compensation**
- [ ] **Phase 326: T23.7.3 Work permits**
- [ ] **Phase 327: T23.8.1 Amortisation and impairment**
- [ ] **Phase 328: T23.8.2 Cash flow versus accounting**
- [ ] **Phase 329: T23.8.3 Squad-cost rules for deals**
- [ ] **Phase 330: T23.8.4 Worked club accounts**
- [ ] **Phase 331: T23.9.1 Loan strategy**
- [ ] **Phase 332: T23.9.2 Monitoring loans**
- [ ] **Phase 333: T23.10.1 Great sales and record deals**
- [ ] **Phase 334: T23.10.2 Bad buys and expiry disasters**
- [ ] **Phase 335: T23.10.3 Smart free transfers**
- [ ] **Phase 336: T34.1.1 Emergency and free-agent registration**
- [ ] **Phase 337: T34.2.1 UEFA squad lists**
- [ ] **Phase 338: T34.3.1 Deal-sheet errors and failed registrations**
- [ ] **Phase 339: T34.4.1 Work permits: UK and Saudi**
- [ ] **Phase 340: T24.1.1 Academy director and EPPP**
- [ ] **Phase 341: T24.1.2 Age phases and curriculum**
- [ ] **Phase 342: T24.2.1 Long-term player development**
- [ ] **Phase 343: T24.2.2 Relative age and maturation**
- [ ] **Phase 344: T24.2.3 Youth talent ID**
- [ ] **Phase 345: T24.3.1 Development plans and welfare**
- [ ] **Phase 346: T24.4.1 Pathway to the first team**
- [ ] **Phase 347: T24.4.2 Measuring academy success**
- [ ] **Phase 348: T24.5.1 Academy as a business**
- [ ] **Phase 349: T24.6.1 Producers versus sellers**
- [ ] **Phase 350: T35.1.1 Why football is regulated**
- [ ] **Phase 351: T35.2.1 UEFA sanctions and cases**
- [ ] **Phase 352: T35.3.1 PSR history and cases**
- [ ] **Phase 353: T35.4.1 LaLiga cost control**
- [ ] **Phase 354: T35.5.1 Saudi financial oversight**
- [ ] **Phase 355: T35.6.1 One transfer, four regimes**
- [ ] **Phase 356: T35.6.2 Accounting tricks versus substance**
- [ ] **Phase 357: T25.1.1 The sporting director job**
- [ ] **Phase 358: T25.2.1 Club philosophy and profiles**
- [ ] **Phase 359: T25.3.1 Coach profiling and shortlist**
- [ ] **Phase 360: T25.3.2 Interviews and coach contracts**
- [ ] **Phase 361: T25.3.3 Managing and changing the coach**
- [ ] **Phase 362: T25.4.1 Department design and budgets**
- [ ] **Phase 363: T25.5.1 Three-year squad map**
- [ ] **Phase 364: T25.5.2 Renewals, cycles and windows**
- [ ] **Phase 365: T25.6.1 Football budget and SCR**
- [ ] **Phase 366: T25.7.1 Frameworks and pre-mortems**
- [ ] **Phase 367: T25.7.2 Sunk cost, recency, star power**
- [ ] **Phase 368: T25.8.1 Owners and the board**
- [ ] **Phase 369: T25.8.2 Coach, players and agents**
- [ ] **Phase 370: T25.8.3 Fans, media and crisis**
- [ ] **Phase 371: T25.9.1 Multi-club ownership**
- [ ] **Phase 372: T25.10.1 Case study: Brighton**
- [ ] **Phase 373: T25.10.2 Case study: Brentford**
- [ ] **Phase 374: T25.10.3 Case study: Liverpool, Klopp, FSG**
- [ ] **Phase 375: T25.10.4 Case study: Manchester City**
- [ ] **Phase 376: T25.10.5 Case study: Arsenal's rebuild**
- [ ] **Phase 377: T25.10.6 Cautionary tales**
- [ ] **Phase 378: T25.10.7 Midtjylland, Benfica, Red Bull**
- [ ] **Phase 379: T45.1.1 AFC and Saudi licence routes**
- [ ] **Phase 380: T45.2.1 Director and management education**
- [ ] **Phase 381: T45.3.1 Analyst and data career routes**
- [ ] **Phase 382: T45.3.2 Portfolio and proof of work**
- [ ] **Phase 383: T45.4.1 Typical director backgrounds**
- [ ] **Phase 384: T45.4.2 Network and the Saudi market**
- [ ] **Phase 385: T26.1.1 The CEO's job**
- [ ] **Phase 386: T26.1.2 Revenue streams and distribution**
- [ ] **Phase 387: T26.2.1 Sponsorship and brand**
- [ ] **Phase 388: T26.2.2 Fans, digital and global growth**
- [ ] **Phase 389: T26.3.1 Stadium and ticketing**
- [ ] **Phase 390: T26.4.1 Budget, cash and debt**
- [ ] **Phase 391: T26.4.2 Ownership and investment**
- [ ] **Phase 392: T26.4.3 Reading annual accounts**
- [ ] **Phase 393: T26.5.1 Board and the regulator**
- [ ] **Phase 394: T26.5.2 Owners' test and fan rules**
- [ ] **Phase 395: T26.6.1 Leading the whole club**
- [ ] **Phase 396: T39.1.1 Germany: 50+1 and licensing**
- [ ] **Phase 397: T39.2.1 MLS: single entity and cap**
- [ ] **Phase 398: T39.3.1 Brazil: SAF law**
- [ ] **Phase 399: T39.3.2 South American export economy**
- [ ] **Phase 400: T39.4.1 Multi-club and state ownership**
- [ ] **Phase 401: T39.5.1 Compare the models**
- [ ] **Phase 402: T42.1.1 Media landscape and obligations**
- [ ] **Phase 403: T42.2.1 Crisis statements**
- [ ] **Phase 404: T42.2.2 Social media policy**
- [ ] **Phase 405: T42.3.1 Reporting to owners without leaking**
- [ ] **Phase 406: T42.4.1 Talking to fans**
- [ ] **Phase 407: T44.1.1 Stadium economics**
- [ ] **Phase 408: T44.2.1 Safety and sightlines**
- [ ] **Phase 409: T44.2.2 Pitch technology and climate**
- [ ] **Phase 410: T44.3.1 Training ground design**
- [ ] **Phase 411: T44.4.1 Megaproject delivery risk**
- [ ] **Phase 412: T44.4.2 The 2034 stadium programme**
- [ ] **Phase 413: T44.5.1 Stadium and facility standards**
- [ ] **Phase 414: T27.1.1 The Handbook and checking rules**
- [ ] **Phase 415: T27.1.2 Ownership and the regulator**
- [ ] **Phase 416: T27.2.1 SCR, SSR and UEFA rules**
- [ ] **Phase 417: T27.2.2 Broadcast and commercial money**
- [ ] **Phase 418: T27.2.3 Reading a PL club's accounts**
- [ ] **Phase 419: T27.3.1 Squad, homegrown, permits, EPPP**
- [ ] **Phase 420: T27.4.1 Strategy by club type**
- [ ] **Phase 421: T27.5.1 Saudi Pro League structure**
- [ ] **Phase 422: T27.5.2 PACE and foreign-player rules**
- [ ] **Phase 423: T27.5.3 Career paths at home**
- [ ] **Phase 424: T33.1.1 FIFA and the pyramid**
- [ ] **Phase 425: T33.1.2 Football Tribunal and the DRC**
- [ ] **Phase 426: T33.1.3 CAS and EU courts**
- [ ] **Phase 427: T33.2.1 Contract stability and breach**
- [ ] **Phase 428: T33.3.1 International minor transfers**
- [ ] **Phase 429: T33.3.2 Academy protection and safeguarding**
- [ ] **Phase 430: T33.4.1 Third-party ownership**
- [ ] **Phase 431: T33.5.1 The anti-doping system**
- [ ] **Phase 432: T33.5.2 Doping cases and club duties**
- [ ] **Phase 433: T38.1.1 SAFF, SPL and the ministry**
- [ ] **Phase 434: T38.1.2 Club ownership and privatisation**
- [ ] **Phase 435: T38.2.1 Foreign quota, lists and windows**
- [ ] **Phase 436: T38.3.1 Saudi cups and Asia**
- [ ] **Phase 437: T38.3.2 Club World Cup and Asian slots**
- [ ] **Phase 438: T38.4.1 Vision 2030 and sport**
- [ ] **Phase 439: T38.4.2 The 2034 World Cup**
- [ ] **Phase 440: T38.5.1 Academies and the national team**
- [ ] **Phase 441: T38.5.2 Foreign stars, wages, recruitment**
- [ ] **Phase 442: T43.1.1 Super League and the Fan-led Review**
- [ ] **Phase 443: T43.1.2 Club collapses**
- [ ] **Phase 444: T43.2.1 The regulator: Act and licence**
- [ ] **Phase 445: T43.3.1 Fan voice and heritage**
- [ ] **Phase 446: T43.4.1 What Saudi could borrow**
- [ ] **Phase 447: T28.1.2 KPIs and how roles fail**
- [ ] **Phase 448: T28.1.3 Role outputs and model answers**
- [ ] **Phase 449: T28.2.1 The club simulator**
- [ ] **Phase 450: T28.3.1 Seat: sporting director**
- [ ] **Phase 451: T28.3.2 Seat: head coach**
- [ ] **Phase 452: T28.3.3 Seat: performance analysis**
- [ ] **Phase 453: T28.3.4 Seat: data science**
- [ ] **Phase 454: T28.3.5 Seat: head of recruitment**
- [ ] **Phase 455: T28.3.6 Seat: academy director**
- [ ] **Phase 456: T28.3.7 Seat: CEO**
- [ ] **Phase 457: T28.4.1 Role exams**
- [ ] **Phase 458: T28.4.2 Season review and portfolio**

### Phase details (9 onward)

### Phase 9: Coverage ledger and gate
**Goal**: The brief-item ledger (brief rows plus review additions) is committed and every row is owned by exactly one atom or requirement; listed minimums (roles, components) are floors the ledger may extend. A generated coverage matrix shows each ledger row's owner, phase and status (shipped or planned). npm run coverage:check fails on any unowned row, unknown requirement or phase, and any role competency lacking at least one lesson, one practice task and one assessment. coverage:check runs in the pre-push hook and as a required CI check. At every milestone close an independent reviewer re-reads the brief against the ledger and records gaps before the next milestone is planned.
**Depends on**: Phase 8.2
**Requirements**: COV-01, COV-02, COV-03, COV-04, COV-05
**Success Criteria**:
  1. The brief-item ledger (brief rows plus review additions) is committed and every row is owned by exactly one atom or requirement; listed minimums (roles, components) are floors the ledger may extend.
  2. A generated coverage matrix shows each ledger row's owner, phase and status (shipped or planned).
  3. npm run coverage:check fails on any unowned row, unknown requirement or phase, and any role competency lacking at least one lesson, one practice task and one assessment.
  4. coverage:check runs in the pre-push hook and as a required CI check.
  5. At every milestone close an independent reviewer re-reads the brief against the ledger and records gaps before the next milestone is planned.
**Plans**: TBD

### Phase 10: Rebrand: direction and design documents
**Goal**: REBRAND.md records why the current look is replaced, what must survive (Pitch Standard meaning, accessibility, anti-slop rules) and the success test. 2-3 rebrand directions are rendered as real screens at 3 widths and the learner picks one (checkpoint, recorded in docs/decisions). BRAND.md defines name and wordmark use, voice and imagery rules. DESIGN.md is rewritten for the chosen direction and still covers every brief 9 section with the colour-blind gate passing. STYLE.md sets copy and microcopy rules (plain words, short sentences, no guilt or hype language).
**Depends on**: Phase 9
**Requirements**: RB-01, RB-02, RB-03, RB-04, RB-05
**Success Criteria**:
  1. REBRAND.md records why the current look is replaced, what must survive (Pitch Standard meaning, accessibility, anti-slop rules) and the success test.
  2. 2-3 rebrand directions are rendered as real screens at 3 widths and the learner picks one (checkpoint, recorded in docs/decisions).
  3. BRAND.md defines name and wordmark use, voice and imagery rules.
  4. DESIGN.md is rewritten for the chosen direction and still covers every brief 9 section with the colour-blind gate passing.
  5. STYLE.md sets copy and microcopy rules (plain words, short sentences, no guilt or hype language).
**Plans**: TBD

### Phase 11: Re-skin: tokens, primitives and pitch
**Goal**: Tokens regenerated from the new DESIGN.md drive Tailwind and the pitch; the palette gate passes. Every primitive and registered interaction is re-skinned in the dev gallery at 3 widths with no shipped-lesson walker regression. The Pitch Standard renders in the new direction with glyph and legend meanings unchanged.
**Depends on**: Phase 10
**Requirements**: RB-06, RB-07, RB-08
**Success Criteria**:
  1. Tokens regenerated from the new DESIGN.md drive Tailwind and the pitch; the palette gate passes.
  2. Every primitive and registered interaction is re-skinned in the dev gallery at 3 widths with no shipped-lesson walker regression.
  3. The Pitch Standard renders in the new direction with glyph and legend meanings unchanged.
**Plans**: TBD

### Phase 12: Screens and motion
**Goal**: Home is drawn as a pitch-style drawing with one obvious next action. A tracks map shows every track grouped into the brief's seven parts, with shipped and studied status. The lesson shell (top bar, step rail, visual stage) is rebuilt in the new direction. A motion layer applies the motion library app-wide with token durations, distinct player-run, ball-path and pressing motion, and reduced-motion fallbacks. New CI-generated visual baselines cover every screen.
**Depends on**: Phase 11
**Requirements**: UI-01, UI-02, UI-03, UI-04, UI-05
**Success Criteria**:
  1. Home is drawn as a pitch-style drawing with one obvious next action.
  2. A tracks map shows every track grouped into the brief's seven parts, with shipped and studied status.
  3. The lesson shell (top bar, step rail, visual stage) is rebuilt in the new direction.
  4. A motion layer applies the motion library app-wide with token durations, distinct player-run, ball-path and pressing motion, and reduced-motion fallbacks.
  5. New CI-generated visual baselines cover every screen.
**Plans**: TBD

### Phase 13: Phone and touch
**Goal**: The protected Vercel deployment is fully usable on the learner's phone: every shipped lesson passes a touch walker project. Phone layouts respect safe areas and use a bottom tab bar. Pitch interactions (drag, tap, scrub) work by touch with 44 px targets. A web app manifest lets the learner install the app on the phone home screen. Export and import move progress between PC localhost and the phone origin in two taps.
**Depends on**: Phase 12
**Requirements**: PH-01, PH-02, PH-03, PH-04, PH-05
**Success Criteria**:
  1. The protected Vercel deployment is fully usable on the learner's phone: every shipped lesson passes a touch walker project.
  2. Phone layouts respect safe areas and use a bottom tab bar.
  3. Pitch interactions (drag, tap, scrub) work by touch with 44 px targets.
  4. A web app manifest lets the learner install the app on the phone home screen.
  5. Export and import move progress between PC localhost and the phone origin in two taps.
**Plans**: TBD

### Phase 14: Build feed and stable preview
**Goal**: 'What's new' becomes a build feed generated from merged chapters and fixes. The learner sees the build's roadmap position next to their own (chapters ahead). A stable protected preview URL always serves the latest build.
**Depends on**: Phase 13
**Requirements**: FEED-01, FEED-02, FEED-03
**Success Criteria**:
  1. 'What's new' becomes a build feed generated from merged chapters and fixes.
  2. The learner sees the build's roadmap position next to their own (chapters ahead).
  3. A stable protected preview URL always serves the latest build.
**Plans**: TBD

### Phase 15: Atom kit: spec, research protocol and content lint
**Goal**: Atom spec schema: 2-4 micro-lessons, a Watch Gym mission, a write-or-speak task, a scout prompt, a practice task and a competency-tagged assessment, at most one new component; the validator blocks an atom missing any (keeps the three threads running every chapter). Lint: every glossary term's first use in course order has a visual definition card. Lint: examples are Premier League first; a non-PL example must carry a 'why not PL' tag (other tactical school, selling model, unique open data). Lint: statistics and ML appear only just in time inside football lessons, with data basics defined or linked as a prerequisite. Licensing lint: quoted text is capped and always credited and linked; paid books and courses are reference-only (own-words summary plus publisher link). Scope scan flags out-of-scope material (mental-health content, general data-science detours) in lessons and companion prompts. Lint: the hook step is a real match moment or pitch question that plays in 15 seconds or less. Metric code ships with unit tests against published source values; CI blocks a metric module without them. Just-in-time research protocol per atom: GAPS checklist, seed-source verification, registry entry types for public threads (URL plus own-words summary) and reference-only books.
**Depends on**: Phase 14
**Requirements**: LD-01, LD-02, LD-03, LD-04, LD-05, LD-06, LD-07, QA-06, RSCH-09
**Success Criteria**:
  1. Atom spec schema: 2-4 micro-lessons, a Watch Gym mission, a write-or-speak task, a scout prompt, a practice task and a competency-tagged assessment, at most one new component; the validator blocks an atom missing any (keeps the three threads running every chapter).
  2. Lint: every glossary term's first use in course order has a visual definition card.
  3. Lint: examples are Premier League first; a non-PL example must carry a 'why not PL' tag (other tactical school, selling model, unique open data).
  4. Lint: statistics and ML appear only just in time inside football lessons, with data basics defined or linked as a prerequisite.
  5. Licensing lint: quoted text is capped and always credited and linked; paid books and courses are reference-only (own-words summary plus publisher link).
  6. Scope scan flags out-of-scope material (mental-health content, general data-science detours) in lessons and companion prompts.
  7. Lint: the hook step is a real match moment or pitch question that plays in 15 seconds or less.
  8. Metric code ships with unit tests against published source values; CI blocks a metric module without them.
  9. Just-in-time research protocol per atom: GAPS checklist, seed-source verification, registry entry types for public threads (URL plus own-words summary) and reference-only books.
**Plans**: TBD

### Phase 16: Milestone process
**Goal**: Each shipped milestone gets a release tag (e.g. v0.1-track1), starting with Milestone 1. Rolling release: after Milestone 1 each milestone ships a chapter or track in concept-map order, building components just before first use. Ahead-of-learner guard: planning reads progress and flags when fewer than two unstudied chapters are shipped. Feedback-first planning: before each phase read /feedback, progress and mastery, fix confusion points first, adjust to weak spots, and record confusion points in agentmemory. One big-picture completeness and ordering review per milestone (Fable only via the escalation protocol, else Opus). After each milestone the learner gets a short visual digest: shipped, next, inputs needed, progress stats.
**Depends on**: Phase 15
**Requirements**: PROC-01, PROC-02, PROC-03, PROC-04, PROC-05, PROC-06
**Success Criteria**:
  1. Each shipped milestone gets a release tag (e.g. v0.1-track1), starting with Milestone 1.
  2. Rolling release: after Milestone 1 each milestone ships a chapter or track in concept-map order, building components just before first use.
  3. Ahead-of-learner guard: planning reads progress and flags when fewer than two unstudied chapters are shipped.
  4. Feedback-first planning: before each phase read /feedback, progress and mastery, fix confusion points first, adjust to weak spots, and record confusion points in agentmemory.
  5. One big-picture completeness and ordering review per milestone (Fable only via the escalation protocol, else Opus).
  6. After each milestone the learner gets a short visual digest: shipped, next, inputs needed, progress stats.
**Plans**: TBD

### Phase 17: Companion: text chat shell and pairing
**Goal**: Local companion service with streamed text chat from a local model, token pairing and an offline state.
**Depends on**: Phase 16
**Requirements**: BUD-01
**Success Criteria**:
  1. Local companion service with streamed text chat from a local model, token pairing and an offline state.
**Plans**: TBD

### Phase 18: Concept Map
**Goal**: Interactive Concept Map of the whole course showing mastery status; each lesson's Connect-it step opens it at 'where this shows up next'.
**Depends on**: Phase 17
**Requirements**: LD-10
**Success Criteria**:
  1. Interactive Concept Map of the whole course showing mastery status; each lesson's Connect-it step opens it at 'where this shows up next'.
**Plans**: TBD

### Phase 19: Role pathway shell
**Goal**: Role readiness meter, role exams (simulation plus written or spoken deliverable, rubric-graded) and portfolio status (existing v2 id). Each role pathway page shows the role card (purpose, responsibilities, reporting lines, decisions owned), KPIs, failure modes and career entry points. Animated 'week in the life' timeline per role, in season and in a transfer window. Role outputs (reports, plans, models, briefings), each with a template and a model answer. A role's required tracks and chapters show as a highlighted path on the Concept Map. Pathways cover club, league, federation, data and recruitment routes; the brief's role list is a floor and more roles can be added without schema change.
**Depends on**: Phase 18
**Requirements**: ROLE-02, ROLE-03, ROLE-04, ROLE-05, ROLE-06, ROLE-07
**Success Criteria**:
  1. Role readiness meter, role exams (simulation plus written or spoken deliverable, rubric-graded) and portfolio status (existing v2 id).
  2. Each role pathway page shows the role card (purpose, responsibilities, reporting lines, decisions owned), KPIs, failure modes and career entry points.
  3. Animated 'week in the life' timeline per role, in season and in a transfer window.
  4. Role outputs (reports, plans, models, briefings), each with a template and a model answer.
  5. A role's required tracks and chapters show as a highlighted path on the Concept Map.
  6. Pathways cover club, league, federation, data and recruitment routes; the brief's role list is a floor and more roles can be added without schema change.
**Plans**: TBD

### Phase 20: Mastery checks and review loop
**Goal**: Weekly review generated from the learner's weak spots (existing v2 id). 'My eye is improving' chart from recorded per-skill predictions and Watch Gym answers (existing v2 id). Each chapter ends with a mastery check over its concepts, retrofitted to shipped Track 1 chapters. Mastery checks include an explain-it-back task where the learner draws or arranges the answer on the pitch.
**Depends on**: Phase 19
**Requirements**: REV-01, EYE-01, LD-08, LD-09
**Success Criteria**:
  1. Weekly review generated from the learner's weak spots (existing v2 id).
  2. 'My eye is improving' chart from recorded per-skill predictions and Watch Gym answers (existing v2 id).
  3. Each chapter ends with a mastery check over its concepts, retrofitted to shipped Track 1 chapters.
  4. Mastery checks include an explain-it-back task where the learner draws or arranges the answer on the pitch.
**Plans**: TBD

### Phase 21: T02.1.1 Thirds, zones and 18 boxes
**Goal**: The learner can study atom T02.1.1 "Thirds, zones and 18 boxes" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 20
**Requirements**: ATM-T02.1.1
**Brief rows**: MP-7-T02-00, MP-7-T02-01, MP-7-T02-02, MP-9.5-C03, MP-6.2-D02-00, MP-6.3-T-03
**Success Criteria**:
  1. 3 micro-lessons ship (pitch-thirds, eighteen-zone-grid, zone-14), each verified by a separate verifier
  2. Watch Gym mission: Name the zone where a PL attack lost the ball in a 20-second clip.
  3. Write or speak: Describe a PL goal in two sentences using only zone numbers.; scout prompt: Which zones does a scout watch to judge a No 10's receiving positions?
  4. Practice: Tap the zone of six ball positions on the Zone Explorer.; assessment: Name the zone number for four marked spots on a blank grid. (match-reading)
  5. New component MP-9.5-C03 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 22: T02.1.2 Five lanes and half-spaces
**Goal**: The learner can study atom T02.1.2 "Five lanes and half-spaces" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 21
**Requirements**: ATM-T02.1.2
**Brief rows**: MP-7-T02-03, MP-7-T02-04
**Success Criteria**:
  1. 3 micro-lessons ship (five-lanes, half-spaces, lane-rules), each verified by a separate verifier
  2. Watch Gym mission: Count how many lanes a PL team fills when building from the back.
  3. Write or speak: Explain in two sentences why receiving in the half-space is hard to defend.; scout prompt: Which players at your target club like to receive in the half-space?
  4. Practice: Drag five attackers so each lane is filled once.; assessment: Tap the half-spaces on a blank pitch and explain one advantage. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 23: T02.2.1 Lines, width and depth
**Goal**: The learner can study atom T02.2.1 "Lines, width and depth" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 22
**Requirements**: ATM-T02.2.1
**Brief rows**: MP-7-T02-05, MP-7-T02-06
**Success Criteria**:
  1. 3 micro-lessons ship (lines, between-the-lines, width-and-depth), each verified by a separate verifier
  2. Watch Gym mission: Freeze a PL clip and name which line the ball-receiver is between.
  3. Write or speak: Explain in two sentences how width stretches a back four.; scout prompt: What body shape shows a midfielder is comfortable receiving between the lines?
  4. Practice: Move a winger wide and watch the gap between full-back and centre-back grow.; assessment: Mark the space between midfield and defence lines on a frozen frame. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 24: Companion: grounded answers and evaluation gate
**Goal**: Companion answers are grounded in lesson content and the source registry with citation ids or a decline, behind a 60-question eval gate (incl. contested and injection cases).
**Depends on**: Phase 23
**Requirements**: BUD-02
**Success Criteria**:
  1. Companion answers are grounded in lesson content and the source registry with citation ids or a decline, behind a 60-question eval gate (incl. contested and injection cases).
**Plans**: TBD

### Phase 25: T00.1.2 Placement and goals
**Goal**: The learner can study atom T00.1.2 "Placement and goals" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 24
**Requirements**: ATM-T00.1.2
**Brief rows**: MP-7-T00-02, MP-7-T00-03, MP-16-02, MP-16-03
**Success Criteria**:
  1. 2 micro-lessons ship (placement-part-1, goals-page), each verified by a separate verifier
  2. Watch Gym mission: After placement, watch the Level 1 clip linked to your weakest "shaky" area.
  3. Write or speak: Write your target role and one if-then plan for study days on the goals page.; scout prompt: Which of your known / shaky / new areas would a scouting course have covered, and which not?
  4. Practice: Complete one placement part, including honest "not sure yet" answers.; assessment: Placement map produced with no score; learner names two shaky areas to study first. (new:self-directed-study)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 26: T02.3.1 Numerical and positional superiority
**Goal**: The learner can study atom T02.3.1 "Numerical and positional superiority" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 25
**Requirements**: ATM-T02.3.1
**Brief rows**: MP-7-T02-07, MP-7-T02-08
**Success Criteria**:
  1. 3 micro-lessons ship (numerical-superiority, positional-superiority, superiority-on-the-board), each verified by a separate verifier
  2. Watch Gym mission: Count attackers and defenders around the ball in a PL build-up clip.
  3. Write or speak: Explain the difference between having more players and having better positions.; scout prompt: How does a centre-back create numerical superiority by stepping in?
  4. Practice: Add one player to make a 3v2 in build-up on the board.; assessment: Label four frames as numerical, positional or neither. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 27: T02.3.2 Qualitative and socio-affective superiority
**Goal**: The learner can study atom T02.3.2 "Qualitative and socio-affective superiority" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 26
**Requirements**: ATM-T02.3.2
**Brief rows**: MP-7-T02-09, MP-7-T02-10
**Success Criteria**:
  1. 2 micro-lessons ship (qualitative-superiority, socio-affective-superiority), each verified by a separate verifier
  2. Watch Gym mission: Find a PL moment where a team isolated its best dribbler one v one.
  3. Write or speak: Say in 30 seconds why socio-affective superiority is hard to measure.; scout prompt: How would a scout judge whether a winger wins one-v-one duels often?
  4. Practice: Choose which winger to isolate against a slower full-back.; assessment: Explain all four superiorities with one PL example each. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 28: Companion: app-awareness tools
**Goal**: Read-only app-awareness tools: progress snapshot, due cards, open lesson.
**Depends on**: Phase 27
**Requirements**: BUD-03
**Success Criteria**:
  1. Read-only app-awareness tools: progress snapshot, due cards, open lesson.
**Plans**: TBD

### Phase 29: T03.1.1 The four phases
**Goal**: The learner can study atom T03.1.1 "The four phases" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 28
**Requirements**: ATM-T03.1.1
**Brief rows**: MP-7-T03-00, MP-9.5-C02
**Success Criteria**:
  1. 2 micro-lessons ship (four-phases, naming-the-phase), each verified by a separate verifier
  2. Watch Gym mission: Tag each moment of a 30-second PL clip with its phase.
  3. Write or speak: Explain in two sentences why naming the phase is an analyst's first habit.; scout prompt: Which phase reveals most about a centre-midfielder's defensive work?
  4. Practice: Scrub the Phase Animator and stop at each phase change.; assessment: Name the phase for six frozen frames. (match-reading)
  5. New component MP-9.5-C02 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 30: T00.2.1 The Role Map
**Goal**: The learner can study atom T00.2.1 "The Role Map" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 29
**Requirements**: ATM-T00.2.1
**Brief rows**: MP-7-T00-04, MP-11-18, MP-7.1-01
**Success Criteria**:
  1. 3 micro-lessons ship (role-map-overview, football-side-roles, club-side-roles), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL post-match clip and name which club roles worked on that match before and after it.
  3. Write or speak: Say in 30 seconds which senior role you are aiming for and what it decides.; scout prompt: Which role on the map owns the final decision to sign a player at a PL club?
  4. Practice: Place eight senior roles on the org chart and draw who reports to whom.; assessment: Match each senior role to the decisions it owns. (football-department-design, new:career-pathway-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 31: T03.1.2 Shapes in and out of possession
**Goal**: The learner can study atom T03.1.2 "Shapes in and out of possession" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 30
**Requirements**: ATM-T03.1.2
**Brief rows**: MP-7-T03-01, MP-7-T03-02, MP-3-15, MP-9.5-C04
**Success Criteria**:
  1. 3 micro-lessons ship (in-possession, out-of-possession, two-shapes-one-team), each verified by a separate verifier
  2. Watch Gym mission: Name a PL team's shape with the ball and without it in one clip.
  3. Write or speak: Write two sentences naming a PL team's in- and out-of-possession shapes.; scout prompt: Which player moves furthest between the two shapes, and what does that ask of him?
  4. Practice: Overlay both shapes on the Shape Comparator and read the line heights.; assessment: Name both shapes from two average-position diagrams. (match-reading, opposition-analysis)
  5. New component MP-9.5-C04 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 32: Companion: voice out
**Goal**: Voice out: in-browser TTS with sentence streaming and text-only fallback.
**Depends on**: Phase 31
**Requirements**: BUD-04
**Success Criteria**:
  1. Voice out: in-browser TTS with sentence streaming and text-only fallback.
**Plans**: TBD

### Phase 33: T03.2.1 Attacking and defensive transitions
**Goal**: The learner can study atom T03.2.1 "Attacking and defensive transitions" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 32
**Requirements**: ATM-T03.2.1
**Brief rows**: MP-7-T03-03, MP-7-T03-04
**Success Criteria**:
  1. 3 micro-lessons ship (attacking-transition, defensive-transition, first-seconds), each verified by a separate verifier
  2. Watch Gym mission: Pause at each turnover in a PL clip and predict: counter, press or drop.
  3. Write or speak: Explain in two sentences what a team must decide in the first seconds after losing the ball.; scout prompt: What does a winger's first reaction after losing the ball tell a scout?
  4. Practice: Order the events of a transition sequence.; assessment: Classify four turnovers as attacking or defensive transition and name the reaction. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 34: T03.2.2 Set pieces as a phase
**Goal**: The learner can study atom T03.2.2 "Set pieces as a phase" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 33
**Requirements**: ATM-T03.2.2
**Brief rows**: MP-7-T03-05
**Success Criteria**:
  1. 2 micro-lessons ship (set-piece-phase, restart-shapes), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL corner and name how many players each team commits.
  3. Write or speak: Say in 30 seconds why set pieces are planned separately from open play.; scout prompt: Which physical traits matter for a set-piece target?
  4. Practice: Sort six restarts into attacking or defensive set pieces.; assessment: Explain why a set piece is its own phase with one PL example. (match-reading, set-piece-design)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 35: T00.2.2 Your readiness meter
**Goal**: The learner can study atom T00.2.2 "Your readiness meter" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 34
**Requirements**: ATM-T00.2.2
**Brief rows**: MP-9.5-C37
**Success Criteria**:
  1. 2 micro-lessons ship (readiness-meter, role-path-on-map), each verified by a separate verifier
  2. Watch Gym mission: Pick the Watch Gym mission that feeds a competency your target role still lacks.
  3. Write or speak: Write one sentence on which competency gap you will close first and how.; scout prompt: Which competencies does a scout role need that a performance-analyst role does not?
  4. Practice: Open your target role path and mark the next three lessons on it.; assessment: Read a readiness meter and name the missing lesson, practice task or assessment for one competency. (new:career-pathway-planning)
  5. New component MP-9.5-C37 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 36: Companion: voice in
**Goal**: Voice in: in-browser voice activity detection and speech-to-text with barge-in.
**Depends on**: Phase 35
**Requirements**: BUD-05
**Success Criteria**:
  1. Voice in: in-browser voice activity detection and speech-to-text with barge-in.
**Plans**: TBD

### Phase 37: T03.3.1 How phases connect
**Goal**: The learner can study atom T03.3.1 "How phases connect" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 36
**Requirements**: ATM-T03.3.1
**Brief rows**: MP-7-T03-06
**Success Criteria**:
  1. 2 micro-lessons ship (phase-cycle, rest-shape-link), each verified by a separate verifier
  2. Watch Gym mission: Follow one PL possession through every phase change until the ball goes out.
  3. Write or speak: Explain in two sentences how a team's attacking shape affects its next defensive transition.; scout prompt: Which players connect phases best at your target club?
  4. Practice: Order eight frames of a sequence into the phase cycle.; assessment: Draw the phase cycle and give one link between two phases. (match-reading, game-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 38: T29.1.1 Goalkeeper handling and back-pass
**Goal**: The learner can study atom T29.1.1 "Goalkeeper handling and back-pass" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 37
**Requirements**: ATM-T29.1.1
**Brief rows**: BB-T29-00, BB-T29-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-counts-as-handling, the-back-pass-and-throw-in-rule, restart-outcomes-drawn-on-a-pitch), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where goalkeeper handling and back-pass decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of goalkeeper handling and back-pass for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where goalkeeper handling and back-pass affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on goalkeeper handling and back-pass as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why goalkeeper handling and back-pass matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 39: T29.1.2 Goalkeeper time limits and penalties
**Goal**: The learner can study atom T29.1.2 "Goalkeeper time limits and penalties" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 38
**Requirements**: ATM-T29.1.2
**Brief rows**: BB-T29-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (how-long-a-keeper-may-hold-the-ball, the-8-second-idea-and-its-sanction, goalkeeper-conduct-at-penalties), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where goalkeeper time limits and penalties decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of goalkeeper time limits and penalties for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where goalkeeper time limits and penalties affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on goalkeeper time limits and penalties as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why goalkeeper time limits and penalties matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 40: Companion: memory core
**Goal**: Memory core: human-readable memory files with caps, injection scanning, 'what do you remember' and 'forget this'.
**Depends on**: Phase 39
**Requirements**: BUD-06
**Success Criteria**:
  1. Memory core: human-readable memory files with caps, injection scanning, 'what do you remember' and 'forget this'.
**Plans**: TBD

### Phase 41: Local-model simulators
**Goal**: Free-text simulators (Negotiation Simulator, Team Talk and Press Conference Simulator, AI Scout Assistant Lab, Speak-It feedback) call the companion's local model through the C2/C3 contracts, with a rubric-only fallback when the companion is offline.
**Depends on**: Phase 40
**Requirements**: PLAT-05
**Success Criteria**:
  1. Free-text simulators (Negotiation Simulator, Team Talk and Press Conference Simulator, AI Scout Assistant Lab, Speak-It feedback) call the companion's local model through the C2/C3 contracts, with a rubric-only fallback when the companion is offline.
**Plans**: TBD

### Phase 42: T14.1.1 From rewatch to written output
**Goal**: The learner can study atom T14.1.1 "From rewatch to written output" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 41
**Requirements**: ATM-T14.1.1
**Brief rows**: MP-7-T14-00, MP-7-T14-01, MP-1-15, MP-7-00-06, MP-11-16, MP-3-06, MP-9.5-C34, MP-6.2-D14c-00, MP-6.2-D14c-01, MP-6.2-D14c-02, MP-6.2-D14c-03, MP-6.2-D14c-04, MP-6.2-D14c-05, MP-6.2-D14c-06
**Success Criteria**:
  1. 3 micro-lessons ship (rewatch-to-output, club-standard-structure, templates-and-starters), each verified by a separate verifier
  2. Watch Gym mission: Rewatch one attack and write a 3-line match note.
  3. Write or speak: Fill a match-note template for one 10-minute clip.; scout prompt: Write one sentence on the player you noticed most.
  4. Practice: Turn match notes into a 5-line summary in the Report Writer.; assessment: Sort 8 note sentences into claim, evidence and action. (match-reading, stakeholder-presentation)
  5. New component MP-9.5-C34 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 43: T29.2.1 Positioning and angles
**Goal**: The learner can study atom T29.2.1 "Positioning and angles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 42
**Requirements**: ATM-T29.2.1
**Brief rows**: BB-T29-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-set-position-and-why-it-matters, narrowing-the-angle-on-a-shot, starting-position-by-zone-of-the-ball), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of positioning and angles on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing positioning and angles as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on positioning and angles in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of positioning and angles and compare to a coach's version.; assessment: Explain in three sentences why positioning and angles matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 44: T29.2.2 Shots, crosses and 1v1s
**Goal**: The learner can study atom T29.2.2 "Shots, crosses and 1v1s" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 43
**Requirements**: ATM-T29.2.2
**Brief rows**: BB-T29-C2-02
**Success Criteria**:
  1. 3 micro-lessons ship (shot-stopping-techniques, claim-punch-or-stay-on-crosses, closing-a-1v1), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of shots, crosses and 1v1s on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing shots, crosses and 1v1s as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on shots, crosses and 1v1s in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of shots, crosses and 1v1s and compare to a coach's version.; assessment: Explain in three sentences why shots, crosses and 1v1s matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 45: Companion: learning loop and skill library
**Goal**: Learning loop: proposed pedagogy skills are validated and learner-approved, never used as a fact source.
**Depends on**: Phase 44
**Requirements**: BUD-07
**Success Criteria**:
  1. Learning loop: proposed pedagogy skills are validated and learner-approved, never used as a fact source.
**Plans**: TBD

### Phase 46: T29.2.3 Distribution and the keeper
**Goal**: The learner can study atom T29.2.3 "Distribution and the keeper" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 45
**Requirements**: ATM-T29.2.3
**Brief rows**: BB-T29-C2-03
**Success Criteria**:
  1. 3 micro-lessons ship (throws-rolls-and-kicks, passing-under-press, build-up-options-a-keeper-creates), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of distribution and the keeper on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing distribution and the keeper as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on distribution and the keeper in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of distribution and the keeper and compare to a coach's version.; assessment: Explain in three sentences why distribution and the keeper matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 47: T14.1.2 Rubrics, models, fading scaffolds
**Goal**: The learner can study atom T14.1.2 "Rubrics, models, fading scaffolds" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 46
**Requirements**: ATM-T14.1.2
**Brief rows**: MP-7-T14-08, MP-7-T14-09, MP-7-T14-10, MP-7-T14-11, MP-7-T14-12, MP-7-T14-23, MP-7-T14-24
**Success Criteria**:
  1. 3 micro-lessons ship (four-part-rubric, model-answers, scaffold-stages), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip and complete a fill-in-the-blanks report.
  3. Write or speak: Self-score an earlier note with the 4-part rubric.; scout prompt: Add one piece of evidence to a scout note.
  4. Practice: Complete a half-written report, then compare it with the model answer.; assessment: Score a sample report with the rubric within 1 point of the reference score. (stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 48: T29.3.1 Judging keepers with data
**Goal**: The learner can study atom T29.3.1 "Judging keepers with data" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 47
**Requirements**: ATM-T29.3.1
**Brief rows**: BB-T29-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (post-shot-xg-and-goals-prevented, why-keeper-data-is-noisy, how-many-shots-before-you-trust-a-keeper-number), each verified by a separate verifier
  2. Watch Gym mission: Replay shots faced by one keeper in open StatsBomb data and compare each save to its post-shot xG value.
  3. Write or speak: Write a three-line caption for a chart showing judging keepers with data, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether judging keepers with data changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about judging keepers with data from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why judging keepers with data matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 49: Companion: persona evolution and dreaming
**Goal**: Persona lock and nightly consolidation, gated by the C2 eval as a regression test.
**Depends on**: Phase 48
**Requirements**: BUD-08
**Success Criteria**:
  1. Persona lock and nightly consolidation, gated by the C2 eval as a regression test.
**Plans**: TBD

### Phase 50: T29.4.1 First touch and passing mechanics
**Goal**: The learner can study atom T29.4.1 "First touch and passing mechanics" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 49
**Requirements**: ATM-T29.4.1
**Brief rows**: BB-T29-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (anatomy-of-a-first-touch, pass-weight-surface-and-body-shape, receiving-on-the-half-turn), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of first touch and passing mechanics on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing first touch and passing mechanics as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on first touch and passing mechanics in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of first touch and passing mechanics and compare to a coach's version.; assessment: Explain in three sentences why first touch and passing mechanics matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 51: T29.4.2 Dribbling, shooting and heading
**Goal**: The learner can study atom T29.4.2 "Dribbling, shooting and heading" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 50
**Requirements**: ATM-T29.4.2
**Brief rows**: BB-T29-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (dribbling-and-close-control, striking-the-ball-surfaces-and-contact, heading-technique-and-timing), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of dribbling, shooting and heading on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing dribbling, shooting and heading as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on dribbling, shooting and heading in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of dribbling, shooting and heading and compare to a coach's version.; assessment: Explain in three sentences why dribbling, shooting and heading matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 52: T14.2.1 Tactical analysis write-up
**Goal**: The learner can study atom T14.2.1 "Tactical analysis write-up" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 51
**Requirements**: ATM-T14.2.1
**Brief rows**: MP-7-T14-02, MP-3-02
**Success Criteria**:
  1. 3 micro-lessons ship (tactical-analysis-shape, claims-with-clips, worked-tactical-example), each verified by a separate verifier
  2. Watch Gym mission: Rewatch one half and collect 4 clips for one tactical idea.
  3. Write or speak: Write a 300-word tactical analysis from the template.; scout prompt: Name the player at the centre of the tactical idea.
  4. Practice: Draft in the Report Writer, then self-score.; assessment: Write a tactical analysis that scores at least 3 of 4 on every rubric line. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 53: Companion: avatar
**Goal**: Avatar driven by TTS visemes, respecting reduced motion.
**Depends on**: Phase 52
**Requirements**: BUD-09
**Success Criteria**:
  1. Avatar driven by TTS visemes, respecting reduced motion.
**Plans**: TBD

### Phase 54: T29.4.3 Weak foot and scanning
**Goal**: The learner can study atom T29.4.3 "Weak foot and scanning" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 53
**Requirements**: ATM-T29.4.3
**Brief rows**: BB-T29-C4-03
**Success Criteria**:
  1. 3 micro-lessons ship (why-two-footed-players-are-valued, open-body-shape, scanning-before-receiving), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of weak foot and scanning on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing weak foot and scanning as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on weak foot and scanning in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of weak foot and scanning and compare to a coach's version.; assessment: Explain in three sentences why weak foot and scanning matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 55: T29.5.1 Technical profiles by age
**Goal**: The learner can study atom T29.5.1 "Technical profiles by age" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 54
**Requirements**: ATM-T29.5.1
**Brief rows**: BB-T29-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-good-looks-like-at-each-age, technical-demands-by-position, reading-a-profile-against-age), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where technical profiles by age would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on technical profiles by age you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show technical profiles by age and compare them.
  4. Practice: Practice: map the learner's current skills against technical profiles by age and pick one gap to close this month.; assessment: Explain in three sentences why technical profiles by age matters to a sporting director and give one example. (player-identification, new:goalkeeper-evaluation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 56: T04.1.2 Reconstructions and legal footage
**Goal**: The learner can study atom T04.1.2 "Reconstructions and legal footage" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 55
**Requirements**: ATM-T04.1.2
**Brief rows**: MP-7-T04-15, MP-7-T04-16, MP-7-T04-17
**Success Criteria**:
  1. 2 micro-lessons ship (reading-a-reconstruction, where-clips-come-from), each verified by a separate verifier
  2. Watch Gym mission: Watch the same PL moment as a dot reconstruction, then answer one question.
  3. Write or speak: Explain in two sentences what a reconstruction shows that a broadcast clip hides.; scout prompt: What can a scout NOT judge from a dot reconstruction?
  4. Practice: Load a local clip with the picker and link it to a mission.; assessment: Name two things a reconstruction shows and two it cannot. (match-reading, video-analysis-tooling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 57: Companion: phone reach and Arabic voice
**Goal**: Phone reach and Arabic voice, only after a separate security review.
**Depends on**: Phase 56
**Requirements**: BUD-10
**Success Criteria**:
  1. Phone reach and Arabic voice, only after a separate security review.
**Plans**: TBD

### Phase 58: T14.2.2 Post-match report
**Goal**: The learner can study atom T14.2.2 "Post-match report" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 57
**Requirements**: ATM-T14.2.2
**Brief rows**: MP-7-T14-04, MP-3-04
**Success Criteria**:
  1. 2 micro-lessons ship (post-match-structure, numbers-in-context), each verified by a separate verifier
  2. Watch Gym mission: Rewatch a full PL match with one purpose: find 3 turning points.
  3. Write or speak: Write a one-page post-match report.; scout prompt: Rate one player's performance with evidence.
  4. Practice: Pair 3 event-data numbers with 3 clips inside the report.; assessment: Write a post-match report covering result, why, and next actions. (post-match-review, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 59: T04.2.1 Tactical camera versus broadcast
**Goal**: The learner can study atom T04.2.1 "Tactical camera versus broadcast" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 58
**Requirements**: ATM-T04.2.1
**Brief rows**: MP-7-T04-06, MP-6.2-D14b-00, MP-6.2-D14b-03
**Success Criteria**:
  1. 2 micro-lessons ship (tactical-feed, broadcast-feed), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL highlight and list who was out of frame when the pass was played.
  3. Write or speak: Explain in two sentences why analysts prefer the wide view for shape.; scout prompt: Which view would you choose to judge a full-back's positioning, and why?
  4. Practice: Compare a broadcast still with its reconstruction and mark missing players.; assessment: Choose the right view for four analysis questions. (match-reading, video-analysis-tooling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 60: T04.2.2 Where to look off the ball
**Goal**: The learner can study atom T04.2.2 "Where to look off the ball" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 59
**Requirements**: ATM-T04.2.2
**Brief rows**: MP-7-T04-07, MP-7-T04-08, MP-7-T04-09
**Success Criteria**:
  1. 3 micro-lessons ship (ball-far-away, off-ball-movement, restart-shape-changes), each verified by a separate verifier
  2. Watch Gym mission: With the "where to look" overlay on, track the far-side winger for 30 seconds.
  3. Write or speak: Describe one off-ball run in two sentences: who, when, where to.; scout prompt: What does a striker do when the ball is on the far wing that a scout should note?
  4. Practice: Tap where the overlay says to look at three moments, then check.; assessment: Name the off-ball player who made the key run in two clips. (match-reading, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 61: T04.2.3 Three-pass rewatch
**Goal**: The learner can study atom T04.2.3 "Three-pass rewatch" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 60
**Requirements**: ATM-T04.2.3
**Brief rows**: MP-7-T04-10, MP-9.5-C31
**Success Criteria**:
  1. 3 micro-lessons ship (first-pass-story, second-pass-structure, third-pass-clips), each verified by a separate verifier
  2. Watch Gym mission: Rewatch a PL goal sequence three times, one purpose per pass.
  3. Write or speak: Write the story in two sentences, then one structural note.; scout prompt: On pass three, which two moments would you clip for a scout's report?
  4. Practice: Tag three timestamps on the Video Note Player and draw one arrow.; assessment: Match each pass to its purpose and produce one tagged clip. (post-match-review, video-analysis-tooling)
  5. New component MP-9.5-C31 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 62: T14.2.4 Scouting report
**Goal**: The learner can study atom T14.2.4 "Scouting report" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 61
**Requirements**: ATM-T14.2.4
**Brief rows**: MP-7-T14-05, MP-3-05
**Success Criteria**:
  1. 2 micro-lessons ship (scouting-report-structure, grades-and-verdict), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for a full half and tag 10 actions.
  3. Write or speak: Write a scouting report: profile, strengths, weaknesses, grade, verdict.; scout prompt: Find a PL player worth a report and say why in one line.
  4. Practice: Fill a scouting template for a real PL player.; assessment: Write a scouting report the rubric rates as actionable. (scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 63: T04.3.1 Watch one player
**Goal**: The learner can study atom T04.3.1 "Watch one player" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 62
**Requirements**: ATM-T04.3.1
**Brief rows**: MP-7-T04-02
**Success Criteria**:
  1. 2 micro-lessons ship (watch-one-player, player-notes), each verified by a separate verifier
  2. Watch Gym mission: Level 2: follow one PL full-back for a 3-minute sequence.
  3. Write or speak: Say in 30 seconds what that player did without the ball.; scout prompt: Which three actions would a scout count for that player?
  4. Practice: Tick a one-player checklist during a 2-5 minute sequence.; assessment: Describe the player's positions at three paused moments. (match-reading, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 64: T04.3.2 Watch one unit or phase
**Goal**: The learner can study atom T04.3.2 "Watch one unit or phase" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 63
**Requirements**: ATM-T04.3.2
**Brief rows**: MP-6.2-D14b-01
**Success Criteria**:
  1. 2 micro-lessons ship (watch-one-unit, watch-one-phase), each verified by a separate verifier
  2. Watch Gym mission: Level 2: follow a PL back four for 4 minutes, then only the build-up phase.
  3. Write or speak: Write two sentences on how the back four moved together.; scout prompt: Which centre-back led the line, and how could you tell?
  4. Practice: Tag every build-up phase in a 5-minute sequence.; assessment: Name the unit behaviour seen in two short sequences. (match-reading, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 65: T04.4.1 Watch card and condensed matches
**Goal**: The learner can study atom T04.4.1 "Watch card and condensed matches" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 64
**Requirements**: ATM-T04.4.1
**Brief rows**: MP-7-T04-03, MP-6.2-D14b-04
**Success Criteria**:
  1. 2 micro-lessons ship (watch-card, condensed-matches), each verified by a separate verifier
  2. Watch Gym mission: Level 3: a 15-minute PL block with a three-item watch card.
  3. Write or speak: Write one line per watch-card item after the block.; scout prompt: Add one scouting item to the watch card for a player of your choice.
  4. Practice: Build your own watch card from a list of focuses.; assessment: Fill a watch card and compare it with the model answer. (match-reading, live-match-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 66: T14.3.1 The 60-second match summary
**Goal**: The learner can study atom T14.3.1 "The 60-second match summary" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 65
**Requirements**: ATM-T14.3.1
**Brief rows**: MP-7-T14-13, MP-7-T14-19, MP-3-07, MP-9.5-C35
**Success Criteria**:
  1. 2 micro-lessons ship (sixty-second-structure, recording-yourself), each verified by a separate verifier
  2. Watch Gym mission: Watch the final 15 minutes of a match and summarise it aloud.
  3. Write or speak: Record a 60-second summary locally.; scout prompt: Mention one player in the summary, with evidence.
  4. Practice: Record in Speak-It Coach, score the structure, re-record once.; assessment: Give a 60-second summary that hits result, 2 reasons and 1 next step. (stakeholder-presentation, player-communication)
  5. New component MP-9.5-C35 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 67: T04.4.2 Pause and predict
**Goal**: The learner can study atom T04.4.2 "Pause and predict" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 66
**Requirements**: ATM-T04.4.2
**Brief rows**: MP-7-T04-11
**Success Criteria**:
  1. 2 micro-lessons ship (pause-and-predict, prediction-run), each verified by a separate verifier
  2. Watch Gym mission: Predict the next pass at four paused PL moments; an in-session run counter shows correct predictions in a row and is never stored (ADR pending).
  3. Write or speak: Explain in one sentence what cue led to your best prediction.; scout prompt: Which player cues (body shape, scanning) helped you predict the pass?
  4. Practice: Make eight predictions in one block and review the misses.; assessment: Predict outcomes at three unseen pauses and name the cue used. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 68: T04.5.1 A full half in blocks
**Goal**: The learner can study atom T04.5.1 "A full half in blocks" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 67
**Requirements**: ATM-T04.5.1
**Brief rows**: MP-7-T04-04, MP-6.2-D14b-02, MP-8-R-20
**Success Criteria**:
  1. 2 micro-lessons ship (three-blocks, half-time-trend), each verified by a separate verifier
  2. Watch Gym mission: Level 4 (opt-in): a PL first half in blocks 0-15, 15-30, 30-45 with a new focus each.
  3. Write or speak: Say in 60 seconds the half-time trend: what worked and what did not.; scout prompt: Which player changed his behaviour between blocks?
  4. Practice: Choose the three block focuses before kick-off.; assessment: Name one finding per block and one half-time change you would make. (live-match-analysis, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 69: T04.6.1 The full 90 and debrief
**Goal**: The learner can study atom T04.6.1 "The full 90 and debrief" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 68
**Requirements**: ATM-T04.6.1
**Brief rows**: MP-7-T04-05, MP-9.5-C33, MP-3-01, MP-6.2-D14b-05
**Success Criteria**:
  1. 3 micro-lessons ship (live-notes, ninety-minutes, short-debrief), each verified by a separate verifier
  2. Watch Gym mission: Level 5 (opt-in): a full PL match with phase tags in the Live Watch Notebook, then a debrief.
  3. Write or speak: Turn your tags into a five-line debrief.; scout prompt: Which player would you flag for a scout after this 90?
  4. Practice: Tag build-up, press, transition and set-piece moments live.; assessment: Produce a debrief with three findings backed by tagged moments. (live-match-analysis, post-match-review)
  5. New component MP-9.5-C33 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 70: T14.3.2 The three-point half-time talk
**Goal**: The learner can study atom T14.3.2 "The three-point half-time talk" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 69
**Requirements**: ATM-T14.3.2
**Brief rows**: MP-7-T14-14, MP-3-10
**Success Criteria**:
  1. 2 micro-lessons ship (three-points-rule, points-to-actions), each verified by a separate verifier
  2. Watch Gym mission: Pause a match at half-time and choose 3 points.
  3. Write or speak: Speak the 3-point talk in under 90 seconds.; scout prompt: Choose which player each point targets.
  4. Practice: Record the talk and self-score it with the rubric.; assessment: Deliver a 3-point talk where every point is an action. (player-communication, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 71: T04.7.1 Spot it first and clip matching
**Goal**: The learner can study atom T04.7.1 "Spot it first and clip matching" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 70
**Requirements**: ATM-T04.7.1
**Brief rows**: MP-7-T04-12, MP-7-T04-13
**Success Criteria**:
  1. 2 micro-lessons ship (spot-it-first, match-clips-to-concepts), each verified by a separate verifier
  2. Watch Gym mission: Spot the pressing trigger in a PL clip before the reveal.
  3. Write or speak: Explain in one sentence why a clip matches the concept you picked.; scout prompt: Which concept would a scout use to describe the key player in that clip?
  4. Practice: Match six clips to six concepts learned so far.; assessment: Match four new clips to concepts and justify one. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 72: T04.7.2 My eye is improving
**Goal**: The learner can study atom T04.7.2 "My eye is improving" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 71
**Requirements**: ATM-T04.7.2
**Brief rows**: MP-7-T04-14, MP-8-R-10
**Success Criteria**:
  1. 2 micro-lessons ship (eye-history, rewatch-old-clip), each verified by a separate verifier
  2. Watch Gym mission: Rewatch a Level 1 clip from weeks ago and answer it again.
  3. Write or speak: Say in 30 seconds what you see now that you missed then.; scout prompt: Which scouting cue do you now notice without being told?
  4. Practice: Compare your old and new answers on the eye-improving graph.; assessment: Answer three old clips again; the graph shows change, not a score. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 73: T05.1.1 Build-up structures
**Goal**: The learner can study atom T05.1.1 "Build-up structures" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 72
**Requirements**: ATM-T05.1.1
**Brief rows**: MP-7-T05-00, MP-7-T05-01, MP-7-T05-02, MP-7-T05-03, MP-7-T05-04, MP-3-16, MP-6.2-D03-00
**Success Criteria**:
  1. 4 micro-lessons ship (build-up-2-3, build-up-3-2, build-up-3-1, build-up-box), each verified by a separate verifier
  2. Watch Gym mission: Name a PL team's build-up structure from a goal-kick sequence.
  3. Write or speak: Explain in two sentences why a team might switch from 2-3 to 3-2.; scout prompt: Which full-back skills does a 3-2 with an inverted full-back need?
  4. Practice: Arrange players into 2-3, 3-2, 3-1 and box on the board.; assessment: Identify the build-up structure in four diagrams. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 74: T14.4.1 Clips, stills and report graphics
**Goal**: The learner can study atom T14.4.1 "Clips, stills and report graphics" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 73
**Requirements**: ATM-T14.4.1
**Brief rows**: MP-7-T14-20, MP-7-T14-21, MP-7-T14-22
**Success Criteria**:
  1. 3 micro-lessons ship (picking-the-clip, annotating-a-frame, one-page-graphic), each verified by a separate verifier
  2. Watch Gym mission: Find the single frame that shows a team's shape problem.
  3. Write or speak: Write a 1-line caption for an annotated frame.; scout prompt: Annotate a frame showing one player's movement.
  4. Practice: Annotate a still with arrows, zones and labels.; assessment: Choose between 3 stills for a claim and justify the choice. (stakeholder-presentation, video-analysis-tooling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 75: T05.2.1 Progressing the ball
**Goal**: The learner can study atom T05.2.1 "Progressing the ball" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 74
**Requirements**: ATM-T05.2.1
**Brief rows**: MP-7-T05-05
**Success Criteria**:
  1. 2 micro-lessons ship (progression-routes, progressive-actions), each verified by a separate verifier
  2. Watch Gym mission: Count how a PL team moved the ball from defensive to middle third in one clip.
  3. Write or speak: Describe one progression route in two sentences.; scout prompt: What does a centre-back's progressive passing show a scout?
  4. Practice: Draw three progression routes on the board.; assessment: Classify four sequences as through, around or over. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 76: T05.2.2 Overloads and isolation
**Goal**: The learner can study atom T05.2.2 "Overloads and isolation" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 75
**Requirements**: ATM-T05.2.2
**Brief rows**: MP-7-T05-06, MP-7-T05-07, MP-3-25
**Success Criteria**:
  1. 3 micro-lessons ship (overload, isolate, overload-to-isolate), each verified by a separate verifier
  2. Watch Gym mission: Find a PL switch of play that followed an overload.
  3. Write or speak: Explain overload-to-isolate on the board in 60 seconds.; scout prompt: Which winger at your target club thrives when isolated?
  4. Practice: Create an overload and switch to the isolated winger.; assessment: Explain an overload on the tactics board with a PL example. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 77: T05.2.3 The third man
**Goal**: The learner can study atom T05.2.3 "The third man" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 76
**Requirements**: ATM-T05.2.3
**Brief rows**: MP-7-T05-08, MP-3-26
**Success Criteria**:
  1. 2 micro-lessons ship (third-man-idea, third-man-runs), each verified by a separate verifier
  2. Watch Gym mission: Spot the third man in a PL passing sequence.
  3. Write or speak: Explain the third-man concept on the board in 60 seconds.; scout prompt: Which midfielder at your target club often plays as the third man?
  4. Practice: Draw a third-man combination that beats a press.; assessment: Explain the third man visually on the tactics board. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 78: T21.1.1 The scout's eye
**Goal**: The learner can study atom T21.1.1 "The scout's eye" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 77
**Requirements**: ATM-T21.1.1
**Brief rows**: MP-7-T21-00, MP-7-T21-01, MP-3-11, MP-3-12, MP-7-00-07, MP-11-17, MP-6.2-D14-00, MP-6.2-D14-01, MP-6.2-D14-02, MP-6.2-D14-03, MP-6.2-D14-04, MP-6.2-D14-05, MP-6.2-D14-06, MP-6.2-D14-07
**Success Criteria**:
  1. 3 micro-lessons ship (what-is-talent-id, potential-versus-current, scout-question-thread), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for 10 minutes and write three things a scout would note.
  3. Write or speak: Speak 45 seconds on what made one player stand out.; scout prompt: In the last tactical chapter you studied, what would a scout look for?
  4. Practice: Sort 12 observations into current ability and potential signals.; assessment: From a short clip description, separate evidence of current level from potential and justify one. (player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 79: T05.2.4 Rotations
**Goal**: The learner can study atom T05.2.4 "Rotations" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 78
**Requirements**: ATM-T05.2.4
**Brief rows**: MP-7-T05-09
**Success Criteria**:
  1. 2 micro-lessons ship (rotations, rotation-triangles), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL flank and track which players swapped positions.
  3. Write or speak: Explain in two sentences what a rotation does to a marker.; scout prompt: Which players need to be comfortable in more than one position for rotations?
  4. Practice: Rotate a full-back, winger and No 8 on the board.; assessment: Name the rotation shown in two sequences. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 80: T05.3.1 Chance creation and finishing
**Goal**: The learner can study atom T05.3.1 "Chance creation and finishing" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 79
**Requirements**: ATM-T05.3.1
**Brief rows**: MP-7-T05-10, MP-7-T05-11
**Success Criteria**:
  1. 3 micro-lessons ship (chance-types, cutbacks-and-crosses, finishing-patterns), each verified by a separate verifier
  2. Watch Gym mission: Classify the chance type of three PL goals.
  3. Write or speak: Explain in two sentences why cutbacks often produce good chances.; scout prompt: What finishing traits would a scout check for a No 9?
  4. Practice: Sort ten PL chances by type.; assessment: Name the chance type and the finishing pattern in two clips. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 81: T05.4.1 Positional play
**Goal**: The learner can study atom T05.4.1 "Positional play" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 80
**Requirements**: ATM-T05.4.1
**Brief rows**: MP-7-T05-12, MP-3-21
**Success Criteria**:
  1. 2 micro-lessons ship (juego-de-posicion, positional-rules), each verified by a separate verifier
  2. Watch Gym mission: Watch a Guardiola City sequence and name the zones each player occupied.
  3. Write or speak: Explain positional play on the board in 60 seconds.; scout prompt: Which player traits does positional play need in a No 8?
  4. Practice: Set up a positional-play structure on the board.; assessment: Explain positional play visually on the tactics board. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 82: T21.1.2 By position and by age
**Goal**: The learner can study atom T21.1.2 "By position and by age" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 81
**Requirements**: ATM-T21.1.2
**Brief rows**: MP-7-T21-02, MP-7-T21-03
**Success Criteria**:
  1. 2 micro-lessons ship (scouting-by-position, scouting-by-age-group), each verified by a separate verifier
  2. Watch Gym mission: Watch a centre-back and a winger for 10 minutes each and fill a position checklist.
  3. Write or speak: Write a 6-item checklist for one position.; scout prompt: What is the first thing you check in a 17-year-old full-back?
  4. Practice: Match 16 traits to the positions where they matter most.; assessment: Choose the three key traits for a given position and age group and justify one. (player-identification, character-and-fit-assessment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 83: T05.4.2 Relational play
**Goal**: The learner can study atom T05.4.2 "Relational play" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 82
**Requirements**: ATM-T05.4.2
**Brief rows**: MP-7-T05-13, MP-3-22
**Success Criteria**:
  1. 2 micro-lessons ship (relational-play, positional-vs-relational), each verified by a separate verifier
  2. Watch Gym mission: Compare two clips: positional play and a team clustering near the ball.
  3. Write or speak: Explain relational play on the board in 60 seconds.; scout prompt: Which player types thrive in relational play?
  4. Practice: Rebuild one attack as relational play on the board.; assessment: Explain relational play visually and contrast it with positional play. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 84: T30.1.1 Attacking principles
**Goal**: The learner can study atom T30.1.1 "Attacking principles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 83
**Requirements**: ATM-T30.1.1
**Brief rows**: BB-T30-00, BB-T30-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (penetration-and-width, support-and-mobility, improvisation-where-freedom-lives), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of attacking principles on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing attacking principles as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on attacking principles in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of attacking principles and compare to a coach's version.; assessment: Explain in three sentences why attacking principles matters to a sporting director and give one example. (match-reading, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 85: T30.1.2 Defending principles
**Goal**: The learner can study atom T30.1.2 "Defending principles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 84
**Requirements**: ATM-T30.1.2
**Brief rows**: BB-T30-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (delay-and-compactness, balance-and-cover, control-winning-the-ball-back), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of defending principles on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing defending principles as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on defending principles in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of defending principles and compare to a coach's version.; assessment: Explain in three sentences why defending principles matters to a sporting director and give one example. (match-reading, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 86: T21.2.1 On-ball and off-ball
**Goal**: The learner can study atom T21.2.1 "On-ball and off-ball" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 85
**Requirements**: ATM-T21.2.1
**Brief rows**: MP-7-T21-04, MP-7-T21-05, MP-9.5-C36
**Success Criteria**:
  1. 3 micro-lessons ship (tracking-one-player, on-ball-actions, off-ball-actions), each verified by a separate verifier
  2. Watch Gym mission: Use the Player Scout Card to track one midfielder for 15 minutes, on-ball and off-ball.
  3. Write or speak: Write five time-stamped notes on one player's off-ball work.; scout prompt: What did the player do in the 88 minutes without the ball?
  4. Practice: Log every on-ball and off-ball action in a 10-minute block and compare counts.; assessment: From a logged block, judge whether off-ball work changes the grade and why. (player-identification, scouting-reports)
  5. New component MP-9.5-C36 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 87: T30.2.1 Principles, game model, style
**Goal**: The learner can study atom T30.2.1 "Principles, game model, style" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 86
**Requirements**: ATM-T30.2.1
**Brief rows**: BB-T30-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (three-words-three-meanings, sub-principles-inside-a-game-model, a-director-s-checklist-for-a-coach-s-model), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of principles, game model, style on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing principles, game model, style as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on principles, game model, style in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of principles, game model, style and compare to a coach's version.; assessment: Explain in three sentences why principles, game model, style matters to a sporting director and give one example. (match-reading, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 88: T30.3.1 Game state in the data
**Goal**: The learner can study atom T30.3.1 "Game state in the data" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 87
**Requirements**: ATM-T30.3.1
**Brief rows**: BB-T30-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (defining-game-state-fields, why-state-confounds-per-90-stats, splitting-a-match-by-state), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where game state in the data shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing game state in the data, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether game state in the data changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about game state in the data from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why game state in the data matters to a sporting director and give one example. (match-reading, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 89: T30.3.2 How state changes tempo and risk
**Goal**: The learner can study atom T30.3.2 "How state changes tempo and risk" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 88
**Requirements**: ATM-T30.3.2
**Brief rows**: BB-T30-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (tempo-when-leading-and-trailing, shape-changes-by-state, risk-appetite-and-shot-quality), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where how state changes tempo and risk shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing how state changes tempo and risk, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether how state changes tempo and risk changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about how state changes tempo and risk from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why how state changes tempo and risk matters to a sporting director and give one example. (match-reading, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 90: T21.2.2 Decisions, body shape, scanning
**Goal**: The learner can study atom T21.2.2 "Decisions, body shape, scanning" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 89
**Requirements**: ATM-T21.2.2
**Brief rows**: MP-7-T21-06, MP-7-T21-07, MP-7-T21-08
**Success Criteria**:
  1. 3 micro-lessons ship (reading-decisions, body-shape-on-receipt, counting-scans), each verified by a separate verifier
  2. Watch Gym mission: Count one midfielder's scans before each reception for 10 minutes.
  3. Write or speak: Write two sentences on one good and one poor decision, with time stamps.; scout prompt: Does the player know where the pressure is before the ball arrives?
  4. Practice: Tag 10 receptions as open or closed body shape and link each to the next action.; assessment: Judge from a described sequence whether a decision was good given what the player could see. (player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 91: T30.4.1 Substitutions and chasing games
**Goal**: The learner can study atom T30.4.1 "Substitutions and chasing games" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 90
**Requirements**: ATM-T30.4.1
**Brief rows**: BB-T30-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (when-substitutes-actually-come-on, what-substitutions-change, time-wasting-added-time-and-the-laws), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where substitutions and chasing games shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing substitutions and chasing games, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether substitutions and chasing games changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about substitutions and chasing games from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why substitutions and chasing games matters to a sporting director and give one example. (match-reading, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 92: T30.5.1 Does the coach adapt?
**Goal**: The learner can study atom T30.5.1 "Does the coach adapt?" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 91
**Requirements**: ATM-T30.5.1
**Brief rows**: BB-T30-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (build-an-adaptation-scorecard, evidence-from-three-matches, separating-coach-from-players), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where does the coach adapt? would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on does the coach adapt? you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show does the coach adapt? and compare them.
  4. Practice: Practice: map the learner's current skills against does the coach adapt? and pick one gap to close this month.; assessment: Explain in three sentences why does the coach adapt? matters to a sporting director and give one example. (match-reading, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 93: T30.5.2 Tournaments and two-leg ties
**Goal**: The learner can study atom T30.5.2 "Tournaments and two-leg ties" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 92
**Requirements**: ATM-T30.5.2
**Brief rows**: BB-T30-C5-02
**Success Criteria**:
  1. 3 micro-lessons ship (group-stage-versus-knockout-logic, managing-a-first-leg, aggregate-score-and-risk), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of tournaments and two-leg ties on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing tournaments and two-leg ties as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on tournaments and two-leg ties in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of tournaments and two-leg ties and compare to a coach's version.; assessment: Explain in three sentences why tournaments and two-leg ties matters to a sporting director and give one example. (match-reading, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 94: T21.2.3 Mistakes and communication
**Goal**: The learner can study atom T21.2.3 "Mistakes and communication" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 93
**Requirements**: ATM-T21.2.3
**Brief rows**: MP-7-T21-09, MP-7-T21-10
**Success Criteria**:
  1. 2 micro-lessons ship (reaction-to-mistakes, on-pitch-communication), each verified by a separate verifier
  2. Watch Gym mission: Watch for one player's next three actions after each mistake.
  3. Write or speak: Write a 3-line note on how a player responded to a mistake.; scout prompt: Did the player hide or demand the ball after losing it?
  4. Practice: Grade a player's response to three mistakes on a simple 3-point scale.; assessment: Explain how reactions to mistakes should affect a character grade. (character-and-fit-assessment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 95: T06.1.1 Low, mid and high blocks
**Goal**: The learner can study atom T06.1.1 "Low, mid and high blocks" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 94
**Requirements**: ATM-T06.1.1
**Brief rows**: MP-7-T06-00, MP-7-T06-01, MP-7-T06-02, MP-7-T06-03, MP-3-24, MP-6.2-D04-00
**Success Criteria**:
  1. 3 micro-lessons ship (low-block, mid-block, high-block), each verified by a separate verifier
  2. Watch Gym mission: Name the block height of a PL team in three clips.
  3. Write or speak: Explain the three blocks on the board in 60 seconds.; scout prompt: Which centre-back traits suit a high block?
  4. Practice: Move a back four between low, mid and high on the board.; assessment: Explain low, mid and high blocks visually on the tactics board. (match-reading, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 96: T06.1.2 Line height and compactness
**Goal**: The learner can study atom T06.1.2 "Line height and compactness" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 95
**Requirements**: ATM-T06.1.2
**Brief rows**: MP-7-T06-09, MP-7-T06-10
**Success Criteria**:
  1. 2 micro-lessons ship (compactness, line-height), each verified by a separate verifier
  2. Watch Gym mission: Measure the gap between lines in a PL defensive phase.
  3. Write or speak: Explain in two sentences the risk of a high line.; scout prompt: How does a scout judge a defender's recovery pace against a high line?
  4. Practice: Squeeze the lines on the board and watch the space change.; assessment: Judge which of two shapes is more compact and why. (match-reading, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 97: T06.2.1 Pressing schemes
**Goal**: The learner can study atom T06.2.1 "Pressing schemes" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 96
**Requirements**: ATM-T06.2.1
**Brief rows**: MP-7-T06-04, MP-7-T06-05, MP-7-T06-06, MP-3-17
**Success Criteria**:
  1. 3 micro-lessons ship (man-oriented-press, zonal-press, hybrid-press), each verified by a separate verifier
  2. Watch Gym mission: Identify the pressing scheme of a PL team from a goal-kick press.
  3. Write or speak: Explain in two sentences the trade-off of man-oriented pressing.; scout prompt: What fitness and duel traits does a man-oriented press demand?
  4. Practice: Set up all three schemes against the same build-up on the board.; assessment: Name the pressing scheme in three clips. (match-reading, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 98: T21.3.1 Technical and tactical grading
**Goal**: The learner can study atom T21.3.1 "Technical and tactical grading" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 97
**Requirements**: ATM-T21.3.1
**Brief rows**: MP-7-T21-11, MP-7-T21-12
**Success Criteria**:
  1. 2 micro-lessons ship (technical-assessment, tactical-assessment), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for a half and give a technical and a tactical grade with two clips each.
  3. Write or speak: Write one paragraph separating technique from tactical understanding.; scout prompt: Is the poor pass a technique problem or a decision problem?
  4. Practice: Grade 8 described actions as technical or tactical strengths or weaknesses.; assessment: Assign technical and tactical grades from evidence and justify the gap between them. (player-identification, scouting-reports)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 99: T06.3.1 Pressing triggers
**Goal**: The learner can study atom T06.3.1 "Pressing triggers" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 98
**Requirements**: ATM-T06.3.1
**Brief rows**: MP-7-T06-08, MP-9.5-C05
**Success Criteria**:
  1. 2 micro-lessons ship (triggers, trigger-trainer), each verified by a separate verifier
  2. Watch Gym mission: Tap the trigger moment and the first presser in a PL clip.
  3. Write or speak: Explain one pressing trigger in two sentences.; scout prompt: Which forward reads triggers best at your target club?
  4. Practice: Play five Pressing Trigger Trainer sequences.; assessment: Tap the correct trigger and presser in three unseen sequences. (match-reading, opposition-analysis)
  5. New component MP-9.5-C05 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 100: T06.3.2 Pressing traps
**Goal**: The learner can study atom T06.3.2 "Pressing traps" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 99
**Requirements**: ATM-T06.3.2
**Brief rows**: MP-7-T06-07
**Success Criteria**:
  1. 2 micro-lessons ship (pressing-traps, touchline-trap), each verified by a separate verifier
  2. Watch Gym mission: Find a PL press that steered the ball to the touchline.
  3. Write or speak: Explain a pressing trap on the board in 60 seconds.; scout prompt: Which midfielder in a trap must jump at the right moment?
  4. Practice: Design a trap that leaves one pass open on purpose.; assessment: Explain where a trap was set and how it closed. (match-reading, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 101: T06.4.1 Defending the box
**Goal**: The learner can study atom T06.4.1 "Defending the box" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 100
**Requirements**: ATM-T06.4.1
**Brief rows**: MP-7-T06-11
**Success Criteria**:
  1. 2 micro-lessons ship (box-defending, box-roles), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL cross and name who was marking the scorer.
  3. Write or speak: Explain in two sentences why cutbacks are hard to defend.; scout prompt: Which centre-back traits matter most in box defending?
  4. Practice: Place defenders to cover near post, far post and cutback zone.; assessment: Spot the box-defending error in two goals conceded. (match-reading, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 102: T21.3.2 Physical and character
**Goal**: The learner can study atom T21.3.2 "Physical and character" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 101
**Requirements**: ATM-T21.3.2
**Brief rows**: MP-7-T21-13, MP-7-T21-14
**Success Criteria**:
  1. 3 micro-lessons ship (physical-assessment, character-assessment, references-and-background), each verified by a separate verifier
  2. Watch Gym mission: Watch a player's sprints and recoveries for 15 minutes and rate repeat-effort ability.
  3. Write or speak: Speak 45 seconds on the evidence for a player's mentality.; scout prompt: What would you ask a former coach about this player?
  4. Practice: Draft five reference questions that test character without leading the answer.; assessment: Decide what evidence is enough to rate character and name one bias to avoid. (character-and-fit-assessment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 103: T07.1.1 Counter-pressing
**Goal**: The learner can study atom T07.1.1 "Counter-pressing" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 102
**Requirements**: ATM-T07.1.1
**Brief rows**: MP-7-T07-00, MP-7-T07-01, MP-3-23, MP-6.2-D05-00
**Success Criteria**:
  1. 2 micro-lessons ship (counter-press-idea, gegenpressing), each verified by a separate verifier
  2. Watch Gym mission: Count seconds from loss to regain in a Klopp-era Liverpool clip.
  3. Write or speak: Explain gegenpressing on the board in 60 seconds.; scout prompt: Which traits make a good counter-presser?
  4. Practice: Set the nearest three players to counter-press on the board.; assessment: Explain gegenpressing visually on the tactics board. (match-reading, playing-style-definition)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 104: T07.2.1 Rest-defence
**Goal**: The learner can study atom T07.2.1 "Rest-defence" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 103
**Requirements**: ATM-T07.2.1
**Brief rows**: MP-7-T07-02, MP-3-18
**Success Criteria**:
  1. 2 micro-lessons ship (rest-defence, rest-defence-shapes), each verified by a separate verifier
  2. Watch Gym mission: Freeze a PL attack and count the players in rest-defence.
  3. Write or speak: Explain in two sentences how rest-defence stops counters.; scout prompt: Which centre-back traits matter in rest-defence?
  4. Practice: Place a rest-defence behind an attacking shape on the board.; assessment: Identify the rest-defence shape in three frames. (match-reading, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 105: T07.3.1 Counter-attacks
**Goal**: The learner can study atom T07.3.1 "Counter-attacks" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 104
**Requirements**: ATM-T07.3.1
**Brief rows**: MP-7-T07-03, MP-3-19
**Success Criteria**:
  1. 2 micro-lessons ship (counter-attacks, counter-routes), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL counter and name the first pass after the regain.
  3. Write or speak: Describe one counter in two sentences: regain, first pass, finish.; scout prompt: Which forward makes the first forward run on counters?
  4. Practice: Draw the fastest route from a regain to goal on the board.; assessment: Identify transition behaviour (counter, hold, press) in three clips. (match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 106: T21.4.1 Live versus video
**Goal**: The learner can study atom T21.4.1 "Live versus video" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 105
**Requirements**: ATM-T21.4.1
**Brief rows**: MP-7-T21-15
**Success Criteria**:
  1. 2 micro-lessons ship (what-live-shows, what-video-shows), each verified by a separate verifier
  2. Watch Gym mission: Watch the same player on broadcast and on a wide view (if available) and list what each hides.
  3. Write or speak: Write a 4-line rule for when to send a scout live.; scout prompt: What will you look for in the warm-up that the broadcast never shows?
  4. Practice: Sort 12 traits into best judged live, on video or both.; assessment: Choose live or video for a described target and justify with what each reveals. (player-identification, scouting-network-management)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 107: T07.4.1 Measuring transitions
**Goal**: The learner can study atom T07.4.1 "Measuring transitions" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 106
**Requirements**: ATM-T07.4.1
**Brief rows**: MP-7-T07-04
**Success Criteria**:
  1. 3 micro-lessons ship (counter-press-metrics, rest-defence-metrics, counter-metrics), each verified by a separate verifier
  2. Watch Gym mission: Count counter-press regains in a PL half, then compare with the data.
  3. Write or speak: Explain in two sentences why a transition metric can mislead.; scout prompt: Which transition number would you check before signing a winger?
  4. Practice: Compute regains within 5 seconds from an open event sample.; assessment: Choose the right metric for three transition questions. (match-reading, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 108: T08.1.1 Corners
**Goal**: The learner can study atom T08.1.1 "Corners" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 107
**Requirements**: ATM-T08.1.1
**Brief rows**: MP-7-T08-00, MP-7-T08-01, MP-6.2-D06-00
**Success Criteria**:
  1. 2 micro-lessons ship (corner-types, corner-runs), each verified by a separate verifier
  2. Watch Gym mission: Name the delivery type and target zone of three PL corners.
  3. Write or speak: Explain one corner routine in two sentences.; scout prompt: What does a scout look for in a corner taker?
  4. Practice: Draw runs and a screen for an inswinging corner.; assessment: Identify delivery and routine in two corners. (set-piece-design, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 109: T08.1.2 Free kicks and throw-ins
**Goal**: The learner can study atom T08.1.2 "Free kicks and throw-ins" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 108
**Requirements**: ATM-T08.1.2
**Brief rows**: MP-7-T08-02, MP-7-T08-03
**Success Criteria**:
  1. 3 micro-lessons ship (direct-free-kicks, wide-free-kicks, throw-ins), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL long throw and name the target zone.
  3. Write or speak: Explain in two sentences why throw-ins are now coached.; scout prompt: Which traits make a long-throw specialist worth scouting?
  4. Practice: Build a wall and a free-kick routine on the board.; assessment: Name the routine and its target for two restarts. (set-piece-design, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 110: T21.6.1 Grading scales
**Goal**: The learner can study atom T21.6.1 "Grading scales" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 109
**Requirements**: ATM-T21.6.1
**Brief rows**: MP-7-T21-18
**Success Criteria**:
  1. 2 micro-lessons ship (grading-scale-types, calibrating-grades), each verified by a separate verifier
  2. Watch Gym mission: Grade three players from one match on the same scale and compare to a peer grade.
  3. Write or speak: Write the definition of each grade on your chosen scale in one line.; scout prompt: What separates a "monitor" from a "sign" for this club?
  4. Practice: Calibrate: grade 6 described players, then compare with a model grade set.; assessment: Apply a grading scale consistently to three profiles and justify the borderline one. (scouting-reports)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 111: T08.2.1 Set-piece marking systems
**Goal**: The learner can study atom T08.2.1 "Set-piece marking systems" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 110
**Requirements**: ATM-T08.2.1
**Brief rows**: MP-7-T08-04
**Success Criteria**:
  1. 3 micro-lessons ship (zonal-marking, man-marking, mixed-marking), each verified by a separate verifier
  2. Watch Gym mission: Identify the marking system defending a PL corner.
  3. Write or speak: Explain in two sentences the weakness of pure zonal marking.; scout prompt: Which defender is the key aerial player in the zonal line?
  4. Practice: Set zonal, man and mixed marking against one routine.; assessment: Name the marking system in three corners. (set-piece-design, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 112: T08.3.1 Designing a routine
**Goal**: The learner can study atom T08.3.1 "Designing a routine" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 111
**Requirements**: ATM-T08.3.1
**Brief rows**: MP-7-T08-05, MP-3-20
**Success Criteria**:
  1. 2 micro-lessons ship (routine-design, reading-routines), each verified by a separate verifier
  2. Watch Gym mission: Watch two PL corners by one team and name the repeated routine.
  3. Write or speak: Present your routine in 60 seconds: target, runs, block.; scout prompt: Which player traits does your routine depend on?
  4. Practice: Design a corner routine on the board against zonal marking.; assessment: Identify a team's set-piece routine from three clips. (set-piece-design, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 113: T08.3.2 Set-piece data
**Goal**: The learner can study atom T08.3.2 "Set-piece data" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 112
**Requirements**: ATM-T08.3.2
**Brief rows**: MP-7-T08-06
**Success Criteria**:
  1. 2 micro-lessons ship (set-piece-events, set-piece-xg), each verified by a separate verifier
  2. Watch Gym mission: Compare a PL corner clip with its event-data record.
  3. Write or speak: Explain in two sentences what set-piece xG tells a coach.; scout prompt: Which set-piece numbers matter when scouting a centre-back?
  4. Practice: Filter corners from an open event sample and plot their ends.; assessment: Read a set-piece shot map and state one finding. (set-piece-design, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 114: T21.6.2 Writing the scouting report
**Goal**: The learner can study atom T21.6.2 "Writing the scouting report" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 113
**Requirements**: ATM-T21.6.2
**Brief rows**: MP-7-T21-19, MP-3-13, MP-9.5-C19
**Success Criteria**:
  1. 3 micro-lessons ship (report-structure, evidence-and-recommendation, report-model-answer), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for a half and collect the clips for a report.
  3. Write or speak: Write a one-page scouting report with a grade and a recommendation.; scout prompt: What is your one-line verdict, and what would change it?
  4. Practice: Build a report in the Scouting Report Builder combining data, video notes and character.; assessment: Score a sample report against the rubric and fix its two weakest lines. (scouting-reports, stakeholder-presentation)
  5. New component MP-9.5-C19 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 115: T08.4.1 The set-piece coach
**Goal**: The learner can study atom T08.4.1 "The set-piece coach" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 114
**Requirements**: ATM-T08.4.1
**Brief rows**: MP-7-T08-07, MP-7.1-13
**Success Criteria**:
  1. 2 micro-lessons ship (set-piece-coach, set-piece-week), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL team's set pieces and guess which were rehearsed.
  3. Write or speak: Write a two-line job summary of a set-piece coach.; scout prompt: What would a set-piece coach ask the recruitment team for?
  4. Practice: Plan a 20-minute set-piece slot in a training week.; assessment: Name the set-piece coach's main outputs and who uses them. (set-piece-design, training-session-design)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 116: T09.1.1 Position versus role
**Goal**: The learner can study atom T09.1.1 "Position versus role" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 115
**Requirements**: ATM-T09.1.1
**Brief rows**: MP-7-T09-00, MP-7-T09-01, MP-7-T09-02, MP-6.2-D07-00
**Success Criteria**:
  1. 2 micro-lessons ship (position-vs-role, role-catalogue), each verified by a separate verifier
  2. Watch Gym mission: Watch two PL full-backs and name their different roles.
  3. Write or speak: Explain in two sentences why "right-back" is not enough for recruitment.; scout prompt: A coach asks for a full-back: what role questions do you ask?
  4. Practice: Sort ten role names under their positions.; assessment: Match five roles to their main on-pitch jobs. (player-identification, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 117: T09.2.1 Defensive roles
**Goal**: The learner can study atom T09.2.1 "Defensive roles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 116
**Requirements**: ATM-T09.2.1
**Brief rows**: MP-7-T09-03, MP-7-T09-07, MP-7-T09-08
**Success Criteria**:
  1. 3 micro-lessons ship (sweeper-keeper, ball-playing-centre-back, inverted-full-back), each verified by a separate verifier
  2. Watch Gym mission: Follow a PL inverted full-back in build-up and mark where he ends.
  3. Write or speak: Explain one defensive role in 60 seconds with a PL player.; scout prompt: Which traits separate a ball-playing centre-back from a stopper?
  4. Practice: Move a full-back inside on the board and see the new shape.; assessment: Identify three defensive roles from movement diagrams. (player-identification, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 118: T21.7.1 Diary, trips and match selection
**Goal**: The learner can study atom T21.7.1 "Diary, trips and match selection" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 117
**Requirements**: ATM-T21.7.1
**Brief rows**: MP-7-T21-20, MP-7-T21-21, MP-7-T21-22
**Success Criteria**:
  1. 3 micro-lessons ship (scouting-diary, choosing-the-match, planning-a-trip), each verified by a separate verifier
  2. Watch Gym mission: Pick a weekend fixture list and choose the match that tests your target hardest.
  3. Write or speak: Write a scouting trip plan for two days and three matches.; scout prompt: Which opponent would expose this winger's weakness?
  4. Practice: Build a 4-week diary for two targets with match choices and reasons.; assessment: Choose matches for a target given fixtures and explain what each will test. (scouting-network-management, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 119: T09.3.1 Midfield roles
**Goal**: The learner can study atom T09.3.1 "Midfield roles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 118
**Requirements**: ATM-T09.3.1
**Brief rows**: MP-7-T09-05, MP-7-T09-06
**Success Criteria**:
  1. 3 micro-lessons ship (regista, mezzala, anchor-and-ten), each verified by a separate verifier
  2. Watch Gym mission: Track a PL deep playmaker and count his switches of play.
  3. Write or speak: Explain the regista and the mezzala in 60 seconds.; scout prompt: What would a scout watch to tell a mezzala from a box-to-box No 8?
  4. Practice: Place a regista and two mezzalas on the board.; assessment: Identify midfield roles from three heatmaps. (player-identification, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 120: T09.4.1 Attacking roles
**Goal**: The learner can study atom T09.4.1 "Attacking roles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 119
**Requirements**: ATM-T09.4.1
**Brief rows**: MP-7-T09-04
**Success Criteria**:
  1. 3 micro-lessons ship (false-nine, wide-forwards, target-nine), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL false 9 drop and name who ran into the space.
  3. Write or speak: Explain the false 9 on the board in 60 seconds.; scout prompt: Which traits does a pressing 9 need that a target 9 may not?
  4. Practice: Drop a 9 on the board and move a winger into his space.; assessment: Identify three attacking roles from movement diagrams. (player-identification, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 121: T09.5.1 Role signatures in data
**Goal**: The learner can study atom T09.5.1 "Role signatures in data" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 120
**Requirements**: ATM-T09.5.1
**Brief rows**: MP-7-T09-09, MP-9.5-C13
**Success Criteria**:
  1. 2 micro-lessons ship (role-heatmaps, find-similar-players), each verified by a separate verifier
  2. Watch Gym mission: Compare a PL player's clip with his action heatmap.
  3. Write or speak: Explain in two sentences what a role signature shows and hides.; scout prompt: Use "find similar players" to suggest one replacement and one caveat.
  4. Practice: Match four heatmaps to their roles in the Role Signature Explorer.; assessment: Identify a role from its action signature and justify it. (player-identification, data-led-target-ranking)
  5. New component MP-9.5-C13 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 122: T21.7.2 Ethics and conduct
**Goal**: The learner can study atom T21.7.2 "Ethics and conduct" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 121
**Requirements**: ATM-T21.7.2
**Brief rows**: MP-7-T21-23
**Success Criteria**:
  1. 2 micro-lessons ship (scout-conduct, safeguarding-and-approaches), each verified by a separate verifier
  2. Watch Gym mission: Watch a youth fixture clip and list what a scout must not do around it.
  3. Write or speak: Write a 5-rule code of conduct for your scouting.; scout prompt: Is it ever acceptable to approach a player at this match?
  4. Practice: Judge 8 scenarios as acceptable, grey or unacceptable.; assessment: Decide the right action in a described ethical dilemma and cite the relevant rule. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 123: T36.1.1 International windows
**Goal**: The learner can study atom T36.1.1 "International windows" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 122
**Requirements**: ATM-T36.1.1
**Brief rows**: BB-T36-00, BB-T36-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-match-calendar, release-rules, injury-and-travel-risks), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where international windows decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of international windows for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where international windows affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on international windows as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why international windows matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 124: T36.1.2 Congestion and player unions
**Goal**: The learner can study atom T36.1.2 "Congestion and player unions" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 123
**Requirements**: ATM-T36.1.2
**Brief rows**: BB-T36-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (what-unions-argue, league-and-fifa-positions, what-the-data-shows-contested), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where congestion and player unions shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on congestion and player unions as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how congestion and player unions appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on congestion and player unions, then explain the top pick.; assessment: Explain in three sentences why congestion and player unions matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 125: T36.2.1 Champions League format
**Goal**: The learner can study atom T36.2.1 "Champions League format" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 124
**Requirements**: ATM-T36.2.1
**Brief rows**: BB-T36-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (league-phase-explained, seeding-and-playoff, revenue-and-rest-implications), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where champions league format decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of champions league format for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where champions league format affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on champions league format as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why champions league format matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 126: T28.1.1 A week in each role
**Goal**: The learner can study atom T28.1.1 "A week in each role" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 125
**Requirements**: ATM-T28.1.1
**Brief rows**: MP-7.1-20
**Success Criteria**:
  1. 2 micro-lessons ship (week-in-season, week-in-a-window), each verified by a separate verifier
  2. Watch Gym mission: Watch a matchday and mark what each role was doing that hour.
  3. Write or speak: Write a week-in-the-life for one role in season.; scout prompt: Where does the scout's week touch the coach's week?
  4. Practice: Fill an animated weekly timeline for two roles and compare overlaps.; assessment: Place tasks on a role's weekly timeline for season and window weeks. (department-leadership, football-department-design)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 127: T36.2.2 Europa, Conference, coefficients
**Goal**: The learner can study atom T36.2.2 "Europa, Conference, coefficients" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 126
**Requirements**: ATM-T36.2.2
**Brief rows**: BB-T36-C2-02
**Success Criteria**:
  1. 3 micro-lessons ship (competition-tiers, coefficient-and-access-lists, what-it-means-for-a-mid-table-club), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where europa, conference, coefficients decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of europa, conference, coefficients for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where europa, conference, coefficients affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on europa, conference, coefficients as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why europa, conference, coefficients matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 128: T36.3.1 Club World Cup
**Goal**: The learner can study atom T36.3.1 "Club World Cup" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 127
**Requirements**: ATM-T36.3.1
**Brief rows**: BB-T36-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (format, qualification, calendar-cost), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where club world cup decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of club world cup for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where club world cup affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on club world cup as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why club world cup matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 129: T36.3.2 World Cup 2026 format
**Goal**: The learner can study atom T36.3.2 "World Cup 2026 format" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 128
**Requirements**: ATM-T36.3.2
**Brief rows**: BB-T36-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (groups-and-knockouts, match-count-and-rest, club-impact), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where world cup 2026 format decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of world cup 2026 format for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where world cup 2026 format affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on world cup 2026 format as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why world cup 2026 format matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 130: T28.1.4 Career entry points
**Goal**: The learner can study atom T28.1.4 "Career entry points" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 129
**Requirements**: ATM-T28.1.4
**Brief rows**: MP-7.1-28
**Success Criteria**:
  1. 2 micro-lessons ship (how-people-get-in, qualifications-and-network), each verified by a separate verifier
  2. Watch Gym mission: Watch a staff interview video and note the speaker's career path.
  3. Write or speak: Write a 12-month entry plan for one role.; scout prompt: Which public portfolio piece would get a scout noticed?
  4. Practice: Map three real career paths into one role from public interviews.; assessment: Build an entry plan naming one qualification and one network step. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 131: T36.4.1 Promotion, cups, parachutes
**Goal**: The learner can study atom T36.4.1 "Promotion, cups, parachutes" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 130
**Requirements**: ATM-T36.4.1
**Brief rows**: BB-T36-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (pyramid-movement, cup-roles, parachute-payments), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of promotion, cups, parachutes.
  3. Write or speak: Write a one-paragraph note to a board member explaining promotion, cups, parachutes and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what promotion, cups, parachutes would change in how you judge it.
  4. Practice: Practice: fill a worked table for promotion, cups, parachutes using a made-up club with round numbers.; assessment: Explain in three sentences why promotion, cups, parachutes matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 132: T36.4.2 Saudi calendar and AFC
**Goal**: The learner can study atom T36.4.2 "Saudi calendar and AFC" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 131
**Requirements**: ATM-T36.4.2
**Brief rows**: BB-T36-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (season-structure, afc-champions-league-elite-dates, climate-and-scheduling), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where saudi calendar and afc decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of saudi calendar and afc for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where saudi calendar and afc affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on saudi calendar and afc as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why saudi calendar and afc matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 133: T36.5.1 Revenue by competition
**Goal**: The learner can study atom T36.5.1 "Revenue by competition" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 132
**Requirements**: ATM-T36.5.1
**Brief rows**: BB-T36-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (pl-distribution-in-outline, uefa-prize-money, cup-income), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of revenue by competition.
  3. Write or speak: Write a one-paragraph note to a board member explaining revenue by competition and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what revenue by competition would change in how you judge it.
  4. Practice: Practice: fill a worked table for revenue by competition using a made-up club with round numbers.; assessment: Explain in three sentences why revenue by competition matters to a sporting director and give one example. (seasonal-planning, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 134: T37.1.1 From the ban to the boom
**Goal**: The learner can study atom T37.1.1 "From the ban to the boom" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 133
**Requirements**: ATM-T37.1.1
**Brief rows**: BB-T37-00, BB-T37-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-ban-and-its-end, early-leagues, growth-since-2010), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what from the ban to the boom changed about the game.
  3. Write or speak: Write a five-line timeline of from the ban to the boom with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to from the ban to the boom.
  4. Practice: Practice: put six events about from the ban to the boom on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why from the ban to the boom matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 135: T37.1.2 Leagues: WSL, NWSL, Liga F, Saudi
**Goal**: The learner can study atom T37.1.2 "Leagues: WSL, NWSL, Liga F, Saudi" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 134
**Requirements**: ATM-T37.1.2
**Brief rows**: BB-T37-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (league-structures, ownership-and-funding, saudi-women-s-premier-league-today), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where leagues: wsl, nwsl, liga f, saudi decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of leagues: wsl, nwsl, liga f, saudi for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where leagues: wsl, nwsl, liga f, saudi affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on leagues: wsl, nwsl, liga f, saudi as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why leagues: wsl, nwsl, liga f, saudi matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 136: T37.2.1 Contracts and standards
**Goal**: The learner can study atom T37.2.1 "Contracts and standards" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 135
**Requirements**: ATM-T37.2.1
**Brief rows**: BB-T37-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (minimum-contract-standards, maternity-and-welfare-rules, fifa-regulation-on-women-s-contracts), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where contracts and standards decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of contracts and standards for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where contracts and standards affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on contracts and standards as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why contracts and standards matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 137: T37.2.2 Women's football economics
**Goal**: The learner can study atom T37.2.2 "Women's football economics" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 136
**Requirements**: ATM-T37.2.2
**Brief rows**: BB-T37-C2-02
**Success Criteria**:
  1. 3 micro-lessons ship (revenue-lines, pay-structures, growth-levers), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of women's football economics.
  3. Write or speak: Write a one-paragraph note to a board member explaining women's football economics and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what women's football economics would change in how you judge it.
  4. Practice: Practice: fill a worked table for women's football economics using a made-up club with round numbers.; assessment: Explain in three sentences why women's football economics matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 138: T37.3.1 ACL risk and cycle-aware training
**Goal**: The learner can study atom T37.3.1 "ACL risk and cycle-aware training" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 137
**Requirements**: ATM-T37.3.1
**Brief rows**: BB-T37-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (acl-risk-differences, what-cycle-tracking-can-and-cannot-do, prevention-programmes), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where acl risk and cycle-aware training shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing acl risk and cycle-aware training, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether acl risk and cycle-aware training changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about acl risk and cycle-aware training from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why acl risk and cycle-aware training matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 139: T37.3.2 Youth pathway differences
**Goal**: The learner can study atom T37.3.2 "Youth pathway differences" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 138
**Requirements**: ATM-T37.3.2
**Brief rows**: BB-T37-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (entry-and-academy-structure, dual-pathways-and-education, late-specialisation), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where youth pathway differences would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on youth pathway differences you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show youth pathway differences and compare them.
  4. Practice: Practice: map the learner's current skills against youth pathway differences and pick one gap to close this month.; assessment: Explain in three sentences why youth pathway differences matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 140: T37.4.1 UEFA Women's Champions League
**Goal**: The learner can study atom T37.4.1 "UEFA Women's Champions League" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 139
**Requirements**: ATM-T37.4.1
**Brief rows**: BB-T37-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (format, access, money-and-prize), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where uefa women's champions league decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of uefa women's champions league for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where uefa women's champions league affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on uefa women's champions league as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why uefa women's champions league matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 141: T37.4.2 Women's World Cup
**Goal**: The learner can study atom T37.4.2 "Women's World Cup" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 140
**Requirements**: ATM-T37.4.2
**Brief rows**: BB-T37-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (format-and-growth, what-2023-showed, next-host-and-format), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where women's world cup decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of women's world cup for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where women's world cup affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on women's world cup as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why women's world cup matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 142: T37.5.1 Joint club strategy
**Goal**: The learner can study atom T37.5.1 "Joint club strategy" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 141
**Requirements**: ATM-T37.5.1
**Brief rows**: BB-T37-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (shared-or-separate, brand-and-revenue, data-and-staff-sharing), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where joint club strategy would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on joint club strategy you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show joint club strategy and compare them.
  4. Practice: Practice: map the learner's current skills against joint club strategy and pick one gap to close this month.; assessment: Explain in three sentences why joint club strategy matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 143: T37.5.2 Women's coaching and director pathways
**Goal**: The learner can study atom T37.5.2 "Women's coaching and director pathways" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 142
**Requirements**: ATM-T37.5.2
**Brief rows**: BB-T37-C5-02
**Success Criteria**:
  1. 3 micro-lessons ship (licence-routes, barriers-and-programmes, director-roles), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where women's coaching and director pathways would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on women's coaching and director pathways you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show women's coaching and director pathways and compare them.
  4. Practice: Practice: map the learner's current skills against women's coaching and director pathways and pick one gap to close this month.; assessment: Explain in three sentences why women's coaching and director pathways matters to a sporting director and give one example. (sporting-strategy, new:womens-football-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 144: T46.1.1 The Football League era
**Goal**: The learner can study atom T46.1.1 "The Football League era" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 143
**Requirements**: ATM-T46.1.1
**Brief rows**: BB-T46-00, BB-T46-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (pre-1992-structure, taylor-report, stadium-change), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what the football league era changed about the game.
  3. Write or speak: Write a five-line timeline of the football league era with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to the football league era.
  4. Practice: Practice: put six events about the football league era on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why the football league era matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 145: T46.1.2 Hillsborough and all-seater
**Goal**: The learner can study atom T46.1.2 "Hillsborough and all-seater" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 144
**Requirements**: ATM-T46.1.2
**Brief rows**: BB-T46-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (what-happened-and-what-was-found, safety-reform, cultural-change), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what hillsborough and all-seater changed about the game.
  3. Write or speak: Write a five-line timeline of hillsborough and all-seater with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to hillsborough and all-seater.
  4. Practice: Practice: put six events about hillsborough and all-seater on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why hillsborough and all-seater matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 146: T46.2.1 The 1992 breakaway and Sky
**Goal**: The learner can study atom T46.2.1 "The 1992 breakaway and Sky" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 145
**Requirements**: ATM-T46.2.1
**Brief rows**: BB-T46-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (why-the-clubs-left, the-first-sky-deal, what-changed-financially), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what the 1992 breakaway and sky changed about the game.
  3. Write or speak: Write a five-line timeline of the 1992 breakaway and sky with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to the 1992 breakaway and sky.
  4. Practice: Practice: put six events about the 1992 breakaway and sky on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why the 1992 breakaway and sky matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 147: T46.2.2 Early TV money and foreign players
**Goal**: The learner can study atom T46.2.2 "Early TV money and foreign players" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 146
**Requirements**: ATM-T46.2.2
**Brief rows**: BB-T46-C2-02
**Success Criteria**:
  1. 3 micro-lessons ship (tv-money-growth, first-wave-of-imports, effect-on-the-product), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what early tv money and foreign players changed about the game.
  3. Write or speak: Write a five-line timeline of early tv money and foreign players with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to early tv money and foreign players.
  4. Practice: Practice: put six events about early tv money and foreign players on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why early tv money and foreign players matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 148: T46.3.1 Bosman and its effects
**Goal**: The learner can study atom T46.3.1 "Bosman and its effects" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 147
**Requirements**: ATM-T46.3.1
**Brief rows**: BB-T46-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-ruling, free-movement-and-out-of-contract, wage-and-transfer-effects), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what bosman and its effects changed about the game.
  3. Write or speak: Write a five-line timeline of bosman and its effects with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to bosman and its effects.
  4. Practice: Practice: put six events about bosman and its effects on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why bosman and its effects matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 149: T46.3.2 Foreign ownership waves
**Goal**: The learner can study atom T46.3.2 "Foreign ownership waves" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 148
**Requirements**: ATM-T46.3.2
**Brief rows**: BB-T46-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (first-wave, billionaire-wave, sovereign-wave), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what foreign ownership waves changed about the game.
  3. Write or speak: Write a five-line timeline of foreign ownership waves with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to foreign ownership waves.
  4. Practice: Practice: put six events about foreign ownership waves on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why foreign ownership waves matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 150: T46.4.1 FFP, PSR and big money
**Goal**: The learner can study atom T46.4.1 "FFP, PSR and big money" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 149
**Requirements**: ATM-T46.4.1
**Brief rows**: BB-T46-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (abramovich-arrives, ffp-and-psr, why-rules-were-rewritten), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what ffp, psr and big money changed about the game.
  3. Write or speak: Write a five-line timeline of ffp, psr and big money with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to ffp, psr and big money.
  4. Practice: Practice: put six events about ffp, psr and big money on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why ffp, psr and big money matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 151: T46.4.2 COVID, Super League, regulation
**Goal**: The learner can study atom T46.4.2 "COVID, Super League, regulation" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 150
**Requirements**: ATM-T46.4.2
**Brief rows**: BB-T46-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (covid-shock, super-league, regulator), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what covid, super league, regulation changed about the game.
  3. Write or speak: Write a five-line timeline of covid, super league, regulation with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to covid, super league, regulation.
  4. Practice: Practice: put six events about covid, super league, regulation on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why covid, super league, regulation matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 152: T46.5.1 Champions and their models
**Goal**: The learner can study atom T46.5.1 "Champions and their models" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 151
**Requirements**: ATM-T46.5.1
**Brief rows**: BB-T46-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (ferguson-and-wenger-era, chelsea-and-city, klopp-and-the-data-era), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what champions and their models changed about the game.
  3. Write or speak: Write a five-line timeline of champions and their models with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to champions and their models.
  4. Practice: Practice: put six events about champions and their models on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why champions and their models matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 153: T46.5.2 PL and Saudi money
**Goal**: The learner can study atom T46.5.2 "PL and Saudi money" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 152
**Requirements**: ATM-T46.5.2
**Brief rows**: BB-T46-C5-02
**Success Criteria**:
  1. 3 micro-lessons ship (newcastle-takeover, saudi-pro-league-signings, effect-on-pl-recruitment), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what pl and saudi money changed about the game.
  3. Write or speak: Write a five-line timeline of pl and saudi money with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to pl and saudi money.
  4. Practice: Practice: put six events about pl and saudi money on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why pl and saudi money matters to a sporting director and give one example. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 154: T10.1.1 Building a game model
**Goal**: The learner can study atom T10.1.1 "Building a game model" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 153
**Requirements**: ATM-T10.1.1
**Brief rows**: MP-7-T10-00, MP-7-T10-01, MP-3-27, MP-6.2-D08-00, MP-6.2-D08-01, MP-6.3-T-04, MP-6.3-B-07
**Success Criteria**:
  1. 3 micro-lessons ship (game-model, principles, pl-game-model), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL team and write its three main principles in possession.
  3. Write or speak: Present a one-page game model in 90 seconds.; scout prompt: Which player profile does your game model need at No 6?
  4. Practice: Fill a game-model template for each of the four phases.; assessment: Write principles for each phase of a chosen game model. (playing-style-definition, game-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 155: T10.2.1 Tactical periodization
**Goal**: The learner can study atom T10.2.1 "Tactical periodization" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 154
**Requirements**: ATM-T10.2.1
**Brief rows**: MP-7-T10-02
**Success Criteria**:
  1. 2 micro-lessons ship (tactical-periodization, morphocycle), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL team and link one pattern to what it may train midweek.
  3. Write or speak: Explain tactical periodization in 60 seconds.; scout prompt: How does a coach's periodization affect which players fit?
  4. Practice: Lay out a one-game week with tactical themes per day.; assessment: Place training themes on a morphocycle and justify one day. (training-session-design, seasonal-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 156: T10.2.2 Constraints-led approach
**Goal**: The learner can study atom T10.2.2 "Constraints-led approach" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 155
**Requirements**: ATM-T10.2.2
**Brief rows**: MP-7-T10-03
**Success Criteria**:
  1. 2 micro-lessons ship (constraints-led, ecological-dynamics), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL rondo clip and name its constraints.
  3. Write or speak: Explain in two sentences how a constraint changes player behaviour.; scout prompt: Which player behaviours does a scout want a coach to be able to develop?
  4. Practice: Change one constraint in a small-sided game and predict the effect.; assessment: Choose a constraint to produce a named behaviour. (training-session-design)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 157: T10.2.3 Session design
**Goal**: The learner can study atom T10.2.3 "Session design" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 156
**Requirements**: ATM-T10.2.3
**Brief rows**: MP-7-T10-04, MP-9.5-C26
**Success Criteria**:
  1. 3 micro-lessons ship (session-structure, linking-to-game-model, session-designer), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL build-up and design a drill to train it.
  3. Write or speak: Brief your session to players in 60 seconds.; scout prompt: Which players would your session most develop?
  4. Practice: Build a session in the Session Designer with space, numbers and scoring rules.; assessment: Design a session linked to one game-model principle. (training-session-design)
  5. New component MP-9.5-C26 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 158: T10.3.1 Coaching methods and feedback
**Goal**: The learner can study atom T10.3.1 "Coaching methods and feedback" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 157
**Requirements**: ATM-T10.3.1
**Brief rows**: MP-7-T10-05, MP-7-T10-06, MP-7-T10-07
**Success Criteria**:
  1. 3 micro-lessons ship (whole-part-whole, guided-discovery, feedback-styles), each verified by a separate verifier
  2. Watch Gym mission: Watch a coaching clip and name the method used.
  3. Write or speak: Give feedback to a player in 30 seconds using a question.; scout prompt: How does coachability show up when scouting a young player?
  4. Practice: Rewrite a command-style instruction as a guided-discovery question.; assessment: Match three scenarios to the best coaching method. (training-session-design, player-communication)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 159: T10.4.1 FA and UEFA licences
**Goal**: The learner can study atom T10.4.1 "FA and UEFA licences" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 158
**Requirements**: ATM-T10.4.1
**Brief rows**: MP-7-T10-08
**Success Criteria**:
  1. 2 micro-lessons ship (fa-pathway, uefa-licences), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL manager interview and note which licence he must hold.
  3. Write or speak: Write two sentences on which licence a PL head coach needs.; scout prompt: Which licence would you expect for an academy coach you hire?
  4. Practice: Order the licences from entry to Pro.; assessment: Name the licence route and minimum for a PL head coach. (staff-appointment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 160: T11.1.1 The head coach's job
**Goal**: The learner can study atom T11.1.1 "The head coach's job" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 159
**Requirements**: ATM-T11.1.1
**Brief rows**: MP-7-T11-00, MP-7-T11-C1-00, MP-7-T11-C1-01, MP-7-T11-C1-02, MP-7-T11-C1-03, MP-7.1-05, MP-7.1-12, MP-6.2-D20b-00, MP-6.2-D20b-01, MP-6.2-D20b-02, MP-6.2-D20b-03, MP-6.2-D20b-04, MP-6.2-D20b-05, MP-6.2-D20b-06
**Success Criteria**:
  1. 4 micro-lessons ship (head-coach-vs-manager, the-backroom-staff, coach-sd-board, assistant-coach-role), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL touchline for 10 minutes and tag who talks to the coach (assistant, analyst, set-piece coach) and when.
  3. Write or speak: Write a 5-line role card for a PL head coach: purpose, reports to, leads, decisions owned.; scout prompt: Pick one PL club and find who owns signings: head coach, sporting director or board.
  4. Practice: Drag staff tiles into org charts for a head-coach model and a traditional manager model.; assessment: Given three PL club structures, say which use a head-coach model and name one decision each role owns. (football-department-design, staff-appointment, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 161: T11.2.1 The weekly microcycle
**Goal**: The learner can study atom T11.2.1 "The weekly microcycle" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 160
**Requirements**: ATM-T11.2.1
**Brief rows**: MP-7-T11-C2-00, MP-7-T11-C2-01, MP-7-T11-C2-02, MP-7-T11-C2-03, MP-7-T11-C2-04, MP-3-77, MP-9.5-C39
**Success Criteria**:
  1. 4 micro-lessons ship (md-day-labels, one-game-week, two-game-week, slotting-analysis-recovery), each verified by a separate verifier
  2. Watch Gym mission: Watch club training-week content and place each session on an MD-4 to MD-1 strip.
  3. Write or speak: Explain in 4 sentences why MD-1 is light and MD-3 can be heavy.; scout prompt: Pick a PL squad in a two-game week and note who started both matches.
  4. Practice: Plan a one-game week and a two-game week in the Microcycle Planner.; assessment: Fix a broken week that puts the heaviest session on MD-1 and the opposition meeting after the match. (training-session-design, seasonal-planning, workload-management)
  5. New component MP-9.5-C39 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 162: T11.3.1 Building the game plan
**Goal**: The learner can study atom T11.3.1 "Building the game plan" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 161
**Requirements**: ATM-T11.3.1
**Brief rows**: MP-7-T11-C3-00, MP-7-T11-C3-01, MP-7-T11-C3-02, MP-7-T11-C3-03, MP-3-78
**Success Criteria**:
  1. 3 micro-lessons ship (game-model-to-plan, plan-b-plan-c, presenting-the-plan), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL match's first 15 minutes, name each team's plan in one line, and check if it changed after a goal.
  3. Write or speak: Write a one-page game plan: three in-possession points, three out-of-possession points, one Plan B trigger.; scout prompt: Name the opponent player your plan must stop, with one clip-worthy reason.
  4. Practice: On the tactics board, set Plan A against a mid-block, then switch to Plan B when trailing.; assessment: Given an opponent summary, pick the plan that fits and the trigger that moves to Plan B. (game-planning, opposition-analysis, player-communication)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 163: T11.4.1 Pre-match routine and talk
**Goal**: The learner can study atom T11.4.1 "Pre-match routine and talk" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 162
**Requirements**: ATM-T11.4.1
**Brief rows**: MP-7-T11-C4-00, MP-7-T11-C4-01, MP-7-T11-C4-02, MP-3-80, MP-9.5-C40
**Success Criteria**:
  1. 3 micro-lessons ship (matchday-timeline, pre-match-talk, talk-styles), each verified by a separate verifier
  2. Watch Gym mission: Watch a published dressing-room documentary scene and list the three points of the talk.
  3. Write or speak: Record a 90-second pre-match talk with three points, stored locally.; scout prompt: Note which player the coach addresses by name, and guess why.
  4. Practice: Run a team-talk scenario in the simulator and compare your reply with the rubric.; assessment: Rank three pre-match talks for clarity, emotional tone and tactical load. (player-communication, high-performance-culture)
  5. New component MP-9.5-C40 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 164: T11.4.2 Reading the game live
**Goal**: The learner can study atom T11.4.2 "Reading the game live" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 163
**Requirements**: ATM-T11.4.2
**Brief rows**: MP-7-T11-C4-03, MP-7-T11-C4-07, MP-9.5-C38
**Success Criteria**:
  1. 3 micro-lessons ship (live-reading-cues, feedback-from-the-stands, live-data-feeds), each verified by a separate verifier
  2. Watch Gym mission: Watch 20 minutes live and log the moment the game's pattern changed, with a timestamp.
  3. Write or speak: Write the 3-line message an analyst would send to the bench at 30 minutes.; scout prompt: Watch one player for 10 minutes and judge whether he is tiring.
  4. Practice: In the Matchday Command Centre, flag the moment momentum turns and justify it.; assessment: Given a live data snapshot and a clip, say what changed and what to tell the bench. (match-reading, live-match-analysis, in-game-adjustment)
  5. New component MP-9.5-C38 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 165: T11.4.3 Changing shape and game state
**Goal**: The learner can study atom T11.4.3 "Changing shape and game state" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 164
**Requirements**: ATM-T11.4.3
**Brief rows**: MP-7-T11-C4-04, MP-7-T11-C4-06
**Success Criteria**:
  1. 3 micro-lessons ship (when-to-change-shape, how-to-change-shape, protect-or-kill), each verified by a separate verifier
  2. Watch Gym mission: Find a PL match where a team changed shape after scoring; mark the minute and the new shape.
  3. Write or speak: Write the instruction for switching from a back four to a back five in 2 lines.; scout prompt: Name the player whose versatility made the shape change possible.
  4. Practice: On the tactics board, switch 4-3-3 to 5-4-1 at 1-0 up and show which gaps close.; assessment: Given scoreline, minute and xG flow, choose protect, press or kill the game, and explain. (in-game-adjustment, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 166: T11.4.4 Substitution timing and logic
**Goal**: The learner can study atom T11.4.4 "Substitution timing and logic" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 165
**Requirements**: ATM-T11.4.4
**Brief rows**: MP-7-T11-C4-05, MP-3-79
**Success Criteria**:
  1. 3 micro-lessons ship (sub-timing, like-for-like-or-change, sub-rules), each verified by a separate verifier
  2. Watch Gym mission: Log every substitution in one PL match: minute, score, positions in and out.
  3. Write or speak: Justify one real substitution in 3 sentences: problem, change, expected effect.; scout prompt: Judge a substitute's impact over his first 15 minutes.
  4. Practice: Make three changes in the Matchday Command Centre and compare with the expert choice.; assessment: Given fatigue, score and cards, pick the substitution and the minute. (in-game-adjustment, team-selection)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 167: T11.4.5 Half-time and post-match messages
**Goal**: The learner can study atom T11.4.5 "Half-time and post-match messages" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 166
**Requirements**: ATM-T11.4.5
**Brief rows**: MP-7-T11-C4-08, MP-7-T11-C4-09
**Success Criteria**:
  1. 3 micro-lessons ship (halftime-window, three-key-points, post-match-message), each verified by a separate verifier
  2. Watch Gym mission: Pause a match at half-time and pick the three points you would say.
  3. Write or speak: Record a 60-second half-time talk with three points.; scout prompt: Name the player who needs a private word at half-time.
  4. Practice: Build a half-time clips list: at most 3 clips, one per point.; assessment: Score a half-time talk with the clarity, evidence, structure and actionability rubric. (player-communication, in-game-adjustment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 168: T11.5.1 Leading 25 egos
**Goal**: The learner can study atom T11.5.1 "Leading 25 egos" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 167
**Requirements**: ATM-T11.5.1
**Brief rows**: MP-7-T11-C5-00, MP-7-T11-C5-01, MP-7-T11-C5-02, MP-3-81
**Success Criteria**:
  1. 3 micro-lessons ship (squad-hierarchy, communication-styles, one-message-many-players), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline sequence and note how the coach speaks to a senior versus a young player.
  3. Write or speak: Rewrite one blunt instruction in two styles: direct and questioning.; scout prompt: Spot the on-pitch leader: who organises the others?
  4. Practice: Sort 8 player profiles into the communication style each needs.; assessment: Choose a style for three dressing-room scenarios and name the risk of the wrong one. (player-communication, high-performance-culture)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 169: T11.5.2 Hard conversations
**Goal**: The learner can study atom T11.5.2 "Hard conversations" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 168
**Requirements**: ATM-T11.5.2
**Brief rows**: MP-7-T11-C5-03, MP-7-T11-C5-07, MP-7-T11-C5-08
**Success Criteria**:
  1. 3 micro-lessons ship (dropping-a-player, managing-stars, handling-conflict), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL post-match interview after a star was benched and note how the coach frames it.
  3. Write or speak: Script a 60-second conversation dropping a senior player: reason, path back, next check-in.; scout prompt: Find a public star-versus-coach conflict and summarise both sides.
  4. Practice: Role-play a dropped-player scenario in the simulator.; assessment: Grade three scripted conversations for honesty, clarity and a next step. (player-communication, character-and-fit-assessment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 170: T11.5.3 Culture, discipline and trust
**Goal**: The learner can study atom T11.5.3 "Culture, discipline and trust" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 169
**Requirements**: ATM-T11.5.3
**Brief rows**: MP-7-T11-C5-04, MP-7-T11-C5-05, MP-7-T11-C5-06
**Success Criteria**:
  1. 3 micro-lessons ship (setting-standards, building-culture, psychological-safety), each verified by a separate verifier
  2. Watch Gym mission: Watch reactions to a mistake in one match: who encourages, who blames?
  3. Write or speak: Write three team standards as observable behaviours.; scout prompt: Note one visible sign of a strong team culture in a PL match.
  4. Practice: Choose responses to five discipline incidents on a fair-and-consistent scale.; assessment: Explain psychological safety in a squad and give one coach action that builds it. (high-performance-culture, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 171: T11.6.1 Developing first-team players
**Goal**: The learner can study atom T11.6.1 "Developing first-team players" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 170
**Requirements**: ATM-T11.6.1
**Brief rows**: MP-7-T11-C6-00, MP-7-T11-C6-01, MP-7-T11-C6-02, MP-7-T11-C6-03
**Success Criteria**:
  1. 3 micro-lessons ship (idps, position-retraining, academy-to-first-team), each verified by a separate verifier
  2. Watch Gym mission: Watch a retrained PL player and list the habits that changed in his new position.
  3. Write or speak: Draft a one-page IDP: 2 strengths, 2 targets, measures, review date.; scout prompt: Pick an academy graduate in a PL squad and chart his first-year minutes.
  4. Practice: Build an IDP for a real PL player from clips and three stats.; assessment: Given a player profile, choose retrain, loan or keep on the bench, and justify. (player-development-planning, player-pathway-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 172: T11.7.1 The press conference
**Goal**: The learner can study atom T11.7.1 "The press conference" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 171
**Requirements**: ATM-T11.7.1
**Brief rows**: MP-7-T11-C7-00, MP-7-T11-C7-01, MP-3-82
**Success Criteria**:
  1. 3 micro-lessons ship (press-conference-anatomy, key-messages, hard-questions), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL pre-match press conference and tally questions on tactics, injuries and transfers.
  3. Write or speak: Answer three hostile questions in writing, each under 40 words.; scout prompt: Note what the coach chose not to say about an injury.
  4. Practice: Face the AI journalist in the press simulator and read the rubric feedback.; assessment: Rewrite a damaging answer so it protects the player and the plan. (stakeholder-presentation, player-communication)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 173: T11.7.2 Losing runs and job security
**Goal**: The learner can study atom T11.7.2 "Losing runs and job security" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 172
**Requirements**: ATM-T11.7.2
**Brief rows**: MP-7-T11-C7-02, MP-7-T11-C7-03, MP-7-T11-C7-04
**Success Criteria**:
  1. 3 micro-lessons ship (board-and-fans, managing-a-losing-run, job-security-numbers), each verified by a separate verifier
  2. Watch Gym mission: Watch a match from a losing run and separate bad luck (xG) from bad play.
  3. Write or speak: Write a board update after five defeats: diagnosis, plan, evidence.; scout prompt: Compare a sacked coach's xG difference with his league position.
  4. Practice: Plot points against xG difference across a losing run and mark where luck turned.; assessment: Decide from data whether a losing run is luck or decline, with two pieces of evidence. (board-and-owner-relations, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 174: T11.8.1 Klopp, Guardiola, Arteta
**Goal**: The learner can study atom T11.8.1 "Klopp, Guardiola, Arteta" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 173
**Requirements**: ATM-T11.8.1
**Brief rows**: MP-7-T11-C8-00, MP-7-T11-C8-01, MP-7-T11-C8-02, MP-7-T11-C8-03, MP-7-T11-C8-07
**Success Criteria**:
  1. 4 micro-lessons ship (reading-a-philosophy, case-klopp, case-guardiola, case-arteta), each verified by a separate verifier
  2. Watch Gym mission: Watch one match of each coach's team and tag one principle in action per match.
  3. Write or speak: Write each coach's philosophy as 3 principles with one PL clip each.; scout prompt: Pick one player who embodies each coach's principles.
  4. Practice: Animate one principle per coach on the tactics board.; assessment: Match 6 clips to the coach whose principle they show, and justify one. (playing-style-definition, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 175: T11.8.2 Mourinho, Ferguson, smaller clubs
**Goal**: The learner can study atom T11.8.2 "Mourinho, Ferguson, smaller clubs" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 174
**Requirements**: ATM-T11.8.2
**Brief rows**: MP-7-T11-C8-04, MP-7-T11-C8-05, MP-7-T11-C8-06
**Success Criteria**:
  1. 3 micro-lessons ship (case-mourinho, case-ferguson, case-smaller-clubs), each verified by a separate verifier
  2. Watch Gym mission: Watch Chelsea 2004/05 highlights and tag the defensive shape.
  3. Write or speak: Compare a big-club and a smaller-club coach in 5 lines: resources, principles, results.; scout prompt: Find a smaller-club PL coach who beat his budget and name the principle behind it.
  4. Practice: Place 6 coaches on a possession versus directness map.; assessment: Explain what a sporting director can take from one case when appointing a coach. (playing-style-definition, staff-appointment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 176: T12.1.1 Physical demands by position
**Goal**: The learner can study atom T12.1.1 "Physical demands by position" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 175
**Requirements**: ATM-T12.1.1
**Brief rows**: MP-7-T12-00, MP-7-T12-01, MP-6.2-D09-00, MP-6.2-D09-01, MP-6.2-D09-02
**Success Criteria**:
  1. 3 micro-lessons ship (running-profiles, high-intensity-actions, effective-playing-time), each verified by a separate verifier
  2. Watch Gym mission: Follow a full-back for 10 minutes and count his sprints.
  3. Write or speak: Explain in 3 lines why a winger's and a centre-back's demands differ.; scout prompt: Count a striker's pressing runs over 15 minutes.
  4. Practice: Match position silhouettes to their physical profile bars.; assessment: Identify the position from a physical profile and explain the clue. (performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 177: T12.1.2 GPS and load monitoring
**Goal**: The learner can study atom T12.1.2 "GPS and load monitoring" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 176
**Requirements**: ATM-T12.1.2
**Brief rows**: MP-7-T12-02, MP-3-31, MP-9.5-C27
**Success Criteria**:
  1. 3 micro-lessons ship (what-gps-measures, internal-vs-external-load, acwr-controversy), each verified by a separate verifier
  2. Watch Gym mission: Watch a match and guess which player carried the highest load.
  3. Write or speak: Write both sides of the acute:chronic workload ratio debate in 4 lines each.; scout prompt: Find a player whose minutes jumped sharply within a month.
  4. Practice: Read a weekly load chart in the Load Monitor and flag a spike.; assessment: Interpret a load chart and say what the data can and cannot claim. (workload-management, performance-science-literacy)
  5. New component MP-9.5-C27 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 178: T12.2.1 Periodization and rotation
**Goal**: The learner can study atom T12.2.1 "Periodization and rotation" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 177
**Requirements**: ATM-T12.2.1
**Brief rows**: MP-7-T12-03, MP-7-T12-04
**Success Criteria**:
  1. 3 micro-lessons ship (periodization-basics, congestion-calendar, rotation-logic), each verified by a separate verifier
  2. Watch Gym mission: Compare one team's XI across three matches in eight days.
  3. Write or speak: Write a rotation plan for 3 matches in 7 days for one PL squad.; scout prompt: Name the player who never rotates and the risk that brings.
  4. Practice: Rotate a squad through a congested block in the Microcycle Planner.; assessment: Given a fixture list, plan who starts each match and justify with load. (seasonal-planning, workload-management, team-selection)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 179: T12.3.1 Injury risk to return-to-play
**Goal**: The learner can study atom T12.3.1 "Injury risk to return-to-play" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 178
**Requirements**: ATM-T12.3.1
**Brief rows**: MP-7-T12-05, MP-7-T12-06, MP-7-T12-07
**Success Criteria**:
  1. 3 micro-lessons ship (injury-risk-factors, prevention-programmes, return-to-play-stages), each verified by a separate verifier
  2. Watch Gym mission: Watch a player's first match back from injury and note minutes and sprints.
  3. Write or speak: Explain a return-to-play decision to a coach in 4 sentences.; scout prompt: Track one returning player's minutes over 5 matches.
  4. Practice: Order the return-to-play stages from rehab to full match.; assessment: Given a player's status and the match's importance, recommend minutes and state the risk. (injury-prevention-and-return-to-play, cross-discipline-translation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 180: T12.4.1 Recovery, nutrition, sport psychology
**Goal**: The learner can study atom T12.4.1 "Recovery, nutrition, sport psychology" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 179
**Requirements**: ATM-T12.4.1
**Brief rows**: MP-7-T12-08, MP-7-T12-09, MP-7-T12-10
**Success Criteria**:
  1. 3 micro-lessons ship (recovery-methods, nutrition-basics, sport-psychology), each verified by a separate verifier
  2. Watch Gym mission: Watch a team's last 20 minutes in a congested week and note where intensity drops.
  3. Write or speak: Write the 3 recovery priorities for MD+1.; scout prompt: Note one player's composure cues under pressure in a match.
  4. Practice: Sort recovery methods into strong, mixed and weak evidence bins.; assessment: Rate three recovery or nutrition claims by evidence strength. (performance-science-literacy, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 181: T12.5.1 The head of performance
**Goal**: The learner can study atom T12.5.1 "The head of performance" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 180
**Requirements**: ATM-T12.5.1
**Brief rows**: MP-7-T12-11, MP-7.1-11
**Success Criteria**:
  1. 2 micro-lessons ship (head-of-performance-role, coach-science-analyst-triangle), each verified by a separate verifier
  2. Watch Gym mission: Watch a substitution and judge whether load data likely informed it.
  3. Write or speak: Write a role card for the head of performance.; scout prompt: Find one club's performance-department job ad and list three duties.
  4. Practice: Assign 8 decisions to the coach, the performance department or the analysts.; assessment: Resolve a coach-versus-science disagreement on minutes with a shared plan. (cross-discipline-translation, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 182: T31.1.1 The medical department
**Goal**: The learner can study atom T31.1.1 "The medical department" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 181
**Requirements**: ATM-T31.1.1
**Brief rows**: BB-T31-00, BB-T31-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (who-does-what-in-the-medical-team, how-a-director-gets-injury-information, return-to-play-pathway-governance), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where the medical department shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on the medical department as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how the medical department appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on the medical department, then explain the top pick.; assessment: Explain in three sentences why the medical department matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 183: T31.1.2 Concussion protocols
**Goal**: The learner can study atom T31.1.2 "Concussion protocols" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 182
**Requirements**: ATM-T31.1.2
**Brief rows**: BB-T31-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (recognise-and-remove, return-to-play-stages, permanent-substitutes-under-ifab-trials-and-laws), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where concussion protocols decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of concussion protocols for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where concussion protocols affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on concussion protocols as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why concussion protocols matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 184: T31.2.1 What injury studies show
**Goal**: The learner can study atom T31.2.1 "What injury studies show" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 183
**Requirements**: ATM-T31.2.1
**Brief rows**: BB-T31-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (incidence-per-1000-hours, which-injuries-dominate, reading-injury-data-without-hype), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where what injury studies show shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing what injury studies show, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether what injury studies show changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about what injury studies show from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why what injury studies show matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 185: T31.3.1 Pre-signing medicals
**Goal**: The learner can study atom T31.3.1 "Pre-signing medicals" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 184
**Requirements**: ATM-T31.3.1
**Brief rows**: BB-T31-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-is-tested, what-cannot-be-predicted, using-medical-risk-in-a-bid), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of pre-signing medicals.
  3. Write or speak: Write a one-paragraph note to a board member explaining pre-signing medicals and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what pre-signing medicals would change in how you judge it.
  4. Practice: Practice: fill a worked table for pre-signing medicals using a made-up club with round numbers.; assessment: Explain in three sentences why pre-signing medicals matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 186: T31.3.2 Fitness clauses in contracts
**Goal**: The learner can study atom T31.3.2 "Fitness clauses in contracts" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 185
**Requirements**: ATM-T31.3.2
**Brief rows**: BB-T31-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (appearance-based-clauses, injury-linked-wage-clauses, insurance-and-long-term-injury-cover), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of fitness clauses in contracts.
  3. Write or speak: Write a one-paragraph note to a board member explaining fitness clauses in contracts and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what fitness clauses in contracts would change in how you judge it.
  4. Practice: Practice: fill a worked table for fitness clauses in contracts using a made-up club with round numbers.; assessment: Explain in three sentences why fitness clauses in contracts matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 187: T31.4.1 Ramadan and performance
**Goal**: The learner can study atom T31.4.1 "Ramadan and performance" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 186
**Requirements**: ATM-T31.4.1
**Brief rows**: BB-T31-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-the-research-found, individual-differences, data-you-can-look-for-in-matches), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where ramadan and performance shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing ramadan and performance, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether ramadan and performance changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about ramadan and performance from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why ramadan and performance matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 188: T31.4.2 Scheduling around Ramadan
**Goal**: The learner can study atom T31.4.2 "Scheduling around Ramadan" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 187
**Requirements**: ATM-T31.4.2
**Brief rows**: BB-T31-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (session-timing-around-iftar, sleep-hydration-and-recovery, tactical-choices-for-a-fasting-squad), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where scheduling around ramadan would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on scheduling around ramadan you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show scheduling around ramadan and compare them.
  4. Practice: Practice: map the learner's current skills against scheduling around ramadan and pick one gap to close this month.; assessment: Explain in three sentences why scheduling around ramadan matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 189: T31.5.1 Heat stress and acclimatisation
**Goal**: The learner can study atom T31.5.1 "Heat stress and acclimatisation" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 188
**Requirements**: ATM-T31.5.1
**Brief rows**: BB-T31-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (heat-stress-basics, acclimatisation-timelines, cooling-breaks-in-the-laws-and-competition-rules), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where heat stress and acclimatisation shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing heat stress and acclimatisation, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether heat stress and acclimatisation changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about heat stress and acclimatisation from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why heat stress and acclimatisation matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 190: T31.5.2 Saudi summers and pre-season
**Goal**: The learner can study atom T31.5.2 "Saudi summers and pre-season" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 189
**Requirements**: ATM-T31.5.2
**Brief rows**: BB-T31-C5-02
**Success Criteria**:
  1. 3 micro-lessons ship (kick-off-times-and-climate, pre-season-location-trade-offs, planning-the-first-month), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where saudi summers and pre-season would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on saudi summers and pre-season you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show saudi summers and pre-season and compare them.
  4. Practice: Practice: map the learner's current skills against saudi summers and pre-season and pick one gap to close this month.; assessment: Explain in three sentences why saudi summers and pre-season matters to a sporting director and give one example. (injury-prevention-and-return-to-play, performance-science-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 191: T13.1.1 The analysis cycle
**Goal**: The learner can study atom T13.1.1 "The analysis cycle" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 190
**Requirements**: ATM-T13.1.1
**Brief rows**: MP-7-T13-00, MP-7-T13-C1-00, MP-7-T13-C1-01, MP-7-T13-C1-02, MP-7-T13-C1-03, MP-7-T13-C1-04, MP-7-T13-C1-05, MP-3-83, MP-9.5-C41, MP-6.2-D10-00, MP-6.2-D20c-00
**Success Criteria**:
  1. 3 micro-lessons ship (four-stages, who-gets-what, long-term-trends), each verified by a separate verifier
  2. Watch Gym mission: Watch one match and name one output for each stage of the cycle.
  3. Write or speak: Write a week's deliverables list with owner and deadline.; scout prompt: Name one long-term trend in a PL team worth sending to recruitment.
  4. Practice: Lay out a match week in the Analysis Department Workflow Board.; assessment: Assign 10 outputs to the right stage, recipient and deadline. (opposition-analysis, post-match-review, live-match-analysis)
  5. New component MP-9.5-C41 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 192: T13.2.1 Opponent build-up and pressing
**Goal**: The learner can study atom T13.2.1 "Opponent build-up and pressing" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 191
**Requirements**: ATM-T13.2.1
**Brief rows**: MP-7-T13-C2-00, MP-7-T13-C2-01, MP-7-T13-C2-02
**Success Criteria**:
  1. 3 micro-lessons ship (build-up-structure, press-triggers, clip-the-pattern), each verified by a separate verifier
  2. Watch Gym mission: Watch an opponent's first 20 minutes and draw their build-up shape and press trigger.
  3. Write or speak: Write 3 bullets on how they build up and 3 on how they press.; scout prompt: Name the opponent player who starts the press.
  4. Practice: Draw the opponent's build-up shape on the tactics board from a clip.; assessment: From 4 clips, identify the build-up structure and the press trigger. (opposition-analysis, match-reading)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 193: T13.2.2 Transitions, set pieces, key players
**Goal**: The learner can study atom T13.2.2 "Transitions, set pieces, key players" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 192
**Requirements**: ATM-T13.2.2
**Brief rows**: MP-7-T13-C2-03, MP-7-T13-C2-04, MP-7-T13-C2-05
**Success Criteria**:
  1. 3 micro-lessons ship (their-transitions, their-set-pieces, key-players-weaknesses), each verified by a separate verifier
  2. Watch Gym mission: Tag every opponent transition in one half and mark which side they attack.
  3. Write or speak: Write the 'how to hurt them' paragraph: 2 weaknesses with evidence.; scout prompt: Name one key opponent player and how to deny him.
  4. Practice: Map the opponent's corners from event data on a pitch.; assessment: Choose the weakness to target from 3 candidates, using data and clips. (opposition-analysis, set-piece-design)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 194: T13.2.3 The dossier and the plan
**Goal**: The learner can study atom T13.2.3 "The dossier and the plan" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 193
**Requirements**: ATM-T13.2.3
**Brief rows**: MP-7-T13-C2-06, MP-7-T13-C2-07
**Success Criteria**:
  1. 2 micro-lessons ship (dossier-timeline, analysis-to-plan), each verified by a separate verifier
  2. Watch Gym mission: Rewatch your opponent clips and cut them to the 6 that matter.
  3. Write or speak: Turn a long dossier into a one-page coach summary.; scout prompt: Name the finding that would change the starting XI.
  4. Practice: Schedule dossier deliverables from MD-5 to MD-1 on the workflow board.; assessment: Given a dossier, write the 3 actions the coach should take. (opposition-analysis, game-planning, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 195: T13.3.1 Coding a match live
**Goal**: The learner can study atom T13.3.1 "Coding a match live" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 194
**Requirements**: ATM-T13.3.1
**Brief rows**: MP-7-T13-C3-00, MP-7-T13-C3-01, MP-7-T13-C3-03
**Success Criteria**:
  1. 3 micro-lessons ship (code-window-basics, live-coding-practice, tablets-and-channels), each verified by a separate verifier
  2. Watch Gym mission: Code 15 minutes live: shots, final-third entries and turnovers.
  3. Write or speak: Write an 8-button code-window design for a live match.; scout prompt: Tag every action of one player for 10 minutes.
  4. Practice: Code a clip live with a free tool and export the tag timeline.; assessment: Compare your live tags with a reference timeline and reach 80% agreement. (live-match-analysis, video-analysis-tooling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 196: T13.3.2 The half-time package
**Goal**: The learner can study atom T13.3.2 "The half-time package" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 195
**Requirements**: ATM-T13.3.2
**Brief rows**: MP-7-T13-C3-02, MP-7-T13-C3-04
**Success Criteria**:
  1. 2 micro-lessons ship (what-to-send, halftime-clips), each verified by a separate verifier
  2. Watch Gym mission: At half-time, pick 3 clips that explain the first half.
  3. Write or speak: Write the 3-line half-time note that goes with the clips.; scout prompt: Spot the first-half pattern the coach must fix.
  4. Practice: Build a 3-clip half-time package against a 5-minute timer.; assessment: Judge two half-time packages: which would the coach use, and why? (live-match-analysis, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 197: T13.4.1 Team, unit and player reviews
**Goal**: The learner can study atom T13.4.1 "Team, unit and player reviews" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 196
**Requirements**: ATM-T13.4.1
**Brief rows**: MP-7-T13-C4-00, MP-7-T13-C4-01, MP-7-T13-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (team-unit-review, player-clip-sessions, feedback-tone), each verified by a separate verifier
  2. Watch Gym mission: Rewatch a match and cut 5 back-four clips for a unit review.
  3. Write or speak: Write a player clip-session plan: 2 positives and 1 fix.; scout prompt: Choose the player who most needs a video session, and why.
  4. Practice: Assemble a unit-review playlist with notes.; assessment: Critique a review that is all negatives and rebalance it. (post-match-review, player-communication)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 198: T13.4.2 KPIs and data with video
**Goal**: The learner can study atom T13.4.2 "KPIs and data with video" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 197
**Requirements**: ATM-T13.4.2
**Brief rows**: MP-7-T13-C4-03, MP-7-T13-C4-04
**Success Criteria**:
  1. 3 micro-lessons ship (choosing-kpis, tracking-kpis, data-meets-video), each verified by a separate verifier
  2. Watch Gym mission: Pick one KPI and find the 3 clips that explain its value in one match.
  3. Write or speak: Write a KPI dashboard spec: 5 KPIs, why each, target.; scout prompt: Find the KPI that moved most since the last match.
  4. Practice: Link 5 event-data rows to their clip timestamps in a table.; assessment: Defend or drop 3 proposed team KPIs. (post-match-review, dashboard-building)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 199: T13.5.1 Tools of the trade
**Goal**: The learner can study atom T13.5.1 "Tools of the trade" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 198
**Requirements**: ATM-T13.5.1
**Brief rows**: MP-7-T13-C5-00, MP-7-T13-C5-01, MP-7-T13-C5-02, MP-7-T13-C5-03, MP-7-T13-C5-04, MP-7-T13-C5-05, MP-7-T13-C5-06
**Success Criteria**:
  1. 4 micro-lessons ship (pro-video-tools, wyscout-and-platforms, free-tools-practice, tactical-cameras), each verified by a separate verifier
  2. Watch Gym mission: Watch an official free tutorial for one pro tool and list 5 functions.
  3. Write or speak: Write a one-paragraph comparison of what each tool does best.; scout prompt: Use a free video tool to clip one player's actions.
  4. Practice: Code 10 minutes in a free video tool (verify current options first).; assessment: Recommend a tool stack for a small club with a fixed budget, with reasons. (video-analysis-tooling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 200: T13.6.1 Department structure and workflow
**Goal**: The learner can study atom T13.6.1 "Department structure and workflow" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 199
**Requirements**: ATM-T13.6.1
**Brief rows**: MP-7-T13-C6-00, MP-7-T13-C6-01, MP-7-T13-C6-02, MP-7.1-06, MP-7.1-16, MP-3-84
**Success Criteria**:
  1. 4 micro-lessons ship (head-of-analysis-role, first-team-analyst-role, dept-structure, deadlines-workflow), each verified by a separate verifier
  2. Watch Gym mission: Watch club behind-the-scenes content and spot analysis staff at work.
  3. Write or speak: Write the head of performance analysis role card.; scout prompt: Compare two PL analyst job ads and list the skills that repeat.
  4. Practice: Staff a 5-person department on the workflow board and assign weekly deadlines.; assessment: Design an analysis department for a mid-table PL club with a fixed headcount. (department-leadership, football-department-design)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 201: T13.6.2 Trust, adoption and hiring
**Goal**: The learner can study atom T13.6.2 "Trust, adoption and hiring" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 200
**Requirements**: ATM-T13.6.2
**Brief rows**: MP-7-T13-C6-03, MP-7-T13-C6-04, MP-7-T13-C6-05
**Success Criteria**:
  1. 3 micro-lessons ship (trust-with-coaches, getting-adopted, hiring-analysts), each verified by a separate verifier
  2. Watch Gym mission: Rewatch a match and find one insight a coach would act on in 10 seconds.
  3. Write or speak: Rewrite a jargon-heavy finding so a coach acts on it.; scout prompt: Note one reason good analysis gets ignored.
  4. Practice: Design a 3-stage interview task for an analyst hire.; assessment: Plan how to get one ignored KPI adopted by the staff within 6 weeks. (cross-discipline-translation, staff-appointment, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 202: T32.1.1 The referee pathway
**Goal**: The learner can study atom T32.1.1 "The referee pathway" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 201
**Requirements**: ATM-T32.1.1
**Brief rows**: BB-T32-00, BB-T32-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (grassroots-to-elite, what-pgmol-is, selection-and-appointments), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where the referee pathway shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on the referee pathway as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how the referee pathway appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on the referee pathway, then explain the top pick.; assessment: Explain in three sentences why the referee pathway matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 203: T32.1.2 Referee assessment and fitness
**Goal**: The learner can study atom T32.1.2 "Referee assessment and fitness" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 202
**Requirements**: ATM-T32.1.2
**Brief rows**: BB-T32-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (how-referees-are-assessed, fitness-standards, performance-review-and-demotion), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where referee assessment and fitness shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on referee assessment and fitness as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how referee assessment and fitness appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on referee assessment and fitness, then explain the top pick.; assessment: Explain in three sentences why referee assessment and fitness matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 204: T32.2.1 VAR and goal technology
**Goal**: The learner can study atom T32.2.1 "VAR and goal technology" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 203
**Requirements**: ATM-T32.2.1
**Brief rows**: BB-T32-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-four-reviewable-decision-types, process-check-review-decision, goal-line-and-semi-automated-offside), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where var and goal technology decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of var and goal technology for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where var and goal technology affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on var and goal technology as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why var and goal technology matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 205: T32.3.1 Handball and DOGSO
**Goal**: The learner can study atom T32.3.1 "Handball and DOGSO" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 204
**Requirements**: ATM-T32.3.1
**Brief rows**: BB-T32-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (handball-what-changed, dogso-and-the-four-criteria, red-versus-yellow-outcomes), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where handball and dogso decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of handball and dogso for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where handball and dogso affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on handball and dogso as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why handball and dogso matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 206: T32.3.2 Why decisions differ
**Goal**: The learner can study atom T32.3.2 "Why decisions differ" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 205
**Requirements**: ATM-T32.3.2
**Brief rows**: BB-T32-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (same-law-different-practice, competition-guidance-and-thresholds, reading-referee-tendencies-with-data), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where why decisions differ shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing why decisions differ, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether why decisions differ changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about why decisions differ from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why why decisions differ matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 207: T32.4.1 Cards, suspensions, appeals
**Goal**: The learner can study atom T32.4.1 "Cards, suspensions, appeals" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 206
**Requirements**: ATM-T32.4.1
**Brief rows**: BB-T32-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (yellow-accumulation-and-bans, appeal-routes, squad-impact-of-suspensions), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where cards, suspensions, appeals decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of cards, suspensions, appeals for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where cards, suspensions, appeals affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on cards, suspensions, appeals as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why cards, suspensions, appeals matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 208: T32.4.2 Wider disciplinary processes
**Goal**: The learner can study atom T32.4.2 "Wider disciplinary processes" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 207
**Requirements**: ATM-T32.4.2
**Brief rows**: BB-T32-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (fa-regulatory-process, fifa-disciplinary-code, afc-disciplinary-route), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where wider disciplinary processes decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of wider disciplinary processes for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where wider disciplinary processes affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on wider disciplinary processes as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why wider disciplinary processes matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 209: T32.5.1 How match-fixing works
**Goal**: The learner can study atom T32.5.1 "How match-fixing works" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 208
**Requirements**: ATM-T32.5.1
**Brief rows**: BB-T32-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (typical-fixing-patterns, detection-and-monitoring, whistleblowing-and-reporting), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where how match-fixing works decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of how match-fixing works for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where how match-fixing works affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on how match-fixing works as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why how match-fixing works matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 210: T32.5.2 Betting regulation and duties
**Goal**: The learner can study atom T32.5.2 "Betting regulation and duties" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 209
**Requirements**: ATM-T32.5.2
**Brief rows**: BB-T32-C5-02
**Success Criteria**:
  1. 3 micro-lessons ship (what-the-macolin-convention-requires, club-and-player-duties, betting-rules-for-players-and-staff), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where betting regulation and duties decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of betting regulation and duties for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where betting regulation and duties affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on betting regulation and duties as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why betting regulation and duties matters to a sporting director and give one example. (regulatory-compliance, new:officiating-literacy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 211: T14.2.3 Opposition report
**Goal**: The learner can study atom T14.2.3 "Opposition report" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 210
**Requirements**: ATM-T14.2.3
**Brief rows**: MP-7-T14-03, MP-3-03
**Success Criteria**:
  1. 2 micro-lessons ship (opposition-report-structure, how-to-hurt-them), each verified by a separate verifier
  2. Watch Gym mission: Watch an upcoming opponent's last match for phases and set pieces.
  3. Write or speak: Write a 2-page opposition report from the template.; scout prompt: Profile the opponent's key player in 4 lines.
  4. Practice: Complete a half-written opposition report.; assessment: Write an opposition report with 3 actionable points. (opposition-analysis, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 212: T14.2.5 Board paper and social breakdown
**Goal**: The learner can study atom T14.2.5 "Board paper and social breakdown" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 211
**Requirements**: ATM-T14.2.5
**Brief rows**: MP-7-T14-06, MP-7-T14-07
**Success Criteria**:
  1. 2 micro-lessons ship (board-paper, social-breakdown), each verified by a separate verifier
  2. Watch Gym mission: Watch one tactical moment and turn it into a 4-frame social breakdown.
  3. Write or speak: Write a one-page board paper recommending one decision.; scout prompt: Pick the one stat a board would care about for a player.
  4. Practice: Convert a scouting report into a board paper.; assessment: Write a board paper with recommendation, options, risk and cost. (board-and-owner-relations, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 213: T14.3.3 Coach presentation and opposition briefing
**Goal**: The learner can study atom T14.3.3 "Coach presentation and opposition briefing" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 212
**Requirements**: ATM-T14.3.3
**Brief rows**: MP-7-T14-15, MP-7-T14-16, MP-3-08, MP-3-09
**Success Criteria**:
  1. 3 micro-lessons ship (five-minute-presentation, opposition-briefing, slides-for-coaches), each verified by a separate verifier
  2. Watch Gym mission: Rewatch an opponent and pick 4 clips for a briefing.
  3. Write or speak: Write a 5-slide outline for a coach presentation.; scout prompt: Explain one opponent player in 30 seconds.
  4. Practice: Record a 5-minute presentation with clips.; assessment: Deliver an opposition briefing scored on the rubric. (stakeholder-presentation, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 214: T14.3.4 Recruitment pitch and board talk
**Goal**: The learner can study atom T14.3.4 "Recruitment pitch and board talk" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 213
**Requirements**: ATM-T14.3.4
**Brief rows**: MP-7-T14-17, MP-7-T14-18
**Success Criteria**:
  1. 2 micro-lessons ship (recruitment-pitch, presenting-to-board), each verified by a separate verifier
  2. Watch Gym mission: Watch a target player's clips and pick the best 3.
  3. Write or speak: Write a 2-minute pitch script for signing one player.; scout prompt: Name the comparison player a board would ask about.
  4. Practice: Record a board presentation and answer 3 hard questions.; assessment: Pitch a signing covering fit, data, video, cost and risk. (stakeholder-presentation, board-and-owner-relations, data-led-target-ranking)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 215: T15.1.1 Event, tracking and 360 data
**Goal**: The learner can study atom T15.1.1 "Event, tracking and 360 data" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 214
**Requirements**: ATM-T15.1.1
**Brief rows**: MP-7-T15-00, MP-7-T15-01, MP-3-30, MP-3-32, MP-9.5-C06, MP-6.2-D11-00
**Success Criteria**:
  1. 4 micro-lessons ship (event-data, tracking-data, freeze-frames-360, broadcast-tracking), each verified by a separate verifier
  2. Watch Gym mission: Watch a 10-second attack, then inspect its events in the Event Inspector.
  3. Write or speak: Explain to a coach in 3 lines what tracking adds over events.; scout prompt: Find one player's 5 events in a single possession.
  4. Practice: Link raw event JSON, pitch view and table for one possession.; assessment: Pick the data type each of 5 questions needs. (football-data-programming, tracking-data-handling)
  5. New component MP-9.5-C06 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 216: T15.1.2 Providers and licences
**Goal**: The learner can study atom T15.1.2 "Providers and licences" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 215
**Requirements**: ATM-T15.1.2
**Brief rows**: MP-7-T15-02
**Success Criteria**:
  1. 2 micro-lessons ship (provider-landscape, what-a-licence-allows), each verified by a separate verifier
  2. Watch Gym mission: Watch a broadcast graphic and name the data provider credited.
  3. Write or speak: Write the attribution line for a StatsBomb-derived chart.; scout prompt: List which open datasets cover a PL player you follow.
  4. Practice: Fill a licence table (read, redistribute, derive) for 4 open datasets.; assessment: Decide whether a chart may ship, given its source licence. (data-pipeline-ownership, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 217: T15.2.1 Data models and SPADL
**Goal**: The learner can study atom T15.2.1 "Data models and SPADL" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 216
**Requirements**: ATM-T15.2.1
**Brief rows**: MP-7-T15-03
**Success Criteria**:
  1. 2 micro-lessons ship (provider-data-models, spadl), each verified by a separate verifier
  2. Watch Gym mission: Watch a pass-dribble-shot sequence and write its SPADL rows.
  3. Write or speak: Explain in 3 lines why a common data model matters.; scout prompt: Map one player's actions in two providers' formats.
  4. Practice: Convert 10 StatsBomb events to SPADL by hand, then check with code output.; assessment: Spot the mismatch when two providers define a 'pass' differently. (football-data-programming, data-pipeline-ownership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 218: T15.2.2 Coordinates and kloppy
**Goal**: The learner can study atom T15.2.2 "Coordinates and kloppy" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 217
**Requirements**: ATM-T15.2.2
**Brief rows**: MP-7-T15-04, MP-7-T15-05
**Success Criteria**:
  1. 2 micro-lessons ship (coordinate-systems, kloppy-standardise), each verified by a separate verifier
  2. Watch Gym mission: Watch a shot and plot it in three coordinate systems.
  3. Write or speak: Write a note warning a colleague about a flipped-axis bug.; scout prompt: Plot one player's touches after standardising.
  4. Practice: Standardise an open dataset and one of your local files with kloppy.; assessment: Convert a point between StatsBomb, Opta and metre coordinates. (football-data-programming, data-pipeline-ownership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 219: T15.2.3 Data quality traps
**Goal**: The learner can study atom T15.2.3 "Data quality traps" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 218
**Requirements**: ATM-T15.2.3
**Brief rows**: MP-7-T15-06
**Success Criteria**:
  1. 3 micro-lessons ship (missing-and-wrong, definition-drift, checks-before-trust), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip and find an event the data recorded wrongly.
  3. Write or speak: Write a data-quality note: issue, impact, fix.; scout prompt: Check one player's minutes in two sources.
  4. Practice: Run quality checks on a local dataset: duplicates, gaps, flipped directions.; assessment: Find 3 planted errors in a sample event file. (data-pipeline-ownership, football-data-programming)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 220: T16.1.1 Per 90 and possession adjustment
**Goal**: The learner can study atom T16.1.1 "Per 90 and possession adjustment" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 219
**Requirements**: ATM-T16.1.1
**Brief rows**: MP-7-T16-00, MP-7-T16-01, MP-7-T16-02, MP-6.2-D12-00, MP-6.3-F-06, MP-6.3-B-05, MP-6.3-B-06, MP-10-06
**Success Criteria**:
  1. 2 micro-lessons ship (per-90, possession-adjusted), each verified by a separate verifier
  2. Watch Gym mission: Watch a low-possession team defend and count tackles.
  3. Write or speak: Explain why raw tackle counts mislead for a possession team.; scout prompt: Compute per-90 numbers for a substitute with few minutes.
  4. Practice: Adjust a player's defensive actions for possession with a slider.; assessment: Rank 3 defenders after possession adjustment. (statistical-modelling, data-led-target-ranking)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 221: T16.2.1 xG built from scratch
**Goal**: The learner can study atom T16.2.1 "xG built from scratch" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 220
**Requirements**: ATM-T16.2.1
**Brief rows**: MP-7-T16-03, MP-3-35, MP-9.5-C07
**Success Criteria**:
  1. 4 micro-lessons ship (what-xg-is, xg-features, xg-calibration, xg-critique), each verified by a separate verifier
  2. Watch Gym mission: Watch 10 shots and guess each xG before the reveal.
  3. Write or speak: Critique a pundit's xG claim in 4 lines.; scout prompt: Compare a striker's goals with his xG this season.
  4. Practice: Move shot location, angle and pressure in the xG Playground.; assessment: Explain why two shots from the same spot have different xG. (statistical-modelling, uncertainty-quantification)
  5. New component MP-9.5-C07 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 222: T16.2.2 Expected assists (xA)
**Goal**: The learner can study atom T16.2.2 "Expected assists (xA)" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 221
**Requirements**: ATM-T16.2.2
**Brief rows**: MP-7-T16-04, MP-3-36
**Success Criteria**:
  1. 2 micro-lessons ship (what-xa-is, xa-vs-assists), each verified by a separate verifier
  2. Watch Gym mission: Watch 5 key passes and rate the quality of each chance.
  3. Write or speak: Explain a creator with few assists but high xA.; scout prompt: Find a PL creator whose xA far exceeds his assists.
  4. Practice: Compute xA for 10 passes from the shots they set up.; assessment: Critique ranking creators by assists alone. (statistical-modelling, data-led-target-ranking)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 223: T16.2.3 PSxG and goalkeeper metrics
**Goal**: The learner can study atom T16.2.3 "PSxG and goalkeeper metrics" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 222
**Requirements**: ATM-T16.2.3
**Brief rows**: MP-7-T16-14, MP-7-T16-15, MP-3-45
**Success Criteria**:
  1. 3 micro-lessons ship (post-shot-xg, goals-prevented, keeper-beyond-shots), each verified by a separate verifier
  2. Watch Gym mission: Watch 10 saves and rank them by difficulty.
  3. Write or speak: Explain why save percentage misleads.; scout prompt: Compare a keeper's PSxG minus goals across two seasons.
  4. Practice: Place shots in the goal frame and watch PSxG change.; assessment: Judge a keeper with PSxG minus goals and a sample-size caveat. (statistical-modelling, uncertainty-quantification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 224: T16.3.1 Expected threat (xT)
**Goal**: The learner can study atom T16.3.1 "Expected threat (xT)" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 223
**Requirements**: ATM-T16.3.1
**Brief rows**: MP-7-T16-05, MP-3-37, MP-9.5-C08
**Success Criteria**:
  1. 3 micro-lessons ship (xt-grid, xt-added, xt-critique), each verified by a separate verifier
  2. Watch Gym mission: Watch a build-up and guess where xT jumps.
  3. Write or speak: Explain xT to a coach without maths.; scout prompt: Find a ball carrier who adds xT without passing.
  4. Practice: Hover cells and drag passes in the xT Grid Lab.; assessment: Pick the pass that adds most xT and name one thing xT misses. (statistical-modelling)
  5. New component MP-9.5-C08 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 225: T16.3.2 VAEP: valuing every action
**Goal**: The learner can study atom T16.3.2 "VAEP: valuing every action" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 224
**Requirements**: ATM-T16.3.2
**Brief rows**: MP-7-T16-06, MP-3-38
**Success Criteria**:
  1. 2 micro-lessons ship (vaep-idea, vaep-vs-xt), each verified by a separate verifier
  2. Watch Gym mission: Watch a tackle and say how it changes scoring and conceding odds.
  3. Write or speak: Compare VAEP and xT in 4 lines.; scout prompt: Find a defender whose VAEP beats his reputation.
  4. Practice: Step through VAEP values for one possession.; assessment: Explain why a backward pass can have positive VAEP. (statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 226: T16.3.3 On-ball value (OBV)
**Goal**: The learner can study atom T16.3.3 "On-ball value (OBV)" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 225
**Requirements**: ATM-T16.3.3
**Brief rows**: MP-7-T16-07, MP-3-39
**Success Criteria**:
  1. 2 micro-lessons ship (obv-idea, obv-limits), each verified by a separate verifier
  2. Watch Gym mission: Watch a dribble and estimate how much value it added.
  3. Write or speak: Write what you can and cannot check about a proprietary model.; scout prompt: Compare a player's OBV rank with his xT rank.
  4. Practice: Sort 6 actions by estimated value added.; assessment: Critique an OBV-based ranking: data source, model, sample. (statistical-modelling, uncertainty-quantification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 227: T16.4.1 Pitch control
**Goal**: The learner can study atom T16.4.1 "Pitch control" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 226
**Requirements**: ATM-T16.4.1
**Brief rows**: MP-7-T16-09, MP-3-41, MP-9.5-C09
**Success Criteria**:
  1. 3 micro-lessons ship (who-controls-space, pitch-control-model, pitch-control-critique), each verified by a separate verifier
  2. Watch Gym mission: Freeze a frame and shade which team controls each zone.
  3. Write or speak: Explain pitch control to a coach in 3 lines.; scout prompt: Track how one runner gains control of space.
  4. Practice: Drag players in Pitch Control Live and watch the surface change.; assessment: Predict the control change after a defender steps up. (tracking-data-handling, statistical-modelling)
  5. New component MP-9.5-C09 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 228: T16.4.2 Expected possession value (EPV)
**Goal**: The learner can study atom T16.4.2 "Expected possession value (EPV)" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 227
**Requirements**: ATM-T16.4.2
**Brief rows**: MP-7-T16-08, MP-3-40
**Success Criteria**:
  1. 2 micro-lessons ship (epv-idea, epv-options), each verified by a separate verifier
  2. Watch Gym mission: Pause a frame and pick the highest-value option.
  3. Write or speak: Explain how EPV differs from xT.; scout prompt: Find a moment where a player chose a lower-value option.
  4. Practice: Compare the EPV of 3 passing options on one frame.; assessment: Explain why EPV needs tracking data. (tracking-data-handling, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 229: T16.5.1 PPDA and field tilt
**Goal**: The learner can study atom T16.5.1 "PPDA and field tilt" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 228
**Requirements**: ATM-T16.5.1
**Brief rows**: MP-7-T16-10, MP-7-T16-11, MP-3-42, MP-3-43
**Success Criteria**:
  1. 3 micro-lessons ship (ppda, field-tilt, team-metric-traps), each verified by a separate verifier
  2. Watch Gym mission: Watch 15 minutes and judge which team pressed higher.
  3. Write or speak: Critique the claim 'low PPDA means good pressing'.; scout prompt: Compare two PL teams' PPDA and field tilt.
  4. Practice: Compute PPDA from event counts for one match.; assessment: Explain a team with low PPDA but poor results. (statistical-modelling, opposition-analysis)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 230: T16.5.2 Progressive actions and packing
**Goal**: The learner can study atom T16.5.2 "Progressive actions and packing" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 229
**Requirements**: ATM-T16.5.2
**Brief rows**: MP-7-T16-12, MP-7-T16-13, MP-3-44, MP-9.5-C10
**Success Criteria**:
  1. 3 micro-lessons ship (progressive-actions, packing, network-structure), each verified by a separate verifier
  2. Watch Gym mission: Watch a midfielder and count passes that break a line.
  3. Write or speak: Compare progressive passes and packing in 4 lines.; scout prompt: Find a PL midfielder who ranks high for progression.
  4. Practice: Build a pass network for a real match and time window.; assessment: Choose the best line-breaker from 3 profiles and explain. (statistical-modelling, match-reading)
  5. New component MP-9.5-C10 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 231: T16.6.1 Sample size and noise
**Goal**: The learner can study atom T16.6.1 "Sample size and noise" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 230
**Requirements**: ATM-T16.6.1
**Brief rows**: MP-7-T16-16, MP-7-T16-17, MP-3-34, MP-9.5-C12
**Success Criteria**:
  1. 3 micro-lessons ship (sample-size, noise-vs-signal, metric-card), each verified by a separate verifier
  2. Watch Gym mission: Watch 3 matches of a hot-streak striker: skill or luck?
  3. Write or speak: Write a metric card: how it is built, when it misleads, sample needed.; scout prompt: Find a player whose per-90 rests on fewer than 500 minutes.
  4. Practice: Drag the sample slider in the Metric Noise Lab.; assessment: Decide the minimum minutes to trust a given metric. (uncertainty-quantification, statistical-modelling)
  5. New component MP-9.5-C12 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 232: T16.6.2 Regression and metric stability
**Goal**: The learner can study atom T16.6.2 "Regression and metric stability" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 231
**Requirements**: ATM-T16.6.2
**Brief rows**: MP-7-T16-18, MP-7-T16-19
**Success Criteria**:
  1. 2 micro-lessons ship (regression-to-mean, stability-tests), each verified by a separate verifier
  2. Watch Gym mission: Track a team's over-performing finishing over 10 matches.
  3. Write or speak: Predict next season for a striker scoring far above his xG.; scout prompt: Find a player who regressed after a career year.
  4. Practice: Run a split-half test of a metric's stability on open data.; assessment: Explain why a league-leading save percentage is likely to fall. (uncertainty-quantification, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 233: T17.1.1 Reading a role's numbers
**Goal**: The learner can study atom T17.1.1 "Reading a role's numbers" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 232
**Requirements**: ATM-T17.1.1
**Brief rows**: MP-7-T17-00, MP-7-T17-09, MP-7-T17-10, MP-7-T17-11, MP-7-T17-12, MP-7-T17-36, MP-9.5-C14, MP-6.2-D12b-00, MP-6.2-D12b-01, MP-6.2-D12b-02, MP-6.2-D12b-03, MP-6.2-D12b-04, MP-6.2-D12b-05, MP-6.2-D12b-06, MP-6.2-D12b-07
**Success Criteria**:
  1. 4 micro-lessons ship (role-kpis, percentile-bands, number-to-action, secondary-stats), each verified by a separate verifier
  2. Watch Gym mission: Pick a PL player, watch 10 minutes, and link 3 actions to 3 stats.
  3. Write or speak: Write a role KPI card: 4 KPIs and why each matters.; scout prompt: Place one PL player on the percentile scale for his role.
  4. Practice: Explore one role in the Role KPI Explorer.; assessment: Classify 8 stats as key, secondary or misleading for a given role. (data-led-target-ranking, player-identification)
  5. New component MP-9.5-C14 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 234: T17.2.1 Goalkeepers by the numbers
**Goal**: The learner can study atom T17.2.1 "Goalkeepers by the numbers" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 233
**Requirements**: ATM-T17.2.1
**Brief rows**: MP-7-T17-01
**Success Criteria**:
  1. 3 micro-lessons ship (gk-shot-stopping, gk-sweeping-distribution, gk-misleading), each verified by a separate verifier
  2. Watch Gym mission: Watch a keeper for one half: saves, claims and passes.
  3. Write or speak: Write a keeper verdict using PSxG and distribution.; scout prompt: Compare two PL keepers on goals prevented.
  4. Practice: Set good, elite and worrying bands for 4 keeper metrics.; assessment: Pick the better keeper for a possession side and justify. (data-led-target-ranking, scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 235: T17.2.2 Centre-back types
**Goal**: The learner can study atom T17.2.2 "Centre-back types" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 234
**Requirements**: ATM-T17.2.2
**Brief rows**: MP-7-T17-02
**Success Criteria**:
  1. 3 micro-lessons ship (cb-types, cb-kpis, cb-misleading), each verified by a separate verifier
  2. Watch Gym mission: Watch a centre-back's line steps and covering runs for 15 minutes.
  3. Write or speak: Profile a PL ball-playing centre-back in 5 lines.; scout prompt: Find a centre-back whose progressive passing stands out.
  4. Practice: Match centre-back profiles to their stat signatures.; assessment: Choose a centre-back for a high line from 3 profiles. (data-led-target-ranking, scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 236: T17.2.3 Full-backs and wing-backs
**Goal**: The learner can study atom T17.2.3 "Full-backs and wing-backs" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 235
**Requirements**: ATM-T17.2.3
**Brief rows**: MP-7-T17-03
**Success Criteria**:
  1. 3 micro-lessons ship (fb-types, fb-kpis, fb-misleading), each verified by a separate verifier
  2. Watch Gym mission: Watch a full-back in and out of possession for one half.
  3. Write or speak: Profile an inverted full-back with 4 stats and 2 clips.; scout prompt: Find a PL wing-back who creates from wide.
  4. Practice: Sort full-backs into types from their stat signatures.; assessment: Pick the full-back type for a back-three system and justify. (data-led-target-ranking, scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 237: T17.2.4 The 6
**Goal**: The learner can study atom T17.2.4 "The 6" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 236
**Requirements**: ATM-T17.2.4
**Brief rows**: MP-7-T17-04
**Success Criteria**:
  1. 3 micro-lessons ship (six-types, six-kpis, six-invisible), each verified by a separate verifier
  2. Watch Gym mission: Watch a 6 for 15 minutes and log screening positions.
  3. Write or speak: Write a 6's verdict balancing ball-winning and passing.; scout prompt: Find a PL 6 whose value is mostly invisible in stats.
  4. Practice: Match 6 profiles to their stat signatures.; assessment: Choose a 6 for a counter-pressing team from 3 profiles. (data-led-target-ranking, scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 238: T17.3.1 The 8
**Goal**: The learner can study atom T17.3.1 "The 8" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 237
**Requirements**: ATM-T17.3.1
**Brief rows**: MP-7-T17-05
**Success Criteria**:
  1. 3 micro-lessons ship (eight-types, eight-kpis, eight-misleading), each verified by a separate verifier
  2. Watch Gym mission: Watch an 8's runs beyond the striker for one half.
  3. Write or speak: Profile a PL 8 with 4 stats and 2 clips.; scout prompt: Find a PL 8 who arrives in the box often.
  4. Practice: Sort 8 profiles by attacking and defending signature.; assessment: Pick the 8 who fits a possession side and justify. (data-led-target-ranking, scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 239: T17.3.2 The 10
**Goal**: The learner can study atom T17.3.2 "The 10" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 238
**Requirements**: ATM-T17.3.2
**Brief rows**: MP-7-T17-06
**Success Criteria**:
  1. 3 micro-lessons ship (ten-types, ten-kpis, ten-misleading), each verified by a separate verifier
  2. Watch Gym mission: Watch a 10 between the lines for 15 minutes.
  3. Write or speak: Write a 10's verdict with xA and progressive receptions.; scout prompt: Find a PL 10 whose creation beats his assists.
  4. Practice: Match 10 profiles to their stat signatures.; assessment: Choose a 10 for a pressing team from 3 profiles. (data-led-target-ranking, scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 240: T17.3.3 Wingers
**Goal**: The learner can study atom T17.3.3 "Wingers" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 239
**Requirements**: ATM-T17.3.3
**Brief rows**: MP-7-T17-07
**Success Criteria**:
  1. 3 micro-lessons ship (winger-types, winger-kpis, winger-misleading), each verified by a separate verifier
  2. Watch Gym mission: Watch a winger's 1v1s and track the end product.
  3. Write or speak: Profile a PL winger with 4 stats and 2 clips.; scout prompt: Find a PL winger whose box entries stand out.
  4. Practice: Sort wingers into types from their stat signatures.; assessment: Pick the winger who suits a low-possession team. (data-led-target-ranking, scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 241: T17.3.4 Strikers and their sub-roles
**Goal**: The learner can study atom T17.3.4 "Strikers and their sub-roles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 240
**Requirements**: ATM-T17.3.4
**Brief rows**: MP-7-T17-08
**Success Criteria**:
  1. 3 micro-lessons ship (striker-types, striker-kpis, striker-misleading), each verified by a separate verifier
  2. Watch Gym mission: Watch a striker's box movement and pressing for one half.
  3. Write or speak: Write a striker's verdict using xG per shot and pressing.; scout prompt: Find a PL striker whose goals far exceed his xG.
  4. Practice: Match strikers to sub-roles from their stat signatures.; assessment: Choose a striker for a direct team from 3 profiles. (data-led-target-ranking, scouting-reports, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 242: T17.4.1 Possession and team style
**Goal**: The learner can study atom T17.4.1 "Possession and team style" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 241
**Requirements**: ATM-T17.4.1
**Brief rows**: MP-7-T17-13, MP-7-T17-14
**Success Criteria**:
  1. 2 micro-lessons ship (possession-adjusted-defending, style-effects), each verified by a separate verifier
  2. Watch Gym mission: Watch a centre-back in a low block, then one in a high line.
  3. Write or speak: Explain how team style changes one defender's numbers.; scout prompt: Compare a defender's numbers before and after a transfer.
  4. Practice: Toggle team style on a defender profile and watch the percentiles move.; assessment: Adjust two defenders for possession and style, then rank them. (data-led-target-ranking, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 243: T17.4.2 League, game state, teammates
**Goal**: The learner can study atom T17.4.2 "League, game state, teammates" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 242
**Requirements**: ATM-T17.4.2
**Brief rows**: MP-7-T17-15, MP-7-T17-16, MP-7-T17-17
**Success Criteria**:
  1. 3 micro-lessons ship (league-strength, game-state-effects, teammate-effects), each verified by a separate verifier
  2. Watch Gym mission: Watch a player's touches while his team leads, then while it trails.
  3. Write or speak: Explain why a winger's numbers may drop after moving to a stronger league.; scout prompt: Find a player whose numbers changed when a key teammate left.
  4. Practice: Apply a league-strength factor to 3 imported players.; assessment: Predict how a player from a weaker league will translate, with caveats. (data-led-target-ranking, uncertainty-quantification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 244: T17.5.1 Defensive and passing fakes
**Goal**: The learner can study atom T17.5.1 "Defensive and passing fakes" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 243
**Requirements**: ATM-T17.5.1
**Brief rows**: MP-7-T17-18, MP-7-T17-19, MP-7-T17-20, MP-7-T17-24, MP-9.5-C15
**Success Criteria**:
  1. 3 micro-lessons ship (tackles-interceptions, pass-completion, dribbles-without-product), each verified by a separate verifier
  2. Watch Gym mission: Watch a high-tackle defender and spot the positioning errors behind the tackles.
  3. Write or speak: Debunk a '92% pass completion' headline in 4 lines.; scout prompt: Find a PL player with high dribbles and little end product.
  4. Practice: Investigate a striking stat in the Stat Lie Detector.; assessment: Decide whether 3 striking stats are real or misleading, with evidence. (data-led-target-ranking, scouting-reports)
  5. New component MP-9.5-C15 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 245: T17.5.2 Outcome versus expected
**Goal**: The learner can study atom T17.5.2 "Outcome versus expected" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 244
**Requirements**: ATM-T17.5.2
**Brief rows**: MP-7-T17-21, MP-7-T17-22, MP-7-T17-23
**Success Criteria**:
  1. 3 micro-lessons ship (assists-vs-xa, goals-vs-xg, clean-sheets), each verified by a separate verifier
  2. Watch Gym mission: Watch a striker's goals and rate how many were high-xG chances.
  3. Write or speak: Rebut 'he keeps clean sheets' for one defender.; scout prompt: Find a PL player whose goals ran far above xG last season.
  4. Practice: Plot goals against xG for 20 strikers and mark outliers.; assessment: Explain whether a striker's finishing over-performance will last. (data-led-target-ranking, uncertainty-quantification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 246: T17.5.3 Minutes, systems and radars
**Goal**: The learner can study atom T17.5.3 "Minutes, systems and radars" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 245
**Requirements**: ATM-T17.5.3
**Brief rows**: MP-7-T17-25, MP-7-T17-26, MP-7-T17-27, MP-7-T17-28, MP-9.5-C11
**Success Criteria**:
  1. 4 micro-lessons ship (distance-myths, tiny-minutes, system-stats, cherry-picked-radars), each verified by a separate verifier
  2. Watch Gym mission: Watch a high-distance player and judge if his running mattered.
  3. Write or speak: Explain how a comparison pool changed one radar.; scout prompt: Find a player whose numbers are mostly his team's system.
  4. Practice: Change the comparison pool in the Radar/Pizza Builder and watch the radar shift.; assessment: Spot what is wrong with 3 published-style radars. (data-led-target-ranking, stakeholder-presentation)
  5. New component MP-9.5-C11 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 247: T17.6.1 Skill or luck?
**Goal**: The learner can study atom T17.6.1 "Skill or luck?" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 246
**Requirements**: ATM-T17.6.1
**Brief rows**: MP-7-T17-29, MP-7-T17-30, MP-9.5-C17
**Success Criteria**:
  1. 2 micro-lessons ship (repeatable-stats, minutes-to-trust), each verified by a separate verifier
  2. Watch Gym mission: Watch a player's best and worst match and list which stats swung.
  3. Write or speak: Explain one stat's repeatability to a recruitment meeting.; scout prompt: Pick a breakout player and check if his key stat is repeatable.
  4. Practice: Read each stat's repeatability in the Signal vs Noise Meter.; assessment: Order 6 stats from most skill to most luck. (uncertainty-quantification, data-led-target-ranking)
  5. New component MP-9.5-C17 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 248: T17.6.2 Comparing two players properly
**Goal**: The learner can study atom T17.6.2 "Comparing two players properly" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 247
**Requirements**: ATM-T17.6.2
**Brief rows**: MP-7-T17-31, MP-7-T17-32, MP-9.5-C16
**Success Criteria**:
  1. 3 micro-lessons ship (same-role-same-context, honest-pool, argue-a-vs-b), each verified by a separate verifier
  2. Watch Gym mission: Watch two same-role PL players for 15 minutes each.
  3. Write or speak: Write why player A is better than B using numbers and pitch evidence.; scout prompt: Choose a fair comparison pool for a PL full-back.
  4. Practice: Argue a case in the Player vs Player Court and read the verdict.; assessment: Win a Player vs Player case scored by the rubric. (data-led-target-ranking, scouting-reports, stakeholder-presentation)
  5. New component MP-9.5-C16 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 249: T17.7.1 From numbers to a verdict
**Goal**: The learner can study atom T17.7.1 "From numbers to a verdict" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 248
**Requirements**: ATM-T17.7.1
**Brief rows**: MP-7-T17-33, MP-7-T17-34, MP-7-T17-35
**Success Criteria**:
  1. 3 micro-lessons ship (data-plus-video, role-scoring-model, what-data-cannot-see), each verified by a separate verifier
  2. Watch Gym mission: Watch a player's off-ball organisation and list what no stat captured.
  3. Write or speak: Write a final verdict combining a role score and 3 clips.; scout prompt: Name one PL leader whose value data misses.
  4. Practice: Weight KPIs into a role score and rank 10 players.; assessment: Defend a role-score weighting and name one blind spot. (data-led-target-ranking, statistical-modelling, character-and-fit-assessment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 250: T18.1.1 Python cell and StatsBomb data
**Goal**: The learner can study atom T18.1.1 "Python cell and StatsBomb data" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 249
**Requirements**: ATM-T18.1.1
**Brief rows**: MP-7-T18-00, MP-7-T18-01, MP-7-T18-02, MP-3-28, MP-9.5-C30, MP-6.2-D13-00, MP-10-10
**Success Criteria**:
  1. 3 micro-lessons ship (python-cell-tour, load-statsbomb, clean-events), each verified by a separate verifier
  2. Watch Gym mission: Watch a goal, then find its events in a loaded DataFrame.
  3. Write or speak: Write a 3-line comment explaining what your code loads.; scout prompt: Filter one player's events from a match.
  4. Practice: Load a StatsBomb open match in the Python Cell and count shots.; assessment: Load, clean and summarise one match's events without errors. (football-data-programming)
  5. New component MP-9.5-C30 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 251: T18.2.1 Shot maps and pass networks
**Goal**: The learner can study atom T18.2.1 "Shot maps and pass networks" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 250
**Requirements**: ATM-T18.2.1
**Brief rows**: MP-7-T18-03, MP-7-T18-04
**Success Criteria**:
  1. 2 micro-lessons ship (shot-map-code, pass-network-code), each verified by a separate verifier
  2. Watch Gym mission: Watch a half and predict where the shot map clusters.
  3. Write or speak: Write the chart caption a coach would read.; scout prompt: Plot one striker's shots and describe his zones.
  4. Practice: Build a shot map and a pass network for one match.; assessment: Produce a labelled shot map and a pass network that a checker validates. (football-data-programming, dashboard-building)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 252: T18.2.2 Radars and pizza charts
**Goal**: The learner can study atom T18.2.2 "Radars and pizza charts" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 251
**Requirements**: ATM-T18.2.2
**Brief rows**: MP-7-T18-05
**Success Criteria**:
  1. 2 micro-lessons ship (percentile-pool-code, radar-pizza-code), each verified by a separate verifier
  2. Watch Gym mission: Watch a player for 15 minutes and guess his highest percentile.
  3. Write or speak: Write a note on the comparison pool behind your radar.; scout prompt: Build a pizza for a PL player in his role pool.
  4. Practice: Compute percentiles from a local league table and draw a radar.; assessment: Make a radar with a stated, fair pool and minutes cut-off. (football-data-programming, data-led-target-ranking)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 253: T18.3.1 Build an xG model
**Goal**: The learner can study atom T18.3.1 "Build an xG model" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 252
**Requirements**: ATM-T18.3.1
**Brief rows**: MP-7-T18-06
**Success Criteria**:
  1. 3 micro-lessons ship (xg-features-code, xg-logistic, xg-evaluate), each verified by a separate verifier
  2. Watch Gym mission: Watch 5 shots and compare your model with the provider xG.
  3. Write or speak: Write a model card: features, data, calibration, limits.; scout prompt: Score one striker's shots with your model.
  4. Practice: Train a logistic xG model on open shots and plot calibration.; assessment: Report log loss and a calibration plot for your xG model. (statistical-modelling, football-data-programming)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 254: T18.3.2 Compute xT
**Goal**: The learner can study atom T18.3.2 "Compute xT" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 253
**Requirements**: ATM-T18.3.2
**Brief rows**: MP-7-T18-07
**Success Criteria**:
  1. 2 micro-lessons ship (xt-grid-code, xt-iterate), each verified by a separate verifier
  2. Watch Gym mission: Watch one possession and estimate xT added per action.
  3. Write or speak: Explain your xT grid choices in 4 lines.; scout prompt: Rank one team's players by xT added.
  4. Practice: Compute an xT grid from open events and plot it.; assessment: Reproduce xT values within tolerance of a reference. (statistical-modelling, football-data-programming)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 255: T18.3.3 Pitch control from tracking
**Goal**: The learner can study atom T18.3.3 "Pitch control from tracking" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 254
**Requirements**: ATM-T18.3.3
**Brief rows**: MP-7-T18-08, MP-3-29
**Success Criteria**:
  1. 2 micro-lessons ship (load-tracking-code, pitch-control-code), each verified by a separate verifier
  2. Watch Gym mission: Watch a frame sequence and predict the control surface.
  3. Write or speak: Explain one modelling assumption of your pitch control.; scout prompt: Track one runner's controlled area over 5 seconds.
  4. Practice: Load open tracking frames and compute a pitch-control surface.; assessment: Match the reference surface for a given frame within tolerance. (tracking-data-handling, football-data-programming)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 256: T18.4.1 Labs on your local data
**Goal**: The learner can study atom T18.4.1 "Labs on your local data" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 255
**Requirements**: ATM-T18.4.1
**Brief rows**: MP-7-T18-09
**Success Criteria**:
  1. 2 micro-lessons ship (local-data-connect, local-data-replicate), each verified by a separate verifier
  2. Watch Gym mission: Watch a match from your local set and check its events load correctly.
  3. Write or speak: Write a data note: source, licence, coverage, gaps.; scout prompt: Rebuild one shot map for a PL player from your local data.
  4. Practice: Point a lab at a local data folder and re-run the xG notebook.; assessment: Reproduce one earlier lab on local data and explain any differences. (football-data-programming, data-pipeline-ownership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 257: T19.1.1 Classification and regression
**Goal**: The learner can study atom T19.1.1 "Classification and regression" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 256
**Requirements**: ATM-T19.1.1
**Brief rows**: MP-7-T19-00, MP-7-T19-C1-00, MP-7-T19-C1-01, MP-7-T19-C1-02, MP-3-91, MP-9.5-C42, MP-1-09, MP-6.2-D20d-00, MP-6.2-D20d-01, MP-6.2-D20d-02, MP-6.2-D20d-03, MP-6.2-D20d-04, MP-6.2-D20d-05
**Success Criteria**:
  1. 3 micro-lessons ship (classification, regression, features-and-targets), each verified by a separate verifier
  2. Watch Gym mission: Watch 10 shots and label each goal or no goal before the reveal.
  3. Write or speak: Explain the difference between classification and regression with football examples.; scout prompt: Pick a target to predict for a player and list 3 features.
  4. Practice: Train a shot classifier in the ML Model Lab and inspect errors.; assessment: Choose the right model type for 5 football questions. (statistical-modelling)
  5. New component MP-9.5-C42 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 258: T19.1.2 Clustering players into roles
**Goal**: The learner can study atom T19.1.2 "Clustering players into roles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 257
**Requirements**: ATM-T19.1.2
**Brief rows**: MP-7-T19-C1-03, MP-7-T19-C1-04
**Success Criteria**:
  1. 3 micro-lessons ship (clustering, similarity, worked-projection), each verified by a separate verifier
  2. Watch Gym mission: Watch two players from the same cluster and list shared habits.
  3. Write or speak: Name and describe each cluster in one line.; scout prompt: Find the closest statistical match to a PL player.
  4. Practice: Cluster midfielders on 6 features and name the clusters.; assessment: Explain why a cluster is a role hypothesis, not a fact. (statistical-modelling, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 259: T19.2.1 Projection, ageing and translation
**Goal**: The learner can study atom T19.2.1 "Projection, ageing and translation" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 258
**Requirements**: ATM-T19.2.1
**Brief rows**: MP-7-T19-C2-00, MP-7-T19-C2-01, MP-7-T19-C2-02, MP-3-85
**Success Criteria**:
  1. 3 micro-lessons ship (ageing-curves, player-projection, league-translation), each verified by a separate verifier
  2. Watch Gym mission: Watch a 30-year-old's sprints now and three seasons ago.
  3. Write or speak: Write a projection note for a player's next two seasons.; scout prompt: Find a player whose output fell after age 30.
  4. Practice: Fit an ageing curve and project one player.; assessment: Project a player from a weaker league and state the uncertainty. (statistical-modelling, uncertainty-quantification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 260: T19.2.2 Valuation and similarity search
**Goal**: The learner can study atom T19.2.2 "Valuation and similarity search" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 259
**Requirements**: ATM-T19.2.2
**Brief rows**: MP-7-T19-C2-03, MP-7-T19-C2-05
**Success Criteria**:
  1. 2 micro-lessons ship (valuation-models, similarity-search), each verified by a separate verifier
  2. Watch Gym mission: Watch a replacement candidate and the departing player side by side.
  3. Write or speak: Write a valuation note: model value, market value, gap.; scout prompt: Find 3 similar players to a departing PL player.
  4. Practice: Run a similarity search and filter by age and cost band.; assessment: Explain why a model value and a fee differ for one transfer. (data-led-target-ranking, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 261: T19.2.3 Injury-risk and match models
**Goal**: The learner can study atom T19.2.3 "Injury-risk and match models" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 260
**Requirements**: ATM-T19.2.3
**Brief rows**: MP-7-T19-C2-04, MP-7-T19-C2-06
**Success Criteria**:
  1. 3 micro-lessons ship (injury-risk-models, team-strength-models, match-outcome), each verified by a separate verifier
  2. Watch Gym mission: Watch a mismatch on paper that ended in an upset; what did the model miss?
  3. Write or speak: Write why injury 'prediction' claims need caution.; scout prompt: Check a team's rating against its points.
  4. Practice: Build a simple Elo table for one PL season.; assessment: Judge an injury-risk model claim for evidence and limits. (statistical-modelling, injury-prevention-and-return-to-play)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 262: T19.3.1 Learning from tracking data
**Goal**: The learner can study atom T19.3.1 "Learning from tracking data" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 261
**Requirements**: ATM-T19.3.1
**Brief rows**: MP-7-T19-C3-00, MP-7-T19-C3-01, MP-7-T19-C3-02, MP-7-T19-C3-03, MP-7-T19-C3-04
**Success Criteria**:
  1. 4 micro-lessons ship (pitch-control-learned, epv-learned, run-detection, press-detection), each verified by a separate verifier
  2. Watch Gym mission: Watch 5 attacks and tag every off-ball run before seeing the model's tags.
  3. Write or speak: Explain to a coach what an automatic press detector can tell him.; scout prompt: Count one forward's detected runs in a match.
  4. Practice: Compare your run tags with a detector's output.; assessment: Name one failure case for automatic run or press detection. (tracking-data-handling, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 263: T19.3.2 Graph and sequence models
**Goal**: The learner can study atom T19.3.2 "Graph and sequence models" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 262
**Requirements**: ATM-T19.3.2
**Brief rows**: MP-7-T19-C3-05, MP-7-T19-C3-06
**Success Criteria**:
  1. 2 micro-lessons ship (gnn-tracking, sequence-models), each verified by a separate verifier
  2. Watch Gym mission: Watch a frame and draw players as nodes and passing options as edges.
  3. Write or speak: Explain why a graph suits a football frame.; scout prompt: Find a sequence pattern in one team's possessions.
  4. Practice: Inspect a precomputed graph model prediction on a frame.; assessment: Explain what a sequence model predicts and one way it fails. (statistical-modelling, tracking-data-handling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 264: T19.4.1 How broadcast tracking works
**Goal**: The learner can study atom T19.4.1 "How broadcast tracking works" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 263
**Requirements**: ATM-T19.4.1
**Brief rows**: MP-7-T19-C4-00, MP-7-T19-C4-01, MP-7-T19-C4-02, MP-3-92, MP-9.5-C43
**Success Criteria**:
  1. 3 micro-lessons ship (detection, homography, tracking-errors), each verified by a separate verifier
  2. Watch Gym mission: Watch a broadcast clip and mark when players leave the camera view.
  3. Write or speak: Explain homography to a coach in 3 lines.; scout prompt: Locate one player's pitch position from a broadcast frame.
  4. Practice: Map 4 pitch landmarks in the Computer Vision Demo and project players.; assessment: Explain two error sources in broadcast tracking. (tracking-data-handling)
  5. New component MP-9.5-C43 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 265: T19.4.2 Open computer-vision tools lab
**Goal**: The learner can study atom T19.4.2 "Open computer-vision tools lab" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 264
**Requirements**: ATM-T19.4.2
**Brief rows**: MP-7-T19-C4-03, MP-7-T19-C4-04
**Success Criteria**:
  1. 2 micro-lessons ship (open-cv-repos, frames-lab), each verified by a separate verifier
  2. Watch Gym mission: Watch 3 sample frames and predict the detections.
  3. Write or speak: Write a tool note: repo, licence, last update, what it does.; scout prompt: Track one player across 3 frames.
  4. Practice: Run the precomputed detection lab and fix one wrong homography point.; assessment: Pick a vision tool for a club project and justify on licence and upkeep. (tracking-data-handling, football-data-programming)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 266: T19.5.1 LLMs drafting reports
**Goal**: The learner can study atom T19.5.1 "LLMs drafting reports" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 265
**Requirements**: ATM-T19.5.1
**Brief rows**: MP-7-T19-C5-00, MP-7-T19-C5-01, MP-3-93, MP-9.5-C44
**Success Criteria**:
  1. 3 micro-lessons ship (llm-basics, llm-draft-report, fact-check-draft), each verified by a separate verifier
  2. Watch Gym mission: Watch a match, then compare an LLM summary with your own notes.
  3. Write or speak: Correct an LLM-drafted scouting report and mark each fix.; scout prompt: Check 5 stats in an AI draft against the source data.
  4. Practice: Catch hallucinations in the AI Scout Assistant Lab.; assessment: Find every factual error in an AI-drafted opposition report. (scouting-reports, stakeholder-presentation)
  5. New component MP-9.5-C44 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 267: T19.5.2 Searching players and video
**Goal**: The learner can study atom T19.5.2 "Searching players and video" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 266
**Requirements**: ATM-T19.5.2
**Brief rows**: MP-7-T19-C5-02, MP-7-T19-C5-03
**Success Criteria**:
  1. 2 micro-lessons ship (nl-player-search, video-search), each verified by a separate verifier
  2. Watch Gym mission: Search for 'centre-backs who carry the ball' and check the results on video.
  3. Write or speak: Write a precise search query for a recruitment brief.; scout prompt: Run one natural-language search and verify the top result.
  4. Practice: Turn a vague request into a filtered query over a player table.; assessment: Explain why a search result list is a shortlist, not a verdict. (player-identification, data-led-target-ranking)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 268: T19.5.3 AI agents in recruitment
**Goal**: The learner can study atom T19.5.3 "AI agents in recruitment" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 267
**Requirements**: ATM-T19.5.3
**Brief rows**: MP-7-T19-C5-04
**Success Criteria**:
  1. 3 micro-lessons ship (what-agents-are, recruitment-agent-workflow, human-in-loop), each verified by a separate verifier
  2. Watch Gym mission: Watch a shortlisted player that an agent workflow surfaced and verify one claim.
  3. Write or speak: Map a recruitment workflow and mark which steps an agent may do.; scout prompt: Review an agent's shortlist and drop one wrong fit.
  4. Practice: Design an agent workflow with checkpoints for human approval.; assessment: Name the decisions an agent must never make alone in recruitment. (scouting-network-management, data-led-target-ranking, model-deployment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 269: T19.5.4 Hallucination, bias, over-trust
**Goal**: The learner can study atom T19.5.4 "Hallucination, bias, over-trust" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 268
**Requirements**: ATM-T19.5.4
**Brief rows**: MP-7-T19-C5-05, MP-7-T19-C5-06, MP-7-T19-C5-07, MP-3-94
**Success Criteria**:
  1. 4 micro-lessons ship (hallucinated-stats, ai-bias, over-trust, tool-limits), each verified by a separate verifier
  2. Watch Gym mission: Watch the clip behind an AI claim and judge if the claim holds.
  3. Write or speak: Write an AI-use policy for an analysis department in 6 lines.; scout prompt: Find one biased pattern in an AI's player descriptions.
  4. Practice: Audit 10 AI statements: true, false or unverifiable.; assessment: Explain three failure modes of football AI tools with one example each. (uncertainty-quantification, model-deployment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 270: T19.6.1 Validation and leakage
**Goal**: The learner can study atom T19.6.1 "Validation and leakage" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 269
**Requirements**: ATM-T19.6.1
**Brief rows**: MP-7-T19-C6-00, MP-7-T19-C6-01, MP-7-T19-C6-02
**Success Criteria**:
  1. 2 micro-lessons ship (validation, leakage), each verified by a separate verifier
  2. Watch Gym mission: Watch a goal and list data that would leak the outcome into a model.
  3. Write or speak: Write a validation plan split by season, not by random row.; scout prompt: Spot the leaked feature in a player-rating model.
  4. Practice: Retrain the ML Lab model with a time split and compare scores.; assessment: Find the leakage in 3 model descriptions. (statistical-modelling, model-deployment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 271: T19.6.2 Calibration, uncertainty, coach usefulness
**Goal**: The learner can study atom T19.6.2 "Calibration, uncertainty, coach usefulness" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 270
**Requirements**: ATM-T19.6.2
**Brief rows**: MP-7-T19-C6-03, MP-7-T19-C6-04, MP-7-T19-C6-05
**Success Criteria**:
  1. 3 micro-lessons ship (calibration, uncertainty, useful-to-coach), each verified by a separate verifier
  2. Watch Gym mission: Watch a match and check how often 70% predictions came true.
  3. Write or speak: Present a model result with an honest range in 3 lines.; scout prompt: Rate a model output on whether a coach could act on it.
  4. Practice: Plot a calibration curve and add uncertainty bands.; assessment: Decide if a model is ready for staff, with a usefulness checklist. (uncertainty-quantification, cross-discipline-translation, model-deployment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 272: T19.7.1 Player data rights and GDPR
**Goal**: The learner can study atom T19.7.1 "Player data rights and GDPR" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 271
**Requirements**: ATM-T19.7.1
**Brief rows**: MP-7-T19-C7-00, MP-7-T19-C7-01, MP-7-T19-C7-02
**Success Criteria**:
  1. 3 micro-lessons ship (player-data-rights, gdpr-basics, special-category), each verified by a separate verifier
  2. Watch Gym mission: Watch a broadcast data graphic and list the personal data it shows.
  3. Write or speak: Write a lawful-basis note for storing scouting data.; scout prompt: List personal data a scouting report holds.
  4. Practice: Classify 10 data items as personal, special category or neither.; assessment: Explain how GDPR limits a club storing player health data. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 273: T19.7.2 Wearable consent and fairness
**Goal**: The learner can study atom T19.7.2 "Wearable consent and fairness" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 272
**Requirements**: ATM-T19.7.2
**Brief rows**: MP-7-T19-C7-03, MP-7-T19-C7-04
**Success Criteria**:
  1. 2 micro-lessons ship (wearable-consent, fairness-scouting), each verified by a separate verifier
  2. Watch Gym mission: Watch a training clip with GPS vests and list what the data could reveal.
  3. Write or speak: Draft a plain-language consent note for wearable data.; scout prompt: Check whether a scouting model under-rates players from smaller leagues.
  4. Practice: Audit a scouting model's results by league and age group.; assessment: Identify bias in a scouting model and propose one fix. (regulatory-compliance, player-welfare-and-safeguarding, data-led-target-ranking)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 274: T19.8.1 Scouting-model portfolio piece
**Goal**: The learner can study atom T19.8.1 "Scouting-model portfolio piece" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 273
**Requirements**: ATM-T19.8.1
**Brief rows**: MP-7-T19-01
**Success Criteria**:
  1. 2 micro-lessons ship (portfolio-scope, portfolio-writeup), each verified by a separate verifier
  2. Watch Gym mission: Watch the model's top 3 targets and confirm or reject each on video.
  3. Write or speak: Write the portfolio write-up: question, data, model, validation, limits.; scout prompt: Present one target from your model with clips and numbers.
  4. Practice: Package the model, notebook and write-up as a portfolio piece.; assessment: The write-up passes the rubric on method, honesty and usefulness. (statistical-modelling, data-led-target-ranking, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 275: T40.1.1 Data and video vendor map
**Goal**: The learner can study atom T40.1.1 "Data and video vendor map" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 274
**Requirements**: ATM-T40.1.1
**Brief rows**: BB-T40-00, BB-T40-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (event-and-tracking-vendors, video-and-scouting-platforms, what-each-sells-and-who-buys-it), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where data and video vendor map shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing data and video vendor map, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether data and video vendor map changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about data and video vendor map from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why data and video vendor map matters to a sporting director and give one example. (video-analysis-tooling, data-pipeline-ownership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 276: T40.2.1 Integration, APIs and data ownership
**Goal**: The learner can study atom T40.2.1 "Integration, APIs and data ownership" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 275
**Requirements**: ATM-T40.2.1
**Brief rows**: BB-T40-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (integration-patterns, api-limits, ownership-clauses), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where integration, apis and data ownership shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing integration, apis and data ownership, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether integration, apis and data ownership changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about integration, apis and data ownership from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why integration, apis and data ownership matters to a sporting director and give one example. (video-analysis-tooling, data-pipeline-ownership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 277: T40.3.1 Evaluating accuracy and licences
**Goal**: The learner can study atom T40.3.1 "Evaluating accuracy and licences" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 276
**Requirements**: ATM-T40.3.1
**Brief rows**: BB-T40-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (accuracy-tests-you-can-run, coverage-and-definitions, exit-cost-and-lock-in), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where evaluating accuracy and licences shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing evaluating accuracy and licences, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether evaluating accuracy and licences changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about evaluating accuracy and licences from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why evaluating accuracy and licences matters to a sporting director and give one example. (video-analysis-tooling, data-pipeline-ownership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 278: T40.3.2 Pricing and contract terms
**Goal**: The learner can study atom T40.3.2 "Pricing and contract terms" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 277
**Requirements**: ATM-T40.3.2
**Brief rows**: BB-T40-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (how-vendors-price, contract-terms-to-challenge, negotiating-a-renewal), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of pricing and contract terms.
  3. Write or speak: Write a one-paragraph note to a board member explaining pricing and contract terms and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what pricing and contract terms would change in how you judge it.
  4. Practice: Practice: fill a worked table for pricing and contract terms using a made-up club with round numbers.; assessment: Explain in three sentences why pricing and contract terms matters to a sporting director and give one example. (video-analysis-tooling, data-pipeline-ownership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 279: T40.4.1 Build versus buy
**Goal**: The learner can study atom T40.4.1 "Build versus buy" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 278
**Requirements**: ATM-T40.4.1
**Brief rows**: BB-T40-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (team-size-and-skills, what-to-build-first, benchmark-with-open-data), each verified by a separate verifier
  2. Watch Gym mission: Open a short open-data replay and find where build versus buy shows in both the clip and the numbers.
  3. Write or speak: Write a three-line caption for a chart showing build versus buy, naming one limit of the data.; scout prompt: Scout prompt: pick one player or team and check whether build versus buy changes the story told by the headline numbers.
  4. Practice: Practice: compute or read one number about build versus buy from a small open dataset and state its uncertainty.; assessment: Explain in three sentences why build versus buy matters to a sporting director and give one example. (video-analysis-tooling, data-pipeline-ownership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 280: T20.1.1 The head of data role
**Goal**: The learner can study atom T20.1.1 "The head of data role" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 279
**Requirements**: ATM-T20.1.1
**Brief rows**: MP-7-T20-00, MP-7-T20-C1-00, MP-7-T20-C1-01, MP-7-T20-C1-02, MP-7-T20-C1-03, MP-7.1-07, MP-6.2-D20e-00, MP-6.3-B-04
**Success Criteria**:
  1. 3 micro-lessons ship (what-head-of-data-does, who-data-reports-to, data-role-by-club-type), each verified by a separate verifier
  2. Watch Gym mission: Watch a broadcast data segment and list three club questions it could not answer.
  3. Write or speak: Write a 5-line role card for a head of data at a selling club.; scout prompt: Which data question would a scout ask this department about one player?
  4. Practice: Place the head of data on a blank org chart for two club types and draw the reporting lines.; assessment: Given three club profiles, pick the remit and reporting line that fits each and justify one. (department-leadership, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 281: T20.2.1 Buying data and build versus buy
**Goal**: The learner can study atom T20.2.1 "Buying data and build versus buy" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 280
**Requirements**: ATM-T20.2.1
**Brief rows**: MP-7-T20-C2-00, MP-7-T20-C2-01, MP-7-T20-C2-02, MP-7-T20-C2-06, MP-9.5-C45
**Success Criteria**:
  1. 3 micro-lessons ship (four-kinds-of-data, data-contracts-and-costs, build-versus-buy), each verified by a separate verifier
  2. Watch Gym mission: Watch one attack and list which data type (event, tracking, physical) would capture each action.
  3. Write or speak: Write a one-page memo recommending one provider mix for a mid-table PL club.; scout prompt: Which provider would show a scout a full-back's off-ball running?
  4. Practice: In the Data Department Builder, spend a fixed budget on providers and tools and see which questions unlock.; assessment: Match five club questions to the cheapest data type that answers each, and name one build-versus-buy trade-off. (data-pipeline-ownership, club-budgeting)
  5. New component MP-9.5-C45 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 282: T20.2.2 Warehouse, pipelines and dashboards
**Goal**: The learner can study atom T20.2.2 "Warehouse, pipelines and dashboards" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 281
**Requirements**: ATM-T20.2.2
**Brief rows**: MP-7-T20-C2-03, MP-7-T20-C2-04, MP-7-T20-C2-05, MP-3-86, MP-7.1-18
**Success Criteria**:
  1. 4 micro-lessons ship (warehouse-and-pipelines, apis-in-a-club, internal-dashboards, the-data-engineer), each verified by a separate verifier
  2. Watch Gym mission: Watch 10 minutes and note what a coach would want refreshed on a dashboard by Monday morning.
  3. Write or speak: Write a 4-step pipeline diagram caption: provider to warehouse to model to dashboard.; scout prompt: What dashboard tile would a chief scout open first each week?
  4. Practice: Sketch a data flow from a provider API to a scouting dashboard, naming each step's owner.; assessment: Order the pipeline steps and identify where a stale-data failure would be caught. (data-pipeline-ownership, dashboard-building, model-deployment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 283: T20.3.1 Building the data team
**Goal**: The learner can study atom T20.3.1 "Building the data team" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 282
**Requirements**: ATM-T20.3.1
**Brief rows**: MP-7-T20-C3-00, MP-7-T20-C3-01, MP-7-T20-C3-02, MP-7-T20-C3-03, MP-3-64
**Success Criteria**:
  1. 3 micro-lessons ship (hiring-data-people, data-team-structures, research-versus-operations), each verified by a separate verifier
  2. Watch Gym mission: Watch a match segment and split the follow-up work into a research task and an operations task.
  3. Write or speak: Write a hiring brief for the first two hires in a new club data department.; scout prompt: Which hire would most help recruitment scale its coverage?
  4. Practice: Allocate a 6-person team's week between match-week operations and research and defend the split.; assessment: Given a club strategy, choose a team structure and research/operations split and explain the risk. (staff-appointment, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 284: T20.4.1 Winning the coach over
**Goal**: The learner can study atom T20.4.1 "Winning the coach over" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 283
**Requirements**: ATM-T20.4.1
**Brief rows**: MP-7-T20-C4-00, MP-7-T20-C4-01, MP-3-87
**Success Criteria**:
  1. 2 micro-lessons ship (what-coaches-need, one-insight-one-clip), each verified by a separate verifier
  2. Watch Gym mission: Watch a set-piece sequence and pick the single clip that would sell a data insight to the coach.
  3. Write or speak: Speak a 60-second pitch of one model finding to a sceptical head coach.; scout prompt: How would you show a coach that a target fits his pressing rules?
  4. Practice: Turn a chart into one coach-ready sentence plus one clip.; assessment: Rewrite a technical finding as a coach briefing and say what action it asks for. (cross-discipline-translation, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 285: T20.4.2 Sporting director, recruitment, medical
**Goal**: The learner can study atom T20.4.2 "Sporting director, recruitment, medical" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 284
**Requirements**: ATM-T20.4.2
**Brief rows**: MP-7-T20-C4-02, MP-7-T20-C4-03, MP-7-T20-C4-04
**Success Criteria**:
  1. 3 micro-lessons ship (data-and-the-sporting-director, data-and-recruitment, data-and-medical), each verified by a separate verifier
  2. Watch Gym mission: Watch a player across one half and note one data point each for the SD, recruitment and medical.
  3. Write or speak: Write three one-line asks, one from each stakeholder, and the data answer to each.; scout prompt: What would recruitment ask data to check before a live scouting trip?
  4. Practice: Map each stakeholder to their decision, their deadline and the data product they need.; assessment: Given a request from each stakeholder, prioritise them and justify the order. (cross-discipline-translation, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 286: T20.4.3 Models into decisions
**Goal**: The learner can study atom T20.4.3 "Models into decisions" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 285
**Requirements**: ATM-T20.4.3
**Brief rows**: MP-7-T20-C4-05, MP-7-T20-C4-07
**Success Criteria**:
  1. 2 micro-lessons ship (from-model-to-decision, showing-uncertainty), each verified by a separate verifier
  2. Watch Gym mission: Watch a striker's chances and compare your gut ranking with an xG ranking.
  3. Write or speak: Write a decision note that gives a range, not a point estimate.; scout prompt: How confident should a scout be in a 600-minute sample?
  4. Practice: Redraw a single-number chart as a range chart and add a plain-language confidence line.; assessment: Choose the best of three ways to present a model output with uncertainty and explain why. (uncertainty-quantification, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 287: T20.4.4 Why analytics gets ignored
**Goal**: The learner can study atom T20.4.4 "Why analytics gets ignored" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 286
**Requirements**: ATM-T20.4.4
**Brief rows**: MP-7-T20-C4-06, MP-7-T20-C4-08
**Success Criteria**:
  1. 2 micro-lessons ship (earning-trust, ignored-analytics-fixes), each verified by a separate verifier
  2. Watch Gym mission: Watch a goal conceded and decide if a data warning about it would have been heard before the match.
  3. Write or speak: Speak a 60-second post-mortem on a model the coach ignored.; scout prompt: What would make a chief scout trust a data-led shortlist?
  4. Practice: Sort ten adoption failures into trust, timing, format or relevance, and pick one fix each.; assessment: Diagnose why a described analytics project was ignored and propose two fixes. (cross-discipline-translation, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 288: T20.5.1 Research agenda and impact
**Goal**: The learner can study atom T20.5.1 "Research agenda and impact" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 287
**Requirements**: ATM-T20.5.1
**Brief rows**: MP-7-T20-C5-00, MP-7-T20-C5-01, MP-7-T20-C5-02, MP-7-T20-C5-03
**Success Criteria**:
  1. 3 micro-lessons ship (problems-that-matter, quick-wins-long-projects, measuring-department-impact), each verified by a separate verifier
  2. Watch Gym mission: Watch a match and list three questions the club would pay to answer.
  3. Write or speak: Write a one-page season research agenda with two quick wins and one long project.; scout prompt: Which research project would most improve scouting hit rate?
  4. Practice: Score candidate projects on value, cost and time on a 2x2 and pick a season plan.; assessment: Rank five projects for a selling club and define one impact metric for the department. (statistical-modelling, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 289: T20.6.1 Liverpool's research team
**Goal**: The learner can study atom T20.6.1 "Liverpool's research team" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 288
**Requirements**: ATM-T20.6.1
**Brief rows**: MP-7-T20-C6-00, MP-7-T20-C6-01
**Success Criteria**:
  1. 2 micro-lessons ship (liverpool-research-story, separating-myth-from-record), each verified by a separate verifier
  2. Watch Gym mission: Watch a Liverpool 2019/20 goal and note which part a pitch-control model would explain.
  3. Write or speak: Write a 5-line fact card on the department, each line with a source.; scout prompt: Which signing is publicly linked to the research team, and how strong is that evidence?
  4. Practice: Build a timeline of public facts and mark each verified or reported.; assessment: Separate verified facts from reported claims in a short case text. (department-leadership, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 290: T20.6.2 Brentford, Brighton and others
**Goal**: The learner can study atom T20.6.2 "Brentford, Brighton and others" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 289
**Requirements**: ATM-T20.6.2
**Brief rows**: MP-7-T20-C6-02, MP-7-T20-C6-03, MP-7-T20-C6-04
**Success Criteria**:
  1. 3 micro-lessons ship (brentford-data-model, brighton-data-model, other-data-departments), each verified by a separate verifier
  2. Watch Gym mission: Watch a Brentford set piece and note what data would have helped design it.
  3. Write or speak: Write a comparison table of two departments, sourced line by line.; scout prompt: Where would each club look for its next undervalued player?
  4. Practice: Fill a comparison grid: size, reporting line, public outputs, evidence quality.; assessment: Compare two public data-department models and say which fits a given club. (department-leadership, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 291: T21.5.1 Youth scouting and relative age
**Goal**: The learner can study atom T21.5.1 "Youth scouting and relative age" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 290
**Requirements**: ATM-T21.5.1
**Brief rows**: MP-7-T21-16, MP-7-T21-17
**Success Criteria**:
  1. 2 micro-lessons ship (scouting-youth-players, relative-age-effect-scouting), each verified by a separate verifier
  2. Watch Gym mission: Watch a youth match and note birth quarter (if listed) against who stands out.
  3. Write or speak: Write a 3-line warning about an early-maturing standout.; scout prompt: Is this 14-year-old good, or just born in September?
  4. Practice: Plot a squad's birth months on a 12-bar chart and read the skew.; assessment: Interpret a birth-month chart and say how it should change a scouting decision. (player-identification, player-pathway-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 292: T22.1.1 Squad mapping
**Goal**: The learner can study atom T22.1.1 "Squad mapping" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 291
**Requirements**: ATM-T22.1.1
**Brief rows**: MP-7-T22-00, MP-7-T22-01, MP-3-46, MP-9.5-C18, MP-6.2-D14-08, MP-6.2-D14-09, MP-6.2-D14-10
**Success Criteria**:
  1. 2 micro-lessons ship (what-a-squad-map-is, depth-and-contract-view), each verified by a separate verifier
  2. Watch Gym mission: Watch a match and place every player used onto a position-and-role depth chart.
  3. Write or speak: Write the three biggest squad gaps in one line each.; scout prompt: Which position will be empty first in two seasons?
  4. Practice: Build a squad map in the Squad Planner for a real PL club using public data.; assessment: Read a squad map and name the priority signing position with reasons. (squad-planning)
  5. New component MP-9.5-C18 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 293: T22.1.2 Role profiles and player DNA
**Goal**: The learner can study atom T22.1.2 "Role profiles and player DNA" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 292
**Requirements**: ATM-T22.1.2
**Brief rows**: MP-7-T22-02, MP-7-T22-03, MP-3-47
**Success Criteria**:
  1. 2 micro-lessons ship (role-profiles, club-player-dna), each verified by a separate verifier
  2. Watch Gym mission: Watch a full-back and check him against a written role profile.
  3. Write or speak: Write a one-page role profile for one position at one club.; scout prompt: Does the target fit the DNA, or only the position?
  4. Practice: Turn a game-model principle into 5 measurable profile traits.; assessment: Write profile traits for a role and match two candidates against them. (playing-style-definition, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 294: T22.2.1 Data-led shortlists
**Goal**: The learner can study atom T22.2.1 "Data-led shortlists" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 293
**Requirements**: ATM-T22.2.1
**Brief rows**: MP-7-T22-04, MP-3-14, MP-7.1-17
**Success Criteria**:
  1. 2 micro-lessons ship (filters-to-shortlist, the-recruitment-analyst), each verified by a separate verifier
  2. Watch Gym mission: Watch the top 2 names from a data filter and say if the numbers match the eye.
  3. Write or speak: Write a shortlist note: 5 names, one line each.; scout prompt: Which filter would hide a great player?
  4. Practice: Filter a public dataset for a role profile and cut it to 5 names.; assessment: Build a defensible shortlist from given data and flag one filter bias. (data-led-target-ranking, player-identification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 295: T22.2.2 Similarity and league strength
**Goal**: The learner can study atom T22.2.2 "Similarity and league strength" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 294
**Requirements**: ATM-T22.2.2
**Brief rows**: MP-7-T22-05, MP-7-T22-06, MP-3-49, MP-3-50
**Success Criteria**:
  1. 2 micro-lessons ship (player-similarity, league-strength), each verified by a separate verifier
  2. Watch Gym mission: Watch a "similar player" pair and list what the numbers missed.
  3. Write or speak: Write two lines on why a stat drops when a player moves to the PL.; scout prompt: Is this Eredivisie winger PL-ready after adjustment?
  4. Practice: Adjust three players' output for league strength using a given factor table.; assessment: Explain why two "similar" players differ and adjust one stat for league strength. (data-led-target-ranking)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 296: T22.2.3 Age curves
**Goal**: The learner can study atom T22.2.3 "Age curves" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 295
**Requirements**: ATM-T22.2.3
**Brief rows**: MP-7-T22-07, MP-3-51
**Success Criteria**:
  1. 2 micro-lessons ship (age-curves-by-position, buying-on-the-curve), each verified by a separate verifier
  2. Watch Gym mission: Watch a 29-year-old and a 23-year-old in the same role and predict both in three years.
  3. Write or speak: Write a one-line age-curve warning for a target.; scout prompt: Where on the age curve is this target, and is the club paying for the past?
  4. Practice: Plot five targets on a position age curve and mark buy, hold and avoid zones.; assessment: Read an age curve and choose between two targets of different ages. (data-led-target-ranking, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 297: T22.3.1 The recruitment workflow
**Goal**: The learner can study atom T22.3.1 "The recruitment workflow" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 296
**Requirements**: ATM-T22.3.1
**Brief rows**: MP-7-T22-08, MP-3-48
**Success Criteria**:
  1. 2 micro-lessons ship (six-stage-workflow, where-workflows-break), each verified by a separate verifier
  2. Watch Gym mission: Watch a target on video, then list what the live stage must still confirm.
  3. Write or speak: Write a one-page workflow map with a gate at each stage.; scout prompt: What must the live scout confirm that video could not?
  4. Practice: Move 10 targets through the workflow gates and record why each exits.; assessment: Order the workflow stages and decide where a described target should stop. (character-and-fit-assessment, scouting-reports)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 298: T22.3.2 Risk and the recruitment meeting
**Goal**: The learner can study atom T22.3.2 "Risk and the recruitment meeting" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 297
**Requirements**: ATM-T22.3.2
**Brief rows**: MP-7-T22-11, MP-7-T22-12, MP-7-T22-18, MP-3-52
**Success Criteria**:
  1. 3 micro-lessons ship (target-risk-assessment, presenting-a-target, meeting-cadence), each verified by a separate verifier
  2. Watch Gym mission: Watch a target's worst match and list the risks it shows.
  3. Write or speak: Speak a 2-minute target pitch and answer two hostile questions.; scout prompt: What is the one risk that would kill this deal?
  4. Practice: Fill a risk matrix (football, medical, character, adaptation, financial) for one target.; assessment: Defend a target against three objections using a risk matrix. (stakeholder-presentation, character-and-fit-assessment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 299: T22.4.1 Networks and where value hides
**Goal**: The learner can study atom T22.4.1 "Networks and where value hides" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 298
**Requirements**: ATM-T22.4.1
**Brief rows**: MP-7-T22-09, MP-7-T22-10, MP-7-T22-14
**Success Criteria**:
  1. 3 micro-lessons ship (scouting-networks, coverage-by-market, where-pl-clubs-find-value), each verified by a separate verifier
  2. Watch Gym mission: Watch a match from a league you have never seen and judge if it deserves coverage.
  3. Write or speak: Write a coverage plan for three markets with one scout each.; scout prompt: Which under-covered league would you send a scout to first?
  4. Practice: Map a club's past signings by origin league on a world grid.; assessment: Design market coverage for a budget and justify the top market. (scouting-network-management, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 300: T22.5.1 Leading the scout network
**Goal**: The learner can study atom T22.5.1 "Leading the scout network" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 299
**Requirements**: ATM-T22.5.1
**Brief rows**: MP-7-T22-13, MP-7-T22-15, MP-3-88, MP-7.1-08, MP-7.1-15
**Success Criteria**:
  1. 3 micro-lessons ship (head-of-recruitment-role, the-chief-scout, scout-kpis-and-qc), each verified by a separate verifier
  2. Watch Gym mission: Watch one player and compare your report with a colleague's to spot quality gaps.
  3. Write or speak: Write a report-quality checklist for your scouts.; scout prompt: How would you measure whether a scout is any good?
  4. Practice: Score three sample reports against a QC rubric and give feedback.; assessment: Choose scout KPIs that reward good judgement, not volume, and justify one. (scouting-network-management, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 301: T22.5.2 Budget, platforms and calendar
**Goal**: The learner can study atom T22.5.2 "Budget, platforms and calendar" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 300
**Requirements**: ATM-T22.5.2
**Brief rows**: MP-7-T22-16, MP-7-T22-17, MP-7-T22-19
**Success Criteria**:
  1. 3 micro-lessons ship (scouting-budget, scouting-platforms, window-calendar), each verified by a separate verifier
  2. Watch Gym mission: Watch a deadline-day news clip and mark what work should have finished months earlier.
  3. Write or speak: Write a 12-month recruitment calendar on one page.; scout prompt: When must your scouting of this target finish to make the January window?
  4. Practice: Allocate a scouting budget across travel, platforms and staff.; assessment: Place recruitment tasks on a window calendar and spot the late one. (scouting-network-management, club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 302: T22.5.3 Succession and agents
**Goal**: The learner can study atom T22.5.3 "Succession and agents" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 301
**Requirements**: ATM-T22.5.3
**Brief rows**: MP-7-T22-20, MP-7-T22-21
**Success Criteria**:
  1. 2 micro-lessons ship (succession-planning, agents-and-intermediaries), each verified by a separate verifier
  2. Watch Gym mission: Watch a key player and name his internal and external successors.
  3. Write or speak: Write a succession table: position, starter, internal option, external target.; scout prompt: Who replaces your best player if he leaves tomorrow?
  4. Practice: Fill a succession plan for a real PL club's spine.; assessment: Build a succession plan and explain how agent relationships help or risk it. (squad-planning, agent-and-club-relationships)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 303: T22.6.1 Your scouting model project
**Goal**: The learner can study atom T22.6.1 "Your scouting model project" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 302
**Requirements**: ATM-T22.6.1
**Brief rows**: MP-7-T22-22
**Success Criteria**:
  1. 2 micro-lessons ship (project-brief, model-to-report), each verified by a separate verifier
  2. Watch Gym mission: Watch the top model pick and write a live-check note.
  3. Write or speak: Write a project write-up: question, data, method, result, limits.; scout prompt: Would you stake your name on the model's top pick?
  4. Practice: Run your scouting model on your chosen data and produce a shortlist with reports.; assessment: Defend the model's shortlist and state its main limitation. (data-led-target-ranking, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 304: T41.1.1 Background checks
**Goal**: The learner can study atom T41.1.1 "Background checks" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 303
**Requirements**: ATM-T41.1.1
**Brief rows**: BB-T41-00, BB-T41-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (verifying-age-and-identity, agent-and-intermediary-checks, contract-status-and-encumbrances), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where background checks shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on background checks as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how background checks appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on background checks, then explain the top pick.; assessment: Explain in three sentences why background checks matters to a sporting director and give one example. (transfer-negotiation, character-and-fit-assessment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 305: T41.2.1 Negotiation theory for directors
**Goal**: The learner can study atom T41.2.1 "Negotiation theory for directors" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 304
**Requirements**: ATM-T41.2.1
**Brief rows**: BB-T41-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (batna, anchoring-and-framing, interests-behind-positions), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where negotiation theory for directors shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on negotiation theory for directors as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how negotiation theory for directors appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on negotiation theory for directors, then explain the top pick.; assessment: Explain in three sentences why negotiation theory for directors matters to a sporting director and give one example. (transfer-negotiation, character-and-fit-assessment)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 306: T23.1.1 How a transfer happens
**Goal**: The learner can study atom T23.1.1 "How a transfer happens" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 305
**Requirements**: ATM-T23.1.1
**Brief rows**: MP-7-T23-00, MP-7-T23-C1-00, MP-7-T23-C1-01, MP-7-T23-C1-04, MP-6.2-D15-00, MP-6.2-D15-01, MP-6.2-D15-02, MP-6.2-D15-03, MP-6.2-D15-04, MP-6.2-D15-05, MP-6.2-D15-06, MP-6.2-D15-07, MP-6.2-D15-08, MP-6.2-D15-09, MP-6.2-D15-10, MP-6.2-D15-11, MP-6.2-D15-12, MP-6.2-D15-13, MP-6.2-D15-14, MP-6.2-D15-15, MP-6.2-D15-16, MP-6.2-D15-17, MP-6.2-D16-00, MP-6.3-R-02
**Success Criteria**:
  1. 2 micro-lessons ship (transfer-step-by-step, who-is-in-the-room), each verified by a separate verifier
  2. Watch Gym mission: Watch a signing announcement video and list the steps that happened before it.
  3. Write or speak: Write the six steps of a transfer, one line each.; scout prompt: At which step would the scout's report be read again?
  4. Practice: Arrange a scrambled deal timeline into the right order and assign each step an owner.; assessment: Order transfer steps and name who owns each. (transfer-negotiation, agent-and-club-relationships)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 307: T23.1.2 Windows, TMS and market moves
**Goal**: The learner can study atom T23.1.2 "Windows, TMS and market moves" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 306
**Requirements**: ATM-T23.1.2
**Brief rows**: MP-7-T23-C1-02, MP-7-T23-C1-03, MP-7-T23-C1-05, MP-3-73
**Success Criteria**:
  1. 3 micro-lessons ship (transfer-windows, fifa-tms, how-the-market-moves), each verified by a separate verifier
  2. Watch Gym mission: Watch a deadline-day clip and note what drove the late deals.
  3. Write or speak: Write a 3-line explanation of why prices rise near deadline.; scout prompt: Should you wait for deadline day on this target?
  4. Practice: Read a chart of PL spending by window and explain two spikes.; assessment: Explain a market-timing decision using window and inflation effects. (transfer-negotiation, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 308: T23.2.1 Valuation inputs
**Goal**: The learner can study atom T23.2.1 "Valuation inputs" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 307
**Requirements**: ATM-T23.2.1
**Brief rows**: MP-7-T23-C2-00, MP-7-T23-C2-01, MP-7-T23-C2-02, MP-7-T23-C2-03, MP-3-53, MP-9.5-C21
**Success Criteria**:
  1. 3 micro-lessons ship (age-contract-position, performance-minutes-league, injury-and-homegrown), each verified by a separate verifier
  2. Watch Gym mission: Watch a target and list which on-pitch evidence would move his price up or down.
  3. Write or speak: Write a valuation driver list for one player with a direction arrow for each.; scout prompt: How much is the homegrown tag worth to this club?
  4. Practice: In the Player Price Lab, change age, contract and league for one real player and record the value range.; assessment: Predict the direction of value change for five input changes and justify one. (transfer-negotiation, data-led-target-ranking)
  5. New component MP-9.5-C21 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 309: T23.2.2 Comparables and value models
**Goal**: The learner can study atom T23.2.2 "Comparables and value models" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 308
**Requirements**: ATM-T23.2.2
**Brief rows**: MP-7-T23-C2-04, MP-7-T23-C2-05, MP-3-33
**Success Criteria**:
  1. 2 micro-lessons ship (comparable-deals, market-value-models), each verified by a separate verifier
  2. Watch Gym mission: Watch two comparable players and decide if the comparison is fair.
  3. Write or speak: Write a comps table of three deals with one adjustment each.; scout prompt: Which comparable deal would the selling club quote, and why is it misleading?
  4. Practice: Pick three comps from a deal table and adjust them for age and contract.; assessment: Build a comps-based range and name two ways a model value can be wrong. (transfer-negotiation, statistical-modelling)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 310: T23.2.3 Asking, walk-away, expected fee
**Goal**: The learner can study atom T23.2.3 "Asking, walk-away, expected fee" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 309
**Requirements**: ATM-T23.2.3
**Brief rows**: MP-7-T23-C2-06, MP-7-T23-C2-07
**Success Criteria**:
  1. 2 micro-lessons ship (three-prices, different-values-different-clubs), each verified by a separate verifier
  2. Watch Gym mission: Watch a target and decide the price at which you would walk away.
  3. Write or speak: Write a deal sheet with asking, walk-away and expected fee and one reason each.; scout prompt: Why is this player worth more to a title rival than to you?
  4. Practice: Set three prices for a target in the Player Price Lab and test them against a buyer type change.; assessment: Set a walk-away price and explain why it differs between two buyer clubs. (transfer-negotiation, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 311: T23.3.1 Bid structure and add-ons
**Goal**: The learner can study atom T23.3.1 "Bid structure and add-ons" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 310
**Requirements**: ATM-T23.3.1
**Brief rows**: MP-7-T23-C3-00, MP-7-T23-C3-01, MP-7-T23-C3-02, MP-7-T23-C3-03, MP-7-T23-C3-04, MP-3-54, MP-9.5-C20
**Success Criteria**:
  1. 4 micro-lessons ship (building-a-bid, upfront-and-instalments, add-ons-and-bonuses, sell-on-when-buying), each verified by a separate verifier
  2. Watch Gym mission: Watch a target's season and estimate which appearance add-ons would trigger.
  3. Write or speak: Write a bid letter summary: fee, instalments, add-ons, sell-on.; scout prompt: Which add-on is cheap for you and valuable to the seller?
  4. Practice: Build two bid structures in the Transfer Deal Builder with the same headline fee and compare cost.; assessment: Compare two bid structures and pick the one cheaper in expected cost. (transfer-negotiation, contract-structuring)
  5. New component MP-9.5-C20 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 312: T23.3.2 Loan option versus obligation
**Goal**: The learner can study atom T23.3.2 "Loan option versus obligation" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 311
**Requirements**: ATM-T23.3.2
**Brief rows**: MP-7-T23-C3-05
**Success Criteria**:
  1. 2 micro-lessons ship (option-versus-obligation, why-clubs-use-obligations), each verified by a separate verifier
  2. Watch Gym mission: Watch a loanee's first month and judge if you would trigger the option.
  3. Write or speak: Write a 4-line explanation of when an obligation triggers.; scout prompt: Would an obligation or an option protect you more with this player?
  4. Practice: Model a loan-with-obligation versus a straight buy over three seasons of cost.; assessment: Choose option or obligation for a scenario and explain the accounting effect. (contract-structuring, loan-placement)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 313: T23.3.3 Avoiding overpaying
**Goal**: The learner can study atom T23.3.3 "Avoiding overpaying" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 312
**Requirements**: ATM-T23.3.3
**Brief rows**: MP-7-T23-C3-06
**Success Criteria**:
  1. 2 micro-lessons ship (why-clubs-overpay, guardrails-on-a-deal), each verified by a separate verifier
  2. Watch Gym mission: Watch a high-fee signing's first season clips and judge value for money.
  3. Write or speak: Write a 5-item pre-bid checklist that prevents overpaying.; scout prompt: What evidence would you need to go above the walk-away price?
  4. Practice: Audit a described deal for winner's curse, deadline pressure and star bias.; assessment: Spot the overpay signals in a deal story and propose a guardrail. (transfer-negotiation, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 314: T23.4.1 When to sell, sell or keep
**Goal**: The learner can study atom T23.4.1 "When to sell, sell or keep" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 313
**Requirements**: ATM-T23.4.1
**Brief rows**: MP-7-T23-C4-00, MP-7-T23-C4-01, MP-7-T23-C4-02, MP-9.5-C22
**Success Criteria**:
  1. 2 micro-lessons ship (age-versus-value-curve, sell-or-keep-decision), each verified by a separate verifier
  2. Watch Gym mission: Watch a 27-year-old star and decide: peak performance or peak value?
  3. Write or speak: Speak a 60-second sell-or-keep recommendation to the board.; scout prompt: Who replaces him, and at what cost?
  4. Practice: Run the Sell-or-Keep Simulator for one player and record the consequence.; assessment: Make a sell-or-keep call with replacement cost and expiry date given. (transfer-negotiation, squad-planning)
  5. New component MP-9.5-C22 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 315: T23.4.2 Buyers and creating competition
**Goal**: The learner can study atom T23.4.2 "Buyers and creating competition" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 314
**Requirements**: ATM-T23.4.2
**Brief rows**: MP-7-T23-C4-03, MP-7-T23-C4-04, MP-7-T23-C4-05
**Success Criteria**:
  1. 3 micro-lessons ship (mapping-buyers, creating-competition, negotiating-as-seller), each verified by a separate verifier
  2. Watch Gym mission: Watch your player and list which clubs' systems he would fit.
  3. Write or speak: Write a buyer map: club, need, budget, likelihood.; scout prompt: Which buyer needs him most, and how do you let the others know?
  4. Practice: Rank 6 possible buyers by need and ability to pay and plan the sale order.; assessment: Map buyers for a player and explain how to raise the price without losing the deal. (transfer-negotiation, agent-and-club-relationships)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 316: T23.4.3 Sell-on and buy-back
**Goal**: The learner can study atom T23.4.3 "Sell-on and buy-back" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 315
**Requirements**: ATM-T23.4.3
**Brief rows**: MP-7-T23-C4-06
**Success Criteria**:
  1. 2 micro-lessons ship (sell-on-clauses, buy-back-clauses), each verified by a separate verifier
  2. Watch Gym mission: Watch a player you sold and estimate what a sell-on would earn on his next move.
  3. Write or speak: Write a clause summary: sell-on percentage, base, buy-back price and window.; scout prompt: Would you trade a lower fee for a buy-back?
  4. Practice: Calculate sell-on income on profit versus on gross fee for two scenarios.; assessment: Compute a sell-on payment and judge whether a buy-back was worth a lower fee. (contract-structuring, transfer-negotiation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 317: T23.4.4 Profit on sale and selling clubs
**Goal**: The learner can study atom T23.4.4 "Profit on sale and selling clubs" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 316
**Requirements**: ATM-T23.4.4
**Brief rows**: MP-7-T23-C4-07, MP-7-T23-C4-08
**Success Criteria**:
  1. 3 micro-lessons ship (profit-versus-book-value, academy-sale-pure-profit, selling-club-models), each verified by a separate verifier
  2. Watch Gym mission: Watch an academy graduate's debut and estimate his book value.
  3. Write or speak: Write a 3-line explanation of profit on sale for a fan.; scout prompt: Which of your players has the biggest gap between value and book value?
  4. Practice: Compute profit on sale for a bought player and an academy player at the same fee.; assessment: Calculate profit on sale from fee, cost and amortisation to date. (club-budgeting, transfer-negotiation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 318: T23.5.1 Wage bands, bonuses, image rights
**Goal**: The learner can study atom T23.5.1 "Wage bands, bonuses, image rights" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 317
**Requirements**: ATM-T23.5.1
**Brief rows**: MP-7-T23-C5-00, MP-7-T23-C5-01, MP-7-T23-C5-02, MP-7-T23-C5-03, MP-7-T23-C5-04, MP-7-T23-C5-05, MP-3-55, MP-9.5-C23
**Success Criteria**:
  1. 4 micro-lessons ship (wage-bands, base-pay-and-bonuses, signing-on-and-loyalty, image-rights), each verified by a separate verifier
  2. Watch Gym mission: Watch a match and estimate which bonuses each starter earned that day.
  3. Write or speak: Write a pay package for a new signing that fits the wage band.; scout prompt: Will this signing break the dressing-room wage hierarchy?
  4. Practice: In the Wage Structure Builder, design bands and add a signing to see the hierarchy effect.; assessment: Design a pay package within a band and explain one image-rights risk. (contract-structuring, club-budgeting)
  5. New component MP-9.5-C23 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 319: T23.5.2 Contract length and release clauses
**Goal**: The learner can study atom T23.5.2 "Contract length and release clauses" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 318
**Requirements**: ATM-T23.5.2
**Brief rows**: MP-7-T23-C5-06, MP-7-T23-C5-07
**Success Criteria**:
  1. 3 micro-lessons ship (wage-escalators, contract-length-strategy, release-clauses), each verified by a separate verifier
  2. Watch Gym mission: Watch a young player and decide the contract length that protects his value.
  3. Write or speak: Write a contract term sheet: length, escalators, release clause or none.; scout prompt: Does this target have a release clause, and does it help you?
  4. Practice: Compare a 3-year and a 5-year deal's annual amortisation and resale risk.; assessment: Choose a contract length and release-clause position and justify both. (contract-structuring)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 320: T23.5.3 Expiry risk and Bosman
**Goal**: The learner can study atom T23.5.3 "Expiry risk and Bosman" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 319
**Requirements**: ATM-T23.5.3
**Brief rows**: MP-7-T23-C5-08, MP-7-T23-C5-09
**Success Criteria**:
  1. 3 micro-lessons ship (renewals-and-expiry-risk, bosman-ruling, signing-free-agents), each verified by a separate verifier
  2. Watch Gym mission: Watch a player in the last year of his deal and judge his renewal leverage.
  3. Write or speak: Write a renewal-risk register for three players.; scout prompt: Is this free agent free, or just paid differently?
  4. Practice: Plot squad contract expiries on a timeline and flag value at risk.; assessment: Explain what Bosman changed and price the risk of an expiring contract. (contract-structuring, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 321: T23.5.4 Wage-to-revenue and wage data
**Goal**: The learner can study atom T23.5.4 "Wage-to-revenue and wage data" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 320
**Requirements**: ATM-T23.5.4
**Brief rows**: MP-7-T23-C5-10, MP-7-T23-C5-11
**Success Criteria**:
  1. 2 micro-lessons ship (wage-to-revenue, public-wage-data), each verified by a separate verifier
  2. Watch Gym mission: Watch a team sheet and estimate its weekly wage bill from public figures, then question each number.
  3. Write or speak: Write a 3-line caveat for any chart using public wage estimates.; scout prompt: How sure are you of this player's real wage?
  4. Practice: Compute wage-to-revenue for two PL clubs from their accounts.; assessment: Compute a wage-to-revenue ratio and explain why a public wage estimate may be wrong. (club-budgeting, uncertainty-quantification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 322: T23.6.1 Agent rules and fees
**Goal**: The learner can study atom T23.6.1 "Agent rules and fees" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 321
**Requirements**: ATM-T23.6.1
**Brief rows**: MP-7-T23-C6-00, MP-7-T23-C6-01, MP-7-T23-C6-02, MP-3-56
**Success Criteria**:
  1. 2 micro-lessons ship (fifa-agent-regulations, agent-fees), each verified by a separate verifier
  2. Watch Gym mission: Watch a signing press conference and note who represented each side.
  3. Write or speak: Write a one-page summary of what an agent may and may not do.; scout prompt: Who pays the agent in this deal, and is that allowed?
  4. Practice: Compute agent fees for three deals under the current fee rules.; assessment: Apply the agent rules to a deal and say whether the fee structure is compliant. (regulatory-compliance, agent-and-club-relationships)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 323: T23.6.2 Negotiation and renewals
**Goal**: The learner can study atom T23.6.2 "Negotiation and renewals" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 322
**Requirements**: ATM-T23.6.2
**Brief rows**: MP-7-T23-C6-03, MP-7-T23-C6-04, MP-9.5-C24
**Success Criteria**:
  1. 2 micro-lessons ship (negotiation-tactics, renewals-and-transfer-requests), each verified by a separate verifier
  2. Watch Gym mission: Watch a press-conference answer about a player's future and decode the negotiating signal.
  3. Write or speak: Speak a 90-second opening position in a renewal talk.; scout prompt: What does the agent want that costs you little?
  4. Practice: Negotiate a purchase in the Negotiation Simulator and review what was left on the table.; assessment: Plan a negotiation: anchor, walk-away, trades; then explain what a transfer request changes. (transfer-negotiation, agent-and-club-relationships)
  5. New component MP-9.5-C24 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 324: T23.7.1 RSTP and loan rules
**Goal**: The learner can study atom T23.7.1 "RSTP and loan rules" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 323
**Requirements**: ATM-T23.7.1
**Brief rows**: MP-7-T23-C7-00, MP-7-T23-C7-01, MP-7-T23-C7-02, MP-3-57, MP-9.5-C25
**Success Criteria**:
  1. 2 micro-lessons ship (what-rstp-covers, loan-rules), each verified by a separate verifier
  2. Watch Gym mission: Watch a loan announcement and check it against the loan limits.
  3. Write or speak: Write a 5-line plain summary of the RSTP for a new board member.; scout prompt: Can this club legally loan out another player this season?
  4. Practice: Walk a deal through the Regulation Navigator flowchart and record each check.; assessment: Apply loan limits to a squad and decide if a new loan is allowed. (regulatory-compliance)
  5. New component MP-9.5-C25 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 325: T23.7.2 Solidarity and training compensation
**Goal**: The learner can study atom T23.7.2 "Solidarity and training compensation" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 324
**Requirements**: ATM-T23.7.2
**Brief rows**: MP-7-T23-C7-03, MP-7-T23-C7-04, MP-3-58
**Success Criteria**:
  1. 2 micro-lessons ship (solidarity-contribution, training-compensation), each verified by a separate verifier
  2. Watch Gym mission: Watch a big transfer and list which earlier clubs would get a solidarity share.
  3. Write or speak: Write a one-line rule for each mechanism.; scout prompt: Which of your academy graduates could earn you solidarity money later?
  4. Practice: Compute a solidarity split for a player's club history.; assessment: Calculate solidarity due to a training club and explain how it differs from training compensation. (regulatory-compliance, club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 326: T23.7.3 Work permits
**Goal**: The learner can study atom T23.7.3 "Work permits" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 325
**Requirements**: ATM-T23.7.3
**Brief rows**: MP-7-T23-C7-05
**Success Criteria**:
  1. 2 micro-lessons ship (gbe-points-system, permits-shape-recruitment), each verified by a separate verifier
  2. Watch Gym mission: Watch a foreign target and estimate his GBE points from caps and minutes.
  3. Write or speak: Write a 3-line permit check for a shortlist name.; scout prompt: Would this target get a permit, and what if not?
  4. Practice: Score three targets on a simplified points table and flag the risky one.; assessment: Estimate permit eligibility for a target and propose a fallback plan. (regulatory-compliance, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 327: T23.8.1 Amortisation and impairment
**Goal**: The learner can study atom T23.8.1 "Amortisation and impairment" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 326
**Requirements**: ATM-T23.8.1
**Brief rows**: MP-7-T23-C8-00, MP-7-T23-C8-01, MP-7-T23-C8-02, MP-3-59
**Success Criteria**:
  1. 2 micro-lessons ship (amortisation-explained, impairment), each verified by a separate verifier
  2. Watch Gym mission: Watch a flop signing's clips and decide if the club should impair him.
  3. Write or speak: Write a 3-line amortisation explanation for a fan.; scout prompt: What is this player's book value today?
  4. Practice: Calculate yearly amortisation for a fee over a contract and after an extension.; assessment: Compute amortisation and book value and explain when impairment applies. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 328: T23.8.2 Cash flow versus accounting
**Goal**: The learner can study atom T23.8.2 "Cash flow versus accounting" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 327
**Requirements**: ATM-T23.8.2
**Brief rows**: MP-7-T23-C8-03, MP-7-T23-C8-04
**Success Criteria**:
  1. 2 micro-lessons ship (deal-p-and-l, cash-flow-versus-accounting), each verified by a separate verifier
  2. Watch Gym mission: Watch a signing reveal and sketch when cash actually leaves the club.
  3. Write or speak: Write two lines on why a profitable club can run out of cash.; scout prompt: Can the club afford the instalments, not just the amortisation?
  4. Practice: Lay one deal's cash payments and P&L charges side by side over 5 years.; assessment: Show a deal's P&L charge and cash outflow by year and explain the gap. (club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 329: T23.8.3 Squad-cost rules for deals
**Goal**: The learner can study atom T23.8.3 "Squad-cost rules for deals" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 328
**Requirements**: ATM-T23.8.3
**Brief rows**: MP-7-T23-C8-05, MP-7-T23-C8-06, MP-3-60
**Success Criteria**:
  1. 2 micro-lessons ship (scr-85-for-a-deal, uefa-squad-cost-rule), each verified by a separate verifier
  2. Watch Gym mission: Watch a summer signing and decide whether he fits under the club's ratio.
  3. Write or speak: Write a one-paragraph affordability check for a target.; scout prompt: Does this deal break your squad-cost ratio?
  4. Practice: Use the Transfer Deal Builder to test one deal against SCR and the UEFA rule.; assessment: Compute a club's squad-cost ratio before and after a deal. (regulatory-compliance, club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 330: T23.8.4 Worked club accounts
**Goal**: The learner can study atom T23.8.4 "Worked club accounts" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 329
**Requirements**: ATM-T23.8.4
**Brief rows**: MP-7-T23-C8-07
**Success Criteria**:
  1. 2 micro-lessons ship (finding-transfers-in-accounts, one-club-worked-example), each verified by a separate verifier
  2. Watch Gym mission: Watch a club's summer signings and find them in the next accounts.
  3. Write or speak: Write a 5-line note on what one club's accounts reveal about its trading.; scout prompt: What does the intangible-assets note tell you about this squad?
  4. Practice: Extract amortisation, profit on disposal and squad cost from one PL club's filing.; assessment: Read a filing extract and compute the club's player-trading result. (club-budgeting, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 331: T23.9.1 Loan strategy
**Goal**: The learner can study atom T23.9.1 "Loan strategy" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 330
**Requirements**: ATM-T23.9.1
**Brief rows**: MP-7-T23-C9-00, MP-7-T23-C9-01, MP-7-T23-C9-02
**Success Criteria**:
  1. 3 micro-lessons ship (loans-for-development, loans-for-value, choosing-the-loan-club), each verified by a separate verifier
  2. Watch Gym mission: Watch a candidate loan club and judge if its style suits your player.
  3. Write or speak: Write a loan placement brief: goals, minutes target, style fit.; scout prompt: Will the player get minutes in his real position there?
  4. Practice: Rank four loan clubs for one player on minutes, style and coaching.; assessment: Choose a loan club for a player profile and justify with two criteria. (loan-placement, player-pathway-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 332: T23.9.2 Monitoring loans
**Goal**: The learner can study atom T23.9.2 "Monitoring loans" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 331
**Requirements**: ATM-T23.9.2
**Brief rows**: MP-7-T23-C9-03, MP-7-T23-C9-04, MP-7.1-14
**Success Criteria**:
  1. 2 micro-lessons ship (monitoring-loan-players, the-loan-manager), each verified by a separate verifier
  2. Watch Gym mission: Watch a loanee's match and fill a monthly monitoring report.
  3. Write or speak: Write a monthly loan report: minutes, position, development notes, action.; scout prompt: Is the loan working, or should you recall?
  4. Practice: Track three loanees' minutes against targets on a dashboard and flag one.; assessment: Decide from a monitoring report whether to recall, extend or keep a loan. (loan-player-monitoring, player-pathway-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 333: T23.10.1 Great sales and record deals
**Goal**: The learner can study atom T23.10.1 "Great sales and record deals" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 332
**Requirements**: ATM-T23.10.1
**Brief rows**: MP-7-T23-C10-00, MP-7-T23-C10-01, MP-7-T23-C10-05
**Success Criteria**:
  1. 2 micro-lessons ship (great-sales, record-deals), each verified by a separate verifier
  2. Watch Gym mission: Watch a record signing's first season and compare with the fee story.
  3. Write or speak: Write a case card: deal, structure, outcome, lesson.; scout prompt: What did the seller know that the buyer did not?
  4. Practice: Rebuild one record deal in the Transfer Deal Builder from public details.; assessment: Explain what made a sale great using price, timing and replacement. (transfer-negotiation, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 334: T23.10.2 Bad buys and expiry disasters
**Goal**: The learner can study atom T23.10.2 "Bad buys and expiry disasters" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 333
**Requirements**: ATM-T23.10.2
**Brief rows**: MP-7-T23-C10-02, MP-7-T23-C10-04
**Success Criteria**:
  1. 2 micro-lessons ship (bad-buys, contract-expiry-disasters), each verified by a separate verifier
  2. Watch Gym mission: Watch a bad buy's clips and name the warning sign the scouting should have caught.
  3. Write or speak: Speak a 60-second lessons-learned for a board.; scout prompt: Which of your players is the next expiry disaster?
  4. Practice: Run a pre-mortem on a current PL deal using two past failures.; assessment: Identify the failure cause in a case and the process fix. (sporting-strategy, contract-structuring)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 335: T23.10.3 Smart free transfers
**Goal**: The learner can study atom T23.10.3 "Smart free transfers" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 334
**Requirements**: ATM-T23.10.3
**Brief rows**: MP-7-T23-C10-03
**Success Criteria**:
  1. 2 micro-lessons ship (smart-free-transfers, true-cost-of-free), each verified by a separate verifier
  2. Watch Gym mission: Watch a free signing's best match and estimate his market value.
  3. Write or speak: Write a case card for one smart free transfer.; scout prompt: Which expiring player would you target next summer?
  4. Practice: Compare total cost of a free signing (wages, signing-on, fees) with a paid alternative.; assessment: Compute the total cost of a free transfer and compare it with a fee deal. (contract-structuring, club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 336: T34.1.1 Emergency and free-agent registration
**Goal**: The learner can study atom T34.1.1 "Emergency and free-agent registration" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 335
**Requirements**: ATM-T34.1.1
**Brief rows**: BB-T34-00, BB-T34-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (when-registration-outside-a-window-is-allowed, free-agents-and-emergency-goalkeepers, deadline-day-mechanics), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where emergency and free-agent registration decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of emergency and free-agent registration for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where emergency and free-agent registration affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on emergency and free-agent registration as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why emergency and free-agent registration matters to a sporting director and give one example. (regulatory-compliance, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 337: T34.2.1 UEFA squad lists
**Goal**: The learner can study atom T34.2.1 "UEFA squad lists" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 336
**Requirements**: ATM-T34.2.1
**Brief rows**: BB-T34-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (list-a-and-list-b, locally-trained-and-club-trained, building-a-squad-list-under-the-70-cost-rule), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where uefa squad lists decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of uefa squad lists for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where uefa squad lists affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on uefa squad lists as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why uefa squad lists matters to a sporting director and give one example. (regulatory-compliance, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 338: T34.3.1 Deal-sheet errors and failed registrations
**Goal**: The learner can study atom T34.3.1 "Deal-sheet errors and failed registrations" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 337
**Requirements**: ATM-T34.3.1
**Brief rows**: BB-T34-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (how-a-tms-deal-sheet-works, typical-errors, failure-case-studies), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where deal-sheet errors and failed registrations decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of deal-sheet errors and failed registrations for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where deal-sheet errors and failed registrations affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on deal-sheet errors and failed registrations as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why deal-sheet errors and failed registrations matters to a sporting director and give one example. (regulatory-compliance, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 339: T34.4.1 Work permits: UK and Saudi
**Goal**: The learner can study atom T34.4.1 "Work permits: UK and Saudi" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 338
**Requirements**: ATM-T34.4.1
**Brief rows**: BB-T34-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (uk-gbe-points-route, saudi-iqama-and-sports-visa, comparing-the-two), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where work permits: uk and saudi decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of work permits: uk and saudi for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where work permits: uk and saudi affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on work permits: uk and saudi as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why work permits: uk and saudi matters to a sporting director and give one example. (regulatory-compliance, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 340: T24.1.1 Academy director and EPPP
**Goal**: The learner can study atom T24.1.1 "Academy director and EPPP" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 339
**Requirements**: ATM-T24.1.1
**Brief rows**: MP-7-T24-00, MP-7-T24-01, MP-3-71, MP-3-89, MP-7.1-09, MP-6.2-D19-00, MP-6.2-D20f-00
**Success Criteria**:
  1. 2 micro-lessons ship (the-academy-director, eppp-categories), each verified by a separate verifier
  2. Watch Gym mission: Watch a PL2 match and note which players are academy products.
  3. Write or speak: Write a role card for an academy director.; scout prompt: What does a Category 1 academy give a scout to work with?
  4. Practice: Match EPPP categories to their requirements on a grid.; assessment: Explain EPPP categories and what changes for a club moving up one. (academy-programme-management, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 341: T24.1.2 Age phases and curriculum
**Goal**: The learner can study atom T24.1.2 "Age phases and curriculum" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 340
**Requirements**: ATM-T24.1.2
**Brief rows**: MP-7-T24-02, MP-7-T24-08
**Success Criteria**:
  1. 2 micro-lessons ship (three-age-phases, curriculum-by-age), each verified by a separate verifier
  2. Watch Gym mission: Watch an U9 and an U18 session clip and list how the coaching differs.
  3. Write or speak: Write a one-line goal for each age phase.; scout prompt: What should a 12-year-old winger be judged on?
  4. Practice: Place 12 coaching topics in the right age phase.; assessment: Assign curriculum priorities to age phases and justify one. (academy-programme-management, player-development-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 342: T24.2.1 Long-term player development
**Goal**: The learner can study atom T24.2.1 "Long-term player development" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 341
**Requirements**: ATM-T24.2.1
**Brief rows**: MP-7-T24-03
**Success Criteria**:
  1. 2 micro-lessons ship (ltpd-models, what-predicts-success), each verified by a separate verifier
  2. Watch Gym mission: Watch a youth international and note which skills look adult-ready.
  3. Write or speak: Write a 4-line summary of one development model.; scout prompt: Which youth traits predict senior success?
  4. Practice: Map a player's development milestones on a timeline.; assessment: Compare two development models and choose one for an academy. (player-development-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 343: T24.2.2 Relative age and maturation
**Goal**: The learner can study atom T24.2.2 "Relative age and maturation" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 342
**Requirements**: ATM-T24.2.2
**Brief rows**: MP-7-T24-04, MP-7-T24-05
**Success Criteria**:
  1. 3 micro-lessons ship (relative-age-in-academies, biological-maturation, bio-banding), each verified by a separate verifier
  2. Watch Gym mission: Watch an U14 match and spot the early and late maturers.
  3. Write or speak: Write a policy line on how the academy protects late developers.; scout prompt: Is this player's dominance size or skill?
  4. Practice: Sort a squad into maturity bands and redraw the team selection.; assessment: Explain how maturation and birth month bias selection and propose one fix. (player-pathway-planning, player-development-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 344: T24.2.3 Youth talent ID
**Goal**: The learner can study atom T24.2.3 "Youth talent ID" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 343
**Requirements**: ATM-T24.2.3
**Brief rows**: MP-7-T24-06
**Success Criteria**:
  1. 2 micro-lessons ship (academy-recruitment, youth-id-errors), each verified by a separate verifier
  2. Watch Gym mission: Watch a grassroots match and pick one player to invite to trial, with reasons.
  3. Write or speak: Write a trial invitation rationale in 5 lines.; scout prompt: What would you need to see twice before inviting him?
  4. Practice: Rate six youth profiles and check your ranking against maturation data.; assessment: Choose trialists from profiles while correcting for relative age. (player-identification, player-pathway-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 345: T24.3.1 Development plans and welfare
**Goal**: The learner can study atom T24.3.1 "Development plans and welfare" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 344
**Requirements**: ATM-T24.3.1
**Brief rows**: MP-7-T24-07, MP-7-T24-09
**Success Criteria**:
  1. 2 micro-lessons ship (individual-development-plans, education-and-welfare), each verified by a separate verifier
  2. Watch Gym mission: Watch an academy player and set three development targets.
  3. Write or speak: Write an IDP for one player: targets, actions, review date.; scout prompt: What would a scout add to this player's IDP?
  4. Practice: Build a 12-week IDP with measurable targets.; assessment: Write SMART development targets and name one welfare duty of the academy. (player-development-planning, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 346: T24.4.1 Pathway to the first team
**Goal**: The learner can study atom T24.4.1 "Pathway to the first team" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 345
**Requirements**: ATM-T24.4.1
**Brief rows**: MP-7-T24-10, MP-7-T24-11, MP-7-T24-12, MP-3-63, MP-9.5-C48
**Success Criteria**:
  1. 3 micro-lessons ship (pathway-routes, bridge-players, pathway-planner), each verified by a separate verifier
  2. Watch Gym mission: Watch an U21 match and judge which player is ready for first-team training.
  3. Write or speak: Write a pathway plan for one player over two seasons.; scout prompt: Which route gives this player the most real minutes?
  4. Practice: Plan a cohort in the Academy Pathway Planner with minutes targets.; assessment: Choose loan, U21 or bridge route for three profiles and justify each. (player-pathway-planning, loan-placement)
  5. New component MP-9.5-C48 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 347: T24.4.2 Measuring academy success
**Goal**: The learner can study atom T24.4.2 "Measuring academy success" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 346
**Requirements**: ATM-T24.4.2
**Brief rows**: MP-7-T24-13
**Success Criteria**:
  1. 2 micro-lessons ship (first-team-minutes-metric, sale-value-metric), each verified by a separate verifier
  2. Watch Gym mission: Watch a club's starting XI and count academy graduates.
  3. Write or speak: Write a 4-KPI academy scorecard.; scout prompt: Which academy KPI hides poor development?
  4. Practice: Compute academy minutes share for two clubs from public lineups.; assessment: Design an academy scorecard and explain a trade-off between minutes and sales. (academy-programme-management, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 348: T24.5.1 Academy as a business
**Goal**: The learner can study atom T24.5.1 "Academy as a business" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 347
**Requirements**: ATM-T24.5.1
**Brief rows**: MP-7-T24-14, MP-7-T24-15
**Success Criteria**:
  1. 2 micro-lessons ship (homegrown-value, academy-sales-profit), each verified by a separate verifier
  2. Watch Gym mission: Watch a homegrown player and estimate his squad-list value.
  3. Write or speak: Write a 5-line business case for academy investment.; scout prompt: Is this graduate worth more kept or sold?
  4. Practice: Model academy cost against sales and squad savings over 5 years.; assessment: Build an academy business case using homegrown value and profit on sale. (academy-programme-management, club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 349: T24.6.1 Producers versus sellers
**Goal**: The learner can study atom T24.6.1 "Producers versus sellers" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 348
**Requirements**: ATM-T24.6.1
**Brief rows**: MP-7-T24-16
**Success Criteria**:
  1. 2 micro-lessons ship (academies-that-produce, academies-that-sell), each verified by a separate verifier
  2. Watch Gym mission: Watch two academy graduates at different clubs and compare their pathways.
  3. Write or speak: Write a comparison of two academy models with sources.; scout prompt: Which academy would you raid for a cheap squad player?
  4. Practice: Fill a grid of academy outputs for four clubs and classify each.; assessment: Classify an academy as producer or seller from data and explain the strategy. (sporting-strategy, academy-programme-management)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 350: T35.1.1 Why football is regulated
**Goal**: The learner can study atom T35.1.1 "Why football is regulated" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 349
**Requirements**: ATM-T35.1.1
**Brief rows**: BB-T35-00, BB-T35-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-sustainability-argument, owner-funded-versus-revenue-funded, what-regulation-tries-to-stop), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of why football is regulated.
  3. Write or speak: Write a one-paragraph note to a board member explaining why football is regulated and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what why football is regulated would change in how you judge it.
  4. Practice: Practice: fill a worked table for why football is regulated using a made-up club with round numbers.; assessment: Explain in three sentences why why football is regulated matters to a sporting director and give one example. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 351: T35.2.1 UEFA sanctions and cases
**Goal**: The learner can study atom T35.2.1 "UEFA sanctions and cases" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 350
**Requirements**: ATM-T35.2.1
**Brief rows**: BB-T35-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-squad-cost-rule-in-outline, sanction-ladder, case-walk-through), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of uefa sanctions and cases.
  3. Write or speak: Write a one-paragraph note to a board member explaining uefa sanctions and cases and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what uefa sanctions and cases would change in how you judge it.
  4. Practice: Practice: fill a worked table for uefa sanctions and cases using a made-up club with round numbers.; assessment: Explain in three sentences why uefa sanctions and cases matters to a sporting director and give one example. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 352: T35.3.1 PSR history and cases
**Goal**: The learner can study atom T35.3.1 "PSR history and cases" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 351
**Requirements**: ATM-T35.3.1
**Brief rows**: BB-T35-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (how-psr-worked, everton-and-forest, why-it-was-replaced), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of psr history and cases.
  3. Write or speak: Write a one-paragraph note to a board member explaining psr history and cases and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what psr history and cases would change in how you judge it.
  4. Practice: Practice: fill a worked table for psr history and cases using a made-up club with round numbers.; assessment: Explain in three sentences why psr history and cases matters to a sporting director and give one example. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 353: T35.4.1 LaLiga cost control
**Goal**: The learner can study atom T35.4.1 "LaLiga cost control" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 352
**Requirements**: ATM-T35.4.1
**Brief rows**: BB-T35-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (salary-limit-mechanics, the-1-4-rule, barcelona-case-study), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of laliga cost control.
  3. Write or speak: Write a one-paragraph note to a board member explaining laliga cost control and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what laliga cost control would change in how you judge it.
  4. Practice: Practice: fill a worked table for laliga cost control using a made-up club with round numbers.; assessment: Explain in three sentences why laliga cost control matters to a sporting director and give one example. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 354: T35.5.1 Saudi financial oversight
**Goal**: The learner can study atom T35.5.1 "Saudi financial oversight" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 353
**Requirements**: ATM-T35.5.1
**Brief rows**: BB-T35-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-saff-licenses, spending-oversight-in-press-versus-rules, fair-market-value-for-state-linked-deals), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of saudi financial oversight.
  3. Write or speak: Write a one-paragraph note to a board member explaining saudi financial oversight and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what saudi financial oversight would change in how you judge it.
  4. Practice: Practice: fill a worked table for saudi financial oversight using a made-up club with round numbers.; assessment: Explain in three sentences why saudi financial oversight matters to a sporting director and give one example. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 355: T35.6.1 One transfer, four regimes
**Goal**: The learner can study atom T35.6.1 "One transfer, four regimes" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 354
**Requirements**: ATM-T35.6.1
**Brief rows**: BB-T35-C6-01
**Success Criteria**:
  1. 3 micro-lessons ship (set-the-same-deal-in-four-rulebooks, which-regime-binds-first, the-director-s-decision-table), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of one transfer, four regimes.
  3. Write or speak: Write a one-paragraph note to a board member explaining one transfer, four regimes and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what one transfer, four regimes would change in how you judge it.
  4. Practice: Practice: fill a worked table for one transfer, four regimes using a made-up club with round numbers.; assessment: Explain in three sentences why one transfer, four regimes matters to a sporting director and give one example. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 356: T35.6.2 Accounting tricks versus substance
**Goal**: The learner can study atom T35.6.2 "Accounting tricks versus substance" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 355
**Requirements**: ATM-T35.6.2
**Brief rows**: BB-T35-C6-02
**Success Criteria**:
  1. 3 micro-lessons ship (amortisation-stretching, sale-leaseback, what-regulators-changed), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of accounting tricks versus substance.
  3. Write or speak: Write a one-paragraph note to a board member explaining accounting tricks versus substance and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what accounting tricks versus substance would change in how you judge it.
  4. Practice: Practice: fill a worked table for accounting tricks versus substance using a made-up club with round numbers.; assessment: Explain in three sentences why accounting tricks versus substance matters to a sporting director and give one example. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 357: T25.1.1 The sporting director job
**Goal**: The learner can study atom T25.1.1 "The sporting director job" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 356
**Requirements**: ATM-T25.1.1
**Brief rows**: MP-7-T25-00, MP-7-T25-C1-00, MP-7-T25-C1-01, MP-7-T25-C1-02, MP-7-T25-C1-03, MP-7-T25-C1-04, MP-7.1-04, MP-6.2-D18-00
**Success Criteria**:
  1. 3 micro-lessons ship (sd-dof-td, remit-and-reporting, sd-by-club-type), each verified by a separate verifier
  2. Watch Gym mission: Watch a sporting director interview and list the decisions they say they own.
  3. Write or speak: Write a role card for the SD at your chosen PL club.; scout prompt: Which recruitment decisions belong to the SD and which to the head of recruitment?
  4. Practice: Draw reporting lines for an SD at a giant, an overachiever and a selling club.; assessment: Assign decisions to the SD, coach or CEO for a described club and justify one. (sporting-strategy, football-department-design)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 358: T25.2.1 Club philosophy and profiles
**Goal**: The learner can study atom T25.2.1 "Club philosophy and profiles" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 357
**Requirements**: ATM-T25.2.1
**Brief rows**: MP-7-T25-C2-00, MP-7-T25-C2-01, MP-7-T25-C2-02, MP-7-T25-C2-03, MP-3-61
**Success Criteria**:
  1. 3 micro-lessons ship (defining-playing-identity, the-player-profile, the-coaching-profile), each verified by a separate verifier
  2. Watch Gym mission: Watch a club's U21 and first team and check if they play the same way.
  3. Write or speak: Write a one-page club philosophy with three non-negotiables.; scout prompt: Does this target fit the club's identity or only the formation?
  4. Practice: Translate a philosophy into a player profile and a coach profile.; assessment: Write a philosophy and test a coach and a player against it. (playing-style-definition, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 359: T25.3.1 Coach profiling and shortlist
**Goal**: The learner can study atom T25.3.1 "Coach profiling and shortlist" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 358
**Requirements**: ATM-T25.3.1
**Brief rows**: MP-7-T25-C3-00, MP-7-T25-C3-01, MP-7-T25-C3-02, MP-9.5-C47
**Success Criteria**:
  1. 3 micro-lessons ship (coach-profiling-data, coach-profiling-video, coach-shortlist), each verified by a separate verifier
  2. Watch Gym mission: Watch two matches by a coach candidate and log his team's pressing and build-up.
  3. Write or speak: Write a coach profile card: style, results versus expected, player development.; scout prompt: Which candidate improves players, not just results?
  4. Practice: Profile three candidates in the Coach Hiring Lab and rank them.; assessment: Rank coach candidates using results versus expected and style fit. (staff-appointment, playing-style-definition)
  5. New component MP-9.5-C47 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 360: T25.3.2 Interviews and coach contracts
**Goal**: The learner can study atom T25.3.2 "Interviews and coach contracts" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 359
**Requirements**: ATM-T25.3.2
**Brief rows**: MP-7-T25-C3-03, MP-7-T25-C3-04
**Success Criteria**:
  1. 2 micro-lessons ship (coach-interview, coach-contract-structure), each verified by a separate verifier
  2. Watch Gym mission: Watch a coach press conference and pick two interview questions it raises.
  3. Write or speak: Write a 10-question structured interview with scoring guides.; scout prompt: What would you ask the coach about developing young players?
  4. Practice: Run a mock interview in the Coach Hiring Lab and score the answers.; assessment: Design an interview rubric and a contract clause that limits risk. (staff-appointment, contract-structuring)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 361: T25.3.3 Managing and changing the coach
**Goal**: The learner can study atom T25.3.3 "Managing and changing the coach" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 360
**Requirements**: ATM-T25.3.3
**Brief rows**: MP-7-T25-C3-05, MP-7-T25-C3-06
**Success Criteria**:
  1. 2 micro-lessons ship (sd-coach-relationship, when-to-change-coach), each verified by a separate verifier
  2. Watch Gym mission: Watch a struggling team's last 3 matches and judge process versus results.
  3. Write or speak: Speak a 90-second board briefing: keep or change the coach.; scout prompt: Is the team underperforming its xG, or just unlucky?
  4. Practice: Score a coach on a process dashboard and decide keep or change.; assessment: Decide on a coaching change using process data and justify the timing. (staff-appointment, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 362: T25.4.1 Department design and budgets
**Goal**: The learner can study atom T25.4.1 "Department design and budgets" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 361
**Requirements**: ATM-T25.4.1
**Brief rows**: MP-7-T25-C4-00, MP-7-T25-C4-01, MP-7-T25-C4-02, MP-7-T25-C4-03, MP-3-62, MP-9.5-C46
**Success Criteria**:
  1. 3 micro-lessons ship (football-org-chart, hiring-heads, department-budgets), each verified by a separate verifier
  2. Watch Gym mission: Watch a club documentary scene and map the staff you see to the org chart.
  3. Write or speak: Write a hiring brief for one head of department.; scout prompt: Where does the scouting department sit, and who does it report to?
  4. Practice: Build the football department in the Org Chart and Budget Builder within a budget.; assessment: Design an org chart and budget for a described club and justify one reporting line. (football-department-design, staff-appointment)
  5. New component MP-9.5-C46 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 363: T25.5.1 Three-year squad map
**Goal**: The learner can study atom T25.5.1 "Three-year squad map" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 362
**Requirements**: ATM-T25.5.1
**Brief rows**: MP-7-T25-C5-00, MP-7-T25-C5-01, MP-7-T25-C5-02
**Success Criteria**:
  1. 2 micro-lessons ship (three-year-map, succession-every-position), each verified by a separate verifier
  2. Watch Gym mission: Watch a match and project each starter's level three seasons ahead.
  3. Write or speak: Write a 3-year squad plan summary on one page.; scout prompt: Which position needs a signing in two windows, not one?
  4. Practice: Build a 3-year squad map in the Squad Planner.; assessment: Read a 3-year map and pick the windows for each signing. (squad-planning, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 364: T25.5.2 Renewals, cycles and windows
**Goal**: The learner can study atom T25.5.2 "Renewals, cycles and windows" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 363
**Requirements**: ATM-T25.5.2
**Brief rows**: MP-7-T25-C5-03, MP-7-T25-C5-04, MP-7-T25-C5-05
**Success Criteria**:
  1. 3 micro-lessons ship (renewal-strategy, sell-keep-loan-cycle, window-strategy), each verified by a separate verifier
  2. Watch Gym mission: Watch a squad player and place him in sell, keep or loan.
  3. Write or speak: Write a window strategy: priorities, budget, deadlines.; scout prompt: Who must be renewed this year to protect value?
  4. Practice: Sort a full squad into sell, keep, loan and renew and balance the budget.; assessment: Build a window plan from a squad map and explain one trade-off. (squad-planning, contract-structuring)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 365: T25.6.1 Football budget and SCR
**Goal**: The learner can study atom T25.6.1 "Football budget and SCR" in 4–4 micro-lessons and practise it.
**Depends on**: Phase 364
**Requirements**: ATM-T25.6.1
**Brief rows**: MP-7-T25-C6-00, MP-7-T25-C6-01, MP-7-T25-C6-02, MP-7-T25-C6-03, MP-7-T25-C6-04
**Success Criteria**:
  1. 4 micro-lessons ship (the-football-budget, wage-governance, transfer-versus-wage-budget, scr-compliance-for-sd), each verified by a separate verifier
  2. Watch Gym mission: Watch the club's best-paid player and judge his cost per minute.
  3. Write or speak: Write a budget memo splitting money between fees and wages.; scout prompt: Can you afford the target's wage, not just the fee?
  4. Practice: Balance a season football budget so SCR stays under the limit.; assessment: Allocate a budget between fees and wages and check SCR compliance. (club-budgeting, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 366: T25.7.1 Frameworks and pre-mortems
**Goal**: The learner can study atom T25.7.1 "Frameworks and pre-mortems" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 365
**Requirements**: ATM-T25.7.1
**Brief rows**: MP-7-T25-C7-00, MP-7-T25-C7-01, MP-7-T25-C7-05, MP-7-T25-C7-06, MP-9.5-C28
**Success Criteria**:
  1. 3 micro-lessons ship (decision-frameworks, pre-mortems, data-without-hiding), each verified by a separate verifier
  2. Watch Gym mission: Watch a pivotal match moment and write the decision the SD faced afterwards.
  3. Write or speak: Write a pre-mortem for a planned signing.; scout prompt: What would make this signing fail in 12 months?
  4. Practice: Play a branching scenario in the Decision Simulator and review the consequences.; assessment: Apply a decision framework and a pre-mortem to a scenario. (sporting-strategy)
  5. New component MP-9.5-C28 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 367: T25.7.2 Sunk cost, recency, star power
**Goal**: The learner can study atom T25.7.2 "Sunk cost, recency, star power" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 366
**Requirements**: ATM-T25.7.2
**Brief rows**: MP-7-T25-C7-02, MP-7-T25-C7-03, MP-7-T25-C7-04
**Success Criteria**:
  1. 3 micro-lessons ship (sunk-cost-bias, recency-bias, star-power-bias), each verified by a separate verifier
  2. Watch Gym mission: Watch a player's best and worst match and notice how each changes your view.
  3. Write or speak: Write a bias check for the next recruitment meeting.; scout prompt: Are you rating this target on his last match?
  4. Practice: Label 9 decision stories with the bias at work.; assessment: Identify the bias in three decisions and propose a guard for each. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 368: T25.8.1 Owners and the board
**Goal**: The learner can study atom T25.8.1 "Owners and the board" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 367
**Requirements**: ATM-T25.8.1
**Brief rows**: MP-7-T25-C8-00, MP-7-T25-C8-01, MP-3-66
**Success Criteria**:
  1. 2 micro-lessons ship (what-owners-want, presenting-to-the-board), each verified by a separate verifier
  2. Watch Gym mission: Watch a club's season review video and pick the three facts a board would ask about.
  3. Write or speak: Speak a 3-minute board update on the window.; scout prompt: How will you explain this signing to an owner who wants trophies now?
  4. Practice: Turn a squad plan into a 5-slide board pack.; assessment: Present a recommendation to a board persona and handle one objection. (board-and-owner-relations, stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 369: T25.8.2 Coach, players and agents
**Goal**: The learner can study atom T25.8.2 "Coach, players and agents" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 368
**Requirements**: ATM-T25.8.2
**Brief rows**: MP-7-T25-C8-02, MP-7-T25-C8-03, MP-7-T25-C8-04
**Success Criteria**:
  1. 3 micro-lessons ship (managing-up-and-across, players-as-stakeholders, agents-as-stakeholders), each verified by a separate verifier
  2. Watch Gym mission: Watch a player being substituted early and plan the next-day conversation.
  3. Write or speak: Write talking points for telling a player he is not in the plans.; scout prompt: What does the agent need to hear to keep the relationship?
  4. Practice: Map stakeholder interests for one transfer on a power/interest grid.; assessment: Plan conversations with coach, player and agent for a described situation. (player-communication, agent-and-club-relationships)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 370: T25.8.3 Fans, media and crisis
**Goal**: The learner can study atom T25.8.3 "Fans, media and crisis" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 369
**Requirements**: ATM-T25.8.3
**Brief rows**: MP-7-T25-C8-05, MP-7-T25-C8-06, MP-7-T25-C8-07
**Success Criteria**:
  1. 3 micro-lessons ship (fans-and-media, difficult-decisions, crisis-management), each verified by a separate verifier
  2. Watch Gym mission: Watch a club statement video and rate its clarity.
  3. Write or speak: Speak a 60-second statement announcing a star sale.; scout prompt: What will fans hear when you sell this player?
  4. Practice: Run a crisis drill: order the first 6 actions after a scandal breaks.; assessment: Draft a statement for a crisis and order the first actions. (stakeholder-presentation, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 371: T25.9.1 Multi-club ownership
**Goal**: The learner can study atom T25.9.1 "Multi-club ownership" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 370
**Requirements**: ATM-T25.9.1
**Brief rows**: MP-7-T25-C9-00, MP-7-T25-C9-01, MP-7-T25-C9-02, MP-3-65
**Success Criteria**:
  1. 2 micro-lessons ship (how-club-groups-share, multi-club-rules), each verified by a separate verifier
  2. Watch Gym mission: Watch a player who moved within a club group and judge who gained.
  3. Write or speak: Write a 5-line explanation of the UEFA multi-club rules.; scout prompt: Can a group club be your feeder for this player?
  4. Practice: Draw a club group's player, data and staff flows on a network map.; assessment: Judge whether a described group structure breaches the integrity rules. (regulatory-compliance, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 372: T25.10.1 Case study: Brighton
**Goal**: The learner can study atom T25.10.1 "Case study: Brighton" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 371
**Requirements**: ATM-T25.10.1
**Brief rows**: MP-7-T25-C10-00, MP-7-T25-C10-01
**Success Criteria**:
  1. 2 micro-lessons ship (brighton-model, brighton-evidence), each verified by a separate verifier
  2. Watch Gym mission: Watch a Brighton signing's first match and link him to the club model.
  3. Write or speak: Write a case card: structure, recruitment, trading, results.; scout prompt: Where did Brighton find their best-value signings?
  4. Practice: Fill a buy-develop-sell timeline for two Brighton players.; assessment: Explain the Brighton model in 4 causal steps with evidence. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 373: T25.10.2 Case study: Brentford
**Goal**: The learner can study atom T25.10.2 "Case study: Brentford" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 372
**Requirements**: ATM-T25.10.2
**Brief rows**: MP-7-T25-C10-02
**Success Criteria**:
  1. 2 micro-lessons ship (brentford-model, brentford-evidence), each verified by a separate verifier
  2. Watch Gym mission: Watch Brentford's set pieces and link them to the club's strategy.
  3. Write or speak: Write a case card for Brentford.; scout prompt: Which market did Brentford use that bigger clubs ignored?
  4. Practice: Compare Brentford and Brighton on a 6-row grid.; assessment: Explain the Brentford model and how it differs from Brighton's. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 374: T25.10.3 Case study: Liverpool, Klopp, FSG
**Goal**: The learner can study atom T25.10.3 "Case study: Liverpool, Klopp, FSG" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 373
**Requirements**: ATM-T25.10.3
**Brief rows**: MP-7-T25-C10-03
**Success Criteria**:
  1. 2 micro-lessons ship (liverpool-data-era, coach-and-structure), each verified by a separate verifier
  2. Watch Gym mission: Watch a Liverpool 2019/20 match and spot two signings linked to the data-led process.
  3. Write or speak: Write a case card linking structure, coach and recruitment.; scout prompt: Which Liverpool signings were bargains and why?
  4. Practice: Build a timeline of key appointments and signings with sources.; assessment: Explain how structure and coach worked together, separating fact from story. (sporting-strategy, football-department-design)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 375: T25.10.4 Case study: Manchester City
**Goal**: The learner can study atom T25.10.4 "Case study: Manchester City" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 374
**Requirements**: ATM-T25.10.4
**Brief rows**: MP-7-T25-C10-04
**Success Criteria**:
  1. 2 micro-lessons ship (city-structure, city-group-context), each verified by a separate verifier
  2. Watch Gym mission: Watch a City match and note how the squad fits one playing idea.
  3. Write or speak: Write a case card on City's structure.; scout prompt: How does a group structure change recruitment?
  4. Practice: Map City's football structure on an org chart from public sources.; assessment: Describe City's structure and one risk it carries. (football-department-design, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 376: T25.10.5 Case study: Arsenal's rebuild
**Goal**: The learner can study atom T25.10.5 "Case study: Arsenal's rebuild" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 375
**Requirements**: ATM-T25.10.5
**Brief rows**: MP-7-T25-C10-05
**Success Criteria**:
  1. 2 micro-lessons ship (arsenal-rebuild, rebuild-lessons), each verified by a separate verifier
  2. Watch Gym mission: Watch an Arsenal match from early and late in the rebuild and list what changed.
  3. Write or speak: Write a case card on the rebuild.; scout prompt: Which signing was the turning point, and why?
  4. Practice: Plot squad age and wage changes across the rebuild.; assessment: Explain the rebuild's sequence and one decision you would have made differently. (sporting-strategy, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 377: T25.10.6 Cautionary tales
**Goal**: The learner can study atom T25.10.6 "Cautionary tales" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 376
**Requirements**: ATM-T25.10.6
**Brief rows**: MP-7-T25-C10-06
**Success Criteria**:
  1. 2 micro-lessons ship (when-structures-fail, warning-signs), each verified by a separate verifier
  2. Watch Gym mission: Watch a relegated club's season highlights and list structural causes.
  3. Write or speak: Speak a 90-second lessons-learned.; scout prompt: Which warning sign would you check first at a new club?
  4. Practice: Run a pre-mortem on a club using a past failure as a template.; assessment: Diagnose the structural cause of a described failure. (sporting-strategy, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 378: T25.10.7 Midtjylland, Benfica, Red Bull
**Goal**: The learner can study atom T25.10.7 "Midtjylland, Benfica, Red Bull" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 377
**Requirements**: ATM-T25.10.7
**Brief rows**: MP-7-T25-C10-07, MP-7-T25-C10-08, MP-7-T25-C10-09
**Success Criteria**:
  1. 3 micro-lessons ship (midtjylland-case, benfica-case, red-bull-case), each verified by a separate verifier
  2. Watch Gym mission: Watch a Red Bull club and note the shared playing identity.
  3. Write or speak: Write a comparison of the three models.; scout prompt: Which model would you copy at a PL selling club?
  4. Practice: Compare three non-PL models on a grid: data, academy, trading, group.; assessment: Choose which non-PL model fits a PL club and explain why. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 379: T45.1.1 AFC and Saudi licence routes
**Goal**: The learner can study atom T45.1.1 "AFC and Saudi licence routes" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 378
**Requirements**: ATM-T45.1.1
**Brief rows**: BB-T45-00, BB-T45-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (afc-licence-ladder, saff-route, recognition-across-federations), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where afc and saudi licence routes would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on afc and saudi licence routes you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show afc and saudi licence routes and compare them.
  4. Practice: Practice: map the learner's current skills against afc and saudi licence routes and pick one gap to close this month.; assessment: Explain in three sentences why afc and saudi licence routes matters to a sporting director and give one example. (new:career-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 380: T45.2.1 Director and management education
**Goal**: The learner can study atom T45.2.1 "Director and management education" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 379
**Requirements**: ATM-T45.2.1
**Brief rows**: BB-T45-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (short-courses, master-s-programmes, cost-and-entry), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where director and management education would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on director and management education you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show director and management education and compare them.
  4. Practice: Practice: map the learner's current skills against director and management education and pick one gap to close this month.; assessment: Explain in three sentences why director and management education matters to a sporting director and give one example. (new:career-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 381: T45.3.1 Analyst and data career routes
**Goal**: The learner can study atom T45.3.1 "Analyst and data career routes" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 380
**Requirements**: ATM-T45.3.1
**Brief rows**: BB-T45-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (ladders-and-titles, skills-by-rung, moving-between-roles), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where analyst and data career routes would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on analyst and data career routes you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show analyst and data career routes and compare them.
  4. Practice: Practice: map the learner's current skills against analyst and data career routes and pick one gap to close this month.; assessment: Explain in three sentences why analyst and data career routes matters to a sporting director and give one example. (new:career-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 382: T45.3.2 Portfolio and proof of work
**Goal**: The learner can study atom T45.3.2 "Portfolio and proof of work" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 381
**Requirements**: ATM-T45.3.2
**Brief rows**: BB-T45-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (what-a-portfolio-shows, open-data-projects, publishing-safely), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where portfolio and proof of work would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on portfolio and proof of work you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show portfolio and proof of work and compare them.
  4. Practice: Practice: map the learner's current skills against portfolio and proof of work and pick one gap to close this month.; assessment: Explain in three sentences why portfolio and proof of work matters to a sporting director and give one example. (new:career-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 383: T45.4.1 Typical director backgrounds
**Goal**: The learner can study atom T45.4.1 "Typical director backgrounds" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 382
**Requirements**: ATM-T45.4.1
**Brief rows**: BB-T45-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (four-common-routes, examples-from-pl-clubs, where-the-learner-fits), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where typical director backgrounds would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on typical director backgrounds you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show typical director backgrounds and compare them.
  4. Practice: Practice: map the learner's current skills against typical director backgrounds and pick one gap to close this month.; assessment: Explain in three sentences why typical director backgrounds matters to a sporting director and give one example. (new:career-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 384: T45.4.2 Network and the Saudi market
**Goal**: The learner can study atom T45.4.2 "Network and the Saudi market" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 383
**Requirements**: ATM-T45.4.2
**Brief rows**: BB-T45-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (building-a-network, internships-and-entry-roles, saudi-market-opportunities), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where network and the saudi market would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on network and the saudi market you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show network and the saudi market and compare them.
  4. Practice: Practice: map the learner's current skills against network and the saudi market and pick one gap to close this month.; assessment: Explain in three sentences why network and the saudi market matters to a sporting director and give one example. (new:career-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 385: T26.1.1 The CEO's job
**Goal**: The learner can study atom T26.1.1 "The CEO's job" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 384
**Requirements**: ATM-T26.1.1
**Brief rows**: MP-7-T26-00, MP-3-90, MP-7.1-10, MP-6.2-D17-00, MP-6.2-D20g-00, MP-6.3-R-05
**Success Criteria**:
  1. 2 micro-lessons ship (ceo-role, ceo-versus-sd), each verified by a separate verifier
  2. Watch Gym mission: Watch a CEO interview and list the decisions they own.
  3. Write or speak: Write a role card for a club CEO.; scout prompt: Which recruitment decisions need CEO sign-off?
  4. Practice: Split 12 decisions between CEO and SD.; assessment: Assign decisions to CEO or SD for a described club. (board-and-owner-relations, department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 386: T26.1.2 Revenue streams and distribution
**Goal**: The learner can study atom T26.1.2 "Revenue streams and distribution" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 385
**Requirements**: ATM-T26.1.2
**Brief rows**: MP-7-T26-01, MP-7-T26-02, MP-7-T26-03, MP-7-T26-04, MP-7-T26-05, MP-9.5-C49
**Success Criteria**:
  1. 2 micro-lessons ship (four-revenue-streams, pl-central-distribution), each verified by a separate verifier
  2. Watch Gym mission: Watch a match broadcast and count the revenue streams visible on screen.
  3. Write or speak: Write a revenue breakdown for one club in 4 lines.; scout prompt: How much is one league place worth in distribution?
  4. Practice: Use the Club P&L Dashboard to test relegation and a European run.; assessment: Read a revenue mix and explain the club's dependency risk. (commercial-strategy, club-budgeting)
  5. New component MP-9.5-C49 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 387: T26.2.1 Sponsorship and brand
**Goal**: The learner can study atom T26.2.1 "Sponsorship and brand" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 386
**Requirements**: ATM-T26.2.1
**Brief rows**: MP-7-T26-06, MP-7-T26-07
**Success Criteria**:
  1. 2 micro-lessons ship (sponsorship-deals, club-brand), each verified by a separate verifier
  2. Watch Gym mission: Watch a kit launch video and list what the sponsor bought.
  3. Write or speak: Write a sponsorship term sheet summary.; scout prompt: Does a star signing raise commercial value, and how would you check?
  4. Practice: Value a shirt deal with a simple reach model.; assessment: Structure a sponsorship deal and name one fair-value rule issue. (commercial-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 388: T26.2.2 Fans, digital and global growth
**Goal**: The learner can study atom T26.2.2 "Fans, digital and global growth" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 387
**Requirements**: ATM-T26.2.2
**Brief rows**: MP-7-T26-08, MP-7-T26-09, MP-7-T26-10
**Success Criteria**:
  1. 3 micro-lessons ship (marketing-and-fan-engagement, digital-strategy, international-growth), each verified by a separate verifier
  2. Watch Gym mission: Watch a club's social video and judge its target audience.
  3. Write or speak: Write a one-page fan engagement plan.; scout prompt: Which market would a pre-season tour open?
  4. Practice: Plan a pre-season tour against revenue, fitness and brand goals.; assessment: Choose a growth market and justify with data. (commercial-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 389: T26.3.1 Stadium and ticketing
**Goal**: The learner can study atom T26.3.1 "Stadium and ticketing" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 388
**Requirements**: ATM-T26.3.1
**Brief rows**: MP-7-T26-11, MP-7-T26-12
**Success Criteria**:
  1. 2 micro-lessons ship (stadium-operations, ticket-pricing), each verified by a separate verifier
  2. Watch Gym mission: Watch a matchday arrival clip and list the operations behind it.
  3. Write or speak: Write a ticket pricing proposal with a fan impact note.; scout prompt: What will a price rise do to atmosphere and revenue?
  4. Practice: Model matchday revenue for three price levels.; assessment: Set ticket prices balancing revenue and fan rules. (commercial-strategy, club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 390: T26.4.1 Budget, cash and debt
**Goal**: The learner can study atom T26.4.1 "Budget, cash and debt" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 389
**Requirements**: ATM-T26.4.1
**Brief rows**: MP-7-T26-13, MP-7-T26-14, MP-7-T26-15
**Success Criteria**:
  1. 3 micro-lessons ship (club-budgeting, club-cash-flow, club-debt), each verified by a separate verifier
  2. Watch Gym mission: Watch a club financial news report and spot cash versus profit language.
  3. Write or speak: Write a cash-flow warning memo for a board.; scout prompt: Can the club afford a January signing in cash?
  4. Practice: Build a 12-month cash forecast with transfer instalments.; assessment: Read a cash forecast and identify the month that breaks. (club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 391: T26.4.2 Ownership and investment
**Goal**: The learner can study atom T26.4.2 "Ownership and investment" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 390
**Requirements**: ATM-T26.4.2
**Brief rows**: MP-7-T26-16
**Success Criteria**:
  1. 2 micro-lessons ship (ownership-models, investment-and-valuation), each verified by a separate verifier
  2. Watch Gym mission: Watch a takeover news clip and list what the new owner promised.
  3. Write or speak: Write a 5-line profile of an ownership model.; scout prompt: How does the owner type change a recruitment strategy?
  4. Practice: Compare four ownership types on goals, money and risk.; assessment: Match an ownership model to likely strategy and risk. (board-and-owner-relations, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 392: T26.4.3 Reading annual accounts
**Goal**: The learner can study atom T26.4.3 "Reading annual accounts" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 391
**Requirements**: ATM-T26.4.3
**Brief rows**: MP-7-T26-17
**Success Criteria**:
  1. 2 micro-lessons ship (accounts-tour, five-numbers-to-find), each verified by a separate verifier
  2. Watch Gym mission: Watch a club's season and predict three numbers in its accounts.
  3. Write or speak: Write a one-page accounts summary for the board.; scout prompt: What does the accounts note on player registrations show?
  4. Practice: Find revenue, wages, amortisation, profit on disposal and net debt in one filing.; assessment: Extract and interpret five key numbers from an accounts extract. (club-budgeting, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 393: T26.5.1 Board and the regulator
**Goal**: The learner can study atom T26.5.1 "Board and the regulator" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 392
**Requirements**: ATM-T26.5.1
**Brief rows**: MP-7-T26-18, MP-7-T26-19
**Success Criteria**:
  1. 2 micro-lessons ship (the-club-board, independent-football-regulator), each verified by a separate verifier
  2. Watch Gym mission: Watch a news report on the regulator and list what it changes for clubs.
  3. Write or speak: Write a 5-line board briefing on the regulator.; scout prompt: What licence condition could affect your recruitment budget?
  4. Practice: Map the regulator's powers onto a club's decision chart.; assessment: Explain the regulator's current status and one licence condition (date-stamped). (regulatory-compliance, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 394: T26.5.2 Owners' test and fan rules
**Goal**: The learner can study atom T26.5.2 "Owners' test and fan rules" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 393
**Requirements**: ATM-T26.5.2
**Brief rows**: MP-7-T26-20, MP-7-T26-21
**Success Criteria**:
  1. 2 micro-lessons ship (owners-and-directors-test, fan-engagement-rules), each verified by a separate verifier
  2. Watch Gym mission: Watch a fan protest clip and list the governance issue behind it.
  3. Write or speak: Write a fan engagement plan meeting the rules.; scout prompt: Would this proposed investor pass the test?
  4. Practice: Run a test checklist on a fictional buyer.; assessment: Apply the owners' test to a described buyer. (regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 395: T26.6.1 Leading the whole club
**Goal**: The learner can study atom T26.6.1 "Leading the whole club" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 394
**Requirements**: ATM-T26.6.1
**Brief rows**: MP-7-T26-22, MP-7-T26-23, MP-7-T26-24
**Success Criteria**:
  1. 3 micro-lessons ship (hr-and-culture, ceo-with-sd, football-versus-business), each verified by a separate verifier
  2. Watch Gym mission: Watch a club documentary scene and judge the culture shown.
  3. Write or speak: Speak a 90-second all-staff message after a bad season.; scout prompt: Would you fund the SD's target or the new training ground?
  4. Practice: Rank 6 competing spend requests between football and business.; assessment: Balance a football and a business request and justify the choice to both sides. (department-leadership, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 396: T39.1.1 Germany: 50+1 and licensing
**Goal**: The learner can study atom T39.1.1 "Germany: 50+1 and licensing" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 395
**Requirements**: ATM-T39.1.1
**Brief rows**: BB-T39-00, BB-T39-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (50-1-explained, licensing-and-controls, recent-challenges), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where germany: 50+1 and licensing decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of germany: 50+1 and licensing for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where germany: 50+1 and licensing affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on germany: 50+1 and licensing as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why germany: 50+1 and licensing matters to a sporting director and give one example. (sporting-strategy, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 397: T39.2.1 MLS: single entity and cap
**Goal**: The learner can study atom T39.2.1 "MLS: single entity and cap" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 396
**Requirements**: ATM-T39.2.1
**Brief rows**: BB-T39-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (single-entity, cap-and-dp-rule, trade-offs-of-no-relegation), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where mls: single entity and cap decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of mls: single entity and cap for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where mls: single entity and cap affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on mls: single entity and cap as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why mls: single entity and cap matters to a sporting director and give one example. (sporting-strategy, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 398: T39.3.1 Brazil: SAF law
**Goal**: The learner can study atom T39.3.1 "Brazil: SAF law" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 397
**Requirements**: ATM-T39.3.1
**Brief rows**: BB-T39-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-the-saf-law-allows, club-conversions, results-so-far), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where brazil: saf law decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of brazil: saf law for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where brazil: saf law affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on brazil: saf law as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why brazil: saf law matters to a sporting director and give one example. (sporting-strategy, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 399: T39.3.2 South American export economy
**Goal**: The learner can study atom T39.3.2 "South American export economy" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 398
**Requirements**: ATM-T39.3.2
**Brief rows**: BB-T39-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (why-clubs-sell-young, pricing-pathways, who-benefits), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of south american export economy.
  3. Write or speak: Write a one-paragraph note to a board member explaining south american export economy and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what south american export economy would change in how you judge it.
  4. Practice: Practice: fill a worked table for south american export economy using a made-up club with round numbers.; assessment: Explain in three sentences why south american export economy matters to a sporting director and give one example. (sporting-strategy, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 400: T39.4.1 Multi-club and state ownership
**Goal**: The learner can study atom T39.4.1 "Multi-club and state ownership" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 399
**Requirements**: ATM-T39.4.1
**Brief rows**: BB-T39-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (multi-club-structures, state-and-sovereign-owners, rules-that-limit-them), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of multi-club and state ownership.
  3. Write or speak: Write a one-paragraph note to a board member explaining multi-club and state ownership and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what multi-club and state ownership would change in how you judge it.
  4. Practice: Practice: fill a worked table for multi-club and state ownership using a made-up club with round numbers.; assessment: Explain in three sentences why multi-club and state ownership matters to a sporting director and give one example. (sporting-strategy, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 401: T39.5.1 Compare the models
**Goal**: The learner can study atom T39.5.1 "Compare the models" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 400
**Requirements**: ATM-T39.5.1
**Brief rows**: BB-T39-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (money-fans-development, case-studies, choosing-a-model-to-work-in), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of compare the models.
  3. Write or speak: Write a one-paragraph note to a board member explaining compare the models and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what compare the models would change in how you judge it.
  4. Practice: Practice: fill a worked table for compare the models using a made-up club with round numbers.; assessment: Explain in three sentences why compare the models matters to a sporting director and give one example. (sporting-strategy, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 402: T42.1.1 Media landscape and obligations
**Goal**: The learner can study atom T42.1.1 "Media landscape and obligations" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 401
**Requirements**: ATM-T42.1.1
**Brief rows**: BB-T42-00, BB-T42-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (who-covers-a-club, pl-media-obligations, press-conference-rules), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where media landscape and obligations shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on media landscape and obligations as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how media landscape and obligations appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on media landscape and obligations, then explain the top pick.; assessment: Explain in three sentences why media landscape and obligations matters to a sporting director and give one example. (stakeholder-presentation, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 403: T42.2.1 Crisis statements
**Goal**: The learner can study atom T42.2.1 "Crisis statements" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 402
**Requirements**: ATM-T42.2.1
**Brief rows**: BB-T42-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (anatomy-of-a-statement, timing-and-tone, case-studies), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where crisis statements shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on crisis statements as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how crisis statements appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on crisis statements, then explain the top pick.; assessment: Explain in three sentences why crisis statements matters to a sporting director and give one example. (stakeholder-presentation, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 404: T42.2.2 Social media policy
**Goal**: The learner can study atom T42.2.2 "Social media policy" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 403
**Requirements**: ATM-T42.2.2
**Brief rows**: BB-T42-C2-02
**Success Criteria**:
  1. 3 micro-lessons ship (what-a-policy-covers, fa-rules-on-conduct-online, handling-a-viral-incident), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where social media policy decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of social media policy for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where social media policy affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on social media policy as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why social media policy matters to a sporting director and give one example. (stakeholder-presentation, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 405: T42.3.1 Reporting to owners without leaking
**Goal**: The learner can study atom T42.3.1 "Reporting to owners without leaking" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 404
**Requirements**: ATM-T42.3.1
**Brief rows**: BB-T42-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (owner-and-board-papers, aligning-with-the-coach, what-to-share-and-what-to-hold), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where reporting to owners without leaking shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on reporting to owners without leaking as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how reporting to owners without leaking appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on reporting to owners without leaking, then explain the top pick.; assessment: Explain in three sentences why reporting to owners without leaking matters to a sporting director and give one example. (stakeholder-presentation, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 406: T42.4.1 Talking to fans
**Goal**: The learner can study atom T42.4.1 "Talking to fans" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 405
**Requirements**: ATM-T42.4.1
**Brief rows**: BB-T42-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (expectation-setting, announcements-that-worked, announcements-that-failed), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where talking to fans shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on talking to fans as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how talking to fans appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on talking to fans, then explain the top pick.; assessment: Explain in three sentences why talking to fans matters to a sporting director and give one example. (stakeholder-presentation, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 407: T44.1.1 Stadium economics
**Goal**: The learner can study atom T44.1.1 "Stadium economics" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 406
**Requirements**: ATM-T44.1.1
**Brief rows**: BB-T44-00, BB-T44-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (capacity-and-pricing, ownership-and-naming-rights, financing-structures), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of stadium economics.
  3. Write or speak: Write a one-paragraph note to a board member explaining stadium economics and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what stadium economics would change in how you judge it.
  4. Practice: Practice: fill a worked table for stadium economics using a made-up club with round numbers.; assessment: Explain in three sentences why stadium economics matters to a sporting director and give one example. (club-budgeting, new:infrastructure-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 408: T44.2.1 Safety and sightlines
**Goal**: The learner can study atom T44.2.1 "Safety and sightlines" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 407
**Requirements**: ATM-T44.2.1
**Brief rows**: BB-T44-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-the-green-guide-covers, sightlines-and-atmosphere, safe-standing), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where safety and sightlines decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of safety and sightlines for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where safety and sightlines affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on safety and sightlines as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why safety and sightlines matters to a sporting director and give one example. (club-budgeting, new:infrastructure-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 409: T44.2.2 Pitch technology and climate
**Goal**: The learner can study atom T44.2.2 "Pitch technology and climate" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 408
**Requirements**: ATM-T44.2.2
**Brief rows**: BB-T44-C2-02
**Success Criteria**:
  1. 3 micro-lessons ship (hybrid-grass, irrigation-and-cooling, climate-in-the-gulf), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of pitch technology and climate on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing pitch technology and climate as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on pitch technology and climate in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of pitch technology and climate and compare to a coach's version.; assessment: Explain in three sentences why pitch technology and climate matters to a sporting director and give one example. (club-budgeting, new:infrastructure-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 410: T44.3.1 Training ground design
**Goal**: The learner can study atom T44.3.1 "Training ground design" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 409
**Requirements**: ATM-T44.3.1
**Brief rows**: BB-T44-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (pitch-mix-and-zones, recovery-spaces, data-and-video-rooms), each verified by a separate verifier
  2. Watch Gym mission: Watch one player for two minutes and tag each instance of training ground design on the pitch overlay.
  3. Write or speak: Speak a 60-second voice note describing training ground design as you saw it in one clip.; scout prompt: Scout prompt: grade one player 1 to 5 on training ground design in a full match and justify with two clips.
  4. Practice: Practice: use the interactive pitch to place or sequence examples of training ground design and compare to a coach's version.; assessment: Explain in three sentences why training ground design matters to a sporting director and give one example. (club-budgeting, new:infrastructure-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 411: T44.4.1 Megaproject delivery risk
**Goal**: The learner can study atom T44.4.1 "Megaproject delivery risk" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 410
**Requirements**: ATM-T44.4.1
**Brief rows**: BB-T44-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (why-projects-slip, cost-overrun-cases, mitigations), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of megaproject delivery risk.
  3. Write or speak: Write a one-paragraph note to a board member explaining megaproject delivery risk and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what megaproject delivery risk would change in how you judge it.
  4. Practice: Practice: fill a worked table for megaproject delivery risk using a made-up club with round numbers.; assessment: Explain in three sentences why megaproject delivery risk matters to a sporting director and give one example. (club-budgeting, new:infrastructure-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 412: T44.4.2 The 2034 stadium programme
**Goal**: The learner can study atom T44.4.2 "The 2034 stadium programme" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 411
**Requirements**: ATM-T44.4.2
**Brief rows**: BB-T44-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (stadium-list, construction-timeline, cooling-and-legacy), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of the 2034 stadium programme.
  3. Write or speak: Write a one-paragraph note to a board member explaining the 2034 stadium programme and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what the 2034 stadium programme would change in how you judge it.
  4. Practice: Practice: fill a worked table for the 2034 stadium programme using a made-up club with round numbers.; assessment: Explain in three sentences why the 2034 stadium programme matters to a sporting director and give one example. (club-budgeting, new:infrastructure-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 413: T44.5.1 Stadium and facility standards
**Goal**: The learner can study atom T44.5.1 "Stadium and facility standards" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 412
**Requirements**: ATM-T44.5.1
**Brief rows**: BB-T44-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (uefa-categories, pl-ground-rules, compliance-checklist), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where stadium and facility standards decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of stadium and facility standards for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where stadium and facility standards affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on stadium and facility standards as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why stadium and facility standards matters to a sporting director and give one example. (club-budgeting, new:infrastructure-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 414: T27.1.1 The Handbook and checking rules
**Goal**: The learner can study atom T27.1.1 "The Handbook and checking rules" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 413
**Requirements**: ATM-T27.1.1
**Brief rows**: MP-7-T27-00, MP-7-T27-01, MP-7-T27-15, MP-3-67, MP-3-75, MP-6.2-D20-00, MP-6.2-D20-01, MP-6.2-D20-02, MP-6.2-D20-03, MP-6.2-D20-04, MP-6.2-D20-05, MP-6.2-D20-06, MP-6.2-D20-07, MP-6.2-D20-09
**Success Criteria**:
  1. 3 micro-lessons ship (pl-governance, handbook-tour, date-stamping-rules), each verified by a separate verifier
  2. Watch Gym mission: Watch a VAR or registration news clip and find the Handbook rule behind it.
  3. Write or speak: Write a date-stamped rule card for one PL rule.; scout prompt: Which Handbook section governs approaches to players?
  4. Practice: Find three rules in the current Handbook and record section and date.; assessment: Locate a rule in the Handbook and explain how to verify it is current. (regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 415: T27.1.2 Ownership and the regulator
**Goal**: The learner can study atom T27.1.2 "Ownership and the regulator" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 414
**Requirements**: ATM-T27.1.2
**Brief rows**: MP-7-T27-08, MP-7-T27-09
**Success Criteria**:
  1. 2 micro-lessons ship (pl-ownership-models, regulator-in-the-system), each verified by a separate verifier
  2. Watch Gym mission: Watch a takeover story and map who must approve it.
  3. Write or speak: Write a 5-line summary of who regulates whom.; scout prompt: How would a new owner change the recruitment model?
  4. Practice: Draw the governance map: PL, FA, regulator, UEFA, FIFA.; assessment: Explain which body approves a takeover and on what test. (regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 416: T27.2.1 SCR, SSR and UEFA rules
**Goal**: The learner can study atom T27.2.1 "SCR, SSR and UEFA rules" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 415
**Requirements**: ATM-T27.2.1
**Brief rows**: MP-7-T27-02, MP-3-69, MP-3-70
**Success Criteria**:
  1. 3 micro-lessons ship (psr-to-scr, ssr-tests, uefa-squad-cost), each verified by a separate verifier
  2. Watch Gym mission: Watch a news story on a points deduction and identify the rule involved.
  3. Write or speak: Write a one-page explainer of SCR and SSR with a date stamp.; scout prompt: Which rule limits your summer spending most?
  4. Practice: Compute SCR for two clubs and check both rule sets.; assessment: Explain SCR and the UEFA rule and apply both to a club. (regulatory-compliance, club-budgeting)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 417: T27.2.2 Broadcast and commercial money
**Goal**: The learner can study atom T27.2.2 "Broadcast and commercial money" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 416
**Requirements**: ATM-T27.2.2
**Brief rows**: MP-7-T27-07, MP-3-72
**Success Criteria**:
  1. 2 micro-lessons ship (pl-broadcast-deals, pl-commercial-model), each verified by a separate verifier
  2. Watch Gym mission: Watch a broadcast and count the overseas markets mentioned.
  3. Write or speak: Write a 4-line summary of where PL money comes from.; scout prompt: What does a broadcast deal change about squad budgets?
  4. Practice: Chart PL revenue by source across seasons.; assessment: Explain how central money flows to clubs. (commercial-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 418: T27.2.3 Reading a PL club's accounts
**Goal**: The learner can study atom T27.2.3 "Reading a PL club's accounts" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 417
**Requirements**: ATM-T27.2.3
**Brief rows**: MP-7-T27-10
**Success Criteria**:
  1. 2 micro-lessons ship (pick-a-club-accounts, accounts-to-strategy), each verified by a separate verifier
  2. Watch Gym mission: Watch the chosen club's summer business and find it in the accounts.
  3. Write or speak: Write a one-page club financial health note.; scout prompt: What can this club afford next window?
  4. Practice: Complete a guided read of one real filing.; assessment: Interpret a real club's accounts and state one strategic implication. (club-budgeting, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 419: T27.3.1 Squad, homegrown, permits, EPPP
**Goal**: The learner can study atom T27.3.1 "Squad, homegrown, permits, EPPP" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 418
**Requirements**: ATM-T27.3.1
**Brief rows**: MP-7-T27-03, MP-7-T27-04, MP-7-T27-05, MP-7-T27-06, MP-3-68
**Success Criteria**:
  1. 3 micro-lessons ship (pl-squad-rules, homegrown-rules, permits-and-eppp-recap), each verified by a separate verifier
  2. Watch Gym mission: Watch a team sheet and check it against the squad rules.
  3. Write or speak: Write a squad-list compliance check.; scout prompt: Does signing this player push someone off the list?
  4. Practice: Build a legal 25-man list from a given squad.; assessment: Build a compliant squad list and spot one homegrown breach. (regulatory-compliance, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 420: T27.4.1 Strategy by club type
**Goal**: The learner can study atom T27.4.1 "Strategy by club type" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 419
**Requirements**: ATM-T27.4.1
**Brief rows**: MP-3-74
**Success Criteria**:
  1. 2 micro-lessons ship (four-club-types, strategy-per-type), each verified by a separate verifier
  2. Watch Gym mission: Watch one club from each type and note the squad shape.
  3. Write or speak: Write a strategy line for each of four club types.; scout prompt: Which club type gets most value from data-led recruitment?
  4. Practice: Place all 20 PL clubs into the four types with a reason each.; assessment: Match strategies to club types and justify a borderline club. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 421: T27.5.1 Saudi Pro League structure
**Goal**: The learner can study atom T27.5.1 "Saudi Pro League structure" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 420
**Requirements**: ATM-T27.5.1
**Brief rows**: MP-7-T27-11, MP-3-76
**Success Criteria**:
  1. 2 micro-lessons ship (spl-structure, pl-to-spl-translation), each verified by a separate verifier
  2. Watch Gym mission: Watch an SPL match and note one tactical and one squad difference from the PL.
  3. Write or speak: Write a 5-line comparison of PL and SPL governance.; scout prompt: Which PL recruitment lesson transfers directly to an SPL club?
  4. Practice: Fill a PL-versus-SPL comparison grid with dated sources.; assessment: Explain how one PL concept applies in the SPL context. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 422: T27.5.2 PACE and foreign-player rules
**Goal**: The learner can study atom T27.5.2 "PACE and foreign-player rules" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 421
**Requirements**: ATM-T27.5.2
**Brief rows**: MP-7-T27-12, MP-7-T27-13
**Success Criteria**:
  1. 2 micro-lessons ship (what-is-pace, spl-foreign-player-rules), each verified by a separate verifier
  2. Watch Gym mission: Watch an SPL lineup and count the foreign players against the limit.
  3. Write or speak: Write a squad-list check for an SPL club.; scout prompt: Which foreign slot would you spend on this target?
  4. Practice: Build a legal SPL squad list from a given squad.; assessment: Apply the current foreign-player limit to an SPL squad (date-stamped). (regulatory-compliance, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 423: T27.5.3 Career paths at home
**Goal**: The learner can study atom T27.5.3 "Career paths at home" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 422
**Requirements**: ATM-T27.5.3
**Brief rows**: MP-7-T27-14
**Success Criteria**:
  1. 2 micro-lessons ship (careers-in-saudi-football, from-data-to-sd), each verified by a separate verifier
  2. Watch Gym mission: Watch an SPL club's media and identify the staff roles shown.
  3. Write or speak: Write a 3-step career plan into one football role.; scout prompt: Which first role would build the most transferable experience?
  4. Practice: Map entry roles to the senior roles they lead to.; assessment: Build a career route from an entry role to sporting director. (sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 424: T33.1.1 FIFA and the pyramid
**Goal**: The learner can study atom T33.1.1 "FIFA and the pyramid" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 423
**Requirements**: ATM-T33.1.1
**Brief rows**: BB-T33-00, BB-T33-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (pyramid-of-bodies, statutes-and-who-binds-whom, why-swiss-law-sits-underneath), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where fifa and the pyramid decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of fifa and the pyramid for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where fifa and the pyramid affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on fifa and the pyramid as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why fifa and the pyramid matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 425: T33.1.2 Football Tribunal and the DRC
**Goal**: The learner can study atom T33.1.2 "Football Tribunal and the DRC" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 424
**Requirements**: ATM-T33.1.2
**Brief rows**: BB-T33-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (what-the-tribunal-hears, process-and-timelines, typical-outcomes), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where football tribunal and the drc decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of football tribunal and the drc for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where football tribunal and the drc affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on football tribunal and the drc as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why football tribunal and the drc matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 426: T33.1.3 CAS and EU courts
**Goal**: The learner can study atom T33.1.3 "CAS and EU courts" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 425
**Requirements**: ATM-T33.1.3
**Brief rows**: BB-T33-C1-03
**Success Criteria**:
  1. 3 micro-lessons ship (cas-arbitration-and-appeal, diarra-and-its-effects, seraing-and-the-limits-of-cas), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where cas and eu courts decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of cas and eu courts for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where cas and eu courts affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on cas and eu courts as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why cas and eu courts matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 427: T33.2.1 Contract stability and breach
**Goal**: The learner can study atom T33.2.1 "Contract stability and breach" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 426
**Requirements**: ATM-T33.2.1
**Brief rows**: BB-T33-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (protected-periods, just-cause-and-breach, calculating-compensation), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where contract stability and breach decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of contract stability and breach for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where contract stability and breach affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on contract stability and breach as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why contract stability and breach matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 428: T33.3.1 International minor transfers
**Goal**: The learner can study atom T33.3.1 "International minor transfers" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 427
**Requirements**: ATM-T33.3.1
**Brief rows**: BB-T33-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-general-ban, exceptions, approval-workflow), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where international minor transfers decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of international minor transfers for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where international minor transfers affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on international minor transfers as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why international minor transfers matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 429: T33.3.2 Academy protection and safeguarding
**Goal**: The learner can study atom T33.3.2 "Academy protection and safeguarding" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 428
**Requirements**: ATM-T33.3.2
**Brief rows**: BB-T33-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (duties-of-care, safeguarding-structures, red-flags-a-director-must-act-on), each verified by a separate verifier
  2. Watch Gym mission: Watch a touchline or post-match clip and note one moment where academy protection and safeguarding shows up in behaviour.
  3. Write or speak: Speak a 90-second briefing on academy protection and safeguarding as if to a head coach.; scout prompt: Scout prompt: observe one coach or official and note how academy protection and safeguarding appears in behaviour during a match.
  4. Practice: Practice: rank four possible responses in a short scenario on academy protection and safeguarding, then explain the top pick.; assessment: Explain in three sentences why academy protection and safeguarding matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 430: T33.4.1 Third-party ownership
**Goal**: The learner can study atom T33.4.1 "Third-party ownership" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 429
**Requirements**: ATM-T33.4.1
**Brief rows**: BB-T33-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-tpo-was, why-it-was-banned, what-remains-legal-sell-ons-funds), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where third-party ownership decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of third-party ownership for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where third-party ownership affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on third-party ownership as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why third-party ownership matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 431: T33.5.1 The anti-doping system
**Goal**: The learner can study atom T33.5.1 "The anti-doping system" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 430
**Requirements**: ATM-T33.5.1
**Brief rows**: BB-T33-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (the-code-and-strict-liability, whereabouts-and-testing, tues-explained), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where the anti-doping system decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of the anti-doping system for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where the anti-doping system affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on the anti-doping system as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why the anti-doping system matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 432: T33.5.2 Doping cases and club duties
**Goal**: The learner can study atom T33.5.2 "Doping cases and club duties" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 431
**Requirements**: ATM-T33.5.2
**Brief rows**: BB-T33-C5-02
**Success Criteria**:
  1. 3 micro-lessons ship (reading-a-sanction, case-studies, what-the-club-must-do), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where doping cases and club duties decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of doping cases and club duties for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where doping cases and club duties affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on doping cases and club duties as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why doping cases and club duties matters to a sporting director and give one example. (regulatory-compliance, player-welfare-and-safeguarding)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 433: T38.1.1 SAFF, SPL and the ministry
**Goal**: The learner can study atom T38.1.1 "SAFF, SPL and the ministry" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 432
**Requirements**: ATM-T38.1.1
**Brief rows**: BB-T38-00, BB-T38-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (three-bodies-three-jobs, federation-versus-league, reading-saff-documents), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where saff, spl and the ministry decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of saff, spl and the ministry for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where saff, spl and the ministry affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on saff, spl and the ministry as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why saff, spl and the ministry matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 434: T38.1.2 Club ownership and privatisation
**Goal**: The learner can study atom T38.1.2 "Club ownership and privatisation" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 433
**Requirements**: ATM-T38.1.2
**Brief rows**: BB-T38-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (pif-owned-clubs, privatisation-programme, fan-and-commercial-effect), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of club ownership and privatisation.
  3. Write or speak: Write a one-paragraph note to a board member explaining club ownership and privatisation and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what club ownership and privatisation would change in how you judge it.
  4. Practice: Practice: fill a worked table for club ownership and privatisation using a made-up club with round numbers.; assessment: Explain in three sentences why club ownership and privatisation matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 435: T38.2.1 Foreign quota, lists and windows
**Goal**: The learner can study atom T38.2.1 "Foreign quota, lists and windows" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 434
**Requirements**: ATM-T38.2.1
**Brief rows**: BB-T38-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (2026-27-10-foreigners-in-25, windows-and-development-rules, proposed-changes-press-only), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where foreign quota, lists and windows decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of foreign quota, lists and windows for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where foreign quota, lists and windows affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on foreign quota, lists and windows as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why foreign quota, lists and windows matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 436: T38.3.1 Saudi cups and Asia
**Goal**: The learner can study atom T38.3.1 "Saudi cups and Asia" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 435
**Requirements**: ATM-T38.3.1
**Brief rows**: BB-T38-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (domestic-cups, super-cup, afc-champions-league-elite), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where saudi cups and asia decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of saudi cups and asia for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where saudi cups and asia affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on saudi cups and asia as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why saudi cups and asia matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 437: T38.3.2 Club World Cup and Asian slots
**Goal**: The learner can study atom T38.3.2 "Club World Cup and Asian slots" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 436
**Requirements**: ATM-T38.3.2
**Brief rows**: BB-T38-C3-02
**Success Criteria**:
  1. 3 micro-lessons ship (how-asian-clubs-qualify, slot-allocation, what-it-is-worth), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where club world cup and asian slots decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of club world cup and asian slots for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where club world cup and asian slots affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on club world cup and asian slots as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why club world cup and asian slots matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 438: T38.4.1 Vision 2030 and sport
**Goal**: The learner can study atom T38.4.1 "Vision 2030 and sport" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 437
**Requirements**: ATM-T38.4.1
**Brief rows**: BB-T38-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (vision-2030-sport-goals, investment-so-far, measuring-success), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of vision 2030 and sport.
  3. Write or speak: Write a one-paragraph note to a board member explaining vision 2030 and sport and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what vision 2030 and sport would change in how you judge it.
  4. Practice: Practice: fill a worked table for vision 2030 and sport using a made-up club with round numbers.; assessment: Explain in three sentences why vision 2030 and sport matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 439: T38.4.2 The 2034 World Cup
**Goal**: The learner can study atom T38.4.2 "The 2034 World Cup" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 438
**Requirements**: ATM-T38.4.2
**Brief rows**: BB-T38-C4-02
**Success Criteria**:
  1. 3 micro-lessons ship (hosting-awarded, stadium-programme, climate-and-calendar), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of the 2034 world cup.
  3. Write or speak: Write a one-paragraph note to a board member explaining the 2034 world cup and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what the 2034 world cup would change in how you judge it.
  4. Practice: Practice: fill a worked table for the 2034 world cup using a made-up club with round numbers.; assessment: Explain in three sentences why the 2034 world cup matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 440: T38.5.1 Academies and the national team
**Goal**: The learner can study atom T38.5.1 "Academies and the national team" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 439
**Requirements**: ATM-T38.5.1
**Brief rows**: BB-T38-C5-01
**Success Criteria**:
  1. 3 micro-lessons ship (academy-system, youth-leagues, national-team-pipeline), each verified by a separate verifier
  2. Watch Gym mission: Watch a short interview or match clip and mark where academies and the national team would matter for a career decision.
  3. Write or speak: Write a one-paragraph plan stating which step on academies and the national team you would take first and why.; scout prompt: Scout prompt: find three public profiles or job posts that show academies and the national team and compare them.
  4. Practice: Practice: map the learner's current skills against academies and the national team and pick one gap to close this month.; assessment: Explain in three sentences why academies and the national team matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 441: T38.5.2 Foreign stars, wages, recruitment
**Goal**: The learner can study atom T38.5.2 "Foreign stars, wages, recruitment" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 440
**Requirements**: ATM-T38.5.2
**Brief rows**: BB-T38-C5-02
**Success Criteria**:
  1. 3 micro-lessons ship (wage-inflation, recruitment-model-change, what-it-means-for-local-players), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of foreign stars, wages, recruitment.
  3. Write or speak: Write a one-paragraph note to a board member explaining foreign stars, wages, recruitment and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what foreign stars, wages, recruitment would change in how you judge it.
  4. Practice: Practice: fill a worked table for foreign stars, wages, recruitment using a made-up club with round numbers.; assessment: Explain in three sentences why foreign stars, wages, recruitment matters to a sporting director and give one example. (sporting-strategy, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 442: T43.1.1 Super League and the Fan-led Review
**Goal**: The learner can study atom T43.1.1 "Super League and the Fan-led Review" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 441
**Requirements**: ATM-T43.1.1
**Brief rows**: BB-T43-00, BB-T43-C1-01
**Success Criteria**:
  1. 3 micro-lessons ship (super-league-2021, the-fan-led-review, what-it-recommended), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what super league and the fan-led review changed about the game.
  3. Write or speak: Write a five-line timeline of super league and the fan-led review with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to super league and the fan-led review.
  4. Practice: Practice: put six events about super league and the fan-led review on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why super league and the fan-led review matters to a sporting director and give one example. (regulatory-compliance, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 443: T43.1.2 Club collapses
**Goal**: The learner can study atom T43.1.2 "Club collapses" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 442
**Requirements**: ATM-T43.1.2
**Brief rows**: BB-T43-C1-02
**Success Criteria**:
  1. 3 micro-lessons ship (bury, macclesfield, reading-and-lessons), each verified by a separate verifier
  2. Watch Gym mission: Watch an archive-style clip or reconstruction and spot what club collapses changed about the game.
  3. Write or speak: Write a five-line timeline of club collapses with one date-stamped source per line.; scout prompt: Scout prompt: find one current Premier League club whose present situation traces to club collapses.
  4. Practice: Practice: put six events about club collapses on a timeline in the right order with the cause of each.; assessment: Explain in three sentences why club collapses matters to a sporting director and give one example. (regulatory-compliance, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 444: T43.2.1 The regulator: Act and licence
**Goal**: The learner can study atom T43.2.1 "The regulator: Act and licence" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 443
**Requirements**: ATM-T43.2.1
**Brief rows**: BB-T43-C2-01
**Success Criteria**:
  1. 3 micro-lessons ship (what-the-act-created, licence-conditions-and-timeline, owners-and-directors-test), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where the regulator: act and licence decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of the regulator: act and licence for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where the regulator: act and licence affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on the regulator: act and licence as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why the regulator: act and licence matters to a sporting director and give one example. (regulatory-compliance, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 445: T43.3.1 Fan voice and heritage
**Goal**: The learner can study atom T43.3.1 "Fan voice and heritage" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 444
**Requirements**: ATM-T43.3.1
**Brief rows**: BB-T43-C3-01
**Success Criteria**:
  1. 3 micro-lessons ship (advisory-boards, shadow-boards, golden-share-and-heritage), each verified by a separate verifier
  2. Watch Gym mission: Watch a short clip where fan voice and heritage decided a moment; name the rule and call the decision before the reveal.
  3. Write or speak: Write or speak a 60-second explanation of fan voice and heritage for a new owner, using one example.; scout prompt: Scout prompt: in your next match, note one moment where fan voice and heritage affected play, and log it with a minute stamp.
  4. Practice: Practice: classify six short scenarios on fan voice and heritage as allowed, sanctioned or unclear, then check against the source.; assessment: Explain in three sentences why fan voice and heritage matters to a sporting director and give one example. (regulatory-compliance, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 446: T43.4.1 What Saudi could borrow
**Goal**: The learner can study atom T43.4.1 "What Saudi could borrow" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 445
**Requirements**: ATM-T43.4.1
**Brief rows**: BB-T43-C4-01
**Success Criteria**:
  1. 3 micro-lessons ship (models-side-by-side, what-transfers-across-systems, what-does-not), each verified by a separate verifier
  2. Watch Gym mission: Watch a clip of a signing or club announcement and place it on a one-screen map of what saudi could borrow.
  3. Write or speak: Write a one-paragraph note to a board member explaining what saudi could borrow and the decision it forces.; scout prompt: Scout prompt: choose one real deal or club and list what what saudi could borrow would change in how you judge it.
  4. Practice: Practice: fill a worked table for what saudi could borrow using a made-up club with round numbers.; assessment: Explain in three sentences why what saudi could borrow matters to a sporting director and give one example. (regulatory-compliance, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 447: T28.1.2 KPIs and how roles fail
**Goal**: The learner can study atom T28.1.2 "KPIs and how roles fail" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 446
**Requirements**: ATM-T28.1.2
**Brief rows**: MP-7.1-21, MP-7.1-22
**Success Criteria**:
  1. 2 micro-lessons ship (role-kpis, how-roles-fail), each verified by a separate verifier
  2. Watch Gym mission: Watch a team's season and judge which role's KPIs it reflects most.
  3. Write or speak: Write the three KPIs and one failure mode for one role.; scout prompt: How is a head of recruitment judged after two seasons?
  4. Practice: Match KPIs and failure stories to roles.; assessment: Choose fair KPIs for a role and explain a common failure. (department-leadership)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 448: T28.1.3 Role outputs and model answers
**Goal**: The learner can study atom T28.1.3 "Role outputs and model answers" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 447
**Requirements**: ATM-T28.1.3
**Brief rows**: MP-7.1-23
**Success Criteria**:
  1. 2 micro-lessons ship (outputs-by-role, template-and-model-answer), each verified by a separate verifier
  2. Watch Gym mission: Watch a match and produce the first draft of one role output.
  3. Write or speak: Write one role output from its template and compare with the model answer.; scout prompt: Which output would a scout produce after this match?
  4. Practice: Score your output against the model answer with the rubric.; assessment: Score an output against a model answer and fix two gaps. (stakeholder-presentation, scouting-reports)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 449: T28.2.1 The club simulator
**Goal**: The learner can study atom T28.2.1 "The club simulator" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 448
**Requirements**: ATM-T28.2.1
**Brief rows**: MP-7-T28-00, MP-7-T28-01, MP-3-95
**Success Criteria**:
  1. 2 micro-lessons ship (how-the-simulator-works, decisions-link-to-lessons), each verified by a separate verifier
  2. Watch Gym mission: Watch the simulated club's last real-style match and set your season goals.
  3. Write or speak: Write a season objectives memo for the simulated club.; scout prompt: What does the club's squad need before the first window?
  4. Practice: Set up the simulated club: league position target, budget, philosophy draft.; assessment: Set season goals consistent with the club's type and budget. (sporting-strategy, club-budgeting)
  5. New component MP-7-T28-00 built before the lesson that needs it; `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 450: T28.3.1 Seat: sporting director
**Goal**: The learner can study atom T28.3.1 "Seat: sporting director" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 449
**Requirements**: ATM-T28.3.1
**Brief rows**: MP-7-T28-S1-00, MP-7-T28-S1-01, MP-7-T28-S1-02, MP-7-T28-S1-03, MP-7-T28-S1-04
**Success Criteria**:
  1. 3 micro-lessons ship (sd-seat-philosophy-coach, sd-seat-windows, sd-seat-board), each verified by a separate verifier
  2. Watch Gym mission: Watch the simulated club and confirm the philosophy shows on the pitch.
  3. Write or speak: Speak a 5-minute board presentation on your window.; scout prompt: Which signing best fits your philosophy?
  4. Practice: Run two windows in the simulator inside SCR.; assessment: Board rubric: philosophy, coach hire, windows and SCR compliance. (sporting-strategy, board-and-owner-relations, regulatory-compliance)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 451: T28.3.2 Seat: head coach
**Goal**: The learner can study atom T28.3.2 "Seat: head coach" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 450
**Requirements**: ATM-T28.3.2
**Brief rows**: MP-7-T28-S2-00, MP-7-T28-S2-01, MP-7-T28-S2-02, MP-7-T28-S2-03, MP-7-T28-S2-04, MP-7-T28-S2-05
**Success Criteria**:
  1. 3 micro-lessons ship (coach-seat-game-plan, coach-seat-matchday, coach-seat-talks-press), each verified by a separate verifier
  2. Watch Gym mission: Watch the opponent and pick the plan's key matchup.
  3. Write or speak: Speak a half-time team talk and a press answer.; scout prompt: Which opponent player would your scout warn about?
  4. Practice: Run a simulated match day with in-game changes.; assessment: Rubric: game plan quality, in-game decisions, talk and press. (game-planning, in-game-adjustment, player-communication)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 452: T28.3.3 Seat: performance analysis
**Goal**: The learner can study atom T28.3.3 "Seat: performance analysis" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 451
**Requirements**: ATM-T28.3.3
**Brief rows**: MP-7-T28-S3-00, MP-7-T28-S3-01, MP-7-T28-S3-02, MP-7-T28-S3-03
**Success Criteria**:
  1. 3 micro-lessons ship (analysis-seat-dossier, analysis-seat-live, analysis-seat-review), each verified by a separate verifier
  2. Watch Gym mission: Watch the opponent's last match and build the dossier clips.
  3. Write or speak: Write the opposition dossier and deliver the post-match review.; scout prompt: Which opponent player deserves a recruitment note?
  4. Practice: Run live analysis during a simulated match.; assessment: Rubric: dossier accuracy, live calls, review clarity. (opposition-analysis, live-match-analysis, post-match-review)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 453: T28.3.4 Seat: data science
**Goal**: The learner can study atom T28.3.4 "Seat: data science" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 452
**Requirements**: ATM-T28.3.4
**Brief rows**: MP-7-T28-S4-00, MP-7-T28-S4-01, MP-7-T28-S4-02
**Success Criteria**:
  1. 3 micro-lessons ship (data-seat-question, data-seat-model, data-seat-convince), each verified by a separate verifier
  2. Watch Gym mission: Watch the clips behind your model's top finding.
  3. Write or speak: Write a model write-up and speak a 2-minute coach pitch.; scout prompt: Can your model help the recruitment seat?
  4. Practice: Build a model on open data answering one club question.; assessment: Rubric: question value, method, honesty, adoption pitch. (statistical-modelling, stakeholder-presentation, uncertainty-quantification)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 454: T28.3.5 Seat: head of recruitment
**Goal**: The learner can study atom T28.3.5 "Seat: head of recruitment" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 453
**Requirements**: ATM-T28.3.5
**Brief rows**: MP-7-T28-S5-00, MP-7-T28-S5-01, MP-7-T28-S5-02, MP-7-T28-S5-03
**Success Criteria**:
  1. 3 micro-lessons ship (recruitment-seat-shortlist, recruitment-seat-reports, recruitment-seat-succession), each verified by a separate verifier
  2. Watch Gym mission: Watch your top target and finish the live report.
  3. Write or speak: Write two scouting reports and defend them in a recruitment meeting.; scout prompt: Which target would you sign tomorrow?
  4. Practice: Run the shortlist to a final three in the simulator.; assessment: Rubric: shortlist logic, report quality, defence, succession plan. (data-led-target-ranking, scouting-reports, squad-planning)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 455: T28.3.6 Seat: academy director
**Goal**: The learner can study atom T28.3.6 "Seat: academy director" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 454
**Requirements**: ATM-T28.3.6
**Brief rows**: MP-7-T28-S6-00, MP-7-T28-S6-01, MP-7-T28-S6-02
**Success Criteria**:
  1. 2 micro-lessons ship (academy-seat-pathway, academy-seat-loans), each verified by a separate verifier
  2. Watch Gym mission: Watch an academy match and pick one promotion candidate.
  3. Write or speak: Write a pathway plan and a loan decision memo.; scout prompt: Which academy player could replace a planned signing?
  4. Practice: Decide loans and promotions for a simulated cohort.; assessment: Rubric: pathway logic, loan fit, promotion timing. (player-pathway-planning, loan-placement)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 456: T28.3.7 Seat: CEO
**Goal**: The learner can study atom T28.3.7 "Seat: CEO" in 3–4 micro-lessons and practise it.
**Depends on**: Phase 455
**Requirements**: ATM-T28.3.7
**Brief rows**: MP-7-T28-S7-00, MP-7-T28-S7-01, MP-7-T28-S7-02, MP-7-T28-S7-03
**Success Criteria**:
  1. 3 micro-lessons ship (ceo-seat-budget, ceo-seat-commercial, ceo-seat-crisis), each verified by a separate verifier
  2. Watch Gym mission: Watch the season's turning-point match and assess its financial impact.
  3. Write or speak: Speak a crisis statement and write a budget memo.; scout prompt: Does the budget leave room for the recruitment seat's top target?
  4. Practice: Set the budget and run a crisis in the simulator.; assessment: Rubric: budget balance, commercial deal value, crisis handling. (club-budgeting, commercial-strategy, board-and-owner-relations)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 457: T28.4.1 Role exams
**Goal**: The learner can study atom T28.4.1 "Role exams" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 456
**Requirements**: ATM-T28.4.1
**Brief rows**: MP-7.1-26
**Success Criteria**:
  1. 2 micro-lessons ship (how-role-exams-work, rubric-grading), each verified by a separate verifier
  2. Watch Gym mission: Watch the exam scenario clip and start your deliverable.
  3. Write or speak: Write or speak the role exam deliverable.; scout prompt: Which scouting evidence does your exam deliverable rely on?
  4. Practice: Sit one role exam: scenario plus deliverable, graded by rubric.; assessment: Pass a role exam rubric at the set threshold. (stakeholder-presentation)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

### Phase 458: T28.4.2 Season review and portfolio
**Goal**: The learner can study atom T28.4.2 "Season review and portfolio" in 2–4 micro-lessons and practise it.
**Depends on**: Phase 457
**Requirements**: ATM-T28.4.2
**Brief rows**: MP-7-T28-02, MP-3-96, MP-7.1-27
**Success Criteria**:
  1. 2 micro-lessons ship (season-review, portfolio-pieces), each verified by a separate verifier
  2. Watch Gym mission: Watch your simulated season highlights and pick the evidence for each portfolio piece.
  3. Write or speak: Write the portfolio cover note for an employer.; scout prompt: Which piece best proves your scouting judgement?
  4. Practice: Assemble one portfolio piece per seat from public data only.; assessment: Portfolio rubric: one piece per role, public data, clear claims. (stakeholder-presentation, sporting-strategy)
  5. `npm run coverage:check -- --level ship` passes for this phase
**Plans**: TBD

<!-- END GENERATED -->

## Progress

**Execution Order:**
Phases 1 -> 8 ran in numeric order (Phases 2 and 3 in parallel). From Phase 8 the order is 8 -> 9 -> 10 -> 11 -> 12 -> 13 -> 14 -> 8.1 -> 8.2 -> 15 -> 16 -> ... -> 458: the coverage gate and the rebrand, phone and build-feed phases come first so new content is built once in the new look (handover 2026-12-04, ADR 0027). Phases 8.1 and 8.2 keep their numbers.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Setup & Contracts | 9/9 | Complete    | 2026-11-28 |
| 2. Research Wave 1 | 21/21 | Complete    | 2026-11-28 |
| 3. Pitch Standard & Data Pipeline | 11/11 | Complete    | 2026-11-28 |
| 4. Design Direction & System | 17/17 | Complete    | 2026-11-28 |
| 5. Content Engine, App Shell & Deploy | 20/20 | Complete    | 2026-11-29 |
| 6. Learner Experience & Progress | 17/17 | Complete    | 2026-11-29 |
| 7. Golden Lesson & Track 0 | 21/21 | Complete    | 2026-11-30 |
| 8. Track 1 & Watch Gym Level 1 | 32/32 | Complete | 2026-12-04 |
| 9. Coverage ledger and gate | 1/1 | Complete | 2026-12-04 |
| 10. Rebrand: direction and design documents | 1/1 | Complete | 2026-12-04 |
| 11. Re-skin: tokens, primitives and pitch | 1/1 | Complete | 2026-12-04 |
| 13. Phone and touch | 1/1 | Complete | 2026-12-04 |
| 14. Build feed and stable preview | 1/1 | Complete | 2026-12-04 |
| 17. Companion: text chat shell and pairing | 1/1 | Complete | 2026-12-04 |
| 24. Companion: grounded answers and evaluation gate | 1/1 | Complete | 2026-12-04 |
| 28. Companion: app-awareness tools | 1/1 | Complete | 2026-12-04 |
| 32. Companion: voice out | 1/1 | Complete | 2026-12-04 |
| 40. Companion: memory core | 1/1 | Complete | 2026-12-04 |
| 8.1. Offside & Chapters 3-4 | 24/36 | In Progress | - |
| 8.2. Board, timeline, Chapters 5-6 & close-out | 0/TBD | Not started | - |
