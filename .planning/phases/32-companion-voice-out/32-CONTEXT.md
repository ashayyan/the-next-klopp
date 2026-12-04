# Phase 32: Companion — voice out — Context

**Gathered:** 2026-12-04 (unattended overnight run; decisions by Claude from research notes §1, §4)
**Requirement:** BUD-04 — voice out: in-browser TTS with sentence streaming and a text-only fallback.
**Order note:** built ahead of its numeric slot, stacked on Phase 28.

## Decisions

- **D-01 Engine.** Kokoro-82M (Apache-2.0) in the browser via `@met4citizen/headtts` 1.4.0 (MIT; WebGPU, WASM fallback; returns Oculus visemes for the Phase 53 avatar). Read the package source before installing; pin the exact version. `kokoro-js` is stale.
- **D-02 Self-hosting (CSP `'self'`).** HeadTTS by default pulls code from cdn.jsdelivr.net and weights from huggingface.co. The app must not depend on those at run time: the companion service downloads the model files once (`npm run buddy:voices`, a script the learner can rerun; it fetches the pinned Kokoro ONNX + voice files from Hugging Face into `<BUDDY_HOME>/voices/`, verifies sha256) and serves them from `127.0.0.1:47600/voice/*` (token-free static route limited to that folder, no traversal, immutable cache headers). The worker and its JS stay same-origin in the app build (or lazily loaded from the service if the package forces it — then document the CSP host). Add `'wasm-unsafe-eval'` to `script-src` only if the WASM path needs it, by ADR. Prefer the q8/q4 model if quality is acceptable to keep VRAM free for gemma4:12b; fall back to WASM when WebGPU is missing.
- **D-03 Voice.** `af_heart` (documented grade A); `bf_emma` (B-, British) selectable. Pronunciation overrides for football names (Klopp, Guardiola, Rodri, Arteta, Ødegaard, Szoboszlai…) via HeadTTS dictionary.
- **D-04 Behaviour.** Speak only when the panel's voice toggle is on (off by default inside a lesson); stream sentence by sentence as tokens arrive; captions are the text; a Stop/"go quiet" control cancels speech and aborts the model stream (barge-in seam for Phase 36). Citation ids are not read aloud. Reduced motion does not affect audio; a mute state is remembered per origin.
- **D-05 Proof.** Unit tests for sentence chunking and the static route guard; a walker case with TTS mocked; a live check in Chromium (Playwright, WebGPU flags allowed) that a grounded answer produces audio (record duration and the first-audio latency) — the "answers a grounded question aloud" morning criterion. If WebGPU on this AMD GPU fails, WASM path must still produce audio.
