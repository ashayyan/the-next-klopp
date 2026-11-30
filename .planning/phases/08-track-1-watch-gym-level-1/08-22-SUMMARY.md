---
phase: 08-track-1-watch-gym-level-1
plan: "22"
subsystem: chapter-wrap-up
tags: [wrap-up, chapters, notes, watch-gym-embedded, walker, fixtures, wg-01, t1-02]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-05 chapterEnds row and chapter-end unit; 08-10 chapters module and ChapterSection; 08-11 WatchGymPlayer embedded mode; 08-17/18 mission and chapter data; 08-19 Chapter 1 end block"
provides:
  - "Route /tracks/:trackId/:partId/chapters/:chapterEndId/wrap and WrapPage: three parts (embedded clip, two sentences, scout question), model answer with source chips, 'Finish the wrap-up'"
  - "src/routes/tracks/wrapNotes.ts: never-throw read and upsert of the learner's notes by (lessonId wrap:<chapterId>, stepId explain|scout)"
  - "The chapters module carries each chapter's end block and its registry sources once every lesson of the chapter and its mission are in the build"
  - "Fixtures-build merge of content/_fixtures/chapters/t01-the-game.json (fixture chapter on fx-wg-tap) so the walker tests the wrap-up before Chapter 1 ships"
  - "WrapRow at the end of each chapter section on the part page"
  - "Walker profile chapter1-done and tests/walker/wrap.spec.ts (27 cases)"
affects: [08-23, 08-26, 08-28, home-recap]

actuals:
  tokens: 27000
  tasks: 3
  commits: 3
plan_head_before: cae6fba5ea6c51a4f52458f6ba3cffe1191fa84f
plan_head_after: a539ffd99a97b31a846ed6895be1f0ae65d0db31

tech-stack:
  added: []
  patterns:
    - "A loader reads chapters, finished wrap-ups, saved notes and missions before the first render, so saved text arrives with the h1 (no layout shift)"
    - "Fixture chapters are merged into the chapters module in the fixtures build only, numbered after the last real chapter"
    - "A reveal control that unmounts moves focus to the heading of what it opened"

key-files:
  created:
    - src/routes/tracks/WrapPage.tsx
    - src/routes/tracks/WrapRow.tsx
    - src/routes/tracks/wrapNotes.ts
    - src/routes/tracks/wrapNotes.test.ts
    - src/routes/tracks/wrap.test.tsx
    - content/_fixtures/chapters/t01-the-game.json
    - tests/walker/wrap.spec.ts
    - tests/walker/profiles/chapter1-done.json
    - src/progress/profiles/chapter1-done.test.ts
  modified:
    - src/routes.ts
    - src/routes.test.ts
    - src/routes/tracks/ChapterPage.tsx
    - src/routes/tracks/ChapterSection.tsx
    - src/routes/tracks/tracks.test.tsx
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - .planning/phases/08-track-1-watch-gym-level-1/deferred-items.md

key-decisions:
  - "Note ids: the export schema leaves note lessonId and stepId unpatterned (max 120 characters), so lessonId is wrap:<chapterId> and stepId is explain or scout"
  - "Chapter ids reach the page only through the build's own chapters module: unknown ids, chapters without a wrap-up and chapters of another part show the not-found layout (T-08-55)"
  - "'Next: Chapter {n+1}: {title}' opens the first lesson of that chapter and shows only when that chapter has lessons; otherwise the link is 'Back to Track 1'"
  - "Finish marks the chapter first and counts the chapter-end unit only when the mark was stored; a refused mark shows a danger line and nothing is counted"
  - "The finished state shows the done badge under the h1 on a revisit and in place of the button right after pressing Finish"

requirements-completed: []

coverage:
  - id: D1
    description: "wrap-up page: three parts, embedded clip with quiet Check answer and no Next clip, two text fields with limits, model answer with source chips, one primary"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "src/routes/tracks/wrap.test.tsx (WrapPageView, wrapTarget)"
        status: pass
      - kind: e2e
        ref: "tests/walker/wrap.spec.ts (fresh page, model answer, limits, clip inside the page, keyboard only)"
        status: pass
    human_judgment: false
  - id: D2
    description: "notes save to the notes table by (wrap:<chapterId>, explain|scout) on blur or 600 ms idle, one toast per visit, a refused save keeps the text and shows the danger line"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "src/routes/tracks/wrapNotes.test.ts (12 tests)"
        status: pass
      - kind: e2e
        ref: "tests/walker/wrap.spec.ts (notes save, refused save and finish)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Finish records chapterEnds and a chapter-end unit, writes no card and no review log, keeps the first instant, and a revisit shows the finished state with no primary"
    requirement: T1-02
    verification:
      - kind: e2e
        ref: "tests/walker/wrap.spec.ts (finishing records the chapter; type, finish, reload)"
        status: pass
    human_judgment: false
  - id: D4
    description: "the part page ends each chapter with its wrap-up row, never locked, 'Best after the chapter’s lessons.' only while a lesson is unfinished, done badge once finished; shown only when lessons and mission are in the build"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "src/routes/tracks/tracks.test.tsx (the wrap-up row); scripts/lib/content/vite-plugin.test.ts (wrap-ups in the module)"
        status: pass
      - kind: e2e
        ref: "tests/walker/wrap.spec.ts (row with and without Best after, done badge)"
        status: pass
    human_judgment: false
  - id: D5
    description: "axe clean at 375, 768 and 1440 in both themes (fresh, model answer, finished, part page row); CLS under 0.1 with a saved note"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/wrap.spec.ts (12 axe cases, CLS case)"
        status: pass
    human_judgment: false
  - id: D6
    description: "the fixture chapter reaches the fixtures build only; no wrap-up text, fixture id or mission id reaches the study or Vercel bundle"
    requirement: T1-02
    verification:
      - kind: unit
        ref: "scripts/lib/content/vite-plugin.test.ts (the real fixture chapter, never reaches a study or Vercel build)"
        status: pass
      - kind: command
        ref: "npm run build:vercel (only the known pitch-areas, pitch-markings and one-question-clips leaks; grep of dist for fx-wrap-chapter finds nothing)"
        status: pass
    human_judgment: false
  - id: D7
    description: "the wrap-up reads well in two sentences and the scout prompt is a good first question for a learner"
    requirement: WG-01
    verification: []
    human_judgment: true
    rationale: "Chapter 1's real prompts were written in 08-19 and verified in 08-21; how the page feels to use is judged by the independent reviewer in the phase review:screens pass"

duration: 75min
completed: 2026-11-30
---

# Phase 8 Plan 22: Chapter wrap-up Summary

**Every chapter that has a wrap-up now ends with a row on the part page and a short wrap-up page: one embedded Watch Gym clip, two sentences, and a scout question with a sourced model answer, saved on this computer and never scored.**

## Performance

- **Tasks:** 3 (1 tracer, 2 auto). **Commits:** 3 task commits plus this SUMMARY commit.
- **Files:** 9 created, 8 modified (+2186 lines).

## Accomplishments

- **Page.** `WrapPage` builds the UI-SPEC E3 layout in a centred 720 px column. The loader reads the chapters chunk, finished wrap-ups, saved notes and the missions chunk first, so the heading, the saved text and the done state all arrive in one render. Part 1 embeds `WatchGymPlayer` (quiet check, no "Next clip"). Part 2 and 3 have text areas that stop at 400 and 300 characters and say how many are left from the last 40. The model answer opens in a `Surface` with `h3` "A model answer" and one source chip per point, and focus moves to that heading when the learner reveals it. "Finish the wrap-up" is the only primary.
- **Notes.** `wrapNotes.ts` upserts one row per part, keeps the first instant, cuts to the limit, parses with `noteRowSchema` and never throws. Autosave reuses the goals scheduler (blur, 600 ms, flush on hide) with one toast per visit.
- **Finish.** `markChapterEnd`, then `recordStudyUnitNow("chapter-end")`; no card, no review log. A refused mark shows a danger line and counts nothing.
- **Chapters module.** `ChapterEntry.end` and `ChaptersModule.sources` appear only when every lesson of the chapter and its mission are in the build; sources come from the registry through `buildSourcesSlice`, read lazily so a build with no wrap-up reads no registry.
- **Row.** `WrapRow` closes each chapter section after an 8 px gap with a rule: "Wrap-up: {title}", the fixed second line, " Best after the chapter’s lessons." while a lesson is unfinished, and the done badge once finished.
- **Walker.** The fixtures build merges `content/_fixtures/chapters/t01-the-game.json` (two fixture lessons, mission `fx-wg-tap`), numbered after the last real chapter. `wrap.spec.ts` has 27 cases. Profile `chapter1-done` has a generator test.

## Task Commits

1. Task 1 (tracer): `cfe315d` page, route, notes, module end block and fixture merge, walker first case
2. Task 2: `409ec25` wrap-up row, part page loader, unit tests for the row, wrapTarget and page markup
3. Task 3: `a539ffd` profile, generator test, full walker spec, deferred items

Tracer gate (auto mode): the Task 1 `<verify>` (vitest on routes, plugin and tracks; `npm run e2e -- tests/walker/wrap.spec.ts`) passed before Task 2 started.

## Verification

- `npx vitest run src scripts`: 226 files, 3628 pass, 11 skipped.
- `npm run e2e -- tests/walker/wrap.spec.ts tests/walker/chapters.spec.ts`: 41 passed (27 wrap, 14 chapters). `npx vitest run src/progress/profiles/chapter1-done.test.ts`: 2 pass.
- `npm run lint`, `npm run typecheck`, `npm run validate`: clean.
- `npm run build:vercel`: validate and build pass; `check-bundle` reports only the known leaks (`pitch-areas`, `pitch-markings`, `one-question-clips`). Shell entry 164.0 KB gzip (budget 220); `WrapPage` chunk 4.1 KB gzip. `dist/` holds no `fx-wrap-chapter`, "Fixture wrap-up chapter" or `wg1-city-liverpool-shot-spot`.
- Full `npm run e2e`: 353 passed, 10 failed, 2 did not run. All failures are outside this plan (see Deferred Issues); the wrap and chapters specs pass.
- Ports: walker 4174 only, started and stopped by Playwright. 5173 untouched. No install.

## Deviations from Plan

**1. [Rule 3 - Blocking] Raw text areas instead of `TextInput`.** The plan says "textareas with `TextInput`"; `TextInput` is a single-line input. The two fields use a labelled `<textarea>` with the shared `INPUT_CLASS`, as the goals page does for "Why this matters to me".

**2. [Rule 2 - Missing] Chapters module and plugin changes beyond "merge the fixture file".** The page needs the end block and its source entries, which 08-10 left out of the module on purpose. `buildChaptersModule` takes optional wrap options, `ChaptersModule` gains `sources`, and the chapters file edit watcher also covers the fixture file. Tests in `vite-plugin.test.ts` cover inclusion rules, lazy registry reads and the fixture merge.

**3. [Rule 2] Part page shows fixture lessons of a fixture chapter.** `ChapterPage` passes the fixture lessons of the part to `groupByChapter` as a third argument, so the fixtures build can show the fixture chapter's rows and the "Best after" line. They never join the plain "More lessons" rows and never appear in the study build.

**4. Extra files.** `WrapRow.tsx`, `wrap.test.tsx` (static-markup tests of the page and `wrapTarget`) and `tracks.test.tsx` changes are not in the plan's file list; the plan's Task 2 and acceptance rows need them.

**5. Judgement calls.** (a) "Next: Chapter {n+1}: {title}" links to the first lesson of that chapter; with no next chapter that has lessons, the link reads "Back to Track 1". (b) The finished state shows the done badge under the h1 on a revisit and in place of the button right after pressing Finish. (c) "Show it without writing" is a standalone link that acts in place (it keeps the page, moves focus to the model answer heading). (d) The wrap-up needs no profile to seed the part page, so the "with Best after" case runs with no profile and the "without" case uses `chapter1-done`.

**Total deviations:** 3 (Rules 2 and 3), none changing a gate or threshold.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-08-53 mitigated (limits 400 and 300 before save, React text only, `noteRowSchema` max 2000). T-08-54 mitigated (fixture chapter read only when the fixtures flag is set; unit test and a `dist/` grep show no fixture text in the study build). T-08-55 mitigated (ids only compared with the chapters module; unknown, no wrap-up, another part and failed chunk each tested). T-08-SC: no install.

## Deferred Issues

Recorded in `deferred-items.md` ("From 08-22"):
- Eight full-e2e failures on `fx-pitch-answers` and `answers.spec.ts` come from the tap-pitch oracle: the draft `one-question-clips` lesson reuses quiz item id `q-tap-centre-mark` with a different item, so `tests/oracles/tap-pitch.ts` refuses the id. Not caused by this plan.
- `feedback.spec.ts` "a lesson note reaches the feedback file" fails intermittently on focus return; `own-clip.spec.ts` axe at 768 light failed once and passed on rerun.
- Chapter 1's wrap-up row and page enter the study build when `pitch-markings`, `pitch-areas` and the mission ship (08-26); its `chapters-verified` record must be current then.

## Self-Check: PASSED

- Files found: `src/routes/tracks/WrapPage.tsx`, `WrapRow.tsx`, `wrapNotes.ts`, `content/_fixtures/chapters/t01-the-game.json`, `tests/walker/wrap.spec.ts`, `tests/walker/profiles/chapter1-done.json`, `src/progress/profiles/chapter1-done.test.ts`.
- Commits `cfe315d`, `409ec25` and `a539ffd` are ancestors of HEAD; `commits: 3` is measured from the plan ledger (`cae6fba..HEAD`).
- Acceptance greps: `markChapterEnd` in `WrapPage.tsx` = 2; `answerCard|fsrs` = 0; `Best after the chapter` in `WrapRow.tsx` = 1.
