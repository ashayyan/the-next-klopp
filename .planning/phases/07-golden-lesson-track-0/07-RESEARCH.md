# Phase 7: Golden Lesson & Track 0 - Research

**Researched:** 2026-11-29
**Domain:** One reference lesson pushed through every content layer (Lesson spec v1, MDX, published Wyscout scene, a new registered interaction, claims, events, FSRS cards, feedback mirror, walker), plus Track 0: two app lessons, a placement diagnostic (24 items, 4 resumable chunks, confidence plus correctness, no score), a goals page and a Role Map. Vite 8 / React 19 SPA, Dexie 4 progress store already built in Phase 6.
**Confidence:** HIGH on the code seams (every file named below was opened this session). MEDIUM on placement pedagogy (primary literature checked at abstract and secondary-summary level; no study tests this exact design, and none samples adults with ADHD on placement). The classification error rates are a model with assumed parameters, not field data.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

The learner delegated every grey area to Claude for this autonomous run ("choose all the recommended choices and close every grey area with the best answer"). Every answer below is the recommended option. Everything locked in 05-CONTEXT (lesson spec v1, Lesson Loop order, validator rules, registry with fallback and oracle, generic walker, verification records, build split) and 06-CONTEXT D-01..D-50 (Dexie v1 schema, no streaks, FSRS-6 adapter, cap 15, copy lint, Inkworks rules D-44..D-49, one primary home action) carries forward unchanged.

#### Golden lesson topic and shape (GOLD-01, GOLD-02)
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

#### Tracer layer proof (GOLD-01)
- **D-06:** A layer check `tests/walker/layers.spec.ts` runs on every lesson the manifest marks `reference: true` (an additive optional spec field; exactly one lesson, the golden lesson). After the walk it asserts all ten layers: spec valid (validator), MDX steps match spec, data ref resolves to the catalog manifest and hash, scene renders and its driver moves, every interaction oracle completes, each claim chip opens a registry entry, an `attempts` row and a `studyDays` row exist (event), FSRS `cards` rows exist for the lock-in items, a confusion note posted on one step appears in `feedback/<YYYY-MM>.jsonl` through the preview plugin (feedback mirror), and the walker manifest lists the lesson. It runs inside the existing walker job, so no new required check (ADR 0007).
- **D-07:** The walker build includes the reference lesson while it is `draft`; the study and Vercel builds include it only once `shipped` (ADR 0005 / 05-CONTEXT draft rule).

#### Golden lesson quality gates and template record (GOLD-02)
- **D-08:** Gates, all required before `shipped`: validator (`screen-words`, `bare-number`, `citation`, `data-ref`, lock-in count, glossary terms), separate-verifier fact check written to `verification.json` by a fresh sub-agent on Opus (the lesson has regulation claims, 05-CONTEXT rule), taste-skill review at 375, 768 and 1440 via `npm run review:screens` with findings fixed, axe zero violations, keyboard-only and reduced-motion walks, performance budget (perf-budget.json), role tags and competencies (from the concept-map node, at least `head-coach`, `first-team-analyst`, `data-engineer`/`recruitment-analyst` where the provider-frame step serves them — the planner confirms against `research/roles.json` and `competencies.json`), regulation date-stamps on every `<Rule>`, Inkworks rules 1-8 (ADR 0012), `content:freeze`, and a `whats-new.json` entry.
- **D-09:** The golden lesson is recorded as the reference template in ADR `docs/decisions/0015-golden-lesson-reference-template.md` (lesson id, why, what later lessons copy) plus `docs/lesson-playbook.md`: an authoring checklist taken from the golden lesson (file layout, step plan per stage, claim components, interaction registration, verification, review at 3 widths, ship steps). Later lesson plans must cite the playbook.
- **D-10:** "Learner plays it start to finish in one short session" is proven by the walker in CI and recorded as a learner UAT item for verify-work; it does not block planning or execution.
- **D-11:** New glossary terms the lesson needs (for example `touchline`, `goal-line`, `law-1`) go into `content/glossary.json` with sources, drafted by Haiku and checked by the verifier (Phase 6 D-13..D-15).

#### App tour (T0-01)
- **D-12:** The app tour is a short Track 0 lesson `how-the-app-works` (template `concept`, about 4 min, effort `low`), not a coach-mark overlay on the live UI. Reason: tutorials that sit on top of the product are often skipped and showed no task benefit in an NN/g test of 70 users, so the tour teaches by doing in a safe copy. It runs the Lesson Loop on mini replicas built from the real components in a demo state: home with one action (see), tap "Short session, about 4 min" in the replica (touch), "After two weeks away, what does home show?" (predict, reveal the welcome-back card with no backlog), find "I'm confused here" (do), 2 lock-in items, connect to `the-lesson-loop`.
- **D-13:** Tour quiz items are about the app, not football, so they carry an additive optional quiz field `review: false` and never enter FSRS. The `lock-in-count` rule still counts them.
- **D-14:** First visit: home's one primary action is "Start here: how this app works" because it is first in curriculum order (D-50 selector unchanged). The tour is always re-playable from Track 0 and from a quiet "How this app works" link in the shell footer.

#### Learning loop explained visually (T0-05)
- **D-15:** A second Track 0 lesson `the-lesson-loop` (template `concept`, about 5 min): a loop diagram whose one driver value is the stage index (Inkworks rule 1), with step, scrub and named honest phases (the eight stages hook, see, touch, predict, reveal, do, lock-in, connect). Touch: step around the loop and see a thumbnail of that stage from the golden lesson. Predict: "Which stage comes after you guess?" Learning-science claims (retrieval practice, spacing, pretesting) are `<Fact>` claims citing registry ids `src-dunlosky-learning-techniques-2013`, `src-cepeda-distributed-practice-2006`, `src-richland-pretesting-2009`. Its lock-in items are football-free study habits, also `review: false`.

#### Placement diagnostic (T0-02)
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

#### Goals page (T0-03)
- **D-28:** `/goals` holds: target role (one primary, one optional second, chosen from the 15 roles with the 8 senior roles first), "Why this matters to me" (free text, at most 280 characters), an optional if-then study plan ("When {time or place}, I will {open a short session}", from Gollwitzer and Sheeran 2006, `src-gollwitzer-implementation-intentions-2006`; ADHD evidence is thin and stated in the lesson-free helper line), and the PFSA answer from D-26.
- **D-29:** No deadlines, countdowns, weekly targets or numbers that can be missed (D-40 copy lint applies). Goals are stored in a Zod-validated `settings` row `goals` (additive, exported). Editable at any time; nothing nags to fill it in.
- **D-30:** The primary target role is marked "Your target" on the Role Map and its card opens first there. Home keeps one primary action (Phase 6 D-50); goals do not add a home button.

#### Role Map (T0-04)
- **D-31:** `/roles` shows a typical Premier League club structure as an interactive org chart (board, CEO, sporting director, and the departments under them), labelled "typical structure, varies by club" because reporting lines are mostly inferred from public job ads (role-definitions findings). It draws all 15 roles in `research/roles.json`, grouped by the 7 Track 0 role-group concepts (club leadership, coaching, analysis, data, recruitment, academy, performance).
- **D-32:** Card depth: the 8 senior roles of brief §7.1 get a full role card (purpose, responsibilities, reports to, who reports to them, decisions they own, sources); the 7 supporting roles get a compact card (purpose, reports to). Fields not stated in any source show "Not stated in public job ads" instead of a guess. Every factual line carries a source chip.
- **D-33:** Card data lives in `content/roles/role-cards.json` (JSON Schema + Zod mirror + parity, role ids must exist in `research/roles.json`, validator rules for sources and senior-card completeness), drafted from `research/role-definitions/findings.md` and checked by the separate verifier (`verification.json`).
- **D-34:** Each card ends with "Lessons that build this role" from the existing role-coverage data (`docs/reports/role-coverage.json`), showing only shipped lessons; a role with none says "Lessons for this role are coming" (rolling release). Week in the life, KPIs, outputs, readiness meter, exam, portfolio and career entry points are deferred.
- **D-35:** Keyboard and screen readers get the same content as a nested list (fallback); the org chart is static SVG with focusable nodes, no animation beyond DESIGN.md motion tokens.

#### Track 0 structure and navigation
- **D-36:** Track 0 holds two lessons (`how-the-app-works`, `the-lesson-loop`) and three activity pages (placement, goals, Role Map). The track page lists all five in curriculum order; activity entries come from an additive `content/tracks/t00-start-here/activities.json` (id, title, route, concept id, durationMin), validated. The Track 0 badge follows Phase 6 D-32 (every shipped lesson finished); activities never gate it.
- **D-37:** After the tour lesson is finished and placement is not started, the next home action is "Find your starting point" (placement) once; after that `nextAction()` returns to its Phase 6 order. This is one added rule in the pure selector with a test.
- **D-38:** The 7 role-group concepts are covered by the Role Map sections in Phase 7; separate role-group micro-lessons are deferred.

#### Decided autonomously
- [Layout] `content/tracks/t00-start-here/`, `content/placement/`, `content/roles/`, `src/routes/start/`, `src/routes/goals/`, `src/routes/roles/`, `src/placement/` (classify, store, copy), `src/interactions/pitch-size/` — cheap to move.
- [Tooling] No new runtime dependencies expected; any new dep goes through the Phase 4 legitimacy gate with exact pins.
- [Process] Order: tracer (golden lesson draft + `pitch-size` + layers spec) → golden polish + gates + ADR 0015 + playbook → tour lesson → loop lesson → placement schema, content, verifier, engine, map, PFSA card → goals → role cards + Role Map → Track 0 activities + nextAction rule → walker, review:screens and copy-lint coverage for every new screen.

### Claude's Discretion
- Exact wording of tour, placement intro, feedback lines and role-card helper text within DESIGN.md voice rules.
- Which 24 placement items and which concepts they tag, within D-16..D-20.
- Org-chart layout and the 375 px compact form of the Role Map.
- Chapter id for `pitch-dimensions` from `research/curriculum-config.json` / concept map.

### Deferred Ideas (OUT OF SCOPE)
- Full role pathways: week in the life, KPIs and failure modes, outputs with templates, readiness meter, role exam, portfolio piece, career entry points — later Role Map phases.
- Separate micro-lessons for the 7 role-group concepts.
- Adaptive placement (item selection by earlier answers) — only if 24 fixed items prove too long or too shallow.
- PFSA-based skipping inside later tracks (Scouting, opposition analysis) — when those tracks are built.
- Importing PFSA notes or certificates to calibrate placement — needs the learner's files; later checkpoint.
- Weekly review generated from weak spots, including placement "shaky" concepts — later phase.
- A fresh pipeline artifact for pitch sizes across PL grounds — needs a pipeline run, not in this phase.
- 3D views — not needed in Phase 7 (ADR 0012 rule 8).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| GOLD-01 | Tracer lesson through every layer, proven by the walker in CI | Draft-selection gap in `selectLessons` (Pitfall 1); `reference` field; layers spec design (Pattern 2); data and Stat constraints (Pattern 3); `pitch-size` and fixed-frame Pitch change (Pattern 4) |
| GOLD-02 | Golden lesson passes every quality gate and is the reference template | Gate checklist with real file names (Pattern 5); `rule-dates` gap for the PL Handbook (Pitfall 2); facts hiding in props (Pitfall 3); playbook and ADR 0015 (Pattern 5) |
| T0-01 | App tour of lessons, reviews, low-energy mode | `app-replica` interaction, `review:false`, duration rule, empty roles/competencies gate (Patterns 6, Pitfalls 4, 5) |
| T0-02 | Placement diagnostic: short resumable chunks, "not sure yet", confidence plus correctness, provisional map, no score, one PFSA question | Placement pedagogy (headline section), classifier with simulated error rates, storage rows, items and verifier, PFSA list, home-size rule (Patterns 7-10) |
| T0-03 | Personal goals page | `goals` settings row, Select and field wiring, single source of truth for the PFSA answer (Pattern 11) |
| T0-04 | Role Map with one role card per senior role | `role-cards.json`, group assignment pitfall, separate virtual module for chips and lessons-per-role (Pattern 12) |
| T0-05 | Learning loop explained visually | `loop-steps` interaction, `<Fact>` claims, thumbnails from the golden lesson (Pattern 6) |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Stack is locked: Vite 8, React 19, Tailwind 4 tokens, zod 4, Dexie 4 family, ts-fsrs 6.0.1, Playwright 1.65.1, Vitest 5.1.2, Biome 2.6.9, TypeScript 7.0.2. Any change needs a decision record in `docs/decisions/`. Phase 7 adds **no dependency**.
- Windows first: npm scripts only; quote paths with spaces; `eol=lf`. **No python in any form** (hard constraint from the orchestrator). No pipeline run: the golden lesson uses the already published Wyscout scene.
- Sources free and legal; every factual claim traceable to the registry; contested topics labelled with both sides; paraphrase, credit, link.
- Design: no AI-slop, DESIGN.md strictly; one accent fill; Inkworks rules (ADR 0012); `design-taste-frontend` and `frontend-design` required for UI work.
- Model routing: Opus for the separate fact verifier of the golden lesson (regulation claims) and the role cards verifier; Sonnet drafts lessons, placement items and role cards; Haiku drafts glossary entries and quiz variants.
- Communication and security: no secrets, repo is PUBLIC (no learner name, no Vercel slugs or URLs, never commit screenshots, `test-results/`, `feedback/`, the git-ignored brief `THE_NEXT_KLOPP_MASTER_PROMPT 1.md`).
- Ports: walker 4174, review/check overrides 4175/4176, never 5173. npm installs only behind an `npm view` identity gate with `--save-exact`; prefer none.
- Shell budget `shellEntryKbGzip` 220 (ADR 0013); home measured about 207.7 KB. Every new route is a lazy route chunk.
- D-40 copy lint (no streak or guilt words) applies to `src/routes`, `src/ui`, `src/progress`, `src/content/runtime`, `src/interactions`; "no score" is allowed.
- GSD workflow: file edits go through a GSD command. The orchestrator commits; this agent writes only this file.

## Summary

Phase 7 needs almost no new architecture. It spends existing seams: the lesson spec and validator, the generic walker, the interaction registry, the Phase 6 progress store, the shell routes and the Phase 5 virtual module. The risk is in **eleven specific mismatches between the locked decisions and the current code**, each verified this session and each cheap to fix once named (Pitfalls 1-11). The most important: the walker build does **not** include real `draft` lessons today (`selectLessons` takes only `shipped`, `shippable` and fixtures), so D-07 and the tracer need a small, tested change; `<Rule>` on the PL Handbook fails `rule-dates` because that registry entry has no `effective_date`; the `shippable` gate rejects empty `roles` and `competencies`, and the Track 0 lesson concepts have none; the validator duration floor is 5 minutes while D-12 says 4; and `Pitch` has no fixed-frame mode, which the `pitch-size` design needs so the frame does not rescale while dragging.

**Placement pedagogy headline (the research flag).** The design as locked is sound and I recommend keeping it, with three tightenings: (1) **use 2 items per concept for all 12 concepts (3 concepts per chunk), not 1-2.** A model of D-20 shows a single item labels a pure random "I'm sure" clicker `known` 33% of the time and a genuine knower `known` 77%; two items cut the false-known to 11% and keep every genuine-knower error on the safe side (labelled `shaky`, 41%, almost never `new`, 0.4%). (2) **Treat `known` as a skip-offer, never as a fact:** the offer is cheap to be wrong about (the lock-in still runs, lessons never hide, the learner can override), which is why a two-item, self-reported-confidence label is enough. (3) **Never score, and say that guesses help:** the pretest literature shows the benefit comes from generating an answer and then getting corrective feedback (prequestion meta-analysis, k = 97, g = 0.54 on the questioned content and about zero on other content; generating g = 0.65 vs reading only g = 0.22), and feedback also helps low-confidence correct answers (Butler, Karpicke and Roediger 2008) and confident errors (hypercorrection, Butterfield and Metcalfe 2001). So the feedback panel appears after every answer, correct or not, and the intro invites a guess. Honest limits: the effect is item-specific, hypercorrected errors can return after about a week (Butler, Fazio and Marsh 2011), nothing here is validated on adults with ADHD, and fixed items make a retake partly a memory test of the feedback. All are stated in the plan as known limits, not fixed.

**Primary recommendation:** Plan in the CONTEXT order, but make the first plan a small "gap-closing" plan (select rule for `reference`, `reference` and `review` spec fields with parity tests, the roles/competencies exemption, additive `Pitch` frame prop, the PL `<Fact>` decision, a lazy `virtual:tnk-start` module) so the tracer lesson can be walked in CI before any content is written; keep placement logic in one pure module (`src/placement/classify.ts`) with the 2-items-per-concept slate in `content/placement/placement.json`, and keep the home route free of any placement import beyond one hand-read settings key.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Golden lesson content (MDX, spec, verification) | Build / CI (content validator, Node) | Browser (renders) | Facts, counts and claims are checked at build time; the runtime only renders |
| Which lessons a build includes (`reference` rule) | Build (`select.ts`, Vite plugin) | — | Study and Vercel builds stay shipped-only; walker build adds the reference draft |
| `pitch-size` interaction, `loop-steps`, `app-replica` | Browser / Client (lazy interaction chunks) | Walker oracles | Pure functions of one driver value; oracles import the same pure modules |
| Placement items and role cards (content) | Build / CI (schemas, validator rules, verifier) | Browser (lazy `virtual:tnk-start` slice) | Answers are factual claims and need registry sources; keep them out of the shell chunk |
| Placement engine (classify, resume, overrides) | Browser / Client (pure module) | Dexie `attempts` + one `settings` row | No server; D-24 forbids a new table |
| PFSA question, goals, overrides | Browser / Client (Dexie settings) | Export file | Local-first (ADR 0003) |
| Home "Find your starting point" rule | Browser (home loader, pure selector) | — | One hand-read settings key; no zod on the home route |
| Skip to the quick check | Browser (`?step=` plus a `skip` flag in `LessonFrame`) | — | Step-addressable runtime already exists |
| Feedback mirror proof | Preview server plugin (Node) | Walker reads the temp dir | Existing `TNK_FEEDBACK_DIR` seam |
| Role Map (org chart + list) | Browser (SVG lines under HTML nodes) | Static data from content | No animation; same content as nested list |

## Standard Stack

### Core
No new libraries. Everything below is already installed and pinned [VERIFIED: package.json read this session].

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| zod | 4.6.7 | Placement, role-card, goals, `placement` attempt and settings schemas | Existing validator; JSON Schema parity test pattern (`schemas/schemas.test.ts`) |
| dexie / dexie-react-hooks | 4.4.7 / 4.4.0 | `attempts` kind `placement`; `settings` rows `placement` and `goals` | Phase 6 store; `DB_VERSION` stays 1 |
| @base-ui/react | 1.9.0 | Select, Checkbox, Collapsible, Popover, Slider, Switch, Toast | Existing wrappers in `src/ui/`; one new wrapper `src/ui/Checkbox.tsx` |
| react-router | 8.5.3 | `/start/placement`, `/start/placement/:partId`, `/start/placement/map`, `/goals`, `/roles` as lazy routes | Pattern of `src/routes.ts` |
| motion / d3 sub-modules | installed | None needed beyond tokens; `loop-steps` and the org chart are static SVG | ADR 0012 |
| Vitest / Playwright | 5.1.2 / 1.65.1 | Pure-module tests; walker `layers.spec.ts` | Existing |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| New Dexie table `placement` | `attempts` kind plus one settings row (D-24) | Table needs a `version(2)` migration and an export-format bump; rejected by D-24 |
| `@dagrejs/dagre` for the org chart | Fixed grid: columns = role groups, rows = depth | Dagre is installed but is a research-script dev dependency; the UI-SPEC layout is a fixed 7-column grid, so no layout engine is needed |
| Adaptive placement (IRT, knowledge-space) | 24 fixed items | Deferred by CONTEXT; fixed items are simpler to verify and need no parameter fitting |
| Bayesian knowledge tracing for labels | Rule table of D-20 | BKT needs fitted guess/slip per skill; with 2 items per concept per learner it cannot be fitted (Pardos and Heffernan note 22 parameters for 10 items per skill) [CITED: web search summary of BKT literature]. Keep the rule table |

**Installation:** none. **Version verification:** `node --version` gives v24.21.0; `node scripts/validate-content.ts` gives "3 lessons checked, no problems" (baseline, this session).

## Package Legitimacy Audit

No external package is installed in this phase, so the gate has nothing to check. If a plan later adds one, it runs `gsd_run query package-legitimacy check --ecosystem npm <pkg>` plus `npm view <pkg> scripts.postinstall` and installs with `--save-exact`.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| (none) | — | — | — | — | — | No install |

**Packages removed due to SLOP verdict:** none. **Packages flagged as suspicious [SUS]:** none.

## Architecture Patterns

### System Architecture Diagram

```
 content authors (Sonnet, Haiku)                    separate verifier (Opus, fresh agent)
   lesson.json + lesson.mdx  ----------------------->  verification.json (claims, excerpts, hashes)
   placement.json, role-cards.json, activities.json            |
        |                                                      v
        v                                          scripts/validate-content.ts  (RULES + runOnce)
 research/*.json (concept-map, roles, registry)  ----> manifest: content/lesson-manifest.json
        |                                                      |
        v                                                      v
 Vite plugin (scripts/lib/content/vite-plugin.ts)       tests/walker (dist-walker, port 4174)
   virtual:tnk-lessons (shell chunk: lessons, order,          walker.spec (every lesson)
     curriculum, sources slice)                               layers.spec (reference: true)
   virtual:tnk-start  (NEW, lazy: placement items,            profiles/*.json via real import dialog
     role cards, their sources, lessons-per-role)
        |
        v                                    learner (localhost:4173 study build)
 routes (lazy)                               ------------------------------------------------
   /                home loader: nextAction + 1 hand-read settings key "placement"
   /learn/:id       LessonFrame (?step=, ?skip=quick) -> InteractionSlot -> registry
                      pitch-size | loop-steps | app-replica | scene-playback | quiz-choice ...
   /start/placement (intro) -> /:partId (6 items) -> /map  (PlacementMap, PfsaCard)
   /goals   /roles  /tracks/t00-start-here (lessons + activities.json)
        |
        v
 src/placement/ (pure)  cellOf -> classifyConcept -> mapState(overrides) ; resume(next unanswered)
        |  one Dexie transaction per answer
        v
 Dexie "tnk" v1:  attempts(kind "placement") + settings("placement","goals")   -> export JSON (additive kind + keys)
        |
        +--> studyDays (unit counted)      cards: NEVER from placement (D-22)
```

### Recommended Project Structure
```
content/
├── tracks/t00-start-here/part-a/how-the-app-works/{lesson.json,lesson.mdx,verification.json}
├── tracks/t00-start-here/part-a/the-lesson-loop/{...}
├── tracks/t00-start-here/activities.json            # NEW: id, title, route, concept, durationMin
├── tracks/t01-the-game/part-a/pitch-dimensions/{lesson.json,lesson.mdx,verification.json}
├── placement/{placement.json,verification.json}      # NEW
├── roles/{role-cards.json,verification.json}         # NEW
└── glossary.json                                      # + touchline, law-1 (goal-line exists)
schemas/{placement,role-cards,activities,goals}.schema.json   # + Zod mirrors in src/schemas/
src/placement/{classify.ts,items.ts,store.ts,copy.ts,state.ts,*.test.ts}
src/interactions/{pitch-size,loop-steps,app-replica}/
src/routes/{start,goals,roles}/  src/ui/{Checkbox.tsx,shell/ShellFooter.tsx}
src/pitch/glyphs/sizeRegistry.ts   # ADR 0016
docs/decisions/{0015-golden-lesson-reference-template.md,0016-pitch-size-glyphs.md}
docs/lesson-playbook.md
tests/oracles/{pitch-size,loop-steps,app-replica}.ts   tests/walker/layers.spec.ts
```
Folder rule [VERIFIED: scripts/lib/content/rules/ids.ts `lessonId`]: a track lesson must sit at `content/tracks/<track>/<chapter>/<id>/` and the chapter must equal `part-<concept part letter>`. All three lessons' concepts are part `A` (concept-map read this session), so the paths above are exactly right: `how-the-app-works` and `the-lesson-loop` are `t00-start-here/part-a`, `pitch-dimensions` is `t01-the-game/part-a`. This resolves the "chapter id" discretion item. No `content/tracks/` directory exists yet; the first lesson creates it (`discoverLessonDirs` walks it already).

### Pattern 1: Pure placement classification (the headline module)

`src/placement/classify.ts`: no React, no Dexie, no zod (home must not import it).

```ts
// Cell of one answered item. S = correct and sure, G = correct and half guessing,
// M = wrong and sure (likely misconception), W = wrong and half guessing, N = Not sure yet.
export type Cell = "S" | "G" | "M" | "W" | "N";
export type ConceptState = "known" | "shaky" | "new" | "not-checked";

export function cellOf(a: { notSureYet: boolean; correct: boolean; confidence: "sure" | "guess" | null }): Cell {
  if (a.notSureYet) return "N";
  if (a.correct) return a.confidence === "sure" ? "S" : "G";
  return a.confidence === "sure" ? "M" : "W";
}
export function classifyConcept(cells: readonly Cell[]): ConceptState {
  if (cells.length === 0) return "not-checked";
  if (cells.every((c) => c === "S")) return "known";
  if (cells.every((c) => c === "W" || c === "N")) return "new";
  return "shaky"; // any G, any M, or a mix
}
```
This is D-20 stated for n items (the CONTEXT rule for n = 1 is the special case). `misconception` is `cells.includes("M")`: it drives one calm line in the concept popover ("You were sure about this one. Check it in the lesson."), never a card (D-22 forbids cards from placement) and never alarm colour (UI-SPEC). Effective state = `override ?? classifyConcept(latestCellsPerItem)`; "Teach me" maps to `new`, "I know this" to `known`, both flagged "(you set this)". Store the latest cell per item and recompute on read (do not store derived state): a later change to the rule table then needs no data migration.

### Pattern 2: Layer check `tests/walker/layers.spec.ts` (GOLD-01)

Runs on `readManifest().lessons.filter(l => l.reference)`. Ten layers, each with a concrete probe that already has a seam [VERIFIED: files read]:

| # | Layer | Probe |
|---|-------|-------|
| 1 | spec valid | `node scripts/validate-content.ts` has no issue for the lesson (already a CI step); the spec also parses with `lessonSchema` in a Vitest test |
| 2 | MDX matches spec | `step-parity` rule; walker `words` check (`tests/walker/words.ts`) |
| 3 | data ref | `dataRefs` entry appears in `public/data/catalog.json` `files[]` with the same `sha256` (read both files in the spec; assert path and hash equal) |
| 4 | scene renders, driver moves | the `scene-playback` oracle (`tests/oracles/scene-playback.ts`) plus a scrub that changes the caption |
| 5 | interactions complete | `ORACLES[id]` for every step (already generic in `walker.spec.ts`); adds `pitch-size` |
| 6 | claim chips | click each `[data-claim]` chip; popover shows a registry title (see `tests/walker/passes.ts` source-chip step) |
| 7 | event | read IndexedDB `tnk` `attempts` and `studyDays` (reuse the `storedSetting`-style raw reader in `lesson-runtime.spec.ts`) |
| 8 | SRS cards | `cards` rows named `pitch-dimensions/<itemId>` for the 3 lock-in items; none for do-stage items |
| 9 | feedback mirror | post one note with the "I'm confused here" button; read `WALKER_FEEDBACK_DIR/<YYYY-MM>.jsonl` (`tests/walker/feedback-dir.ts`) |
| 10 | walker manifest | `lessons.some(l => l.id === reference.id)` |

It rides the existing walker job, so no new required check (ADR 0007). Add `reference` to the `WalkerLesson` type and to the manifest writer (`scripts/validate-content.ts --write`).

### Pattern 3: Golden lesson data and claims

- **Scene** [VERIFIED: public/data/wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json read]: 10 events, `pitch: {length:105,width:68}`, positions already in canonical metres, no stored distance. First pass starts at `{"x":40.22,"y":19.34}`; the shot (`ev-185704194`, index 9) starts at `{"x":99.5,"y":24.84}` and ends at `{"x":105,"y":30.95}`, `"goal":true`. A `<Stat data>` reads **one** JSON pointer, so "how far the move travelled" cannot be a single data-bound number. **Use two data-bound `<Stat>` values** (`#/events/0/start/x` and `#/events/9/start/x`, unit `m`, one digit: 40.2 and 99.5) and let the reader see the span; never write a derived total in prose (it would be a bare number). The `fx-a-goal-in-ten-actions` fixture shows the exact `<Stat data="…#/events/9/t" unit="s" digits="1">` form [VERIFIED].
- **Phases** for `scene-playback` (`scenePhases`, `fromEvent` rising, name at most 30, nickname at most 20, text at most 300 characters): reuse the fixture's phase style.
- **Claim components and bare numbers** [VERIFIED: scripts/lib/content/rules/numbers.ts]: any digit in step prose must sit inside `<Rule>`, `<Fact>`, `<Stat>`, `<Contested>` (each with a source) or `<Num kind>` (kinds are closed: shirt, ordinal, formation, time-in-lesson, count-on-screen). So every range figure ("90 m", "120 m", "45 m", "64 m", "105 m", "68 m") needs a claim wrapper. Registry excerpt ids to cite in the verification record [VERIFIED: registry read]: `law1-touchline-length`, `law1-goal-line-length`, `law1-touchline-longer`, `law1-intl-touchline`, `law1-intl-goal-line`, `law1-competitions-choose`, `effective-date` on `src-ifab-laws-2026-27`; `rule-k17-pitch-size` on `src-pl-handbook-2026-27`. Provider-frame sentence: `src-kloppy-coordinate-systems-source#wyscout-system`, `src-wyscout-data-glossary-pitch-coordinates#x-attack-100`, `src-nature-pappalardo-wyscout-events#coords-range` (all exist).
- **Reveal numbers:** the middle of 90-120 m is 105 m exactly, and 68 m is 0.5 m above the middle (67.5 m) of 45-90 m [VERIFIED: arithmetic]. Put these in a `<Fact>` only if tied to a source; otherwise they are the lesson's own arithmetic, which the verifier must confirm (it is not a registry claim). Prefer wording that restates the cited range: "105 m is halfway between the Law 1 limits."
- **Glossary** [VERIFIED: content/glossary.json read]: only `penalty-area`, `goal-line`, `back-four` exist. `goal-line` is already there. Add `touchline` and `law-1`; each needs `definition` at most 30 words and `sources[]`.
- **Roles and competencies** [VERIFIED: research/concept-map.json]: `pitch-dimensions` has `roles: ["academy-director","first-team-analyst","head-coach","head-of-performance-analysis"]` and `competencies: ["match-reading","regulatory-compliance"]`; both competency ids exist in `research/competencies.json`. D-08's list (data-engineer, recruitment-analyst) does not match the concept map; use the concept map's, plus optionally `data-engineer` only if the verifier agrees the provider-frame step serves it.

### Pattern 4: `pitch-size` and the fixed frame

[VERIFIED: src/pitch/Pitch.tsx, view.ts, geometry.ts read] `Pitch` already takes `length`, `width`, `runoff` and `orientation`, and `pitchGeometry(length, width)` redraws markings at Law 1 sizes. But `makeView` sets the viewBox to `(length + 2·runoff) × (width + 2·runoff)`, so the drawing **rescales as the pitch changes**. The UI-SPEC wants a fixed 120 × 90 m frame so the pitch grows inside it. Needed change (additive, ADR 0009 allows it): an optional `frame?: { length: number; width: number }` input on `makeView` and `Pitch` that sets `vbWidth/vbHeight` from the frame while the canonical origin stays at the pitch's top-left corner (so `useDraggableEntity` and `rootClientToCanonical` keep working). Add `view.test.ts` cases for horizontal and vertical (vertical anchors at the bottom-left through the existing group transform). Name this in ADR 0016.

Interaction pieces to reuse: `useDraggableEntity` (pointer capture, inverse transform), `nudgeTracker` (arrow keys, Shift), `NumberInput` in `src/ui/Field.tsx`, the existing `zone` and `chip` glyphs, `answer-key` diamond from ADR 0014. New: `corner-handle` and `size-bound` glyphs in `src/pitch/glyphs/sizeRegistry.ts` (ADR 0016; the legend takes both registries, as ADR 0014 did for the answer registry).

Pure core (`src/interactions/pitch-size/model.ts`, unit-tested, imported by the oracle): `clamp(length, width)` to the Law 1 polygon `(90,45),(120,45),(120,90),(91,90),(90,89)`, `readout({length,width})` returning the three verdicts with the real thresholds (90, 100, 105, 110, 120 m; 45, 64, 68, 75, 90 m). Test at 105 × 68, 100 × 64, 120 × 89 (the oracle values in the UI-SPEC), at 91 × 90 (legal edge) and 90 × 90 (clamped to 90 × 89). Props schema `pitchSizeProps` goes in `src/interactions/schemas.ts` (pure Zod; the validator loads it under Node). Add the registry entry (`registry.ts`) with `fallback: "same"` (the steppers are always visible, UI-SPEC "Decided"), oracle `tests/oracles/pitch-size.ts` registered in `tests/oracles/index.ts`.

### Pattern 5: GOLD-02 gate checklist and the playbook

Each D-08 gate maps to a command or a rule that exists today:

| Gate | Command or rule |
|------|-----------------|
| validator rules | `npm run validate` (rules `screen-words` 60 words, `heading-words` 8, `bare-number`, `citation`, `data-ref`, `lock-in-count` 2-4, `glossary-term`, `rule-dates`, `step-parity`, `loop-stage`) |
| separate fact check | `node scripts/content/verify-lesson.ts --worksheet pitch-dimensions` then `--record … --verifier <fresh agent id> --model claude-opus-5-5`. The shippable rule rejects a verifier that is the author (same agent role) and a non-Opus model when a `<Rule>` or `<Stat>` is present [VERIFIED: shippable.ts] |
| taste review at 3 widths | `npm run review:screens` (375, 768, 1440) |
| axe, keyboard, reduced motion | generic walker passes (`tests/walker/passes.ts`) |
| performance | `tests/walker/perf-budget.json` (`lessonRouteKbGzip` 300, `mdxChunkKbGzip` 20, `interactionChunkKbGzip` 60 for the `pitch-size` chunk) |
| role tags | concept-map roles above; `npm run report:roles` regenerates `docs/reports/role-coverage.json` |
| freeze | `npm run content:freeze` (updates `content/frozen.lock.json`, which is `{"lessons": {}}` now) |
| what's new | add an entry in `content/whats-new.json` listing the lesson id (an entry that names a lesson not in the build is hidden by `announcedOnly`) |

`docs/lesson-playbook.md` should be written **from the finished lesson**, as a checklist per stage (file layout, claim wrappers, interaction registration, glossary, verification, review, ship), and every later lesson plan must cite it (D-09).

### Pattern 6: The two Track 0 lessons and the interactions they need

- UI-SPEC names `loop-steps` (the diagram); the tour's "done when tapped / opened" steps need an interaction too, which the CONTEXT does not name. **Recommend a third registered interaction `app-replica`** with Zod props `{ frame: "home" | "short-session" | "recap" | "app-bar", task: "tap-short-session" | "open-confusion" | "none" }`, rendering the real `RecapCard`, the home composition (a presentational part that takes props, extracted if needed), `ShellBar`/`ConfusionButton` in a `ReplicaFrame` (`inert` except the task control, every button `quiet`, no `data-primary`). Oracle taps the live control. Static hook/see/reveal screens can use the same frame in `none` task mode.
- `review: false` is an additive optional field on `choiceItemSchema` (Zod `src/schemas/lesson.ts` and `schemas/lesson.schema.json`, parity test). Consumers: `recordAnswer` in `src/progress/answers.ts` (the card branch `step.stage === "lock-in" && item && cardId && !(await target.cards.get(cardId))` gains `&& item.review !== false`), and the ring and row denominators. `lockInQuestions` is shared by the validator (must keep counting these, D-13) and by `mastery.ts`/`blocks.ts`/`rowProgress.tsx` (must not count them, or the Track 0 lessons show "Not started" forever). Add `reviewQuestions(spec) = lockInQuestions(spec).filter(not review:false)` beside it and switch the three progress consumers to it.
- `LessonComplete` copy for `review:false` lessons (UI-SPEC): "These questions stay in this lesson; they don’t join your reviews." `reviewLineFor(created, cardsBefore)` returns null when nothing was created; extend with a flag.
- The loop lesson thumbnails render the golden lesson's real steps (`SceneStill`, `pitch-size` in display mode), so the tour and loop lessons **depend on the golden lesson's step ids**; freeze the golden lesson first (this is the CONTEXT order already).

### Pattern 7: Placement content (`content/placement/placement.json`)

Mirror `content/glossary.json`, whose loader (`loadGlossary` in `scripts/lib/content/context.ts`), Zod (`src/schemas/glossary.ts`), JSON Schema (`schemas/glossary.schema.json`), `runOnce` rules (`scripts/lib/content/rules/glossary.ts`) and invalid fixtures (`content/_fixtures/invalid/glossary-*/{glossary.json,lesson.json,lesson.mdx,expected.txt}`) are the template [VERIFIED].

```ts
// src/schemas/placement.ts (sketch, reuses the lesson item schemas)
const placementItem = z.discriminatedUnion("type", [
  choiceItemSchema.extend({ concept: kebabId, sources: idList.min(1) }),   // exactly 3 options (validator)
  tapPitchItemSchema.extend({ concept: kebabId, sources: idList.min(1) }),
]);
export const placementSchema = z.strictObject({
  schemaVersion: z.literal(1),
  parts: z.array(z.strictObject({ id: z.enum(PART_IDS), title: text(40), items: z.array(placementItem).length(6) })).length(4),
});
```
Reuse `LIMITS` and `quizWordIssue` from `scripts/lib/content/rules/interactions.ts` (question 25 words, option 12, explanation 30). The data holds 3 options; **"Not sure yet" is added by the UI** (D-25's "3 options plus Not sure yet" is a UI rule, and a rule `placement-options` asserts exactly 3 in data).

Rules to add (as `runOnce` entries): `placement-concept` (id in concept map), `placement-source` (every item has at least one registry id that exists), `placement-shape` (4 parts, 6 items each, ids unique and kebab), `placement-concepts-per-part` (3 concepts, 2 items each), `placement-verified` (a `verification.json` beside it, verifier not the author), and an invalid fixture per rule.

**Recommended slate (12 concepts, 2 items each; ids verified to exist in the concept map this session):** the-game: `pitch-dimensions`, `offside-position`, `formation-notation`; space-and-phases: `half-spaces`, `four-phases-of-play`, `pressing-schemes`; watching-and-analysis: `watch-one-phase`, `opposition-dossier`, `post-match-analysis`; scouting-and-data: `grading-and-scouting-reports`, `event-vs-tracking-data`, `expected-goals`. Put one `tap-pitch` item in each of parts 1 and 2 at most (two to four in all; each costs a placement mode in `TapPitch`). Including `pitch-dimensions` means the golden lesson becomes skippable after placement, which is a useful live test of D-22. Items must test facts the later lesson also teaches, because the prequestion benefit is specific to the questioned content.

### Pattern 8: Placement storage rows (no schema bump)

[VERIFIED: src/progress/schema.ts read] `settingRowSchema` is a closed `z.union` of strict keys, and `attemptRowSchema` a `discriminatedUnion("kind")`. Both are extended additively:

```ts
// attempts (additive kind). lessonId is optional because placement has no lesson.
z.strictObject({
  ...attemptShared,                       // correct, ms, skills (= [concept]), at, itemId ...
  kind: z.literal("placement"),
  chunkId: z.enum(PART_IDS),
  concept: id,
  choiceId: id.optional(),
  confidence: z.enum(["sure", "guess"]).nullable(),
  notSureYet: z.boolean(),
}),
// settings
z.strictObject({ key: z.literal("placement"), value: placementValue }),  // version: 1
z.strictObject({ key: z.literal("goals"),     value: goalsValue }),      // version: 1
```
`placementValue = { version:1, parts: Record<partId,{ status, startedAt?, finishedAt? }>, latest: Record<itemId,{ cell, answeredAt, attemptNo }>, overrides: Record<conceptId,"known"|"new">, pfsa?: { asked:true, courses:string[], none?:true, unsure?:true, skipped?:true } }`. The PFSA answer has **one home** (`placement.pfsa`); `/goals` reads and edits that key and does not duplicate it (resolves the D-24/D-28 overlap). Update the Zod export schema, `schemas/progress-export.schema.json` (kind enum and key union), the parity test and the round-trip test; `no-streak.test.ts` collects keys from all three, so avoid names like `consecutive`. `settings.ts` `getSetting` types are for keys with defaults; give `placement` and `goals` their own small read/write helpers as `queue` and `lastUnit` have.

**Home route size rule** [VERIFIED: src/progress/homeSnapshot.ts header]: "this module imports no zod schema and no queue code" and home sits near 207.7 of 220 KB. D-37 therefore reads `settings.get("placement")` by hand and checks only `value.parts` for any `status !== "not-started"`, never importing `src/placement/*`. A unit test asserts `homeSnapshot.ts` has no static import of `placement/classify` or the schemas (the pattern of `src/progress/lazy-imports.test.ts`).

### Pattern 9: Placement flow, resume and the "Skip to the quick check" link

- Part page state = pure function of `latest` and the part's item ids: next unanswered item index; `Picked up where you left off` when entering with at least one answer and not finished. "Stop for now" is just navigation (every answer already committed).
- Commit rules (UI-SPEC): choice item answer commits on the confidence tap; "Not sure yet" commits at once. One Dexie transaction per answer: attempt row + settings row + `recordStudyUnit` (a placement answer counts the day as one unit; use the existing `studyDays` writer, kind `lesson-screen` is wrong, so add `placement` to the unit kinds or count it under `review`; **Decide:** add `"placement"` to `lastUnitValue.kind` additively).
- Retake: `attemptNo` increments; classification uses the newest cell per item; older `attempts` stay.
- **Skip link (D-22):** a lesson qualifies when every id in `spec.concepts` has effective state `known`, no `lessonProgress` row exists, and the lesson has a lock-in step. Link target `/learn/{id}?step={firstLockInStepId}&skip=quick`. In `LessonFrame`, mirror `?session=short` (only the exact word counts, `LessonFrame.tsx` near line 197): with `skip=quick` the last lock-in step's CTA calls `finish()` (writes `finishedAt`, shows `LessonComplete`), so the `connect` screen is not required. A resume note wins the slot (UI-SPEC). Skipped screens write no `doneStepIds`. Note `homeAction` already resolves "unfinished lesson" from `lessonProgress`, so a skipped lesson that was opened and left shows as the resume action: acceptable and honest.
- Placement writes **no card** and hides nothing: assert both in a unit test (`recordAnswer` is not called by placement code; no `cards` write path imports `placement`).

### Pattern 10: Copy lint for placement (D-21)

[VERIFIED: src/progress/copy-lint.test.ts read] The existing lint is a repo Vitest scanner with eight banned phrases over `src/routes`, `src/ui`, `src/progress`, `src/content/runtime`, `src/interactions`. Add a **second scope** `src/placement/**` and `src/routes/start/**` (plus the placement strings in `content/placement/placement.json`) with: `\bscore\b` **except** `\bno score\b`, `%`, `\bgrade\b`, `\bpassed\b`, `\bfailed\b`, `wrong answers?`. Do not widen the global list: "score" and "grade" are legitimate elsewhere ("5–0" scorelines, FSRS rating code identifiers are not strings). Add a self-test that `no score` passes and `your score` fails. `goals` and `/roles` strings join the existing D-40 scope automatically (they live in `src/routes`).

### Pattern 11: Goals page (`/goals`, T0-03)

`src/routes/goals/GoalsPage.tsx` with `Select` (groups "Senior roles", "Supporting roles", labels from `research/roles.json` titles through `role-cards.json`), a textarea through `Field` (`maxLength` 280; the Zod value uses `.max(280)`), `IfThenPlan` (two fields, preview line), PFSA checkbox group (shared component with the map card), debounced save (blur or 600 ms). The if-then action list is a closed enum `open-short-session | do-reviews | start-next-lesson` in the Zod value so nothing free-form is stored for the action. Evidence line: if-then plans help goal attainment on average [src-gollwitzer-implementation-intentions-2006] and the ADHD evidence is two small child studies [src-gawrilow-adhd-if-then-2011]; both ids exist in the registry [VERIFIED]. The page has no primary button (UI-SPEC). `usePageTitle` for the title and focus.

### Pattern 12: Role Map and role cards (`/roles`, T0-04)

- **Roles:** 15 in `research/roles.json` [VERIFIED]. Senior (brief section 7.1, read this session): `sporting-director`, `head-coach`, `head-of-performance-analysis`, `head-of-data-science`, `head-of-recruitment`, `academy-director`, `club-ceo`, `head-of-performance`. Supporting (7): `assistant-coach`, `set-piece-coach`, `loan-manager`, `chief-scout`, `first-team-analyst`, `recruitment-analyst`, `data-engineer`.
- **Card data** from `research/role-definitions/findings.md` [VERIFIED: read]. Per role the findings give purpose, responsibilities, reports-to (often "not stated", "inferred" or club-specific), decisions owned (often "inferred"), each with source ids. The schema must carry a per-field `stated: boolean`/`inferred: boolean` and `sources[]`, and render "Not stated in public job ads" where no source states it. Examples that must show as unstated or inferred: `head-of-performance-analysis` reports-to (not stated), `head-of-data-science` reports-to (not stated), `head-of-recruitment` (no line manager stated), `academy-director` (only a women's academy ad; men's reporting unevidenced), `club-ceo` reports-to (inferred), `head-of-performance` (varies). The solid versus dashed line in the chart reads this flag.
- **Group assignment pitfall:** the 7 role-group concepts overlap roles (for example `head-coach` is in both `club-leadership-roles` and `coaching-roles`; `academy-director` in `recruitment-roles` and `academy-roles`; `head-of-performance-analysis` in `analysis-roles` and `data-roles`; `head-of-data-science` in `recruitment-roles` and `data-roles`) [VERIFIED: concept-map]. The chart needs **one column per role**, so `role-cards.json` carries an explicit `group` (primary) per role; do not derive it from the concept map. The validator checks every one of the 15 role ids appears exactly once.
- **Lessons per role:** `docs/reports/role-coverage.json` is a generated report under `docs/` and is not bundled. Derive "Lessons that build this role" in the build instead, from the **included, shipped** lessons' `spec.roles` (same logic as `role-report.ts`), and place it in the lazy `virtual:tnk-start` slice. After Phase 7 ships, `academy-director`, `first-team-analyst`, `head-coach` and `head-of-performance-analysis` show the golden lesson; the rest say "Lessons for this role are coming."
- **Sources on chips outside lessons:** `SourceChip` reads `useClaimScope().source`, whose default is the shell virtual module `sources` slice (cited ids of included lessons only) [VERIFIED: src/content/mdx/claimContext.ts, lessons.ts]. Role-card and placement source ids would have to join that slice and **grow the shell chunk**. Put them in a second virtual module `virtual:tnk-start` (placement items, role cards, their sources, lessons-per-role) imported only by the `/start/*`, `/roles` and `/goals` chunks, and provide a `ClaimScopeContext` value there. `buildSourcesSlice` already does the work; add an input list.
- **Layout:** fixed grid (7 columns, rows by `reportsTo` depth), SVG elbows under HTML node buttons, nested list below 1024 px and as the "List view" switch. 26-character short titles (UI-SPEC) are a schema `maxLength` plus a node-fit test.

### Pattern 13: Track 0 page, activities, home rules

- `content/tracks/t00-start-here/activities.json` (additive; `{schemaVersion, activities:[{id,title,route,concept,durationMin?}]}`), concept ids must exist (`placement-diagnostic`, `personal-goals-page`, `role-map`), routes must be one of the three. `TrackPage.tsx` (read this session) lists parts as rows; Track 0 needs a variant that shows the 5-row curriculum-order list. The Track 0 page and `/progress` must list the same shipped lessons (UI-SPEC carry-in fix 6).
- `nextAction()` / `homeAction()`: add one case between "reviews" and "next" or before them? UI-SPEC and D-37 say home after the tour shows "Find your starting point" **once**. Implement in `homeAction` as `kind: "placement"`: condition = tour lesson id in `finishedIds(progress)` and no placement activity (`settings.placement` absent or all parts `not-started`) and the "offered once" flag unset. The "once" must not rely on a nag counter: use "any placement part started" as the exit and also a `placementOffered` boolean inside `placement.parts`? Simpler and honest: the offer shows until the learner opens placement **or** finishes the loop lesson, whichever is first. Keep it a pure function with tests in `homeAction.test.ts` and `nextAction.test.ts`. First visit: `nextAction` already returns the first shipped non-fixture lesson with satisfied prerequisites in `order`; with `how-the-app-works` shipped it is first because `studyOrder` sorts by track number, chapter, then concept-map index [VERIFIED: curriculum.ts `studyOrder`].

### Anti-Patterns to Avoid
- **Scoring anything placement-shaped:** no count correct, percentage, grade, per-state totals, "x of y known". The map shows state words and marks only.
- **Storing the derived state:** store latest cells and overrides; derive state on read.
- **Importing `src/placement/*`, zod item schemas or `placement.json` from the home route or the shell chunk.**
- **Creating FSRS cards from placement**, or hiding lessons by placement state (D-22).
- **Facts only in interaction props or quiz explanations** with no MDX claim backing (Pitfall 3).
- **Tagging Track 0 lessons with invented roles** to satisfy the gate (Pitfall 5): it would inflate the role-coverage report.
- **A second PFSA store** on `/goals`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Item and card schemas for placement | New item shapes | `choiceItemSchema` and `tapPitchItemSchema` extended with `concept` and `sources` | Same grading, same fallback, same word limits (`LIMITS`) |
| Content file validation | Ad hoc script | `runOnce` rules + `loadX` in `context.ts` + invalid fixtures (glossary pattern) | The generic fixture test picks up a new `invalid/<rule-id>/` folder with no edit |
| Verification records | Hand-written JSON | `scripts/content/verify-lesson.ts --worksheet/--record` | Computes hashes, refuses author-verifier and non-Opus for rules |
| Pitch drag, keyboard nudge | New pointer code | `useDraggableEntity`, `nudgeTracker`, `rootClientToCanonical` | Orientation-agnostic and tested (ADR 0009) |
| Quiz option rows | New radio list | `QuizOption` / `Choice` in `src/ui/lesson` and `src/ui` | Answer notation shapes (ADR 0014) already there |
| Progress storage | New table | `attempts` kind + `settings` rows | No Dexie `version(2)`, no export-format bump (D-24) |
| Source chips and popovers | New popover | `SourceChip`, `Popover` with a `ClaimScope` provider | Consistent traceability UI |
| Org-chart layout | Graph layout engine | Fixed 7-column grid | The structure is a small fixed tree |
| Day counting | Own date logic | `dayKey(now())` from `src/progress/days.ts`, `clock.now()` | Walker can move time |

**Key insight:** every hard part of Phase 7 is either a content decision (which 24 items, which facts) or a one-line gap between a locked decision and a rule in the validator or selector. Writing the gap list down first (below) is the highest-leverage planning step.

## Common Pitfalls

### Pitfall 1: The walker build does not include a real draft lesson (D-07)
**What goes wrong:** the tracer lesson (status `draft`, in `content/tracks/...`) is not in `dist-walker`, so the layers spec has nothing to walk.
**Why:** `selectLessons` for a build with `includeFixtures` keeps `l.fixture || shipped || shippable`; drafts are dropped. `walkedLessons()` in `tests/walker/manifest.ts` filters the same way [VERIFIED: scripts/lib/content/select.ts and its test, tests/walker/manifest.ts].
**How to avoid:** add `reference?: boolean` to `Selectable.spec`; the fixtures build also keeps `spec.reference === true`; update `select.test.ts` and `scripts/content/selection.test.ts`; add `|| l.reference` in `walkedLessons`; add `reference` to the `WalkerLesson` type and manifest writer. The study and Vercel builds stay `shipped` only (the existing guard test must still pass).
**Warning signs:** `lesson-manifest.json` lists the lesson but `dist-walker` has no chunk, or the walker route 404s.

### Pitfall 2: `<Rule>` on the Premier League Handbook fails `rule-dates`
**What goes wrong:** D-03 and D-08 want the K.17 rule in a date-stamped `<Rule>`. The `rule-dates` rule requires both `effective_date` and `as_of` on the registry entry; `src-pl-handbook-2026-27` has `as_of: 2026-11-27` and **no** `effective_date` [VERIFIED: registry read, rules/claims.ts:`RULE_DATE_FIELDS`].
**How to avoid:** do not invent an effective date. State K.17 in a `<Fact source="src-pl-handbook-2026-27">` (the chip shows the entry's as-of date) and keep `<Rule>` for the IFAB Law 1 ranges, which carry `effective_date: 2026-07-01`. If a verified effective date is later found, add it to the registry source file (`research/pitch-geometry/sources.json` has the pattern) and rebuild with `node scripts/research/build-registry.ts`.

### Pitfall 3: Facts that live outside the MDX are not claim-checked
**What goes wrong:** the `claims` extractor and verification record cover `<Fact>`, `<Rule>`, `<Stat>`, `<Contested>` in MDX only. The reveal text of `predict-then-reveal`, quiz `explanation` and `pitch-size` readout strings live in `lesson.json` props and are not claims. A wrong number there passes every rule.
**How to avoid:** every number in props or explanations is also stated in an MDX claim wrapper; tell the verifier explicitly to read `quiz[]` and step props too and record any issue as a note in the review, and keep the `pitch-size` threshold constants in one module with a unit test that equals the Law 1 excerpt values (90, 120, 45, 90, 100, 110, 64, 75, 105, 68).

### Pitfall 4: Duration floor is 5 minutes, the tour is "about 4"
**What goes wrong:** `MIN_DURATION_MIN = 5` (`scripts/lib/content/rules/ids.ts`) rejects a 4-minute lesson, and the invalid fixture `duration` says "5 to 12 minutes".
**How to avoid:** set the tour's `durationMin` to **5** (effort `low`, so the short session can still offer it under D-36, "5 minutes or less"). Lesson cards then read "About 5 min". Update the UI-SPEC strings that say "About 4 min" for the lesson (home first-visit context, Track 0 row); "Short session, about 4 min" is the review button and stays. No rule change, no fixture change.

### Pitfall 5: The `shippable` gate rejects empty `roles` and `competencies`
**What goes wrong:** `how-the-app-works` and `the-lesson-loop` concepts have `roles: []` and `competencies: []` in the concept map [VERIFIED], and `shippable` fails "has no roles or competencies" for `shipped` lessons [VERIFIED: shippable.ts].
**How to avoid:** amend the rule: roles and competencies may be empty when **every** concept of the lesson has empty roles and competencies in the concept map (so only app-meta lessons qualify). `ConceptLike` needs `roles` and `competencies` added (it has `id, track, part, summary` today). Add an invalid fixture variant that proves a football lesson still fails. Do not invent roles for the tour: it would inflate `role-coverage.json`.

### Pitfall 6: `Pitch` rescales while you drag the corner
See Pattern 4: add the optional `frame` prop; test both orientations.

### Pitfall 7: `lockInQuestions` is shared, `review: false` must not reach FSRS or the rings
See Pattern 6: new `reviewQuestions`, three consumers switch; validator keeps `lockInQuestions`.

### Pitfall 8: Source chips for placement and role cards grow the shell
The shell `sources` slice carries a registry entry for every cited id of included lessons. Adding about 60 placement and role-card sources there costs several KB gzip on `/` (headroom is about 12 KB). Use `virtual:tnk-start` (Pattern 12) and re-run the walker perf pass after the golden lesson and the new footer land; the golden lesson itself adds its `lessons[]` spec to the shell module too (a few KB raw per lesson).

### Pitfall 9: Retest contamination
**What goes wrong:** D-23 lets the learner retake a chunk. Fixed items now carry feedback the learner has seen, so a retake measures memory of the feedback and can turn `shaky` into `known` without learning.
**How to avoid:** keep D-23 as locked, label state "Provisional" everywhere, and record `attemptNo`. Add a content follow-up (Haiku quiz variants, per CLAUDE.md routing) as a deferred item; the schema should allow an optional `variantOf` later without a version bump. Say so in the ADR.

### Pitfall 10: Optional inputs hide in `Select` and `Checkbox`
`src/ui/Checkbox.tsx` does not exist yet (UI-SPEC "new wrapper"). Build it on `@base-ui/react/checkbox` and `checkbox-group` the way `Switch.tsx` wraps Base UI [VERIFIED: file list]. Base UI popups mount with `data-starting-style`; the walker's `settle()` waits for it, so axe on the PFSA card and select popups needs the same wait (see 06-05 note in `passes.ts`).

### Pitfall 11: Two navigation flows both claim "the one primary action"
UI-SPEC rules: placement item before an answer has **no** primary; map shows exactly one; `/goals` and `/roles` none; replica frames none. The existing walker test "at most one `[data-primary]` visible per screen state" will catch a mistake; add the new screen states to its list rather than weakening it.

### Pitfall 12: `homeAction` precedence and the walker's fixtures
In the walker build `nextLesson` falls back to the first unfinished **fixture** when no shipped lesson qualifies [VERIFIED: homeAction.ts]. Once Track 0 lessons ship, that fallback no longer triggers, and every existing walker spec that expects a fixture as home's action (`tests/walker/home.spec.ts`, `session.spec.ts`, `review.spec.ts`) may change. Run `npm run e2e` after the first Track 0 lesson ships; fix expectations by profile, not by weakening checks.

## Code Examples

### Placement row writing (one transaction, no card)
```ts
// Source: pattern of src/progress/answers.ts recordAnswer (read this session)
export async function recordPlacementAnswer(a: PlacementAnswer, store?: ProgressStore) {
  const target = store ?? (await getProgressStore());
  const instant = now();
  const cell = cellOf(a);
  await target.transaction("rw", [target.attempts, target.settings, target.studyDays], async () => {
    await target.attempts.add({ kind: "placement", ...a, skills: [a.concept], correct: a.correct, ms: wholeMs(a.ms), at: instant.toISOString() });
    // read-modify-write of the single settings row "placement" (validated with placementValueSchema)
  });
}
```

### Skip link condition (pure)
```ts
export function quickCheckOffer(lesson: { id: string; concepts: readonly string[]; steps: readonly { id: string; stage: string }[] },
  state: (concept: string) => ConceptState, started: boolean): string | null {
  if (started || !lesson.concepts.every((c) => state(c) === "known")) return null;
  return lesson.steps.find((s) => s.stage === "lock-in")?.id ?? null;   // step id for ?step=
}
```

### Feedback line selection (no alarm, no score)
```ts
export function feedbackHeading(cell: Cell): { icon: "check" | "cross" | null; text: string } {
  switch (cell) {
    case "S": case "G": return { icon: "check", text: "Correct" };
    case "W": return { icon: "cross", text: "Not quite — here is the answer" };
    case "M": return { icon: "cross", text: "Common mix-up — here is the answer" };
    case "N": return { icon: null, text: "Here is the answer." };
  }
}
```
(These strings are the UI-SPEC lines; the copy lint scope for placement must pass them.)

## Placement pedagogy: evidence, critique and decisions (research flag, top priority)

### What the evidence supports

| Design choice | Evidence | Strength |
|---------------|----------|----------|
| Ask before teaching, give feedback after every item | Prequestion meta-analysis, St. Hilaire, Chan and Ahn 2024: k = 97, g = 0.54 on the questioned content, virtually no effect on non-questioned content; stronger when learners generate an answer (g = 0.65) than only read the question (g = 0.22) [CITED: Psychonomic Bulletin & Review 31:411-441, doi 10.3758/s13423-023-02353-8, abstract-level via search]; pretesting effect even with wrong answers [src-richland-pretesting-2009] | HIGH (general), not tested on this app or on ADHD |
| Feedback after a confident error | Hypercorrection: high-confidence errors are corrected more often than low-confidence ones [CITED: Butterfield and Metcalfe 2001, JEP:LMC 27(6):1491-1494, doi 10.1037/0278-7393.27.6.1491]; reviewed in [CITED: Metcalfe 2017, Annual Review of Psychology 68:465-489, doi 10.1146/annurev-psych-010416-044022]; not explained by prior knowledge alone [CITED: Metcalfe and Finn 2012]; but high-confidence errors return after a week while the correction persists [CITED: Butler, Fazio and Marsh 2011, via search summary] | HIGH for the effect, MEDIUM for durability |
| Feedback also after a correct answer given with low confidence | Feedback doubled retention of low-confidence correct answers [CITED: Butler, Karpicke and Roediger 2008, JEP:LMC 34(4):918-928] | MEDIUM-HIGH |
| Confidence only on single-response items | Certainty-based marking is valid for single-response types [CITED: docs.moodle.org/404/en/Using_certainty-based_marking, read this session]. That page reports no controlled trial of learning benefit; Gardner-Medwin and Gahan 2003 (7th CAA Conference, pp. 147-155) argue higher reliability and validity than number-correct in summative use [CITED: via search summary]. UCL data show learners are often over-confident in formative tests [CITED: Gardner-Medwin and Curtin 2006 abstract, via search] | MEDIUM (design guidance, not outcome trials) |
| Two confidence levels, not three | CBM uses three levels (below 67%, 67-80%, above 80%) [CITED: Moodle page]. Collapsing to two is a simplification for one decision per tap; no study tests two-level versus three-level for learning outcomes | LOW-MEDIUM [ASSUMED] |
| 3 options per item | Meta-analysis of 80 years: three options are optimal for MCQ in most settings, with little average change in difficulty, discrimination or reliability when going from four or five to three [CITED: Rodriguez 2005, Educational Measurement: Issues and Practice 24(2):3-13] | MEDIUM-HIGH |
| An explicit "Not sure yet" with no penalty | Omit options change who answers: formula scoring creates strategic regulation of accuracy and bias against less guess-prone learners [CITED: Budescu and Bar-Hillel 1993, J. Educational Measurement 30(4):277-291, via search]. With no penalty and no score, the bias to omit is a presentation matter, not a score matter | MEDIUM |
| Offer to skip a lesson when its ideas look known | Expertise reversal: instruction that helps novices can hurt learners with high prior knowledge [CITED: Kalyuga 2007 review, doi 10.1007/s10648-007-9054-3]; a rapid first-step knowledge test can classify expertise well enough to adapt instruction [CITED: Kalyuga and Sweller 2004, J. Educational Psychology 96:558-568, abstract-level] | MEDIUM |
| Adults with ADHD can report their own confidence | Adults with ADHD predicted recall as accurately as controls but self-tested less [src-knouse-adhd-self-testing-2011]; retrieval practice helped college students with ADHD [src-minear-adhd-retrieval-2023] | MEDIUM, small samples |
| Short chunks, any order, any day | Fixed attention-span rules of thumb have thin support, so sessions of any length are valid [src-bradbury-attention-span-2016 (alias in registry), per learning-science findings]; near-term feedback helps because delay discounting is moderately stronger in ADHD [src-faraone-wfadhd-consensus-2021] | MEDIUM |
| No score, competence feedback | Expected tangible rewards lowered intrinsic motivation, positive feedback raised it [src-deci-extrinsic-rewards-1999] | HIGH (general) |

### Critique of the D-20 classifier (guessing, evidence per label, item count, bias)

Method: scientific-critical-thinking appraisal frame (question and unit, extract evidence before judging, check measurement and dependence, scope the claim). Unit of inference: **one concept for one learner on one day**, from 1 to 2 items. Claim being made: a provisional, reversible, three-way triage, not a measurement.

A model of the D-20 rule table, run this session as a Node script (no python), with **assumed** response parameters:

| True state (assumed) | Parameters per item | Label with 1 item: known / shaky / new | Label with 2 items: known / shaky / new |
|----------------------|---------------------|----------------------------------------|-----------------------------------------|
| knows | skip "Not sure yet" 2%, correct 92%, "sure" given correct 85%, "sure" given wrong 40% | 0.77 / 0.17 / 0.07 | 0.59 / 0.41 / 0.00 |
| partial | NSY 10%, correct 62%, sure given correct 40%, sure given wrong 25% | 0.22 / 0.42 / 0.36 | 0.05 / 0.82 / 0.13 |
| none | NSY 45%, guesses 1/3 correct, sure given correct 10%, sure given wrong 10% | 0.02 / 0.20 / 0.78 | 0.00 / 0.39 / 0.61 |
| misconception | NSY 5%, correct 15%, sure given wrong 60% | 0.04 / 0.58 / 0.37 | 0.00 / 0.86 / 0.14 |
| random "I'm sure" clicker (3 options) | always sure, answers at random | known 0.33 | known 0.11 |

[VERIFIED: local Node script, scratchpad `sim.mjs`; parameters are ASSUMED, not measured, so read the table as a sensitivity check]. What it shows:
- **Guessing:** a correct answer given as "Half guessing" can never produce `known`; the rule is asymmetric on purpose. Chance alone yields `known` only when the learner also claims "I'm sure", which needs miscalibration, and two items cut that case from 33% to 11%.
- **Evidence per label:** `known` requires all items correct and sure; with two items a genuine knower is labelled `known` about 59% of the time and `shaky` 41%, and almost never `new` (0.4%). So errors fall on the safe side (offering a skip less often), and `new` is rarely wrong for a knower. With one item the genuine knower is `known` 77%, but a random sure-clicker is `known` 33%.
- **Item count:** two items per concept is the smallest count at which "mixed results" is a meaningful label and false-known drops to about 1 in 9. Three would be better for the label but costs 36 items (about 18 minutes) for 12 concepts, which conflicts with D-16. Breadth versus reliability trade: choose 12 concepts, 2 items each.
- **Bias risks (and what the design does):**
  - *Self-report bias, over-confidence:* UCL data suggest over-confidence in formative sets. Mitigation: `known` only unlocks a skip offer, the lock-in questions still run, the learner can override both ways.
  - *Anchoring and satisficing by an impulsive responder:* clicking "I'm sure" quickly gives `known` with probability 1/9 per concept. Not corrected (a speed rule has no support in this literature [ASSUMED]); `timeToAnswer` is recorded silently so a later analysis can look.
  - *Omission bias:* a cautious learner who always presses "Not sure yet" gets an all-`new` map, which is harmless, but loses the pretest benefit, which needs a generated answer (g = 0.65 versus 0.22). Mitigation: intro line "A guess is fine here. Even a wrong guess helps you learn it." (evidence: [src-richland-pretesting-2009], St. Hilaire 2024) and an equal-weight "Not sure yet".
  - *Item-specific coverage:* 2 items cannot cover a concept. The label says "this question", the popover lists the answers given, and the map is "Provisional".
  - *Measurement dependence:* items of one concept come from one author and one form; no item analysis or pilot exists. Mitigate with an authoring checklist (plausible distractors, balanced key positions via a seeded order, 3 options) and the separate verifier. No IRT-style claims are made.
  - *Retest contamination:* Pitfall 9.
- **What the evidence cannot support:** that two buttons are as good as three; that 3 minutes per six items is enough (30 s per item with feedback reading is an untested estimate [ASSUMED]); that this works better for adults with ADHD than a standard test (nobody tested this).

### Decisions (placement), all resolved
1. **2 items per concept, 12 concepts, 3 concepts per chunk.** Pitch (`tap-pitch`) items are 2 to 4 in all.
2. **Classifier = D-20 generalised to n items** (Pattern 1). Misconception flag = any `M`, shown in the popover only.
3. **Feedback after every item** including correct ones; "You'll meet this in" names the lesson if one is shipped, else the track title.
4. **Intro invites a guess**, "Not sure yet" stays equal weight and counts as `new`.
5. **No time pressure, no timer, no per-state counts.**
6. **Retest = same items, flagged as a known limit** with a later variant pool.
7. **`known` unlocks a skip offer only.** No lesson, card or badge changes.

## Runtime State Inventory

Not applicable: Phase 7 is additive (new lessons, routes, content files, one attempt kind and two settings keys) and renames nothing. One related fact: the learner's progress lives in IndexedDB at the study origin (ADR 0005), so a profile exported before Phase 7 must still import: the export schema change is additive (new `kind` and new settings keys), and `exportSchemaVersion` stays 1. Test: import `tests/walker/profiles/all-done.json` unchanged.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Overlay coach marks for onboarding | Practice copies in a short lesson | NN/g 2020 study of 70 users: tutorial readers and skippers had similar success (91% vs 94%, not significant) and readers rated tasks harder (4.92 vs 5.49, p = 0.047); the study covered four iOS apps and tested skipping, not interactive tours [VERIFIED: nngroup.com/articles/mobile-tutorials, fetched this session] | Supports D-12 in direction, not magnitude; the test did not compare interactive tours |
| Number-correct placement scores | Confidence plus correctness, provisional labels | CBM literature (UCL, Moodle) | Design guidance, not trials |
| Prequestions assumed to help all later content | Benefit specific to questioned content | 2024 meta-analysis | Items must match later lessons |

**Deprecated/outdated:** none relevant. Note PFSA's public page now also lists a Level 2 course "Analysis and Recruitment In Women's Football" (labelled intermediate) that D-26's list omits; see Open Question 3.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Two confidence levels are as informative for triage as CBM's three | Placement pedagogy | Low: it only affects how often `known` is offered; labels stay provisional and overridable |
| A2 | About 30 seconds per item with feedback, so 6 items take about 3 minutes | Placement pedagogy | Low-medium: intro copy "about 3 minutes" may be low; adjust text, not design |
| A3 | Response parameters in the simulation (slip, guess, confidence rates) | Placement pedagogy | Low: the table is a sensitivity check; the design does not depend on exact values |
| A4 | A speed-based rule for rushed "I'm sure" clicks has no support, so none is applied | Placement pedagogy | Low |
| A5 | Butler, Fazio and Marsh 2011 venue (Psychonomic Bulletin and Review) and its exact finding | Placement pedagogy | Low: cited from a search summary; verify before copying the claim into any learner-facing text |
| A6 | The home "Find your starting point" offer ends when placement is opened or the loop lesson is finished (the CONTEXT says "once") | Pattern 13 | Low |
| A7 | `PFSA Analysis and Recruitment In Women's Football` should be added to the PFSA list | Open Question 3 | Low: data-only list; a wrong inclusion is one checkbox |
| A8 | Adding `"placement"` to `lastUnit.kind` is acceptable as an additive settings change | Pattern 9 | Low: schema test and export test cover it |
| A9 | Bayesian knowledge tracing cannot be fitted with 2 items per concept per learner | Alternatives Considered | Low |
| A10 | `app-replica` as the interaction id for the tour's live tasks | Pattern 6 | Low: any id works if registry, props, fallback and oracle exist |

## Open Questions (RESOLVED)

All resolved autonomously under learner delegation; each recommendation is adopted for planning.

1. **RESOLVED (adopt `reference` clause in `selectLessons`):** How does the walker include a draft reference lesson? Extend `selectLessons` and `walkedLessons` as in Pitfall 1; the study and Vercel builds stay `shipped`-only.
2. **RESOLVED (state K.17 in a `<Fact>`, keep `<Rule>` for Law 1):** The PL Handbook has no `effective_date` in the registry, so a `<Rule>` on it fails `rule-dates`. Do not invent a date (Pitfall 2).
3. **RESOLVED (add the eighth course, data-only):** PFSA's public list contains "PFSA Analysis and Recruitment In Women's Football" (Level Intermediate) beyond the seven in D-26 [VERIFIED: thepfsa.co.uk/football-scouting-courses fetched this session; the page has no date, footer 2026]. Add it to the options in `placement.json`/goals data, flag the deviation in the plan, and add the PFSA course page to the registry as a just-in-time source (`research/jit-seed-sources.json`, then `node scripts/research/build-registry.ts`).
4. **RESOLVED (durationMin 5 for the tour):** Pitfall 4; effort `low`.
5. **RESOLVED (concept-aware exemption in the `shippable` rule):** Pitfall 5.
6. **RESOLVED (new lazy `virtual:tnk-start` module):** Pattern 12, Pitfall 8.
7. **RESOLVED (single store for the PFSA answer, `placement.pfsa`):** Pattern 8; `/goals` edits it.
8. **RESOLVED (two data-bound Stats, no derived distance in prose):** Pattern 3; no pipeline run.
9. **RESOLVED (`?skip=quick` flag, finish at the last lock-in CTA):** Pattern 9. This satisfies D-22 ("finishing the lock-in marks the lesson finished") without requiring the connect screen.
10. **RESOLVED (2 items per concept, 12 concepts):** Placement decisions above; D-20 stated for n items.
11. **RESOLVED (third interaction `app-replica`):** Pattern 6.
12. **RESOLVED (placement attempt writes `studyDays` unit kind `placement`, additive):** Pattern 9.
13. **RESOLVED (fixed `frame` prop on `Pitch`):** Pattern 4; part of ADR 0016.
14. **RESOLVED (bank the evidence limits in ADR 0015 and the placement item guide):** retake contamination, item-specific effect, no ADHD sample; none blocks planning.
15. **RESOLVED (research gate: placement sources added to the registry):** St. Hilaire, Chan and Ahn 2024; Butterfield and Metcalfe 2001; Butler, Karpicke and Roediger 2008; Kalyuga and Sweller 2004; the NN/g article; the PFSA page; Gardner-Medwin and Gahan 2003 enter `research/jit-seed-sources.json` as `unverified` entries (status field, license fields `unknown` until read), because their ids are used in the placement intro, the loop lesson or role-map helper text. A claim in learner-facing copy must cite a registry id that the verifier has actually opened.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | scripts, Vitest | yes | 24.21.0 | — |
| npm scripts (`validate`, `e2e`, `review:screens`, `content:verify`, `content:freeze`, `report:roles`) | all gates | yes | `package.json` read | — |
| Chrome via Playwright `channel: "chrome"` | walker, `review:screens` | yes (used in Phase 6) | — | CI Playwright image |
| Vite preview on 4174 | walker | yes | `playwright.walker.config.ts` | — |
| Published Wyscout scene `wyscout/v1-809b8aff1fda` | golden do step | yes | `public/data/catalog.json` lists file and sha256; license CC-BY-4.0 | — |
| Python / uv pipeline | not used (hard constraint) | not required | — | — |
| Network (web fetch) | registry additions, verifier fetches | yes | — | verifier records the excerpt hash from the fetched passage |

Port 5173 is the learner's and is never used in automation.

**Missing dependencies with no fallback:** none. **Missing with fallback:** none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (node env, no DOM) + Playwright 1.65.1 walker |
| Config file | `vitest.config.ts` (`src/**/*.test.{ts,tsx}`, `scripts/**/*.test.ts`, `schemas/**/*.test.ts`), `playwright.walker.config.ts` |
| Quick run command | `npx vitest run src/placement src/interactions/pitch-size src/progress scripts/lib/content` |
| Full suite command | `npm test` then `npm run validate` then `npm run e2e` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| GOLD-01 | `selectLessons` keeps a `reference` draft in the fixtures build only | unit | `npx vitest run scripts/lib/content/select.test.ts scripts/content/selection.test.ts` | extend |
| GOLD-01 | `reference` and `review` spec fields: Zod and JSON Schema agree | unit | `npm run validate:schemas` | extend `schemas/schemas.test.ts` |
| GOLD-01 | Ten layers on the reference lesson | e2e | `npm run e2e -- tests/walker/layers.spec.ts` | Wave 0 |
| GOLD-01 | `pitch-size` model thresholds and clamp (105x68, 100x64, 120x89, 91x90, 90x90) | unit | `npx vitest run src/interactions/pitch-size` | Wave 0 |
| GOLD-01 | `Pitch` `frame` prop, both orientations | unit | `npx vitest run src/pitch/view.test.ts` | extend |
| GOLD-01 | `pitch-size` oracle: pointer, keyboard, steppers | e2e | `npm run e2e` (generic walker) | Wave 0 |
| GOLD-02 | Validator passes; verifier record present; Opus when Rule/Stat | unit + CI | `npm run validate` | Wave 0 (lesson) |
| GOLD-02 | Source chips and date lines on every `<Rule>`; axe; keyboard; reduced motion; perf | e2e | `npm run e2e` | existing passes |
| GOLD-02 | Taste review at 375/768/1440 | review | `npm run review:screens` | existing |
| GOLD-02 | Frozen ids after ship | gate | `npm run content:freeze`, `npm run guard:frozen` | existing |
| T0-01 | `app-replica` oracle; replica frame has no `data-primary`; `review:false` creates no card | unit + e2e | `npx vitest run src/progress/answers.test.ts`; `npm run e2e` | Wave 0 |
| T0-01 | `reviewQuestions` excludes `review:false`; lock-in-count still counts them | unit | `npx vitest run src/content scripts/lib/content/rules/lock-in.test.ts` | extend |
| T0-02 | `cellOf`, `classifyConcept`, overrides, resume position | unit | `npx vitest run src/placement` | Wave 0 |
| T0-02 | Placement schema parity (Zod and JSON Schema), rules `placement-*`, invalid fixtures | unit | `npm run validate:schemas`; `npx vitest run scripts/lib/content/rules.test.ts` | Wave 0 |
| T0-02 | `placement` attempt kind and `placement`/`goals` settings: export, import, round trip, no-streak keys | unit | `npx vitest run src/progress/schema.test.ts src/progress/export.test.ts src/progress/no-streak.test.ts` | extend |
| T0-02 | Copy lint scope for placement; `no score` allowed | unit | `npx vitest run src/placement/copy-lint.test.ts` | Wave 0 |
| T0-02 | Home reads placement without importing it; "Find your starting point" rule | unit | `npx vitest run src/content/homeAction.test.ts src/progress/homeSnapshot.test.ts` | extend |
| T0-02 | Resume, "Stop for now", map, PFSA once, overrides, skip link | e2e | `npm run e2e -- -g "placement"` | Wave 0 |
| T0-03 | Goals value schema (280 chars, closed action enum); autosave; no primary | unit + e2e | `npx vitest run src/routes/goals`; `npm run e2e -- -g "goals"` | Wave 0 |
| T0-04 | `role-cards.json` schema, 15 roles once each, senior completeness, `Not stated` rendering, group per role | unit | `npx vitest run scripts/lib/content/rules.test.ts` | Wave 0 |
| T0-04 | Org chart nodes focusable, list view parity, deep link `?role=` | e2e | `npm run e2e -- -g "role map"` | Wave 0 |
| T0-05 | `loop-steps` model (stage index driver) and oracle; `<Fact>` claims verified | unit + e2e | `npx vitest run src/interactions/loop-steps` | Wave 0 |
| All | Bundle: budgets, no fixture leak, lazy routes | gate | `npm run build:vercel`; walker perf pass | existing |
| All | Palette rows for `data-seq-4 / page` and handle edge | gate | `npm run palette`; `npm run tokens:check` | extend `scripts/design/check-palette.ts` |

### Sampling Rate
- **Per task commit:** `npx vitest run <touched folder>`, `npm run typecheck`, `npm run lint`.
- **Per wave merge:** `npm test`, `npm run validate`, `npm run guard:bundle` after a build.
- **Phase gate:** `npm test`, `npm run e2e`, `npm run review:screens`, `npm run palette`, `npm run tokens:check`, `npm run report:roles:check` all green before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `src/placement/{classify,store,copy}.test.ts` and a copy-lint scope test.
- [ ] `src/interactions/pitch-size/{model,schema}.test.ts`, `loop-steps` model test, `app-replica` props test.
- [ ] `schemas/{placement,role-cards,activities,goals}.schema.json` plus Zod mirrors and parity tests.
- [ ] Validator rules and invalid fixtures for `placement-*`, `role-cards-*`, `activities-*`.
- [ ] `tests/oracles/{pitch-size,loop-steps,app-replica}.ts` registered in `tests/oracles/index.ts`.
- [ ] `tests/walker/layers.spec.ts` and walker profiles (`placement-half-done.json`, `placement-known.json`, `after-tour.json`) built through the real import dialog.
- [ ] `select.ts` / `walkedLessons` change with tests; `reference` and `review` fields in both schemas.
- [ ] Framework install: none.

## Security Domain

### Applicable ASVS Categories (level 1)

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No accounts |
| V3 Session Management | no | No sessions |
| V4 Access Control | no (no new endpoint) | Existing loopback checks on the feedback endpoint unchanged |
| V5 Input Validation | yes | Zod strict schemas for `placement`, `goals`, placement attempts, role cards; max lengths (280 characters for "why", 60 for "when or where"); closed enums for action and role ids; import path already validates every row |
| V6 Cryptography | no | None |
| V8 Data Protection | yes | Goals text and placement answers stay local; exports downloaded by the learner only; PFSA answer holds course names only; repo holds synthetic walker profiles only |
| V12 Files | yes | Import size and type caps unchanged; new keys must pass the same strict row schemas |
| V14 Configuration | yes | CSP unchanged; no new external request; no new inline script |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Hostile import file with a forged `placement` row (huge map, unknown concept ids, prototype keys) | Tampering, DoS | Strict Zod, `Record` key regex (`kebabId`), row caps; unknown concept ids ignored at read time, never rendered raw |
| Stored XSS through "Why this matters to me", "When or where" | Tampering | React text rendering only; no `dangerouslySetInnerHTML`; length caps |
| Personal data in a public repo | Information disclosure | Goals and placement answers never leave IndexedDB; walker profiles synthetic; no learner name in content, ADRs or the playbook |
| Role-card or placement source links | Tampering | Links only through the existing URL allow-list (`isAllowedUrl`) with `rel="noopener noreferrer"` |
| Copied third-party text (PFSA, IFAB, PL Handbook) | Legal | Paraphrase, credit, link; excerpt hashes in verification records; PFSA course names only |
| Prompt injection through fetched pages during verification | Tampering | Verifier treats fetched content as data, stores hash plus paraphrase of at most 25 words (existing rule) |
| Fixture or draft leaking into study/Vercel builds | Elevation | Existing bundle guard and `selection.test.ts`; the `reference` clause applies only to the fixtures build; extend the test |

## Sources

### Primary (HIGH confidence)
- Repo files opened this session: `07-CONTEXT.md`, `07-UI-SPEC.md` (lines 1-423), `06-RESEARCH.md`, `CLAUDE.md`, `STATE.md`; `src/schemas/lesson.ts`; `src/progress/{schema,settings,answers,homeSnapshot,copy-lint.test}.ts`; `src/content/{nextAction,homeAction,lockIn,order,lessons}.ts`; `src/content/runtime/{resume,LessonFrame,LessonComplete}.tsx`; `src/content/mdx/{Num,Rule,Stat,claimContext}.tsx`; `src/interactions/{registry,schemas,types}.ts`; `src/pitch/{Pitch.tsx,view.ts,geometry.ts,glyphs/answerRegistry.ts}`; `src/routes.ts`; `src/routes/tracks/TrackPage.tsx`; `src/routes/review/ReviewCard.tsx`; `scripts/lib/content/{discover,curriculum,select,vite-plugin,context}.ts` and `rules/{structure,lock-in,template,ids,words,shippable,claims,numbers,glossary,interactions,loop,prereq,index}.ts`; `scripts/content/verify-lesson.ts`; `tests/walker/{manifest,passes,lesson-runtime.spec,feedback-dir}.ts`; `tests/oracles/{index,drag-player}.ts`; `playwright.walker.config.ts`; `tests/walker/perf-budget.json`; `content/{glossary,whats-new,frozen.lock,lesson-manifest}.json`; `content/_fixtures/fx-a-goal-in-ten-actions/*`; `public/data/catalog.json` and the Wyscout scene; `research/{concept-map,curriculum-config,roles,competencies,SOURCE_REGISTRY}.json`; `research/{pitch-geometry,learning-science-adhd,role-definitions}/findings.md`; ADR 0013 and 0014; `docs/reports/role-coverage.json`.
- NN/g, Kendrick 2020: https://www.nngroup.com/articles/mobile-tutorials/ (fetched, numbers above).
- PFSA course list: https://thepfsa.co.uk/football-scouting-courses/ (fetched; no page date).
- Moodle certainty-based marking: https://docs.moodle.org/404/en/Using_certainty-based_marking (fetched).
- Local Node classification model (scratchpad, not committed).

### Secondary (MEDIUM confidence, abstract or search-summary level)
- St. Hilaire, K. J., Chan, J. C. K. and Ahn, D. (2024). Guessing as a learning intervention: a meta-analytic review of the prequestion effect. Psychonomic Bulletin & Review 31:411-441. https://doi.org/10.3758/s13423-023-02353-8
- Butterfield, B. and Metcalfe, J. (2001). Errors committed with high confidence are hypercorrected. JEP: Learning, Memory, and Cognition 27(6):1491-1494. doi 10.1037/0278-7393.27.6.1491
- Metcalfe, J. (2017). Learning from errors. Annual Review of Psychology 68:465-489. https://doi.org/10.1146/annurev-psych-010416-044022
- Butler, A. C., Karpicke, J. D. and Roediger, H. L. (2008). Correcting a metacognitive error: feedback increases retention of low-confidence correct responses. JEP: LMC 34(4):918-928.
- Rodriguez, M. C. (2005). Three options are optimal for multiple-choice items. Educational Measurement: Issues and Practice 24(2):3-13.
- Budescu, D. and Bar-Hillel, M. (1993). To guess or not to guess. Journal of Educational Measurement 30(4):277-291.
- Kalyuga, S. and Sweller, J. (2004). Measuring knowledge to optimize cognitive load factors during instruction. Journal of Educational Psychology 96:558-568. Kalyuga, S. (2007), Expertise reversal effect and its implications, Educational Psychology Review, https://doi.org/10.1007/s10648-007-9054-3
- Gardner-Medwin, A. R. and Gahan, M. (2003). Formative and summative confidence-based assessment. Proc. 7th Computer-Aided Assessment Conference, Loughborough, pp. 147-155.
- Registry ids (read this session): `src-richland-pretesting-2009`, `src-dunlosky-learning-techniques-2013`, `src-cepeda-distributed-practice-2006`, `src-knouse-adhd-self-testing-2011`, `src-minear-adhd-retrieval-2023`, `src-gollwitzer-implementation-intentions-2006`, `src-gawrilow-adhd-if-then-2011`, `src-deci-extrinsic-rewards-1999`, `src-ifab-laws-2026-27`, `src-pl-handbook-2026-27`.

### Tertiary (LOW confidence)
- Butler, Fazio and Marsh (2011) on the persistence of hypercorrection, Metcalfe and Finn (2012), Gardner-Medwin and Curtin (2006) abstracts, Bayesian knowledge tracing parameter counts: search summaries only; verify before any learner-facing claim.
- Corbett and Anderson (1995) as the origin of BKT: from training knowledge, not checked.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, no new dependency; versions read from `package.json` and the lockfile era of Phase 6.
- Architecture and gaps (Pitfalls 1-12): HIGH, each one traced to a file and line this session.
- Placement pedagogy: MEDIUM. Primary literature exists for each component; no study tests the combination, nobody sampled adults with ADHD on placement, and the classification table rests on assumed response parameters.
- Pitfalls: HIGH for the code mismatches, MEDIUM for retest contamination and the size of the shell headroom.

**Research date:** 2026-11-29
**Valid until:** 2026-12-29 (code seams are stable; re-read `select.ts`, `shippable.ts` and `schema.ts` if Phase 8 merges first).
