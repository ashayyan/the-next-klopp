# Phase 7: Golden Lesson & Track 0 - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 46 new/modified
**Analogs found:** 41 / 46 (5 use 07-RESEARCH patterns)

All analog paths were taken from `git ls-files` output (tracked). Conventions from `05-PATTERNS.md` and `06-PATTERNS.md` carry forward: erasable-TS scripts, JSON Schema + Zod mirror + parity test, tokens-only UI, node-only Vitest, no jsdom, `runOnce` rules + `invalid/<rule-id>/` fixtures. Line numbers are from files read this session. 07-RESEARCH Patterns 1-13 and Pitfalls 1-12 stay authoritative for design; this file gives the copy-from code.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `content/tracks/t01-the-game/part-a/pitch-dimensions/{lesson.json,lesson.mdx,verification.json}` | content | request-response | `content/_fixtures/fx-a-goal-in-ten-actions/*` | exact |
| `content/tracks/t00-start-here/part-a/{how-the-app-works,the-lesson-loop}/*` | content | request-response | same fixture | role-match |
| `content/tracks/t00-start-here/activities.json` + `schemas/activities.schema.json` + `src/schemas/activities.ts` | model/content | transform | `content/glossary.json`, `schemas/glossary.schema.json`, `src/schemas/glossary.ts` | exact |
| `content/placement/placement.json` (+ schema, Zod mirror, verification) | model/content | transform | glossary trio above; `src/schemas/lesson.ts` item schemas | exact |
| `content/roles/role-cards.json` (+ schema, Zod, verification) | model/content | transform | glossary trio | exact |
| `content/glossary.json` (add `touchline`, `law-1`) | content | transform | itself | exact |
| `scripts/lib/content/rules/placement.ts`, `role-cards.ts`, `activities.ts` (+ register in `rules/index.ts`) | utility (rule) | transform | `scripts/lib/content/rules/glossary.ts` | exact |
| `content/_fixtures/invalid/placement-*/`, `role-cards-*/`, `shippable--roles-meta/` | test fixture | n/a | `content/_fixtures/invalid/glossary-sources/` | exact |
| `scripts/lib/content/rules/shippable.ts` (modify: app-meta roles exemption) | utility (rule) | transform | itself l.144-146 | exact |
| `scripts/lib/content/select.ts` + `select.test.ts` (modify: `reference`) | utility | transform | itself | exact |
| `scripts/lib/content/context.ts` (add `loadPlacement`, `loadRoleCards`, `loadActivities`) | service | file-I/O | `loadGlossary` l.149-160, l.230 | exact |
| `scripts/lib/content/vite-plugin.ts` (add `virtual:tnk-start`) | config | transform | itself (`virtual:tnk-lessons`) | exact |
| `schemas/lesson.schema.json` + `src/schemas/lesson.ts` (add `reference`, quiz `review`) | model | transform | `choiceItemSchema` in `src/schemas/lesson.ts` | exact |
| `src/interactions/pitch-size/{PitchSize.tsx,PitchSizeFallback.tsx,model.ts,model.test.ts}` | component + pure util | event-driven | `src/interactions/drag-player/DragPlayer.tsx`, `DragTable.tsx` | role-match |
| `src/interactions/loop-steps/LoopSteps.tsx` | component | event-driven | `src/interactions/order-sequence/OrderSequence.tsx` (state) + `scene-playback` (single driver) | partial |
| `src/interactions/app-replica/AppReplica.tsx` | component | event-driven | `src/routes/home/RecapCard.tsx` + `src/interactions/converter-probe/ConverterProbeInteraction.tsx` (`fallback: "same"`) | partial |
| `src/interactions/registry.ts`, `schemas.ts` (modify: 3 entries) | registry/model | n/a | itself l.39-97; `tapPitchProps` | exact |
| `tests/oracles/{pitch-size,loop-steps,app-replica}.ts` + `index.ts` | test (oracle) | event-driven | `tests/oracles/quiz-choice.ts`, `tap-pitch.ts` | exact |
| `src/pitch/view.ts` + `Pitch.tsx` (add optional `frame`) | component/util | transform | itself; `src/pitch/view.test.ts` | exact |
| `src/pitch/glyphs/sizeRegistry.ts` (ADR 0016) | registry | n/a | `src/pitch/glyphs/answerRegistry.ts` | exact |
| `tests/walker/layers.spec.ts` | test | event-driven | `tests/walker/*.spec.ts`, `tests/walker/manifest.ts` | role-match |
| `tests/walker/manifest.ts` (modify `walkedLessons`) | test util | transform | itself l.40-45 | exact |
| `src/placement/{classify,items,store,copy,state}.ts` + tests | utility (pure) + service | transform / CRUD | `src/progress/settings.ts`, `src/progress/answers.ts`, `src/content/nextAction.ts` | role-match |
| `src/progress/schema.ts` (+ `placement` attempt kind, `placement` and `goals` settings) | model | CRUD | itself l.45-56, l.147-190 | exact |
| `schemas/progress-export.schema.json` + export parity test | model | file-I/O | itself | exact |
| `src/progress/answers.ts` (`review !== false` guard) | service | CRUD | itself l.135 | exact |
| `src/content/lockIn.ts` (add `reviewQuestions`) | utility | transform | itself | exact |
| `src/content/homeAction.ts` (+ `kind: "placement"`) | service (pure) | transform | itself l.1-60 | exact |
| `src/progress/copy-lint.test.ts` (second scope) | test | transform | itself l.1-60 | exact |
| `src/routes/start/*` (intro, part, map, PfsaCard) | route | CRUD | `src/routes/review/ReviewPage.tsx`, `ReviewCard.tsx` | role-match |
| `src/routes/goals/GoalsPage.tsx` | route | CRUD | `src/routes/progress/SettingsSection.tsx` | role-match |
| `src/routes/roles/RolesPage.tsx` (+ OrgChart) | route | request-response | `src/routes/whats-new.tsx` (page shell) + `src/routes/tracks/TrackPage.tsx` | role-match |
| `src/routes/tracks/TrackPage.tsx` (Track 0 variant) | route | request-response | itself | exact |
| `src/routes.ts` + `routes.test.ts` (3 routes) | route | request-response | itself l.17-60 | exact |
| `src/ui/Checkbox.tsx` | component | event-driven | `src/ui/Switch.tsx` | exact |
| `src/ui/shell/ShellFooter.tsx` | component | request-response | `src/ui/shell/AppBar.tsx` | role-match |
| `src/content/runtime/LessonFrame.tsx` (`?skip=quick`) | component | event-driven | itself (`?session=short` handling near l.197) | exact |
| `docs/decisions/0015-*.md`, `0016-*.md`, `docs/lesson-playbook.md` | doc | n/a | `docs/decisions/0012-inkworks-method.md`, `0014-answer-notation-glyphs.md` | role-match |
| `content/whats-new.json`, `content/frozen.lock.json` | content | n/a | itself | exact |

## Pattern Assignments

### Golden lesson `content/tracks/t01-the-game/part-a/pitch-dimensions/` (content, request-response)

**Analog:** `content/_fixtures/fx-a-goal-in-ten-actions/{lesson.json,lesson.mdx,verification.json}`. Folder rule: `<track>/<chapter>/<id>/` with chapter `part-<letter>` (`scripts/lib/content/rules/ids.ts`).

**Spec header** (lesson.json l.1-17): `id`, `version`, `title`, `track`, `chapter`, `concepts`, `prerequisites`, `durationMin`, `effort`, `status`, `author`, `roles`, `competencies`, `template`, `steps[]`. Golden lesson: `template: "regulation"`, `status: "draft"` first, plus additive `"reference": true`. Roles/competencies from concept map (`academy-director`, `first-team-analyst`, `head-coach`, `head-of-performance-analysis`; `match-reading`, `regulatory-compliance`), not CONTEXT D-08's list.

**Scene step** (l.20-27):
```json
{
  "id": "see-the-chain",
  "stage": "see",
  "interaction": {
    "id": "scene-playback",
    "props": { "scene": "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json" }
  },
  "dataRefs": []
}
```
**Predict + reveal pair** (l.48-72): `predict-then-reveal` with `phase: "predict"` (question, options, answer, revealText) then `phase: "reveal"` with `"from": "<predict step id>"`. Lock-in uses `quiz-choice` `{ "itemId": "..." }` (l.80-86), items in `quiz[]`.

**MDX claim wrappers** (lesson.mdx):
```mdx
<Step id="hook-ten-actions">

## One goal, many small decisions

<Visual scene="wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json" at="end" />

The <Num kind="count-on-screen">10</Num> badges on the pitch mark their actions.
</Step>

The chain took <Stat data="wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json#/events/9/t" unit="s" digits="1">from the first pass to the shot</Stat>.

<Rule source="src-ifab-laws-2026-27" law="Law 10">

Under Law 10, a goal counts only when ...
</Rule>
```
Rules for this lesson (RESEARCH Pattern 3, Pitfall 2): every digit sits in `<Rule>/<Fact>/<Stat>/<Contested>/<Num>`; Law 1 figures go in `<Rule source="src-ifab-laws-2026-27" law="Law 1">`; PL K.17 goes in `<Fact source="src-pl-handbook-2026-27">` (that entry has no `effective_date`, `rule-dates` would fail); "how far the move travelled" = two `<Stat data=...#/events/0/start/x>` and `#/events/9/start/x` values, no derived prose total; max 60 words per screen, headings max 8 words.

### Track 0 lessons `how-the-app-works`, `the-lesson-loop` (content)

**Analog:** same fixture plus the `review: false` quiz field. Paths `content/tracks/t00-start-here/part-a/<id>/`. Set `durationMin: 5` (validator floor `MIN_DURATION_MIN = 5`, Pitfall 4). Empty `roles`/`competencies` need the shippable exemption (below). Claims in the loop lesson are `<Fact source="src-dunlosky-learning-techniques-2013">` etc.

### `content/placement/placement.json`, `content/roles/role-cards.json`, `content/tracks/t00-start-here/activities.json` (model/content, transform)

**Analog trio:** `content/glossary.json` + `schemas/glossary.schema.json` + `src/schemas/glossary.ts`.

**Zod mirror shape** (`src/schemas/glossary.ts` l.12-52): local `kebabId` and `text(max)` helpers, `z.strictObject`, `schemaVersion: z.literal(1)`, array `.refine` for unique ids, no import of `./contracts.ts`:
```ts
const kebabId = z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = (max: number) => z.string().min(1).max(max);

export const glossaryEntrySchema = z.strictObject({
  id: kebabId, term: text(40), definition: text(400),
  sources: z.array(kebabId).min(1).refine((a) => new Set(a).size === a.length, { message: "items must be unique" }),
  concept: kebabId.optional(),
});
export const glossarySchema = z.strictObject({
  schemaVersion: z.literal(1),
  entries: z.array(glossaryEntrySchema).max(500)
    .refine((a) => new Set(a.map((e) => e.id)).size === a.length, { message: "entry ids must be unique" }),
});
```
Placement items: extend `choiceItemSchema` / `tapPitchItemSchema` from `src/schemas/lesson.ts` with `concept` + `sources` (RESEARCH Pattern 7 sketch). Add a JSON Schema file and a fixtures entry in `schemas/fixtures/*.fixtures.json`; `schemas/schemas.test.ts` is the dual-validator parity test (add the new schemas there). Role cards carry an explicit `group` per role and per-field `stated`/`sources` (RESEARCH Pattern 12); 26-char `shortTitle` maxLength.

### `scripts/lib/content/rules/{placement,role-cards,activities}.ts` (rule, transform)

**Analog:** `scripts/lib/content/rules/glossary.ts`.

**Imports** (l.8-19) and **runOnce rule shape** (l.115-139):
```ts
import { lineIn } from "./ids.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";

function glossarySources(ctx: RuleContext): Issue[] {
  const glossary = ctx.glossary;
  if (glossary?.data == null) return [];
  const registry = new Set(ctx.registry.map((r) => r.id));
  const issues: Issue[] = [];
  for (const entry of glossary.data.entries) {
    const cited = entry.sources.filter((id) => registry.has(ctx.aliases.aliases[id] ?? id));
    if (entry.sources.length > 0 && cited.length === entry.sources.length) continue;
    issues.push({
      file: glossary.file, line: lineIn(glossary.text, entry.id),
      ruleId: "glossary-sources",
      message: `Glossary term “${entry.id}” has no source. Add a registry id to its sources.`,
    });
  }
  return issues;
}
const none = (): Issue[] => [];
export const glossaryRules: readonly RuleEntry[] = [
  { id: "glossary-sources", run: none, runOnce: glossarySources },
];
```
Report a schema-broken file once (l.87-100 pattern: `data === null` -> one issue), and skip id checks when so. Reuse `LIMITS` / `quizWordIssue` from `rules/interactions.ts` for placement item word limits. New rule ids: `placement-concept`, `placement-source`, `placement-shape`, `placement-options` (exactly 3 in data), `placement-verified`, `role-cards-*`, `activities-*`. Each needs `content/_fixtures/invalid/<rule-id>/{expected.txt,...}` (the generic fixture test picks up new folders); register in `rules/index.ts`. Loader: copy `loadGlossary` (context.ts l.149-160: `glossarySchema.safeParse(JSON.parse(text))`, file absent gives `null`) and the context field at l.230 `glossary: loadGlossary(root)`.

### `scripts/lib/content/rules/shippable.ts` (modify: app-meta exemption)

**Analog:** itself l.144-146:
```ts
if (spec.roles.length === 0 || spec.competencies.length === 0) {
  const line = lineIn(lesson.specText, spec.roles.length === 0 ? "roles" : "competencies");
  gate(lesson.specPath, line, "has no roles or competencies", "Add roles and competencies");
```
Wrap in a check that every concept of the lesson has empty `roles` and `competencies` in the concept map (extend `ConceptLike`). Add `invalid/shippable--roles-meta/` showing a football lesson still fails; existing `invalid/shippable--roles/` stays.

### `scripts/lib/content/select.ts` (modify: `reference`)

**Analog:** itself l.12-37. Add `reference?: boolean` to `Selectable.spec`; in the `includeFixtures` build branch keep `l.fixture || shipped || shippable || l.spec.reference === true`; `serve` and study/Vercel branches unchanged (study stays `!l.fixture && status === "shipped"`). Update `select.test.ts` and `scripts/content/selection.test.ts`. Same change in `tests/walker/manifest.ts` l.40-45:
```ts
export function walkedLessons(): WalkerLesson[] {
  return readManifest().lessons.filter(
    (l) => l.fixture || l.status === "shippable" || l.status === "shipped" || l.reference,
  );
}
```
and add `reference` to `WalkerLesson` and the manifest writer.

### `src/interactions/pitch-size/{PitchSize.tsx,PitchSizeFallback.tsx,model.ts}` (component, event-driven)

**Analog:** `src/interactions/drag-player/DragPlayer.tsx` (+ `DragTable.tsx` for the stepper text version).

**Imports** (DragPlayer l.6-15): `useStageWidth` from `../../content/mdx/SceneStill.tsx`, `Pitch` from `../../pitch/Pitch.tsx`, `autoOrientation`/`Pt` from `../../pitch/view.ts`, `InteractionComponentProps` from `../types.ts`, props type from `../schemas.ts`.

**Component contract** (header l.1-5 and the 06-PATTERNS notes): export board pieces from the main file so the fallback shares them; default export `function PitchSize({ props, onDone }: InteractionComponentProps<PitchSizeProps>)`; root `data-pitch-size=""` and `data-done={done ? "true" : undefined}`; readout `<p data-interaction-readout role="status" aria-live="polite" className="text-label">`; call `onDone` once from a layout effect:
```tsx
useLayoutEffect(() => {
  if (!done || called.current) return;
  called.current = true;
  onDone();
}, [done, onDone]);
```
Pure core `model.ts` (clamp to Law 1 polygon, `readout`, threshold constants 90/120/45/90/100/110/64/75/105/68) imported by both component and oracle, as `grade.ts` is for tap-pitch. Drag via `useDraggableEntity` + `nudgeTracker` (arrow 1 m, Shift 5 m); steppers via `NumberInput` in `src/ui/Field.tsx`. Registry `fallback: "same"` (steppers always visible), like `converter-probe`.

### `src/interactions/registry.ts`, `schemas.ts` (modify)

**Analog:** registry l.83-89 (tap-pitch entry) and `tapPitchProps` in schemas.ts:
```ts
{
  id: "tap-pitch",
  props: tapPitchProps,
  component: lazyInteraction(() => import("./tap-pitch/TapPitch.tsx")),
  fallback: lazyInteraction(() => import("./tap-pitch/TapPitchFallback.tsx")),
  oracle: "tests/oracles/tap-pitch.ts",
},
```
and `export const tapPitchProps = z.strictObject({ itemId: kebabId });`. Add `pitchSizeProps`, `loopStepsProps`, `appReplicaProps` (pure Zod; Node-importable; no word counter in this file) and three entries; `registry.test.ts` fails an entry with no oracle.

### `tests/oracles/{pitch-size,loop-steps,app-replica}.ts` (oracle)

**Analog:** `tests/oracles/quiz-choice.ts`, `tap-pitch.ts`. Export `complete(d, props, ctx)` and `assertDone(page, props, ctx?)`. Slot selector const, pointer branch vs `d.kind === "keyboard"` (only `tabTo`, `press`, no click):
```ts
const SLOT = '[data-interaction="quiz-choice"]';
export async function complete(d: PointerDriver | KeyboardDriver, props, ctx) {
  if (d.kind === "pointer") { /* d.page.locator(SLOT)... click */ return; }
  const slot = d.read.locator(SLOT);
  await d.tabTo(...); await d.press("Enter");
}
export async function assertDone(page: Page, props, ctx?) {
  await expect(panel, "quiz-choice: explanation panel").toBeVisible();
}
```
Assert graded results on screen, not just a panel (WR-12). Import the same pure `model.ts` the component uses. Register in `tests/oracles/index.ts` (`import * as pitchSize from "./pitch-size.ts"` and map key `"pitch-size": pitchSize`). `pickWithKeyboard` helper is exported from `tap-pitch.ts` for Base UI Selects.

### `src/pitch/view.ts` + `Pitch.tsx` (add `frame`)

**Analog:** itself (`makeView`, RESEARCH Pattern 4). Optional `frame?: { length; width }` sets the viewBox size; canonical origin stays at the pitch corner so `useDraggableEntity` still works. Tests: add cases to `src/pitch/view.test.ts` for horizontal and vertical. New glyphs in `src/pitch/glyphs/sizeRegistry.ts` copy `answerRegistry.ts`.

### `tests/walker/layers.spec.ts` (test)

**Analog:** `tests/walker/manifest.ts` `readManifest()` plus `tests/walker/*.spec.ts` (generic walker), `tests/walker/feedback-dir.ts` (feedback mirror), raw IndexedDB reader in `lesson-runtime.spec.ts`, source-chip click in `tests/walker/passes.ts`. Select lessons with `readManifest().lessons.filter((l) => l.reference)`; one probe per layer per RESEARCH Pattern 2 table. Runs inside the existing walker job (no new required check, ADR 0007).

### `src/placement/{classify,items,store,copy,state}.ts` (pure + service)

**Analog (pure):** `src/content/nextAction.ts` (pure + test). Code to write is in RESEARCH Pattern 1 (`cellOf`, `classifyConcept`) and Code Examples (`quickCheckOffer`, `feedbackHeading`). No React, Dexie or zod in `classify.ts` (home must not import it).

**Analog (store):** `src/progress/settings.ts` for the validate-then-write, never-throw contract:
```ts
export async function getSetting<K extends SettingKey>(key: K, store?: ProgressStore) {
  try {
    const target = store ?? (await getProgressStore());
    const row = await target.settings.get(key);
    const parsed = settingRowSchema.safeParse(row);
    if (parsed.success && parsed.data.key === key) return parsed.data.value as SettingValues[K];
  } catch { /* default, never an error in a lesson */ }
  return SETTING_DEFAULTS[key];
}
export async function putSetting(key, value, store?) {
  const parsed = settingRowSchema.safeParse({ key, value });
  if (!parsed.success) return false;
  try { /* settings.put(parsed.data) */ return true; } catch { return false; }
}
```
`placement` and `goals` get their own read/write helpers like `queueOf`/`readQueue` (settings.ts l.58-70), not `SettingValues`. `recordPlacementAnswer`: copy the one-transaction shape of `recordAnswer` in `src/progress/answers.ts` (RESEARCH Code Examples); placement never calls the card branch (l.135).

### `src/progress/schema.ts` (modify: additive row kinds)

**Analog:** itself. Settings union l.45-56 gets two entries; attempt union l.147-190 gets one:
```ts
z.strictObject({ key: z.literal("queue"), value: queueValueSchema }),
// add:
z.strictObject({ key: z.literal("placement"), value: placementValueSchema }),  // version: 1
z.strictObject({ key: z.literal("goals"), value: goalsValueSchema }),          // version: 1

// attempts, next to watch-gym:
z.strictObject({
  ...attemptShared,
  kind: z.literal("placement"),
  chunkId: z.enum(PART_IDS), concept: id,
  confidence: z.enum(["sure", "guess"]).nullable(), notSureYet: z.boolean(),
}),
```
Extend `lastUnitValue.kind` with `"placement"` (l.38-44). Mirror in `schemas/progress-export.schema.json` (kind enum, key union), `schemas/fixtures/progress-export.fixtures.json`, `src/progress/export.ts`; keep `no-streak.test.ts` passing (no `consecutive`-style key names). `DB_VERSION` stays 1.

### `src/progress/answers.ts`, `src/content/lockIn.ts` (modify: `review: false`)

**Analog:** answers.ts l.133-135:
```ts
const cardId = item ? cardIdOf(lesson.id, item.id) : undefined;
if (step.stage === "lock-in" && item && cardId && !(await target.cards.get(cardId))) {
```
Add `&& item.review !== false`. In `lockIn.ts` add `reviewQuestions(spec)` = `lockInQuestions(spec)` minus `review: false`; switch `mastery.ts`, `blocks.ts`, `rowProgress.tsx` to it; validator keeps `lockInQuestions`.

### `src/content/homeAction.ts` (modify: `kind: "placement"`)

**Analog:** itself l.40-60, discriminated union `HomeAction`. Add `| { kind: "placement" }` and one rule in the pure selector (tour lesson finished, no placement part started), tests in `homeAction.test.ts`. Home reads `settings.get("placement")` by hand; no zod import (`homeSnapshot.ts` header rule; guard test on the pattern of `src/progress/lazy-imports.test.ts`).

### `src/progress/copy-lint.test.ts` (second scope)

**Analog:** itself l.17-27, a banned-phrase table:
```ts
{ phrase: "streak", pattern: /\bstreaks?\b/i },
```
Add a second table for `src/placement/**`, `src/routes/start/**` and placement strings in `content/placement/placement.json`: `/\bscore\b/` (not preceded by "no "), `/%/`, `/\bgrade\b/`, `/\bpassed\b/`, `/\bfailed\b/`, `/wrong answers?/`; self-test that "no score" passes and "your score" fails.

### `src/routes/start/*`, `src/routes/goals/GoalsPage.tsx`, `src/routes/roles/*` (route)

**Analog (page shell):** `src/routes/whats-new.tsx` l.1-30 and `src/routes/tracks/TrackPage.tsx`:
```tsx
const heading = useRef<HTMLHeadingElement>(null);
usePageTitle("What’s new", { heading });
return (
  <>
    <AppBar current="whats-new" />
    <main id="content" tabIndex={-1} className={SHELL_MAIN}>
      <div className="max-w-180">
        <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
```
Imports: `AppBar` from `../ui/shell/AppBar.tsx`, `usePageTitle` from `../ui/shell/usePageTitle.ts`, `SHELL_H1`/`SHELL_MAIN` from `./tracks/layout.tsx`, `Link` from `../ui/Link.tsx`. Placement part pages follow `src/routes/review/ReviewPage.tsx` (loader reads state before first render; export `loader` + default). Goals follows `src/routes/progress/SettingsSection.tsx` for controls; fields via `src/ui/Field.tsx` (`INPUT_CLASS`, label tied to input, error text with cross icon) and `src/ui/Select.tsx`. Source chips outside lessons need a `ClaimScopeContext` provider fed by `virtual:tnk-start` (Pitfall 8). Walker rule: at most one `[data-primary]` per screen state.

### `src/routes.ts` (modify: three lazy routes)

**Analog:** itself l.17-60:
```ts
{
  path: "/review",
  lazy: async () => {
    const mod = await import("./routes/review/ReviewPage.tsx");
    return { loader: mod.loader, Component: mod.default };
  },
},
```
Routes: `/start/placement`, `/start/placement/:partId`, `/start/placement/map`, `/goals`, `/roles`; update the URL-surface header comment and `routes.test.ts`.

### `src/ui/Checkbox.tsx` (component)

**Analog:** `src/ui/Switch.tsx` (thin Base UI wrapper): build on `@base-ui/react/checkbox` and `checkbox-group`, tokens only, literal Tailwind class strings.

### `src/content/runtime/LessonFrame.tsx` (modify: `?skip=quick`)

**Analog:** itself, the exact-word `?session=short` handling (near l.197). Mirror it: with `skip=quick` the last lock-in CTA calls `finish()`; a resume note wins the slot; skipped screens write no `doneStepIds`.

## Shared Patterns

### JSON Schema + Zod mirror + parity
**Source:** `schemas/glossary.schema.json`, `src/schemas/glossary.ts`, `schemas/schemas.test.ts`, `schemas/fixtures/*.fixtures.json`
**Apply to:** placement, role-cards, activities, goals, `reference` and `review` additions, progress-export additions. Hand-written Zod 4 mirror, `z.strictObject`, `schemaVersion: z.literal(1)`, ids frozen and additive only.

### Validator `runOnce` rule + invalid fixture
**Source:** `scripts/lib/content/rules/glossary.ts` l.115-139; `content/_fixtures/invalid/glossary-sources/{expected.txt,glossary.json,lesson.json,lesson.mdx}`
**Apply to:** every new content file rule. Message style: Say what to fix, in one line, with the file and line (`lineIn(text, id)`).

### Interaction registration (props, lazy component, fallback, oracle)
**Source:** `src/interactions/registry.ts` l.39-97, `tests/oracles/index.ts`
**Apply to:** `pitch-size`, `loop-steps`, `app-replica`. `registry.test.ts` and the walker fail on a missing oracle.

### Never-throw Dexie access, validate before write
**Source:** `src/progress/settings.ts` l.27-56
**Apply to:** placement and goals stores. Read parses with the row schema and falls back; write validates first.

### Separate verifier record
**Source:** `content/_fixtures/fx-a-goal-in-ten-actions/verification.json`; `node scripts/content/verify-lesson.ts --worksheet <id>` then `--record ... --verifier <fresh agent> --model claude-opus-5-5`
**Apply to:** golden lesson, both Track 0 lessons (if claims), placement, role cards. `shippable.ts` rejects an author-verifier and a non-Opus model when `<Rule>` or `<Stat>` is present.

### D-40 copy lint and no-streak
**Source:** `src/progress/copy-lint.test.ts`, `src/progress/no-streak.test.ts`
**Apply to:** every new string in `src/routes/**`, `src/ui/**`, `src/placement/**`, `src/interactions/**`. Banned: missed, streak, overdue, behind, in a row, you haven't, backlog, catch up (plus score/grade/percent/pass/fail in placement scope).

### Pure module imported by component, oracle and tests
**Source:** `src/interactions/tap-pitch/{grade,cells}.ts` used by `TapPitch.tsx` and `tests/oracles/tap-pitch.ts`
**Apply to:** `pitch-size/model.ts`, `src/placement/classify.ts`.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/interactions/loop-steps/LoopSteps.tsx` | component | event-driven | No existing single-driver diagram stepper; use ADR 0012 rule 1 and `scene-playback` clock idea, static SVG |
| `src/interactions/app-replica/AppReplica.tsx` | component | event-driven | No replica frame exists; compose real `RecapCard`, `ShellBar`, `ConfusionButton` inside an inert frame (RESEARCH Pattern 6) |
| `src/routes/roles/OrgChart.tsx` | component | transform | No org chart; fixed 7-column grid, SVG elbows under HTML node buttons (RESEARCH Pattern 12, UI-SPEC) |
| `src/placement/PlacementMap.tsx` | component | transform | No state-map component; four shape+word+colour states per D-21 and UI-SPEC |
| `docs/lesson-playbook.md` | doc | n/a | New artifact; write from the finished golden lesson (RESEARCH Pattern 5) |

## Metadata

**Analog search scope:** `content/`, `schemas/`, `scripts/lib/content/`, `src/interactions`, `src/progress`, `src/routes`, `src/schemas`, `src/pitch`, `src/ui`, `tests/oracles`, `tests/walker`.
**Files scanned:** about 330 tracked paths listed; 20 read in full or in part.
**Pattern extraction date:** 2026-11-29
