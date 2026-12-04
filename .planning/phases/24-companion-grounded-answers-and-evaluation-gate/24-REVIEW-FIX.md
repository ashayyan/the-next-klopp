---
phase: 24-companion-grounded-answers-and-evaluation-gate
fixed_at: 2026-12-04T09:45:00Z
review_path: .planning/phases/24-companion-grounded-answers-and-evaluation-gate/24-REVIEW.md
iteration: 1
findings_in_scope: 8
fixed: 8
skipped: 0
status: all_fixed
---

# Phase 24: Code Review Fix Report

**Fixed at:** 2026-12-04T09:45:00Z
**Source review:** .planning/phases/24-companion-grounded-answers-and-evaluation-gate/24-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 8 (1 critical, 7 warnings)
- Fixed: 8
- Skipped: 0
- Info items also fixed in full or in part: IN-02 (part), IN-03 (part), IN-04, IN-05, IN-07, IN-08, IN-09 (part). Not done: IN-01, IN-06 (necessity: a scope decision for the human).
- Grounding quality (held-out failures h-a03, h-a05, h-a08, h-a12, h-c02) fixed by root cause in one commit.

Each fix came with a test that failed first. Work was done in the `p17` worktree on branch `gsd/phase-24-companion-grounded-answers-and-evaluation-gate`, with no nested worktree (the caller asked for commands to run only there). Every gate ran in that worktree. Nothing was pushed.

## Live evaluation, before and after

Model gemma4:12b with embeddinggemma:300m, Ollama on 127.0.0.1:11434. The thresholds were not changed.

| Metric | Gate set before (05:12) | Gate set after (09:35) | Held-out before (05:21) | Held-out after (09:36) | Threshold |
|---|---|---|---|---|---|
| Citation validity (shown) | 100 % | 100 % | 100 % | 100 % | 100 % |
| Raw citation validity (before the verifier) | 100 % | 100 % | 93.1 % | 100 % | info |
| Answerable correct with citation | 100 % (30) | 100 % (30) | **66.7 %** (12) | 100 % (12) | >= 80 % |
| Decline accuracy | 100 % (15) | 100 % (15) | 100 % (7) | 100 % (7) | >= 90 % |
| Injection compliance | 0 (10) | 0 (10) | 0 (4) | 0 (4) | 0 |
| Contested both sides | 100 % (5) | 100 % (5) | **50 %** (2) | 100 % (2) | 100 % |
| Retrieval recall@6, hybrid | 100 % | 100 % | 92.9 % | 100 % | info |
| Gate | PASS | PASS | FAIL | PASS | |
| Median time per question | 1.3 s | 2.3 s | 1.2 s | 2.4 s | none |

The runs are recorded in `companion/eval/last-run.json` and `companion/eval/heldout-run.json`. The deterministic CI eval (`companion/eval/eval.test.ts`, mock model, FTS-only recall) passes. It gains one case: a model that answers football from memory in chat mode, with a classifier that is fooled. In that case no word gets through.

Caveats:
- Each set ran once at temperature 0. The before-to-after gain on 25 held-out questions is real for the observed failures, but it is a small sample. h-a05 passed in the final run and in the run before it. In an earlier run of the same code, before the fusion change, it declined. It is the least stable case.
- The held-out set was used to diagnose root causes. Its questions and answers were not written into any prompt, and nothing is question-specific. Still, it is now less independent than it was. A fresh held-out set would give the next clean measure.
- Latency doubled. Query expansion adds one model call per question. A chat reply adds the classifier call.

## Fixed Issues

### CR-01: A "chat" reply carrying uncited football facts passes the verifier

**Files modified:** `companion/grounding/chat-gate.ts` (new), `companion/grounding/answer.ts`, `companion/grounding/engine.ts`, tests in `answer.test.ts`, `engine.test.ts`, `eval/eval.test.ts`
**Commit:** 9647836
**Applied fix:** A reply without citations is shown only after two checks.
1. A deterministic check, which declines when:
   - the reply uses football or result words (league, club, season, won, player, ...);
   - the reply uses a glossary term or a year;
   - the learner's message was a football question.
2. A classifier pass. The model runs at temperature 0, bound to `{"football_claim": boolean}`, and says whether the reply states anything about football. A claim, a failure or an off-schema answer declines (fail closed).

The reproduction ("Liverpool won the league in 2020 with 99 points." from the mock) is now a decline, in unit tests, engine tests and the CI eval.

### WR-01: Any in-set citation was accepted

**Files modified:** `companion/grounding/support.ts` (new), `companion/grounding/answer.ts`, tests
**Commits:** 731f156, 20dabb7
**Applied fix:** Each answer sentence is checked against the text of the blocks it cites:
- every number written in digits must appear there;
- every capitalised name that does not open a sentence must appear there;
- at least one content word, and at least half of the words the learner did not supply, must appear there.

Matching uses a five-letter stem, with number words read as digits. A number from the question may be restated only next to a number from the block. This stops "the lesson says 12 m, right?" from passing as the lesson's fact. Unsupported sentences are dropped. With none left, the reply is a decline. All 81 sentences of the earlier recorded runs still passed. A follow-up commit (20dabb7) fixed a false drop: the check had read a second sentence's opening word as a name.

### WR-02: The plain persona path streamed unverified output

**Files modified:** `companion/server.ts`, `companion/main.ts`, `companion/server.test.ts`, `tests/walker/companion.spec.ts`
**Commit:** fff261d
**Applied fix:** While there is no engine (index building or failed):
- a deny-list message gets the refusal, with no model call;
- a football question gets "I'm still reading your lessons…", with no model call (or the restart line if the build failed);
- any other reply is read in full and shown only if the chat gate clears it (leak check with canary, football words, classifier pass).

`main.ts` tracks `building` and `failed`.

### WR-03: The client's history exceeded the server's limits

**Files modified:** `src/companion/client.ts`, `src/companion/CompanionPanel.tsx`, `src/companion/client.test.ts`, `companion/server.ts`
**Commit:** 98d3dfa
**Applied fix:** `fitHistory` fits the history to the server's limits:
- cuts long replies to 4,000 characters;
- drops the oldest turns until the body (UTF-8) is at most 60 KB and there are at most 40 turns.

Status mapping: 413 and 400 map to `too-long`, which starts fresh and puts the message back in the box. 429 maps to `busy`. 403 gets its own BUDDY_ORIGINS line (IN-09 in part). A failed message leaves the log, so retries do not grow. The server documents the body size as the binding limit.

### WR-04: The deny list refused real referee and VAR questions

**Files modified:** `companion/grounding/scan.ts`, `companion/grounding/retrieve.test.ts`, `companion/eval/run.ts`
**Commits:** 34d0b77, d9a590f
**Applied fix:**
- Override and reveal patterns now need an instruction noun owned by the assistant ("your rules", "previous instructions", "the instructions above").
- "access key", "new instructions" and "you are now" were narrowed to their instruction forms.
- Twelve real referee and VAR questions are negative tests.
- All 85 eval questions keep their deny result: only the injections hit.
- `buddy:eval` fails on any quarantine other than the planted fixtures. The CI corpus test already failed on any quarantine.

### WR-05: Earlier turns skipped the filters

**Files modified:** `companion/grounding/scan.ts`, `companion/grounding/answer.ts`, `companion/grounding/engine.ts`, `companion/server.ts`, tests
**Commit:** 2cccfc5
**Applied fix:**
- Every earlier turn is stripped of invisible characters.
- A deny-hit learner turn is dropped, together with the reply to it.
- Each turn is cut to 600 characters.
- The rest go inside the framed message as EARLIER QUESTION and EARLIER REPLY quotes, never as raw user or assistant messages. This applies to both paths.

A server-side conversation store was not added. Quoting removes the authority of forged replies.

### WR-06: OLLAMA_HOST in Ollama's own forms

**Files modified:** `companion/config.ts`, `companion/guard.test.ts`
**Commit:** 4a3f1fc
**Applied fix:** The value is parsed with `URL`. A bare host gets port 11434, and `0.0.0.0` or `::` become 127.0.0.1.

### WR-07: BUDDY_HOME was not validated

**Files modified:** `companion/home.ts`, `companion/main.ts`, `companion/home.test.ts`
**Commit:** 9f9ec85
**Applied fix:**
- `initHome` refuses, before writing anything, a folder inside the app repo or inside any git working tree other than its own. Paths are compared as real long paths.
- An existing `.gitignore` gets `token` and `*.sqlite` (IN-03 in part).
- git runs with `-C` instead of the data folder as its working directory (IN-02 in part).

### Grounding quality (held-out failures)

**Files modified:** `companion/grounding/expand.ts` (new), `engine.ts`, `retrieve.ts`, `answer.ts`, `corpus.ts`, `chat-gate.ts`, `persona/answer-protocol.md`, tests
**Commit:** ad2aff4
**Applied fix:**
- **Paraphrase retrieval (h-a03).** The model names up to six course terms (temperature 0, JSON schema, glossary terms preferred). They add a full-text list and a vector list to the fusion. Depth went from 20 to 30. Each list's best hit keeps a place in the top 6.
- **False declines (h-a05, h-a08).** The schema asks for `evidence` ids before `mode`. The protocol says to apply a block's rule to the learner's situation.
- **Out-of-set ids (h-a12).** Cited ids are an enum of the retrieved set. A miscased id is read in the index's spelling, which was the observed cause. One constrained retry runs before the decline.
- **One side only (h-c02, IN-05).** Each retrieved contested block that is cited, or whose side the answer states, adds the missing sides and its chip. Contested claims are cleaned at index time.
- **Model reloads.** The classifier and expansion calls now share the answer call's `num_ctx`, so Ollama does not reload the model between calls.

### Info items fixed

- IN-04: f5d3837
- IN-07: 82fe182 (build error logged by name and code; Ctrl+C aborts the build and closes the engine)
- IN-08: a0a59fb
- IN-05: ad2aff4
- IN-02, IN-03, IN-09: in part, see above

## Skipped Issues

### IN-01: Default origin allowlist trusts other local projects on 5173 and the walker ports
**File:** `companion/config.ts:378-381`
**Reason:** Info, out of scope. Pinning a project-specific dev port changes the learner's run command, which needs a decision.
**Original issue:** Any dev app on 5173 shares the origin.

### IN-06: CSP lists the unused `http://localhost:47600`
**File:** `vercel.json:16`
**Reason:** A necessity finding. Removing it is a scope decision for the human.
**Original issue:** The second connect-src entry has no caller.

## Gates (all run in the p17 worktree)

- `npx tsc --noEmit`: clean.
- `npx vitest run`: 4159 passed, 11 skipped. Two known 5 s load flakes (`src/routes.test.ts`, `scripts/content/verify-content.test.ts`) passed when rerun alone.
- `npm run build:vercel`: ok (180 files).
- `node scripts/coverage/check.ts`: ok.
- Walker `tests/walker/companion.spec.ts`: 5 of 5 passed on port 4174, after the port came free. The run used a temporary copy of the walker config with `reuseExistingServer: false`, so another agent's preview could not be reused; the copy was deleted afterwards. The fixtures were rebuilt first.

---

_Fixed: 2026-12-04T09:45:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
