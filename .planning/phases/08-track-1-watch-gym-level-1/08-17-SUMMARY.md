---
phase: 08-track-1-watch-gym-level-1
plan: "17"
subsystem: authored-scenes
tags: [authored-scene, virtual-module, scene-playback, validator-rule, adr-0024, rule-badge, premier-league, T1-02]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-14 chapters and activities generalisation, 08-11 Watch Gym player, ADR 0026 O(1) shell index"
provides:
  - "content/scenes/kick-off-positions.json: Law 8 kick-off picture (kind authored, cites src-ifab-laws-2026-27#kickoff-distance, shippable)"
  - "virtual:tnk-scene/<id> lazy module per scene an included lesson names, and virtual:tnk-authored-scenes loader map"
  - "authored:<id> reference form in <Visual scene> and the scene-playback scene prop (union with dataRef)"
  - "The Label 'Illustration, not match data.' directly above the legend of every authored scene, in place of a data credit"
  - "Validator rule authored-scenes with invalid fixture content/_fixtures/invalid/authored-scenes"
  - "ADR 0024 A home for authored scenes"
  - "<Rule premierLeague=\"src-pl-...\">: neutral Badge 'Premier League rule' and the League source chip before the text (orchestrator extra)"
affects: [08-21, 08-25, 08.1-offence-mode]

actuals:
  tokens: 20200
  tasks: 3
  commits: 4
plan_head_before: 394fc9c8d506d2268c8144edd19ec5646f91b7bd
plan_head_after: 817c43edf1aad614837acd21f266266bfeabb58c

tech-stack:
  added: []
  patterns:
    - "A virtual module exists only for what an included lesson names (scene modules); an unreferenced scene gets no chunk"
    - "A rare data kind is loaded through a dynamic import from the data hook, so the shell and the lesson chunk do not carry it"
    - "A Law claim and a Premier League difference share one card: source is the dated Law, premierLeague is the League source"

key-files:
  created:
    - content/scenes/kick-off-positions.json
    - src/scene/authored.ts
    - src/scene/authored.test.ts
    - scripts/lib/content/rules/authored-scenes.ts
    - scripts/lib/content/rules/authored-scenes.test.ts
    - content/_fixtures/invalid/authored-scenes/ (lesson.json, lesson.mdx, scene.json, expected.txt)
    - docs/decisions/0024-authored-scenes-home.md
  modified:
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules/data.ts
    - scripts/lib/content/rules.test.ts
    - src/mdx.d.ts
    - src/content/data.ts
    - src/content/mdx/Visual.tsx
    - src/content/mdx/SceneStill.tsx
    - src/content/mdx/claims.test.tsx
    - src/interactions/schemas.ts
    - src/interactions/SceneLegend.tsx
    - src/interactions/scene-playback/ScenePlayback.tsx
    - src/interactions/scene-playback/ScenePlayback.test.tsx
    - src/content/mdx/Rule.tsx
    - scripts/lib/content/claims.ts
    - scripts/lib/content/claims.test.ts
    - scripts/lib/content/rules/claims.ts
    - scripts/lib/content/rules/claims.test.ts
    - content/tracks/t01-the-game/part-a/referee-team/lesson.mdx
    - content/tracks/t01-the-game/part-a/players-and-substitutions/lesson.mdx
    - content/lesson-manifest.json

key-decisions:
  - "Authored scenes are content/scenes/<id>.json with a lazy module each; no public/data/authored folder, deny-manifest and immutability untouched (ADR 0024)"
  - "authored:<id> resolves inside useDataRef through a dynamic import of src/scene/authored.ts, so Visual and scene-playback both work with no change to their loaders and the shell gains nothing"
  - "The label is keyed on scene.kind === authored (not on source.type), so existing board scenes that carry an authored source are unchanged"
  - "<Rule source> stays the dated Law; the League source is a second claim source via premierLeague, and rule-dates asks for dates on the first source only, since the two League registry entries carry no effective_date"
  - "kick-off-positions has two identical frames (t 0 and 3) and no events, so it works in a still and in scene-playback"

requirements-completed: []

coverage:
  - "ROADMAP Phase 8 success criterion 2 (Chapter 2): a validated, honestly labelled home for Law pictures, ready for the restart lesson (08-25)"
---

# Phase 8 Plan 17: authored scenes home Summary

**Law illustrations now have a home: content/scenes files, one lazy module each, an authored:<id> reference in Visual and scene-playback, the "Illustration, not match data." label, a validator rule and ADR 0024. The first scene is the Law 8 kick-off picture.**

## What was built

- **Scene and loader.** `kick-off-positions` shows both teams in their own halves, the ball on the centre mark and every opponent beyond 9.15 m (unit test checks it), with a labelled zone of that radius. `src/scene/authored.ts` loads and parses a scene, never throws and answers `missing` or `invalid` as results. `useDataRef` hands `authored:` refs to it by dynamic import.
- **Plugin.** `virtual:tnk-scene/<id>` loads only for scenes an included lesson names (tests take every scene); anything else throws, so no stray chunk. `virtual:tnk-authored-scenes` is the loader map. In the built bundle the map is an empty chunk and no scene text reaches `dist/`.
- **Label.** `<Visual>` and `scene-playback` (through a `lead` slot in `SceneLegend`) show the muted Label above the legend and drop the data credit, for kind `authored` only.
- **Rule `authored-scenes`.** Scene schema and integrity, kind and source type authored, shippable, id equals file name, cites registry excerpts (`#excerpt` checked against the registry), lessons name existing scenes, a mission never plays one. The `data-ref` rule leaves `authored:` refs to it.
- **Extra (orchestrator, from 08-16).** `<Rule premierLeague="src-pl-laws-2026-27">` renders the neutral `Badge` "Premier League rule" and the League source chip before the text (tokens only, no crest). `referee-team` and `players-and-substitutions` use it for their two League rules; the "Premier League rule:" prefix moved from the sentence into the Badge, the rest of the wording is unchanged.

## Verification

- Task verifies: `npx vitest run scripts/lib/content/vite-plugin.test.ts src/content/mdx`, `scripts/lib/content src/interactions/scene-playback`, `scripts/adr.test.ts` pass. `node scripts/validate-content.ts`: no problems. `tsc --noEmit` and `biome check` clean.
- `npm run build:vercel`: only the known `pitch-areas` / `pitch-markings` content-leak lines (08-13); no new id. Shell chunk 169 KB gzip. `deploy/deny-manifest.json` unchanged; `public/data/authored` absent.
- Lesson-runtime walker (fixtures build, port 4174): 6 of 6 pass. The Premier League card was also checked in a dev server on 4175 (screenshot read), both servers stopped.
- Full `npx vitest run`: 3787 pass; 4 fail, all outside this plan (see below).

## Deviations from Plan

**1. [Rule 3 - Blocking] Fixture folder named `authored-scenes`, not `authored-scene`.** The generic fixture test requires each folder to start with a rule id (`authored-scenes`), so the plan's `authored-scene/expected.txt` could not pass. Added `scene.json` to the fixture loader (`loadAuthoredSceneFile`, `rules.test.ts`).

**2. [Rule 3] `data.ts` rule and `readScenes` widened.** The `data-ref` rule would have reported `authored:` refs as unpublished data, so it skips them; `readScenes` reads authored scenes so phase captions are checked.

**3. [Rule 2] `claims.ts` / `rules/claims.ts` for the extra.** The League source is a second claim source and `rule-dates` now checks the first source only (the League entries have no `effective_date`). The Law's dates are still required.

**4. Extra file `src/scene/authored.test.ts`** and a 13-case rule test; the plan listed one rule test file.

Auth gates: none.

## Known Stubs

None.

## Deferred Issues

See `deferred-items.md` "From 08-17": two fixture `expected.txt` line numbers stale since 08-15 (`watch-gym-clip`, `watch-gym-verified`), two load-time test timeouts that pass alone, the known bundle leak, `SceneLegend` still without `lawGlyphs` / `boardGlyphs` (this scene draws none).

## Threat Flags

None. T-08-40 and T-08-41 are mitigated as planned (label on every authored scene, rule refuses mission media, schema parse at build and in the rule, module only for named scenes).

## Self-Check: PASSED

- content/scenes/kick-off-positions.json, src/scene/authored.ts, scripts/lib/content/rules/authored-scenes.ts, docs/decisions/0024-authored-scenes-home.md found.
- Commits 3fed0c4, 92c7a9d, 2b0ae35, 817c43e are ancestors of HEAD.
