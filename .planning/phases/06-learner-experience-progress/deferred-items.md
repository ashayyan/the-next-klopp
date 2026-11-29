# Phase 6 deferred items

## From 06-06

- `src/ui/Dialog.tsx:73` fails `npm run lint` (Biome `lint/complexity/noUselessTernary`: `modal={contained ? false : true}`; fix is `modal={!contained}`). Introduced by an earlier Phase 6 plan (06-03, commit fdad297), outside 06-06's files.

## From 06-08

- `tests/walker/glossary.spec.ts` "glossary: the open card fits 320 px, wraps a 40-character term and passes axe" (06-05) is flaky: 1 failure in 3 isolated runs on axe `aria-hidden-focus` for Base UI focus-guard spans (`data-base-ui-focus-guard`). It passed in the full `npm run e2e`. Not caused by 06-08 and not changed here.

## From 06-09

- The optional `scene`, `atEvent` and `phases` fields of an `arrange-shape` item parse (item schema) but `ArrangeShape` does not draw a context scene (opponents, ball) or a phase caption yet; `fx-pitch-answers` uses none. The caption line under the checked pitch is 06-11's; a context scene for `arrange-shape` can reuse `useContextFrame` and `contextFrame` from tap-pitch when an item needs it.
- The 06-05 glossary flake (`aria-hidden-focus`, Base UI focus guards) showed again in 2 of 4 isolated runs of `tests/walker/glossary.spec.ts` and 0 of 1 full `npm run e2e` run. Still not touched.
