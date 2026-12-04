# Phase 12: Screens and motion - Context

**Gathered:** 2026-12-04 (unattended run; decisions taken by Claude under learner delegation)
**Status:** Executed (plan 12-01)

<domain>
## Phase boundary

Redraw the real home, the tracks map and the lesson shell in the Chalk Section direction (ADR 0032), and add a motion layer on the token durations. Requirements UI-01 to UI-05 (`docs/coverage/requirements.json`). Phone and touch polish (portrait pitch, thumb zone, safe areas) is Phase 13. Visual baselines are generated in CI by the orchestrator, never locally (UI-05).

Binding: `docs/REBRAND.md`, `docs/BRAND.md`, `docs/DESIGN.md`, `docs/STYLE.md`, ADR 0032 and `.claude/CLAUDE.md` "Design rules (binding)".
</domain>

<decisions>
## Decisions (with evidence)

**D-01. Floors are the brief's seven parts A to G, not the six Phase 10 zones.**
UI-02 says "grouped into the brief's seven parts". `src/content/tracks.ts` `partForNumber` already maps tracks 0 to 28 to A to G (brief section 7). The 18 beyond-brief tracks (ADR 0029) have no part; each joins the floor of the brief track it is "studied after" in ADR 0029's table (T29 after T03 goes to A, T40 after T19 to D, and so on), so all 47 tracks have a floor. The floor names are the brief's own (brief §7, ledger row MP-7-00-R1): A Foundations, B Tactics and coaching, C Analysis and communication, D Data and AI, E Recruitment and money, F Club leadership, G Capstone, in `scripts/design/building.ts` `PART_NAMES`. (A first cut used invented names; the coverage check surfaced the brief row and they were replaced.) The Phase 10 zones (`src/routes/dev-directions/rebrand/data.ts`) stay as the dev reference only.

**D-02. A small generated module, not atoms.json, ships the floor plan.**
`docs/coverage/atoms.json` is 905 KB. `scripts/design/build-building.ts` writes `src/routes/home/building.generated.ts` (47 tracks with title, chapters, minutes and micro-lesson count; 5.2 KB raw) with `npm run building`; `npm run building:check` and a Vitest test fail on drift. It is imported only by the lazy home and tracks routes, never the entry chunk. A first version shipped all 1,180 slugs (11.2 KB gzip) and the walker perf test measured `/` at 227.8 KB and `/tracks` at 226.8 KB, over the 220 KB budget; counts only bring the building chunk to 2.0 KB gzip (entry `index-*.js` stays 170.4 KB).

**D-03. Squares are counts drawn as marks.** Per track, finished lessons (`finishedIds` / `finishedSet`) fill the first squares, this build's other lessons (`studyLessons(lessons)`, matched by the track number in `lesson.track`) the next ones, the rest are "to come" (DESIGN.md §7, a count drawn as marks). The next lesson is the first square after the finished ones. A lesson id is its micro-lesson slug (checked for all 10), so exact positions are possible later if the slugs ship in a lazy chunk; counts were chosen for the budget (D-02).

**D-04. The one orange is the next lesson.** On home, the window of the track that the one primary action opens (`homeAction` resume or next); on tracks, the square of `nextLesson(...)`. The primary button stays chalk (DESIGN.md §3.1 reserved list), so there is exactly one orange per view. On the lesson shell nothing new is orange (the ball keeps it).

**D-05. Building: two drawings chosen by CSS, never measured.** The 2:1 isometric from 768 px and an elevation below it (STYLE.md §2, §6), both SVG with fixed viewBoxes and `hidden`/`md:block`. No ResizeObserver and no width-dependent height, so no layout shift on first paint (CLS budget 0.1). Labels are HTML beside the line art, never SVG text over strokes: the walker's axe pass fails on any colour-contrast node axe cannot decide, and it could not decide SVG text drawn over polygons (bgOverlap). The phone elevation is HTML boxes for the same reason.

**D-06. Tracks map is HTML, not SVG.** Floors are list items holding a section with an h3, rooms are list items, shipped tracks are real links with in-app navigation and sr-only progress words. Keyboard and screen readers read it in study order (A first). From 1024 px the floors stack as a building (`flex-col-reverse`, A at the ground, hatched cut earth under it); below that A comes first, the learner's own floor first (REBRAND.md §5 Section defect).

**D-07. The map replaces the "Coming next" list.** A coming track is a room with no link and the words "Coming later." The "Ready to study" rows and the fixtures group stay (the words beside the drawing, STYLE.md §1 step 8). The unit tests for "Coming next" were rewritten to assert the same promise on the map (no link, not focusable); nothing was loosened.

**D-08. Home walker oracle narrowed for a design reason only.** `tests/walker/home.spec.ts` "welcome back after a week" asserted that `main` text holds no "8" (no count of days away). The building and the finished count print curriculum counts ("1 180 micro-lessons", "C · 3 TRACKS · 89"). The check now reads the words outside `[data-figure]`, and adds a new check that no figure text says "day" or "days"; the banned-words check still covers all of main.

**D-09. Lesson shell: a title block, not a new rail.** `ScreenMarks` under the title: the chapter coordinate (T01 · PART A), one square per screen (filled passed, heavy outline here, worn dot to come) and the screen number as a Geist Pixel numeral. It is `aria-hidden` and a `[data-title-block]` (mono capitals as drawing annotation, ADR 0032 Phase 11 amendment); the context line and the screen announcer carry the words. The existing step rail and "Screen n of m" stay, so every walker oracle is untouched.

**D-10. Motion: CSS on tokens, no new library code for the first cut.** `.draw-on` (pathLength 1, dash offset 1 to 0 over `--duration-draw`, staggered in `--duration-press` steps) and `.flow-once` (the climbed stairs' dashes travel once over `--duration-scene`, then rest) in `src/index.css`. No loop, no bounce, no reveal on scroll. Reduced motion: `animation: none` and no dash array, so the end state shows at once.

**D-12. Walker on port 4176, not 4178.** The run was asked on a private port 4178. `src/progress/walker-hooks.ts` `WALKER_PORTS` enables profile seeding only on 4174, 4175 and 4176, so a 4178 run failed 93 seeded tests for that reason alone (profiles never loaded). The private config (`reuseExistingServer: false`, strict port) was moved to 4176 after checking 4174 to 4178 were all free; it is deleted after the run.

**D-11. Not done in this phase (gaps, see 12-01-SUMMARY).** The `motion` library itself (ledger row MP-10-05): after this phase `/` loads 218.7 KB gzip and `/tracks` 217.6 KB of the 220 KB shell budget, so `motion/react` cannot join the home or tracks routes without a budget decision first. Scroll-scrubbed draw-on with `motion` `useScroll`, the chapter tint shift, distinct player-run, ball-path and pressing motion, the "29 tracks" context line versus 47 rooms, and the UI-05 CI baselines. UI-04 and UI-05 stay open.
</decisions>

<canonical_refs>
## Canonical references

- `docs/REBRAND.md` §1 (findings 2, 3, 8), §3 (success test), §5 (Section defects)
- `docs/DESIGN.md` §3.1 (follow the orange), §3.6 (motion tokens)
- `docs/STYLE.md` §1 to §7
- `docs/decisions/0032-section-direction.md` (borrow list, Phase 11 amendment), `0029-beyond-brief-tracks.md`
- Reference screens: `src/routes/dev-directions/rebrand/section.tsx`
</canonical_refs>
