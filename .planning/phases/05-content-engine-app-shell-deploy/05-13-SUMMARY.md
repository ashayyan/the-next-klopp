---
phase: 05-content-engine-app-shell-deploy
plan: "13"
subsystem: content-validator
tags: [shippable-gate, verification-record, content-hash, excerpt-length, whats-new, verifier-helper, qa-01, qa-04, cont-02]
status: complete

requires:
  - phase: 05-content-engine-app-shell-deploy
    provides: "05-02 verificationSchema and whatsNewSchema; 05-03 rule contract and generic fixture test; 05-08 extractClaims and resolveSource; Phase 2 excerptSha256"
provides:
  - "scripts/lib/content/hash.ts: canonicalJson and contentSha256 (tnk-lesson-v1 tag, LF MDX, spec without status and shippedAt)"
  - "rule shippable: missing or broken record, self-verification, stale hash, unsupported claim, unverified and stale claim ids, Opus for Rule or Stat, registry excerpt hash, empty roles or competencies"
  - "rule excerpt-length: excerpts of at most 25 words, verbatim only when the registry licence allows derivatives"
  - "rule whats-new: a shipped lesson must be listed in content/whats-new.json; a listed id must be a lesson"
  - "RuleContext.verification (per lesson folder) and RuleContext.whatsNew, loaded by loadContext; loadVerification, loadVerifications, loadWhatsNew"
  - "npm run content:verify (scripts/content/verify-lesson.ts): --worksheet and --record"
  - "nine new invalid fixtures (shippable--missing, --self-verified, --stale, --unsupported, --claims, --model, --roles, excerpt-length, whats-new--entry)"
affects: [05-14, 05-16, 05-18, 05-19, 06, 07, 08]

actuals:
  tokens: 24000
  tasks: 2
  commits: 2
plan_head_before: a522c92c52501f8b5de6d7873d2af1f72d47e849
plan_head_after: 840eb505b17d273683870d6ae976e860690e0223

tech-stack:
  added: []
  patterns:
    - "Per-lesson side files (verification.json) live in RuleContext as a Map keyed by lesson folder; rules stay pure"
    - "A feed-wide check inside a per-lesson rule runs only for ctx.lessons[0], so a bad feed id is reported once"
    - "The generic fixture test reads a folder's own verification.json and whats-new.json; without one the feed is empty, so later real feed entries cannot break unrelated fixtures"
    - "The validator and the helper share one excerpt check (excerptProblems) and one author check (sameActor)"

key-files:
  created:
    - scripts/lib/content/hash.ts
    - scripts/lib/content/hash.test.ts
    - scripts/lib/content/rules/shippable.ts
    - scripts/lib/content/rules/shippable.test.ts
    - scripts/lib/content/rules/whats-new.ts
    - scripts/content/verify-lesson.ts
    - scripts/content/verify-lesson.test.ts
    - content/_fixtures/invalid/shippable--missing/
    - content/_fixtures/invalid/shippable--self-verified/
    - content/_fixtures/invalid/shippable--stale/
    - content/_fixtures/invalid/shippable--unsupported/
    - content/_fixtures/invalid/shippable--claims/
    - content/_fixtures/invalid/shippable--model/
    - content/_fixtures/invalid/shippable--roles/
    - content/_fixtures/invalid/excerpt-length/
    - content/_fixtures/invalid/whats-new--entry/
    - content/_fixtures/invalid/template-unbuilt/verification.json
    - content/_fixtures/invalid/data-ref--local-only/verification.json
  modified:
    - scripts/lib/content/context.ts
    - scripts/lib/content/rules/index.ts
    - scripts/lib/content/rules.test.ts
    - package.json

key-decisions:
  - "contentSha256 = sha256(\"tnk-lesson-v1\\n\" + LF MDX + \"\\n\\0\\n\" + canonicalJson(spec minus status, shippedAt)), hashed over the schema-parsed spec, so JSON formatting never stales a record"
  - "Verifier equals author is compared trimmed and case-insensitive, against both the spec author and the record's author field"
  - "excerpt-length runs on any lesson that has a record, not only shippable ones: the copyright limit applies whatever the status"
  - "A verbatim excerpt is detected as excerptSha256(excerpt) == the record's excerptSha256; it is allowed only when the registry licence derivative value is yes or conditional"
  - "The helper refuses more than the plan's two cases (also non-Opus for rules or stats, long or forbidden verbatim excerpts, unknown source, excerptId hash mismatch) so a refused record never reaches the validator"

requirements-completed: [QA-01, QA-04, CONT-02]

coverage:
  - deliverable: "contentSha256 and canonicalJson"
    human_judgment: false
    verification:
      - { kind: unit, ref: "scripts/lib/content/hash.test.ts", status: pass }
  - deliverable: "shippable gate with every failure case"
    human_judgment: false
    verification:
      - { kind: fixture, ref: "scripts/lib/content/rules.test.ts#invalid fixtures (shippable--*)", status: pass }
      - { kind: unit, ref: "scripts/lib/content/rules/shippable.test.ts#shippable gate", status: pass }
  - deliverable: "excerpt-length and whats-new rules"
    human_judgment: false
    verification:
      - { kind: fixture, ref: "scripts/lib/content/rules.test.ts#excerpt-length, whats-new--entry", status: pass }
      - { kind: unit, ref: "scripts/lib/content/rules/shippable.test.ts#excerpt-length, whats-new", status: pass }
  - deliverable: "npm run content:verify worksheet and record"
    human_judgment: false
    verification:
      - { kind: cli, ref: "scripts/content/verify-lesson.test.ts", status: pass }
      - { kind: command, ref: "npm run content:verify -- --worksheet fx-a-goal-in-ten-actions", status: pass }

duration: "about 30 min of work (the plan started 2026-11-28T19:21Z; the first session ended before any commit and was resumed)"
completed: 2026-11-28
---

# Phase 5 Plan 13: Shippable Gate and Verifier Helper Summary

**The validator now refuses a shippable or shipped lesson unless another agent has verified it. That needs a fresh record (contentSha256 over the MDX and the spec without status), a claim set equal to extractClaims, Opus for rules and stats, registry-linked excerpt hashes and role tags. `npm run content:verify` writes that record from fetched passages and never stores the passage text.**

## Performance

- Started: 2026-11-28T19:21:47Z (first session; it ended with no commit, then the work resumed at HEAD a522c92)
- Completed: 2026-11-28T20:51Z
- Work time: about 30 minutes
- Tasks: 2 of 2
- Files: 49 changed (2,509 insertions)

## Accomplishments

- `hash.ts`: `canonicalJson` (keys sorted at every depth, no whitespace) and `contentSha256`. Changing the status or shippedAt keeps the hash. One MDX word, a step id or a role changes it. CRLF and LF hash the same.
- Rule `shippable` covers all nine UI-SPEC/plan messages. It also adds one message for a broken record, where verification.json breaks the schema. Every failing case is reported, not only the first.
- Rule `excerpt-length` checks every lesson that has a record. An excerpt over 25 words fails. A word-for-word quote fails unless the registry licence derivative value is `yes` or `conditional`.
- Rule `whats-new` fails a shipped lesson that no entry lists. It also fails a feed entry that lists an id which is not a lesson, reported once. A feed that breaks its schema fails too.
- `scripts/content/verify-lesson.ts` (`npm run content:verify`):
  - `--worksheet <id>` writes `test-results/verify/<id>.worksheet.json`. It lists each claim's id, component, step, text and sources, each source's registry url, licence and excerpt ids, plus the hash, whether Opus is needed and a verdicts template.
  - `--record <id> --verdicts <file> --verifier <id> --model <model>` writes `verification.json`. It hashes each passage with `excerptSha256` and stores no passage field.
  - Exit codes: 0 ok, 1 refused, 2 bad arguments.
- Nine new fixture folders, each printing exactly its expected lines. `template-unbuilt` and `data-ref--local-only` gained valid records, so each still prints one line.

## Task Commits

1. **Task 1 (tracer): contentSha256 and the shippable gate:** `07850ea`. Tracer gate: verify re-run passed (vitest scripts/lib/content, validate-content, tsc).
2. **Task 2: verifier helper, excerpt-length and What's new:** `840eb50`

## Verification

- `npx vitest run scripts/content scripts/lib/content`: 185 passed
- `node scripts/validate-content.ts`: 2 lessons checked, no problems
- `npx tsc --noEmit`: exit 0
- `npx biome ci .`: exit 0 (1 info, pre-existing in src/ui/Dialog.tsx)
- Full `npx vitest run`: 99 files, 1,799 passed, 11 skipped
- Acceptance: 7 `shippable--*` folders; `tnk-lesson-v1` appears once in hash.ts; `"content:verify"` appears once in package.json; `whats-new--entry/expected.txt` exists

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `data-ref--local-only` fixture needed a record**
- **Found during:** Task 1
- **Issue:** The fixture has status `shippable`. 05-08 predicted that the new gate would add a second line, from another rule, and the generic test does not allow that.
- **Fix:** Gave it a valid verification.json, as the plan did for `template-unbuilt`.
- **Files:** content/_fixtures/invalid/data-ref--local-only/verification.json
- **Commit:** 07850ea

**2. [Rule 2 - Missing critical] Broken-record and broken-feed messages**
- **Found during:** Task 1 and Task 2
- **Issue:** The message list did not cover a verification.json or whats-new.json that breaks its schema. Without a message, the lesson would pass silently or fail as "missing".
- **Fix:** Added two messages. The record one is "…marked {status} but its verification.json is not a valid record. Run the verifier sub-agent, then validate again." The feed one is "content/whats-new.json breaks the What’s new schema …".
- **Commits:** 07850ea, 840eb50

**3. [Rule 2 - Missing critical] Helper refuses every case the gate would fail**
- **Issue:** The plan required only two refusals: verifier equals author, and a different claim set. The other gate failures would make the helper write a record that the validator then rejects.
- **Fix:** The helper also refuses four more cases: a non-Opus model for rule or stat claims, an excerpt over 25 words or a forbidden verbatim quote, an unknown source, and an excerptId whose hash differs.
- **Commit:** 840eb50

**4. [Scope] Extra unit test file `scripts/lib/content/rules/shippable.test.ts`**
- Covers the excerpt-mismatch case, the status flip, drafts, a broken record, reporting several failures together, and the excerpt-length and whats-new rules in memory. The plan's `files_modified` did not list it.

**5. [Shape] `RuleContext.verification` values are `VerificationFile | null`, not `VerificationRecord | null`**
- The value carries `{ file, text, record }`, so issues can point at the claim's line in verification.json and a broken file is told apart from a missing one.

**Total deviations:** 3 auto-fixed (1 blocking, 2 missing-critical), plus 2 scope or shape notes. **Impact:** the gate is stricter than the plan, and the hash recipe matches the plan exactly.

## Issues Encountered

- In the first full-suite run, `scripts/guard.test.ts` (7.7 s) and `src/routes.test.ts` (6.5 s) hit the 5 s default timeout under parallel load. Both pass in isolation and in the second full run. This flakiness was already there and has nothing to do with this plan, so it was not fixed.

## Next Phase Readiness

- 05-18 (the verifier run) can use `npm run content:verify -- --worksheet <id>`, fetch the sources, write verdicts under `test-results/`, then run `--record` with a verifier id other than the author and an Opus model for rule or stat lessons.
- Lessons that flip to `shipped` need a What's new entry in the same change.

## Self-Check: PASSED

- All created files listed above exist on disk.
- Commits 07850ea and 840eb50 are ancestors of HEAD.
