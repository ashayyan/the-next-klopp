# Phase 6 deferred items

## From 06-06

- `src/ui/Dialog.tsx:73` fails `npm run lint` (Biome `lint/complexity/noUselessTernary`: `modal={contained ? false : true}`; fix is `modal={!contained}`). Introduced by an earlier Phase 6 plan (06-03, commit fdad297), outside 06-06's files.

## From 06-08

- `tests/walker/glossary.spec.ts` "glossary: the open card fits 320 px, wraps a 40-character term and passes axe" (06-05) is flaky: 1 failure in 3 isolated runs on axe `aria-hidden-focus` for Base UI focus-guard spans (`data-base-ui-focus-guard`). It passed in the full `npm run e2e`. Not caused by 06-08 and not changed here.
