# Phase 6: Learner Experience & Progress - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 38 new/modified
**Analogs found:** 33 / 38 (5 have no repo analog; use 06-RESEARCH patterns)

All analog paths below were checked with `git ls-files` (tracked). Conventions from `05-PATTERNS.md` (erasable-TS CLI scripts, JSON Schema + Zod parity, `--check` generators, tokens-only UI, literal Tailwind class tables, node-only Vitest with `renderToStaticMarkup`, no jsdom) carry forward and are not repeated. Line numbers are from files read this session.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `src/interactions/tap-pitch/TapPitch.tsx` | component | event-driven | `src/interactions/drag-player/DragPlayer.tsx` | role-match |
| `src/interactions/tap-pitch/TapPitchFallback.tsx` | component | event-driven | `src/interactions/drag-player/DragTable.tsx` | exact |
| `src/interactions/tap-pitch/{grade,cells}.ts` (+ tests) | utility (pure) | transform | `DragPlayer.tsx` `insideZone` (l.25-29), `src/pitch/drag.ts` | role-match |
| `src/interactions/arrange-shape/ArrangeShape.tsx` | component | event-driven | `DragPlayer.tsx` (`useBoard`, `BoardStage`) | role-match |
| `src/interactions/arrange-shape/ArrangeShapeFallback.tsx` | component | event-driven | `DragTable.tsx` | exact |
| `src/interactions/arrange-shape/{grade,match}.ts` | utility (pure) | transform | none for matching; `insideZone` for shape | partial |
| `src/interactions/registry.ts` (modify: 2 entries) | registry | request-response | itself, l.66-72 | exact |
| `src/interactions/schemas.ts` (modify: 2 props + quiz types) | model (Zod) | transform | itself, `pitchZone`, `dragPlayerProps` | exact |
| `src/schemas/lesson.ts` + `schemas/lesson.schema.json` (quiz types, `skills[]`) | model | transform | `quizItemSchema` l.81-91 | exact |
| `tests/oracles/{tap-pitch,arrange-shape}.ts` + `tests/oracles/index.ts` | test (oracle) | event-driven | `tests/oracles/drag-player.ts`, `quiz-choice.ts` | exact |
| `src/pitch/Pitch.tsx` (add `onPitchClick`), `src/pitch/useDraggableEntity.ts` (add `onTap`) | component/hook | event-driven | `Pitch.tsx` l.196-215 `handlePointerMove` | exact |
| `src/progress/db.ts`, `schema.ts`, `repo.ts` | model/service | CRUD | none in repo (Dexie new) | none |
| `src/progress/clock.ts`, `days.ts` | utility (pure) | transform | `src/content/nextAction.ts` (pure + test) | role-match |
| `src/progress/fsrs.ts` | service (adapter) | transform | none (RESEARCH Pattern 3, 3b) | none |
| `src/progress/{queue,mastery}.ts` | utility (pure) | transform | `src/content/nextAction.ts` | role-match |
| `src/progress/answers.ts` | service | CRUD | none (RESEARCH Pattern 1) | none |
| `src/progress/export.ts` | service (lazy chunk) | file-I/O | none (RESEARCH Pattern 2) | none |
| `src/progress/ProgressProvider.tsx`, `feedbackContext.ts` | provider/store | pub-sub | `src/scene/playback/store.ts` (zustand vanilla factory) | role-match |
| `scripts/lib/feedback/plugin.ts` | config (Vite plugin) | request-response | `scripts/lib/content/vite-plugin.ts`, `vite.config.ts` | role-match |
| `scripts/feedback-import.ts` | utility (CLI) | batch/file-I/O | `scripts/check-immutable.ts` | role-match |
| `src/ui/lesson/ConfusionButton.tsx` (modify: save) | component | event-driven | itself l.21-84 | exact |
| `src/ui/lesson/GlossaryCard.tsx` (drop `whitespace-nowrap`) | component | request-response | itself | exact |
| `src/content/mdx/components.tsx` (add `Term`) | component | request-response | `src/ui/lesson/GlossaryCard.tsx` `GlossaryTerm` | role-match |
| `content/glossary.json`, `schemas/glossary.schema.json`, Zod mirror | content/model | transform | `schemas/source.schema.json` + `src/schemas/contracts.ts` | exact |
| `scripts/lib/content/rules/{glossary,lock-in-count}.ts` (+ register) | utility (rule) | transform | `scripts/lib/content/rules/interactions.ts` | exact |
| `scripts/lib/content/vite-plugin.ts` (glossary slice) | config | transform | itself | exact |
| `src/content/runtime/LessonFrame.tsx` (persist, resume, time left, focus) | component | CRUD | itself l.119-200 | exact |
| `src/content/nextAction.ts` (real progress) | service (pure) | transform | itself | exact |
| `src/routes/home.tsx` (recap, session button) | route | request-response | itself | exact |
| `src/routes/review/*`, `src/routes/progress/*`, session route | route | CRUD | `src/routes/home.tsx`, `src/routes/whats-new.tsx` | role-match |
| `src/routes.ts` + `routes.test.ts` | route | request-response | itself | exact |
| `src/scene/playback/SceneCaption` + `phases[]` | component | event-driven | `src/scene/playback/store.ts` + `SceneEventList.tsx` `describeEvent` | role-match |
| `vite.config.ts` (plugin, `define` app version) | config | n/a | itself l.18-35 | exact |
| `scripts/lib/bundle.ts` / copy lint (banned phrases D-40) | utility | transform | `scripts/lib/bundle.ts` `DEV_ONLY_MARKERS`; `scripts/review/lib.ts` | role-match |
| `tests/walker/profiles/*.json` + walker passes | test | event-driven | `tests/walker/{drivers,passes}.ts` | role-match |
| `tests/walker/perf-budget.json` + ADR | config | n/a | itself (`shellEntryKbGzip`) | exact |
| `vitest` setup shim (FileReader, `self`) | config | n/a | none | none |

## Pattern Assignments

### `src/interactions/tap-pitch/TapPitch.tsx` and `arrange-shape/ArrangeShape.tsx` (component, event-driven)

**Analog:** `src/interactions/drag-player/DragPlayer.tsx`

**Imports** (l.6-15), reuse verbatim paths:
```typescript
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Pitch } from "../../pitch/Pitch.tsx";
import { autoOrientation, type Pt } from "../../pitch/view.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import type { InteractionComponentProps } from "../types.ts";
```
**Core pattern** (l.123-150 `BoardStage`, l.153-186 `useBoard`): export a `BoardStage`-style component and a `useBoard`-style hook from the main file, so the fallback shares them. Build a `Scene` of kind `"board"` (l.64-109) with the target as a `zone` annotation. `onDone` is called once from a **layout effect** so the CTA appears in the same commit as `data-done`:
```typescript
useLayoutEffect(() => {
  if (!done || called.current) return;
  called.current = true;
  onDone();
}, [done, onDone]);
```
Default export signature and root attrs (l.188-207): `export default function X({ props, onDone }: InteractionComponentProps<XProps>)`, root `data-drag-player=""`/`data-done={done ? "true" : undefined}`, readout `<p data-interaction-readout role="status" aria-live="polite" className="text-label">`. New roots use `data-tap-pitch` / `data-arrange-shape`; the oracle keys on these plus `[data-interaction="<id>"]`.
**Drag:** `SceneLayer` takes `draggable`, `onEntityMove`, `onEntityEnd` (l.136-144). `arrange-shape` reuses it for N discs; `tap-pitch` needs the new `onPitchClick` (below).
**Grading:** keep `grade.ts` pure and import it from both the component and the oracle (RESEARCH Pattern 6/7). `insideZone` (l.25-29) is the zone-test template; distance tolerance and gap wording go in `grade.ts`.

### `src/interactions/*/…Fallback.tsx` (component, event-driven)

**Analog:** `src/interactions/drag-player/DragTable.tsx` (l.87-115)

Text version = same `useBoard` hook with `draggable={false}` board plus a table of `NumberInput` rows. Copy the table scaffold (l.32-84: `<caption className="sr-only">`, `th scope`, `NumberInput label={<span className="sr-only">…</span>}`), `clampTyped` (l.17-21) and `TABLE_BOUNDS`. For `tap-pitch`, replace the number inputs with a labelled zone list or the 6 x 4 named-cell grid; for `arrange-shape`, one row per player with a cell select. `ArrangeShapeFallback` widens tolerance to half a cell diagonal and says so (RESEARCH Pattern 7).

### `src/interactions/registry.ts` + `schemas.ts` (modify)

**Analog:** itself. Add two entries in the exact shape of l.66-72:
```typescript
{
  id: "drag-player",
  props: dragPlayerProps,
  component: lazyInteraction(() => import("./drag-player/DragPlayer.tsx")),
  fallback: lazyInteraction(() => import("./drag-player/DragTable.tsx")),
  oracle: "tests/oracles/drag-player.ts",
},
```
Add imports to the import list (l.8-15). In `schemas.ts` reuse `kebabId`, `text(max)`, `metresX`, `metresY`, `pitchZone` (l.9-30) and `z.strictObject`; also add to `INTERACTION_PROPS` map (`"drag-player": dragPlayerProps`, ~l.186) which the validator loads under Node. Keep `schemas.ts` free of React and word counting. `registry.test.ts` fails if props, fallback or oracle are missing.

### `tests/oracles/{tap-pitch,arrange-shape}.ts` + `index.ts`

**Analog:** `tests/oracles/drag-player.ts` (pointer vs keyboard branches, `const SLOT = '[data-interaction="drag-player"]'`, `await root.waitFor()` for the lazy chunk, canonical-to-client conversion via `page.evaluate` through the group's CTM) and `quiz-choice.ts` (`complete(d, props, ctx)` and `assertDone`). Register in `index.ts` (l.5-20):
```typescript
export const ORACLES: Record<string, Oracle<unknown>> = {
  "drag-player": dragPlayer,
  "converter-probe": converterProbe,
};
```
Each oracle exports `complete` and `assertDone`, imports the pure `grade.ts`/`cells.ts` to pick cells (no drift), and covers pointer, keyboard (fallback) paths.

### `src/pitch/Pitch.tsx` + `useDraggableEntity.ts` (additive)

**Analog:** `Pitch.tsx` l.196-215. Copy the inverse-CTM conversion exactly for `onPitchClick`:
```typescript
function handlePointerMove(e: PointerEvent<SVGSVGElement>) {
  if (!onPointerCanonical) return;
  const group = topRef.current?.querySelector<SVGGElement>("[data-canonical-root]");
  const inverse = group?.getScreenCTM()?.inverse();
  if (!inverse) return;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
  onPointerCanonical({ x: p.x, y: p.y });
}
```
Wire as `onClick` (not pointerup) on the top svg, next to `onPointerMove={onPointerCanonical ? handlePointerMove : undefined}` (~l.258). `useDraggableEntity` (l.19-31 options): add optional `onTap?: (p: Pt) => void` fired from `onPointerUp` when not `moved`. Add options, never change existing ones; `drag.test.ts`/`pitch.test.tsx` must keep passing.

### `src/ui/lesson/ConfusionButton.tsx` (modify)

**Analog:** itself. Keep the Popover/trigger markup (l.43-83) and `CONTROL_BASE` classes; replace `HELPER` (l.21) with "Saved on this computer for the build team to read" (D-23), and make "Save note" (l.76-78) call a `saveFeedback(note)` that reads `feedbackContext.getState()`, writes Dexie `feedback` first, then best-effort `fetch("/__tnk/feedback")` with silent failure. Keep gallery-only props (`state`, `initialOpen`, `initialNote`, `portalContainer`, `initialFocus`) so the gallery demos still render.

### `scripts/lib/feedback/plugin.ts` (Vite plugin, request-response)

**Analog:** `scripts/lib/content/vite-plugin.ts` (existing plugin factory returning a `Plugin`, registered in `vite.config.ts` l.34) and the RESEARCH skeleton (`configureServer` + `configurePreviewServer` both set to the same `attach`). Register after `lessonsPlugin()` in `vite.config.ts` l.34. Erasable TS, explicit `.ts` imports. Take a `dir` option; walker passes a temp dir. No `apply` field.

### `scripts/feedback-import.ts` (CLI)

**Analog:** `scripts/check-immutable.ts` shape: header with usage and exit codes, `export function main(argv): number`, `if (import.meta.main) process.exit(main(process.argv.slice(2)));` (l.118), exit 2 on bad args. No Dexie; read JSON, validate with the shared Zod export schema, append to month files. Add `"feedback:import"` to `package.json` scripts.

### Validator rules `glossary-term`, `glossary-definition`, `glossary-sources`, `lock-in-count`

**Analog:** `scripts/lib/content/rules/interactions.ts` (l.1-50) and `rules/index.ts` (Issue/RuleContext/`RULES`).
```typescript
import { countWords } from "../../words.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";
import { stepLineInSpec } from "./structure.ts";
function over(what: string, text: string, limit: number): string | null {
  const n = countWords(text);
  return n > limit ? `${what} has ${n} words; the limit is ${limit}` : null;
}
```
Pure function per rule, issues `{file,line,ruleId,message}`, no throws, no file reads. Append to `RULES` in `index.ts`; each rule needs a folder `content/_fixtures/invalid/<rule-id>/` (the generic `rules.test.ts` picks it up). Add `glossary` to `RuleContext` and thread it through `scripts/lib/content/context.ts`. `lock-in-count` counts quiz items referenced by steps with `stage: lock-in` (RESEARCH Pitfall 9), not `quiz[].length`.

### Glossary schema and `content/glossary.json`

**Analog:** `src/schemas/contracts.ts` (reuse `kebabId`, `uniqueIds`, `z.strictObject`) and `schemas/schemas.test.ts` (key must equal schema file stem; fixtures `{valid:[{name,doc}], invalid:[{name,reason,expect_path,doc}]}` with `expect_path` reported by both ajv and Zod). New schema file `schemas/glossary.schema.json`, fixtures `schemas/fixtures/glossary.fixtures.json`, register in `contractSchemas`. Same for `schemas/progress-export.schema.json`. Back-import caution: do not import from `contracts.ts` in modules it imports.

### `src/schemas/lesson.ts` (quiz additive change)

**Analog:** itself l.81-91. Today `type: z.literal("choice")`. Change to a discriminated union on `type` with `choice` (existing, untouched), `tap-pitch`, `arrange-shape` (answer keys in canonical metres); add optional `skills: unique(kebabId).optional()`. Mirror in `schemas/lesson.schema.json` and add fixtures. Existing frozen lessons must still parse (CONT-06 additive only).

### `src/content/runtime/LessonFrame.tsx` (modify)

**Analog:** itself. Existing seams: `resolveStepIndex` (l.39-48, sync, from `?step=`), `done` state (l.133), `visit` map (l.134), `markStepDone` (l.158), `goTo` (l.186-198), `ShellBar` (l.293). Extend `resolveStepIndex` precedence: `?step=` then `saved.stepId` then first screen of same stage then 0. Seed `useState(() => new Set(saved.doneStepIds))`. Add props `saved` and `focus` (read once in the route loader or provider snapshot, never in an effect; Pitfall 5). Write `lessonProgress` from `goTo` and `markStepDone`, fire and forget. Set `feedbackContext` on each screen change. Add pure `timeLeftMin(durationMin, stepsLen, index)` with a test: `Math.max(1, Math.ceil(durationMin * (steps.length - index) / steps.length))`.

### `src/content/nextAction.ts` (modify)

**Analog:** itself. Keep signature `nextAction(lessons, order, completed, conceptSummaries)` (l.48-53) and its `completed.has(p)` prerequisite test (l.58); callers pass a real set from `lessonProgress.finishedAt`. Add the D-50 resume and reviews-due choice in a new pure wrapper (`homeAction`) instead of widening this function. `home.tsx` currently passes `new Set()` (l.26 `nextAction(lessons, order, new Set(), conceptSummaries)`); replace with progress snapshot. Test style: plain Vitest, no DOM.

### `src/progress/{clock,days,queue,mastery}.ts` (pure cores)

**Analog:** `src/content/nextAction.ts`: pure exported functions, header comment naming the decision ids, unit-tested in node. `queue.ts` functions listed in RESEARCH Pattern 12 (`buildQueue`, `interleave`, `spreadOverflow`, `sessionContent`, `recap`); `mastery.ts` Pattern 11. Only `clock.now()` reads time; ban `Date.now()`/`new Date()` elsewhere in `src/progress` (add a grep test).

### `src/progress/feedbackContext.ts`, `ProgressProvider.tsx` (store/provider)

**Analog:** `src/scene/playback/store.ts` (header l.1-5: no timers, store is a factory, `createStore` from `zustand/vanilla`; l.56 `createPlaybackStore`). `feedbackContext` is a small singleton store (RESEARCH Pattern 8) because it is cross-tree; keep `getState()` access for the button. `ScenePlayback` registers `getSceneT` on mount and clears on unmount.

### Captions (`SceneCaption`, `phases[]` additive prop)

**Analog:** `src/scene/playback/store.ts` selectors plus `describeEvent` in `src/interactions/scene-playback/SceneEventList.tsx`. Selector returns an integer event index so renders happen only on boundaries; live region is a separate sr-only element updated from a subscription only when not playing (RESEARCH Pattern 10).

### Routes `/review`, `/progress`, session

**Analog:** `src/routes/home.tsx` (l.1-40): `export default function XPage()`, `usePageTitle(null, { heading })`, `AppBar current=`, `<main id="content" tabIndex={-1}>`, consts `H1`, `MAIN`, `CTA`; `useNavigate`, `Button`, `Link`, `inAppClick`. Add routes to `src/routes.ts` in the lazy shape `lazy: async () => ({ Component: (await import("./routes/review/…")).default })` before the `*` catch-all, then extend the exact `toEqual` path lists in `src/routes.test.ts` and ensure each route has a default export. Review layout follows DESIGN.md Review template; one primary button per screen.

### `vite.config.ts` (modify)

**Analog:** itself. Add `feedbackPlugin()` after `lessonsPlugin()` (l.34); add `define: { __APP_VERSION__: JSON.stringify(pkg.version) }` (read `package.json` with `readFileSync` like `deployHeaders()`, l.10-16, never `process.env` in the browser). Keep `server`/`preview` ports (l.69-72). If a clock setter ships, add its marker to `DEV_ONLY_MARKERS` in `scripts/lib/bundle.ts` in the same commit.

### Copy lint (D-40 banned phrases)

**Analog:** `scripts/review/lib.ts` (already contains banned-word checks, `countWords` at l.515) and `scripts/design/design-md.test.ts`. Extend the existing banned list rather than adding a new linter; add a test with one failing string per phrase.

### Walker profiles and passes

**Analog:** `tests/walker/{drivers,passes}.ts` and the RESEARCH "Playwright seeds without test hooks" example: seed profiles by importing `tests/walker/profiles/*.json` through the real import dialog (`setInputFiles`), move time with `page.clock.setFixedTime`, `addInitScript` to remove `indexedDB` for the `no-indexeddb` profile. Walker preview must use a temp `dir` for the feedback plugin. Add review, progress, home recap and import dialog to the walker pass list and `review:screens`.

## Shared Patterns

### Pure core, thin adapter
**Source:** `src/content/nextAction.ts`, `scripts/lib/content/rules/*.ts`, `src/interactions/drag-player/DragPlayer.tsx` (exported pure helpers `insideZone`, `moveAnnouncement`, `boardScene`)
**Apply to:** every Phase 6 rule (grading, matching, queue, day maths, export parse, gap wording). Repo tests are node-only static markup; hooks and DOM behaviour are proven in the walker. Do not add jsdom or testing-library.

### Interaction contract
**Source:** `src/interactions/registry.ts` l.18-29 (`InteractionEntry`: id, props, component, fallback, oracle)
**Apply to:** `tap-pitch`, `arrange-shape`. Every id needs props schema (in `schemas.ts`), lazy component, fallback or `"same"`, oracle file with `complete` + `assertDone`, plus an `INTERACTION_PROPS` entry.

### Done signalling
**Source:** `DragPlayer.tsx` l.162-167 (layout effect, once) and root `data-done`.
**Apply to:** both new interactions so the walker `assertDone` can read it.

### Dual validator contract
**Source:** `schemas/schemas.test.ts`, `src/schemas/contracts.ts`
**Apply to:** `glossary`, `progress-export`, lesson quiz additions. JSON Schema + Zod + fixtures with `expect_path`; plus the D-03 no-streak key scan over Dexie table schemas, `z.toJSONSchema()` output and the checked-in JSON Schema.

### Erasable-TS Node scripts
**Source:** `scripts/check-immutable.ts`, `scripts/check-bundle.ts` (see 05-PATTERNS). **Apply to:** `scripts/feedback-import.ts`, `scripts/lib/feedback/plugin.ts`.

### Design tokens only
**Source:** `src/ui/lesson/ConfusionButton.tsx` l.55, l.73 (`text-ink`, `bg-surface-panel`, `border-control-border`, `focus-visible:outline-focus-ring`, `text-label`, `text-body`). **Apply to:** all new UI. No hex, no arbitrary px, no emoji; one primary action per screen.

## No Analog Found

| File | Role | Data Flow | Reason / source to use |
|---|---|---|---|
| `src/progress/db.ts`, `schema.ts`, `repo.ts`, `answers.ts` | model/service | CRUD | No Dexie or IndexedDB code exists. Use RESEARCH Pattern 1 (stores string, answer transaction) and fake-indexeddb per-test factory. |
| `src/progress/fsrs.ts` | service | transform | No FSRS code. Use RESEARCH Pattern 3 and 3b (`version: "FSRS-6"`, learner-day noon-UTC dates, ISO rehydration, clock clamp). |
| `src/progress/export.ts` | service | file-I/O | Use RESEARCH Pattern 2 (`exportDB` + `meta`, Zod validate, `importInto` of re-serialised data, lazy chunk). |
| `arrange-shape/match.ts` | utility | transform | No assignment code. Bitmask DP and bipartite matching per RESEARCH Pattern 7. |
| Vitest FileReader/`self` shim | config | n/a | RESEARCH Pattern 2 "Vitest shim"; imported before `dexie-export-import`. |

## Metadata

**Analog search scope:** `src/interactions`, `src/pitch`, `src/content`, `src/ui/lesson`, `src/scene/playback`, `src/routes`, `scripts/lib/content`, `tests/oracles`, `tests/walker`, `vite.config.ts`.
**Files read:** registry.ts, DragPlayer.tsx, DragTable.tsx, ConfusionButton.tsx, vite.config.ts, nextAction.ts, rules/index.ts and interactions.ts (heads), oracles index/drag-player/quiz-choice (heads), GlossaryCard.tsx (head), Pitch.tsx l.196-215, useDraggableEntity.ts (head), lesson.ts l.78-100, home.tsx (head), playback/store.ts (head).
**Not read (read before copying):** `src/pitch/glyphs/SceneLayer.tsx`, `src/content/mdx/components.tsx`, `scripts/lib/content/vite-plugin.ts` body, `src/routes/whats-new.tsx`, `tests/walker/passes.ts`, `src/interactions/scene-playback/SceneEventList.tsx`.
**Pattern extraction date:** 2026-11-29
