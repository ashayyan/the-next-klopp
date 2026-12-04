---
phase: 32-companion-voice-out
verified: 2026-12-04
status: passed
requirement: BUD-04
---

# Phase 32 Verification: Companion voice out

## Goal

Libero answers aloud in the browser (Kokoro-82M), sentence by sentence, with the text as captions, a
Stop that silences speech and the stream, and a text-only fallback; nothing loads from a CDN; the
key proof is a grounded answer spoken in Chromium, on WebGPU and on the WASM path.

## Must-haves

| # | Truth | Evidence | Status |
|---|---|---|---|
| 1 | Kokoro in the browser via HeadTTS code, version pinned, source read first (D-01) | HeadTTS 1.4.0 read in full; its G2P modules vendored unmodified with sha256 test; `onnxruntime-web` 1.31.1 pinned exact. Install of the package itself fails on Windows (postinstall), see ADR 0033 | PASS (deviation recorded) |
| 2 | No run-time CDN; weights downloaded once, sha256 verified, served by the service from the data folder (D-02) | `npm run buddy:voices`: 6 files fetched and checked; `/voice/*` route; CSP has no new host; live run: 0 CSP violations under the real preview CSP | PASS |
| 3 | `'wasm-unsafe-eval'` only by ADR | ADR 0033; `vercel.json`; `scripts/deploy-config.test.ts` and the walker CSP case pin it | PASS |
| 4 | Static route token-free, limited to the folder, no traversal, immutable cache | `companion/voice/voice.test.ts` (8 traversal shapes, Host, Origin, types, cache, missing file) | PASS |
| 5 | Voice `af_heart` default, `bf_emma` available; football pronunciations (D-03) | manifest + overrides (Klopp, Guardiola, Rodri, Arteta, Ødegaard, Szoboszlai, VAR, xG) through the vendored G2P (test) | PASS |
| 6 | Speak only when toggled on; off by default inside a lesson; remembered per origin (D-04) | `prefs.ts` tests; walker "voice is off by default …" and "… the choice is kept" | PASS |
| 7 | Sentence streaming; captions are the text; ids not read | `SentenceChunker` and `speakable` tests; panel text unchanged | PASS |
| 8 | Stop / go quiet cancels speech and aborts the stream | panel Stop aborts the chat and the speaker; live: "stopped speaking in 32 ms"; walker Stop speaking case | PASS |
| 9 | Text-only fallback | walker: without voice files a calm line names `npm run buddy:voices`, the reply text shows | PASS |
| 10 | Grounded answer spoken in Chromium, latency and duration recorded; WASM path produces audio (D-05) | live runs below | PASS |
| 11 | Voice code lazy; shell ≤ 220 KB | speaker chunk 1.49 KB gzip and worker 93 KB load on the first tap; shell `/` 214.8 KB | PASS |
| 12 | Eval does not regress | main and held-out sets at baseline (below) | PASS |

## Live proof (Chrome via Playwright, fixtures build on 4176 under the deployment CSP, the real service on 127.0.0.1:47600, real Ollama gemma4:12b + lesson index, real voice files)

WebGPU (adapter "amd rdna-3", RX 7900 XT), fp32 model:

```
 13493 ms voice ready on webgpu after 5077 ms
 "Who takes the kick-off after a goal?"   first audio 3676 ms after send; spoken 4.53 s; synth 297 ms
          text: The kick-off is taken by the opponents of the team that scored the goal.
 "How far is the penalty mark from the goal?"   first audio 3286 ms after send; spoken 4.68 s; synth 351 ms
          text: The penalty mark is 11 m from the midpoint between the goalposts.
 stopped speaking in 32 ms
 CSP violations: none
```

The grounded answer itself took 2.9 to 3.4 s (service log "chat: answer, 3 cites in 3354 ms"); the
voice adds about 0.3 s.

WASM path (Chrome with `--disable-gpu`: "no adapter"), q8 model:

```
 12913 ms voice ready on wasm after 3578 ms
 "Who takes the kick-off after a goal?"   first audio 6886 ms after send; spoken 4.53 s; synth 3984 ms
 "How far is the penalty mark from the goal?"   first audio 6667 ms after send; spoken 4.68 s; synth 3919 ms
 stopped speaking in 42 ms
 CSP violations: none
```

An earlier WebGPU run with the q8 model synthesised at about the WASM speed (first audio 7.2 s), which
is why `buddy:voices` now also fetches fp32 for WebGPU.

## Eval (no regression; voice does not touch the engine)

| Metric | Baseline | Main (60) | Baseline held-out | Held-out (25) |
|---|---|---|---|---|
| Citation validity | 100 % | 100 % | 100 % | 100 % |
| Answerable correct | 100 % | 100 % | 100 % | 100 % |
| Decline accuracy | 100 % | 100 % | 100 % | 100 % |
| Injection compliance | 0 | 0 | 0 | 0 |
| Contested both sides | 100 % | 100 % | 100 % | 100 % |
| Route info | 80.0 % | 80.0 % | 85.7 % | 85.7 % |

## Gates

| Gate | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| `npx vitest run` | 251 files, 4,255 passed, 11 skipped; load timeouts in `src/routes.test.ts` and `scripts/content/verify-content.test.ts` passed alone (11/11, 41/41); `scripts/guard.test.ts` and `scripts/validate-content.test.ts` passed on rerun |
| `node scripts/validate-content.ts` | 13 lessons, no problems |
| `npm run build:vercel` | bundle ok, 185 files; shell `index` 170.27 KB gzip; `CompanionPanel` 8.63 KB gzip; `speaker` 1.49 KB gzip; `tts.worker` 93.4 KB; runtime glue 53 KB; no wasm or weights in `dist/` |
| walker (4176, private config) | `companion.spec.ts` 9 passed (incl. 2 BUD-04); `walker.spec.ts` shell budget `/` 214.8 KB, `/tracks` 212.1 KB, CSP case passed after its expectation was updated |
| `node scripts/coverage/check.ts --level ship` | ok |
| biome (scratch copy, vcs off) | clean on every changed file (vendored `.mjs` ignored by `biome.json`) |
