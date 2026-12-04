---
phase: 13-phone-and-touch
status: passed-with-follow-up
verified: 2026-12-04
requirements: [PH-01, PH-02, PH-03, PH-04, PH-05]
---

# Phase 13 Verification

| Requirement | Evidence | Result |
| ----------- | -------- | ------ |
| PH-01 Every shipped lesson passes a touch walker project | `playwright.walker.config.ts` projects `touch-320`, `touch-375`, `touch-430`, `touch-landscape` (`hasTouch`, `isMobile`); `tests/walker/touch.spec.ts` "touch: {lesson} finishes with a finger" for all 13 walked lessons (10 shipped, 1 shippable, 2 fixtures) on each phone, through the same oracles with taps and CDP touch drags; every screen: no sideways scroll, axe WCAG 2.2 AA, 44 px primary action, a swipe starting on a pitch scrolls the page. Final run: 95 passed and 1 skipped (the tab-bar test in landscape) after 0ce6401; in the full 530-test run two touch lesson walks failed once (one fixed in 0ce6401, one an axe-at-1.1 s load flake) and pass 12 of 12 alone. CI job `walker-touch` (one job per phone, pinned image, not required); `scripts/ci-walker.test.ts` asserts it | pass (local preview build with the deployment CSP; real-device check is follow-up 1) |
| PH-02 Safe areas and a bottom tab bar | `index.html` `viewport-fit=cover`; `src/index.css` body insets, `100dvh`, `--tab-bar-offset`; `src/ui/shell/TabBar.tsx` + `TabBar.test.tsx`; touch spec: tab bar at the bottom edge, body reserves its height, four 44 px links in the lower third, `aria-current`, tap and Enter navigate, hidden from 768 px (landscape); `/`, `/tracks`, `/watch-gym`, `/progress`, `/whats-new` axe-clean with no sideways scroll on every phone | pass (lesson pages have no tab bar: follow-up 2) |
| PH-03 Pitch drag, tap, scrub by touch with 44 px targets | `src/pitch/useDraggableEntity.ts` lift + slop, `TouchDragAid.tsx` crosshair and read-out, `usePinchZoom.ts` (zoom and the disc-gesture scroll fix), `pinchZoom.test.ts`, `touch.test.ts`, `glyphs/notes.test.tsx`; touch spec: lifted disc centre 48 px above the finger with crosshair and `STONES`-style read-out, nothing lifts inside the slop, pinch to over 2x and a 44 px Reset back to 1x, numbered callouts list on upright stills, drag handles and playback controls 44 px, a finger scrubs to the last frame; every lesson's drags (drag-player, arrange-shape, tap-pitch, pitch-size corner, order-sequence) done by touch in the walk; portrait from `autoOrientation` below 480 px exercised at 320/375/430 | pass |
| PH-04 Installable from a web app manifest | `public/manifest.webmanifest` (standalone, `/` scope, brand names), `public/icons/*` from `scripts/design/build-icons.ts` (Section tokens, no colour literal in code), `build-icons.test.ts` (files equal generator output, PNG sizes, index.html links with credentials, no service worker); `scripts/deploy-config.test.ts` (rewrite leaves icons and manifest); touch spec fetches the manifest and every icon (200, image/png) and finds no service worker controller; `dist/` holds the manifest and icons after `build:vercel`; install line on `/progress` (`BackupSection.test.tsx`) citing WebKit's 7-day cap and Home Screen exemption | pass (install itself needs the phone: follow-up 1) |
| PH-05 Export and import in two taps | `src/progress/backup.ts` `hasStoredProgress` + `backup.test.ts`; `BackupSection.tsx` applies an import into an empty browser at once and confirms otherwise; `tests/walker/backup.spec.ts`: fresh profile imports with no dialog, a second import asks; last-export line and 14-day reminder unchanged; ADR 0035 (Proposed) | pass |

## Gates

See `13-01-SUMMARY.md` "Gate output" for the pasted output. In short: `tsc` clean; vitest 4053 passed, the two known 5 s load flakes pass alone (52 of 52); `validate-content` no problems; biome clean; `build:vercel` `bundle ok: 186 files`, walker shell `/` 214.6 KB of 220 KB gzip; `coverage:write` then `check --level ship` ok; `WALKER_PORT=4177 npm run e2e` 526 passed, 3 failed, 1 skipped in 14.1 min, the touch walk then 95 of 95 (1 skip), the two touch failures 12 of 12 alone, the own-clip keyboard case the Phase 8 load flake (no own-clip code changed).

## Screenshots

Phone, 375 by 812, `hasTouch`, fixtures build, in `C:\Users\MRRIGH~1\AppData\Local\Temp\claude\e8312401fea59f8e\d09afe72-2538-4f7f-9652-3223abc39fc5\scratchpad\p13shots\`: `home.png`, `tracks.png`, `lesson-pitch.png`, `lesson-callouts.png`, `progress-your-data.png`, `lesson-drag-lifted.png`, `lesson-pinch-zoom.png`. Also `tracks-768.png` and `tracks-1440.png` (no tab bar in the DOM at either width). Looked at: the tab bar sits in the thumb zone with the current page in chalk weight 600; the lifted disc rides above the finger with the dashed crosshair and the mono read-out at the top of the screen; the zoomed pitch shows the 44 px Reset; the upright throw-in still shows callout "1" on the pitch.

## Follow-up for a human

1. On the learner's iPhone, open the protected Vercel URL, Share, Add to Home Screen, open the installed app, do a lesson with a drag (Track 1 "How big is a pitch?"), then export on the PC and import on the phone.
2. Phase 12: decide whether lesson pages get the tab bar and move each step's one action into the thumb zone above it (STYLE.md §6).
3. The learner picks a sync option in ADR 0035 (default: keep the manual file).
4. Branch protection: `walker-touch` is not a required check; add it in GitHub settings if the learner wants touch failures to block merges.
