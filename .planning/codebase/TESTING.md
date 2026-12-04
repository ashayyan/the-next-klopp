# Testing Patterns

**Analysis Date:** 2026-12-04

## Test Framework

**Runner:**
- Vitest 5 (unit), config `vitest.config.ts` merges `vite.config.ts`, environment `node`.
- Includes: `src/**/*.test.{ts,tsx}`, `scripts/**/*.test.ts`, `schemas/**/*.test.ts`.
- Playwright (`@playwright/test`) for E2E: `playwright.config.ts` (functional + visual projects) and `playwright.walker.config.ts` (lesson walker).
- Python pipeline: pytest in `pipeline/tests`.

**Run Commands:**
```bash
npm run test              # vitest run
npm run validate:schemas  # vitest run schemas
npm run research:check    # vitest run scripts/research
npm run e2e               # build fixtures, then walker config (port 4174)
npx playwright test       # functional + visual (dev server, port 5173)
npm run pipeline:test     # pytest via uv
npm run typecheck         # tsc --noEmit
npm run lint              # biome check .
```

## Test File Organization

- Unit tests co-located with source.
- `tests/functional/*.spec.ts`: dev-server screens (`directions`, `gallery`, `theme`, `tokens`, `pitch-fixes`).
- `tests/visual/gallery.visual.spec.ts`: `@visual` screenshots, baselines in `tests/visual/__baselines__/{arg}-{platform}{ext}`.
- `tests/walker/*.spec.ts`: walks every lesson in `content/lesson-manifest.json` against the fixtures build `dist-walker/`; helpers `drivers.ts`, `passes.ts`, `perf.ts`, `perf-budget.json`; saved learner states in `tests/walker/profiles/*.json`.
- `tests/oracles/*.ts`: one oracle per interaction type (`drag-player.ts`, `quiz-choice.ts`, ...) that knows how to answer it correctly; the walker uses them.

## Test Structure

Vitest:
```ts
describe("browse helpers", () => {
  it("leaves fixtures out of every count", () => {
    const all = [lesson("a"), lesson("fx", { fixture: true })];
    expect(studyLessons(all).map((l) => l.id)).toEqual(["a"]);
  });
});
```
Small local factory helpers (`lesson(id, extra)`) build fixtures inline.

React components: `renderToStaticMarkup` from `react-dom/server` and string assertions (`src/ui/ui.test.tsx`); no jsdom in the runner.

Playwright: role-based locators (`page.getByRole(...)`), `aria-pressed` checks, `data-ready="1"` readiness markers, `page.evaluate` for SVG geometry.

## Mocking

Little mocking. Prefer pure functions and real schemas. Tests import real token builders (`scripts/design/build-tokens.ts`).

## Fixtures

- Content fixtures under `content/_fixtures`, built by `node scripts/content/build-fixtures.ts` into `dist-walker/`.
- Learner-state profiles in `tests/walker/profiles/`.

## Coverage

No coverage threshold enforced. Gates instead: content validator (`npm run validate`), bundle gate (`npm run guard:bundle`, `tests/walker/perf-budget.json`), axe on walked pages, `coverage:check`, `tokens:check`, `report:roles:check`.

## Test Types

- Unit: metric maths, converters, routes, content helpers, stores.
- E2E: walker (every lesson, answers, accessibility via axe, keyboard, backup, resume, perf budget), run in CI in 4 shards (ADR 0025).
- Visual: Linux CI only (see CONCERNS.md).

## Common Patterns

- Playwright uses `channel: "chrome"` locally and bundled Chromium in CI (`CI` env).
- Locally never write snapshots: `updateSnapshots: "none"`; CI writes only with `UPDATE_BASELINES=1` via `.github/workflows/update-snapshots.yml`.
- Use `REVIEW_PORT` to move off 5173 when the learner's dev server is running.

---

*Testing analysis: 2026-12-04*
