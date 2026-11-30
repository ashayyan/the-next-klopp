# Phase 7: Golden Lesson & Track 0 - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 07-golden-lesson-track-0
**Mode:** `--auto` (learner standing instruction: pick every recommended option, close every grey area, research first)
**Areas discussed:** Golden lesson topic, Tracer vs golden, Tracer proof, Golden gates and template record, App tour form, Learning loop lesson, Placement structure, Confidence and "Not sure yet", Feedback timing, Classification and map, Placement storage, PFSA question, Goals page, Role Map scope, Track 0 navigation

[--auto] Selected all gray areas. No todos matched Phase 7 (`todo.match-phase 7` returned 0).

---

## Golden lesson topic

| Option | Description | Selected |
|--------|-------------|----------|
| `pitch-dimensions` | First visual Track 1 concept; Law 1 + PL Rule K.17 with effective dates; Pitch Standard; no prerequisites | ✓ |
| `first-laws-and-passing-game` | First in curriculum order, but history with little to touch | |
| `offside-position` | Classic, but Phase 8 owns the interactive offside demo (T1-01) | |
| A Track 0 lesson | Meta content; would not exercise data, scene or regulation gates | |

**Choice:** `pitch-dimensions` (recommended). Data artifact: the already published Wyscout CC-BY scene, because no python/pipeline run is allowed.

## Tracer vs golden

| Option | Description | Selected |
|--------|-------------|----------|
| Same lesson, thin then polished | Tracer is the golden lesson's draft; no throwaway work | ✓ |
| Separate tracer fixture | Extra lesson that never ships | |

## Tracer proof

| Option | Description | Selected |
|--------|-------------|----------|
| Generic layers spec on `reference: true` lessons | One spec asserts all 10 layers inside the walker job | ✓ |
| Per-lesson test file | Breaks the "no per-lesson test code" rule (05-CONTEXT) | |
| New required CI check | Would change ADR 0007's six checks | |

## Golden gates and template record

| Option | Description | Selected |
|--------|-------------|----------|
| ADR 0015 + `docs/lesson-playbook.md` | Decision plus a reusable authoring checklist | ✓ |
| ADR only | Records the choice but not how to copy it | |
| DESIGN.md §8 addition only | Mixes design rules with authoring steps | |

Verifier on Opus because the lesson has regulation claims (05-CONTEXT rule). Learner playthrough recorded as a UAT item, not a blocker.

## App tour form

| Option | Description | Selected |
|--------|-------------|----------|
| Short Track 0 lesson on component replicas | Learn by doing in a safe copy; passes walker and gates | ✓ |
| Coach-mark overlay on the live UI | Often skipped; NN/g test of 70 users found no task benefit from tutorials (https://www.nngroup.com/articles/mobile-tutorials/) | |
| Static slides | Passive; against show-touch-practise | |

Tour quiz items get additive `review: false` so app mechanics never enter FSRS.

## Learning loop lesson

| Option | Description | Selected |
|--------|-------------|----------|
| Inkworks loop diagram, driver = stage index, thumbnails from the golden lesson | Visual, steppable, honest phases | ✓ |
| Static infographic on the tour | Not touchable | |

## Placement structure

| Option | Description | Selected |
|--------|-------------|----------|
| 4 chunks x 6 items, about 3 min each, any order | Matches roadmap "3-4 chunks"; short enough for low-energy days | ✓ |
| 3 chunks x 8 items | Longer chunks | |
| Adaptive item selection | More engineering; deferred | |

Tests basics on purpose: PFSA baseline corrected to Introduction + Level 1, rusty (PROJECT.md, brief §16).

## Confidence and "Not sure yet"

| Option | Description | Selected |
|--------|-------------|----------|
| Two-level confidence ("I'm sure" / "Half guessing") after the answer; "Not sure yet" as an answer that skips it | One decision per tap; no penalty | ✓ |
| Gardner-Medwin three-level CBM | Validated for exams, but adds a decision and implies marking (https://docs.moodle.org/404/en/Using_certainty-based_marking) | |
| No confidence | Cannot separate known from lucky guesses | |

Single-response items only, because certainty marking is only valid for single-response items (Moodle CBM guidance).

## Feedback timing

| Option | Description | Selected |
|--------|-------------|----------|
| Immediate per-item reveal | Pretesting benefits rely on corrective feedback (prequestion meta-analysis, g = 0.54 specific effect, https://doi.org/10.3758/s13423-023-02353-8); high-confidence errors hypercorrect after feedback (Butterfield and Metcalfe 2001, JEP:LMC 27(6)); quick feedback suits ADHD delay discounting (Phase 6 evidence) | ✓ |
| Reveal at chunk end | Weaker link between answer and correction | |
| No feedback | Lose the pretesting benefit | |

## Classification and map

| Option | Description | Selected |
|--------|-------------|----------|
| Known / shaky / new / not checked per concept, confident-wrong = shaky (misconception), provisional and overridable | Honest, no score | ✓ |
| Confident-wrong = new | Loses the misconception signal | |
| Percent per track | Violates "no score" | |

Effect: "Skip to the quick check" on lessons whose concepts are all known; never hides lessons; no FSRS cards from placement.

## Placement storage

| Option | Description | Selected |
|--------|-------------|----------|
| `attempts` kind `placement` + `settings` rows `placement`, `goals` | Additive, no Dexie version bump | ✓ |
| New Dexie tables in `version(2)` | Needs migration and export v2 for little gain | |

## PFSA question

| Option | Description | Selected |
|--------|-------------|----------|
| One card the first time the map appears; multi-select from public PFSA course names, None, Not sure, Skip; editable on goals | Asked once, after the learner has seen value | ✓ |
| At the placement intro | Front-loads a question before any value | |
| Free-text question | Harder to use later | |

Course names from PFSA public pages only (https://thepfsa.co.uk/football-scouting-courses/); no paid material. Phase 7 effect is a note on the map; PFSA-based skipping deferred.

## Goals page

| Option | Description | Selected |
|--------|-------------|----------|
| Target role(s) + why + optional if-then plan + PFSA answer; no deadlines or targets | Implementation intentions meta-analysis (Gollwitzer and Sheeran 2006); no guilt numbers (D-40) | ✓ |
| Weekly lesson targets | Creates missable numbers | |
| Role only | Thinner than the concept summary asks | |

## Role Map scope

| Option | Description | Selected |
|--------|-------------|----------|
| Org chart of all 15 roles; full cards for the 8 senior roles, compact cards for 7 supporting roles; "Not stated in public job ads" where sources are silent | Meets T0-04 and brief §7.1 card fields honestly | ✓ |
| Only the 8 senior roles | Loses supporting-role context | |
| Full role pathways now | Scope creep; later phases | |

## Track 0 navigation

| Option | Description | Selected |
|--------|-------------|----------|
| 2 lessons + 3 activity pages listed in curriculum order; one-time "Find your starting point" home action after the tour | Keeps one primary action; badge counts lessons only | ✓ |
| Placement as a forced first step | Pressure on first visit | |

## Claude's Discretion

- Copy wording within DESIGN.md voice; the 24 placement items and their concept tags; org-chart layout and 375 px form; chapter id for `pitch-dimensions`.

## Deferred Ideas

- Full role pathways (week in life, KPIs, outputs, readiness meter, exam, portfolio, career entry).
- Role-group micro-lessons.
- Adaptive placement.
- PFSA-based skipping in later tracks; PFSA notes/certificates import.
- Weekly weak-spot review from "shaky" concepts.
- New pipeline artifact of PL pitch sizes.
- 3D views.

## Research note

K-Dense skills were applied as method (literature scan and hypothesis framing): working hypothesis for the placement design is that per-item corrective feedback plus confidence tagging yields a more accurate known/shaky/new map than correctness alone, testable later by comparing placement states with first-review FSRS outcomes in the `attempts` log. Evidence quality is mixed: most studies did not sample ADHD learners, and the NN/g tutorial study tested skipping, not interactive versus passive tours.
