---
phase: 08-track-1-watch-gym-level-1
plan: "11"
subsystem: watch-gym-player
tags: [watch-gym, pick-zone, pick-player, frozen-frame, text-version, show-the-answer, inktrace, player-modes, interaction, oracle, walker]
status: complete

requires:
  - phase: 08-track-1-watch-gym-level-1
    provides: "08-08 player tracer (tap-point, reveal, record), 08-09 registry pattern, 08-32 nextClip"
provides:
  - "src/watch-gym/answers.ts: pure picks, grading, attempt outcome and reveal copy for every Level 1 kind"
  - "src/watch-gym/frozenFrame.ts: framePositions (last touch), nearestPosition, playerLabel, frozenChipText, revealMoment"
  - "PitchPanel: pick-zone grid and pick-player frozen frame boards, Text version switch, Show the answer, quiet check variant"
  - "TextAnswer.tsx: area and side Selects (tap-point), zone and player radio lists"
  - "ClipStage reveal (pause at the question moment, InkTrace on the key event) and replay"
  - "WatchGymPlayer modes page / embedded / session with after-reveal actions; nextAfter()"
  - "watch-gym-clip interaction (watchGymClipProps, lazy WatchGymClip, registry entry, oracle)"
affects: [08-13, 08-15, 08-18, 08-20, 08-22, 08-31]

actuals:
  tokens: 23300
  tasks: 3
  commits: 4
plan_head_before: 7ca0d7b27db3880c797a50f2bb7a84db0d3881f8
plan_head_after: c971905b48037fc38280b64c23f95139b67fda86

tech-stack:
  added: []
  patterns:
    - "One pure answers module shared by the panel, the player, the unit tests and the oracle"
    - "A pick-player panel draws a derived frame (each player at their last touch), not the sparse event frames"
    - "An embedded interaction with its own Text version switch registers fallback 'same'; the oracle toggles the switch with the keyboard"

key-files:
  created:
    - src/watch-gym/answers.ts
    - src/watch-gym/answers.test.ts
    - src/watch-gym/frozenFrame.ts
    - src/watch-gym/frozenFrame.test.ts
    - src/watch-gym/TextAnswer.tsx
    - src/interactions/watch-gym-clip/WatchGymClip.tsx
    - tests/oracles/watch-gym-clip.ts
  modified:
    - src/watch-gym/PitchPanel.tsx
    - src/watch-gym/RevealPanel.tsx
    - src/watch-gym/ClipStage.tsx
    - src/watch-gym/WatchGymPlayer.tsx
    - src/routes/watch-gym/MissionPage.tsx
    - src/interactions/schemas.ts
    - src/interactions/registry.ts
    - tests/oracles/index.ts
    - tests/walker/watch-gym.spec.ts
    - content/_fixtures/fx-pitch-tools/lesson.json
    - content/_fixtures/fx-pitch-tools/lesson.mdx
    - content/lesson-manifest.json
    - tests/walker/profiles/{all-done,low-lesson,no-session,reviews-due}.json

key-decisions:
  - "pick-zone draws the full 6 x 4 tap-pitch grid (drawing only the answer cells would give the answer away); a tapped cell is correct when it is an answer cell; choiceId is that cell id"
  - "The pick-zone Text version lists rows when the answer is whole rows, columns when whole columns, else all 24 cells; a named row is correct when all its cells are answer cells, choiceId its first cell"
  - "A player is named by entity name, then label, then id ('The answer is Benjamin Mendy.'; list rows 'Manchester City, Benjamin Mendy')"
  - "pick-player 'The answer' is the diamond beside the answer disc, not over it, so the disc and its label stay readable"
  - "Reveal moment: pick-player at its `at` (clamped into the window); tap-point at the window event that starts nearest the spot within the tolerance; pick-zone at the first window event that starts in an answer cell; InkTrace follows that event's line"
  - "After Show the answer the pick-zone and pick-player reveals still name the answer on line 2; tap-point has no line 2"
  - "Page mode: once every clip in the order (this one counted as just played) has an attempt, the primary is Back to Watch Gym and That's enough is dropped (both go to /watch-gym)"
  - "Session mode renders Finish the session (primary) and One more clip (quiet) from the session page's callbacks, plus Watch it again"
  - "The panel keeps its own Text version switch (the copy constant is local, so the Watch Gym chunk never imports the interaction slot and registry)"

requirements-completed: []

coverage:
  - id: D1
    description: "pick-zone: the grid in the attacking frame, a tap picks the cell, correct by answer-set membership, reveal 'The answer is the {zone name}.', choiceId c<col>-r<row>"
    requirement: WG-02
    verification:
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (fx-wg-zone correct row and common mix-up)"
        status: pass
      - kind: unit
        ref: "src/watch-gym/answers.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "pick-player frozen frame (last touch, chip 'Frozen at 18.0 s', 'Positions at their last touch'), tap picks a disc, answer-yours ring, 'The answer is Benjamin Mendy.'"
    requirement: WG-02
    verification:
      - kind: unit
        ref: "src/watch-gym/frozenFrame.test.ts (15 tests)"
        status: pass
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (fx-wg-player by pointer; 1440 chip and glyphs inside the SVG)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Text version for every kind; fx-wg-player answered with the keyboard only"
    requirement: WG-02
    verification:
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (fx-wg-player keyboard only); walker keyboard pass of fx-pitch-tools do-watch-a-clip at 375/768/1440"
        status: pass
    human_judgment: false
  - id: D4
    description: "Show the answer after Play: 'Here is the answer.', a shown attempt with no tap and no choiceId (T-08-26)"
    requirement: WG-02
    verification:
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (Show the answer on fx-wg-tap, IndexedDB row checked)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Reveal moves the clock to the question moment and InkTrace marks the key event; Watch it again replays and lifts the trace"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (pointer player case, Watch it again case)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Modes and after-reveal actions; one [data-primary] per state; Next clip chain ends at Back to Watch Gym with the every-clip-played line"
    requirement: WG-01
    verification:
      - kind: e2e
        ref: "tests/walker/watch-gym.spec.ts (Next clip chain)"
        status: pass
    human_judgment: false
  - id: D7
    description: "watch-gym-clip registered with props, lazy component, fallback same and an oracle answering by pointer and Text version"
    requirement: WG-02
    verification:
      - kind: unit
        ref: "src/interactions/registry.test.ts"
        status: pass
      - kind: e2e
        ref: "npx playwright test -g fx-pitch-tools (pointer, reduced motion, keyboard x3, perf, deep link: 7 pass)"
        status: pass
    human_judgment: false
---

# Phase 8 Plan 11: Watch Gym panel kinds, Text version and player modes Summary

**Every Level 1 answer kind now works on the pitch panel or its Text version. `pick-zone` uses the tap-pitch grid, and `pick-player` uses a frozen frame showing each player at their last touch. "Show the answer" records a shown attempt, the reveal pauses the clip at the question moment and traces the key event, and the player runs in page, embedded and session modes. A lesson can now embed a mission through the new `watch-gym-clip` interaction.**

## Task Commits

1. Task 1 (tracer): `561bac8` pick-zone answers on the pitch panel (answers.ts, zone board, reveal copy, walker case)
2. Task 2 RED: `4c095aa` frozen frame and reveal moment tests (failed: module missing)
3. Task 2 GREEN: `2f01159` frozen frame, Text version, Show the answer, reveal trace
4. Task 3: `c971905` player modes, after-reveal actions, `watch-gym-clip` interaction and oracle

Tracer gate (auto mode): Task 1's `npm run e2e -- tests/walker/watch-gym.spec.ts` passed (12/12) before expanding.

## Verification

- `npx vitest run src/watch-gym src/interactions/registry.test.ts`: pass. Full `npx vitest run`: 215 files, 3636 pass, 11 skipped, 0 fail.
- `npm run e2e -- tests/walker/watch-gym.spec.ts`: 18 passed (fixtures build on 4174).
- `npx playwright test -c playwright.walker.config.ts -g fx-pitch-tools`: 7 passed. The oracle ran in the pointer pass, the reduced-motion pass and the keyboard passes at 375, 768 and 1440. Lesson route JS 287.3 KB gzip (budget 300).
- home, session, progress, resume and answers walker specs: 26 passed after the profile update.
- `npm run build:vercel`: validate clean, `bundle ok: 139 files`. Shell entry in the walker build is 169.3 KB gzip (budget 220). The WatchGymClip chunk is 0.6 KB gzip and the WatchGymPlayer chunk 8.9 KB gzip.
- `npm run typecheck` and `npx biome check .` are clean.
- Acceptance greps: `cellOf` in PitchPanel; `fx-wg-zone` in the spec; TextAnswer.tsx exists; "Frozen at" is in PitchPanel through `frozenChipText`. The literal lives in frozenFrame.ts, and PitchPanel names the chip in its header comment. `watch-gym-clip` appears in registry.ts (3) and tests/oracles/index.ts (2).
- Ports: walker 4174 only, started and stopped by Playwright. 5173 was never used. No install.

## Deviations from Plan

**1. [Rule 2] New pure module `src/watch-gym/answers.ts` (+ test).** Picks, grading, outcome mapping and reveal copy sit in one pure module. The panel, the player, the unit tests and the oracle all share it, so they cannot drift apart. `missionAnswerToTapItem` and `gapLine` moved there and are re-exported.

**2. [Rule 3] `src/routes/watch-gym/MissionPage.tsx`.** The loader now returns the last played instant per clip, which "Next clip" needs. The player is keyed by mission, so "Next clip" starts fresh.

**3. [Rule 2] Walker coverage of the oracle.** `fx-pitch-tools` gains a `do-watch-a-clip` step (`watch-gym-clip`, `fx-wg-zone`), so the walker runs the new oracle. The manifest and four walker profiles were regenerated: only the one new step id was added, then formatted with Biome.

**4. Changed 08-08 expectation.** "the panel is inert…" used to expect no primary after the reveal. It now expects exactly one primary, "Next clip", because UI-SPEC item 7 was deferred from 08-08 to this plan. One-primary-per-state is still asserted.

**5. Attack line on the pick-zone board.** The board shows the existing tap-pitch line "Your team attacks towards the right.", because row names depend on the attacking direction.

## Known Stubs

None. Session mode is ready for 08-31: its buttons render only when the session page passes `onFinish` and `onAnother`.

## Threat Flags

None beyond the register. T-08-25 is mitigated: the `missionId` is a strict kebab id, it is compared with `missionIds` only, and an unknown id shows the clip data error panel and releases the step. T-08-26 is mitigated: a shown attempt has neither a tap nor a choiceId, which unit and walker tests assert. T-08-SC: no install.

## Left open

- 08-15: the validator rule for `watch-gym-clip` (mission exists; a shipped lesson names a shipped mission).
- 08-31: `SessionPage` passes `onFinish` and `onAnother` and chooses the study-unit kind.
- `review:screens` for each answer kind (before answering, placed, correct, miss, shown) belongs to the phase review. The 1440 chip and glyph bounds are asserted in the walker.
- The 08-06 `SceneEventList` window note is not touched: the player's Text version answers the question, and it is not a text version of the clip. The clip's event list is still not window-filtered.
- `SceneLegend` gained no `lawGlyphs` or `boardGlyphs` pass-through, because this plan draws no ADR 0023 marks.

## Self-Check: PASSED

- All created files exist.
- Commits `561bac8`, `4c095aa`, `2f01159` and `c971905` are on the branch.
- `commits: 4` is measured from the plan ledger (`7ca0d7b..HEAD`).
