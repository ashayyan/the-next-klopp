---
phase: 08-track-1-watch-gym-level-1
plan: "08"
subsystem: watch-gym-player
tags: [watch-gym, player, virtual-module, tap-point, reveal, attempts, walker, leak-gate]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-01 lazy meta pattern, 08-05 watch-gym study unit, 08-06 windowed scene clock, 08-07 mission schema and toAttemptRow"
provides:
  - "virtual:tnk-watch-gym (lazy module of included Level 1 missions) and the shell's ordered missionIds"
  - "src/watch-gym/missions.ts: missionIds, isMissionId, loadMissions, missionById, contextLine, UNKNOWN_MISSION_LINE / UNKNOWN_MISSION_HREF"
  - "route /watch-gym/:missionId with MissionPage (loader: id check, played clips, lazy chunk; never throws)"
  - "WatchGymPlayer (mode page), MissionCard, ClipStage (sha256-checked reconstruction, mission window only), PitchPanel (tap-point), RevealPanel"
  - "recordWatchGymAttempt: toAttemptRow row + watch-gym study unit in one transaction, no card"
  - "check-bundle mission leak texts (missionLeaksFrom); copy-lint scans src/watch-gym"
  - "tests/walker/watch-gym.spec.ts (11 cases)"
affects: [08-11, 08-13, 08-18, 08-31, watch-gym-list, low-energy-clip, intro-lesson]

actuals:
  tokens: 22800
  tasks: 3
  commits: 3
plan_head_before: fe0c2453cf7c245ced9fe54130169ad2c5cf71e6
plan_head_after: e7c3b8ff691e00d0ab38ed2b5ee363eec18f0442

tech-stack:
  added: []
  patterns:
    - "A content kind gets one lazy virtual module plus an id list in the shell (missions like lesson metas)"
    - "Clip files are fetched as bytes and checked against the catalog sha256 before parsing (Web Crypto)"
    - "Match facts (scoreline, date, season) are read at build time from the pipeline scene label"

key-files:
  created:
    - src/watch-gym/missions.ts
    - src/watch-gym/clipScene.ts
    - src/watch-gym/ClipStage.tsx
    - src/watch-gym/MissionCard.tsx
    - src/watch-gym/WatchGymPlayer.tsx
    - src/watch-gym/PitchPanel.tsx
    - src/watch-gym/RevealPanel.tsx
    - src/watch-gym/record.ts
    - src/watch-gym/record.test.ts
    - src/routes/watch-gym/MissionPage.tsx
    - tests/walker/watch-gym.spec.ts
  modified:
    - scripts/lib/content/vite-plugin.ts
    - scripts/lib/content/vite-plugin.test.ts
    - scripts/lib/content/curriculum.test.ts
    - src/mdx.d.ts
    - src/routes.ts
    - src/routes.test.ts
    - src/progress/copy-lint.test.ts
    - scripts/check-bundle.ts
    - scripts/check-bundle.test.ts
    - src/interactions/tap-pitch/TapPitch.tsx

key-decisions:
  - "Scoreline, date and season come from the catalog scene label at build time (pipeline format 'Home h-a Away, d Mon yyyy: …'); another label keeps its text before ':' and drops the date"
  - "The clip stage fetches the scene bytes and checks the catalog sha256 before parsing, so a changed file shows the clip data error panel"
  - "An unknown mission id redirects to /watch-gym?missing=1; the list (08-13) shows UNKNOWN_MISSION_LINE"
  - "DOM order is card, clip column, panel column at every width; at 1440 the grid puts the card top right, so the question still comes first in reading and focus order"
  - "TapBoard gains caption={false} for the Watch Gym panel, so the gap is said once (in the reveal)"
  - "Mission chapter order reads content/tracks/t01-the-game/chapters.json (chapters[].id) when it exists; a mission with no known chapter sorts last, then by id"

requirements-completed: []

coverage:
  - id: D1
    description: "virtual:tnk-watch-gym selects Level 1 missions by status (study: shipped only; fixtures build: shipped, shippable, fixtures; dev: non-fixture plus flagged fixtures), stops on a schema break, and the shell gets only missionIds"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "scripts/lib/content/vite-plugin.test.ts (Watch Gym missions, 9 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "/watch-gym/fx-wg-tap shows the scoreline h1, context line, question h2, watch list and Wyscout credit; the readout rests at 8.5 s before Play and Play stops at the window end"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (opens a mission … plays only the window)"
        status: pass
    human_judgment: false
  - id: D3
    description: "the panel is inert with the play-first line and no primary before Play; a placed answer makes Check answer the one primary; Correct and Common mix-up reveals with 'About {d} m from the spot.', focus on the reveal, no danger colour"
    requirement: WG-02
    verification:
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (inert panel / Correct, common mix-up cases)"
        status: pass
    human_judgment: false
  - id: D4
    description: "each check writes one watch-gym attempt and one study unit in one transaction, no card or review log; a refused write resolves false and keeps nothing half-written"
    requirement: WG-02
    verification:
      - kind: unit
        ref: "src/watch-gym/record.test.ts (5 tests)"
        status: pass
    human_judgment: false
  - id: D5
    description: "axe clean at 375, 768 and 1440 in both themes before Play, with an answer placed and after the reveal; keyboard reaches Play and the bar keys stay inside the window; nothing moves before Play under reduced motion"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (keyboard, reduced motion, 6 axe cases)"
        status: pass
    human_judgment: false
  - id: D6
    description: "a study build fails check-bundle when a chunk holds the title or question of a non-shipped or fixture mission; build:vercel passes with no leak"
    requirement: WG-01
    verification:
      - kind: unit
        ref: "scripts/check-bundle.test.ts (mission leak cases, 4 tests); npm run build:vercel → bundle ok: 132 files"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 08: Watch Gym player (tracer) Summary

**The first trainable Watch Gym clip: `/watch-gym/:missionId` loads the mission from a lazy `virtual:tnk-watch-gym` module, shows the question before play, plays only the mission window of a sha256-checked reconstruction, takes a tap on an inert-until-played pitch panel graded by `gradeTap`, reveals calmly with the gap in whole metres, and saves one `watch-gym` attempt plus a study unit with no review card.**

## Performance

- **Tasks:** 3 (1 tracer, 2 auto). **Commits:** 3 task commits plus this SUMMARY commit.
- **Files:** 11 created, 10 modified (plus deferred-items.md).

## Accomplishments

- Plugin: `discoverMissions` (Zod parse, build stops naming the file), `selectMissions` (lesson rules, Level 1 only), `orderMissions` (chapter order, then id), `matchFacts`, `missionClip` (catalog path, sha256, window, credit "Data: Wyscout open data (Pappalardo et al. 2019), CC BY 4.0."), `buildMissionEntries` (questions plus cited registry entries), `renderWatchGymModule`; the shell exports `missionIds`. Mission file edits reload in dev.
- Route and page: loader compares the id with `missionIds` only, redirects unknown ids, reads played clip ids, loads the chunk; a failed chunk shows the clip data error panel.
- Player: card, clip stage and panel in a grid that matches UI-SPEC at 375, 768 and 1440; one `[data-primary]` at most ("Check answer" only with an answer placed).
- `record.ts` parses the row with `attemptRowSchema` before writing (T-08-19).

## Task Commits

1. Task 1 (tracer): `76148fc` mission module, clip route and windowed clip stage
2. Task 2: `536fed0` tap answer, check, reveal and save
3. Task 3: `e7c3b8f` copy lint, mission leak gate and player walker spec

Tracer gate (auto mode): Task 1 verify (plugin and routes tests, walker case) passed before Task 2. Tracer verified end-to-end, expanded.

## Verification

- `npx vitest run scripts/lib/content/vite-plugin.test.ts src/routes.test.ts src/watch-gym src/progress/copy-lint.test.ts scripts/check-bundle.test.ts`: pass.
- `npm run e2e -- tests/walker/watch-gym.spec.ts tests/walker/tap-pitch.spec.ts`: 20 passed.
- `npm run build:vercel`: validate clean, build ok, `bundle ok: 132 files`; the study `virtual:tnk-watch-gym` chunk holds no fixture id or text.
- Full `npx vitest run`: 3500 pass, 1 fail (pre-existing `.vercelignore` vs `.gitignore` `blob-report/`, logged in deferred-items.md).
- `npm run typecheck` and `npx biome check .` clean. Shell entry in the walker build 169 KB gzip (budget 220).
- Acceptance greps: `/watch-gym` in routes.ts, `virtual:tnk-watch-gym` in the plugin, `gradeTap` in PitchPanel (3), `toAttemptRow` in record.ts (3), `fsrs|answerCard` in record.ts (0), `src/watch-gym` in copy-lint (1).
- Ports: the walker used 4174 (started and stopped by Playwright); a review preview on 4175 was started and stopped. 5173 untouched.

## Deviations from Plan

**1. [Rule 2] Hash check of the clip file** — `src/watch-gym/clipScene.ts` (new file) fetches bytes and compares the catalog sha256 before parsing, as the must-have "missing or hash-mismatched scene" requires; `useDataRef` only parses JSON.

**2. [Rule 3] `src/interactions/tap-pitch/TapPitch.tsx`** — `TapBoard` gains an optional `caption` prop (default on, so every existing use is unchanged; tap-pitch walker spec passes). The panel turns it off so the gap is not said twice.

**3. [Rule 3] `scripts/lib/content/curriculum.test.ts`** — its `ModuleData` literal needed the new `missionIds` field.

**4. [Rule 3] `scripts/check-bundle.ts` exits only under `import.meta.main`**, so the test can import `missionLeaksFrom`; the CLI behaves as before.

**5. Judgement calls** — scoreline, date and season are parsed from the catalog scene label (the mission schema has no match fields); the 1440 layout keeps the question first in the DOM (see key decisions); the slider's right end reads 18.9 or 19.0 s (0.04 s steps from 8.5), so the keyboard case allows one step as the 08-06 oracle does.

**Total deviations:** 5, none changing a gate or threshold.

## Known Stubs

None. `MissionPage` reads the played state into `data-played` only; "Next clip" (item 7) uses it in a later plan.

## Threat Flags

None beyond the plan's register. T-08-17 (status selection, mission leak gate in `build:vercel`), T-08-18 (id compared with known ids only, React text, redirect), T-08-19 (`toAttemptRow` + `attemptRowSchema` parse, never-throw write) mitigated and tested. T-08-SC: no install.

## Open points for later plans

- 08-13: `/watch-gym` list, `missing=1` status line, `AppBarCurrent` "watch-gym".
- 08-11: Text version (window-filtered `SceneEventList`), other answer kinds, "Show the answer" (record accepts `shown` already).
- Reveal `InkTrace` on the key event at the question moment, "Watch it again", "Next clip", "That's enough".

## Self-Check: PASSED

- Files found: all created files above exist.
- Commits found on the branch: `76148fc`, `536fed0`, `e7c3b8f`; measured `commits: 3` from the plan ledger (`plan_head_before` fe0c245).
