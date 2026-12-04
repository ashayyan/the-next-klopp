# Coding Conventions

**Analysis Date:** 2026-12-04

## Naming Patterns

**Files:**
- React components: PascalCase `.tsx` (`src/ui/Surface.tsx`, `src/content/runtime/LessonFrame.tsx`).
- Logic modules: camelCase `.ts` (`src/content/nextAction.ts`, `src/interactions/answerTimer.ts`).
- Interaction widgets: one kebab-case folder per widget under `src/interactions/` (`tap-pitch/TapPitch.tsx`, `drag-player/`), registered in `src/interactions/registry.ts`.
- Tests co-located: `<name>.test.ts(x)` beside the source (`src/content/browse.test.ts`).
- Playwright specs: `<topic>.spec.ts` under `tests/`.
- Scripts: kebab-case `.ts` under `scripts/` (`scripts/check-bundle.ts`).

**Functions/Variables:** camelCase; constants UPPER_SNAKE (`LESSON_MANIFEST`, `TRACK_ZERO`, `LINK_CLASS`).

**Types:** PascalCase interfaces/types (`StepProps`, `ReplicaFrameProps`).

## Code Style

**Formatting:** Biome 2.6.9 (`biome.json`): 2-space indent, line width 100, double quotes, organize-imports on.

**Linting:** Biome `recommended` preset. No ESLint, no Prettier. `.md`, `.planning`, `.claude`, `data`, `public/data`, `src/styles/tokens.css` are ignored by Biome.

**TypeScript:** `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly` (no enums, no parameter properties) in `tsconfig.json`. Scripts run directly via `node scripts/x.ts`, so keep them erasable TypeScript.

**Pre-commit:** `.husky/pre-commit` runs `scripts/guard-files.ts`, `check-immutable.ts`, `check-frozen.ts`, `lint-staged` (`biome check --write`), `validate-content.ts`, `content/freeze.ts --check`.

## Import Organization

**Order (Biome-sorted):** node builtins (`node:`), external packages, then relative paths.
- Relative imports always include the `.ts`/`.tsx` extension (`import { Link } from "../../ui/Link.tsx"`), required by `allowImportingTsExtensions`.
- Type-only imports use `import type` or inline `type` (`verbatimModuleSyntax`).
- No path aliases.

## Error Handling

- Validate at boundaries with zod (`src/schemas`, `src/interactions/schemas.ts`, `schemas/`).
- CLI scripts exit with documented codes (`scripts/check-bundle.ts`: 0 clean, 1 violations, 2 bad args).

## Logging

No logging framework in the app. Scripts print to stdout/stderr.

## Comments

- Each file opens with a short header comment saying purpose and the decision/requirement it serves (`DSGN-01`, ADR numbers, `05-CONTEXT`).
- JSDoc `/** */` on exported constants and components explaining intent, not mechanics.
- Reference ADRs in `docs/decisions/` for non-obvious choices.

## Function Design

Small pure helpers in `.ts` modules tested in isolation; components stay thin. Large files exist (`src/interactions/tap-pitch/TapPitch.tsx` 647 lines) but are the exception.

## Module Design

Named exports only; no default exports in app code. Registries (`src/interactions/registry.ts`) map ids to lazy components. Lesson MDX uses components injected via `MDXProvider` (`src/content/mdx/components.tsx`), no imports in lesson files.

## Design rules

Tokens are generated into `src/styles/tokens.css` by `npm run tokens` (check with `npm run tokens:check`). Never hand-edit it. Follow `DESIGN.md`; no gradient heroes, emoji bullets or default card grids.

---

*Convention analysis: 2026-12-04*
