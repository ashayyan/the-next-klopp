# Phase 7: Golden Lesson & Track 0 - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 7 pushes one real lesson through every layer, polishes it into the golden lesson that later lessons copy, and ships Track 0 (Start here):

- a tracer lesson through spec, MDX, data artifact, scene, interaction, citation, event, SRS card, feedback mirror and walker, proven in CI (GOLD-01)
- the same lesson polished into the golden lesson: it passes every quality gate and is recorded as the reference template (GOLD-02)
- a short app tour of lessons, reviews and low-energy mode (T0-01)
- a placement diagnostic in short resumable chunks, with "Not sure yet", confidence plus correctness, a provisional known / shaky / new map, no score, and one PFSA question (T0-02)
- a personal goals page (T0-03)
- a Role Map overview with a role card for each senior role in brief §7.1 (T0-04)
- the learning loop explained visually (T0-05)

Out of scope: the rest of Track 1, the interactive offside demo, Tactics Board v1 and Watch Gym (Phase 8); full role pathways (week in the life, KPIs, outputs, readiness meter, role exam, portfolio, career entry points) in later phases; any pipeline run (no python runs in this repo); new Dexie tables.

Requirements: GOLD-01, GOLD-02, T0-01, T0-02, T0-03, T0-04, T0-05.

</domain>

<decisions>
## Implementation Decisions

The learner delegated every grey area to Claude for this autonomous run ("choose all the recommended choices and close every grey area with the best answer"). Every answer below is the recommended option. Everything locked in 05-CONTEXT (lesson spec v1, Lesson Loop order, validator rules, registry with fallback and oracle, generic walker, verification records, build split) and 06-CONTEXT D-01..D-50 (Dexie v1 schema, no streaks, FSRS-6 adapter, cap 15, copy lint, Inkworks rules D-44..D-49, one primary home action) carries forward unchanged.

### Golden lesson topic and shape (GOLD-01, GOLD-02)
- **D-01:** The golden lesson is the Track 1 concept `pitch-dimensions` ("How big is a pitch?"), lesson id `pitch-dimensions`, at `content/tracks/t01-the-game/<chapter>/pitch-dimensions/`. Reasons: it is the first Track 1 concept in curriculum order with no prerequisites that suits a visual lesson (`first-laws-and-passing-game` is history with little to touch); it shows off the Pitch Standard; it has strong verified sources (IFAB Laws 2026/27 Law 1 with `effective_date` 2026-07-01, PL Handbook 2026/27 Rule K.17), so it exercises the regulation date-stamp gate; and it does not take Phase 8's offside demo. Phase 8 counts it as the first shipped Track 1 lesson and builds `pitch-markings` on it. — **Reversibility:** costly — once shipped its ids are frozen (CONT-06) and later lessons copy its structure.
- **D-02:** The tracer and the golden lesson are the same lesson. A thin tracer version (status `draft`, minimal copy, every layer wired) lands first and goes green in CI; the same lesson is then polished to `shipped`. No throwaway tracer fixture.
- **D-03:** Step plan (template `regulation`, about 7 min, effort `normal`):
  - hook: "Is every Premier League pitch the same size?" over the Pitch Standard.
  - see: Law 1 ranges drawn as a minimum and a maximum rectangle (touchline 90-120 m, goal line 45-90 m, international 100-110 m by 64-75 m), each figure in a `<Rule>` with the edition and as-of date.
  - touch: a new registered interaction `pitch-size`: drag a pitch corner (or use two steppers in the fallback) inside the Law 1 ranges; the readout says whether the size is legal under Law 1, for international matches, and against PL Rule K.17 105 x 68 m.
  - predict then reveal: "Where does 105 x 68 sit in the Law's range?" answered by `tap-pitch` on a range strip or by choice; reveal names the gap in words (D-20 style).
  - do: the published Wyscout scene (Manchester City 5-0 Liverpool, 9 Sep 2017, Sané goal, `wyscout/v1-809b8aff1fda`, CC-BY-4.0) drawn on the 105 x 68 m pitch; the learner reads how far the move travelled in metres from a `<Stat data=…>` value, and sees that provider frames are scaled to the pitch (pitch-geometry findings on provider frames).
  - lock-in: 3 quiz items (touchline range, goal-line range, PL size), feeding FSRS cards (D-27 of Phase 6).
  - connect: links to `pitch-markings` and `pitch-areas` on the concept map.
- **D-04:** The data artifact is the already published Wyscout scene; no new pipeline output is made (no python runs). The lesson uses `dataRefs` pinned to that version and the CC-BY attribution through the source chip.
- **D-05:** `pitch-size` registers like every interaction: Zod props (ranges, snap step in metres, comparison sizes), lazy component, keyboard fallback (two labelled number steppers in 1 m steps), walker oracle, one driver value (the width/length pair), reduced-motion safe. It reuses `useDraggableEntity`, the inverse transform and keyboard nudge.

### Tracer layer proof (GOLD-01)
- **D-06:** A layer check `tests/walker/layers.spec.ts` runs on every lesson the manifest marks `reference: true` (an additive optional spec field; exactly one lesson, the golden lesson). After the walk it asserts all ten layers: spec valid (validator), MDX steps match spec, data ref resolves to the catalog manifest and hash, scene renders and its driver moves, every interaction oracle completes, each claim chip opens a registry entry, an `attempts` row and a `studyDays` row exist (event), FSRS `cards` rows exist for the lock-in items, a confusion note posted on one step appears in `feedback/<YYYY-MM>.jsonl` through the preview plugin (feedback mirror), and the walker manifest lists the lesson. It runs inside the existing walker job, so no new required check (ADR 0007).
- **D-07:** The walker build includes the reference lesson while it is `draft`; the study and Vercel builds include it only once `shipped` (ADR 0005 / 05-CONTEXT draft rule).

### Golden lesson quality gates and template record (GOLD-02)
- **D-08:** Gates, all required before `shipped`: validator (`screen-words`, `bare-number`, `citation`, `data-ref`, lock-in count, glossary terms), separate-verifier fact check written to `verification.json` by a fresh sub-agent on Opus (the lesson has regulation claims, 05-CONTEXT rule), taste-skill review at 375, 768 and 1440 via `npm run review:screens` with findings fixed, axe zero violations, keyboard-only and reduced-motion walks, performance budget (perf-budget.json), role tags and competencies (from the concept-map node, at least `head-coach`, `first-team-analyst`, `data-engineer`/`recruitment-analyst` where the provider-frame step serves them — the planner confirms against `research/roles.json` and `competencies.json`), regulation date-stamps on every `<Rule>`, Inkworks rules 1-8 (ADR 0012), `content:freeze`, and a `whats-new.json` entry.
- **D-09:** The golden lesson is recorded as the reference template in ADR `docs/decisions/0015-golden-lesson-reference-template.md` (lesson id, why, what later lessons copy) plus `docs/lesson-playbook.md`: an authoring checklist taken from the golden lesson (file layout, step plan per stage, claim components, interaction registration, verification, review at 3 widths, ship steps). Later lesson plans must cite the playbook.
- **D-10:** "Learner plays it start to finish in one short session" is proven by the walker in CI and recorded as a learner UAT item for verify-work; it does not block planning or execution.
- **D-11:** New glossary terms the lesson needs (for example `touchline`, `goal-line`, `law-1`) go into `content/glossary.json` with sources, drafted by Haiku and checked by the verifier (Phase 6 D-13..D-15).

### App tour (T0-01)
- **D-12:** The app tour is a short Track 0 lesson `how-the-app-works` (template `concept`, about 4 min, effort `low`), not a coach-mark overlay on the live UI. Reason: tutorials that sit on top of the product are often skipped and showed no task benefit in an NN/g test of 70 users, so the tour teaches by doing in a safe copy. It runs the Lesson Loop on mini replicas built from the real components in a demo state: home with one action (see), tap "Short session, about 4 min" in the replica (touch), "After two weeks away, what does home show?" (predict, reveal the welcome-back card with no backlog), find "I'm confused here" (do), 2 lock-in items, connect to `the-lesson-loop`.
- **D-13:** Tour quiz items are about the app, not football, so they carry an additive optional quiz field `review: false` and never enter FSRS. The `lock-in-count` rule still counts them.
- **D-14:** First visit: home's one primary action is "Start here: how this app works" because it is first in curriculum order (D-50 selector unchanged). The tour is always re-playable from Track 0 and from a quiet "How this app works" link in the shell footer.

### Learning loop explained visually (T0-05)
- **D-15:** A second Track 0 lesson `the-lesson-loop` (template `concept`, about 5 min): a loop diagram whose one driver value is the stage index (Inkworks rule 1), with step, scrub and named honest phases (the eight stages hook, see, touch, predict, reveal, do, lock-in, connect). Touch: step around the loop and see a thumbnail of that stage from the golden lesson. Predict: "Which stage comes after you guess?" Learning-science claims (retrieval practice, spacing, pretesting) are `<Fact>` claims citing registry ids `src-dunlosky-learning-techniques-2013`, `src-cepeda-distributed-practice-2006`, `src-richland-pretesting-2009`. Its lock-in items are football-free study habits, also `review: false`.

### Placement diagnostic (T0-02)
- **D-16:** Four chunks, each 6 items and about 3 minutes, taken in any order, on any day: (1) The game: laws, pitch, positions, formations (Track 1); (2) Space and phases: zones, half-spaces, phases of play, pressing (Tracks 2-3); (3) Watching and analysis: what analysts watch, opposition-report basics (Track 4 and analysis); (4) Scouting and data: scouting reports, event data, xG basics (Tracks 21 and data). 24 items in all. It tests basics on purpose (PFSA baseline is Introduction and Level 1, rusty: PROJECT.md).
- **D-17:** Item formats: single-best-answer choice (3 options plus "Not sure yet") and, for pitch items, `tap-pitch` with its fallback. Single-response items only, because confidence marking is only valid there (Gardner-Medwin CBM; Moodle CBM guidance).
- **D-18:** Confidence: after an answer, one two-button row "I'm sure" / "Half guessing". "Not sure yet" skips the confidence row. Two levels, not CBM's three, to keep one decision per tap for an ADHD learner; nothing is scored or penalised.
- **D-19:** Immediate feedback after every item: the right answer in one line, the learner's answer still visible (D-46 shapes), and "You'll meet this in: {lesson or track}". Reasons: pretesting helps most when corrective feedback follows (prequestion meta-analysis g = 0.54 for specific items), and high-confidence errors are corrected more readily after feedback (hypercorrection effect, Butterfield and Metcalfe 2001), so a confident wrong answer gets the same calm reveal plus "Common mix-up" wording, never red alarm.
- **D-20:** Per-concept classification (each item tags one concept-map id; 1-2 items per concept): **known** = every item correct and "I'm sure"; **shaky** = any correct but "Half guessing", any wrong with "I'm sure" (a likely misconception, flagged for an early review), or mixed results; **new** = "Not sure yet" or wrong while "Half guessing"; **not checked** = no item answered. Rules live in one pure, unit-tested module.
- **D-21:** The result is a provisional map, never a score: the concept map grouped by track lanes, each concept drawn in one of four states with a shape and a word as well as a colour (known filled, shaky half, new outline, not checked dotted; DESIGN.md tokens, one meaning per colour). It shows after any finished chunk, labelled "Provisional: change anything that looks wrong". The learner can set any concept to "I know this" or "Teach me". No percentage, count correct, grade, pass or fail anywhere; copy lint gains `score`, `%`, `grade`, `passed`, `failed`, `wrong answers` for placement strings, with a test.
- **D-22:** Effect on study: a lesson whose concepts are all known shows a quiet "Skip to the quick check" link that jumps to its lock-in stage (step-addressable runtime); finishing the lock-in marks the lesson finished. Placement never creates FSRS cards (cards come only from lessons, Phase 6 D-27) and never hides lessons.
- **D-23:** Resume: every answer is saved at once; leaving mid-chunk resumes at the next unanswered item with "Picked up where you left off". Any chunk can be retaken later from the map; the newest answer per concept wins, older attempts stay in the log.
- **D-24:** Storage without a schema bump: each answer writes an `attempts` row of a new additive kind `placement` (itemId, chunkId, concept, choice, correct, confidence, notSureYet, timeToAnswer); chunk progress, concept states, overrides and the PFSA answer live in one Zod-validated `settings` row `placement` (with its own `version: 1`). Both are additive to the Phase 6 export schema (Zod literal and JSON Schema enum), with parity and round-trip tests. No new Dexie table, so `DB_VERSION` stays 1.
- **D-25:** Items are content, not code: `content/placement/placement.json` with `schemas/placement.schema.json`, a Zod mirror and parity test, stable frozen item ids, `sources[]` on every item (answers are factual claims), validator rules (unknown concept id, missing source, exactly 3 options plus "Not sure yet", 6 items per chunk), and a `verification.json` from the separate verifier. Items are drafted by Sonnet and checked by the verifier (CLAUDE.md routing).
- **D-26:** PFSA question, asked once: the first time the map appears (after the first finished chunk), one card asks "Have you started any PFSA course beyond Level 1?" with multi-select options from the PFSA public course list (Level 2 Talent Identification, Level 2 Opposition Analysis, Level 3 Advanced Reporting, Level 2 Technical Scouting, Level 2 Data Analysis, Level 2 Performance Analysis, Level 3 Performance Analysis), plus "None" and "Not sure", and "Skip". The answer (or skip) is stored and the card never shows again; it can be edited on the goals page. Course names only, no PFSA material (brief §2). The PFSA public course page is added to the registry. Effect now: the map shows one line naming the course and that the matching later track "starts with a quick check"; nothing else changes in Phase 7.
- **D-27:** Placement lives at `/start/placement` with a calm intro ("4 short parts, about 3 minutes each, no score"), uses the Review template layout from DESIGN.md §6, and "Stop for now" is always available.

### Goals page (T0-03)
- **D-28:** `/goals` holds: target role (one primary, one optional second, chosen from the 15 roles with the 8 senior roles first), "Why this matters to me" (free text, at most 280 characters), an optional if-then study plan ("When {time or place}, I will {open a short session}", from Gollwitzer and Sheeran 2006, `src-gollwitzer-implementation-intentions-2006`; ADHD evidence is thin and stated in the lesson-free helper line), and the PFSA answer from D-26.
- **D-29:** No deadlines, countdowns, weekly targets or numbers that can be missed (D-40 copy lint applies). Goals are stored in a Zod-validated `settings` row `goals` (additive, exported). Editable at any time; nothing nags to fill it in.
- **D-30:** The primary target role is marked "Your target" on the Role Map and its card opens first there. Home keeps one primary action (Phase 6 D-50); goals do not add a home button.

### Role Map (T0-04)
- **D-31:** `/roles` shows a typical Premier League club structure as an interactive org chart (board, CEO, sporting director, and the departments under them), labelled "typical structure, varies by club" because reporting lines are mostly inferred from public job ads (role-definitions findings). It draws all 15 roles in `research/roles.json`, grouped by the 7 Track 0 role-group concepts (club leadership, coaching, analysis, data, recruitment, academy, performance).
- **D-32:** Card depth: the 8 senior roles of brief §7.1 get a full role card (purpose, responsibilities, reports to, who reports to them, decisions they own, sources); the 7 supporting roles get a compact card (purpose, reports to). Fields not stated in any source show "Not stated in public job ads" instead of a guess. Every factual line carries a source chip.
- **D-33:** Card data lives in `content/roles/role-cards.json` (JSON Schema + Zod mirror + parity, role ids must exist in `research/roles.json`, validator rules for sources and senior-card completeness), drafted from `research/role-definitions/findings.md` and checked by the separate verifier (`verification.json`).
- **D-34:** Each card ends with "Lessons that build this role" from the existing role-coverage data (`docs/reports/role-coverage.json`), showing only shipped lessons; a role with none says "Lessons for this role are coming" (rolling release). Week in the life, KPIs, outputs, readiness meter, exam, portfolio and career entry points are deferred.
- **D-35:** Keyboard and screen readers get the same content as a nested list (fallback); the org chart is static SVG with focusable nodes, no animation beyond DESIGN.md motion tokens.

### Track 0 structure and navigation
- **D-36:** Track 0 holds two lessons (`how-the-app-works`, `the-lesson-loop`) and three activity pages (placement, goals, Role Map). The track page lists all five in curriculum order; activity entries come from an additive `content/tracks/t00-start-here/activities.json` (id, title, route, concept id, durationMin), validated. The Track 0 badge follows Phase 6 D-32 (every shipped lesson finished); activities never gate it.
- **D-37:** After the tour lesson is finished and placement is not started, the next home action is "Find your starting point" (placement) once; after that `nextAction()` returns to its Phase 6 order. This is one added rule in the pure selector with a test.
- **D-38:** The 7 role-group concepts are covered by the Role Map sections in Phase 7; separate role-group micro-lessons are deferred.

### Decided autonomously
- [Layout] `content/tracks/t00-start-here/`, `content/placement/`, `content/roles/`, `src/routes/start/`, `src/routes/goals/`, `src/routes/roles/`, `src/placement/` (classify, store, copy), `src/interactions/pitch-size/` — cheap to move.
- [Tooling] No new runtime dependencies expected; any new dep goes through the Phase 4 legitimacy gate with exact pins.
- [Process] Order: tracer (golden lesson draft + `pitch-size` + layers spec) → golden polish + gates + ADR 0015 + playbook → tour lesson → loop lesson → placement schema, content, verifier, engine, map, PFSA card → goals → role cards + Role Map → Track 0 activities + nextAction rule → walker, review:screens and copy-lint coverage for every new screen.

### Claude's Discretion
- Exact wording of tour, placement intro, feedback lines and role-card helper text within DESIGN.md voice rules.
- Which 24 placement items and which concepts they tag, within D-16..D-20.
- Org-chart layout and the 375 px compact form of the Role Map.
- Chapter id for `pitch-dimensions` from `research/curriculum-config.json` / concept map.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md` — Phase 7 goal, 5 success criteria, research flag (placement pedagogy)
- `.planning/REQUIREMENTS.md` — GOLD-01, GOLD-02, T0-01..T0-05
- `.planning/PROJECT.md` — Lesson Loop, PFSA baseline correction (Intro + Level 1, rusty), honest gamification
- `.claude/CLAUDE.md` — stack, model routing, constraints
- Brief (git-ignored, never commit or quote at length): `THE_NEXT_KLOPP_MASTER_PROMPT 1.md` §1 (learner, PFSA), §7 Part A (Track 0), §7.1 (roles and role card fields), §8 (learning design), §11 (milestones)

### Decisions (ADRs)
- `docs/decisions/0003-dexie-indexeddb-storage.md` — storage, export
- `docs/decisions/0005-study-dev-server-split.md` — builds and ports
- `docs/decisions/0007-branch-protection.md` — six required checks stay
- `docs/decisions/0008-watch-gym-l1-clip-supply.md` — local-only datasets
- `docs/decisions/0009-pitch-layer-api.md` — pitch layers, drag, inverse transform
- `docs/decisions/0011-lessons-as-data.md` — spec v1 frozen, additive changes
- `docs/decisions/0012-inkworks-method.md` — eight method rules
- `docs/decisions/0013-shell-budget-local-progress.md`, `docs/decisions/0014-answer-notation-glyphs.md`

### Design
- `docs/DESIGN.md` §1 (voice, anti-slop), §3.6 (motion), §4 (Pitch Standard), §5 (interactions), §6 (templates incl. Concept, Regulation, Review), §8 (quality bar, review:screens)

### Prior phases
- `.planning/phases/05-content-engine-app-shell-deploy/05-CONTEXT.md` — spec, validator, registry, walker, verification records, role report
- `.planning/phases/06-learner-experience-progress/06-CONTEXT.md` — D-01..D-50
- `.planning/phases/03-pitch-standard-data-pipeline/03-CONTEXT.md` — canonical metres, Scene format

### Research and content inputs
- `research/concept-map.json` — `pitch-dimensions`, Track 0 concepts, prerequisites, roles
- `research/curriculum-config.json`, `research/CURRICULUM_DRAFT.md` — curriculum order
- `research/pitch-geometry/findings.md`, `research/laws-of-the-game/findings.md` — golden lesson claims
- `research/role-definitions/findings.md`, `research/roles.json`, `research/competencies.json`, `research/ROLE_COMPETENCIES.md` — role cards
- `research/learning-science-adhd/findings.md` — loop lesson and placement claims
- `research/SOURCE_REGISTRY.json` — `src-ifab-laws-2026-27`, `src-pl-handbook-2026-27`, `src-dunlosky-learning-techniques-2013`, `src-cepeda-distributed-practice-2006`, `src-richland-pretesting-2009`, `src-gollwitzer-implementation-intentions-2006`
- `public/data/catalog.json` — Wyscout scene `wyscout/v1-809b8aff1fda`
- `docs/reports/role-coverage.json` — lessons per role

### External (cited in the discussion log)
- Butterfield and Metcalfe 2001, JEP:LMC 27(6) 1491-1494 (hypercorrection)
- Gardner-Medwin certainty-based marking: https://docs.moodle.org/404/en/Using_certainty-based_marking
- Prequestion meta-analysis 2024, Psychonomic Bulletin & Review: https://doi.org/10.3758/s13423-023-02353-8
- NN/g tutorials study: https://www.nngroup.com/articles/mobile-tutorials/
- PFSA course list (names only): https://thepfsa.co.uk/football-scouting-courses/

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/content/runtime/` (LessonFrame, stages, StepNav, LessonComplete) and `src/content/lockIn.ts` — lesson runtime and lock-in; "Skip to the quick check" jumps to the lock-in step.
- `src/content/nextAction.ts`, `homeAction.ts` — pure selector for D-14 and D-37.
- `src/interactions/` registry, `tap-pitch`, `arrange-shape`, `quiz-choice`, `predict-then-reveal`, `scene-playback`, `drag-player` — templates for `pitch-size` and placement items.
- `src/progress/` (db, schema, settings, answers, fsrs, copy-lint test, no-streak test, export) — placement and goals settings rows, `placement` attempt kind.
- `src/routes/home/RecapCard.tsx`, `src/routes/review/`, `src/routes/session/` — real components for the tour replicas.
- `src/pitch/`, `src/scene/playback/` — Pitch Standard, drag, clock.
- `scripts/lib/content/rules/` (incl. `ids.ts`), `scripts/validate-content.ts`, `tests/walker/`, `npm run review:screens`, `npm run report:roles`, `npm run content:freeze`.
- `content/_fixtures/fx-a-goal-in-ten-actions/` — worked example of the Wyscout scene in a lesson, with `verification.json`.

### Established Patterns
- JSON Schema + Zod mirror + parity test for every content file; stable frozen ids; additive-only changes.
- Separate verifier sub-agent writes `verification.json`; validator rejects shippable without it.
- Study and Vercel builds ship only `shipped` lessons; walker build adds fixtures and drafts.
- Ports: 5173 never used by automation; 4173 study, 4174 walker.

### Integration Points
- `src/routes.ts`: `/start/placement`, `/goals`, `/roles`.
- `src/routes/tracks/TrackPage.tsx`: Track 0 activity entries.
- `src/progress/schema.ts` and `schemas/progress-export.schema.json`: additive `placement` attempt kind and `placement`/`goals` settings rows.
- `schemas/lesson.schema.json` / `src/schemas/lesson.ts`: additive `reference` and quiz `review` fields.

</code_context>

<specifics>
## Specific Ideas

- Golden lesson PL anchor: PL Rule K.17 105 x 68 m against Law 1 ranges; real move from Manchester City 5-0 Liverpool (2017) drawn in metres.
- Placement wording: "Not sure yet" is a normal answer, not a failure; feedback says "You'll meet this in …".
- Confident wrong answers get "Common mix-up" framing (hypercorrection), never alarm colours.
- Role Map says plainly where public sources are silent ("Not stated in public job ads").

</specifics>

<deferred>
## Deferred Ideas

- Full role pathways: week in the life, KPIs and failure modes, outputs with templates, readiness meter, role exam, portfolio piece, career entry points — later Role Map phases.
- Separate micro-lessons for the 7 role-group concepts.
- Adaptive placement (item selection by earlier answers) — only if 24 fixed items prove too long or too shallow.
- PFSA-based skipping inside later tracks (Scouting, opposition analysis) — when those tracks are built.
- Importing PFSA notes or certificates to calibrate placement — needs the learner's files; later checkpoint.
- Weekly review generated from weak spots, including placement "shaky" concepts — later phase.
- A fresh pipeline artifact for pitch sizes across PL grounds — needs a pipeline run, not in this phase.
- 3D views — not needed in Phase 7 (ADR 0012 rule 8).

</deferred>

---

*Phase: 07-golden-lesson-track-0*
*Context gathered: 2026-11-29*
