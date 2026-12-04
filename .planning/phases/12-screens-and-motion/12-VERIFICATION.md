---
phase: 12-screens-and-motion
verified: 2026-12-04
status: partial
score: 3/5 requirements complete
---

# Phase 12: Screens and motion - Verification

## Requirements

| Req | Text | Verdict | Evidence |
|-----|------|---------|----------|
| UI-01 | Home is drawn as a pitch-style drawing with one obvious next action | PASS | `src/routes/home.tsx`, `src/routes/home/ClubBuilding.tsx`; walker `home.spec.ts` (one primary, all cases) green; screenshots root-375/768/1440 |
| UI-02 | A tracks map shows every track grouped into the brief's seven parts, with shipped and studied status | PASS | `src/routes/tracks/SectionMap.tsx`; `scripts/design/building.test.ts` (7 parts, every track and micro-lesson once); `tracks.test.tsx` (47 rooms, coming rooms unlinked); axe clean in walker; ledger row MP-7-00-R1 shipped |
| UI-03 | The lesson shell is rebuilt in the new direction | PASS (title block) | `src/content/runtime/ScreenMarks.tsx` + test; every lesson walker pass green; screenshot learn-pitch-dimensions-* |
| UI-04 | Motion layer with token durations, distinct run/ball/press motion, reduced-motion fallbacks | OPEN | Draw-on and flow-once on tokens with reduced-motion end state delivered (`src/index.css`); `motion` library not on these screens (shell budget), no scroll scrub, no tint, no distinct run/ball/press motion. Ledger row MP-10-05 planned, so `check --level ship` reports 1 failure |
| UI-05 | CI-generated visual baselines cover every screen | OPEN | Orchestrator runs the Linux `update-snapshots` workflow; not generated locally by rule |

## Must-haves

- One orange per view: home (next window), tracks (next square), lesson (ball only; title block chalk). Checked on screenshots at 375, 768 and 1440 dark.
- Shell budget: `/` 218.7 KB, `/tracks` 217.6 KB gzip (walker perf, budget 220). CLS 0.000 and 0.008.
- Accessibility: walker axe passes on home profiles, tracks and every lesson (439 passed); map is headings and lists with links and sr-only words; figures have text equivalents.
- Reduced motion: `.draw-on` and `.flow-once` drop their animation and dash arrays under `prefers-reduced-motion`; the global 0 ms rule stays.
- No walker assertion weakened: one oracle narrowed with a stricter companion check (12-CONTEXT D-08), list tests rewritten to the map (D-07).

## Human / CI follow-up

1. Run `update-snapshots` on Linux for the new home, tracks and lesson title block baselines (UI-05).
2. Decide the motion budget (UI-04): either raise the shell budget for `motion/react` on home, or keep figure motion in CSS and use `motion` only on lesson routes (300 KB budget).
3. Learner look: home and tracks at 375, 768 and 1440 (`...\scratchpad\p12shots\`).
