# 0024. A home for authored scenes

Date: 2026-11-30

## Status

Accepted

Decided by Claude under learner delegation (08-CONTEXT D-06; built in plan 08-17; 08-RESEARCH Pattern 11 and Pitfall 4).

## Context

- D-06 lets a lesson illustrate a Law (a restart position, an offside line, a foul location) with an `authored` scene, labelled on screen "Illustration, not match data." Scene kind `authored` has existed in `src/scene/schema.ts` since Phase 3, but no lesson has ever used one.
- A lesson reaches a scene through a `dataRef`, `<dataset>/<version>/<file>`. That form needs a catalog entry, a dataset manifest and a pinned version, so it cannot name a hand-written scene.
- `deploy/deny-manifest.json` ships only `public/data/wyscout/**` and `public/data/dfl/**`. A new public data folder breaks that list and the immutability check on versioned data, and an authored picture is not a pipeline output.
- Chapter 2's restart lesson (08-25) is the first consumer. The offence mode of the offside interaction (8.1) needs the same home.
- ADR 0026 keeps the shell small: nothing that grows with the lessons may enter the shell chunk, and the lesson-route budget (300 KB gzip) is never raised.

## Decision

1. **Authored scenes are content files.** One file per scene, `content/scenes/<id>.json`: Scene kind `authored`, `source.type: "authored"`, `source.sourceIds` naming Law excerpts of the source registry as `src-…#excerpt-id`, `shippable: true`. The id is the file name. The first scene is `kick-off-positions` (Law 8, citing `src-ifab-laws-2026-27#kickoff-distance`).
2. **One lazy module per scene.** The build plugin gives a scene the module `virtual:tnk-scene/<id>` only when an included lesson names it, so a scene no lesson shows never gets a chunk. A second module, `virtual:tnk-authored-scenes`, is a loader map of those scenes. Only `src/scene/authored.ts` imports it, and only with a dynamic import. The scene schema never enters the shell or the progress schema.
3. **An additive reference form.** A lesson names a scene as `authored:<kebab id>`: in `<Visual scene="authored:<id>">` and in the `scene` prop of `scene-playback` (a union of `dataRef` and `authored:<id>`). Both load through `useDataRef`, which hands `authored:` refs to `src/scene/authored.ts`. The loader never throws: a missing or broken scene is a result the component draws as the usual "scene didn't load" line.
4. **An honest label.** Every authored scene shows the muted Label "Illustration, not match data." directly above its legend, at every width, in place of the data credit that an open-data scene shows. `<Visual>` and `ScenePlayback` do this; the rule below keeps the scene from passing for data any other way.
5. **A rule keeps it honest.** Validator rule `authored-scenes`: each file parses with the Scene schema and its integrity rules, is kind `authored` with an authored source, is shippable, has the id of its file name, and cites only registry excerpts. A lesson that names `authored:<id>` names a scene that exists. An authored scene is never the media of a Watch Gym mission. The `data-ref` rule leaves `authored:` refs to this rule.

Reversibility: reversible

## Consequences

- No `public/data/authored` folder exists. `deploy/deny-manifest.json` (`shipDirs`) and the immutability check are unchanged.
- The verifier checks an authored scene through the lessons that show it: the scene cites a Law excerpt, and the lesson's own claims about it cite their sources as usual.
- A draft lesson's scene gets no chunk in a study or Vercel build, so a scene id cannot leak before its lesson ships.
- An authored scene may have any number of frames, but a one-frame scene never reaches the end in `scene-playback`; a still picture belongs in `<Visual>`.
- The ADR 0023 Law and board glyphs (`offside-line`, `arm-zone`, `start-ghost`) are not drawn by the first scene, so `SceneLegend` still has no `lawGlyphs` or `boardGlyphs` pass-through. The first plan that draws one adds it.

## Alternatives

- **`public/data/authored/**` as a dataset.** Refused: it breaks the `shipDirs` list and the immutability check, and an authored picture has no pipeline, version hash or manifest.
- **Generate each scene in TypeScript inside its interaction.** Kept as an option for the offence variants of 8.1, where the verdict model already computes the positions and a unit test can validate each result with the Scene schema. It does not give a lesson a way to show a plain Law picture with `<Visual>`.
- **Bundle every scene into the shell or one eager module.** Refused: the shell would grow with the scenes (ADR 0026), against budgets that are never raised.
- **Label by lesson wording only.** Refused: a lesson could forget it. The label belongs to the component that draws the scene.

Sources: `.planning/phases/08-track-1-watch-gym-level-1/08-CONTEXT.md` (D-06), `08-RESEARCH.md` (Pattern 11, Pitfall 4), `08-UI-SPEC.md` (E15, "Authored illustrations"), ADR 0008, ADR 0012, ADR 0023, ADR 0026.
