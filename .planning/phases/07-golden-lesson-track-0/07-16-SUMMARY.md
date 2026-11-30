---
phase: 07-golden-lesson-track-0
plan: "16"
subsystem: track-zero-navigation
tags: [activities, schema-trio, track-page, footer, guard-test, placement-badge, content-leak, walker]

requires:
  - phase: 07-golden-lesson-track-0
    provides: the placement row and its four parts (07-05), the Role Map route (07-12), the goals route (07-14), the tour lesson folder (07-15)
provides:
  - content/tracks/t00-start-here/activities.json (placement, goals, Role Map) with a JSON Schema, a Zod mirror, fixtures and the activities rule
  - track0Rows and activityLine in src/content/browse.ts; the Track 0 variant of TrackPage with a loader for the lesson progress and the placement badge
  - activities and appTour exports of virtual:tnk-lessons (under 1 KB together)
  - ShellFooter on every shell page, the footer guard (footerGuard.ts plus ShellFooter.test.tsx) and tests/walker/track-zero.spec.ts
affects: [07-17, 07-18, 07-19, 07-20, 07-21]

actuals:
  tokens: 95000
  tasks: 2
  commits: 2
plan_head_before: 0cec4e72d1abe96b2a4f93960bd0f9608828c9ff
plan_head_after: f6a647f4287aa8039f6ecaa3cf08b292fc7fd845

tech-stack:
  added: []
  patterns:
    - "Build data that names a lesson (the tour for the footer, the Track 0 concept order) is filtered to the lessons the build includes, so a bundle that leaves a lesson out carries neither its id nor its title"
    - "A guard test reads route sources as text (comments stripped) with a named exemption map and self-tests for a planted page, a stale exemption and a footer on a lesson page"
    - "An activity rule reads the raw JSON entries, so a route outside the closed enum is reported by name instead of as a schema failure"

key-files:
  created:
    - content/tracks/t00-start-here/activities.json
    - schemas/activities.schema.json
    - schemas/fixtures/activities.fixtures.json
    - src/schemas/activities.ts
    - scripts/lib/content/rules/activities.ts
    - scripts/lib/content/rules/activities.test.ts
    - content/_fixtures/invalid/activities--route/ (lesson.json, lesson.mdx, activities.json, expected.txt)
    - src/routes/tracks/LessonRow.tsx
    - src/ui/shell/ShellFooter.tsx
    - src/ui/shell/ShellFooter.test.tsx
    - src/ui/shell/footerGuard.ts
    - tests/walker/track-zero.spec.ts
  modified:
    - src/schemas/contracts.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules.test.ts
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - scripts/lib/content/curriculum.test.ts
    - src/mdx.d.ts
    - src/content/lessons.ts
    - src/content/browse.ts
    - src/content/browse.test.ts
    - src/placement/state.ts
    - src/placement/state.test.ts
    - src/routes.ts
    - src/routes.test.ts
    - src/routes/tracks/TrackPage.tsx
    - src/routes/tracks/ChapterPage.tsx
    - src/routes/tracks/tracks.test.tsx
    - src/routes/home.test.tsx
    - src/routes/whats-new.test.tsx
    - "the 15 shell pages under src/routes (one import and <ShellFooter /> after </main>)"

key-decisions:
  - "The footer's tour link takes its id and label from build data (appTour), not from a literal in the footer: the label \"How this app works\" is the lesson's own title and the id is the lesson's id, so the selection test and the content-leak gate see neither in a build that leaves the lesson out"
  - "The Track 0 concept order lists only the concepts of the activities and of included Track 0 lessons: the tour's concept id equals its lesson id, so the full 12-concept list put the id of a draft lesson in the study bundle (check-bundle content-leak)"
  - "A lesson sits where its first concept sits (as in the study order) and comes before an activity at the same place; an activity never counts toward the track badge or the lesson count"
  - "The footer guard lives in src/ui/shell/footerGuard.ts (exported FOOTER_EXEMPT and footerProblems) because Biome forbids exports from a test file; nothing in the app imports it"
  - "The Track 0 page replaces the Parts list with the lessons-and-activities list; the chapter page /tracks/t00-start-here/part-a stays reachable by URL"

requirements-completed: [T0-01, T0-02, T0-03, T0-04]

coverage:
  - id: D1
    description: "activities.json lists the three Track 0 activities and is validated by JSON Schema, a Zod mirror (parity test) and the activities rule (bad route, unknown concept)"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "schemas/schemas.test.ts#activities schema"
        status: pass
      - kind: unit
        ref: "scripts/lib/content/rules.test.ts#activities--route prints exactly expected.txt"
        status: pass
      - kind: unit
        ref: "scripts/lib/content/rules/activities.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Track 0 page lists lessons and activities in curriculum order, keeps the coming-next panel before a lesson ships, shows the placement badge and never lets an activity change a lesson row or the track count; /progress lists the same lessons"
    requirement: "T0-01"
    verification:
      - kind: unit
        ref: "src/content/browse.test.ts#Track 0 rows (07-16, D-36)"
        status: pass
      - kind: unit
        ref: "src/routes/tracks/tracks.test.tsx#Track 0 page (07-16, D-36)"
        status: pass
      - kind: e2e
        ref: "tests/walker/track-zero.spec.ts#track zero: before the lessons ship the page keeps the coming-next panel and passes axe"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every shell page ends with the three footer links (tour only when in the build), a lesson page has none, the links wrap at 320 with 8 px or more between 44 px targets, and a guard test fails a page that renders AppBar without ShellFooter"
    requirement: "T0-04"
    verification:
      - kind: unit
        ref: "src/ui/shell/ShellFooter.test.tsx#footer guard (D-14)"
        status: pass
      - kind: e2e
        ref: "tests/walker/track-zero.spec.ts#track zero: the shell footer"
        status: pass
    human_judgment: false

duration: about 2 h
completed: 2026-11-30
status: complete
---

# Phase 7 Plan 16: Track 0 page and shell footer Summary

**Track 0 lists its lessons and its three activities (placement, goals, Role Map) as one list in concept-map order with the placement status, and every shell page ends with a quiet footer linking the tour, goals and the Role Map.**

## Accomplishments

- **Activities content (Task 1, tracer).** `activities.json` (three entries, closed route enum) with `schemas/activities.schema.json`, the Zod mirror `activitiesSchema`, `contractSchemas.activities`, fixtures and the parity test. The `activities` rule prints the UI-SPEC lines for a bad route ("points at /goals/edit, which is not a route") and an unknown concept; it reads the raw entries, so the route case is named instead of reported as a schema failure. One fixture folder `activities--route`, the other cases and the valid file in the table-driven `activities.test.ts`.
- **Build slice.** `virtual:tnk-lessons` exports `activities` (`{ entries, conceptOrder }`, about 0.5 KB) and `appTour` (`{ id, title }` or `null`). `readDataFiles` validates the file and stops the build on a break, naming it.
- **Track 0 page.** `track0Rows(lessons, activities, conceptOrder)` merges both kinds by concept-map place; it returns nothing until a Track 0 lesson is in the build, so the Phase 5 "This track is coming next" panel stays. Activity rows: title, "Activity, 4 parts of about 3 min." (placement) or "Activity." and, for placement, "In progress" after any answer or "Finished" after all four parts (`placementOverall`). A loader reads the lesson progress and the placement row for Track 0 only (placement code imported lazily), so badges arrive with the rows. `LessonRow` is shared by the chapter page and the Track 0 page.
- **Shell footer (Task 2).** `ShellFooter`: 1 px rule, three Label links 24 px apart, 44 px targets, 8 px between wrapped rows, no copyright or dots. Added after `</main>` on all 15 AppBar pages (home, tracks, track, chapter, What's new, /progress, /review, /session, both not-found pages, the browse not-found layout, the three placement pages, /goals, /roles). Only `src/routes/route-error.tsx` is exempt, named with its reason. The guard test fails a page with AppBar and no footer, a stale exemption (missing, no longer AppBar, or now has the footer) and a footer on a lesson page.
- **Walker.** `tests/walker/track-zero.spec.ts` (18 tests): the coming-next page with axe, the not-found layout, 12 shell pages end with the footer after `main`, a footer link navigates, no footer on `/learn/pitch-dimensions`, the 320 px wrap and gap check, axe with the footer. 07-20 walks the five-row list once the tour and loop lessons join the fixtures build.

## Verification

| Check | Result |
|-------|--------|
| `npx vitest run` (whole suite) | 192 files, 3113 passed, 11 skipped |
| `npm run typecheck`, `npm run lint` | exit 0 |
| `node scripts/validate-content.ts` | 5 lessons checked, no problems |
| `npm run e2e` (full walker, fixtures build, port 4174) | 235 passed, 0 failed (includes the perf pass and "track zero") |
| `npm run build:vercel` | `bundle ok: 110 files` (was 108) |
| Shell entry JS (walker perf) | 211.1 KB gzip on `/`, 209.9 KB on `/tracks` (budget 220; before 210.7 and 209.2) |
| Lesson route JS (walker perf) | 298.1 KB gzip (budget 300; before 297.6): +0.5 KB for the plan, 1.9 KB left for 07-17..07-20 |
| `git status --porcelain test-results` | empty |
| python | never run |

## Deviations from Plan

**1. [Rule 1 - Bug] The footer put a left-out lesson's title and id in the study bundle**
- **Found during:** Task 2 (full vitest, then `build:vercel`)
- **Issue:** The literal "How this app works" (the draft tour's title) failed `scripts/content/selection.test.ts`; the literal `how-the-app-works` and the full Track 0 concept list (its concept shares the lesson id) failed the `check-bundle` content-leak gate.
- **Fix:** The tour link's id and label now come from build data (`appTour`, null when the lesson is left out), and `conceptOrder` lists only concepts in use. Gates untouched.
- **Commit:** f6a647f

**2. [Rule 3 - Blocking] Existing tests adjusted for the new page and footer (assertions kept)**
- `tracks.test.tsx`: the t00 part-row test now checks a track that still shows parts (t01 gets a Part B in the mock); the "Coming next" group slice ends at the footer; the mock gains `activities` and `appTour`. `home.test.tsx` and `whats-new.test.tsx` mocks gain `appTour: null`. No assertion was loosened.

**3. [Rule 3 - Blocking] Guard helpers in `footerGuard.ts`**
- Biome (`noExportsInTest`) forbids exporting `FOOTER_EXEMPT` from the test file, so it and `footerProblems` live in `src/ui/shell/footerGuard.ts`; the test file still names `route-error`.

**4. Commit attribution**
- The Task 1 commit (f86a0fd) ends with "Co-Authored-By: Claude Opus 5.5" as the dispatch asked; the session's attribution reminder names Sonnet 5.5, which is the model that ran, so Task 2 uses that. History was not rewritten.

## Known Stubs

None. The Track 0 page shows the coming-next panel until a Track 0 lesson ships; that is the specified empty state, not a stub.

## Deferred findings (for 07-21)

- Flaky `tests/walker/legend.spec.ts` "a collapsed legend still names every swatch" (one failure in one of three full runs, then passing; recorded in `deferred-items.md`).
- Footer visual review at 375, 768 and 1440 (`review:screens`) was not run in this plan; the walker checks the 320 wrap, gaps and axe.
- The five-row Track 0 list with real lessons is proven by unit tests over mocked build data only; 07-20 walks it once 07-19 adds the tour and loop lessons to the fixtures build.

## Threat Flags

None beyond the plan's register. T-07-37: the route is a closed enum in Zod, JSON Schema and the rule, and rows link through the router. T-07-38: activities and tour slice are under 1 KB (unit-tested), the footer is three links, and the walker perf pass holds shell 211.1 KB of 220. T-07-SC: no npm install.

## Self-Check: PASSED

Files present: content/tracks/t00-start-here/activities.json, schemas/activities.schema.json, src/schemas/activities.ts, scripts/lib/content/rules/activities.ts and its test, content/_fixtures/invalid/activities--route/, src/routes/tracks/LessonRow.tsx, src/ui/shell/ShellFooter.tsx, ShellFooter.test.tsx, footerGuard.ts, tests/walker/track-zero.spec.ts. Commits f86a0fd and f6a647f are on branch gsd/phase-07-golden-lesson-track-0.
