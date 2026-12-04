---
phase: 09-coverage-ledger-and-gate
audited: 2026-12-04
asvs_level: 1
threats_total: 3
threats_closed: 3
threats_open: 0
status: secured
---

# Phase 9 Security: Coverage ledger and gate

Source: `<threat_model>` in 09-01-PLAN.md. Mitigations were checked against the merged tree on 2026-12-04.

## Threat verification

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence |
|-----------|----------|-----------|----------|-------------|--------|----------|
| T-09-01 | Information disclosure | Ledger in a public repo | high | mitigate | CLOSED | Rows are paraphrases of 25 words or fewer. Search of `docs/coverage` and ADRs 0027-0029 for the learner's name, local disk paths, user-profile path fragments and the GitHub account name returned 0 hits. The only ADHD mentions are a research topic phrase in `requirements.json` and a cited-source id in `atoms.json`; neither identifies the learner (PROJECT.md already states the project's audience). The full brief stays untracked: `git check-ignore` matches `NEW_PROJECT_INPUT.md` and `THE_NEXT_KLOPP_MASTER_PROMPT*.md`, and `git ls-files` lists neither. The ledger stores only the brief's sha256. The `guard` job (gitleaks and file guard) is unchanged. |
| T-09-02 | Tampering | Gate bypass | medium | mitigate | CLOSED (one follow-up) | `.husky/pre-push` is documented as skippable with `--no-verify`. The non-bypassable copy is the CI `coverage` job (`--level ship` on pull requests to `main`, then `roadmap.ts --check`), with `fetch-depth: 0` so the base ref exists. The brief hash check is local only by design (the brief is not in CI). Follow-up: the `coverage` job is not yet in the required status checks of `main` (current list: lint, typecheck, test, build, guards, windows-smoke); add it after this phase merges, because a required check must already exist on `main`. Until then the job reports but does not block. Tracked in the 09-01 summary. |
| T-09-03 | Denial of service | Gate blocks per-wave pushes | medium | mitigate | CLOSED | Push level checks structure, lost rows, regressions and current files only. The test "only notes unshipped rows of the current phase" proves push level does not fail on unshipped rows; only `--level ship` (pull requests to `main`) does. Today the ship check passes for phase 9 (`coverage: ok`). |

## Unregistered flags

None. This phase adds no network endpoints, auth paths, file access at trust boundaries, or schema changes in the app. The scripts read local JSON and run `git` for the base ref. No secrets were added.

## Accepted risks

None recorded.

## Result

3 of 3 threats closed, 0 open. Status: **secured**. One operational follow-up (make `coverage` a required check after merge).
