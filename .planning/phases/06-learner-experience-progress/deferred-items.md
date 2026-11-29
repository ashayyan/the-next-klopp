# Phase 6 deferred items

## From 06-06

- `src/ui/Dialog.tsx:73` fails `npm run lint` (Biome `lint/complexity/noUselessTernary`: `modal={contained ? false : true}`; fix is `modal={!contained}`). Introduced by an earlier Phase 6 plan (06-03, commit fdad297), outside 06-06's files.

## From 06-08

- `tests/walker/glossary.spec.ts` "glossary: the open card fits 320 px, wraps a 40-character term and passes axe" (06-05) is flaky: 1 failure in 3 isolated runs on axe `aria-hidden-focus` for Base UI focus-guard spans (`data-base-ui-focus-guard`). It passed in the full `npm run e2e`. Not caused by 06-08 and not changed here.
  **RESOLVED (fix(06-05): stabilise glossary 320px axe check).** Root cause: axe ran while the popup was still in Base UI's `data-starting-style` (opacity 0), before its open transition existed. Axe treats an opacity-0 `[role=dialog]` as not visible, so `isModalOpen()` was false and `aria-hidden-focus` reported the focus guards as violations instead of leaving them incomplete. The walker's `settle()` waited on `document.getAnimations()`, which is empty on that frame, so it returned too early. `settle()` now waits for `[data-starting-style]` to leave before awaiting the transition, and both glossary axe tests call it. Probe before the fix: 5 of 40 sequential runs failed, all with the starting state still on. After: 40 of 40, plus 120 of 120 and 60 of 60 on the whole spec.

## From 06-09

- The optional `scene`, `atEvent` and `phases` fields of an `arrange-shape` item parse (item schema) but `ArrangeShape` does not draw a context scene (opponents, ball) or a phase caption yet; `fx-pitch-answers` uses none. The caption line under the checked pitch is 06-11's; a context scene for `arrange-shape` can reuse `useContextFrame` and `contextFrame` from tap-pitch when an item needs it.
- The 06-05 glossary flake (`aria-hidden-focus`, Base UI focus guards) showed again in 2 of 4 isolated runs of `tests/walker/glossary.spec.ts` and 0 of 1 full `npm run e2e` run. Still not touched.
  **RESOLVED** with the 06-08 entry above (same flake, same fix).

## From 06-11

- **RESOLVED** (the caption half of the 06-09 entry on `scene`, `atEvent` and `phases`): `tap-pitch` now draws a caption under the pitch from `phases` and `atEvent` (the phase and the latest visible event of the paused context scene; the gap line once checked), `scene-playback` takes `phases`, and `arrange-shape` shows its count line as the caption once checked. Still open: `ArrangeShape` does not draw a context scene for an item with `scene` and `atEvent` (opponents, ball), so it has no phase caption before checking. `fx-pitch-answers` uses none. A later plan can reuse `useContextFrame`, `contextFrame` and `boardCaption`.

## From 06-14

- `npm run review:screens -- /progress --fixtures --theme both` reports 12 `tap-size` FAILs (all other checks pass, dark and light, plus deuteranopia and achromatopsia captures of the rings and Tracks block). The only offender is the visually hidden file input in `src/routes/progress/BackupSection.tsx` (`input.sr-only`, 1 x 1 px, 0 px from "Export progress"), added in 06-03. It is the click target of "Import progress..." and the target of `setInputFiles` in `tests/walker/backup.spec.ts`, so hiding it differently needs its own plan and a re-run of that spec. None of the 06-14 controls (Select, two Switches, rings) are offenders. The review tool's tap-size rule should probably skip `.sr-only` inputs that are `tabIndex={-1}`.

## From 06-15

- The storage-error states of the UI-SPEC ("Storage errors on home and `/progress`": the unavailable status line and the blocked-upgrade panel) are built on home only, because `src/routes/progress/ProgressPage.tsx` is not in 06-15's file list. `/progress` still renders from the memory store without a message. A later plan (06-16 or 06-17) can lift `UnavailableLine` and the blocked `StatusPanel` out of `src/routes/home.tsx` into a shared component and use it on `/progress`.
- The "40-character title wraps at 320 and 375" backstop items are covered by a rendered unit test (class names `break-words`, `min-w-0`) and the walker's 320 px overflow check on the fixture titles, not by a 40-character lesson in the fixtures build. A reviewer should look at a long title once with `review:screens`.
