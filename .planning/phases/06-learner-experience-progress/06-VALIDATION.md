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
| 06-01-01 | 01 | 1 | PROG-01, LRN-04 | T-06-01 | see 06-01 threat_model | unit + e2e | `npx vitest run src/routes src/content/runtime`; `npm run e2e -- -g "resume"` | ❌ W0 | ⬜ pending |
| 06-01-02 | 01 | 1 | PROG-01, LRN-04 | T-06-02 | see 06-01 threat_model | unit | `npx vitest run scripts/adr.test.ts scripts/design/perf-budget.test.ts scripts/design/design-md.test.ts src/progress/lazy-imports.test.ts` | ❌ W0 | ⬜ pending |
| 06-01-03 | 01 | 1 | PROG-01, PROG-03 | T-06-03 | see 06-01 threat_model | unit | `npx vitest run src/progress` | ❌ W0 | ⬜ pending |
| 06-02-01 | 02 | 2 | LRN-03 | T-06-07 | see 06-02 threat_model | unit + e2e | `npx vitest run src/progress/settings.test.ts src/content/runtime`; `npm run e2e -- -g "focus"` | ❌ W0 | ⬜ pending |
| 06-02-02 | 02 | 2 | LRN-04 | T-06-08 | see 06-02 threat_model | unit + e2e | `npx vitest run src/content/runtime/resume.test.ts src/content/runtime/LessonFrame.test.tsx`; `npm run e2e -- -g "resume"` | ❌ W0 | ⬜ pending |
| 06-02-03 | 02 | 2 | LRN-01 | T-06-08 | see 06-02 threat_model | unit + e2e | `npx vitest run src/content/runtime/time.test.ts src/ui`; `npm run e2e -- -g "time left"` | ❌ W0 | ⬜ pending |
| 06-03-01 | 03 | 2 | PROG-01 | T-06-09 | see 06-03 threat_model | unit + e2e | `npx vitest run src/routes.test.ts src/ui/shell`; `npm run e2e -- -g "export then import"` | ❌ W0 | ⬜ pending |
| 06-03-02 | 03 | 2 | PROG-01 | T-06-10 | see 06-03 threat_model | unit | `npx vitest run src/progress schemas` | ❌ W0 | ⬜ pending |
| 06-03-03 | 03 | 2 | PROG-01 | T-06-12 | see 06-03 threat_model | unit + gate + e2e | `npx vitest run src/progress/profiles scripts/check-bundle.test.ts`; `npm run build:vercel`; `npm run e2e -- -g "seed"` | ❌ W0 | ⬜ pending |
| 06-04-01 | 04 | 3 | LRN-06 | T-06-23 | see 06-04 threat_model | unit + e2e | `npx vitest run src/ui src/progress`; `npm run e2e -- -g "confused"` | ❌ W0 | ⬜ pending |
| 06-04-02 | 04 | 3 | LRN-06 | T-06-18, T-06-19, T-06-20, T-06-21 | see 06-04 threat_model | unit | `npx vitest run scripts/lib/feedback scripts/feedback-import.test.ts` | ❌ W0 | ⬜ pending |
| 06-04-03 | 04 | 3 | LRN-06 | T-06-24 | see 06-04 threat_model | unit + e2e | `npx vitest run src/ui/shell src/progress/feedback.test.ts`; `npm run e2e -- -g "confused"` | ❌ W0 | ⬜ pending |
| 06-05-01 | 05 | 1 | LRN-02 | T-06-04 | see 06-05 threat_model | unit + e2e | `npx vitest run scripts/lib/content/vite-plugin.test.ts src/content`; `npm run e2e -- -g "glossary"` | ❌ W0 | ⬜ pending |
| 06-05-02 | 05 | 1 | LRN-02 | T-06-05 | see 06-05 threat_model | unit | `npx vitest run scripts/lib/content schemas` | ❌ W0 | ⬜ pending |
| 06-05-03 | 05 | 1 | LRN-02 | T-06-06 | see 06-05 threat_model | unit + e2e + gate | `npx vitest run scripts/check-bundle.test.ts src/ui`; `npm run e2e -- -g "glossary"`; `npm run build:vercel` | ❌ W0 | ⬜ pending |
| 06-06-01 | 06 | 2 | LRN-05, PROG-06 | T-06-15 | see 06-06 threat_model | unit + gate | `npm run validate:schemas`; `npm run validate` | ❌ W0 | ⬜ pending |
| 06-06-02 | 06 | 2 | LRN-01 | T-06-14 | see 06-06 threat_model | unit | `npx vitest run scripts/lib/content/rules.test.ts` | ❌ W0 | ⬜ pending |
| 06-06-03 | 06 | 2 | LRN-01 | T-06-14 | see 06-06 threat_model | unit | `npx vitest run scripts/lib/content` | ❌ W0 | ⬜ pending |
| 06-07-01 | 07 | 2 | LRN-07 | T-06-16 | see 06-07 threat_model | gate + unit | `npm run tokens:check`; `npm run palette`; `npx vitest run scripts/design src/pitch/glyphs` | ❌ W0 | ⬜ pending |
| 06-07-02 | 07 | 2 | LRN-05 | T-06-16 | see 06-07 threat_model | unit | `npx vitest run src/pitch scripts/adr.test.ts scripts/design/design-md.test.ts` | ❌ W0 | ⬜ pending |
| 06-07-03 | 07 | 2 | LRN-05 | T-06-17 | see 06-07 threat_model | unit + gate | `npx vitest run src/pitch`; `CHECK_PITCH_PORT=4176 npm run check:pitch` | ❌ W0 | ⬜ pending |
| 06-08-01 | 08 | 3 | LRN-05 | T-06-25 | see 06-08 threat_model | unit + e2e | `npx vitest run src/interactions scripts/lib/content`; `npm run e2e -- -g "fx-pitch-answers"` | ❌ W0 | ⬜ pending |
| 06-08-02 | 08 | 3 | LRN-05 | T-06-26 | see 06-08 threat_model | unit | `npx vitest run src/interactions/tap-pitch` | ❌ W0 | ⬜ pending |
| 06-08-03 | 08 | 3 | LRN-05, LRN-07 | T-06-26 | see 06-08 threat_model | unit + e2e | `npx vitest run src/interactions/tap-pitch`; `npm run e2e -- -g "fx-pitch-answers"` | ❌ W0 | ⬜ pending |
| 06-09-01 | 09 | 4 | LRN-05 | T-06-27 | see 06-09 threat_model | unit + e2e | `npx vitest run src/interactions scripts/lib/content`; `npm run e2e -- -g "fx-pitch-answers"` | ❌ W0 | ⬜ pending |
| 06-09-02 | 09 | 4 | LRN-05 | T-06-27 | see 06-09 threat_model | unit | `npx vitest run src/interactions/arrange-shape scripts/lib/content/rules/interactions.test.ts` | ❌ W0 | ⬜ pending |
| 06-09-03 | 09 | 4 | LRN-05, LRN-07 | T-06-28 | see 06-09 threat_model | unit + e2e | `npx vitest run src/interactions/arrange-shape`; `npm run e2e -- -g "arrange-shape\|fx-pitch-answers"` | ❌ W0 | ⬜ pending |
| 06-10-01 | 10 | 5 | PROG-02, PROG-06 | T-06-29 | see 06-10 threat_model | unit + e2e | `npx vitest run src/progress src/interactions src/content/runtime`; `npm run e2e -- -g "answers"` | ❌ W0 | ⬜ pending |
| 06-10-02 | 10 | 5 | PROG-02 | T-06-29, T-06-30 | see 06-10 threat_model | unit | `npx vitest run src/progress/days.test.ts src/progress/fsrs.test.ts src/progress/answers.test.ts` | ❌ W0 | ⬜ pending |
| 06-10-03 | 10 | 5 | PROG-06 | T-06-31 | see 06-10 threat_model | unit + e2e | `npx vitest run src/interactions`; `npm run e2e -- -g "answers"` | ❌ W0 | ⬜ pending |
| 06-11-01 | 11 | 6 | LRN-07 | T-06-32 | see 06-11 threat_model | unit + e2e | `npx vitest run src/scene/playback src/interactions/scene-playback`; `npm run e2e -- -g "captions"` | ❌ W0 | ⬜ pending |
| 06-11-02 | 11 | 6 | LRN-07 | T-06-33 | see 06-11 threat_model | unit + gate | `npx vitest run src/scene/playback scripts/lib/content src/interactions`; `npm run validate` | ❌ W0 | ⬜ pending |
| 06-11-03 | 11 | 6 | LRN-07 | T-06-33 | see 06-11 threat_model | unit + e2e | `npx vitest run src/progress/profiles src/content/runtime`; `npm run e2e -- -g "captions"` | ❌ W0 | ⬜ pending |
| 06-12-01 | 12 | 6 | PROG-02 | T-06-34 | see 06-12 threat_model | unit + e2e | `npx vitest run src/progress src/routes.test.ts src/interactions/quiz-choice`; `npm run e2e -- -g "review"` | ❌ W0 | ⬜ pending |
| 06-12-02 | 12 | 6 | PROG-02 | T-06-35 | see 06-12 threat_model | unit | `npx vitest run src/progress/queue.test.ts src/progress/answers.test.ts` | ❌ W0 | ⬜ pending |
| 06-12-03 | 12 | 6 | PROG-02 | T-06-35 | see 06-12 threat_model | unit + e2e | `npx vitest run src/interactions/quiz-choice src/routes`; `npm run e2e -- -g "review"` | ❌ W0 | ⬜ pending |
| 06-13-01 | 13 | 7 | PROG-02, LRN-05 | T-06-36 | see 06-13 threat_model | unit + e2e | `npx vitest run src/progress/profiles src/interactions`; `npm run e2e -- -g "review pitch"` | ❌ W0 | ⬜ pending |
| 06-13-02 | 13 | 7 | PROG-02 | T-06-36 | see 06-13 threat_model | unit | `npx vitest run src/progress/queue.test.ts src/progress/dayStart.test.ts src/progress/no-streak.test.ts` | ❌ W0 | ⬜ pending |
| 06-13-03 | 13 | 7 | PROG-02 | T-06-37 | see 06-13 threat_model | unit + e2e | `npx vitest run src/progress/profiles`; `npm run e2e -- -g "review pitch"` | ❌ W0 | ⬜ pending |
| 06-14-01 | 14 | 8 | PROG-03 | T-06-38 | see 06-14 threat_model | unit + e2e | `npx vitest run src/progress/studyDays.test.ts src/routes`; `npm run e2e -- -g "progress: a lesson screen counts the day"` | ❌ W0 | ⬜ pending |
| 06-14-02 | 14 | 8 | PROG-03 | T-06-39 | see 06-14 threat_model | unit | `npx vitest run src/progress/mastery.test.ts src/ui` | ❌ W0 | ⬜ pending |
| 06-14-03 | 14 | 8 | PROG-03 | T-06-38 | see 06-14 threat_model | unit + e2e | `npx vitest run src/progress/profiles src/routes`; `npm run e2e -- -g "progress:"` | ❌ W0 | ⬜ pending |
| 06-15-01 | 15 | 9 | PROG-05 | T-06-40 | see 06-15 threat_model | unit + e2e | `npx vitest run src/content src/routes`; `npm run e2e -- -g "home: resume"` | ❌ W0 | ⬜ pending |
| 06-15-02 | 15 | 9 | PROG-05 | T-06-40 | see 06-15 threat_model | unit | `npx vitest run src/progress/recap.test.ts src/content/homeAction.test.ts scripts/lib/content/vite-plugin.test.ts` | ❌ W0 | ⬜ pending |
| 06-15-03 | 15 | 9 | PROG-05, PROG-03 | T-06-41 | see 06-15 threat_model | unit + e2e | `npx vitest run src/routes`; `npm run e2e -- -g "home:"` | ❌ W0 | ⬜ pending |
| 06-16-01 | 16 | 10 | PROG-04 | T-06-42 | see 06-16 threat_model | unit + e2e | `npx vitest run src/routes src/progress`; `npm run e2e -- -g "short session: one tap"` | ❌ W0 | ⬜ pending |
| 06-16-02 | 16 | 10 | PROG-04 | T-06-43 | see 06-16 threat_model | unit | `npx vitest run src/progress/session.test.ts` | ❌ W0 | ⬜ pending |
| 06-16-03 | 16 | 10 | PROG-04 | T-06-43 | see 06-16 threat_model | unit + e2e | `npx vitest run src/progress/profiles src/routes src/content/runtime`; `npm run e2e -- -g "short session"` | ❌ W0 | ⬜ pending |
| 06-17-01 | 17 | 11 | PROG-03 | T-06-44 | see 06-17 threat_model | unit + e2e | `npx vitest run src/progress/listProgress.test.ts src/routes/tracks`; `npm run e2e -- -g "lists:"` | ❌ W0 | ⬜ pending |
| 06-17-02 | 17 | 11 | PROG-05 | T-06-45 | see 06-17 threat_model | unit | `npx vitest run src/progress/copy-lint.test.ts` | ❌ W0 | ⬜ pending |
| 06-17-03 | 17 | 11 | LRN-07 | T-06-46 | see 06-17 threat_model | unit + e2e + gate | `npx vitest run scripts/review`; `npm run e2e`; `npm run review:screens -- / --fixtures --widths 375,768,1440 --theme both --states "tnk-profile=away-8-days&tnk-now=2026-12-10T06:00:00.000Z"` | ❌ W0 | ⬜ pending |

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
