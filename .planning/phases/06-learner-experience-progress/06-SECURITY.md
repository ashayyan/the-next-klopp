---
phase: "6"
slug: "learner-experience-progress"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-29"
---

# Phase 6 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| npm registry → node_modules | 06-01 installs: dexie, dexie-react-hooks, dexie-export-import, ts-fsrs, fake-indexeddb | Package tarballs, pinned by lockfile integrity |
| IndexedDB → app | Saved progress, cards, review logs, settings are read back on every load | Learner-owned rows, schema-checked on read |
| Export file → import | A JSON file chosen by the learner replaces local progress | Untrusted JSON, size-capped and strict-Zod-parsed |
| Browser → dev/preview feedback endpoint | `POST /__dev/feedback` appends notes to `feedback/<YYYY-MM>.jsonl` (dev and preview only) | Learner notes, loopback-only, same-origin |
| Fixtures build → walker hooks | Seed and clock hooks exist only in the fixtures build | Synthetic profiles; gated by `fixture-leak` in check-bundle |
| URL → app routes | `?session=short`, `?end=1`, `?step=` | Untrusted strings, compared literally |

---

## Threat Register

Built from the `<threat_model>` sections of 06-01..06-17-PLAN.md. Verified against HEAD `e24ff18` (after the 16 code-review fixes in 06-REVIEW-FIX.md).

| Threat ID | Category | Component | Severity | Disposition | Mitigation evidence | Status |
|---|---|---|---|---|---|---|
| T-06-01 | Tampering | `lessonProgress.stepId` read | low | mitigate | src/content/runtime/resume.ts:31 `resolveSaved` uses only ids in the step list; LessonFrame.tsx:157 filters `doneStepIds`; unknown opens screen 1 | CLOSED |
| T-06-02 | Info disclosure | Progress in IndexedDB | low | accept | AR-06-01 | CLOSED |
| T-06-03 | DoS | Storage open failure | low | mitigate | store.ts:276-285 memory fallback; store.ts:193-194 blocked state; lessonProgress.ts:20-27 catches | CLOSED |
| T-06-04 | Tampering | Glossary text and links | medium | mitigate | GlossaryCard.tsx:40-42 registry href, `rel="noopener noreferrer"`; no HTML sinks in src/; strict glossary schema, vite-plugin.ts:230-232 throws on invalid | CLOSED |
| T-06-05 | Repudiation | Untraceable definitions | medium | mitigate | rules/glossary.ts:115-131 `glossary-sources`; :101-112 `glossary-definition` 30-word cap | CLOSED |
| T-06-06 | Info disclosure | Unused/draft terms in bundle | low | mitigate | vite-plugin.ts:315-330 `glossarySlice`; bundle.ts:68 DEV_ONLY marker | CLOSED |
| T-06-07 | Tampering | `settings.focus` read back | low | mitigate | settings.ts:27-41 `getSetting` safeParse, default on failure | CLOSED |
| T-06-08 | Tampering | Saved step of older lesson | low | mitigate | resume.ts:31-62 same-stage fallback then screen 1 | CLOSED |
| T-06-09 | Tampering/DoS | Import JSON | high | mitigate | export.ts:25 20 MB cap; :213 guarded parse; :222-225 newer version refused; :227 strict `progressExportSchema` (schema.ts:288, 100k rows/table); export.test.ts:224-330 | CLOSED |
| T-06-10 | Tampering | Parser differential | medium | mitigate | export.ts:235-271 rebuilds tables and passes re-stringified JSON to `importInto` | CLOSED |
| T-06-11 | Tampering | Accidental replace | medium | mitigate | ImportDialog.tsx:48-57 AlertDialog, "Keep my progress" first; tests/walker/backup.spec.ts:100,116 | CLOSED |
| T-06-12 | Elevation | Seed/clock hooks to prod | high | mitigate | main.tsx:18 gated on `VITE_INCLUDE_FIXTURES === "1"`; bundle.ts:80-82, :215-224 `fixture-leak`; `build:vercel` runs check-bundle; dist has no walker-hooks chunk | CLOSED |
| T-06-13 | Info disclosure | Personal data in public repo | medium | mitigate | walker profiles synthetic (fx-* ids only); .gitignore:45 + guard.ts:134 deny `the-next-klopp-progress-*.json` (WR-C03) | CLOSED |
| T-06-14 | Tampering | Pitch answer keys/geometry | low | mitigate | src/schemas/lesson.ts:82-88, :156-161 bounds; interactions.ts:260 `pitchItemIssues`, :384 `quiz-ref` | CLOSED |
| T-06-15 | Tampering | Verified fixture hash changed | medium | mitigate | no diff to content/_fixtures/fx-a-goal-in-ten-actions vs main; validate-content clean | CLOSED |
| T-06-16 | Tampering | Tokens drift from DESIGN.md | low | mitigate | build-tokens.test.ts:211 `--check` in CI; check-palette PASS | CLOSED |
| T-06-17 | Tampering | Non-finite pointer coords | low | mitigate | src/pitch/drag.ts:97-104 null on non-finite; useDraggableEntity.ts:219, TapPitch.tsx:514 clamp and round (WR-B04) | CLOSED |
| T-06-18 | Spoofing/Tampering | Cross-site POST to feedback | high | mitigate | plugin.ts:115 loopback only; :125 Origin check; :131-135 JSON only else 415; plugin.test.ts:177-205 | CLOSED |
| T-06-19 | Spoofing | DNS rebinding | high | mitigate | plugin.ts:120-130 Host must equal `localhost:<port>`/`127.0.0.1:<port>`, fail-closed; plugin.test.ts:186 | CLOSED |
| T-06-20 | Tampering | Path traversal via file name | high | mitigate | plugin.ts:86-96 server-clock `YYYY-MM` name, regex-checked, `startsWith(root + sep)`; plugin.test.ts:145 | CLOSED |
| T-06-21 | DoS | Disk fill | medium | mitigate | plugin.ts:34 16 KB body cap, streamed size check; :36,:161 5 MB per file then 413; plugin.test.ts:206-241 | CLOSED |
| T-06-22 | Tampering/Elevation | Note injection into agents | medium | mitigate | plugin.ts:20-22 header warning; :169 one escaped JSON line; :54-57 log sanitiser; feedback-import.ts:8,108 | CLOSED |
| T-06-23 | Info disclosure | Tests writing real feedback | low | mitigate | walker temp dir via `TNK_FEEDBACK_DIR`; plugin.ts:183-185 blank dir falls back to `feedback/` (WR-C04) | CLOSED |
| T-06-24 | Info disclosure | Personal data in feedback/repo | medium | mitigate | strict note schema (schema.ts:203-218); `feedback/` in .gitignore and .vercelignore; deploy-config.test.ts:137, repo-files.test.ts:21 | CLOSED |
| T-06-25 | DoS | Bad quiz item crash | low | mitigate | InteractionSlot.tsx:56-64,137 `SlotErrorBoundary` | CLOSED |
| T-06-26 | Tampering | Oracle/component drift | low | mitigate | tests/oracles/tap-pitch.ts:187, arrange-shape.ts:151 `assertDone` on graded result; shared grading imports | CLOSED |
| T-06-27 | DoS | Exponential matching cost | low | mitigate | lesson.ts:156-161 players 3-11; match.ts:13,85 `MAX_PLAYERS`; match.test.ts:69 | CLOSED |
| T-06-28 | Tampering | Labels/callout text | low | mitigate | `text(20)` caps; React text only | CLOSED |
| T-06-29 | Tampering | Partial writes | medium | mitigate | answers.ts:154-168 one transaction over attempts, cards, reviewLogs, studyDays; answers.test.ts:266,387 | CLOSED |
| T-06-30 | DoS | Clock before last review | medium | mitigate | fsrs.ts:123 clamps `at` to `lastReviewAt`; fsrs.test.ts:98 | CLOSED |
| T-06-31 | Info disclosure | Attempts/cards in browser | low | accept | AR-06-02 | CLOSED |
| T-06-32 | DoS | Caption re-render per frame | low | mitigate | SceneCaption.tsx:79 integer `eventIndexAt` selector | CLOSED |
| T-06-33 | Tampering | Phase names/texts | low | mitigate | interactions.ts:98-118 `captionIssue`; :308-320 `atEvent` bound (WR-B02) | CLOSED |
| T-06-34 | Tampering | Impossible FSRS rows | medium | mitigate | strict card schemas (schema.ts:73-100); overflow.ts:23-39, queue.ts:122-138 skip damaged cards | CLOSED |
| T-06-35 | DoS | Very large cards table | low | mitigate | schema.ts:258 100k row cap; queue snapshot computed once per day | CLOSED |
| T-06-36 | Tampering | Overflow rewrite | low | mitigate | dayStart.ts:63-72 one transaction, only `dueDay`/`fsrs.dueAt` | CLOSED |
| T-06-37 | Info disclosure | Moved count leaking | low | mitigate | dayStart.ts:33 returns void; review-pitch.spec.ts:51-58 scans for counts | CLOSED |
| T-06-38 | Tampering | reviewCap out of range | low | mitigate | schema.ts:53 literal set; default 15 | CLOSED |
| T-06-39 | Tampering | Badge rows edited | low | accept | AR-06-03 | CLOSED |
| T-06-40 | Tampering | Stored id not in build | low | mitigate | homeSnapshot.ts:137 filters to build ids | CLOSED |
| T-06-41 | DoS | IndexedDB blocked | low | mitigate | home.tsx:165-184 blocked panel; storageStatus.tsx:22 | CLOSED |
| T-06-42 | Tampering | `?end=1` counts a day | low | accept | AR-06-04 | CLOSED |
| T-06-43 | Tampering | `?session=short` | low | mitigate | LessonFrame.tsx:193 literal comparison | CLOSED |
| T-06-44 | Tampering | `--click` selector | low | mitigate | scripts/review/browser.ts:793-800 `page.locator("css=" + selector)`; no shell | CLOSED |
| T-06-45 | Info disclosure | Screenshots/reports | low | mitigate | review-screens.ts:56 writes under `test-results/review/`, git- and vercel-ignored | CLOSED |
| T-06-46 | Elevation | Walker hooks in final builds | high | mitigate | same gate as T-06-12; bundle.ts:194-200 chunk-name rule (WR-C02); walker.hooks.ts:26,80 port guard 4174-4176 (WR-C01) | CLOSED |
| T-06-SC (06-01) | Tampering | Dexie, ts-fsrs, fake-indexeddb installs | high | mitigate | identity gate in 06-01-SUMMARY.md:158-169; exact pins; lockfile sha512 integrity; no new install scripts; `npm audit signatures` and `npm ci` in CI and Vercel | CLOSED |
| T-06-SC (06-02..06-17) | Tampering | npm installs | high | accept | AR-06-05 | CLOSED |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale |
|---|---|---|
| AR-06-01 | T-06-02 | Learner progress persists in this origin's IndexedDB by design; supersedes AR-05-04. No network write was added: the only POST is same-origin to the local dev/preview endpoint, and CSP is `connect-src 'self'`. |
| AR-06-02 | T-06-31 | Attempts, cards and logs stay local. They leave the machine only through the learner's own export download. |
| AR-06-03 | T-06-39 | The learner can edit badge rows. A badge claims nothing outside the learner's own browser. |
| AR-06-04 | T-06-42 | Opening `/session?end=1` counts a day. It is the learner's own local record, and a short session of any length counts by design (D-37). Residual: IN-A04, a revisit adds a `units` row. |
| AR-06-05 | T-06-SC (06-02..06-17) | These 16 plans installed no package. The lockfile changed only in 06-01 (1eb75c7). |
| AR-06-06 (residual) | T-06-SC (06-01) | The automated identity gate stands in for a blocking human package read, as with AR-05-07. SUS flags were release recency only. Compensating controls: exact pins, lockfile integrity, `npm audit signatures`, `npm ci`, no install scripts. |

---

## Out-of-register warnings (non-blocking)

- W-1 (IN-C03): `!scripts/lib/feedback/` in .gitignore and guard.ts:128 exempt the whole folder. A notes `.jsonl` placed there would pass the guard. Exempt `.ts` only.
- W-2 (IN-C02): `reuseExistingServer: !ci` in the walker config could let feedback specs write into the real `feedback/` folder if a server was started by hand on 4174 without `TNK_FEEDBACK_DIR`. `feedback/` stays git-ignored.
- W-3 (IN-A02): an imported `persist` setting overwrites this browser's answer; a file over 20 MB reports "not an export".
- W-4 (IN-A01): the memory-store `transaction` is not atomic (no-IndexedDB fallback only).
- W-5 (IN-C04): `feedback:import` de-duplication and missing-newline edge cases.
- Carried from Phase 5 W-7: CSP does not yet carry `wasm-unsafe-eval`, needed by the later Pyodide/DuckDB phases.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-29 | 48 | 48 | 0 | gsd-security-auditor (sonnet), ASVS L1, block_on high |

Checks run: validate-content (clean); check-bundle on dist (81 files ok) and dist-walker with `--allow-fixtures` (98 files ok); build-tokens `--check` and check-palette PASS; 17 security-relevant vitest files, 277 passed; `git diff main..HEAD` on package.json, package-lock.json, vercel.json, deploy/, .github/ and content/.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-29
