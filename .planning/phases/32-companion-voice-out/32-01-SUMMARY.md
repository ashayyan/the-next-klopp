---
phase: 32-companion-voice-out
plan: "01"
status: complete
completed: 2026-12-04
requirements: [BUD-04]
subsystem: companion
tags: [companion, tts, kokoro, onnxruntime-web, webgpu, wasm, csp]
requires:
  - "28-01: app-awareness tools (stacked branch)"
  - "24-01: grounded answers"
  - "17-01: companion service and panel"
provides:
  - "npm run buddy:voices: pinned, hash-checked Kokoro files in <BUDDY_HOME>/voices/"
  - "GET /voice/<name> and /voice/index.json on the companion service"
  - "src/companion/voice/: worker, speaker, sentence chunker, prefs, vendored HeadTTS G2P"
  - "Voice toggle, Stop speaking and the voice fallback line in the panel"
  - "?tnk-voice=stub walker hook (fixtures build only)"
affects:
  - "vercel.json CSP (script-src 'wasm-unsafe-eval'), scripts/deploy-config.test.ts, tests/walker/walker.spec.ts"
  - "companion/server.ts, companion/main.ts, companion/home.ts (voices/ ignored)"
  - "src/companion/CompanionPanel.tsx, src/companion/client.ts, src/progress/walker-hooks.ts, biome.json"
tech-stack:
  added:
    - "onnxruntime-web 1.31.1 (exact)"
    - "HeadTTS 1.4.0 G2P modules (vendored, MIT)"
    - "Kokoro-82M v1.0 timestamped ONNX (Apache-2.0, downloaded at run time, not in the repo)"
  patterns:
    - "weights and the runtime wasm served from the local service; worker and glue same-origin in the build"
    - "sentence streaming from the chat tokens into a TTS worker; ordered AudioContext playback"
key-files:
  created:
    - companion/voice/manifest.ts
    - companion/voice/fetch.ts
    - companion/voice/route.ts
    - companion/voice/main.ts
    - companion/voice/voice.test.ts
    - src/companion/voice/tts.worker.ts
    - src/companion/voice/speaker.ts
    - src/companion/voice/sentences.ts
    - src/companion/voice/kokoro.ts
    - src/companion/voice/prefs.ts
    - src/companion/voice/voice.test.ts
    - src/companion/voice/headtts/ (language.mjs, language-en-us.mjs, utils.mjs, LICENSE, SOURCE.md, *.d.mts)
    - docs/decisions/0033-companion-voice.md
  modified:
    - companion/server.ts
    - companion/main.ts
    - companion/home.ts
    - src/companion/CompanionPanel.tsx
    - src/companion/client.ts
    - src/progress/walker-hooks.ts
    - tests/walker/companion.spec.ts
    - tests/walker/walker.spec.ts
    - vercel.json
    - scripts/deploy-config.test.ts
    - biome.json
    - package.json
    - package-lock.json
    - docs/coverage/requirements.json
decisions:
  - "HeadTTS is vendored (3 G2P modules) instead of installed: its postinstall fails on Windows cmd and it pulls 291 MB of Node-only packages"
  - "Inference with onnxruntime-web's extern-wasm build; the 28.7 MB wasm and all weights come from 127.0.0.1:47600/voice/"
  - "fp32 model on WebGPU (0.3 s for 4.5 s of speech), q8 on WASM (about real time); buddy:voices fetches both, --small skips fp32"
  - "CSP: script-src gains 'wasm-unsafe-eval' only (ADR 0033); no host added"
  - "Voice off by default, remembered per origin in localStorage, off for a visit that opens in a lesson"
duration: "about 1 h 30 min wall clock (13:20 to 14:50 local, incl. downloads)"
actuals:
  tokens: 52000
  tasks: 5
  commits: 6
plan_head_before: c7bff2eed0cb9c36a04de80c4572843992ca64b7
plan_head_after: 603480d
---

# Phase 32 Plan 01: Companion voice out Summary

Libero now speaks: with the Voice toggle on, each sentence of a reply is synthesised by Kokoro-82M in
a browser worker (WebGPU with the fp32 model, WASM with q8 as the fallback) and played in order while
the text stays on screen as the caption. A grounded answer is heard 3.3 to 3.7 s after sending on
this PC's RX 7900 XT, about 0.3 s after its text arrives; on the WASM path 6.7 to 6.9 s. All weights
and the 28.7 MB runtime wasm come from the local companion service; the only CSP change is
`'wasm-unsafe-eval'`.

## What was built

- **Voice files** (`companion/voice/`): `npm run buddy:voices` downloads Kokoro-82M (fp32 326 MB and
  q8 92 MB, Hugging Face revision `dd4401a…`), `tokenizer.json`, voices `af_heart` and `bf_emma`, and
  the en-us dictionary (from the HeadTTS npm tarball, sha512) into `<BUDDY_HOME>/voices/`, each
  streamed to `.part` and checked against its pinned sha256 before it is kept; `voices/` is in the data
  folder's `.gitignore` (verified: `git status` there shows no weights). `GET /voice/<name>` serves
  manifest names only (no token, Host and Origin checks, immutable cache, `application/wasm` for the
  runtime from `node_modules/onnxruntime-web/dist`); `/voice/index.json` reports readiness.
- **Worker** (`tts.worker.ts`): onnxruntime-web 1.31.1 extern-wasm build (the default bundle would
  copy 28 MB into `dist/`), glue via `?url`, one thread; HeadTTS G2P plus football overrides; WebGPU
  session (LSTM nodes on CPU, warm-up run) then WASM; Kokoro ids, style row, speed; silences inserted.
- **Speaker** (`speaker.ts`, lazy): AudioContext opened inside the tap; ordered playback; `stop()`
  drops queued sentences and silences at once; performance marks `libero-first-audio`,
  `libero-reply-audio`, `libero-synth`.
- **Panel**: Voice toggle (aria-pressed, `data-voice-state`, `data-voice-device`), "Stop speaking",
  Stop also silences, closing the panel silences, a new message silences the old one (barge-in seam),
  calm fallback lines ("run npm run buddy:voices", "couldn't start in this browser").
- **CSP** (ADR 0033): `script-src 'self' 'wasm-unsafe-eval' <theme hash>`.

## Results

| Check | Result |
|---|---|
| Live, WebGPU (fp32) | voice ready 5.1 s; first audio 3,676 ms and 3,286 ms after send; spoken 4.53 s and 4.68 s; synth 297 / 351 ms; Stop 32 ms; 0 CSP violations |
| Live, WASM (`--disable-gpu`, q8) | voice ready 3.6 s; first audio 6,886 / 6,667 ms; spoken 4.53 / 4.68 s; synth 3,984 / 3,919 ms; Stop 42 ms; 0 CSP violations |
| `buddy:eval` main | 100 / 100 / 100 / 100 %, injection 0, contested 100 %, route info 80.0 % (baseline) |
| `buddy:eval --set heldout.json` | 100 / 100 / 100 / 100 %, injection 0, contested 100 %, route info 85.7 % (baseline) |
| Walker | `companion.spec.ts` 9 passed; shell `/` 214.8 KB, `/tracks` 212.1 KB; CSP case passed |
| Build | shell 170.27 KB gzip; panel 8.63 KB; speaker 1.49 KB; worker 93 KB; no file over 5 MB |
| Unit | voice 19 (service 8 + page 11); full run green apart from known load timeouts that pass alone |

Details: 32-VERIFICATION.md.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] q8 on WebGPU was as slow as WASM**
- Found during: Task 5 live run (first audio 7.2 s; ORT warned that nodes were not on the WebGPU EP)
- Fix: fp32 model (HeadTTS's WebGPU default) added to the manifest and fetched by default; the worker
  tries it on WebGPU and keeps q8 for WASM. First audio 3.3 to 3.7 s. The context's q8 preference was
  dropped for this reason (ADR 0033).
- Commit: 94ffbc3

**2. [Rule 1 - Bug] Walker stub reported no device; reload lost the test port**
- Fix: stub "ready" carries its device; the test navigates with the hook again. Commit: 9136787

**3. [Rule 3 - Blocking] Walker CSP case pinned the old script-src prefix**
- Fix: expects `'wasm-unsafe-eval'`. Commit: 603480d

### Other deviations

- **HeadTTS not installed (D-01).** Read in full first; installing 1.4.0 fails on Windows (its
  postinstall `mkdir -p -m 777` under cmd) and pulls transformers.js with `sharp` and
  `onnxruntime-node` (291 MB). Its three G2P modules are vendored unmodified with the MIT licence and
  sha256 pins; inference follows its worker with onnxruntime-web directly. Visemes are not passed
  to the page yet: the vendored G2P returns them, and the worker can forward them when the avatar
  (Phase 53) needs them.

- The live checks ran the service in-process on the real port 47600 (checked free first) so the
  preview's real CSP applied; walker runs used a private 4176 config (not committed).
- Files were authored in the scratchpad and copied in with Bash; biome from a scratch copy.

## Known Stubs

None. (`?tnk-voice=stub` is a fixtures-only test hook, absent from the study and Vercel builds.)

## Threat Flags

None beyond the plan's threat model (T-32-01 to T-32-09).

## Open issues

- Two unidentified 404s appear in the Chrome console during the live runs (one at page load, before
  the panel opens; one after an answer); no page-level response failed, voice and chat were not
  affected. Likely Chrome's own probes; check with network logging.
- The first Voice tap of a browser session fetches about 355 MB from loopback (cached afterwards).
- Only English voices; `bf_emma` is selectable in code but the panel has no voice picker yet.
- Edge, Firefox and the https Vercel origin are untested for voice.
- The grounded answer is verified before it streams, so the first sentence cannot start before the
  whole answer is checked (about 3 s); voice adds about 0.3 s on WebGPU.

## Self-Check: PASSED

Created files exist; commits 2ca4213, 571d474, 94ffbc3, 9136787, f909659, 603480d are ancestors of HEAD.
