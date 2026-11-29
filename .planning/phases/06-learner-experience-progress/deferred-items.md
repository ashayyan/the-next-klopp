# Phase 6 deferred items

## From 06-06

- `src/ui/Dialog.tsx:73` fails `npm run lint` (Biome `lint/complexity/noUselessTernary`: `modal={contained ? false : true}`; fix is `modal={!contained}`). Introduced by an earlier Phase 6 plan (06-03, commit fdad297), outside 06-06's files.
