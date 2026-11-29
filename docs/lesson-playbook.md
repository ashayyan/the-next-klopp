Every lesson plan cites this playbook.

# Lesson playbook

An authoring checklist taken from the golden lesson `pitch-dimensions` ("How big is a pitch?"), the reference template recorded in ADR 0015. Each item points at the place in the golden lesson that does it. Golden files:

- spec: `content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json`
- body: `content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.mdx`
- fact check: `content/tracks/t01-the-game/part-a/pitch-dimensions/verification.json`

Work top to bottom. Run `npm run validate` after each part; it names the rule and the line of every problem.

## 1. Folder and spec header

1. Put the lesson in `content/tracks/<track>/part-<letter>/<id>/` with `lesson.json` and `lesson.mdx` (the verifier adds `verification.json` later). The folder name is the lesson id. Golden: `content/tracks/t01-the-game/part-a/pitch-dimensions/`.
2. Start from the concept-map node (`research/concept-map.json`). Copy its id into `concepts`, and its `roles` and `competencies` into the spec unchanged. Do not invent roles: they feed `docs/reports/role-coverage.json`. Golden: concept `pitch-dimensions`, roles `academy-director`, `first-team-analyst`, `head-coach`, `head-of-performance-analysis`, competencies `match-reading`, `regulatory-compliance`.
3. Fill the header: `id`, `version` (1), `title` (the question the lesson answers), `track`, `chapter`, `prerequisites` (from the node), `durationMin` (5 to 12), `effort`, `status: "draft"`, `author` (the agent id that writes it), `template`. Golden: title "How big is a pitch?", `durationMin` 7, `effort` normal, `template` regulation.
4. List every registry source the lesson cites in `sources`, and every data file in `dataRefs` with its dataset version. Golden: four sources, one scene `wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json`.
5. Do not set `reference`. Only the golden lesson carries `reference: true` (ADR 0015).

## 2. Step plan, one step per Lesson Loop stage

The steps run hook, see, touch, predict, reveal, do, lock-in, connect. A stage may repeat; none may be skipped or go back (`loop-stage`). Each step id appears once in `lesson.json` and once as `<Step id>` in `lesson.mdx` (`step-parity`). Every step has a `##` heading of 8 words or fewer and 60 words or fewer on screen, `<Visual>` included (`heading-words`, `screen-words`).

1. **Hook:** ask the question a fan would ask, with a picture and no new terms yet. Golden: `hook-same-size`, "Is every Premier League pitch the same size?" over `<SizeStill show="standard" />`.
2. **See:** one idea per step, the picture first, then the claim. Golden: `see-law-one-range` (the Law 1 range) and `see-international-range` (the tighter international range).
3. **Touch:** the learner moves the idea with a registered interaction, and the body says what to do in one or two lines. Golden: `touch-drag-corner` with `pitch-size` in `interactive` mode, start 90 by 45.
4. **Predict:** the learner commits to a guess before the answer. Golden: `predict-where-105-sits` with `predict-then-reveal`, three options.
5. **Reveal:** the answer, pressed by the learner, never on a timer. Golden: `reveal-where-105-sits` with `predict-then-reveal` in phase `reveal`, `from` the predict step.
6. **Do:** apply the idea to a real Premier League moment from published data. Golden: `do-real-goal` with `scene-playback` over the Sané goal, three named phases.
7. **Lock-in:** two to four questions answered from memory, one per step, each pointing at a `quiz[]` item (`lock-in-count`, `quiz-ref`). The body says "Answer from memory before you look back." Golden: `lock-in-touchline`, `lock-in-goal-line`, `lock-in-pl-size`.
8. **Connect:** point at the next concepts with `<ConnectRow concept>`. Golden: `connect-markings` to `pitch-markings` and `pitch-areas`.

## 3. Claims and numbers

1. Every digit in the body sits inside a claim wrapper or `<Num>` (`bare-number`). Golden: no step of `lesson.mdx` has a bare digit.
2. Use `<Rule source law>` only for a registry entry that has both `effective_date` and `as_of` (`rule-dates`). Golden: `see-law-one-range` and `see-international-range` wrap Law 1 in `<Rule source="src-ifab-laws-2026-27" law="Law 1">`.
3. Use `<Fact source>` for everything else from a source, including a rule whose source has no effective date. Never invent a date. Golden: Premier League Rule K.17 in `predict-where-105-sits` is a `<Fact source="src-pl-handbook-2026-27">`, because the Handbook entry has no `effective_date`.
4. Use `<Stat data unit digits>` for a value read from a data file, with a JSON pointer to the exact field. Golden: `do-real-goal` reads `#/events/0/start/x` and `#/events/9/start/x` of the scene.
5. Do not write derived totals or sums in prose. Only state what a source or data field states.
6. A figure in step props, reveal text or a quiz explanation is not claim-checked, so state the same figure in a body claim too, and tell the verifier to read the props. Golden: the reveal text "105 m is the middle of 90–120 m…" repeats figures that `see-law-one-range` and `predict-where-105-sits` state in wrappers.
7. Narration in props (phase text, captions) is read as fact. Say only what the data shows, with no intent the data cannot show. Golden: `do-real-goal` phase 0 says "City start in their own half, passing back and across."
8. A contested topic uses `<Contested>` and shows both sides.
9. Paraphrase sources. Never paste their text.

## 4. Glossary

1. Wrap each new term the first time it appears in `<Term id>`. Golden: `<Term id="law-1">` and `<Term id="touchline">` in `see-law-one-range`.
2. Each term has an entry in `content/glossary.json` with a short definition, at least one registry source and its `concept` (`glossary-term`, `glossary-definition`, `glossary-sources`). Golden: the `touchline` and `law-1` entries, concept `pitch-dimensions`.

## 5. Registering a new interaction

Reuse a registered interaction when one fits. Golden: `predict-then-reveal`, `scene-playback` and `quiz-choice` are reused; only `pitch-size` is new.

1. **Pure model first.** Put every rule, threshold and readout string in a pure module with a unit test that equals the source values. Golden: `src/interactions/pitch-size/model.ts` (`LAW1`, `INTERNATIONAL`, `PREMIER_LEAGUE`) and `model.test.ts`.
2. **Zod props.** Add a strict props schema to `src/interactions/schemas.ts` with bounds taken from the model, so the validator rejects bad props (`interaction-props`). Golden: `pitchSizeProps`.
3. **Registry entry.** Add `{ id, props, component, fallback, oracle }` to `src/interactions/registry.ts`, with the component behind `lazyInteraction(() => import(…))` so it stays out of the shell. Golden: the `pitch-size` entry.
4. **Fallback.** Give a text version that does the same task. Use `fallback: "same"` only when the main component is already fully usable as text and by keyboard. Golden: `pitch-size` uses `"same"`, because its two steppers are always on screen.
5. **Oracle.** Write `tests/oracles/<id>.ts`. It drives the interaction by pointer and by keyboard and asserts the result by importing the pure model, so the test and the component cannot disagree. Golden: `tests/oracles/pitch-size.ts`.
6. **Inkworks.** A moving visual follows the eight rules of ADR 0012. A new glyph needs its own ADR. Golden: ADR 0016 (`corner-handle`, `size-bound`, `frame`).
7. **Budgets.** The interaction chunk stays within `interactionChunkKbGzip` in `tests/walker/perf-budget.json`, and the shell within 220 KB gzip.

## 6. Verification by a fresh agent

1. Run `npm run validate` until it reports no problems.
2. A fresh verifier agent, never the author, runs `npm run content:verify -- --worksheet <id>`. It fetches each cited source once, only where the registry allows automated access, and judges every claim.
3. It records the result with `npm run content:verify -- --record <id> --verdicts <file> --verifier <agent id> --model claude-opus-5-5`. A lesson with a `<Rule>` or `<Stat>` needs Opus. Golden: `verification.json`, 9 of 9 claims supported.
4. The verifier also reads step props, quiz explanations and glossary lines. An issue there blocks `shippable` like an unsupported claim. Golden: the first 07-11 run held the lesson at draft over one phase text.
5. Any later edit to `lesson.mdx` or `lesson.json` (other than `status` and `shippedAt`) stales the record. Then run a fresh verifier again.
6. Only then set `status: "shippable"`.

## 7. Review at three widths

1. Run `npm run review:screens -- "/learn/<id>?step=<step id>" --fixtures --widths 375,768,1440 --theme both` for every step, on a review port, never 5173. Each report must start with `REVIEW: PASS`. Golden: all 11 steps of `pitch-dimensions`.
2. Fix every finding in the component or the content, then review again. Never loosen a rule.
3. The walker (`npm run e2e`) runs axe, keyboard-only, reduced-motion and the performance budget on every lesson.

## 8. Ship

1. Set `status: "shipped"` and `shippedAt` (ISO date) in `lesson.json`. Change nothing else.
2. Run `node scripts/validate-content.ts --write` to refresh `content/lesson-manifest.json`.
3. Run `npm run content:freeze`. It records the lesson id, step ids, quiz ids and data refs in `content/frozen.lock.json`. From now on these ids can only grow.
4. Add a dated entry to the top of `content/whats-new.json` with the lesson title, a one-sentence summary and `lessonIds: ["<id>"]` (`whats-new`).
5. Run `npm run report:roles` to refresh `docs/reports/role-coverage.json` and `.md`.
6. Run `npm run e2e` and `npm run build:vercel`. Both must pass, and the bundle check must report no content or fixture leak.

Golden: `pitch-dimensions` shipped on 2026-11-30 with these steps.
