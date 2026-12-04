# 0033. Companion voice: Kokoro in the browser, files from the local service, CSP allows WebAssembly

Date: 2026-12-04

## Status

Accepted

Decided by Claude during the unattended overnight run (Phase 32, BUD-04), built on ADR 0030 and ADR 0031. The learner approved downloading model and voice files from Hugging Face into the companion data folder. **For the learner to review:** the default voice (`af_heart`), the two model files (fp32 for WebGPU, q8 for WASM), and the one CSP change below.

## Context

Libero should be able to answer aloud: the learner is visual and ADHD, and hearing a short answer while reading it helps. Speech must stay on this PC (no cloud TTS), must not slow the app's shell, and must not open the app to code from CDNs. The research picked Kokoro-82M (Apache-2.0) through HeadTTS (MIT), which runs in a browser worker on WebGPU with a WASM fallback and returns visemes for a later avatar.

Two facts found while reading the package before installing it:

- `@met4citizen/headtts@1.4.0` cannot be installed on this Windows machine: its `postinstall` script (`mkdir -p -m 777 ./node_modules/@huggingface/transformers/.cache`) fails under cmd ("The syntax of the command is incorrect"). It also depends on `@huggingface/transformers`, which brings `sharp` and `onnxruntime-node` (291 MB installed) that a browser-only voice never uses.
- HeadTTS's worker loads transformers.js from jsDelivr and the model from Hugging Face by default, and the weights cannot be redirected without patching the worker.

The app's CSP (ADR 0030) is `script-src 'self' <theme hash>` with `connect-src 'self' http://127.0.0.1:47600 http://localhost:47600`. Any WebAssembly runtime needs the browser's permission to compile WebAssembly, which `script-src` without `'wasm-unsafe-eval'` refuses.

## Decision

- **Engine.** Kokoro-82M v1.0 (timestamped ONNX export) run by `onnxruntime-web` **1.31.1** (pinned exact, no install scripts) in one module worker (`src/companion/voice/tts.worker.ts`). WebGPU first with the fp32 model (`model.onnx`, 326 MB; Kokoro's LSTM nodes kept on the CPU, as HeadTTS does); WASM with the q8 model (`model_quantized.onnx`, 92 MB) when WebGPU is missing, its session fails, or the fp32 file was skipped. Measured on this PC (RX 7900 XT, Chrome): fp32 on WebGPU makes 4.5 s of speech in 0.3 s; q8 takes about 4 s on WebGPU (nodes fall back to the CPU) and on WASM alike. The q8-only preference of the phase context was dropped for that reason; 326 MB of VRAM is small next to `gemma4:12b`.
- **Front end.** The English grapheme-to-phoneme modules of HeadTTS 1.4.0 (`language.mjs`, `language-en-us.mjs`, `utils.mjs`) are vendored unmodified in `src/companion/voice/headtts/` with the MIT licence, the tarball's sha512 and each file's sha256 (`SOURCE.md`); `src/companion/voice/voice.test.ts` fails if a file changes. The worker's inference step follows HeadTTS's `worker-tts.mjs` without transformers.js. Football names the dictionary gets wrong (Klopp, Guardiola, Rodri, Arteta, Ødegaard, Szoboszlai, VAR, xG) have override lines.
- **Where the files come from.** `npm run buddy:voices` downloads, once, both models (`--small` skips fp32), `tokenizer.json`, the voices `af_heart` (default, grade A) and `bf_emma` (British, B-) from Hugging Face at revision `dd4401a9add81ac692d20e240d22ec9dda82cc29`, each checked against its LFS sha256, and the 2.8 MB en-us dictionary from the HeadTTS npm tarball (sha512, then the file's sha256), into `<BUDDY_HOME>/voices/`. The data folder's `.gitignore` names `voices/`. The companion service serves them at `GET /voice/<name>` with no token (they are public model files), behind its Host and Origin checks, only for names in the manifest (`companion/voice/manifest.ts`), with an immutable cache header. The 28.7 MB runtime wasm (`ort-wasm-simd-threaded.asyncify.wasm`) is served from the app's own `node_modules/onnxruntime-web/dist` the same way. Nothing comes from a CDN at run time.
- **What stays in the app build.** The worker and the runtime's 53 KB JS glue (imported with `?url`, same origin). The worker imports onnxruntime-web's extern-wasm build (`dist/ort.webgpu.min.mjs`), because the package's default bundle names the wasm with `new URL(…, import.meta.url)`, which would copy 28 MB into `dist/` (asset cap 5 MB). The voice code loads only on the learner's first tap of the Voice toggle (its own lazy chunk; the shell is unchanged).
- **CSP.** `script-src` gains `'wasm-unsafe-eval'` and nothing else: it allows WebAssembly compilation only, not JavaScript `eval` (`'unsafe-eval'` stays forbidden; `scripts/deploy-config.test.ts` pins the whole policy). `connect-src` already allows the service. No host is added anywhere.
- **Behaviour.** Off by default; the choice is remembered per origin (localStorage), and a visit that opens inside a lesson starts with voice off. Sentences are spoken as they complete while the words stream; the text is the caption; citation ids, links and chips are never read. Stop, "Stop speaking", closing the panel and a new message all silence it at once (the seam for barge-in in Phase 36). Without the voice files, or when no device can run it, the text shows as before with one calm line ("run npm run buddy:voices").

Reversibility: reversible. Drop the toggle and `src/companion/voice/`, the `/voice/*` route and `companion/voice/`, remove `'wasm-unsafe-eval'` from `vercel.json`, and delete `<BUDDY_HOME>/voices/`.

## Consequences

- One CSP permission more: any script already allowed on the page may compile WebAssembly. Script sources are unchanged (`'self'` and one hash), so this does not let new code in.
- First use downloads about 420 MB once (`npm run buddy:voices`; about 96 MB with `--small`). The first Voice tap in a browser session loads the model (5 s measured on WebGPU); a grounded answer is then heard about 0.3 s after its text arrives (first audio 3.3 to 3.7 s after send, most of it the answer itself).
- The page fetches about 355 MB from loopback on the first Voice tap of a session (fp32 model and wasm; about 120 MB on the WASM path); the browser cache keeps them. The files have no version in their URL, so they are sent `no-cache` with an ETag and a repeat visit costs one 304 per file, not a download (review WR-01).
- The Vercel site can speak only when the learner's own service is running and the site's origin is in `BUDDY_ORIGINS`, like every other companion feature.
- `/voice/*` has no token and no rate limit (review IN-02): the files are public model files, so the only cost of a loop of requests is local disk and CPU. That is accepted.
- Licences (review IN-05): Kokoro-82M weights are Apache-2.0 (revision `dd4401a9add81ac692d20e240d22ec9dda82cc29`, downloaded to the learner's disk, not redistributed); the HeadTTS dictionary derives from CMUdict (BSD-style); HeadTTS itself is MIT (`src/companion/voice/headtts/LICENSE`).
- `@met4citizen/headtts` is not a dependency. A newer HeadTTS means re-vendoring the three files and updating `SOURCE.md`.

## Alternatives

- **Install `@met4citizen/headtts` and use its worker.** Rejected: the install fails on Windows (postinstall), it pulls 291 MB of Node-only packages, and its worker fetches transformers.js from jsDelivr and the weights from Hugging Face at run time, which the CSP should not allow.
- **`kokoro-js`.** Stale, and no visemes for the later avatar (Phase 53).
- **Let the browser fetch the weights from Hugging Face and cache them.** Needs `huggingface.co` and its CDN hosts in `connect-src` and depends on a third party at run time.
- **Ship the runtime wasm and weights in the app build.** 28 MB and 92 MB files break the 5 MB asset cap and would deploy weights to Vercel.
- **q8 only (92 MB), as the phase context preferred.** Speech then takes about as long as it lasts (RTF 0.87), so a three-sentence answer starts 4 s later than with fp32. Kept as `buddy:voices --small` and as the WASM path.
- **The browser's own `speechSynthesis`.** Voices differ per OS, quality is poor on Windows, and there are no timestamps or visemes.
- **Cross-origin isolation for wasm threads.** Would block YouTube embeds (ADR 0030 context); one thread is enough for short sentences.
