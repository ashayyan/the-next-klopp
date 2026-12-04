---
phase: 13-phone-and-touch
plan: "01"
status: complete
subsystem: shell, pitch, progress, walker, CI, deploy
tags: [phone, touch, pwa-manifest, safe-area, tab-bar, pinch-zoom, walker]
requires:
  - phase: 06-learner-experience-progress
    provides: export/import, persist() on first write, the backup lines on /progress
  - phase: 03-pitch-standard
    provides: Pitch, useDraggableEntity, autoOrientation (upright below 480 px)
  - phase: 14-build-feed-and-stable-preview
    provides: What's new phase entries and the ship-level feed rule
provides:
  - "Walker port from WALKER_PORT (4174-4189) and server reuse only with WALKER_REUSE=1"
  - "Touch walker projects touch-320, touch-375, touch-430, touch-landscape over every walked lesson"
  - "Phone tab bar, safe-area insets, 100dvh, --tab-bar-offset"
  - "Touch drag lift with crosshair and mono read-out; pinch zoom; numbered callouts on upright stills"
  - "Web app manifest and brand icons generated from the Section tokens; no service worker"
  - "Import into an empty browser without the dialog; ADR 0035 sync options (Proposed)"
affects: [Phase 11 (Pitch.tsx, PlayerGlyph.tsx, MarkGlyphs.tsx, SceneLayer.tsx, AppBar.tsx get small insertions), Phase 12 (lesson pages have no tab bar yet; thumb-zone CTA)]
tech-stack:
  added: []
  patterns:
    - "Oracles drive pointer work through press/pressAt/dragPath so one oracle serves mouse and finger"
    - "CDP Input.dispatchTouchEvent for real touch drags and swipes in the walker"
    - "Generated public assets with --check (build-icons.ts), colours from tokens"
key-files:
  created:
    - src/progress/walkerPorts.ts
    - src/ui/shell/TabBar.tsx
    - src/ui/icons/tabs.tsx
    - src/pitch/TouchDragAid.tsx
    - src/pitch/pinchZoom.ts
    - src/pitch/usePinchZoom.ts
    - scripts/design/build-icons.ts
    - public/manifest.webmanifest
    - public/icons/
    - tests/walker/touch.spec.ts
    - docs/decisions/0035-progress-sync-options.md
  modified:
    - playwright.walker.config.ts
    - index.html
    - src/index.css
    - src/pitch/Pitch.tsx
    - src/pitch/useDraggableEntity.ts
    - src/pitch/glyphs/SceneLayer.tsx
    - src/content/mdx/SceneStill.tsx
    - src/routes/progress/BackupSection.tsx
    - tests/walker/drivers.ts
    - tests/walker/passes.ts
    - tests/oracles/*.ts
    - .github/workflows/ci.yml
key-decisions:
  - "Touch walk is a separate non-required CI job (walker-touch, one job per phone); the four shards run --project=desktop"
  - "Tab bar on shell pages only (Home, Tracks, Watch Gym, Progress); lesson pages keep the focused player (Phase 12)"
  - "A finger drag lifts the disc 48 px after a 6 px slop; the read-out is a chip at the top of the screen, never on the pitch"
  - "Pitch frame cancels touchmove for a gesture that starts on a disc (Chrome ignores touch-action on SVG shapes)"
  - "Pinch zoom is a CSS transform on the layers (1x-4x); one finger always scrolls the page"
  - "Manifest linked with crossorigin=use-credentials for the protected deployment; no service worker"
  - "Import applies without the dialog only when the browser holds no learner rows"
duration: about 3 h 30 min
completed: 2026-12-04
actuals:
  tokens: 22100
  tasks: 7
  commits: 12
plan_head_before: 93986f2082fe80c6be7267429db44ce1f6c4d9a6
plan_head_after: 0ce640158f4dad70b4f62a690461f31e39b0b0e8
---

# Phase 13 Plan 01: Phone and touch Summary

**Every walked lesson now finishes with a finger on four phone viewports (touch walker projects plus a non-required `walker-touch` CI job); shell pages get a bottom tab bar with safe-area padding; a finger drag lifts the disc above the thumb with a crosshair and a mono read-out, two fingers zoom the pitch; the app installs from a self-hosted manifest with brand icons (no service worker); and a new phone imports progress in one tap.**

## What was built

| Req | Delivered |
| --- | --------- |
| PH-01 | `touch-320`, `touch-375`, `touch-430`, `touch-landscape` projects (`hasTouch`, `isMobile`) run `tests/walker/touch.spec.ts`: 13 lessons finished by touch through the same oracles (taps, CDP touch drags), plus shell, manifest, zoom, lift, callout, target-size and scrub checks: 24 tests per phone, 96 in all. A swipe that starts on any pitch must scroll the page. CI: separate job `walker-touch` (not required, not gated by `build`). |
| PH-02 | `viewport-fit=cover`; body safe-area padding and `100dvh`; bottom tab bar below 768 px (4 links, 64 px, nav "Sections", `aria-current`, portalled after the content, in the DOM only below 768 px); `--tab-bar-offset` reserved by the body and the toasts. |
| PH-03 | Lifted touch drag (48 px, 6 px slop) for players, the tap-pitch answer and the pitch-size corner; dashed crosshair and mono read-out; fix for drags cancelled by page panning; pinch zoom 1x-4x with a 44 px Reset; numbered callouts and a list under upright stills; portrait already in the Pitch Standard. 44 px handles and playback controls checked; a finger scrubs the timeline. |
| PH-04 | `public/manifest.webmanifest`, 192/512/maskable/Apple icons and SVG favicon generated from the Section tokens by `npm run icons`; manifest fetched with credentials; rewrite excludes `/icons/` and the manifest; no service worker; install line on `/progress` citing WebKit. `persist()` already asked once (Phase 6). |
| PH-05 | Export one tap; import into an empty browser applies at once, otherwise confirms; ADR 0035 (Proposed) lists sync options for the learner. |

## Commits

- 4dfad07: fix(13): walker port from WALKER_PORT, reuse a server only on request
- cafba98: feat(13): phone tab bar, safe areas and 100dvh (PH-02)
- 20d43ed: feat(13): web app manifest and self-hosted icons, no service worker (PH-04)
- e598661: feat(13): one-tap import on a fresh phone, install line, sync options ADR (PH-05, PH-04)
- 7a5543f: feat(13): pitch by touch: lifted drag, crosshair, pinch zoom, numbered callouts (PH-03)
- d4ad3b1: fix(13): the page reserves the tab bar's top rule; progress tab draws one square per unit
- d4ad840: fix(13): the generated icon SVGs carry a title
- 66e444d: feat(13): touch walker projects on four phones, run as a separate CI job (PH-01)
- eaf5193: fix(13): the tab bar is in the DOM only below 768 px; the import-dialog axe check seeds progress first
- fb6f95f: refactor(13): pinch zoom as one CSS transform on the pitch layers, no wrapper; the swipe check waits for a late scroll
- 6a1e982: feat(13): What's new entry, PH-01..05 complete, phase 13 done in the coverage ledger
- 0ce6401: fix(13): the pitch swipe keeps the whole finger path on screen
- (this summary, the verification and the plan-complete docs follow in one docs commit)

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 1 - Bug] Touch drags on pitch discs were cancelled by page panning**
- **Found during:** Task 6 (touch walk, drag-player)
- **Issue:** `pointerdown, pointermove x4, pointercancel, lostpointercapture`; Chrome takes `touch-action` from the pitch `<svg>`, not from the disc's `<circle>` (computed `none`), so a finger on a disc scrolled the page and the drag ended. On a real phone, dragging players by touch did not work before this phase.
- **Fix:** the pitch frame's non-passive `touchmove` listener cancels the moves of a one-finger gesture that started on `[data-draggable]`.
- **Commit:** 7a5543f

**1b. [Rule 1 - Bug] The pitch swipe check started too low** at 320 px when the page was already at its end (a touch point off screen is dropped): the check now keeps the finger path on screen. Commit 0ce6401.

**2. [Rule 1 - Bug] Body 1 px short of the tab bar** (its top rule): `--tab-bar-offset` adds `--border-rule`. Commit d4ad3b1.

**3. [Rule 1 - Bug] Hidden tab bar duplicated the current-page link on desktop** (`watch-gym-list.spec.ts` counts one `aria-current`): the bar mounts only on `(max-width: 767.98px)`. Commit eaf5193.

**4. [Rule 3 - Blocking] Walker hooks ignored a moved walker port**: `WALKER_PORTS` widened to 4174-4189 in a dependency-free module. Commit 4dfad07.

**5. [Rule 3 - Blocking] Existing specs assumed the import dialog on a fresh profile**: `backup.spec.ts` now checks both paths; the axe check of the dialog seeds the mid-lesson profile. Commits e598661, eaf5193.

**6. [Rule 2] Generated SVGs lacked a title** (biome `noSvgWithoutTitle`). Commit d4ad840.

**7. [Merge hygiene] Pinch zoom moved off a wrapper div** to one `--pitch-zoom` transform on every direct layer (src/index.css), so `Pitch.tsx` keeps its structure and Phase 11's insertions inside the SVG layers merge cleanly. Commit fb6f95f.

### Test-environment incident (no code change)

An early local walker run reused a hand-started preview server that lacked `TNK_FEEDBACK_DIR`, so three walker confusion notes landed in this worktree's own `feedback/` folder (created by that run). The folder was deleted; the final run let Playwright start its own server with the walker feedback directory.

## Known gaps and follow-ups

- Lesson pages have no tab bar; the lesson player keeps its focused layout. Phase 12 (Screens and motion) decides whether lessons get the bar and moves the step's one action into the thumb zone above it (STYLE.md §6).
- The touch walk runs against `vite preview` of the fixtures build with the deployment's CSP, not against the protected Vercel URL; a real-device check on the learner's iPhone (install to Home Screen, a lesson with a drag, export and import) is the human follow-up.
- Icons are drawn from the Section token set (the brand target, ADR 0032). If Phase 11 changes those tokens, run `npm run icons`; `build-icons.test.ts` fails until the files match.
- Callouts become a list only in `SceneStill` (the only shipped consumer of note annotations).
- STATE.md was not advanced: phases 10-14 run on parallel branches and the orchestrator owns STATE.md.

## Gate output

```
$ npx tsc --noEmit
(no output, exit 0)

$ npx vitest run
 Test Files  2 failed | 244 passed (246)
      Tests  2 failed | 4053 passed | 11 skipped (4066)
 FAIL  src/routes.test.ts > buildRoutes > resolves every lazy route to a component function        (6771ms, the known 5 s load flake)
 FAIL  scripts/content/verify-content.test.ts > ... a --manual-check for a different source       (6108ms, the known 5 s load flake)
$ npx vitest run src/routes.test.ts scripts/content/verify-content.test.ts
 Test Files  2 passed (2)
      Tests  52 passed (52)

$ node scripts/validate-content.ts
validate-content: 13 lessons checked, no problems.

$ npx biome check .
Checked 1053 files in 227ms. No fixes applied.

$ npm run build:vercel
bundle ok: 186 files
(shell entry measured from dist/index.html: JS 165.2 KB gzip, with CSS 178.3 KB gzip;
 walker perf: "shell /: LCP 204 ms, long tasks 0 ms, CLS 0.000, JS 214.6 KB gzip" within 220)

$ npm run coverage:write
coverage: ok
coverage: roadmap and requirements blocks written
feed: 12 of 460 phases done · next T01.3.1, T01.3.2, T01.4.1 · 2 chapters · written
$ node scripts/coverage/check.ts --level ship
coverage: 1502 rows · shipped 372 · in progress 0 · planned 1130 · waived 0 · level ship · phase 13
coverage: note: brief hash check skipped (CI, or brief file absent)
coverage: ok

$ WALKER_PORT=4177 npm run e2e          (desktop + 4 touch projects, 12 workers, own server)
Running 530 tests using 12 workers
  3 failed
    [desktop] own-clip.spec.ts:427 keyboard only (file chooser / Select under load)
    [touch-320] touch: fx-pitch-answers finishes with a finger (swipe check, fixed in 0ce6401)
    [touch-375] touch: kick-off-and-dropped-ball finishes with a finger (axe at 1.1 s, page at desktop layout)
  1 skipped
  526 passed (14.1m)

$ WALKER_PORT=4177 npx playwright test -c playwright.walker.config.ts --project=touch-320 --project=touch-375 --project=touch-430 --project=touch-landscape
  1 skipped
  95 passed (2.4m)                       (the whole touch walk after 0ce6401; the skip is the tab-bar test in landscape)
$ ... --project=touch-375 --project=touch-320 -g "kick-off-and-dropped-ball|fx-pitch-answers" --repeat-each=3
  12 passed (32.1s)
$ ... --project=desktop own-clip.spec.ts -g "keyboard only" --repeat-each=3
  1 failed, 2 passed (Select picked "tap-point" once): the own-clip load flake recorded since 08-23
  (".planning/phases/08-track-1-watch-gym-level-1/08-23-SUMMARY.md": file chooser and axe cases flake
  under 12 workers, pass alone); this phase changes no Watch Gym, Select or own-clip code.
```

## Self-Check: PASSED

17 of 17 created files found (walkerPorts, TabBar, tab icons, TouchDragAid, pinchZoom, usePinchZoom, build-icons, manifest, five icons, touch.spec, ADR 0035, CONTEXT, PLAN). All 12 task commits are ancestors of HEAD (4dfad07 to 0ce6401). Working tree clean before the docs commit.
