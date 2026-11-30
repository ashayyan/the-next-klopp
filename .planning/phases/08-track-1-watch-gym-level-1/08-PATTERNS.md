# Phase 8: Track 1 & Watch Gym Level 1 (Phase 8 slice) - Pattern Map

**Mapped:** 2026-11-30
**Files analyzed:** 38 new/modified (Phase 8 slice only: foundations, WG schema/fixtures, recipe, pitch-explorer, WG player/panel/routes/low-energy, Chapters 1-2, chapter ends)
**Analogs found:** 34 / 38 (4 use 08-RESEARCH patterns)

All analog paths are git-tracked (checked with `git ls-files`). Conventions from `05-PATTERNS`, `06-PATTERNS`, `07-PATTERNS` carry forward and are not repeated: erasable-TS scripts, JSON Schema + Zod mirror + parity test (`schemas/schemas.test.ts`, `schemas/fixtures/*.fixtures.json`), `runOnce` rules + `content/_fixtures/invalid/<rule-id>/`, tokens-only UI, node-only Vitest, oracle per interaction, golden lesson = `content/tracks/t01-the-game/part-a/pitch-dimensions/`. See `07-PATTERNS.md` sections "Golden lesson", "Zod mirror shape", "runOnce rule", "Interaction registration", "Never-throw Dexie access", "Separate verifier record" for the excerpts. 08-RESEARCH Patterns 1-14 stay authoritative for design. Notes on slice: `offside-line`, Chapters 3-6, board, timeline, formations, T0-06 belong to 8.1/8.2 and are NOT mapped here.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `scripts/lib/content/vite-plugin.ts` (O(1) shell index; `virtual:tnk-lesson-meta/<id>`, `virtual:tnk-track1`, `virtual:tnk-watch-gym`) | config/build | transform | itself: `renderModule`, `summaryOf`, `renderSpecModule`, `SPEC_VIRTUAL_PREFIX` | exact |
| `scripts/content/*growth*.test.ts` (synthetic N-lessons growth test) | test | batch | `scripts/content/selection.test.ts` + `tests/walker/perf.ts` | role-match |
| `.github/workflows/ci.yml` + `playwright.walker.config.ts` (shards, gate job named `build`) | config | batch | itself, `build` job l.69-94 | exact |
| `docs/decisions/0022..0026-*.md` | doc | n/a | `docs/decisions/0021-inkworks-layer-phase-7-visuals.md`, `0020-pfsa-list-own-unit.md` | role-match |
| `content/tracks/t01-the-game/chapters.json`, `schemas/chapters.schema.json`, `src/schemas/chapters.ts` | model/content | transform | `schemas/activities.schema.json`, `src/schemas/activities.ts` | exact |
| `scripts/lib/content/rules/chapters.ts` (+ `chapter-end`, `chapters-verified`; register in `rules/index.ts`; invalid fixtures) | rule | transform | `scripts/lib/content/rules/activities.ts` | exact |
| `scripts/lib/content/rules/activities.ts`, `schemas/activities.schema.json`, `src/schemas/activities.ts` (generalise per track; extend route enum) | rule/model | transform | itself | exact |
| `scripts/lib/content/contentHash.ts`, `verify-content.ts` (kinds `chapters`, `watch-gym`) | utility | transform | itself (`ContentKind`) | exact |
| `scripts/content/freeze.ts`, `check-frozen.ts` (chapters + missions sections) | utility | batch | itself (placement/roleCards sections) | exact |
| `src/progress/schema.ts` (`chapterEnds` setting; `UnitKind` + `lastUnit.kind` + `"watch-gym"`, `"chapter-end"`), `src/progress/studyDays.ts`, `schemas/progress-export.schema.json` | model | CRUD | itself (`placement`/`goals` additions in Phase 7) | exact |
| `src/scene/playback/store.ts` (window + `createClock` core) | service (store) | event-driven | itself | exact |
| `src/schemas/watchGym.ts`, `schemas/watch-gym.schema.json` | model | transform | `src/schemas/glossary.ts` + `schemas/glossary.schema.json` | exact |
| `content/_fixtures/watch-gym/{l2..l5}.json` + schema test | test fixture | transform | `content/_fixtures/fx-a-goal-in-ten-actions/` (folder layout), `schemas/fixtures/*.fixtures.json` | role-match |
| `scripts/lib/content/rules/watch-gym.ts` (Level 1 rules, `watch-gym-verified`, `own-clip` id ban) | rule | transform | `scripts/lib/content/rules/activities.ts` | exact |
| `content/watch-gym/level-1/<id>/{mission.json,verification.json}` | content | request-response | `content/_fixtures/fx-a-goal-in-ten-actions/verification.json` | role-match |
| `src/watch-gym/grade.ts` (`missionAnswerToTapItem`, attempt mapping) | utility (pure) | transform | `src/interactions/tap-pitch/grade.ts` | exact |
| `src/watch-gym/{WatchGymPlayer,MissionCard,ClipStage,PitchPanel,RevealPanel,LocalClipPicker}.tsx` | component | event-driven | `src/interactions/tap-pitch/TapPitch.tsx`, `TapPitchFallback.tsx`, `src/scene/playback/PlaybackBar.tsx` | role-match |
| `src/watch-gym/select.ts` (`nextClip`) | utility (pure) | transform | `src/progress/session.ts` | exact |
| `src/progress/session.ts` (+ `clip` kind) and `/session` page | service (pure) | request-response | itself | exact |
| `src/routes.ts` (`/watch-gym`, `/watch-gym/:missionId`, wrap route) + `routes.test.ts` | route | request-response | itself l.17-75 | exact |
| `src/routes/watch-gym/*` | route | CRUD | `src/routes/review/ReviewPage.tsx`; page shell `src/routes/whats-new.tsx` | role-match |
| `src/routes/tracks/{ChapterPage,WrapRow,WrapPage}.tsx` | route/component | CRUD | `src/routes/tracks/ChapterPage.tsx`, `LessonRow.tsx` | role-match |
| `src/interactions/pitch-explorer/{PitchExplorer.tsx,model.ts,model.test.ts}` | component + pure | event-driven | `src/interactions/pitch-size/{PitchSize.tsx,model.ts}` | role-match |
| `src/interactions/registry.ts`, `schemas.ts` (`pitchExplorerProps`) | registry | n/a | itself l.42-124 | exact |
| `tests/oracles/pitch-explorer.ts` + `index.ts` | test (oracle) | event-driven | `tests/oracles/pitch-size.ts` | exact |
| `src/pitch/glyphs/lawRegistry.ts` (ADR 0023 glyphs) | registry | n/a | `src/pitch/glyphs/answerRegistry.ts`, `sizeRegistry.ts` | exact |
| `pipeline/src/klopp_pipeline/recipes/wyscout_moments.py` + registry entry | service (recipe) | transform | `recipes/wyscout_goal.py` | exact |
| `pipeline/tests/test_recipe_wyscout_moments.py` | test | transform | `pipeline/tests/test_recipe_wyscout.py` + `synthetic.py` | exact |
| `pipeline/clips/moments.json` | config | batch | `pipeline/sources.allow.json` style (allow-list JSON) | partial |
| `tests/walker/{watch-gym,wrap}.spec.ts`, profiles | test | event-driven | `tests/walker/layers.spec.ts`, `manifest.ts` | role-match |
| `content/tracks/t01-the-game/part-a/<ch1-2 lessons>/` (~9 lessons) | content | request-response | `content/tracks/t01-the-game/part-a/pitch-dimensions/` | exact |
| `content/tracks/t04-watch-gym/part-a/one-question-clips/` | content | request-response | same golden lesson | exact |
| `content/whats-new.json`, `content/glossary.json`, `content/frozen.lock.json` | content | n/a | themselves | exact |
| Authored scenes home (`content/scenes/*.json`, `virtual:tnk-scene/<id>`) | model/content | transform | `src/scene/fixtures/authored.json` + `renderSpecModule` | partial |
| Local `<video>` adapter (`ClipStage`) | component | streaming | none (native `<video>`) | none |
| Windowed scene clock UI reuse | component | event-driven | `src/scene/playback/PlaybackBar.tsx` | role-match |

## Pattern Assignments

### `scripts/lib/content/vite-plugin.ts` (config, transform) - Pattern 1, O(1) shell

**Analog:** itself. The shell cost is `renderModule` (l.534-558) emitting every per-lesson array into one module, and `summaryOf` (l.576-597).

```ts
// vite-plugin.ts l.534-558 (the growth source: all of these are per-lesson)
return [
  `export const lessons = ${JSON.stringify(lessons)};`,
  `export const loaders = {...};`,
  `export const specs = {...};`,
  `export const sources = ${JSON.stringify(data.sources)};`,
  `export const citations = ${JSON.stringify(data.citations)};`,
  `export const glossary = ${JSON.stringify(data.glossary)};`,
  `export const stepHeadings = ${JSON.stringify(data.stepHeadings)};`,
  ...
```
**Copy the split already done in 07-19:** per-lesson lazy module via prefix constant, `resolveId` + `load`:
```ts
export const SPEC_VIRTUAL_PREFIX = "virtual:tnk-lesson-spec/";       // l.58
export function renderSpecModule(lesson: DiscoveredLesson): string { // l.601
  const entry = { ...lesson.spec, fixture: lesson.fixture, dir: lesson.dir };
  return `export default ${JSON.stringify(entry)};\n`;
}
// resolveId l.671: if (id.startsWith(SPEC_VIRTUAL_PREFIX)) return `\0${id}`;
// load l.676: only an included lesson has a module; any other id throws (no chunk, no leak)
```
Add `META_VIRTUAL_PREFIX = "virtual:tnk-lesson-meta/"` the same way (headings, citations, source slice, glossary slice per lesson), plus a per-track `virtual:tnk-track1` and `virtual:tnk-watch-gym` built like `START_VIRTUAL_ID` (`readDataFiles` + `selectContent(status, mode)` l.700-720). Extend the dev-server invalidation loop (`idToModuleMap`, l.660-667) to the new prefixes. Keep `summaryOf` fields to the O(1) index list in Pattern 1.

### `.github/workflows/ci.yml` + `playwright.walker.config.ts` (config, batch) - Pattern 2

**Analog:** itself. Keep job key `build` (ADR 0007).
```yaml
build:                                   # ci.yml l.69-84
  runs-on: ubuntu-24.04
  timeout-minutes: 20
  container: { image: mcr.microsoft.com/playwright:v1.65.1-noble }
  steps: [ checkout, setup-node, npm ci, npx vite build, node scripts/check-bundle.ts,
           node scripts/content/build-fixtures.ts, npx playwright test -c playwright.walker.config.ts ]
```
```ts
// playwright.walker.config.ts l.15
workers: ci ? 1 : undefined,
```
Plan: matrix job `walker` with `--shard=${{ matrix.shard }}/4` (same Playwright image, same steps, `HOME: /root`, artifact name suffixed by shard), then a tiny `build` job `needs: [walker]` + `if: always()` that fails unless `needs.walker.result == 'success'`. Pin actions by the SHA already used in the file. Reporter for shards: `blob`.

### `src/schemas/chapters.ts` + `schemas/chapters.schema.json` + `content/tracks/t01-the-game/chapters.json` (model, transform)

**Analog:** `src/schemas/activities.ts` (strictObject, local helpers, array `.refine` for unique ids, no `./contracts.ts` import) and `schemas/activities.schema.json` (`$ref` to `common.schema.json#/$defs/kebabId`, `$comment` states frozen/additive).
```ts
// activities.ts l.17-44
const kebabId = z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const activitySchema = z.strictObject({
  id: kebabId, title: z.string().min(1).max(40), route: z.enum(ACTIVITY_ROUTES), concept: kebabId,
  durationMin: z.number().int().min(1).max(60).optional(),
});
export const activitiesSchema = z
  .strictObject({ schemaVersion: z.literal(1), activities: z.array(activitySchema).max(12) })
  .refine((v) => new Set(v.activities.map((a) => a.id)).size === v.activities.length,
    { message: "activity ids must be unique", path: ["activities"] });
```
Body shape: 08-RESEARCH Pattern 3 sketch. Add the pair to `schemas/schemas.test.ts` and a `schemas/fixtures/chapters.fixtures.json`.

### `scripts/lib/content/rules/chapters.ts` (rule, transform)

**Analog:** `scripts/lib/content/rules/activities.ts`. Copy: `rawEntries(text)` raw-JSON read so a bad id is reported by name; `lineIn(text, id)`; report a schema-broken file once (`input.data === null`) only when no named issue was found; `runOnce` via `RuleEntry`.
```ts
function activities(ctx: RuleContext): Issue[] {            // l.56-89
  const input = ctx.activities;
  if (input === null) return [];
  const add = (line: number, message: string) =>
    issues.push({ file: input.file, line, ruleId: "activities", message });
  ...
  if (issues.length === 0 && input.data === null)
    add(1, `${FILE} does not match schemas/activities.schema.json: ${schemaProblem(input.text)}. ...`);
}
const none = (): Issue[] => [];
export const activitiesRules: readonly RuleEntry[] = [{ id: "activities", run: none, runOnce: activities }];
```
Rules to add (ids): `chapters` (lesson exists in track; each Track 1 concept in exactly one shipped lesson), `chapter-end` (mission exists and shares a chapter concept; prompt <=25 words, scout <=30 words, 2-3 model answers each sourced), `chapters-verified`. Add `loadChapters` in `scripts/lib/content/context.ts` copying `loadGlossary`/`loadActivities` (file absent gives `null`). Invalid fixtures `content/_fixtures/invalid/chapters-*/{expected.txt,chapters.json,lesson.json,lesson.mdx}`. For `activities.ts` generalisation: replace `const FILE = ...t00-start-here/activities.json` with per-track discovery and widen `ACTIVITY_ROUTES` (`/watch-gym`) in BOTH the Zod mirror and the JSON Schema `"route": { "enum": [...] }`.

### `src/progress/schema.ts`, `studyDays.ts`, `schemas/progress-export.schema.json` (model, CRUD)

**Analog:** itself. Additions are enum/union widenings.
```ts
// schema.ts l.55  (add the two kinds additively)
kind: z.enum(["lesson-screen", "review", "short-session", "placement"]),
// studyDays.ts l.10
export type UnitKind = "lesson-screen" | "review" | "short-session" | "placement";
```
New settings row follows the `placement`/`goals` entries in the settings union: `z.strictObject({ key: z.literal("chapterEnds"), value: z.strictObject({ version: z.literal(1), done: z.record(kebab, instant) }) })`. Use the file-local `kebab`/`instant`/`id` helpers (l.30-38); do NOT import `src/schemas/contracts.ts` (lazy-chunk rule, schema.ts l.7-8). Notes rows: `lessonId: "wrap:<chapterId>"`, `stepId: "explain"|"scout"` fit `noteRowSchema` (`id` has no regex) - verify the export JSON Schema id is unpatterned first (A2), else use `wrap-<chapterId>`. Watch-gym attempts need NO change (kind already at l.264-273, `payload.clipId/tap/errorM`). Grep every reader of `lastUnit.kind` and add a branch (Pitfall 8). Keep `no-streak.test.ts` / `copy-lint.test.ts` green; add `src/watch-gym` to the copy-lint scope table (analog: the second table added in 07).

### `src/scene/playback/store.ts` (service/store, event-driven) - window + generic clock

**Analog:** itself. Today `clockFor(scene)` (l.60-67) and `moveTo` clamp (`clamp(t, 0, duration)`, l.73) and `tick` end at `duration` (l.133-152).
```ts
export function createPlaybackStore(scene: Scene, options: { motion: MotionMode }): StoreApi<PlaybackState> {
  const clockFor = (s: Scene) => ({ t: 0, duration: sceneDuration(s), keyframes: keyframeTimes(s), playing: false, ended: false, holdMs: 0 });
  return createStore<PlaybackState>()((set, get) => {
    const moveTo = (t: number) => {
      const { duration } = get();
      const next = clamp(t, 0, duration);
      set({ t: next, playing: false, ended: duration > 0 && next >= duration, holdMs: 0 });
    };
```
Add `options.window?: { from: number; to: number }`: `t` starts at `from`, clamp to `[from, to]`, `keyframes` filtered to the window (plus `from`/`to`), `finish()` sets `t: to`, `replay()` sets `t: from`, `first()`/`last()` use the window. Keep the zustand `createStore` factory style (no module singleton). Extend `store.test.ts` (tick in node, no timers). Only factor out `createClock` if 8.2 needs it; not required in this slice.

### `src/schemas/watchGym.ts` + `schemas/watch-gym.schema.json` (model, transform)

**Analog:** `src/schemas/glossary.ts` (same local helpers). Body: 08-RESEARCH Pattern 4 sketch (`z.discriminatedUnion("kind", [tap-point, pick-player, pick-zone, choice])`; Level 1 limits are validator rules, not schema). `pick-zone` encodes `cells` as `c<col>-r<row>` using `cells.ts`.

**Pick-zone / cell source** (`src/interactions/tap-pitch/cells.ts` l.14-32): `CELL_COLUMNS` (6), `CELL_ROWS` ("left wing", "left of centre", "right of centre", "right wing"), `Cell {col,row}`, `cellOf(p, attack)`. A "which flank" answer is the whole row across 6 columns plus `zoneName`.

Fixtures: four files under `content/_fixtures/watch-gym/` have no `lesson.json`, so `discover.ts` skips them (07 note). The loader for `virtual:tnk-watch-gym` must exclude `_fixtures` in study/Vercel builds (rule `fixture-leak`). Test: `src/schemas/watchGym.test.ts` parses each fixture and round-trips each question through `attemptRowSchema.parse` (mapping table in Pattern 4).

### `scripts/lib/content/rules/watch-gym.ts` (rule, transform)

**Analog:** `rules/activities.ts` (above). Rule ids from UI-SPEC terminal copy: level-1 shape (one question, `askAt: "before"`, window 10-30 s inside the scene duration read from `public/data/catalog.json`, `format: "clip"`, allowed answer kinds), `watch-gym-fallback`, `watch-gym-league` (ADR 0008: non-PL never says Premier League), `watch-gym-sources` (reuse `source-suitable`), `watch-gym-verified`, own-clip id ban. Same `runOnce`, per-mission raw reads.

### `src/watch-gym/grade.ts` (utility, transform)

**Analog:** `src/interactions/tap-pitch/grade.ts`: reuse, do not re-implement. Exports to import: `gradeTap(item, tap)` (l.176), `gradeCell(item, cell)` (l.191), `gradeZone` (l.208), `toleranceOf` (l.45), `describeGap(result, item)` (l.237), `DEFAULT_TOLERANCE_M` (l.18), `attackOf`. Write `missionAnswerToTapItem(answer): TapPitchItem` adapter and `toAttemptRow(mission, question, result)` implementing the Pattern 4 mapping (clipId = mission id, itemId = question id, `tap` + `errorM` for tap-point, `choiceId` for zone/player/choice, "shown" = `correct:false` with neither). Pure, node-testable, imported by component and oracle (Shared Pattern "pure module").

### `src/watch-gym/*.tsx` (component, event-driven)

**Analog:** `src/interactions/tap-pitch/TapPitch.tsx` (tap + cell grading on the Pitch, `data-interaction-readout` role="status", `onDone` from a layout effect, see 07-PATTERNS "Component contract") and `TapPitchFallback.tsx` (cell/radio text version = the `choice` fallback). Clock UI: `src/scene/playback/PlaybackBar.tsx` + `keys.ts` + `loop.ts` driven by the windowed store. Reveal draws `answer-yours`/`answer-key`/`gap` from `src/pitch/glyphs/answerRegistry.ts` (ADR 0014; the registry ids are `answer-yours`, `answer-key`, `gap`, `callout`; CONTEXT text says `answer-correct`, use the registry id). Local adapter: native `<video>` (no analog), `URL.createObjectURL`, revoke on unmount, `playbackRate` for 0.25/0.5, same `{ currentTime, seek, play, pause, duration }` interface as the store wrapper; CSP already has `media-src 'self' blob:`. Only one `[data-primary]` per state (walker rule).

### `src/progress/session.ts` + `src/watch-gym/select.ts` (service, request-response) - WG-03

**Analog:** `src/progress/session.ts` itself. Add the `clip` kind and one rule between due and lesson:
```ts
export type SessionContent =                         // l.32-35
  | { kind: "due"; ids: string[] }
  | { kind: "lesson"; lessonId: string }
  | { kind: "early"; ids: string[] };
export function sessionContent(input: SessionInput): SessionContent | null {   // l.61
  const due = lowestFirst(input.due, MAX_DUE);
  if (due.length > 0) return { kind: "due", ids: due };
  // NEW: if (input.nextClip) return { kind: "clip", missionId: input.nextClip };
  if (input.nextLesson && isLowEffort(input.nextLesson)) { return { kind: "lesson", lessonId: input.nextLesson.id }; }
```
Add `nextClip: string | null` to `SessionInput`; pure, free of schema/store/scheduler (file header rule: home reads it without growing the shell). `nextClip(order, lastPlayed)` in `src/watch-gym/select.ts`: see 08-RESEARCH "Next clip (pure)". Test: no due + clip -> clip; no clip -> lesson (existing order kept); due wins. Update `/session` page switch and `homeSnapshot` hand-read (no zod on home).

### `src/routes.ts` + route modules (route, request-response)

**Analog:** `src/routes.ts` l.17-75; copy the lazy pattern:
```ts
{
  path: "/tracks/:trackId/:chapterId",
  lazy: async () => {
    const mod = await import("./routes/tracks/ChapterPage.tsx");
    return { loader: mod.loader, Component: mod.default };
  },
},
```
Add `/watch-gym`, `/watch-gym/:missionId`, `/watch-gym/own-clip` (declare before `:missionId`), `/tracks/:trackId/:chapterId/chapters/:endId/wrap`; update the URL-surface header comment and `routes.test.ts`. Page shell for new pages: `AppBar` + `<main id="content" tabIndex={-1} className={SHELL_MAIN}>` + `h1` with `usePageTitle` (see 07-PATTERNS "route"). Loader reads progress before first render, never throws (`ChapterPage.loader` = `readListProgress()`).

### `src/routes/tracks/ChapterPage.tsx` + `WrapRow`/`WrapPage` (route/component)

**Analog:** `ChapterPage.tsx` (loader + `ChapterPageView`, `findTrack`/`findPart`/`chapterLessons`, `RowList`, `LessonRow`, `NotFoundLayout`). Render chapter sections only when the track has a chapters module (lazy import, never in shell). `WrapRow` copies `LessonRow` structure. Not found handled as `NotFoundLayout`; params compared with ids, echoed as text only (threat T-05-46).

### `src/interactions/pitch-explorer/*` (component + pure model, event-driven)

**Analog:** `src/interactions/pitch-size/{PitchSize.tsx, model.ts, model.test.ts}` + `tests/oracles/pitch-size.ts`.
- Root `data-pitch-explorer=""`, `data-done`, driver value as a data attribute (`data-marking`) the oracle reads (as `data-length`/`data-width` in pitch-size).
- Pure `model.ts` imported by component, oracle, tests; Law 1 values from `LAW1` in `src/pitch/geometry.ts` (l.20-31), never retyped and never `goalDrawDepth`:
```ts
export const LAW1 = { goalWidth: 7.32, goalAreaDepth: 5.5, goalAreaWidth: 18.32, penaltyAreaDepth: 16.5,
  penaltyAreaWidth: 40.32, penaltyMarkDistance: 11, centreCircleRadius: 9.15, penaltyArcRadius: 9.15,
  cornerArcRadius: 1, goalDrawDepth: 2 } as const;
```
- Unit test: each `LAW1` value equals its registry excerpt (`src-ifab-laws-2026-27#law1-*`).
- Tap targets and stepper: `useDraggableEntity`'s `onTap`; steppers via `src/ui/Field.tsx`; registry `fallback: "same"` (steps in Law 1 order are always visible).
- Registry entry (registry.ts l.100-107 pattern):
```ts
{ id: "pitch-explorer", props: pitchExplorerProps,
  component: lazyInteraction(() => import("./pitch-explorer/PitchExplorer.tsx")),
  fallback: "same", oracle: "tests/oracles/pitch-explorer.ts" },
```
- Props in `schemas.ts` (pure Zod, no word counter). Oracle: export `complete(d, props, ctx)` and `assertDone(page, props, ctx?)`; pointer branch clicks, keyboard branch `d.tabTo` + `d.press`; assert the readout text equals what `model.ts` says (as pitch-size's `assertDone`). Register `"pitch-explorer": pitchExplorer` in `tests/oracles/index.ts`.

### `src/pitch/glyphs/lawRegistry.ts` (registry) - ADR 0023

**Analog:** `src/pitch/glyphs/answerRegistry.ts`: typed id union, `ANSWER_GLYPHS` list in legend order, `sample` component drawn in a 32 x 20 swatch, words change only by decision record; components in a sibling `*Glyphs.tsx`. Legend takes the new list (look at `src/pitch/legend/`). Reuse existing glyphs first (D-39).

### `pipeline/src/klopp_pipeline/recipes/wyscout_moments.py` (service, transform)

**Analog:** `recipes/wyscout_goal.py` (339 lines). Reuse: `RECIPE_NAME`, `SOURCE_IDS`, `LICENCE`, `ATTRIBUTION`, `walk_chain`, `chain_to_scene`, `_entities`, `kebab`, `RecipeError`, `standardise.load_wyscout_match`, and the thin `build_scene(extract, config)` / `build(raw_root, offline, allow)` pair:
```python
def build_scene(extract, config=None) -> Scene:      # l.321
    config = config or WyscoutGoalConfig()
    dataset = standardise.load_wyscout_match(extract, orientation=orientation)
    events = list(dataset.events)
    index = next((i for i, e in enumerate(events) if e.event_id == config.shot_event_id), None)
    if index is None: raise RecipeError(f"shot event {config.shot_event_id} is not in match {config.match_id}")
def build(raw_root, offline, allow=None) -> Scene:   # l.334
    extract = standardise.wyscout_match_extract(MATCH_ID, raw_root=raw_root, offline=offline, allow=allow)
```
Register next to `wyscout_goal` in `recipes/__init__.py` `_registry()` (name, `source_id="wyscout"`, `dataset="wyscout"`, `build`, `extract_ids`). `Builder` returns ONE `Scene`; a many-scene recipe needs a small additive extension (a `build_many` returning a list, or one Recipe entry per moment) - decide in the plan; keep versions immutable and hashed, new version dir under `public/data/wyscout/`, catalog entry. Moments file resolves event by checkable facts (Pattern 14 option A) and fails loudly on 0 or 2 matches. Constraints: scene event union has no restart subtype, so state the restart in prompt/reveal text. Agents never run python.

### `pipeline/tests/test_recipe_wyscout_moments.py` (test)

**Analog:** `pipeline/tests/test_recipe_wyscout.py`: `import synthetic as syn`, `standardise.build_extract(syn.MATCH_ID, events_zip=syn.events_zip(...), matches_zip=syn.matches_zip(), players_json=..., teams_json=...)`, `RECIPES` registry check, `dump_scene`. No fixture recording, no network.

### `content/tracks/t01-the-game/part-a/<lesson>/` and `content/tracks/t04-watch-gym/part-a/one-question-clips/` (content)

**Analog:** `content/tracks/t01-the-game/part-a/pitch-dimensions/{lesson.json,lesson.mdx,verification.json}` (see 07-PATTERNS "Golden lesson" for spec header, scene step, predict+reveal pair, `<Step>`, `<Rule source="src-ifab-laws-2026-27" law="Law N">`, `<Stat data=...>`, `<Visual scene=... at=...>`). Every lesson plan cites `docs/lesson-playbook.md`. Constraints: `<Rule>` only on `src-ifab-laws-2026-27` (only entry with `effective_date`; Pitfall 2) or fix `src-ifab-offside` in research sources and rebuild registry; PL rules are `<Fact>`; durationMin >= 5; prerequisites only on already-shipped lessons (Pitfall 10: ship the Watch Gym intro after `pitch-markings`); real PL do-step uses the published scene `wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json` until the data run lands; `status: "draft"` first; verifier `--model claude-opus-5-5` for regulation.

### `content/watch-gym/level-1/<id>/` (content)

**Analog:** golden-lesson folder + `verification.json` record shape (`content/_fixtures/fx-a-goal-in-ten-actions/verification.json`). Ids frozen via `content:freeze`; windows of the Sané scene per Pitfall 7: `[0, 12]`, `[6, 18.97]`, `[8.5, 18.97]`; shot-origin question uses `tap-point` tolerance >= 3 m; no off-ball or Liverpool questions.

### `tests/walker/{watch-gym,wrap}.spec.ts` (test)

**Analog:** `tests/walker/layers.spec.ts` + `readManifest()` in `tests/walker/manifest.ts`; profile JSONs (`wg-fresh`, `wg-some-played`, `wg-all-played`, `chapter1-done`, `low-energy-clip`). Update existing profile expectations when a clip ships (Pitfall 11); never remove an assertion. Fix the `legend.spec.ts:36` race first (wait for entries before counting).

## Shared Patterns

### JSON Schema + Zod mirror + parity
**Source:** `schemas/activities.schema.json`, `src/schemas/activities.ts`, `schemas/schemas.test.ts`, `schemas/fixtures/activities.fixtures.json`
**Apply to:** chapters, watch-gym, `chapterEnds` setting, widened activity route enum. Hand-written Zod 4 mirror, `z.strictObject`, `schemaVersion: z.literal(1)`, additive only, unique-id `.refine` for arrays.

### Validator `runOnce` rule + invalid fixture
**Source:** `scripts/lib/content/rules/activities.ts` l.8-95
**Apply to:** `chapters`, `chapter-end`, `watch-gym-*`, `*-verified`. Raw-JSON entry read, `lineIn`, one schema-broken report, `const none = (): Issue[] => []`, `RuleEntry` with `run: none, runOnce`. Messages say what to fix in one line with file and line.

### Pure module imported by component, oracle and tests
**Source:** `src/interactions/tap-pitch/{grade,cells}.ts`, `src/interactions/pitch-size/model.ts`
**Apply to:** `pitch-explorer/model.ts`, `src/watch-gym/grade.ts`, `select.ts`. No React/Dexie/zod in the pure file; walker oracle imports it so UI and oracle cannot disagree.

### Interaction registration
**Source:** `src/interactions/registry.ts` l.100-107 (pitch-size entry), `tests/oracles/index.ts`
**Apply to:** `pitch-explorer`. `registry.test.ts` fails an entry with no oracle.

### Never-throw Dexie access, validate before write
**Source:** `src/progress/settings.ts` l.27-56 (`getSetting`/`putSetting`: `settingRowSchema.safeParse`, try/catch, default on failure)
**Apply to:** `chapterEnds` read/write helper (own helper like `queueOf`, not `SettingValues`), watch-gym attempt writes (copy one-transaction shape of `recordAnswer` in `src/progress/answers.ts`; Watch Gym never creates FSRS cards).

### Lazy per-id virtual module with leak guard
**Source:** `scripts/lib/content/vite-plugin.ts` l.58, l.601-605, l.671-690
**Apply to:** per-lesson meta, track, watch-gym, authored-scene modules. Prefix const, `\0`-resolved id, `load` throws for ids not included in this build.

### Copy lint and no-streak
**Source:** `src/progress/copy-lint.test.ts`, `src/progress/no-streak.test.ts`
**Apply to:** all new strings in `src/watch-gym/**`, `src/routes/**`, `src/interactions/**`; add `src/watch-gym` to scope. Avoid "behind", "missed", "overdue", "streak", "consecutive" (use "Not ahead of the ball").

### Separate verifier record
**Source:** `content/_fixtures/fx-a-goal-in-ten-actions/verification.json`; `node scripts/content/verify-lesson.ts --worksheet <id>` then `--record`
**Apply to:** new lessons, missions (`--record watch-gym/<id>`), chapters (`chapters/<chapterId>`). Author is never the verifier; Opus when `<Rule>`/`<Stat>` present.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| Local `<video>` adapter inside `ClipStage` | component | streaming | No video element exists in the app; native `<video>` + object URL per ADR 0008/D-30, CSP already allows `blob:` media |
| `content/scenes/*.json` + `virtual:tnk-scene/<id>` (authored scene home, ADR 0024) | model/content | transform | No lesson has used an `authored` scene; `dataRef` regex requires a catalog path; use `src/scene/fixtures/authored.json` for shape and `renderSpecModule` for the lazy module |
| `pipeline/clips/moments.json` | config | batch | No committed moment list exists; model on `pipeline/sources.allow.json` JSON style and Pattern 14 option A |
| Multi-scene recipe output (`build_many`) | service | batch | `Builder` protocol returns one `Scene`; small additive extension needed |

## Metadata

**Analog search scope:** `scripts/lib/content/`, `src/scene/playback/`, `src/interactions/{tap-pitch,pitch-size}/`, `src/progress/`, `src/schemas/`, `src/pitch/glyphs/`, `src/routes/`, `tests/oracles/`, `tests/walker/`, `pipeline/src/klopp_pipeline/recipes/`, `pipeline/tests/`, `.github/workflows/`, `schemas/`.
**Files scanned:** ~60 tracked paths listed, 22 read in full or in part.
**Pattern extraction date:** 2026-11-30
