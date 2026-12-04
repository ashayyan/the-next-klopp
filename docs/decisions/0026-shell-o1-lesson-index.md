# 0026. Shell lesson index is O(1)

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation (08-01, 08-RESEARCH Pattern 1). Budgets unchanged.

## Context

- `virtual:tnk-lessons` is imported by the shell (the chunk the footer, home and every route load), so everything in it counts against both the 220 KB gzip shell budget and the 300 KB gzip lesson-route budget (`tests/walker/perf-budget.json`, ADR 0021: budgets are never raised).
- Until now the module carried, for every included lesson, the summary (every spec field but the full steps and quiz), the step headings, the per-screen citations, the sources slice, the glossary slice, the concept summaries, the first rule's source and the cited datasets. Phase 7 measured the cost: "the loop lesson adds about 0.8 KB to every lesson route" (07 deferred items, 07-19 re-run), and at the 07-21 gate the tour route sat at 299.9 KB of 300 (07-21 item 8).
- Phase 8 adds about 22 Track 1 lessons. At 0.8 KB each that is about 18 KB on every route: no budget survives it.

## Decision

1. **The shell holds an index, not the lessons' words.** Per included lesson it keeps: `id`, `title`, `track`, `chapter`, `concepts`, `prerequisites`, `durationMin`, `effort`, `status`, `fixture`, each step as its id and stage (plus the interaction id and `itemId` when the step asks one quiz item), each quiz item as its id, type and `review` flag, and three lazy loaders (`loaders` for the MDX, `specs` for the full spec, `metas` for the meta). The step and quiz index stays because home's resume line, the review queue, the progress rings and the quick-check offer read it synchronously. Besides the index the shell keeps only what does not grow with the lessons: the curriculum, the study order, What's new, the build date, the Track 0 activities and the tour link.
2. **One lazy meta module per included lesson.** `virtual:tnk-lesson-meta/<id>` default-exports what only that lesson's pages read: its step headings, its per-screen citations, its first rule's source, the registry entries it lists, cites or names on a glossary card, the datasets it cites, its glossary terms, its first concept's summary, and the screen headings of the included lessons its interactions show a step of (the loop lesson's stage cards). `load` throws for an id the build does not include, as the spec module does, so a draft never gets a chunk (T-08-01).
3. **Routes read the meta before their first render.** The lesson route loader awaits `loadLessonMeta(id)` (src/content/lessonMeta.ts, never throws) and the frame builds its claim scope from it (`metaScope`): chips, the source line, `<Term>` cards and the rule date lines read the scope, never the shell. Home's loader reads the metas of the lessons it may name (the last unit's, the one to resume, the next one); a review card reads its lesson's meta.
4. **A growth test proves it.** `scripts/content/shell-growth.test.ts` builds a copy of the app in an OS temp folder twice, with 1 and with 25 synthetic shipped clones of a fixture lesson (`fx-growth-NN`, each with its own title and screen headings), and fails when `/` or any lesson route grows by more than 80 B gzip per added lesson (walker byte method: gzip level 9 of the `.js` a route loads).

Reversibility: reversible. The meta module is one plugin branch and one loader; folding it back into the shell is a revert, at the per-lesson cost measured above.

## Consequences

- Measured in 08-01: the growth test reports about 62 B gzip per added clone on every route. A clone shares its step and quiz ids with its fixture; a quick run with distinct step and quiz ids per clone measured about 104 B per lesson, so about 22 real lessons cost about 2.3 KB on every route.
- After the split the walker measures `/` at 208.8 KB and the tightest lesson route (`pitch-dimensions`) at 286.2 KB, so the Phase 8 lessons fit with the budgets unchanged.
- A new per-lesson field goes into the meta, never the shell, unless home, the app bar or a browse page needs it before any lesson opens; then it joins the index and the growth test measures it.
- Outside a lesson or review card the default claim scope resolves no source, dataset or glossary term; pages that show chips outside a lesson provide their own scope (Start Here and the Role Map already do, from `virtual:tnk-start`).

## Alternatives

- **Raise the budgets.** Refused by ADR 0021: budgets are never raised.
- **One meta chunk per track.** Fewer chunks, but a lesson route would load the words of every lesson of its track, so the route would still grow with the track; per-lesson modules keep the route flat.
- **Move the step and quiz index out too.** Would bring a lesson to about 40 B, but home, the review queue and the progress rings would have to load every studied lesson's spec before their first render. Kept for a later record if the measured 104 B per lesson ever threatens a budget.

Sources: 08-RESEARCH Pattern 1 and Pitfall 1, 07 deferred items (07-19 re-run, 07-21 item 8), ADR 0021, `tests/walker/perf.ts`.
