# 0022. Two meanings of chapter

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation (08-CONTEXT D-02; built in plan 08-10).

## Context

- The word "chapter" already has one frozen meaning. The lesson spec field `chapter` (ADR 0011) is the brief Part of a track, `part-a` to `part-g`, taken from the concept-map `part` field. It sits in every `lesson.json`, in the folder path `content/tracks/<track>/<part>/<lesson>/`, in the curriculum data and in the frozen lock. Changing what it means would break every shipped lesson.
- Track 1 is long: one Part, "A", holds 32 concepts. The learner studies in short stretches and the app ships a few lessons at a time (D-01, D-04). A flat list of lessons gives no sense of where a stretch starts or ends, and no place for a chapter wrap-up (D-21) or a rolling release by chapter.
- The two meanings must not be confused in files, code or copy.

## Decision

1. **Two names, two files.** In the spec and the paths, `chapter` keeps meaning the brief Part (ADR 0011, frozen). A study chapter, a short group of lessons the learner studies together, is defined only in `content/tracks/<track>/chapters.json`. In UI words, "Part A" is the Part and "Chapter 1: The pitch" is the study chapter.
2. **`chapters.json` (v1).** `schemaVersion`, `track`, `chapterCount` (how many the track will have, 1 to 12), and `chapters`: each with a frozen kebab `id`, a `title` of at most 32 characters, `concepts`, `lessons` in study order and an optional `end` block (wrap-up mission, two-sentence task, scout prompt with a model answer). The JSON Schema is `schemas/chapters.schema.json`, its Zod mirror `src/schemas/chapters.ts`, kept aligned by `schemas/schemas.test.ts`. Only Track 1 has a file for now; the schema names that track.
3. **The file lists only chapters whose lessons exist.** A chapter is added with its first lesson (8.1 and 8.2 append chapters additively). A chapter's status is derived, never stored: it is shipped when every lesson it lists is shipped.
4. **Chapter ids freeze once shipped**, as lesson ids do. Titles, concepts, lesson lists and `end` stay editable until a later record says otherwise.
5. **Lazy module, never the shell.** The build exposes `virtual:tnk-chapters/<track>` for each track that has a file. The module lists, for each chapter with an included lesson, its title and included lessons only, and the first chapter with no included lesson by title alone; later empty chapters are left out. The shell holds one loader per such track (`chapterModules`) and nothing of any chapter. The part page imports the module through its route loader. A file that breaks its schema stops the build and the dev server, naming the file and the first issue.
6. **Rolling release by chapter (D-04).** The first chapter with no shipped lesson shows its title with the neutral "Coming next" badge and no rows; nothing counts down or promises a date.

Reversibility: costly. Chapter ids and the file layout sit in later gates (coverage rules, wrap-up storage, the frozen lock), so undoing the split after those ship means migrating them all.

## Consequences

- `/tracks/t01-the-game/part-a` renders "Chapter {n}: {title}" sections with "{k} lessons, about {m} min." and their rows. A track with no `chapters.json` renders its plain lesson list as before. A lesson of the part that sits in no chapter follows the sections as a plain row.
- If the chapters module fails to load, the page says "The chapter list didn’t load" and names the next step (`npm run validate`). An invalid file never reaches that state in a build: it stops the build and CI.
- Watch Gym mission order reads the same file (a mission names its `chapterId`), so curriculum order and mission order agree.
- Coverage rules (every Track 1 concept in one lesson), the complete `end` block, frozen chapter ids and the chapter wrap-up page come in later plans of this phase; none needs a schema change.
- Contributors write "Part" for the spec field and "chapter" for the study group in copy and docs.

## Alternatives

- **Reuse the spec field `chapter` for study groups.** Refused: ADR 0011 freezes it as the brief Part, and shipped lessons already carry it in their folder path.
- **One Part per study chapter.** Refused: the concept map's Parts follow the brief, not a study rhythm; Part A alone is far too long for one sitting.
- **A `studyChapter` field in every `lesson.json`.** Rejected: it would change a frozen schema for every lesson and scatter the grouping across files; one file per track keeps order, titles and wrap-ups in one place.
- **Ship the chapter list inside the shell.** Rejected: the shell budget (ADR 0013, ADR 0026) grows by an index entry per lesson at most, and an unshipped chapter title must not reach a chunk.

Sources: ADR 0011, ADR 0026, `.planning/phases/08-track-1-watch-gym-level-1/08-CONTEXT.md` (D-01, D-02, D-04), `08-UI-SPEC.md` (Track 1 part page with chapters).
