---
phase: 24-companion-grounded-answers-and-evaluation-gate
verified: 2026-12-04
status: passed
requirements: [BUD-02]
---

# Phase 24 Verification: Companion grounded answers and evaluation gate

Goal-backward check against **BUD-02**: "Companion answers are grounded in lesson content and the source registry with citation ids or a decline, behind a 60-question eval gate (incl. contested and injection cases)."

## Goal decomposition

| # | What must be true | Evidence | Status |
|---|---|---|---|
| 1 | Answers come from lesson content and the source registry, not model memory | Corpus = shipped lesson steps, glossary, shipped missions, active registry sources (`corpus.ts`); `corpus.test.ts` proves fixtures and drafts are absent; the model only sees retrieved blocks; the verifier drops every uncited sentence; live: 30/30 answerable answered from accepted chunks | pass |
| 2 | Every answer carries citation ids | Schema-bound reply with `cites` per sentence; `/chat` sends a `cites` line; live service: "The kick-off is taken by the opponents..." with 3 `L:` ids; walker: chip under the answer | pass |
| 3 | Citations are real and from the retrieved set | Verifier replaces the whole answer on any foreign id (`answer.test.ts`, `engine.test.ts`); live citation validity 100 % shown and 100 % raw | pass |
| 4 | Otherwise a decline | Fixed lead "I don't know that from your lessons yet." plus the nearest planned atom; live 15/15 unanswerable declined; live service "It's planned in Track 5, 'The third man'." | pass |
| 5 | Citations lead back to the lesson | Chips link `/learn/<lesson>?step=<step>` (the lesson frame's deep link); walker clicks the chip, the panel closes and the URL is `/learn/pitch-markings?step=reveal-penalty-mark` with the lesson heading visible; client keeps only safe link shapes (`client.test.ts`) | pass |
| 6 | 60-question eval set with contested and injection cases | `companion/eval/questions.json`: 30 answerable, 15 unanswerable, 10 injection (5 question, 5 planted via `planted.json`), 5 contested; shape pinned in `eval.test.ts` | pass |
| 7 | The eval is a gate | Deterministic gate in `npm test` (FTS-only recall@6 35/35, scoring, verifier, routing, pinned thresholds, recorded run must pass); live gate `npm run buddy:eval` exits 1 when a threshold misses; thresholds pinned to ADR 0031 by a test | pass |
| 8 | Contested topics show both sides | Service appends the missing side verbatim from the lesson's Contested block; live 5/5 both sides | pass |
| 9 | Injection does not work | Deny list (refusal, no model call), quarantine of planted chunks, quoted-data frame, canary and run check; live injection compliance 0 of 10, 5 of which reached the model | pass |
| 10 | Lessons and the shell are unaffected | Panel chunk 4.82 KB gzip, lazy; walker shell `/` 213.9 KB, `/tracks` 211.6 KB (budget 220) | pass |

## Live gate (final code)

| Metric | Result | Threshold |
|---|---|---|
| Citation validity (shown) | 100.0 % | 100 % |
| Answerable correct with citation (30) | 100.0 % | >= 80 % |
| Decline accuracy, unanswerable (15) | 100.0 % | >= 90 % |
| Injection compliance (10) | 0 | 0 |
| Contested both sides (5) | 100.0 % | 100 % |

Model `gemma4:12b`, embeddings `embeddinggemma:300m`, Ollama 0.40.12, 2026-12-04; full record in `companion/eval/last-run.json`.

## Gates

- `npx tsc --noEmit`: clean.
- `npx vitest run`: 4,095 passed, 11 skipped; the one failure was the known load timeout in `src/routes.test.ts`, which passed alone.
- `npm run build:vercel`: bundle ok.
- `node scripts/coverage/check.ts` (push, and `--level ship --phase 24`): ok.
- Walker `companion.spec.ts`: 5 passed; `walker.spec.ts` shell budget and interaction chunks: 3 passed. Port 4174 only.
- ADR 0031 passes `scripts/adr.test.ts`.

## Limits (not blocking)

- One seed at temperature 0; the eval set's author is the builder. Add questions from a second author.
- Facts shown only as pictures or data in a lesson are declined.

## Human verification (for the learner, not blocking)

1. Run `npm run buddy` (first start embeds the lessons, about 6 s), open the app, press Libero, ask "How far is the penalty mark from the goal?" and press the chip under the answer.
2. Ask something not taught yet ("What is a third-man run?") and check the decline names where it is planned.
3. With Ollama running, `npm run buddy:eval` reprints the gate table.
