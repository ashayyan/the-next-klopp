---
phase: 17-companion-text-chat-shell-and-pairing
verified: 2026-12-04
status: passed
requirements: [BUD-01]
---

# Phase 17 Verification: Companion text chat shell and pairing

Goal-backward check against **BUD-01**: "Local companion service with streamed text chat from a local model, token pairing and an offline state."

## Goal decomposition

| # | What must be true | Evidence | Status |
|---|---|---|---|
| 1 | A local service exists and the learner starts it with one command | `npm run buddy` = `node companion/main.ts`; live run printed "Libero is listening on http://127.0.0.1:47600" | pass |
| 2 | It is local only | `listenLoopback` binds 127.0.0.1; `server.test.ts` "binds to 127.0.0.1 only"; Host check refuses `rebind.evil.example:47600` (live 403) | pass |
| 3 | Text chat comes from a local model | `/chat` proxies Ollama `/api/chat` with `gemma4:12b`; live reply "I am Libero, your study companion in The Next Klopp..." | pass |
| 4 | Chat is streamed | NDJSON token lines; live first token at 440 ms, done at 695 ms; real browser rendered 13 growing steps (383 to 732 ms); `server.test.ts` streams MOCK_TOKENS in order | pass |
| 5 | The learner can stop a reply | Stop aborts the fetch; client disconnect aborts upstream (`server.test.ts` abort count +1; live log "chat: stopped after 5 pieces"; walker "Stop ends a reply") | pass |
| 6 | Token pairing | 32-byte token in the data folder, printed once; `/pair/check` and `/chat` need the bearer (live 401 for a wrong token, 200 for the right one); constant-time compare; token never in URL (400) or logs (test); pasted once and stored in Dexie settings `companion`; walker shows wrong-format and wrong-token lines and that pairing survives a reload | pass |
| 7 | Only the app's origins can use it | Origin allowlist (5173, 4173, 4174-4176 on both loopback names, plus `BUDDY_ORIGINS`), never `*`; live 403 for `https://evil.example`; CSP connect-src adds exactly the two loopback hosts on 47600 (deploy-config test) | pass |
| 8 | An offline state | Panel shows "Your buddy lives on your PC. Start it with npm run buddy..." and "Lessons never need Libero"; walker offline case with `connectionrefused`, axe clean, page still works, focus returns to the button | pass |
| 9 | Lessons do not depend on it and the shell stays within budget | Panel and client load only on press (`CompanionPanel` own chunk 4.36 KB gzip); walker shell `/` 213.9 KB, `/tracks` 211.6 KB (budget 220); no lesson imports `src/companion` | pass |
| 10 | Tests and CI never need Ollama | `companion/test/mock-ollama.ts`; all unit, integration and walker cases use it | pass |
| 11 | The token never leaves the device in a file | export strips `companion`; import ignores one in a file and keeps the device's own (`pairing.test.ts`) | pass |

## Gates

- `npx tsc --noEmit`: clean.
- `npx vitest run`: 235 files, 4,016 passed, 11 skipped.
- `npm run build:vercel`: bundle ok.
- `node scripts/coverage/check.ts` (push and `--level ship`, phase 17): ok; `roadmap.ts --check` current.
- Walker: `companion`, `watch-gym-list`, `skip-link`, `accessibility`, `home`, `feedback` 57 passed; `walker.spec.ts` shell budget and CSP cases 3 passed. Ports 4174 only.
- ADR 0030 passes `scripts/adr.test.ts`.

## Human verification (for the learner, not blocking)

1. Run `npm run buddy`, copy the pairing code, open the app on `localhost:4173` or `5173`, press the Libero button, paste the code, ask something.
2. For the Vercel site: add its origin to `BUDDY_ORIGINS`, restart Libero, open the site in Chrome, press the Libero button and allow the "apps on this device" prompt.
3. Read ADR 0030 and change the name, port or allowed origins if wanted.

## Gaps

None against BUD-01. Follow-ups listed in 17-01-SUMMARY.md (Vercel LNA untested, cold-load waiting line, gallery icon baseline, shell headroom).
