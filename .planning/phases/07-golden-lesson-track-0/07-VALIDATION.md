---
phase: "07"
slug: "golden-lesson-track-0"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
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

Requirement-level map (task IDs are filled in from the PLAN files during execution).

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| GOLD-01 | `selectLessons` keeps a `reference` draft in the fixtures build only | unit | `npx vitest run scripts/lib/content/select.test.ts scripts/content/selection.test.ts` | extend | ⬜ pending |
| GOLD-01 | `reference` and `review` spec fields: Zod and JSON Schema agree | unit | `npm run validate:schemas` | extend | ⬜ pending |
| GOLD-01 | Ten layers on the reference lesson | e2e | `npm run e2e -- tests/walker/layers.spec.ts` | ❌ W0 | ⬜ pending |
| GOLD-01 | `pitch-size` model thresholds and clamp | unit | `npx vitest run src/interactions/pitch-size` | ❌ W0 | ⬜ pending |
| GOLD-01 | `Pitch` `frame` prop, both orientations | unit | `npx vitest run src/pitch/view.test.ts` | extend | ⬜ pending |
| GOLD-01 | `pitch-size` oracle: pointer, keyboard, steppers | e2e | `npm run e2e` | ❌ W0 | ⬜ pending |
| GOLD-02 | Validator passes; verifier record present | unit + CI | `npm run validate` | ❌ W0 | ⬜ pending |
| GOLD-02 | Source chips, date lines, axe, keyboard, reduced motion, perf | e2e | `npm run e2e` | existing | ⬜ pending |
| GOLD-02 | Taste review at 375/768/1440 | review | `npm run review:screens` | existing | ⬜ pending |
| GOLD-02 | Frozen ids after ship | gate | `npm run content:freeze`, `npm run guard:frozen` | existing | ⬜ pending |
| T0-01 | `app-replica` oracle; `review:false` creates no card | unit + e2e | `npx vitest run src/progress/answers.test.ts`; `npm run e2e` | ❌ W0 | ⬜ pending |
| T0-01 | `reviewQuestions` excludes `review:false` | unit | `npx vitest run src/content scripts/lib/content/rules/lock-in.test.ts` | extend | ⬜ pending |
| T0-02 | `cellOf`, `classifyConcept`, overrides, resume | unit | `npx vitest run src/placement` | ❌ W0 | ⬜ pending |
| T0-02 | Placement schema parity, `placement-*` rules | unit | `npm run validate:schemas`; `npx vitest run scripts/lib/content/rules.test.ts` | ❌ W0 | ⬜ pending |
| T0-02 | Placement attempts and settings: export, import, round trip, no-streak | unit | `npx vitest run src/progress/schema.test.ts src/progress/export.test.ts src/progress/no-streak.test.ts` | extend | ⬜ pending |
| T0-02 | Copy lint scope for placement | unit | `npx vitest run src/placement/copy-lint.test.ts` | ❌ W0 | ⬜ pending |
| T0-02 | Home reads placement without importing it | unit | `npx vitest run src/content/homeAction.test.ts src/progress/homeSnapshot.test.ts` | extend | ⬜ pending |
| T0-02 | Resume, Stop for now, map, PFSA once, overrides | e2e | `npm run e2e -- -g "placement"` | ❌ W0 | ⬜ pending |
| T0-03 | Goals schema, autosave, no primary | unit + e2e | `npx vitest run src/routes/goals`; `npm run e2e -- -g "goals"` | ❌ W0 | ⬜ pending |
| T0-04 | `role-cards.json` schema, roles once each, group per role | unit | `npx vitest run scripts/lib/content/rules.test.ts` | ❌ W0 | ⬜ pending |
| T0-04 | Org chart focusable, list parity, `?role=` deep link | e2e | `npm run e2e -- -g "role map"` | ❌ W0 | ⬜ pending |
| T0-05 | `loop-steps` model and oracle | unit + e2e | `npx vitest run src/interactions/loop-steps` | ❌ W0 | ⬜ pending |
| All | Bundle budgets, no fixture leak, lazy routes | gate | `npm run build:vercel`; `npm run guard:bundle` | existing | ⬜ pending |
| All | Palette rows and tokens | gate | `npm run palette`; `npm run tokens:check` | extend | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/placement/{classify,store,copy}.test.ts` and a copy-lint scope test
- [ ] `src/interactions/pitch-size/{model,schema}.test.ts`, `loop-steps` model test, `app-replica` props test
- [ ] `schemas/{placement,role-cards,activities,goals}.schema.json` plus Zod mirrors and parity tests
- [ ] Validator rules and invalid fixtures for `placement-*`, `role-cards-*`, `activities-*`
- [ ] `tests/oracles/{pitch-size,loop-steps,app-replica}.ts` registered in `tests/oracles/index.ts`
- [ ] `tests/walker/layers.spec.ts` and synthetic walker profiles built through the real import dialog
- [ ] `select.ts` / `walkedLessons` `reference` clause with tests; `reference` and `review` fields in both schemas
- [ ] Framework install: none

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Separate-verifier fact check of the golden lesson | GOLD-02 | Needs an independent agent reading sources | Run the verifier agent; record lands in the verification record; `npm run validate` then checks presence |
| Taste-skill judgement of 3-width screenshots | GOLD-02 | Visual judgement | `npm run review:screens`, review artefacts (never committed) |
| Golden lesson playable in one short session | GOLD-02 | Learner experience | Play start to finish on port 4175 preview |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
