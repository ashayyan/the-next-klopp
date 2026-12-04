---
phase: "8"
slug: "track-1-watch-gym-level-1"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: false
wave_0_complete: true
created: "2026-11-30"
---

# Phase 8 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (node env) + Playwright 1.65.1 walker (port 4174) + pytest in the CI `pipeline` job (never run by agents) |
| **Config file** | `vitest.config.ts`, `playwright.walker.config.ts`, `pipeline/pyproject.toml` |
| **Quick run command** | `npx vitest run <touched folders>` + `npm run typecheck` + `npm run lint` (+ `node scripts/validate-content.ts` when content changed) |
| **Full suite command** | `npm test && npm run validate && npm run e2e && npm run build:vercel` |
| **Estimated runtime** | quick run about 10-40 s per folder set; full walker several minutes locally (sharded in CI by 08-02) |

---

## Sampling Rate

- **After every task commit:** Run the quick run command for the touched folders
- **After every plan wave:** Run `npm test`, `npm run validate`, `npm run build:vercel`, `npm run e2e`
- **Per chapter or Watch Gym ship (08-23, 08-26, 08-28):** playbook section 8 list, `npm run review:screens` for every new step and state, `node scripts/content/freeze.ts --check`
- **Before `/gsd-verify-work`:** Full suite must be green (08-29 gate)
- **Max feedback latency:** about 40 s for the quick run; walker runs only at task ends that change UI

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Task (secure behaviour in the plan threat model) | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 8-01-01 | 01 | 1 | T1-02 | T-08-01 | Task 1: End-to-end "a lesson route reads its step headings and citatio | e2e slice | `npx vitest run scripts/lib/content/vite-plugin.test.ts` | ❌ created in task | ✅ green |
| 8-01-02 | 01 | 1 | T1-02 | T-08-02 | Task 2: Move the sources, glossary and concept-summary slices out of t | unit/e2e | `npx vitest run src/content scripts/lib/content src/routes/review` | ❌ created in task | ✅ green |
| 8-01-03 | 01 | 1 | T1-02 | T-08-01 | Task 3: Growth test, walker perf proof and ADR 0026 | unit/e2e | `npx vitest run scripts/content/shell-growth.test.ts scripts/adr.test.ts` | ❌ created in task | ✅ green |
| 8-02-01 | 02 | 1 | T1-02 | T-08-03 | Task 1: End-to-end "the walker runs in four shards behind the required | e2e slice | `npx vitest run scripts/ci-walker.test.ts scripts/pipeline-wiring.test.ts` | ❌ created in task | ✅ green |
| 8-02-02 | 02 | 1 | T1-02 | T-08-04 | Task 2: Legend race fix and ADR 0025 | unit/e2e | `npm run e2e -- tests/walker/legend.spec.ts` | ❌ created in task | ✅ green |
| 8-03-01 | 03 | 1 | WG-01 | T-08-05 | Task 1: End-to-end "one moment becomes one scene" — moments file, reci | e2e slice | `node -e "const m=require('./pipeline/clips/moments.json');if(m.schemaVersion!==1\|\|!Array.isArray(m.moments)\` | ❌ created in task | ✅ green |
| 8-03-02 | 03 | 1 | WG-01 | T-08-06 | Task 2: Many scenes per run and the full moments list | unit/e2e | `node -e "const m=require('./pipeline/clips/moments.json').moments;const w=m.filter(x=>x.purpose==='watch-gym')` | ❌ created in task | ✅ green |
| 8-03-03 | 03 | 1 | WG-01 | T-08-07 | Task 3: Node wiring test (no python) | unit/e2e | `npx vitest run scripts/pipeline-wiring.test.ts` | ❌ created in task | ✅ green |
| 8-04-01 | 04 | 1 | T1-02 | T-08-08 | Task 1: End-to-end "a measurement shows on the pitch with its legend w | e2e slice | `npx vitest run src/pitch/glyphs src/pitch/legend scripts/design` | ❌ created in task | ✅ green |
| 8-04-02 | 04 | 1 | T1-02 | T-08-09 | Task 2: Law and board glyph registries | unit/e2e | `npx vitest run src/pitch/glyphs src/pitch/legend` | ❌ created in task | ✅ green |
| 8-04-03 | 04 | 1 | T1-02 | T-08-08 | Task 3: Pitch crop prop and ADR 0023 | unit/e2e | `npx vitest run src/pitch scripts/adr.test.ts` | ❌ created in task | ✅ green |
| 8-05-01 | 05 | 1 | WG-03 | T-08-10 | Task 1: End-to-end "a Watch Gym clip counts the day and survives backu | e2e slice | `npx vitest run src/progress schemas` | ❌ created in task | ✅ green |
| 8-05-02 | 05 | 1 | WG-03 | T-08-11 | Task 2: The chapterEnds settings row and its never-throw helper | unit/e2e | `npx vitest run src/progress/chapterEnds.test.ts src/progress/schema.test.ts src/progress/export.test.ts src/pr` | ❌ created in task | ✅ green |
| 8-06-01 | 06 | 1 | WG-01 | T-08-12 | Task 1: End-to-end "a lesson plays only 10-30 s of a scene" — store wi | e2e slice | `npx vitest run src/scene/playback src/interactions/scene-playback` | ❌ created in task | ✅ green |
| 8-06-02 | 06 | 1 | WG-01 | T-08-12 | Task 2: Oracle and component test for the window | unit/e2e | `npx vitest run src/interactions/scene-playback` | ❌ created in task | ✅ green |
| 8-07-01 | 07 | 1 | WG-04,WG-01,WG-02 | T-08-13 | Task 1: End-to-end "a Level 1 mission is checked by npm run validate"  | e2e slice | `npm run validate:schemas` | ❌ created in task | ✅ green |
| 8-07-02 | 07 | 1 | WG-04,WG-01,WG-02 | T-08-14 | Task 2: Attempt mapping for every answer kind | unit/e2e | `npx vitest run src/watch-gym/attempt.test.ts` | ❌ created in task | ✅ green |
| 8-07-03 | 07 | 1 | WG-04,WG-01,WG-02 | T-08-15 | Task 3: Remaining Level 1 fixtures, rule edge cases and invalid fixtur | unit/e2e | `npx vitest run scripts/lib/content/rules/watch-gym.test.ts scripts/lib/content/rules.test.ts` | ❌ created in task | ✅ green |
| 8-08-01 | 08 | 2 | WG-01,WG-02 | T-08-17 | Task 1: End-to-end "open a mission and play its window" — lazy module, | e2e slice | `npx vitest run scripts/lib/content/vite-plugin.test.ts src/routes.test.ts` | ❌ created in task | ✅ green |
| 8-08-02 | 08 | 2 | WG-01,WG-02 | T-08-18 | Task 2: Answer on the panel, check, reveal and save (tap-point) | unit/e2e | `npx vitest run src/watch-gym` | ❌ created in task | ✅ green |
| 8-08-03 | 08 | 2 | WG-01,WG-02 | T-08-19 | Task 3: Copy lint scope, mission leak gate and the walker spec (axe, k | unit/e2e | `npx vitest run src/progress/copy-lint.test.ts` | ❌ created in task | ✅ green |
| 8-09-01 | 09 | 2 | T1-02 | T-08-20 | Task 1: End-to-end "tap the penalty area and read its Law 1 sizes" — m | e2e slice | `npx vitest run src/interactions/registry.test.ts src/interactions/pitch-explorer` | ❌ created in task | ✅ green |
| 8-09-02 | 09 | 2 | T1-02 | T-08-21 | Task 2: Model tests and LAW1 equals the registry | unit/e2e | `npx vitest run src/interactions/pitch-explorer src/pitch/geometry.test.ts` | ❌ created in task | ✅ green |
| 8-09-03 | 09 | 2 | T1-02 | T-08-20 | Task 3: Fixture step, manifest and walker run | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-10-01 | 10 | 3 | T1-02 | T-08-22 | Task 1: End-to-end "Track 1 part page shows Chapter 1: The pitch" — fi | e2e slice | `npx vitest run scripts/lib/content/vite-plugin.test.ts src/routes/tracks` | ❌ created in task | ✅ green |
| 8-10-02 | 10 | 3 | T1-02 | T-08-23 | Task 2: Parity, unit tests and walker spec for the part page states | unit/e2e | `npm run validate:schemas` | ❌ created in task | ✅ green |
| 8-10-03 | 10 | 3 | T1-02 | T-08-24 | Task 3: ADR 0022 and budget check | unit/e2e | `npx vitest run scripts/adr.test.ts` | ❌ created in task | ✅ green |
| 8-11-01 | 11 | 3 | WG-02,WG-01 | T-08-25 | Task 1: End-to-end "answer which flank on the pitch" — pick-zone throu | e2e slice | `npm run e2e -- tests/walker/watch-gym.spec.ts` | ❌ created in task | ✅ green |
| 8-11-02 | 11 | 3 | WG-02,WG-01 | T-08-26 | Task 2: pick-player frozen frame, Text version, Show the answer, revea | unit/e2e | `npx vitest run src/watch-gym` | ❌ created in task | ✅ green |
| 8-11-03 | 11 | 3 | WG-02,WG-01 | T-08-25 | Task 3: Player modes, after-reveal actions and the watch-gym-clip inte | unit/e2e | `npx vitest run src/interactions/registry.test.ts src/watch-gym` | ❌ created in task | ✅ green |
| 8-12-01 | 12 | 3 | T1-02 | T-08-27 | Task 1: End-to-end "pitch-markings lesson from hook to connect" — spec | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-12-02 | 12 | 3 | T1-02 | T-08-28 | Task 2: pitch-areas lesson | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-12-03 | 12 | 3 | T1-02 | T-08-29 | Task 3: Screen review of every step before verification | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-13-01 | 13 | 4 | WG-01 | T-08-31 | Task 1: End-to-end "find Watch Gym in the nav and open a clip from the | e2e slice | `npx vitest run src/routes.test.ts src/ui/shell` | ❌ created in task | ✅ green |
| 8-13-02 | 13 | 4 | WG-01 | T-08-31 | Task 2: Watch Gym list profiles and walker states | unit/e2e | `npx vitest run src/progress/profiles` | ❌ created in task | ✅ green |
| 8-14-01 | 14 | 4 | WG-01,T1-02 | T-08-32 | Task 1: End-to-end "Track 4 page links to the Watch Gym" — per-track a | e2e slice | `npx vitest run scripts/lib/content src/routes/tracks schemas` | ❌ created in task | ✅ green |
| 8-14-02 | 14 | 4 | WG-01,T1-02 | T-08-33 | Task 2: chapters and chapter-end rules | unit/e2e | `npx vitest run scripts/lib/content/rules/chapters.test.ts scripts/lib/content/rules.test.ts` | ❌ created in task | ✅ green |
| 8-14-03 | 14 | 4 | WG-01,T1-02 | T-08-32 | Task 3: prereq-shipped rule | unit/e2e | `npx vitest run scripts/lib/content/rules/prereq.test.ts scripts/lib/content/rules.test.ts` | ❌ created in task | ✅ green |
| 8-15-01 | 15 | 4 | WG-01,WG-02 | T-08-34 | Task 1: End-to-end "a real mission gets a worksheet for the verifier"  | e2e slice | `npx vitest run scripts/lib/content/contentHash.test.ts scripts/content/verify-content.test.ts` | ❌ created in task | ✅ green |
| 8-15-02 | 15 | 4 | WG-01,WG-02 | T-08-35 | Task 2: The flank and scorer missions | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-15-03 | 15 | 4 | WG-01,WG-02 | T-08-36 | Task 3: watch-gym-verified gate, lesson-to-mission rule and missions f | unit/e2e | `npx vitest run scripts/lib/content/rules/watch-gym.test.ts scripts/lib/content/rules.test.ts scripts/content/f` | ❌ created in task | ✅ green |
| 8-16-01 | 16 | 4 | T1-02 | T-08-37 | Task 1: End-to-end "a VAR rule shows its edition date" — registry date | e2e slice | `node scripts/research/build-registry.ts --check` | ❌ created in task | ✅ green |
| 8-16-02 | 16 | 4 | T1-02 | T-08-38 | Task 2: players-and-substitutions lesson | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-16-03 | 16 | 4 | T1-02 | T-08-39 | Task 3: Screen review of both lessons before verification | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-17-01 | 17 | 5 | T1-02 | T-08-40 | Task 1: End-to-end "an authored kick-off picture renders with its hone | e2e slice | `npx vitest run scripts/lib/content/vite-plugin.test.ts src/content/mdx` | ❌ created in task | ✅ green |
| 8-17-02 | 17 | 5 | T1-02 | T-08-41 | Task 2: scene-playback accepts authored scenes; validator rule | unit/e2e | `npx vitest run scripts/lib/content src/interactions/scene-playback` | ❌ created in task | ✅ green |
| 8-17-03 | 17 | 5 | T1-02 | T-08-40 | Task 3: ADR 0024 and bundle check | unit/e2e | `npx vitest run scripts/adr.test.ts` | ❌ created in task | ✅ green |
| 8-18-01 | 18 | 5 | WG-01,WG-02 | T-08-42 | Task 1: End-to-end "play my own file for this mission" — interface, lo | e2e slice | `npx vitest run src/watch-gym` | ❌ created in task | ✅ green |
| 8-18-02 | 18 | 5 | WG-01,WG-02 | T-08-43 | Task 2: The "Your own clip" practice page | unit/e2e | `npx vitest run src/routes.test.ts src/watch-gym` | ❌ created in task | ✅ green |
| 8-18-03 | 18 | 5 | WG-01,WG-02 | T-08-44 | Task 3: Walker cases for every own-clip state | unit/e2e | `npm run e2e -- tests/walker/own-clip.spec.ts` | ❌ created in task | ✅ green |
| 8-19-01 | 19 | 5 | T1-02,WG-01 | T-08-45 | Task 1: End-to-end "Chapter 1 wrap-up is ready for the verifier" — end | e2e slice | `npx vitest run scripts/lib/content/contentHash.test.ts scripts/content/verify-content.test.ts` | ❌ created in task | ✅ green |
| 8-19-02 | 19 | 5 | T1-02,WG-01 | T-08-46 | Task 2: chapters-verified gate | unit/e2e | `npx vitest run scripts/lib/content/rules/chapters.test.ts scripts/lib/content/rules.test.ts` | ❌ created in task | ✅ green |
| 8-19-03 | 19 | 5 | T1-02,WG-01 | T-08-47 | Task 3: chapters freeze section | unit/e2e | `npx vitest run scripts/content/freeze.test.ts scripts/check-frozen.test.ts` | ❌ created in task | ✅ green |
| 8-20-01 | 20 | 5 | WG-01,WG-02 | T-08-48 | Task 1: End-to-end "a lesson that plays one real clip" — spec, MDX, em | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-20-02 | 20 | 5 | WG-01,WG-02 | T-08-49 | Task 2: Screen review before verification | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-21-01 | 21 | 5 | WG-01 | T-08-50 | Task 1: End-to-end "a mission is independently checked and recorded" — | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-21-02 | 21 | 5 | WG-01 | T-08-51 | Task 2: Chapter 2 part A lessons | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-22-01 | 22 | 6 | WG-01,T1-02 | T-08-53 | Task 1: End-to-end "finish a chapter wrap-up" — route, page with three | e2e slice | `npx vitest run src/routes/tracks src/routes.test.ts scripts/lib/content/vite-plugin.test.ts` | ❌ created in task | ✅ green |
| 8-22-02 | 22 | 6 | WG-01,T1-02 | T-08-54 | Task 2: Wrap-up row on the part page | unit/e2e | `npx vitest run src/routes/tracks` | ❌ created in task | ✅ green |
| 8-22-03 | 22 | 6 | WG-01,T1-02 | T-08-55 | Task 3: Walker states and the chapter1-done profile | unit/e2e | `npx vitest run src/progress/profiles/chapter1-done.test.ts` | ❌ created in task | ✅ green |
| 8-23-01 | 23 | 6 | WG-01,WG-02,WG-03,WG-04 | T-08-56 | Task 1: End-to-end "Watch Gym Level 1 is in the study build" — status, | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-23-02 | 23 | 6 | WG-01,WG-02,WG-03,WG-04 | T-08-57 | Task 2: Screen review of every Watch Gym state | unit/e2e | `npm run e2e -- tests/walker/watch-gym-list.spec.ts tests/walker/watch-gym.spec.ts tests/walker/own-clip.spec.t` | ❌ created in task | ✅ green |
| 8-24-01 | 24 | 6 | T1-02,WG-01 | T-08-59 | Task 1: End-to-end "a Chapter 1 law lesson is independently recorded"  | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-24-02 | 24 | 6 | T1-02,WG-01 | T-08-60 | Task 2: Intro lesson and the Chapter 1 wrap-up record | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-25-01 | 25 | 6 | T1-02 | T-08-61 | Task 1: End-to-end "when is the ball out, and when is it a goal" — bal | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-25-02 | 25 | 6 | T1-02 | T-08-62 | Task 2: Restarts lesson with authored Law illustrations | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-25-03 | 25 | 6 | T1-02 | T-08-61 | Task 3: Chapter 2 entry, its wrap-up block, and the screen review | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-26-01 | 26 | 7 | T1-02,WG-01,WG-02,WG-03,WG-04 | T-08-63 | Task 1: End-to-end "Chapter 1 is in the study build" — shippable, walk | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-26-02 | 26 | 7 | T1-02,WG-01,WG-02,WG-03,WG-04 | T-08-64 | Task 2: Screen review of the part page and the Chapter 1 wrap-up | unit/e2e | `npm run e2e -- tests/walker/wrap.spec.ts tests/walker/chapters.spec.ts` | ❌ created in task | ✅ green |
| 8-27-01 | 27 | 7 | T1-02 | T-08-65 | Task 1: End-to-end "the restarts lesson and its Law pictures are indep | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-27-02 | 27 | 7 | T1-02 | T-08-66 | Task 2: Chapter 2 wrap-up record | unit/e2e | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-28-01 | 28 | 8 | T1-02 | T-08-67 | Task 1: End-to-end "Chapter 2 is in the study build" — shippable, walk | e2e slice | `node scripts/validate-content.ts` | ❌ created in task | ✅ green |
| 8-28-02 | 28 | 8 | T1-02 | T-08-68 | Task 2: Screen review of the Chapter 2 wrap-up and part page | unit/e2e | `npm run e2e -- tests/walker/wrap.spec.ts tests/walker/chapters.spec.ts` | ❌ created in task | ✅ green |
| 8-29-01 | 29 | 9 | T1-02,WG-01,WG-02,WG-03,WG-04 | T-08-69 | Task 1: End-to-end "every gate is green on the phase branch" | e2e slice | `npm test` | ❌ created in task | ✅ green |
| 8-29-02 | 29 | 9 | T1-02,WG-01,WG-02,WG-03,WG-04 | T-08-70 | Task 2: Open-axis sweep and the validation map | unit/e2e | `node -e "const t=require('fs').readFileSync('.planning/phases/08-track-1-watch-gym-level-1/08-VALIDATION.md','` | ❌ created in task | ✅ green |
| 8-30-01 | 30 | 10 | WG-01 | T-08-71 | Task 1: End-to-end pre-flight — the recipe is wired and the learner's  | e2e slice | `npx vitest run scripts/pipeline-wiring.test.ts` | ❌ created in task | ✅ green |
| 8-30-02 | 30 | 10 | WG-01 | T-08-72 | Task 2: Learner runs the recipe tests and the data step | manual (learner) | human-check | ❌ created in task | ⏭ deferred |
| 8-30-03 | 30 | 10 | WG-01 | T-08-73 | Task 3: Check the produced artifacts (only if the data step ran) | unit/e2e | `npm run guard:immutable` | ❌ created in task | ⏭ deferred |
| 8-31-01 | 31 | 5 | WG-03 | T-08-30 | Task 1: End-to-end "a low day is one clip" — picker, home input, sessi | e2e slice | `npx vitest run src/progress/session.test.ts src/progress/homeSnapshot.test.ts src/watch-gym` | ❌ created in task | ✅ green |
| 8-31-02 | 31 | 5 | WG-03 | T-08-74 | Task 2: Low-energy profile and walker expectations | unit/e2e | `npx vitest run src/progress/profiles` | ❌ created in task | ✅ green |
| 8-32-01 | 32 | 2 | WG-04,WG-03 | T-08-75 | Task 1: End-to-end "a Level 4 half fits the Level 1 schema and stores  | e2e slice | `npx vitest run src/schemas/watchGym.test.ts` | ❌ created in task | ✅ green |
| 8-32-02 | 32 | 2 | WG-04,WG-03 | T-08-75 | Task 2: nextClip selector | unit/e2e | `npx vitest run src/watch-gym/select.test.ts` | ❌ created in task | ✅ green |

*Status: ✅ green · ❌ red · ⚠️ flaky · ⏭ deferred (non-blocking learner step, recorded in deferred-items.md)*

*Gate run 2026-12-04 (08-29): every row green except 8-30-02 (learner data run, "later") and 8-30-03 (runs only after it), both deferred to 8.1 by design (D-29). Two walker load flakes fired and passed alone; see 08-29-SUMMARY.md.*

---

## Wave 0 Requirements

- [x] `scripts/content/shell-growth.test.ts` — N-lesson growth test (08-01)
- [x] CI walker shards + `build` gate, `scripts/ci-walker.test.ts` (08-02); legend race fix (08-02)
- [x] `schemas/watch-gym.schema.json` + `src/schemas/watchGym.ts` + parity (08-07); L2-L5 fixtures and `src/schemas/watchGym.test.ts` (08-32)
- [x] `schemas/chapters.schema.json` + `src/schemas/chapters.ts` + parity (08-10)
- [x] Rules + invalid fixtures: `watch-gym` (08-07), `watch-gym-verified` (08-15), `chapters`, `chapter-end`, `prereq-shipped` (08-14), `chapters-verified` (08-19), `authored-scenes` (08-17)
- [x] Content-hash kinds `watch-gym` (08-15) and `chapters` (08-19); freeze sections `missions` (08-15) and `chapters` (08-19)
- [x] Oracles `tests/oracles/pitch-explorer.ts` (08-09) and `tests/oracles/watch-gym-clip.ts` (08-11)
- [x] Walker profiles `wg-fresh`, `wg-some-played`, `wg-all-played`, `low-energy-clip` (08-31), `chapter1-done` (08-22)
- [x] Local-file walker clip made in the browser at test time (08-18; no binary asset tracked)
- [x] Framework install: none

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Recipe pytest and the data run produce new clips | WG-01 (criterion 5) | Agents never run python (D-28); only the learner and CI may | 08-30: learner runs `npm run pipeline:test` then `npm run data`; CI `pipeline` job runs pytest at the phase PR |
| Walker shards and the `build` gate on GitHub | (criterion 1) | Needs a pushed branch; read at the phase PR | gsd-ship: four `walker` jobs and a green `build` job on the PR |
| Fact accuracy of lessons, missions and wrap-ups | T1-02, WG-01 | Judged by a separate Opus verifier against sources | 08-21, 08-24, 08-27 records; `shippable` gates in `npm run validate` enforce them |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies (one learner checkpoint task uses `<human-check>`)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (list above, each owned by a plan)
- [x] No watch-mode flags (`vitest run`, `playwright test`)
- [x] Feedback latency within the stated quick-run bound (checked at 08-29: the two touched unit files ran in about 1 s, the full `npm test` in 46 s)
- [ ] `nyquist_compliant: true` set in frontmatter (left false at 08-29: rows 8-30-02 and 8-30-03, the learner data run, are deferred to 8.1; set it when that run is green)

**Approval:** 08-29 gate passed on 2026-12-04 for every row except the deferred learner data run (8-30-02, 8-30-03); `nyquist_compliant` stays false until that run happens.
