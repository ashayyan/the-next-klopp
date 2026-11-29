---
phase: "06"
slug: "learner-experience-progress"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 06 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Source: `06-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (node environment, no DOM) + Playwright 1.65.1 walker (`playwright.walker.config.ts`) |
| **Config file** | `vitest.config.ts`, `playwright.walker.config.ts` |
| **Quick run command** | `npx vitest run <touched folder>` (e.g. `npx vitest run src/progress src/interactions scripts/lib/feedback`) |
| **Full suite command** | `npm test` then `npm run e2e` |
| **Estimated runtime** | ~60 seconds unit, ~6 minutes walker |

---

## Sampling Rate

- **After every task commit:** `npx vitest run <touched folder>` + `npm run typecheck` + `npm run lint`
- **After every plan wave:** `npm test`, `npm run validate`, `npm run guard:bundle` after a build
- **Before `/gsd-verify-work`:** `npm test`, `npm run e2e`, `npm run review:screens`, `npm run palette`, `npm run tokens:check` all green
- **Max feedback latency:** 90 seconds (unit)

---

## Per-Task Verification Map

Filled by the planner from each PLAN's `<automated>` verify commands; requirement → test mapping lives in `06-RESEARCH.md` § Phase Requirements → Test Map.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 06-XX-XX | — | — | PROG-01..06, LRN-01..07 | T-06-NN | see PLAN threat_model | unit / e2e | see PLAN | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/progress/*.test.ts` (fsrs, days, queue, mastery, export, upgrade, schema, no-streak, recap, copy-lint) with shared `testDb()` helper and `setup-filereader.ts` shim imported first
- [ ] `src/interactions/tap-pitch/*.test.ts`, `src/interactions/arrange-shape/*.test.ts`
- [ ] `scripts/lib/feedback/plugin.test.ts`, `scripts/feedback-import.test.ts`
- [ ] Validator rules + invalid fixtures: `lock-in-count`, `glossary-term`, `glossary-definition`, `glossary-sources`; schemas `glossary`, `progress-export` with parity tests
- [ ] Fixture `fx-pitch-answers`; manifest regenerated
- [ ] Walker oracles `tap-pitch`, `arrange-shape`; profiles `tests/walker/profiles/*.json`; new passes (resume, export/import, review, session, progress, welcome back, no-indexeddb)
- [ ] `check-palette.ts` rows for `--answer-key`, `--answer-yours`
- [ ] Exact-pinned installs (dexie, dexie-react-hooks, dexie-export-import, ts-fsrs, fake-indexeddb dev) through the dependency gate

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Daily cap 15 feels right | PROG-02 | Learner preference (research open question 7) | Learner uses `/review` for a week; adjust setting 5–30 |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
