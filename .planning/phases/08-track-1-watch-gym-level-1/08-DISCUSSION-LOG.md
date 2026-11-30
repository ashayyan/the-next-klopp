# Phase 8: Track 1 & Watch Gym Level 1 - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-30
**Phase:** 8-Track 1 & Watch Gym Level 1
**Mode:** `--auto` (learner standing instruction: pick the recommended option for every gray area, close every gray area with the best answer)
**Areas discussed:** Track 1 chapters, Lesson grouping, Laws edition and offside demo, Pitch markings, Positions examples, Tactics Board v1, Tactics timeline, Chapter-end block, Watch Gym data model, Clip supply, Local files, Player and pitch panel, Low-energy clip, PFSA question, Milestone 1 close-out

[--auto] Selected all gray areas. No todos matched (todo.match-phase 8: 0). No SPEC.md. No discuss:pre or discuss:post hooks.

---

## Track 1 chapters

| Option | Description | Selected |
|--------|-------------|----------|
| Six topic chapters in a validated `chapters.json`, shown as sections on the part page | Keeps spec `chapter` = part (frozen); adds brief's chapters additively | ✓ |
| One chapter = the whole of Part A | Matches the spec field, but "every chapter ends with a mission" would happen once | |
| Change the spec `chapter` field to topic ids | Breaks frozen spec v1 and the shipped golden lesson | |

**Choice:** [auto] six chapters (D-01, D-02). Notes: brief §7 says each track holds chapters of micro-lessons; ADR 0011 froze `chapter` as part id, so the grouping is a new additive file plus ADR 0022.

## Lesson grouping

| Option | Description | Selected |
|--------|-------------|----------|
| 1-3 linked concepts per lesson, about 20 lessons, every concept covered once | Fits 5-12 minute micro-lessons; thin law concepts grouped | ✓ |
| One lesson per concept (31 lessons) | Many 3-minute lessons below the playbook's duration rule | |
| Ship only the concepts named in T1-01..05 | Leaves Track 1 incomplete for Milestone 1 | |

**Choice:** [auto] grouping in D-03, rolling release by chapter (D-04).

## Laws edition and offside demo

| Option | Description | Selected |
|--------|-------------|----------|
| Pin IFAB 2026/27 (effective 1 July 2026) from the registry; `offside-line` interaction with pure verdict model; offence as its own lesson; daylight as contested trial | Web search 2026-11-30 confirmed edition and date; offside work in 2026/27 is trials only | ✓ |
| Include the daylight rule in the demo | Not the Law; would teach a trial as fact | |

**Choice:** [auto] D-07..D-10.

## Pitch markings

| Option | Description | Selected |
|--------|-------------|----------|
| `pitch-explorer` tap-a-marking interaction, measurements from pipeline landmarks | No retyped numbers; one driver = selected marking | ✓ |
| Static labelled diagram | Not interactive enough for the Lesson Loop touch stage | |

**Choice:** [auto] D-11.

## Positions examples

| Option | Description | Selected |
|--------|-------------|----------|
| PL examples pinned to a named season and sourced | Squads change; nothing claims to be current | ✓ |
| "Current" player examples | Go stale without warning | |

**Choice:** [auto] D-12, D-13.

## Tactics Board v1

| Option | Description | Selected |
|--------|-------------|----------|
| One component, lesson interaction + `/board` page; morph driver `m` 0-1; formation library as content; saves as `board` Scenes in a `settings` row | No new Dexie table; Scene kind `board` exists | ✓ |
| New Dexie table for boards | Needs a migration; DB_VERSION is one-way | |
| Include run and lane drawing | Not in T1-04; deferred | |

**Choice:** [auto] D-14..D-17.

## Tactics timeline

| Option | Description | Selected |
|--------|-------------|----------|
| `tactics-timeline` interaction, driver = year, reuses morph engine, data file with sources and `contested` entries, plus `/timeline` activity | From research visual ideas; honest phases from dated events | ✓ |
| Static illustrated timeline | Not scrubbable (T1-05 asks to scrub) | |

**Choice:** [auto] D-18..D-20.

## Chapter-end block

| Option | Description | Selected |
|--------|-------------|----------|
| A chapter-end page per chapter: mission clip, write task into `notes` (say-aloud option, no recording), scout prompt with sourced model answer | No change to lesson spec or loop order | ✓ |
| Append the three parts to each chapter's last lesson | Breaks the Lesson Loop stage order (connect is last) | |

**Choice:** [auto] D-21..D-23.

## Watch Gym data model

| Option | Description | Selected |
|--------|-------------|----------|
| One schema for all levels; Level 1 limits as validator rules; four fixture missions for Levels 2-5 | Proves WG-04 with no schema change | ✓ |
| Level 1-only schema now, extend later | Would need a schema change for Level 2 | |

**Choice:** [auto] D-24..D-26.

## Clip supply

| Option | Description | Selected |
|--------|-------------|----------|
| ADR 0008 unchanged; new `wyscout-clips` recipe written by executors, tested in CI, run once by the learner; ship first on windows of the published scene | Agents never run python; Wyscout CC BY may ship | ✓ |
| TypeScript re-implementation of the scene recipe | Second scene pipeline beside the Python one | |
| Authored scenes as clips | Not open-data reconstructions; ADR 0008 forbids clips without a reconstruction | |

**Choice:** [auto] D-27..D-29. Notes: web search 2026-11-30 found no new open PL tracking release.

## Local files

| Option | Description | Selected |
|--------|-------------|----------|
| File picker per session, nothing stored, fallback reconstruction when none | Simple, works in study and Vercel builds | ✓ |
| `LOCAL_MEDIA_DIR` preview middleware | Extra server code; deferred | |
| Persisted file handles | Chromium-only, permission re-grant each session; deferred | |

**Choice:** [auto] D-30.

## Player and pitch panel

| Option | Description | Selected |
|--------|-------------|----------|
| Question before play, panel beside (stacked at 375), four answer kinds reusing tap-pitch/quiz-choice, calm reveal with answer glyphs | Pretest evidence in ADR 0008; reuses Phase 6 pieces | ✓ |
| Question after the clip | Loses the pretest effect | |

**Choice:** [auto] D-31..D-35.

## Low-energy clip

| Option | Description | Selected |
|--------|-------------|----------|
| Clip slots into the D-36 picker after due reviews; "One clip, about 2 min" on `/watch-gym` | Brief: low energy = one clip, one question, or a few reviews | ✓ |
| Clip before due reviews | Would push reviews aside | |

**Choice:** [auto] D-36.

## PFSA question

| Option | Description | Selected |
|--------|-------------|----------|
| Learner-gated human checkpoint, non-blocking; hidden until the learner confirms and a fresh Opus verifier records `--manual-check src-pfsa-course-list` | ADR 0017/0020; agents never fetch the page | ✓ |

**Choice:** [auto] D-37.

## Milestone 1 close-out

| Option | Description | Selected |
|--------|-------------|----------|
| All gates on every shipped M1 lesson and mission, role report, What's new milestone entry | Success criterion 5 | ✓ |

**Choice:** [auto] D-38..D-40.

## Claude's Discretion

- Lesson titles, step plans and wording; final concept grouping inside chapters; which Wyscout moments become clips; morph slot matching and formation coordinates; 375 px layouts.

## Deferred Ideas

- Watch Gym Levels 2-5 content and player features; fun layer and eye-improving graph; Level 2+ watching lessons; non-PL and local-only clips; media-dir middleware and persisted handles; YouTube embed beside a panel; run and lane drawing and Phase Animator; audio recording; chapter mastery checks and weekly review; FSRS cards from Watch Gym; 3D.
