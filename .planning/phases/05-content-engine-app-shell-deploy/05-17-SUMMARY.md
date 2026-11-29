---
phase: 05-content-engine-app-shell-deploy
plan: "17"
subsystem: app-shell
tags: [tracks, whats-new, list-row, plural, navigation, coming-next, plat-02]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-02 curriculum, lessons, order, whatsNew, buildDate from virtual:tnk-lessons; 05-05/05-07/05-10 Breadcrumb, usePageTitle, StatusPanel, AppBar, devBadgeFor, Badge"
provides:
  - "src/ui/shell/ListRow.tsx: ListRow (link or plain row) and RowList (the ol with 1 px control-border rules)"
  - "src/content/plural.ts: plural(n, one, many)"
  - "src/content/browse.ts: pure helpers (studyLessons, fixtureLessons, trackLessonCount, chapterLessonCount, findTrack, findPart, chapterLessons, isNewLesson, formatLongDate, newestFirst)"
  - "routes /tracks, /tracks/:trackId, /tracks/:trackId/:chapterId, /whats-new in both builds"
affects: [05-15, 05-18, 05-20, 06]

actuals:
  tokens: 14600
  tasks: 3
  commits: 3
plan_head_before: e66766ad05eebc6006f92d28d06274e5ed626cb8
plan_head_after: d83655efef380d4c0cc02caae6eb7292d44e1e4d

tech-stack:
  added: []
  patterns:
    - "Browse pages read build data from src/content/lessons.ts and compute through pure helpers in browse.ts, so page tests mock only the data getters"
    - "Coming-next items are plain rows (no link, not focusable); a track or part with no lesson is reached only by URL and shows a panel"
    - "Route params are only compared with curriculum ids and echoed as React text (T-05-46)"

key-files:
  created:
    - src/ui/shell/ListRow.tsx
    - src/ui/shell/ListRow.test.tsx
    - src/content/plural.ts
    - src/content/plural.test.ts
    - src/content/browse.ts
    - src/content/browse.test.ts
    - src/routes/tracks/layout.tsx
    - src/routes/tracks/TracksPage.tsx
    - src/routes/tracks/TrackPage.tsx
    - src/routes/tracks/ChapterPage.tsx
    - src/routes/tracks/tracks.test.tsx
    - src/routes/whats-new.tsx
    - src/routes/whats-new.test.tsx
  modified:
    - src/content/lessons.ts
    - src/content/lessons.test.ts
    - src/routes.ts
    - src/routes.test.ts

key-decisions:
  - "Fixture lessons never count toward a track or part; lessonsInChapter now excludes them, and they appear only in the Tracks page Test fixtures group"
  - "Lessons count as ready when included in the build and not a fixture, so the dev server counts drafts and shows the status badge; the study build only holds shipped lessons"
  - "A lesson in a What's new entry dated in the future of the build date (timezone edge) still counts as New"

requirements-completed: [PLAT-02]

duration: 25min
completed: 2026-11-28
---

# Phase 5 Plan 17: Tracks, track, part and What's new pages Summary

**The learner can browse track, part and lesson and read What's new: coming-next tracks are plain rows, never links, and every track or part URL leads to lessons, a coming-next panel or a way back.**

## What was built

- **ListRow / RowList**: one-link rows (44 px min, 8 px vertical padding, panel background on hover, focus ring on the row) or plain unfocusable rows; meta line with badges; an `ol` with 1 px control-border rules, no card, no accent.
- **`plural`**: counts read "1 part", "1 lesson ready".
- **`/tracks`**: h1, counted context line, "Ready to study" (link rows "Track {n}. {k} lessons ready."), "Coming next" (plain, muted), "Test fixtures" group only in the fixtures build, and the empty line when nothing is ready.
- **`/tracks/:trackId`**: breadcrumb, context line, part rows (link or plain with "Coming next" badge), "This track is coming next" panel with no primary button, unknown track layout.
- **`/tracks/:trackId/:chapterId`**: lessons in study order with "About {n} min", ink "New" badge (14-day window from the build date), dev status badge, the more-coming line, empty-part panel, unknown part layout.
- **`/whats-new`**: newest-first articles with `<time>`, h2, summary and links only to lessons in this build; "Nothing new yet" empty panel.

## Verification

- `npx vitest run src/routes src/ui/shell src/content`: 28 files, 317 tests pass.
- `npx tsc --noEmit`: clean. `npx biome ci .`: no errors (one pre-existing info on `src/ui/Dialog.tsx`, not touched).
- Tracer gate (Task 1): verify re-run end to end before expansion, passed.

## Shell review (fixtures build, port 4175, 375/768/1440, both themes)

First lines of each `report.md` (git-ignored, under `test-results/review/`):

- `/tracks`: REVIEW: PASS — 0 fail, 0 warn
- `/tracks/t00-start-here`: REVIEW: PASS — 0 fail, 0 warn
- `/tracks/t01-the-game/part-a`: REVIEW: PASS — 0 fail, 0 warn
- `/whats-new`: REVIEW: PASS — 0 fail, 0 warn

No shell component needed a fix; no WARN to inspect. On the fixtures build all real tracks are coming next, so `/tracks/t00-start-here` shows the coming-next panel and `/tracks/t01-the-game/part-a` shows the empty-part panel (the fixture lesson lives there but never counts). The populated track and part lists are covered by unit tests with mocked build data.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Pure helpers in a new `src/content/browse.ts` instead of `lessons.ts`**
- **Found during:** Task 1
- **Issue:** Page tests mock `src/content/lessons.ts` for populated and empty builds (as the home test does); helpers living there would be mocked away.
- **Fix:** Data stays in `lessons.ts`; the pure computations live in `browse.ts` and take the data as arguments. `lessons.ts` only changed so `lessonsInChapter` excludes fixtures (its test updated).
- **Files modified:** src/content/browse.ts, src/content/lessons.ts, src/content/lessons.test.ts
- **Commit:** 1347f66

**2. [Rule 3 - Blocking] Node + static markup tests instead of jsdom**
- **Found during:** Task 1
- **Issue:** The plan says jsdom, but the repo has no DOM test environment (vitest `environment: "node"`, existing tests use `renderToStaticMarkup`).
- **Fix:** Followed the repo convention; focusability is asserted through the markup (no `<a>`, no `tabindex`).
- **Commit:** 1347f66

**3. [Rule 3 - Blocking] `ListRow.meta` is optional; shared `layout.tsx`**
- **Found during:** Tasks 1 and 2
- **Issue:** The coming-next part row has only the badge on line 2; the not-found layout is shared by two pages.
- **Fix:** `meta` optional on `ListRow`; `src/routes/tracks/layout.tsx` holds the main/h1 classes and `NotFoundLayout`.
- **Commit:** a3e9e6a

Otherwise the plan was executed as written.

## Known Stubs

None.

## Threat Flags

None. T-05-46 (params only looked up by id, echoed as text; a hostile id test asserts no markup) and T-05-47 (What's new rendered as text, links built only from ids in the build) are mitigated and tested.

## Self-Check: PASSED

Files created exist, commits 1347f66, a3e9e6a, d83655e are on the branch, tests, typecheck and the four review runs passed.
