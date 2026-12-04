# 0030. Local companion service: Libero runs on the learner's PC

Date: 2026-12-04

## Status

Accepted

Decided by Claude during the unattended overnight run (Phase 17, BUD-01). **For the learner to review:** the name, the port and the allowed origins below.

## Context

The course wants a study companion that talks with the learner. A local model (Ollama 0.40.12 with `gemma4:12b`) already runs on the learner's PC at `127.0.0.1:11434`. The app is a static SPA (ADR 0001) with `connect-src 'self'` in its Content Security Policy, and the learner opens it either from `localhost` or from the protected Vercel deployment (ADR 0004). A browser page cannot safely talk to Ollama directly (Ollama trusts only its own default origins and has no auth), and any local HTTP server is reachable by every website the browser visits unless it defends itself.

## Decision

- **Shape.** A `companion/` folder in the repo holds a dependency-free Node 24 service in erasable TypeScript, run with plain `node` (like `scripts/`). The learner starts it with `npm run buddy`. It binds `127.0.0.1:47600` only, a fixed port, and fails fast with one line when the port is taken. The browser never calls Ollama; the service proxies `POST /api/chat` (streamed NDJSON) and aborts the upstream request with an `AbortController` when the browser closes the connection (the Stop control, later barge-in). `BUDDY_MODEL` (default `gemma4:12b`) and `OLLAMA_HOST` (default `http://127.0.0.1:11434`) configure it. Requests send `think: false`: with hidden reasoning on, gemma4:12b showed its first word after 4 to 18 s instead of about 0.4 s (measured 2026-12-04); a model that refuses the field is asked once more without it.
- **Routes.** `GET /health` (the only route without a token; returns `{ok, name, version}` and nothing else), `POST /pair/check`, `POST /chat`. No route runs a command or reads a file the request names.
- **Security.** Strict `Origin` allowlist, never `*`: `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173`, the walker ports 4174 to 4176 on both hosts, plus any origin listed in `BUDDY_ORIGINS` (comma-separated; the learner adds the Vercel URL there). A `Host` other than `127.0.0.1:47600` or `localhost:47600` is refused (DNS rebinding). A random per-install pairing token (32 bytes, base64url) is printed once in the terminal and sent only as `Authorization: Bearer`; a `token=` query is refused; the token is never logged and is compared in constant time over SHA-256 digests. Each origin has a token bucket; bodies are capped at 64 KB, chats at 40 messages of 4,000 characters; only `user` and `assistant` roles are accepted, the persona system prompt is added by the service. One chat runs at a time: a new one aborts the old.
- **Data folder.** `%USERPROFILE%\.klopp-companion\` (override `BUDDY_HOME`), created on first run and initialised as its own git repository when git is on PATH (never pushed). It holds `token` now and `SOUL.md`, `USER.md`, `MEMORY.md`, `journal/` and `skills/` in later phases. A `.gitignore` there keeps `token` out of that history. It is never inside the app repo.
- **Browser side.** A "Libero" button in the app bar opens a lazily loaded panel (a side panel from 768 px, a bottom sheet below). The learner pastes the token once; it is stored in the Dexie `settings` table under the key `companion` (per origin, as IndexedDB is). A progress export never carries it, and an import keeps the device's own pairing. Tokens stream into the panel as they arrive; a Stop control aborts. Without the service the panel says "Your buddy lives on your PC. Start it with npm run buddy." and no lesson depends on it. Requests carry `targetAddressSpace: "loopback"` so Chrome's Local Network Access prompt can appear when the page is the https Vercel deployment; the first request follows a click.
- **CSP.** This record amends ADR 0001's `connect-src 'self'` to `connect-src 'self' http://127.0.0.1:47600 http://localhost:47600`. Nothing else widens.
- **Character (placeholder until a brand record lands).** Name **Libero**, the free player who reads the whole pitch and covers for you. Calm, curious, dry; one to three sentences; no guilt and no streak talk; quiet by default inside a lesson. The locked core prompt is `companion/persona/core.md`. Until grounding lands (Phase 24) Libero does not answer football facts from model knowledge: it says it will once its lesson index is built, and talks about study plans and how the app works.

Reversibility: reversible. Delete `companion/` and `src/companion/`, drop the two CSP hosts and the `companion` settings key; the learner's progress is untouched.

## Consequences

- Chrome and Edge only for the Vercel page: Local Network Access is Chromium-specific and Firefox and Safari were not researched. From `http://localhost` pages only CORS applies.
- The learner must add the Vercel origin to `BUDDY_ORIGINS` before the deployed app can pair; the localhost study and dev servers work out of the box.
- Any process on the PC can read the token file; the token defends against websites, not against local software, which already has the learner's rights.
- Tests and CI never need Ollama: `companion/test/mock-ollama.ts` streams canned tokens, can hang and counts aborts.
- Ollama cancellation semantics are not documented; the abort is proven against the mock and observed live, and stays an acceptance test.

## Alternatives

- **Browser calls Ollama directly** with `OLLAMA_ORIGINS`: no token, no Host check, and the learner would edit Ollama's environment. Rejected.
- **WebSocket transport**: the constructor cannot take `targetAddressSpace`; fetch with streamed NDJSON is simpler and abortable. Rejected.
- **An agent framework (Letta, OpenClaw and others)**: heavy dependencies (Postgres, Python, graph stores) or AGPL licences. Rejected; borrow designs, keep the code small.
- **A random port with discovery**: the CSP and the allowlist need a fixed port. Rejected.

Sources: companion research notes from the overnight run (kept outside the repo); Chrome Local Network Access guide, https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access ; Ollama API, https://raw.githubusercontent.com/ollama/ollama/main/docs/api.md .
