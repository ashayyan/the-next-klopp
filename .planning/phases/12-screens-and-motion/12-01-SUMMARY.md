---
phase: 12-screens-and-motion
plan: "01"
status: complete
completed: 2026-12-04
subsystem: design
tags: [rebrand, section, home, tracks-map, lesson-shell, motion]
requirements: [UI-01, UI-02, UI-03]
requirements_open: [UI-04, UI-05]
requires: [ADR 0032 Section pick, Phase 11 tokens and primitives]
provides: [club building on home, Section B-B tracks map, lesson title block, figure draw-on motion classes, building floor-plan generator]
affects: [Phase 13 phone and touch, @visual baselines for /, /tracks and every lesson]
tech-stack:
  added: []
  patterns:
    - "build-time generated module for curriculum shape (npm run building, building:check) instead of bundling atoms.json"
    - "progress drawn as counts of marks: finished first, then this build's lessons, then to come"
    - "figure labels in HTML beside SVG line art so axe can decide their contrast"
key-files:
  created:
    - scripts/design/building.ts
    - scripts/design/build-building.ts
    - scripts/design/building.test.ts
    - src/routes/home/building.generated.ts
    - src/routes/home/building.ts
    - src/routes/home/building.test.ts
    - src/routes/home/ClubBuilding.tsx
    - src/routes/tracks/SectionMap.tsx
    - src/content/runtime/ScreenMarks.tsx
    - src/content/runtime/ScreenMarks.test.tsx
  modified:
    - src/routes/home.tsx
    - src/routes/tracks/TracksPage.tsx
    - src/routes/tracks/tracks.test.tsx
    - src/content/runtime/LessonFrame.tsx
    - src/index.css
    - tests/walker/home.spec.ts
    - biome.json
    - package.json
    - docs/coverage/requirements.json
    - docs/coverage/ownership.json
    - content/whats-new.json
decisions:
  - "Floors are the brief's seven parts with the brief's names; beyond-brief tracks join their ADR 0029 anchor's part"
  - "The floor plan ships as per-track counts (2.0 KB gzip), not 1,180 slugs (11.2 KB), to stay under the 220 KB shell budget"
  - "The tracks map replaces the Coming next list; Ready to study rows stay as the words"
  - "Walker profile seeding only runs on ports 4174-4176, so the private walker ran on 4176"
  - "UI-04 stays open: the motion library cannot join home or tracks without a shell-budget decision"
metrics:
  duration: 55m
  tasks: 5
plan_head_before: f1ca778
plan_head_after: a1578ff
actuals:
  tokens: 21000
  tasks: 5
  commits: 5
---

# Phase 12 Plan 01: Screens and motion Summary

Home is now the club as a building you climb (seven floors, the brief's parts A to G, a window per track, the next lesson's window the one orange), Tracks is the building cut open (Section B–B, a room per track, a square per micro-lesson), and every lesson carries a drawn title block (chapter coordinate, a square per screen, the screen as a pixel numeral). All on real progress; the shell stays under budget and all 439 walker tests pass.

## What was built

| Req | Status | What |
|-----|--------|------|
| UI-01 | complete | `ClubBuilding`: 2:1 isometric from 768 px, HTML elevation below; windows fill from the sill with finished lessons; the one primary action unchanged; finished count as a Geist Pixel numeral |
| UI-02 | complete | `SectionMap`: all 47 tracks on seven floors (brief parts, brief names), one square per micro-lesson (filled finished, outline in this build, worn dot to come), legend row, links for tracks with lessons, sr-only progress words, A first on phone and at the ground from 1024 px |
| UI-03 | complete | `ScreenMarks` in `LessonFrame`: `T01 · PART A`, one square per screen, `01 / 11` as a pixel numeral; never orange; aria-hidden beside the announcer |
| UI-04 | open (partial) | `.draw-on` and `.flow-once` on duration tokens, reduced motion draws the end state. Not done: the `motion` library on these screens, scroll-scrubbed draw-on, chapter tint, distinct run / ball / press motion |
| UI-05 | open | CI-generated baselines are the orchestrator's job (not generated locally) |

## Design sections followed

DESIGN.md §3.1 (follow the orange; primary button chalk), §3.6 (duration and easing tokens), §7 (counts as marks). STYLE.md §1 (figure order, text equivalent), §2 (2:1 isometric only for the building, elevation on phone, section with hatched cut earth), §3 (pixel cell squares, stroke bands), §4 (one orange, done vs to come by fill and shape), §5 (draw along own length, no loops, reduced motion end state), §6 (redraw not shrink, 44 px links), §7 (mono coordinates, pixel numerals). REBRAND.md §1 findings 2, 3 and 8 and the §5 Section defects (one orange, learner's floor first on phone, visible done marks). ADR 0032 borrow list (one square per micro-lesson, legend row, big pixel numbers).

## Gates (pasted)

```
npx tsc --noEmit                         -> no output (pass)
npx vitest run                           -> Test Files 2 failed | 255 passed; Tests 2 failed | 4299 passed | 11 skipped
  - tracks.test "draws the other tracks as rooms" (real: map adds a second t00 link) -> fixed in a1578ff, file 58 passed
  - verify-content.test "refuses any other source set to no" (5646 ms load flake) -> passes alone
  rerun src/routes scripts/design scripts/coverage -> Tests 639 passed (639)
npm run tokens:check                     -> tokens ok: 4 file(s)
npm run palette                          -> PASS (every set, dark and light)
node scripts/validate-content.ts         -> validate-content: 13 lessons checked, no problems.
npm run building:check                   -> building.generated.ts is up to date
npm run build:vercel                     -> bundle ok: 184 files (entry index-*.js 170.37 KB gzip)
walker, private config port 4176, reuseExistingServer false
                                         -> 439 passed (13.8m)
  shell /: LCP 236 ms, long tasks 106 ms, CLS 0.000, JS 218.7 KB gzip
  shell /tracks: LCP 236 ms, long tasks 0 ms, CLS 0.008, JS 217.6 KB gzip
npm run coverage:write                   -> coverage: ok; roadmap and requirements blocks written
node scripts/coverage/check.ts --level ship
                                         -> coverage: FAIL MP-10-05 (phase 12) is planned; 1 failure(s)
                                            (MP-10-05 "a motion library" belongs to UI-04, left open on purpose)
review:screens / /tracks /learn/pitch-dimensions at 375/768/1440 dark -> PASS (0 fail; warns: banned-eyebrow, taste-copy)
```

Biome: the pre-commit hook ran `biome check --write` on every commit and passed (in this worktree path it does run).

## Deviations from Plan

### Auto-fixed issues

1. **[Rule 1 - Bug] Shell budget broken by the first floor plan.** The walker perf test measured `/` 227.8 KB and `/tracks` 226.8 KB gzip (budget 220): the generated module carried 1,180 slugs (11.2 KB). Fix: counts only (2.0 KB); squares are counts drawn as marks. Commit 1868004.
2. **[Rule 1 - Bug] Axe could not decide contrast of SVG text over strokes** (incomplete `color-contrast`, bgOverlap), which the walker treats as a failure. Fix: building labels are HTML beside the line art; the phone elevation is HTML. Commit 1868004.
3. **[Rule 1 - Bug] Invented floor names.** The coverage check showed the brief names its parts (MP-7-00-R1). Fix: brief names. Commit a1578ff.
4. **[Rule 3 - Blocking] Walker on port 4178 cannot seed profiles** (`WALKER_PORTS` is 4174 to 4176): 93 seeded tests failed for that reason only. Ran the private config on 4176 (all of 4174 to 4178 were free) and deleted it after.

### Oracle changes (design reasons only)

- `tests/walker/home.spec.ts` welcome-back: the "no 8" check reads words outside `[data-figure]`; a new check holds figure text to no "day"/"days". The banned-words check still covers all of main.
- `src/routes/tracks/tracks.test.tsx`: "Coming next" list tests now assert the same promise on the map (no link, not focusable, 47 rooms, links only to the ready track).

## Gaps (left for later)

- UI-04: `motion` (`motion/react`) is not yet on these screens; adding it to `/` or `/tracks` needs a budget decision (1.3 and 2.4 KB of headroom left). Scroll-scrubbed draw-on, chapter tint shift, distinct player-run, ball-path and pressing motion not built.
- UI-05: CI `@visual` baselines for `/`, `/tracks` and lessons (orchestrator, `update-snapshots` workflow on Linux).
- Tracks context line still says "29 tracks" (curriculum tracks) above a map of 47 rooms; reword with its unit test.
- Squares are counts, not exact positions; exact per-lesson squares would need the slugs in a lazily loaded chunk.
- Lesson shell: the step rail and top bar were re-skinned in Phase 11 and not rebuilt here; the title block is the Phase 12 addition.
- The upright pitch before text on phone (borrow list) is Phase 13 work.

## Known Stubs

None.

## Threat Flags

None: no new network endpoint, auth path or storage write. Progress is read-only and only compared against static ids.

## Self-Check: PASSED

All created files exist; commits f5936ef, 0a75f07, 0b48212, 1868004 and a1578ff are on the branch.
