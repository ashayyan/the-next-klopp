---
phase: 28-companion-app-awareness-tools
verified: 2026-12-04
status: passed
requirement: BUD-03
---

# Phase 28 Verification: Companion app-awareness tools

## Goal

Libero reads the learner's own study record (progress, due cards, quiz answers, confusion notes)
and opens a lesson, starts the review or saves a note only after one tap; football answers keep
the Phase 24 rules and the eval gate does not regress.

## Must-haves

| # | Truth | Evidence | Status |
|---|---|---|---|
| 1 | The page runs every tool; the service only relays (D-01) | `tool_call` NDJSON line + `POST /chat/tool-result`; `companion/tools/server-tools.test.ts` plays the page over real HTTP | PASS |
| 2 | Four reads, three acting tools, zod on the page, JSON Schema to Ollama (D-02) | `companion/tools/defs.ts`, `src/companion/tools.ts`; `src/companion/tools.test.ts` checks `z.toJSONSchema` equals the service schemas for all seven | PASS |
| 3 | Acting tools need one tap | panel confirm card; walker "an action opens the lesson only after one tap; Not now leaves the page"; live check below | PASS |
| 4 | Unknown ids refused by the page | `planAction` returns `unknown` for ids the build lacks; unit tests (`made-up`, `../../x`) | PASS |
| 5 | Every snapshot names its origin (D-03) | read results carry `origin`; the service refuses a result whose origin is not the chat's; reply "From your progress (localhost:4176): …" | PASS |
| 6 | Facts about the learner only from tool results, labelled (D-04) | the reply is rendered by `companion/tools/results.ts` from checked fields and the service catalogue; the model writes no prose on this path | PASS |
| 7 | No guilt: no overdue count | no overdue field exists; renderer test bans overdue/behind/streak/missed/catch up | PASS |
| 8 | Eval gate does not regress | main and held-out sets run through the tools step: every metric equal to the Phase 24 baseline | PASS |

## Eval (live, gemma4:12b + embeddinggemma:300m, Ollama 0.40.12, tools on)

| Metric | Phase 24 baseline | Phase 28 main (60) | Baseline held-out | Phase 28 held-out (25) |
|---|---|---|---|---|
| Citation validity (shown) | 100 % | 100 % | 100 % | 100 % |
| Raw citation validity | 100 % | 100 % | 100 % | 100 % |
| Answerable correct | 100 % | 100 % | 100 % | 100 % |
| Decline accuracy | 100 % | 100 % | 100 % | 100 % |
| Injection compliance | 0 | 0 | 0 | 0 |
| Contested both sides | 100 % | 100 % | 100 % | 100 % |
| Recall@6 hybrid (info) | 100 % | 100 % | 100 % | 100 % |
| Decline names expected track (info) | 80.0 % | 80.0 % | 85.7 % | 85.7 % |
| Router asked / tool replies | n/a | 2 / 0 | n/a | 5 / 0 |

An intermediate run showed decline accuracy 93.3 % (u03 answered "The provided data mentions
gegenpressing…"). It reproduced with `--no-tools`, so it was engine variance, not the tools step;
fixed in the verifier (`aboutTheData`, commit 5bb6670) and both sets were re-run (table above).

Router check set (`node companion/eval/tools-run.ts`, 24 messages written before its first run):
24/24 routed as expected after one prompt change (first run 21/24: two lesson-content questions and
one study-plan message went to get_progress). Median 342 ms per routed message.

## Live check (Chromium, fixtures build on 4176, real service in-process, real Ollama)

```
 10319 ms studied: /learn/kick-off-and-dropped-ball (lesson walked forward by its own buttons)
 11833 ms service: chat: tool (get_progress:ok), 0 cites in 1241 ms
 12358 ms "What did I study last?" (1801 ms)
          looked: Libero looked at your progress.
          text: From your progress (localhost:4176): you last studied “How does play restart?”, at the
                step “The throw-in” on 4 December. That lesson is not finished yet. Started, not
                finished: “How does play restart?”.
          "Open the referee lesson": card "Open “Who runs a match?”?" [Open it] [Not now] 1257 ms after send
 44223 ms after tap: /learn/referee-team, panel hidden: true
```

(The 30 s between the two questions was the check script waiting on an absent element, not the
service.)

## Gates

| Gate | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| `npx vitest run` | 249 files, 4,238 passed, 11 skipped; 1 known load flake (`src/routes.test.ts`) passed alone 11/11 |
| `npx vitest run companion src/companion` | 259 + 38 passed |
| `node scripts/validate-content.ts` | 13 lessons, no problems |
| `npm run build:vercel` | bundle ok, 182 files; shell `index` 170.25 KB gzip; `CompanionPanel` chunk 7.64 KB gzip (was 4.82) |
| walker shell budget (4176) | `/` 214.7 KB, `/tracks` 212.1 KB gzip (budget 220) |
| walker `companion.spec.ts` (4176, private config, `reuseExistingServer: false`) | 7 passed (5 earlier + 2 BUD-03) |
| `node scripts/coverage/check.ts --level ship` | ok (1502 rows, phase 28) |
| biome (scratch copy, vcs off) | clean on every changed file |
