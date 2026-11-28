---
phase: 05-content-engine-app-shell-deploy
plan: "05"
subsystem: lesson-runtime
tags: [lesson-frame, step-rail, step-nav, layout, a11y, focus, walker, review-screens]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-02 virtual:tnk-lessons (lessons, order, curriculum, loaders); 05-04 walker and review:screens --fixtures"
provides:
  - "src/content/runtime/stages.ts: railStepFor, RAIL_LABEL, ctaLabel, screenAnnouncement, screenCount (Node-safe, imported by the walker)"
  - "src/content/runtime/context.ts: LessonFrameContext (lesson, stepIndex, step, visualTarget, fallback, markStepDone, isStepDone, headingId, layout classes, onHeadingMount, registerVisual)"
  - "src/content/runtime/LessonFrame.tsx: top bar, rail, breadcrumb, title, step, visual, source and nav regions; ?step= with replace; focus and one polite announcer"
  - "src/content/runtime/StepNav.tsx, LessonComplete.tsx, layout.ts (LAYOUT, screenKind, screenClasses, QUESTION_INTERACTIONS)"
  - "src/content/mdx/Visual.tsx (portal into the visual region); StepHeading mapped to MDX h2"
  - "src/content/order.ts nextInStudyOrder"
  - "src/ui/shell/Breadcrumb.tsx (Breadcrumb, inAppClick) and src/ui/shell/usePageTitle.ts (usePageTitle, pageTitle)"
  - "StepRail allComplete; ShellBar focus, onFocusChange and confusion optional, wordmarkHref and onWordmarkClick"
affects: [05-07, 05-09, 05-10, 05-11, 05-12, 05-14, 05-15, 05-17]

actuals:
  tokens: 14700
  tasks: 3
  commits: 4
plan_head_before: f6dedd29b959b678c93bde694070d02f3c705e4f
plan_head_after: 8089991b8885bf4f89baae2c18cb6c725c50559e

tech-stack:
  added: []
  patterns:
    - "Frame layout as literal class tables per template and screen kind (visual, question, text-only); DOM order is the 1440 reading order, `contents` plus CSS order below 1280 px"
    - "Focus after a screen change is requested by the frame and taken by the new step heading when it mounts (works with the lazy MDX chunk)"
    - "Shared wording rules in a Node-safe module so the walker asserts the app's own copy"

key-files:
  created:
    - src/content/runtime/stages.ts
    - src/content/runtime/stages.test.ts
    - src/content/runtime/context.ts
    - src/content/runtime/LessonFrame.tsx
    - src/content/runtime/LessonFrame.test.tsx
    - src/content/runtime/StepNav.tsx
    - src/content/runtime/LessonComplete.tsx
    - src/content/runtime/layout.ts
    - src/content/mdx/Visual.tsx
    - src/content/order.ts
    - src/content/order.test.ts
    - src/ui/shell/Breadcrumb.tsx
    - src/ui/shell/usePageTitle.ts
  modified:
    - src/content/mdx/components.tsx
    - src/routes/learn/LessonPage.tsx
    - src/routes/learn/LessonPage.test.tsx
    - src/ui/lesson/ShellBar.tsx
    - src/ui/lesson/StepRail.tsx
    - src/ui/ui.test.tsx
    - tests/walker/walker.spec.ts

key-decisions:
  - "A deep link to a real screen (?step=<known id>) focuses that screen's h2 on load (UI Considerations row 'Deep link'); any other load focuses the h1. usePageTitle takes a focusHeading option for this"
  - "No DOM test environment and no package installs: the plan's jsdom cases are node static-render tests (renderToStaticMarkup, prerenderToNodeStream) plus walker assertions for focus, announcement, scroll and history"
  - "Screen kind comes from the step's interaction id and whether a <Visual> is mounted (Visual registers in a layout effect); every current fixture screen is text-only until 05-11 and 05-12 add visuals and interactions"
  - "Text-only screens at 1440 make the reading column display: contents and place the step (centre columns, row span 2), the source line and the nav (reading columns, nav self-end) on the grid"
  - "The complete view uses the text-only layout; the rail compact form reads 'All 7 steps done'"
  - "Script-focused headings (h1 and step h2, tabIndex -1) draw no focus ring: they are not controls"
  - "ShellBar wordmark becomes a link only when wordmarkHref is passed, so the Phase 4 gallery is unchanged; the focus switch renders only when both focus props are given"
  - "Breadcrumb and LessonComplete links navigate in-app through inAppClick (plain left click only)"

patterns-established:
  - "Interactions (05-11) call markStepDone(step.id) to reveal the CTA; StepNav hides the CTA until then, so one accent fill per screen"
  - "The source region is an empty `[data-region=source]` element with empty:hidden; 05-09 fills it"

requirements-completed: []

coverage:
  - id: D1
    description: "Rail mapping (8 stages onto 7 positions; predict and reveal at 4, lock-in at 6) and CTA copy (Continue, Continue to {rail label}, See the answer, Finish lesson) on the fixture's real step list"
    requirement: CONT-01
    verification:
      - kind: unit
        ref: "src/content/runtime/stages.test.ts; src/routes/learn/LessonPage.test.tsx"
        status: pass
      - kind: e2e
        ref: "tests/walker/walker.spec.ts pointer pass: CTA copy, Screen i of n and Back asserted on every screen"
        status: pass
  - id: D2
    description: "Screen change: history replace, scroll to top, focus on the step h2, polite announcement '{rail label}, screen {i} of {n}: {heading}'; deep link opens the screen with focus on its heading; page title '{title} – The Next Klopp' with h1 focus on load"
    requirement: QA-03
    verification:
      - kind: e2e
        ref: "tests/walker/walker.spec.ts (pointer pass; deep link and history replace)"
        status: pass
  - id: D3
    description: "Complete view: data-lesson-complete, all seven rail positions complete, 'Lesson finished' focused, finished line, one next action, axe zero violations"
    requirement: QA-03
    verification:
      - kind: unit
        ref: "src/content/runtime/LessonFrame.test.tsx#LessonComplete, src/ui/ui.test.tsx#StepRail allComplete"
        status: pass
      - kind: e2e
        ref: "tests/walker/walker.spec.ts complete view assertions and axe"
        status: pass
  - id: D4
    description: "Per-template layout (concept 2/7/3, others 2/6/4), text-only centre placement, question ordering below 1280"
    requirement: CONT-01
    verification:
      - kind: unit
        ref: "src/content/runtime/LessonFrame.test.tsx#layout; LessonPage.test.tsx data-lab grid case"
        status: pass
      - kind: manual
        ref: "npm run review:screens -- /learn/fx-a-goal-in-ten-actions --fixtures --port 4175 --states step=hook-ten-actions,step=see-the-chain,step=predict-the-shooter,step=connect-shapes: REVIEW: PASS — 0 fail, 0 warn"
        status: pass
  - id: D5
    description: "CONT-04 gate keeps working: the walker walks the new frame end to end"
    requirement: CONT-04
    verification:
      - kind: e2e
        ref: "npx playwright test -c playwright.walker.config.ts: 3 passed"
        status: pass

duration: 17min
completed: 2026-11-28
---

# Phase 5 Plan 05: Lesson frame Summary

**The minimal lesson page is now the DESIGN.md section 6 lesson frame: the seven-position rail driven by an eight-stage mapping, one correctly worded CTA per screen, deep links with history replace, focus and one polite announcer, a calm complete view, and per-template layouts that pass the machine review at 375, 768 and 1440 in both themes.**

## Performance

- **Duration:** about 17 min (2026-11-28, 16:43 to 17:00 UTC)
- **Tasks:** 3 (tracer, TDD, auto)
- **Files:** 20 changed or created

## Accomplishments

- **Wording rules:** `stages.ts` maps stages to rail ids (`reveal` sits on `predict`), builds the CTA copy from the next screen's stage and the announcement text. It has type-only imports, so the walker imports it under Node and asserts the app's own strings.
- **Frame:** `LessonFrame` renders the ShellBar (time, Theme menu, wordmark link home), the rail (`compact` / `strip` / `vertical`), the breadcrumb, `h1` and context line, the MDX step region, the visual region `<Visual>` portals into, an empty source region and `StepNav`. `?fallback=1` is read into the context for 05-11.
- **Navigation:** Back and the CTA rewrite `?step=` with `replace` and keep other params. Each change scrolls to the top, focuses the new `h2` and writes one announcement. "Finish lesson" swaps in `LessonComplete`, and the rail shows all seven positions complete.
- **Layout:** `layout.ts` holds literal class tables per template and three screen kinds. Below 1280 px, CSS `order` gives the UI-SPEC sequences. Text-only screens put the step in the centre columns. Question screens put the body before the interaction.
- **Shell primitives:** `Breadcrumb` and `usePageTitle` sit in `src/ui/shell/` for 05-10 and 05-17. `nextInStudyOrder` sits in `src/content/order.ts` for home's next action.

## Task Commits

1. **Task 1 (tracer): frame regions, rail mapping, step nav and walker CTA checks:** `ca0abf2` (feat)
2. **Task 2 (TDD): deep links, focus, announcements, top bar, breadcrumb, title, complete view:** RED `08f76bd` (test), GREEN `cfe8fd4` (feat)
3. **Task 3: Visual portal and per-template layout:** `8089991` (feat)

## TDD Gate Compliance

- RED `08f76bd`: 3 ui tests failed (StepRail `allComplete`, ShellBar without focus props, wordmark link). `order.test.ts` and `LessonFrame.test.tsx` failed to import their missing modules. The new walker assertions were committed with them.
- GREEN `cfe8fd4`: vitest 220 of 220 in `src/content src/ui src/routes`; walker 3 passed. No refactor commit.

## Verification

- `npx vitest run`: 70 files, 1452 passed, 11 skipped. `npx vitest run src/routes/dev-gallery`: 66 passed, unchanged.
- `npx tsc --noEmit`: exit 0. `npx biome ci .`: no errors (the existing info in `src/ui/Dialog.tsx`).
- `node scripts/content/build-fixtures.ts && npx playwright test -c playwright.walker.config.ts`: 3 passed (manifest, pointer pass, deep link and history replace).
- `npx vite build && node scripts/check-bundle.ts`: bundle ok. The LessonPage chunk grew from 23 kB to 178 kB raw (59 kB gzip) because it now carries the ShellBar menus, Base UI and the breadcrumb.
- **Review report first line:** `REVIEW: PASS — 0 fail, 0 warn` (`npm run review:screens -- /learn/fx-a-goal-in-ten-actions --fixtures --port 4175 --states step=hook-ten-actions,step=see-the-chain,step=predict-the-shooter,step=connect-shapes`, run with `MSYS_NO_PATHCONV=1`; 375, 768 and 1440 in dark and light).
- Acceptance greps: `railStepFor` in LessonFrame.tsx 2, `ctaLabel` in walker.spec.ts 2, `data-lesson-complete` in LessonComplete.tsx 1, `allComplete` in StepRail.tsx 4, `createPortal` in Visual.tsx 2, `data-lab` in layout.ts 2.
- Tracer gate: auto mode is on (`workflow.auto_advance` true). The Task 1 verify was run again end to end and passed, so the work went on to Tasks 2 and 3.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] No jsdom in the repo**
- **Found during:** Task 2 and Task 3
- **Issue:** The plan asks for jsdom cases. The repo has no DOM test environment, and installing a package is out of bounds for an executor.
- **Fix:** Static parts are tested with node static rendering. The DOM behaviour (focus, announcement, scroll, history length) is asserted in the walker in a real browser.
- **Commits:** `08f76bd`, `cfe8fd4`, `8089991`

**2. [Rule 2 - Missing critical functionality] Deep-link focus**
- **Found during:** Task 2
- **Issue:** The plan focuses the `h1` on first load. UI-SPEC row "Deep link" says `?step=touch-the-order` opens with focus on its heading.
- **Fix:** A valid `?step=` on load focuses the step `h2`. Any other load focuses the `h1`. The walker asserts both.
- **Commit:** `cfe8fd4`

**3. [Rule 1 - Bug] Breadcrumb "Home" below the 44 px target**
- **Found during:** Task 3 review
- **Issue:** `tap-size` failed 30 times: the "Home" link is 40.4 px wide.
- **Fix:** Breadcrumb links get `min-w-11`.
- **Commit:** `8089991`

**4. [Rule 1 - Bug] Focus ring on script-focused headings**
- **Found during:** Task 3 review screenshots
- **Issue:** On a deep link, the focused step `h2` drew the 2 px accent ring. Accent is reserved for controls and the current rail step.
- **Fix:** Headings with `tabIndex={-1}` use `focus:outline-none`. They are not controls.
- **Commit:** `8089991`

**5. [Rule 1 - Bug] Biome `noArrayIndexKey` in Breadcrumb**
- **Found during:** Task 2 commit (pre-commit hook)
- **Fix:** The list key is now `href ?? label`.
- **Commit:** `cfe8fd4`

**6. Additive ShellBar props `wordmarkHref` and `onWordmarkClick`**
- **Why:** UI-SPEC says the lesson wordmark links to `/`. Without the prop the wordmark stays a span, so the Phase 4 gallery and its baselines do not change.

## Deferred Issues

- None new. The primary-button hover contrast item in `deferred-items.md` still stands. The walker still parks the pointer before running axe.

## Known Stubs

- `[data-region="source"]` is an empty element by design. 05-09 fills it with `SourceLine`; until then `empty:hidden` hides it.
- Every fixture screen is text-only for now. The fixture MDX has no `<Visual>` yet and `lesson.json` has no interactions. 05-11 and 05-12 add them; the visual and question layouts are covered by unit tests only until then.
- The link targets `/tracks`, `/tracks/:trackId` and `/tracks/:trackId/:chapterId` do not exist until 05-10 and 05-17 add them. Today those links reach the not-found route.

## Threat Flags

None. `?step=` and `?fallback=` are only compared with ids and the literal `"1"` (T-05-21). The theme reuses `readStoredTheme` and `applyDocumentTheme` unchanged (T-05-22). No package was installed (T-05-SC).

## Next Phase Readiness

- 05-07: put the loading, error and unknown-step states into the existing slots. The Suspense fallback already carries `classes.loading`. Put the unknown-step line under the breadcrumb in the title region.
- 05-09: fill `[data-region="source"]`. Claims inside `<Step>` count toward step words; `[data-claim-meta]` is skipped.
- 05-11 and 05-12: render the interaction slot in `[data-region="visual"]` (`frame.visualTarget`). Label it with `aria-labelledby={frame.headingId}` and call `frame.markStepDone(frame.step.id)` when the task is done. QUESTION_INTERACTIONS already drives the body-first order.
- Walker selectors are unchanged: `[data-lesson-step] h2`, `main [data-variant="primary"]` and `[data-lesson-complete]`. New ones: `[data-screen-count]`, `[data-screen-announcer]`, `nav[aria-label="Lesson screens"]`.

## Self-Check: PASSED

- FOUND: src/content/runtime/{stages,context,layout}.ts, src/content/runtime/{LessonFrame,StepNav,LessonComplete}.tsx, src/content/mdx/Visual.tsx, src/content/order.ts, src/ui/shell/{Breadcrumb.tsx,usePageTitle.ts}
- FOUND commits: ca0abf2, 08f76bd, cfe8fd4, 8089991
