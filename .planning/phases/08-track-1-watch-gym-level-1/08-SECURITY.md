---
phase: "8"
slug: "track-1-watch-gym-level-1"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-04"
---

# Phase 8 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| content tree → build | Mission, chapter, scene and lesson `status` decide what a study or Vercel build ships | Authored content; draft, fixture and Level 2-5 content must not reach `dist/` |
| mission and chapter JSON → validator → shippable gate | The validator trusts a verification record to let a mission, chapter wrap-up or lesson ship | Self-attested JSON (ADR 0017) |
| fetched web page → verifier → repo | An Opus verifier reads third-party pages and writes records | Untrusted page text; only a hash and a paraphrase of at most 25 words are kept |
| published scene file → clip stage | A reconstruction is fetched from `/data/` and parsed | Bytes checked against the catalog sha256, then the Scene schema |
| learner's own video file → browser | The own-clip page plays a local file | Object URL only; never read, uploaded or stored |
| URL → routes | `:missionId`, `:trackId`, `:partId`, `:chapterEndId`, `?low=1`, `?missing=1`, `?tnk-*` | Untrusted strings, compared literally against build data |
| import file → IndexedDB | An imported export may carry forged `chapterEnds` or attempt rows | Untrusted JSON, size-capped and strict-Zod-parsed (Phase 6 path) |
| learner free text → storage → render | Wrap-up notes (400 and 300 characters) | Free text, rendered as React text only |
| walker hooks → study build | Profile, clock and clip-list overrides for tests | Fixtures build only; absent from study and Vercel builds |
| pipeline → data/ → public/data | The `wyscout-moments` recipe writes immutable versions | Licensed open data; raw files stay git-ignored |
| CI workflow → required check | The sharded walker feeds the required `build` check | Job results; a skipped shard must not pass |
| repo → public | The repo is public | ADRs, planning files, baselines; no screenshots or reports |
| npm registry → node_modules | Reserved T-08-SC row on every plan | No install in this phase |

---

## Threat Register

Built from the `<threat_model>` sections of 08-01..08-32-PLAN.md (75 threat ids T-08-01..T-08-75, plus the reserved T-08-SC row that every plan repeats; 76 rows). Verified against HEAD `2d1a7eb` (after the code-review fixes in 08-REVIEW-FIX.md), with the Phase 7 merge `83a6101` as the diff base. ASVS L1, so the test is "the mitigation is present at the right file"; boundary placement was also checked for the route, import, build-selection and CI-gate threats. Plan T-08-30 sits in 08-31-PLAN.md and T-08-31 in 08-13-PLAN.md, so ids are not in plan order.

| Threat ID | Category | Component | Severity | Disposition | Mitigation evidence | Status |
|---|---|---|---|---|---|---|
| T-08-01 | Information disclosure | `virtual:tnk-lesson-meta/<id>` | medium | mitigate | scripts/lib/content/vite-plugin.ts:1524-1532 the meta `load` throws `no included lesson` for any id outside `selectLessons(...)` (the spec twin at :1515-1522); fresh study build: `node scripts/check-bundle.ts`: "bundle ok: 177 files"; scripts/content/shell-growth.test.ts passes | CLOSED |
| T-08-02 | Denial of service | growth test temp builds | low | accept | AR-08-01; scripts/content/shell-growth.test.ts:75 `mkdtempSync(tmpdir())`, :65 `afterAll` and :116 `rmSync`; header lines 4-8 say the builds never touch the repo's dist folders | ACCEPTED |
| T-08-03 | Elevation of privilege | `build` gate job | high | mitigate | .github/workflows/ci.yml:103-123 `build` has `needs: [walker]`, `if: always()` and a last step (`if: always()`) that runs `test "$WALKER_RESULT" = "success"` with `needs.walker.result`; scripts/ci-walker.test.ts:98-110 asserts all three and passes | CLOSED |
| T-08-04 | Tampering | workflow actions | medium | mitigate | ci.yml:10-11 `permissions: contents: read`; 0 `uses:` lines without a 40-hex SHA; the phase diff of ci.yml adds only checkout and setup-node at the existing SHAs; the shard index reaches the script through env (:88-91), never interpolated | CLOSED |
| T-08-05 | Information disclosure | raw Wyscout/StatsBomb files | high | mitigate | pipeline/tests/synthetic.py and test_recipe_wyscout_moments.py:302 use synthetic data; the recipe writes only through `write_scenes_version` (manifest.py:259-312) into `data/<dataset>/<version>`; `git ls-files pipeline/data` is empty and `**/raw/` is ignored (.gitignore:23); deploy/ and vercel.json have no diff; check-bundle.ts was only strengthened (mission leak texts); pytest not run here (CI `pipeline` job) | CLOSED |
| T-08-06 | Tampering | existing dataset version | medium | mitigate | `node scripts/check-immutable.ts --base 83a6101`: "immutable: ok"; `git diff --stat 83a6101..HEAD -- data public/data` is empty; manifest.py `write_version` refuses an existing version with different content (:192-204) | CLOSED |
| T-08-07 | Repudiation | licence credit | low | mitigate | wyscout_moments.py:555 `attribution=ATTRIBUTION` (imported from wyscout_goal, :36); manifest.py:285-295 licence and attribution come from the allow-list source; test_recipe_wyscout_moments.py:169 asserts equality | CLOSED |
| T-08-08 | Tampering | palette thresholds | medium | mitigate | scripts/design/check-palette.ts diff is one added row `ink-muted-surface` (min 3); no existing `min` changed; `node scripts/design/check-palette.ts`: PASS floodlit dark and light; docs/DESIGN.md gains one table column | CLOSED |
| T-08-09 | Spoofing | legend words | low | mitigate | src/pitch/glyphs/law.test.tsx:65-68 asserts unique ids and unique legend words across every registry; passes | CLOSED |
| T-08-10 | Tampering | `chapterEnds` row in an imported file | medium | mitigate | src/progress/schema.ts:137-140 strict `chapterEndsValueSchema` (version 1, capped record of instants), :154 row union; schemas/progress-export.schema.json:705-735 (`maxProperties` 64, kebab property names); src/progress/export.test.ts:300-312 a forged `Not Kebab` key is `damaged` | CLOSED |
| T-08-11 | Denial of service | oversized `done` map | low | mitigate | schema.ts:32-36 kebab key at most 80 chars, :69 `MAX_PLACEMENT_ENTRIES = 64`, :91-94 capped record; export.ts:25 20 MB import cap, :209 size refusal | CLOSED |
| T-08-12 | Tampering | `window` prop | low | mitigate | src/interactions/schemas.ts:147-150 tuple 0..3600 with `from < to`; src/scene/playback/store.ts:73-81 `resolveWindow` clamps to the scene and falls back to the whole scene; store.test.ts:318-322 | CLOSED |
| T-08-13 | Information disclosure | mission dataset field | high | mitigate | scripts/lib/content/rules/watch-gym.ts:38 `SHIPPABLE_DATASETS = [wyscout, dfl]`, :268 refusal at Level 1; :164-181 every scene must be in public/data/catalog.json; invalid fixture content/_fixtures/invalid/watch-gym--level-1; watch-gym.test.ts passes | CLOSED |
| T-08-14 | Tampering | mission JSON | medium | mitigate | src/schemas/watchGym.ts:45-108 `z.strictObject` throughout, schemas/watch-gym.schema.json; vite-plugin.ts:1157-1180 `discoverMissions` stops the build naming the file; rules/watch-gym.ts:161 unique ids, :345-360 one schema-broken report per file; watchGym.test.ts passes | CLOSED |
| T-08-15 | Spoofing | league wording | medium | mitigate | rules/watch-gym.ts:208-221 refuses `Premier League` league text when the dataset is not wyscout (ADR 0008); tested in watch-gym.test.ts | CLOSED |
| T-08-16 | Information disclosure | gambling or refused sources in reveal text | medium | mitigate | rules/suitable.ts:84-88 reads every mission's `sources`; registered at rules/index.ts:254; registry entry `src-breakingthelines-watch-space` is `unsuitable: gambling-promotion` and is cited only by the invalid fixture content/_fixtures/invalid/source-suitable | CLOSED |
| T-08-17 | Information disclosure | `virtual:tnk-watch-gym` | high | mitigate | vite-plugin.ts:1189-1200 `selectMissions` (study and Vercel: shipped only, never a fixture); scripts/check-bundle.ts:143-171 `missionLeaksFrom` wired at :221; `build:vercel` (package.json:13) runs validate then check-bundle; fresh study build: "bundle ok: 177 files" and 0 files hold `fx-wg` or `_fixtures`; vite-plugin.test.ts:836-857, check-bundle.test.ts:551-614 | CLOSED |
| T-08-18 | Tampering | `:missionId` param | low | mitigate | src/routes/watch-gym/MissionPage.tsx:49-50 `isMissionId` (src/watch-gym/missions.ts:36, `includes` against the build's ids), else `redirect(UNKNOWN_MISSION_HREF)`; the raw id is never rendered; no HTML sink exists in src/ (grep: none) | CLOSED |
| T-08-19 | Tampering | attempt rows | low | mitigate | src/watch-gym/attempt.ts:58-85 `toAttemptRow`; record.ts:48-60 `attemptRowSchema.safeParse` before `tx.attempts.add`, one transaction, `try/catch` returns false; record.test.ts passes | CLOSED |
| T-08-20 | Tampering | `pitchExplorerProps` | low | mitigate | src/interactions/schemas.ts:250-268 strict props (marking enum, at most 8, `prompt` `text(200)`), :340 in `INTERACTION_PROPS`; scripts/lib/content/rules/interactions.ts:445 `interaction-props` rule; pitch-explorer/model.test.ts passes | CLOSED |
| T-08-21 | Repudiation | Law 1 figures | medium | mitigate | src/pitch/geometry.test.ts:75+ "LAW1 against the source registry" reads the `src-ifab-laws-2026-27` excerpts from research/SOURCE_REGISTRY.json; pitch-explorer/model.ts:70-76 builds every figure from `LAW1`; passes | CLOSED |
| T-08-22 | Information disclosure | `virtual:tnk-chapters/<track>` | medium | mitigate | vite-plugin.ts:902-934 `buildChaptersModule` lists included lessons only and the first empty chapter by title; the wrap-up (`end`) is added only when every lesson and the mission are in the build (:915-922); vite-plugin.test.ts:1037 | CLOSED |
| T-08-23 | Tampering | `chapters.json` | medium | mitigate | vite-plugin.ts:889-894 `readChaptersFile` throws naming the file; src/schemas/chapters.ts:25-53 `z.strictObject`; schemas/chapters.schema.json; schemas.test.ts passes; `chapters` rule in rules/chapters.ts | CLOSED |
| T-08-24 | Tampering | route params | low | mitigate | src/content/chapters.ts:18 `Object.hasOwn(chapterModules, trackId)` else null; vite-plugin.ts:1482-1487 refuses an unknown track; WrapPage.tsx:128-140 `wrapTarget` finds ids in the build's module only; ids are never rendered raw | CLOSED |
| T-08-25 | Tampering | `watchGymClipProps.missionId` | low | mitigate | src/interactions/schemas.ts:308 `z.strictObject({ missionId: kebabId })`; rules/watch-gym.ts:509-536 `watch-gym-clip` rule (Level 1 mission exists; a shipped lesson names a shipped mission); src/interactions/watch-gym-clip/WatchGymClip.tsx:38-60 unknown id shows the error panel and `onDone` releases the step | CLOSED |
| T-08-26 | Repudiation | shown vs graded attempts | low | mitigate | src/watch-gym/attempt.ts:68-72 a shown attempt carries `payload { clipId }` only; attempt.test.ts:106 and answers.test.ts:2 assert neither tap nor choiceId | CLOSED |
| T-08-27 | Repudiation | lesson claims | high | mitigate | `node scripts/validate-content.ts`: "13 lessons checked, no problems."; all 10 shipped lessons have a record by a different verifier on `claude-opus-5-5`; claims are wrapped and sourced (`claims` rule, validate clean); 188 of 188 claims across all 17 committed records are `supported` | CLOSED |
| T-08-28 | Information disclosure | draft lesson in study build | medium | mitigate | scripts/lib/content/select.ts has no diff since base; all 10 lessons are `shipped`; fresh study build passes check-bundle; `build:vercel` runs `validate-content` first (package.json:13) | CLOSED |
| T-08-29 | Information disclosure | screenshots in a public repo | medium | mitigate | .gitignore:47 `test-results/`, :49 `blob-report/`; `git ls-files` shows nothing under test-results, blob-report, playwright-report or feedback; no image added outside tests/visual/__baselines__ in the phase diff; `node scripts/guard-files.ts --tracked`: "1902 file(s) ok" | CLOSED |
| T-08-30 | Tampering | `?low=1` | low | accept | AR-08-02; src/routes/watch-gym/MissionPage.tsx:51 exact `=== "1"`; tests/walker/session.spec.ts:454 asserts another value is not a low-energy session | ACCEPTED |
| T-08-31 | Elevation of privilege | walker seed hooks | medium | mitigate | src/main.tsx:18 loads the hooks only when `VITE_INCLUDE_FIXTURES === "1"`; walker-hooks.ts:29,107 port allow-list 4174-4176; fresh study build holds 0 files with `tnk-profile`, `tnk-clips`, `setClipIdsForWalker` or `tnk:walker`; check-bundle `fixture-leak` marker gate passes; walker-hooks.test.ts passes | CLOSED |
| T-08-32 | Information disclosure | scout model answers citing unsuitable sources | medium | mitigate | rules/suitable.ts:79 `contentFiles` includes `ctx.chapters`, so every model-answer `sources` entry is checked; runs on every validate (clean) | CLOSED |
| T-08-33 | Tampering | activity routes | low | mitigate | src/schemas/activities.ts:18,23 `z.enum(ACTIVITY_ROUTES)` and schemas/activities.schema.json:25 list the same four routes; the one Phase 8 row routes to `/watch-gym` (content/tracks/t04-watch-gym/activities.json); rules/activities.ts | CLOSED |
| T-08-34 | Spoofing | verification record | high | mitigate | scripts/content/verify-content.ts:399-408 refuses author-as-verifier and non-Opus (verify-content.test.ts:386-398); rules/watch-gym.ts:415-421 re-checks verifier, hash and Opus on every validate; mission records: author `gsd-executor/08-15`, verifiers `gsd-verifier/08-21` and `08-23-reverify`, model `claude-opus-5-5` | CLOSED (residual AR-08-03) |
| T-08-35 | Tampering | shipped mission ids | medium | mitigate | content/frozen.lock.json `missions` section (3 missions with their question ids); scripts/check-frozen.ts:30-58 and check-frozen.test.ts:719-760; `check-frozen --base 83a6101`: "221 frozen entries unchanged" | CLOSED |
| T-08-36 | Repudiation | data claims about the scene | medium | mitigate | scripts/lib/content/contentClaims.ts:177-213 `missionClaims` covers the title, dataset, league and clip window, each watch item, and each question's prompt, answer key and reveal; the 3 mission records hold 5 claims each, all `supported` | CLOSED |
| T-08-37 | Tampering | registry `effective_date` | high | mitigate | registry diff adds `effective_date: 2026-07-01` to exactly `src-ifab-offside` and `src-ifab-var-protocol`, equal to `src-ifab-laws-2026-27`; 08-16-SUMMARY.md:46,62 quotes the "Laws of the game 2026/27" header; `build-registry.ts --check`: "registry up to date (220 entries)" | CLOSED |
| T-08-38 | Information disclosure | robots-forbidden or gambling sources | medium | mitigate | both added pages are `automated_access: yes`; `source-suitable` as T-08-16; `grep` finds `src-breakingthelines-watch-space` only in the registry and the invalid fixture, never in shipped content | CLOSED |
| T-08-39 | Repudiation | lesson claims | high | mitigate | records for pitch-markings, pitch-areas (`gsd-verifier/08-24`, `08-24-reverify`), players-and-substitutions and referee-team (`gsd-verifier/08-21-reverify`), all Opus, all claims `supported`; `shippable` re-checks on every validate; an unsupported claim found in the first runs was fixed before shipping (08-21 and 08-24 summaries) | CLOSED (residual AR-08-03) |
| T-08-40 | Spoofing | authored scene shown as data | medium | mitigate | src/content/mdx/Visual.tsx:37-43 `ILLUSTRATION_LABEL`; ScenePlayback.tsx:76,94 shows it for `scene.kind === "authored"`; rules/authored-scenes.ts:75-125 refuses authored media in a mission; ScenePlayback.test.tsx:312,323 and claims.test.tsx:423-467 | CLOSED |
| T-08-41 | Tampering | scene files | low | mitigate | src/scene/authored.ts:44 `parseScene`; rules/authored-scenes.ts:41-90 `sceneProblems` (parse, kind `authored`, Law excerpts with registry hash); vite-plugin.ts:989-1030 and :1468 only referenced ids get a module; published scenes: clipScene.ts:23-47 `safeDataPath`, sha256 against the catalog, `parseScene` | CLOSED |
| T-08-42 | Information disclosure | local video file | high | mitigate | src/watch-gym/LocalClipPicker.tsx:57-67 `createObjectURL`, `revokeObjectURL` on change, clear and unmount; grep of src/watch-gym and src/routes/watch-gym finds no `FileReader`, `arrayBuffer` of the file, IndexedDB, `localStorage` or `fetch` of it; the file name is React text (LocalClipPicker.tsx:138, OwnClipPage.tsx:221); an `own-clip` attempt holds the clip id only (attempt.ts:72, 99); own-clip.spec.ts:168 only `blob:` requests | CLOSED |
| T-08-43 | Denial of service | huge or malformed file | low | mitigate | src/watch-gym/localVideo.ts:80-94 `error` event sets the failed state; ClipStage.tsx:273 `element.error`; the reconstruction stays; nothing is read into JS memory (localVideo.ts header) | CLOSED |
| T-08-44 | Tampering | CSP | medium | mitigate | vercel.json has no diff since base; line 16 keeps `media-src 'self' blob:` and `connect-src 'self'` | CLOSED |
| T-08-45 | Spoofing | chapter records | high | mitigate | scripts/lib/content/rules/chapters.ts:441-449 re-checks author, hash and Opus on every validate; verify-content.ts:193-217 chapter extractor; records: the-pitch (`gsd-executor/08-19` vs `gsd-verifier/08-24-reverify`), the-match-and-its-officials (`gsd-executor/08-25` vs `gsd-verifier/08-27`), both Opus; invalid fixture `chapters-verified` | CLOSED (residual AR-08-03) |
| T-08-46 | Tampering | shipped chapter ids | medium | mitigate | content/frozen.lock.json `chapters` section (the-pitch, the-match-and-its-officials); scripts/check-frozen.ts:33,57-58,177-209; same `check-frozen` run as T-08-35 | CLOSED |
| T-08-47 | Information disclosure | unsuitable sources in model answers | medium | mitigate | rules/suitable.ts:79 as T-08-32, plus the chapter records of T-08-45 | CLOSED |
| T-08-48 | Tampering | `ConnectRow to` | low | mitigate | src/content/mdx/ConnectRow.tsx:78 `isAppPath` (src/content/url.ts:43-45: allowed URL and a leading `/`); rules/safety.ts:234-244 `link-scheme` reads `href`, `src` and `to`; ConnectRow.test.tsx:66-85 refuses `https:`, `javascript:` and `//` | CLOSED |
| T-08-49 | Repudiation | learning-science claims | medium | mitigate | one-question-clips record: 11 claims, all `supported`, verifier `gsd-verifier/08-24-reverify`, Opus; one claim was reworded after an `unsupported` verdict (08-24-SUMMARY.md:128) | CLOSED (residual AR-08-03) |
| T-08-50 | Spoofing | verifier identity | high | mitigate | verify-content.ts:399-408 and the lesson helper scripts/content/verify-lesson.ts refuse author-as-verifier and non-Opus; every Phase 8 record names a different verifier on `claude-opus-5-5` | CLOSED (residual AR-08-03) |
| T-08-51 | Information disclosure | fetched passages | medium | mitigate | src/schemas/contentVerification.ts and src/schemas/lesson.ts are strict with no passage field; 0 `passage` keys in the 17 committed records; longest excerpt 25 words; verdict files stay in git-ignored test-results/ (none tracked) | CLOSED |
| T-08-52 | Elevation of privilege | robots-forbidden pages | medium | mitigate | verify-content.ts:456-460 refuses a read of an `automated_access: no` source without `--manual-check` (verify-content.test.ts:198-220); shippable.ts:376-391 `contentReadProblem` re-checks mission, chapter, placement and role records on every validate; no mission or chapter record cites such a source; the Rogerson 403 and the PubMed challenge were not retried (08-21 and 08-24 summaries). Lesson records have no such gate: see W-2 | CLOSED (residual AR-08-04) |
| T-08-53 | Tampering | note text | low | mitigate | src/routes/tracks/wrapNotes.ts:15,57 slice to 400 and 300 before save; WrapPage.tsx:521 `maxLength`; schema.ts:302-308 `noteRowSchema` text at most 2000; text is React text; wrapNotes.test.ts:67-74, wrap.test.tsx:186-189 | CLOSED |
| T-08-54 | Information disclosure | fixture chapter in study build | medium | mitigate | vite-plugin.ts:1503 reads the fixture chapters file only when `mode.includeFixtures`; fresh study build holds 0 files with `fx-wg` or `_fixtures`; `fixture-leak` gate passes | CLOSED |
| T-08-55 | Tampering | route params | low | mitigate | src/content/chapters.ts:18 and WrapPage.tsx:128-140 as T-08-24; unknown, no wrap-up, another part and failed chunk are tested in wrap.test.tsx | CLOSED |
| T-08-56 | Tampering | mission text after verification | high | mitigate | ship commits ad00b3b and 212e749 change one `status` line per mission; rules/watch-gym.ts:418 `contentFileSha256` excludes status and is re-checked on every validate (clean) | CLOSED |
| T-08-57 | Information disclosure | fixture missions in study build | medium | mitigate | fresh study build: 0 files hold `fx-wg` or `_fixtures`; `selectMissions` never takes a fixture in the study build (vite-plugin.test.ts:836-857) | CLOSED |
| T-08-58 | Information disclosure | screenshots in public repo | medium | mitigate | as T-08-29: test-results/ and blob-report/ ignored, nothing tracked, no image outside the Linux baselines | CLOSED |
| T-08-59 | Spoofing | verifier identity | high | mitigate | as T-08-50: verifiers `gsd-verifier/08-24` and `08-24-reverify` against authors `gsd-executor/08-12` and `08-20`; Opus | CLOSED (residual AR-08-03) |
| T-08-60 | Information disclosure | fetched passages | medium | mitigate | as T-08-51 | CLOSED |
| T-08-61 | Spoofing | authored restart scenes | medium | mitigate | rules/authored-scenes.ts requires Law excerpts with a matching registry hash on every authored scene (4 files in content/scenes/); label as T-08-40; the restart lessons are verified by `gsd-verifier/08-27` and `08-27-reverify` (Opus) | CLOSED (residual AR-08-03) |
| T-08-62 | Repudiation | Law claims and model answers | high | mitigate | records for ball-in-and-out-of-play, kick-off-and-dropped-ball and the chapter the-match-and-its-officials: separate Opus verifier, all claims `supported`; gates re-run on every validate | CLOSED (residual AR-08-03) |
| T-08-63 | Tampering | lesson text after verification | high | mitigate | ship commits e64aee4 and dfd25df: each `lesson.json` diff is `status` and `shippedAt` only; `shippable` hash check clean | CLOSED |
| T-08-64 | Information disclosure | announcement of absent content | low | mitigate | both Phase 8 entries in content/whats-new.json carry `lessonIds`; vite-plugin.ts:552-560 `announcedOnly`; vite-plugin.test.ts:426-430; rules/whats-new.ts | CLOSED |
| T-08-65 | Spoofing | verifier identity | high | mitigate | as T-08-50: `gsd-verifier/08-27` and `08-27-reverify`, Opus, authors differ | CLOSED (residual AR-08-03) |
| T-08-66 | Information disclosure | fetched passages | medium | mitigate | as T-08-51 | CLOSED |
| T-08-67 | Tampering | lesson text after verification | high | mitigate | as T-08-63 (dfd25df): `status` and `shippedAt` only; hashes re-checked by `shippable` | CLOSED |
| T-08-68 | Denial of service | breaking shipped Chapter 1 | medium | mitigate | 188 of 188 claims `supported`; the flips changed status lines only; `freeze --check` current (10 shipped lessons); 08-28-SUMMARY.md:45 full walker 421 passed, 2 timing flakes that pass alone (walker not re-run here, see W-4) | CLOSED |
| T-08-69 | Tampering | gates | high | mitigate | tests/walker/perf-budget.json has no diff; vercel.json, deploy/ have no diff; ci.yml only shards the walker (ADR 0025) and keeps every gate; playwright.walker.config.ts keeps `retries: 0`; no `.skip`, `.todo` or `.fixme` added and no test file deleted. One narrowing exists: W-1 | CLOSED |
| T-08-70 | Information disclosure | public repo | medium | mitigate | `node scripts/guard-files.ts --tracked`: "1902 file(s) ok"; check-bundle clean on a fresh study build; no screenshot or test-results tracked | CLOSED |
| T-08-71 | Information disclosure | raw or licensed data staged | high | mitigate | `git diff --stat 83a6101..HEAD -- data public/data pipeline/uv.lock` is empty; `git ls-files data public/data` lists only the v1 version and catalog.json; pipeline/data is untracked and `**/raw/` ignored; no new dataset version was staged (08-30-SUMMARY.md:51) | CLOSED |
| T-08-72 | Tampering | existing dataset version | medium | mitigate | `check-immutable --base 83a6101`: "immutable: ok"; no diff under data/wyscout/v1-809b8aff1fda or public/data/wyscout/v1-809b8aff1fda | CLOSED |
| T-08-73 | Elevation of privilege | agent running python | high | mitigate | Process control (plan 08-30, D-28). 08-30-SUMMARY.md:33,63 say no agent ran python; consistent with the tree: no new data version and no pipeline/data. No code stops an agent from running `uv run`: see W-3 | CLOSED |
| T-08-74 | Denial of service | home next action | low | mitigate | src/progress/session.ts:48,73 `nextClip?` (a string, null or absent) falls through to the Phase 6 order; homeSnapshot.ts:187-189; session.test.ts:134-148 and homeSnapshot.test.ts:168 cover both paths | CLOSED |
| T-08-75 | Information disclosure | L2-L5 fixtures in a build | low | mitigate | scripts/lib/content/context.ts:393 `WATCH_GYM_DIRS` is `level-1` folders only; vite-plugin.ts:1189-1200 `selectMissions` takes `level === 1`; the L2-L5 fixtures are flat files (content/_fixtures/watch-gym/l2-sequence.json to l5-full.json) read only by src/schemas/watchGym.test.ts | CLOSED |
| T-08-SC | Tampering | npm installs | high | mitigate | `git diff --name-only 83a6101..HEAD` lists no package.json, package-lock.json, pipeline/uv.lock, pyproject.toml, .npmrc or .nvmrc; ci.yml:34-35 keeps `npm audit signatures` and `npm audit --omit=dev --audit-level=high` | CLOSED |

Totals: 76 rows, 74 mitigate (all CLOSED, 10 with a residual recorded in AR-08-03 or AR-08-04), 2 accept (both ACCEPTED), 0 open. Severity mix: 0 critical, 21 high, 34 medium, 21 low. `block_on` is `high`; 0 open threats, so `threats_open: 0`.

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale |
|---|---|---|
| AR-08-01 | T-08-02 | The growth test (scripts/content/shell-growth.test.ts) builds a copy of the app in an OS temp folder and removes it in `afterAll`. No repo path is written. A crash between build and cleanup leaves a temp folder, which holds only a copy of tracked files. |
| AR-08-02 | T-08-30 | `?low=1` only makes the clip count a `short-session` study unit, which sets `studyDays.lowEnergy` in the learner's own local day record (MissionPage.tsx:8-12). It reads one exact word, gives no access and no data, and no gain or loss follows beyond the D-36 low-energy day rule. |
| AR-08-03 (residual) | T-08-34, T-08-39, T-08-45, T-08-49, T-08-50, T-08-59, T-08-61, T-08-62, T-08-65 | Extends AR-07-03. A mission, chapter or lesson verification record is evidence of a process, not proof of one (ADR 0017). Verifier id, model string and times are free text and the hash recipe is public, so a careful hand-written record passes every structural check. Compensating controls in code: author-as-verifier and non-Opus refusals in `verify-content.ts` and `verify-lesson.ts`, content-hash binding, time order, the 25-word and quoting checks, and the shippable gates re-run on every validate and in CI. Residual trust sits with branch protection (ADR 0007), pull request review and the learner reading shipped items. |
| AR-08-04 (residual) | T-08-52 | At 16:12Z on 2026-11-30 the first 08-21 verifier made one plain fetch of the Nature Scientific Data article (HTTP 200). The registry then said `automated_access: unknown`; nature.com robots.txt, which disallows `anthropic-ai`, ClaudeBot and Claude-Web, was found afterwards and the entry became `no` at 49c0e32 (16:29Z). No later pass fetched nature.com: the re-verifications (08-21-reverify, 08-24, 08-27) read the Europe PMC copy PMC6817871, the path the registry note names. Only a credit line and a coordinate sentence depend on it. See W-2 for the missing code gate on lesson records. |

---

## Out-of-register warnings (non-blocking)

- W-1 (IN-05 in 08-REVIEW.md, not fixed): `withoutConceptRefs` (scripts/lib/bundle.ts:169-175, applied at :264) blanks every quoted `concept:"x"` literal in every chunk before the content-leak id check, so the gate is narrower than before. The reason is documented (a shipped lesson's "Where this leads" row names a concept id that equals an unshipped lesson id, 08-26) and tested (check-bundle.test.ts:327-350: other id forms and `concepts:[...]` still leak). JSON-quoted keys (`"concept":"x"`) do not match, so a draft lesson's spec module would still be caught, and the title check is unchanged. Scope is wider than the one use. Tighten by requiring the `ConnectRow` call before the prop, as the review suggests. This is the only gate that was narrowed in the phase; T-08-69 stays CLOSED because the declared checks (budgets, skips, deleted tests, CI gates) hold.
- W-2: `scripts/content/verify-lesson.ts` has no `read` field or `--manual-check`, and the lesson `shippable` gate does not call `contentReadProblem`. The registry marks `src-nature-pappalardo-wyscout-events` `automated_access: no`, and 17 claims on it sit in 8 shipped lesson records (ball-in-and-out-of-play, kick-off-and-dropped-ball, pitch-areas, pitch-dimensions, pitch-markings, players-and-substitutions, referee-team, one-question-clips; 10 are `fact` claims that cite the nature.com URL, 7 are `stat` claims bound to the local scene file). The pitch-dimensions record is from Phase 7 (read 2026-11-29, when the registry still said `unknown`). The 08-21, 08-24 and 08-27 summaries say each was read through the Europe PMC copy and each excerpt says how. That is a process control with no code check (the same gap as W-8 of Phase 7, logged in the 08-21 summary). Closing it means adding a `read` field to the lesson record or re-pointing those claims at the PMC URL, which the binding check would then accept.
- W-3: T-08-73 ("agents do not run python") is a rule in the plan (D-28), not a code control. The evidence is absence: no new data version, no `pipeline/data`, no diff under `data/` or `public/data/`. pytest for the `wyscout-moments` recipe was not run in this audit; the CI `pipeline` job runs it. The learner's data run is pending for 8.1 (08-30-SUMMARY.md).
- W-4: The Playwright walker was not re-run here (it needs the fixtures build and browsers). Evidence is the CI walker matrix (ci.yml, ADR 0025) and 08-28/08-29 summaries: 421 passed, 2 timing flakes that pass alone (`own-clip.spec.ts:445`, `review-pitch.spec.ts:277`), recorded in deferred-items.md with no security bearing. Unit and gate runs below were executed.
- W-5 (carried from Phase 7, unchanged): `reuseExistingServer: !ci` is still at playwright.walker.config.ts:31, and the CSP still lacks `wasm-unsafe-eval` for the later Pyodide and DuckDB phases (vercel.json:16).
- W-6 (08-REVIEW.md IN-01..IN-07, WR-01..WR-06): the six warnings were fixed in 08-REVIEW-FIX.md; IN-01 to IN-06 are correctness or counting issues with no security bearing. IN-06 (a zone pick stores only its first cell) can make a save fail with the generic error; it does not widen the attack surface.

---

## Unregistered flags

None. Every 08-*-SUMMARY.md `## Threat Flags` section that exists says "None" or "None beyond the plan's register" (08-01, 08-15 and 08-20 have no section; their plans add no new endpoint, auth path or file access). 08-REVIEW.md reports 0 critical findings and states that no security vulnerability reachable by the learner was found. The new surface that no plan row names is covered by existing rows: the same-origin scene fetch (`clipScene.ts`, guarded by `safeDataPath` and the catalog sha256, T-08-41), the walker clip-list override (`setClipIdsForWalker`, behind the T-08-31 hook gate), and the narrowed id check (W-1).

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-04 | 76 | 76 (74 verified, 2 accepted) | 0 | gsd-security-auditor (claude-sonnet-5-5), ASVS L1, block_on high |

Checks run (worktree p8fix, HEAD `2d1a7eb`, base `83a6101`):

- Gates: `node scripts/validate-content.ts`: 13 lessons checked, no problems. `node scripts/check-frozen.ts --base 83a6101`: 221 frozen entries unchanged. `node scripts/content/freeze.ts --check`: current (10 shipped lessons). `node scripts/guard-files.ts --tracked`: 1902 files ok. `node scripts/check-immutable.ts --base 83a6101`: ok. `node scripts/design/check-palette.ts`: PASS in both themes. `node scripts/research/build-registry.ts --check`: up to date (220 entries).
- Fresh study build: `npx vite build --outDir <scratchpad>` (nothing written to the repo), then `node scripts/check-bundle.ts --dist <that folder>`: "bundle ok: 177 files". Grep of that build for `fx-wg`, `_fixtures`, `fx-pitch-tools`, `tnk-profile`, `tnk-clips`, `setClipIdsForWalker`, `tnk:walker`, `src-breakingthelines` and `gambling`: no file.
- Vitest, 59 files, 1576 tests passed: scripts/ci-walker, check-bundle, check-frozen, content/freeze, content/verify-content, content/shell-growth, rules (watch-gym, chapters, suitable, authored-scenes, activities, interactions, claims), rules, vite-plugin, schemas, design guards, pipeline-wiring; src/progress (export, schema, homeSnapshot, session, walker-hooks, lazy-imports, chapterEnds); src/watch-gym; src/scene; ConnectRow, claims, scene-playback, pitch-explorer, geometry, law glyphs; src/routes/tracks and src/routes/watch-gym; src/schemas/watchGym.
- Committed records: 17 `verification.json` files, 188 claims, all `supported`; every author differs from its verifier; every model is `claude-opus-5-5`; 0 `passage` keys; longest excerpt 25 words. Cross-check against the registry: the only `automated_access: no` source cited is the Nature paper, in lesson records only (W-2); mission and chapter records cite none. No shipped content cites the `unsuitable` source.
- Phase diff scans (`git diff 83a6101..HEAD`, 413 paths): no secret, key, token, local path or email pattern; no `fetch`, `sendBeacon`, `XMLHttpRequest`, `WebSocket` or `localStorage` added outside a test or the same-origin scene fetch; `sessionStorage` only in walker-hooks.ts (fixtures build); HTML-sink scan of `src/` (`dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`): none. No change to package.json, package-lock.json, pipeline/uv.lock, pyproject.toml, vercel.json, deploy/, data/ or public/data/. `.gitignore` and `.vercelignore` each gain `blob-report/`. No `.skip`, `.todo` or `.fixme` added; no test file deleted. No image added outside tests/visual/__baselines__/.
- Scope note: implementation files were read only; the only write in the repo is this file. Not run: the Playwright walker, the visual job, pytest (W-3, W-4).

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-04
