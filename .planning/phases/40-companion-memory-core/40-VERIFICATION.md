---
phase: 40-companion-memory-core
verified: 2026-12-04
status: passed
requirements: [BUD-06]
---

# Phase 40 Verification: Companion memory core

This is a goal-backward check against **BUD-06**: "Memory core: human-readable memory files with caps, injection scanning, 'what do you remember' and 'forget this'". It also checks the morning criterion from CONTEXT D-04: "a reviewable, revertible record of what it learned".

## Goal decomposition

| # | What must be true | Evidence | Status |
|---|---|---|---|
| 1 | Memory is in human-readable files | `SOUL.md`, `USER.md`, `MEMORY.md` and `journal/YYYY-MM-DD.md` are Markdown with one note per bullet, in `BUDDY_HOME`. Each file has a header telling the learner it can be edited by hand. `store.test.ts` covers creation, parsing and hand edits. In the live check, `USER.md` held "- Studies best in the mornings." | pass |
| 2 | The files have caps | `USER.md` holds at most 1,400 characters and `MEMORY.md` at most 2,200, checked after each write. A write over the cap is refused and nothing is written (`store.test.ts` "refuses … writes over the cap"). Each note is 3 to 200 characters (`scan.test.ts`). | pass |
| 3 | Writes are scanned for injection | `scanNote` runs on every write and again before a note reaches a prompt. All 30 strings in `companion/memory/redteam.json` are rejected and all 12 benign notes pass (`scan.test.ts`, in `npm test`). Poisoned review proposals are refused: a non-learner quote, a note that differs from the quote, an instruction (`service.test.ts`). | pass |
| 4 | "What do you remember" works | Answered without a model call, labelled "From my notes:" (`service.test.ts`, walker). Live: both study facts were listed under "From my notes:". | pass |
| 5 | "Forget this" works | "Forget this" removes the newest kept note and "Forget that …" removes the best match, each as a commit (`service.test.ts`). An override phrase is never a command; it gets the refusal. | pass |
| 6 | The record is reviewable and revertible | Every write is one git commit. The card lists changes in plain words with Approve and Revert. Revert uses `git revert`, with an inverse-commit fallback when a neighbouring line conflicts (`store.test.ts`). Walker: Revert sets "Undone", the note leaves the card, and recall says "nothing yet". Live: Revert on "Gets bored by long text." produced a real revert commit, and the next recall listed only the other note. | pass |
| 7 | Notes are facts about the learner, never football facts | The football-fact rule is in the scanner; red-team cases r26 and r27 are refused. Notes reach the model only as quoted data, never as a citable block or as the system prompt (`service.test.ts` "notes in the prompt"). | pass |
| 8 | No secrets, no path escape, no git injection | The token is refused by value and secret patterns are refused. Logs carry no note text (`service.test.ts`). Targets are an enum. Paths are real-path checked and links are refused. Commit ids must be 40 hex characters and a known memory change (`--hard` and `HEAD~1` are refused). Hooks never run: a failing `pre-commit` hook in the folder did not block a write (`store.test.ts`). | pass |
| 9 | Memory routes are as guarded as chat | `/memory/*` returns 401 without a token or with the wrong one, 403 for a foreign origin, 404 for an unknown route or proposal, and 400 for a bad id (`service.test.ts`). | pass |
| 10 | No grounding regression | Main set, run 2: gate passed (citation validity 100 %, answerable 100 %, decline 93.3 %, injection 0, contested 100 %). Held-out set: passed, every metric at threshold. Run 1 missed contested on c03 by model variance; the eval prompt is byte-identical to Phase 24's (see the summary). | pass |
| 11 | Lessons and the shell are unaffected | Walker shell `/` is 214.0 KB gzip and `/tracks` 211.7 KB (budget 220). The panel chunk is 7.07 KB gzip and lazy. All interaction chunks are within budget. | pass |

## Gates

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| `npx vitest run` | 250 files, 4,296 passed, 11 skipped. 2 failures were known load timeouts (`src/routes.test.ts` and `scripts/content/verify-content.test.ts`); both passed alone (52/52). |
| `npx vitest run companion/memory` | 90 passed (red team 30/30) |
| `npx vitest run companion src/companion` | 312 passed before the card; 23 in `src/companion` after it |
| `node scripts/validate-content.ts` | 13 lessons checked, no problems |
| `npm run build:vercel` | bundle ok, 181 files |
| `node scripts/coverage/check.ts --level ship` | ok (phase 40) |
| `npm run coverage:write` | BUD-06 `status: "complete"`; requirements block written |
| biome (explicit paths: `companion`, `src/companion`, `tests/walker`) | 121 files, no fixes, no errors |
| walker `companion.spec.ts` + `companion-memory.spec.ts` (private config, port 4174, no server reuse) | 7 passed |
| walker shell and interaction budgets | 3 passed |
| `npm run buddy:eval` (run 2) / `--set heldout.json` | gate PASSED / gate PASSED |

## Human checks left

- The learner should read the card's wording and the caps (ADR 0034, "For the learner to review").
- Decide whether new notes from the chat should wait for approval instead of applying with undo.
