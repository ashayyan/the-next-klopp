---
phase: "07"
slug: "golden-lesson-track-0"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-29"
---

# Phase 07 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Source: `07-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (node environment, no DOM) + Playwright 1.65.1 walker (`playwright.walker.config.ts`, port 4174) |
| **Config file** | `vitest.config.ts`, `playwright.walker.config.ts` |
| **Quick run command** | `npx vitest run <touched folder>` (e.g. `npx vitest run src/placement src/interactions/pitch-size src/progress scripts/lib/content`) |
| **Full suite command** | `npm test` then `npm run validate` then `npm run e2e` |
| **Estimated runtime** | ~60 seconds unit, ~6 minutes walker |

---

## Sampling Rate

- **After every task commit:** `npx vitest run <touched folder>` + `npm run typecheck` + `npm run lint`
- **After every plan wave:** `npm test`, `npm run validate`, `npm run guard:bundle` after a build
- **Before `/gsd-verify-work`:** `npm test`, `npm run e2e`, `npm run review:screens`, `npm run palette`, `npm run tokens:check`, `npm run report:roles:check` all green
- **Max feedback latency:** 90 seconds (unit)

---

## Per-Task Verification Map

Each row names the plan and task that proves it (07-NN Tn) and the file or command that holds the proof. Status is the result of the 07-21 phase gate on the phase branch.

| Requirement | Behavior | Test Type | Automated Command | Proven by | Status |
|-------------|----------|-----------|-------------------|-----------|--------|
| GOLD-01 | `selectLessons` keeps a `reference` draft in the fixtures build only | unit | `npx vitest run scripts/lib/content/select.test.ts scripts/content/selection.test.ts` | 07-01 T2 | ✅ green |
| GOLD-01 | `reference` and `review` spec fields: Zod and JSON Schema agree | unit | `npm run validate:schemas` | 07-01 T2, 07-15 T1 | ✅ green |
| GOLD-01 | Ten layers on the reference lesson | e2e | `npm run e2e -- tests/walker/layers.spec.ts` | 07-01 T1, T3 | ✅ green |
| GOLD-01 | `pitch-size` model thresholds and clamp | unit | `npx vitest run src/interactions/pitch-size` | 07-01 T1, 07-04 T1 | ✅ green |
| GOLD-01 | `Pitch` `frame` prop, both orientations | unit | `npx vitest run src/pitch/view.test.ts` | 07-04 T1 | ✅ green |
| GOLD-01 | `pitch-size` oracle: pointer, keyboard, steppers | e2e | `npm run e2e` | 07-04 T1, T2 (`tests/walker/pitch-size.spec.ts`) | ✅ green |
| GOLD-02 | Validator passes; verifier record present | unit + CI | `npm run validate` | 07-11 T1, T2; 07-13 T1 | ✅ green |
| GOLD-02 | Source chips, date lines, axe, keyboard, reduced motion, perf | e2e | `npm run e2e` | 07-07 T1, T2 (`golden.spec.ts`); 07-21 T3 (axe matrix) | ✅ green |
| GOLD-02 | Taste review at 375/768/1440 | review | `npm run review:screens` | 07-04 T3, 07-07 T3, 07-20 T1, 07-21 T1 | ✅ green |
| GOLD-02 | Frozen ids after ship | gate | `npm run content:freeze`, `npm run guard:frozen` | 07-13 T1, 07-20 T3 | ✅ green |
| T0-01 | `app-replica` oracle; `review:false` creates no card | unit + e2e | `npx vitest run src/progress/answers.test.ts`; `npm run e2e` | 07-15 T1, T2, T3; 07-19 T2; 07-20 T1 | ✅ green |
| T0-01 | `reviewQuestions` excludes `review:false` | unit | `npx vitest run src/content scripts/lib/content/rules/lock-in.test.ts` | 07-15 T2 | ✅ green |
| T0-02 | `cellOf`, `classifyConcept`, overrides, resume | unit | `npx vitest run src/placement` | 07-05 T2, 07-08 T1 | ✅ green |
| T0-02 | Placement schema parity, `placement-*` rules | unit | `npm run validate:schemas`; `npx vitest run scripts/lib/content/rules.test.ts` | 07-02 T1, T3 | ✅ green |
| T0-02 | Placement attempts and settings: export, import, round trip, no-streak | unit | `npx vitest run src/progress/schema.test.ts src/progress/export.test.ts src/progress/no-streak.test.ts` | 07-03 T1 | ✅ green |
| T0-02 | Copy lint scope for placement | unit | `npx vitest run src/placement/copy-lint.test.ts` | 07-05 T2 | ✅ green |
| T0-02 | Home reads placement without importing it | unit | `npx vitest run src/content/homeAction.test.ts src/progress/homeSnapshot.test.ts` | 07-18 T2 | ✅ green |
| T0-02 | Resume, Stop for now, map, PFSA once, overrides | e2e | `npm run e2e -- -g "placement"` | 07-05 T1, T3; 07-08 T1, T2; 07-18 T1; 07-20 T2 | ✅ green |
| T0-03 | Goals schema, autosave, no primary | unit + e2e | `npx vitest run src/routes/goals`; `npm run e2e -- -g "goals"` | 07-03 T2; 07-14 T1, T2, T3; 07-21 T2 (refused save) | ✅ green |
| T0-04 | `role-cards.json` schema, roles once each, group per role | unit | `npx vitest run scripts/lib/content/rules.test.ts` | 07-06 T1, T2 | ✅ green |
| T0-04 | Org chart focusable, list parity, `?role=` deep link | e2e | `npm run e2e -- -g "role map"` | 07-12 T1, T2, T3 | ✅ green |
| T0-05 | `loop-steps` model and oracle | unit + e2e | `npx vitest run src/interactions/loop-steps` | 07-17 T1, T2, T3; 07-19 T2; 07-20 T1 | ✅ green |
| T0-02 | Placement ships; PFSA list is its own unit with its own status, frozen ids and leak gate (ADR 0020) | unit | `npx vitest run scripts/lib/content/rules/pfsa.test.ts scripts/lib/content/start.test.ts scripts/lib/content/start-load.test.ts scripts/check-frozen.test.ts scripts/content/freeze.test.ts scripts/check-bundle.test.ts` | 401d0bb, 173b2df, f97f934, 72d186e; audit 2026-11-30 (`start-load.test.ts`) | ✅ green |
| T0-02 | Record trust: `read` field, `not-read`, `automated_access: no` needs a manual check, lifted-quote guard (ADR 0017) | unit | `npx vitest run scripts/content/verify-content.test.ts scripts/lib/content/rules/placement.test.ts scripts/lib/content/rules/shippable.test.ts` | 2406e30, 2c66ee3, 239bacc, 72d186e | ✅ green |
| T0-02 | Unshipping keeps frozen ids (ADR 0018); unsuitable sources refused (ADR 0019); source link only for http(s) | unit | `npx vitest run scripts/check-frozen.test.ts scripts/lib/content/rules/suitable.test.ts src/content/mdx/SourcePopover.test.tsx` | 227b188, ea99a25, ec6d44e | ✅ green |
| All | Bundle budgets, no fixture leak, lazy routes | gate | `npm run build:vercel`; `npm run guard:bundle` | 07-13 T1, 07-20 T1, 07-21 T1 | ✅ green |
| All | Palette rows and tokens | gate | `npm run palette`; `npm run tokens:check` | 07-04 T3, 07-08 T3, 07-21 T1 | ✅ green |
| All | Every new screen state: axe WCAG 2.2 AA and at most one `[data-primary]`, 375/768/1440, both themes | e2e | `npm run e2e -- tests/walker/accessibility.spec.ts` | 07-21 T3 | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `src/placement/{classify,store,copy}.test.ts` and a copy-lint scope test
- [x] `src/interactions/pitch-size/{model,schema}.test.ts`, `loop-steps` model test, `app-replica` props test
- [x] `schemas/{placement,role-cards,activities,goals}.schema.json` plus Zod mirrors and parity tests
- [x] Validator rules and invalid fixtures for `placement-*`, `role-cards-*`, `activities-*`
- [x] `tests/oracles/{pitch-size,loop-steps,app-replica}.ts` registered in `tests/oracles/index.ts`
- [x] `tests/walker/layers.spec.ts` and synthetic walker profiles built through the real import dialog
- [x] `select.ts` / `walkedLessons` `reference` clause with tests; `reference` and `review` fields in both schemas
- [x] Framework install: none

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Separate-verifier fact check of the golden lesson | GOLD-02 | Needs an independent agent reading sources | Run the verifier agent; record lands in the verification record; `npm run validate` then checks presence |
| Taste-skill judgement of 3-width screenshots | GOLD-02 | Visual judgement | `npm run review:screens`, review artefacts (never committed) |
| Golden lesson playable in one short session | GOLD-02 | Learner experience | Play start to finish on port 4175 preview |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 90s
- [x] The Nyquist flag is set in the frontmatter

**Approval:** approved 2026-11-30 (07-21 phase gate green on the phase branch)

---

## Validation Audit 2026-11-30

Re-audit after the review fixes, the PFSA split (401d0bb) and placement shipping (72d186e). Every requirement row maps to a test that runs green: `npx vitest run`, `npm run validate`, `npm run typecheck`, `npm run lint`.
Gap found: the `virtual:tnk-start` load hook was untested end to end, so a wiring slip that tied the PFSA list to placement's status (not its own) would pass the `buildStartData` tests. Filled by `scripts/lib/content/start-load.test.ts` (3 tests, real repo content, expectations derived from each file's own status).
Caveat, not a gap: `scripts/content/selection.test.ts` runs a nested `vite build` and failed once in a full parallel run; it passes alone. T0-02 stays Pending in REQUIREMENTS.md until the learner's PFSA browser check and a fresh Opus record; the automated map is complete either way.

| Metric | Count |
|---|---|
| Gaps found | 1 |
| Resolved | 1 |
| Escalated | 0 |
