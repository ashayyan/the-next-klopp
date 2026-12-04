---
phase: 32-companion-voice-out
reviewed: 2026-12-04T12:00:00Z
depth: standard
files_reviewed: 40
files_reviewed_list:
  - companion/tools/agent.ts
  - companion/tools/catalogue.ts
  - companion/tools/defs.ts
  - companion/tools/model.ts
  - companion/tools/relay.ts
  - companion/tools/results.ts
  - companion/tools/server-tools.test.ts
  - companion/tools/tools.test.ts
  - companion/server.ts
  - companion/main.ts
  - companion/home.ts
  - companion/grounding/answer.ts
  - companion/grounding/engine.ts
  - companion/eval/run.ts
  - companion/eval/tools-run.ts
  - companion/voice/fetch.ts
  - companion/voice/main.ts
  - companion/voice/manifest.ts
  - companion/voice/route.ts
  - companion/voice/voice.test.ts
  - src/companion/CompanionPanel.tsx
  - src/companion/client.ts
  - src/companion/tools.ts
  - src/companion/voice/kokoro.ts
  - src/companion/voice/prefs.ts
  - src/companion/voice/sentences.ts
  - src/companion/voice/speaker.ts
  - src/companion/voice/tts.worker.ts
  - src/companion/voice/headtts/LICENSE
  - src/companion/voice/headtts/SOURCE.md
  - src/companion/voice/headtts/language.mjs
  - src/companion/voice/headtts/language-en-us.mjs
  - src/companion/voice/headtts/utils.mjs
  - src/progress/feedback.ts
  - src/progress/walker-hooks.ts
  - docs/decisions/0033-companion-voice.md
  - vercel.json
  - scripts/deploy-config.test.ts
  - package.json
  - biome.json
findings:
  critical: 0
  warning: 9
  info: 7
  total: 16
  necessity: 1
status: issues_found
---

# Phase 32 (with Phase 28): Code Review Report

**Reviewed:** 2026-12-04T12:00:00Z
**Depth:** standard (security emphasis)
**Files Reviewed:** 40
**Status:** issues_found

## Summary

Scope: `git diff origin/main...HEAD` on `gsd/phase-32-companion-voice-out`. That covers Phase 28 (app-awareness tools, BUD-03) and Phase 32 (voice out, BUD-04).

**Security questions asked by the orchestrator, answered:**

- **Acting tool without the tap?** No. The page forces `confirm` for every non-read tool, whatever the stream line says (`src/companion/tools.ts:69`). `planAction` builds hrefs only from build lessons (`findLesson`) and drops unknown steps. Nothing navigates or saves before `answerAsk(..., true)`. Model text is rendered as React text. It cannot create or click the card.
- **Forged tool results?** `/chat/tool-result` is reached only after the Host, Origin-allowlist, rate-limit and bearer-token checks (`companion/server.ts:381-395`). The relay binds each random-UUID call id to the chat's Origin and accepts one answer only (`companion/tools/relay.ts:68-74`). `checkResult` also requires `data.origin === chatOrigin` (`results.ts:193`). Tests cover the token, another allowed origin, unknown ids and malformed bodies.
- **Zod?** Arguments are checked with zod on the page. A test keeps them equal to the service's JSON Schemas. The service checks results with strict hand-written validators (`results.ts:74-195`), not zod. They are tight, but no schema is shared with the page's producer (see WR-03 and IN-03).
- **Snapshots stored?** No. The relay deletes each entry on finish, abort or timeout. The log line carries only tool names and statuses. `modelView` never passes note text to the model.
- **`open_lesson` ids:** kebab ≤ 80 on the service, with an enum hint. The page then refuses ids its build lacks (`tools.ts:222-223`). Correct.
- **Vendored HeadTTS:** MIT `LICENSE` kept. Version 1.4.0 and the tarball sha512 are recorded. All four file sha256 values in `SOURCE.md` match the files on disk. The only run-time `fetch` (`language.mjs:130`) loads the dictionary from the loopback `base`. ORT `wasmPaths` point at the same-origin glue and the loopback wasm. No third-party host is contacted at run time, so the CSP needs no new host.
- **Voice route:** the name is looked up in a fixed manifest list, so the request path never reaches the file system. Traversal is impossible (`route.ts:24-30`). Hashes are checked at download time (`.part`, then rename). The service does not check hashes when it serves a file. Caching and crash problems are in WR-01 and WR-02.
- **CSP:** only `'wasm-unsafe-eval'` was added to `script-src`. `'unsafe-eval'` is still asserted absent. ADR 0033 records the reason. The change is minimal and justified.
- **Shell budget:** the speaker and worker are dynamic imports. The panel takes only `prefs.ts`, `sentences.ts` and types statically. The recorded shell size is 214.8 KB against the 220 KB cap, so the headroom is small (IN-07).
- **Football citations:** a "tool" reply is templated in `results.ts` from checked fields and the service catalogue. It never contains model text, so it cannot carry an uncited football claim. Every other message still goes to `engine.ask` and its verifier. The eval counts a tool reply on a football question as a failure.

No critical defects. The main robustness problems: the chat can lock up when voice loading fails (WR-04), a voice synthesis error leaves a stuck "speaking" state (WR-05), immutable caching of unversioned files (WR-01), an unhandled stream error that can crash the service (WR-02), and a result size cap that non-ASCII notes and larger progress records already exceed (WR-03).

## Warnings

### WR-01: `immutable` one-year cache on unversioned voice URLs, including the runtime wasm from node_modules

**File:** `companion/voice/route.ts:79-84` (header), `companion/voice/manifest.ts:183-185`, `src/companion/voice/tts.worker.ts:127-130`
**Issue:** Every `/voice/<name>` file is sent with `Cache-Control: public, max-age=31536000, immutable`. The URL has no hash or version in it. The route comment says the files are "pinned by hash", but the runtime wasm is not hash-pinned at all. It is read from `node_modules/onnxruntime-web/dist` and served as `/voice/ort-wasm-simd-threaded.asyncify.wasm`. The JS glue is hashed by Vite and changes with every onnxruntime-web upgrade. The browser would keep the old wasm for a year, so glue and wasm no longer match and voice fails ("couldn't start"). The same happens to `model.onnx` and the other files if `KOKORO_REVISION` changes, and to a file the learner replaced by hand.
**Fix:** Put a version in the URL, or drop `immutable`:
```ts
// manifest.ts: serve under a versioned prefix, e.g. /voice/<KOKORO_REVISION.slice(0,8)>/<name>
// and /voice/ort-1.31.1/<wasm>; or at minimum:
"Cache-Control": "no-cache", // plus an ETag of size+mtime so revalidation is cheap
```

### WR-02: Read-stream error on `/voice/*` is unhandled and can crash the companion service

**File:** `companion/voice/route.ts:73-84`
**Issue:** The route sends headers and then calls `createReadStream(target.path).pipe(res)` with no `'error'` listener. `pipe` does not forward errors. If the open or a read fails, Node throws on an unhandled `'error'` event and the whole `npm run buddy` process stops. Causes: EACCES, EBUSY from antivirus or a sync tool on Windows, the path being a directory, or the file removed between `existsSync` and the open. `existsSync`/`statSync` followed by a stream open is also a TOCTOU race.
**Fix:**
```ts
const stream = createReadStream(target.path);
stream.on("error", () => { if (!res.headersSent) { res.writeHead(404); } res.destroy(); });
stream.once("open", () => { res.writeHead(200, {...}); stream.pipe(res); });
```
Also check `statSync(...).isFile()` before sending.

### WR-03: 16 KB tool-result cap is below what the page legitimately sends (non-ASCII notes, larger progress)

**File:** `companion/server.ts:61`, `src/companion/tools.ts:93,186-197`, `companion/tools/results.ts:24`
**Issue:** `MAX_TOOL_RESULT_BYTES = 16 * 1024`. The comment claims "ten notes of 1,000 characters fit with room". That holds only for ASCII. The learner is Saudi-based. Ten 1,000-character Arabic notes serialise to **21,366 bytes** (measured), so the POST gets 413. `sendToolResult` returns false and the service waits 15 s. The learner then sees "I couldn't read your progress". `get_progress` allows 200 lessons at about 120 bytes each, which is about 24 KB. With current ids, the cap is crossed at about 135 lessons with progress, and this is an A-to-Z curriculum. The page also slices notes by UTF-16 units, not bytes, and sends raw newlines that JSON escapes.
**Fix:** Size the cap from the limits, e.g. `MAX_TOOL_RESULT_BYTES = 64 * 1024` (the chat body limit). Or trim on the page by bytes before posting, e.g. drop the oldest notes or lessons until `new TextEncoder().encode(JSON.stringify(body)).length` fits. Add a test with 10 multi-byte notes and 200 lessons.

### WR-04: A voice-loading failure locks the chat in "streaming" for good

**File:** `src/companion/CompanionPanel.tsx:371-378` (and `toggleVoice` at about line 270)
**Issue:** `send()` calls `setStreaming(true)` and sets `controller.current`, then runs `await wakeVoice()` **outside** the `try/finally`. `wakeVoice` does `await import("./voice/speaker.ts")` and `new Speaker()`, which calls `new AudioContext()`. If either throws, `send()` rejects before the `finally` that resets `streaming`. Examples: a chunk-load error in a stale tab after a new Vercel deploy, or an AudioContext limit or `NotSupportedError`. The Send button is then replaced by Stop for good, and `stop()` does not clear `streaming`. Because voice is remembered "on" per origin, this happens on the first message of every such visit until reload. In `toggleVoice` the same rejection is unhandled (`void wakeVoice()`), and the toggle shows on with no note.
**Fix:**
```ts
if (voiceOn && !speaker.current) {
  try { await wakeVoice(); } catch { setVoiceNote(COPY.voiceFailed); }
}
// and in wakeVoice: wrap import + constructor in try/catch and set state "unavailable".
```

### WR-05: A worker synthesis error leaves the speaker "speaking" for good, so Send stays hidden

**File:** `src/companion/voice/speaker.ts:122-130`, `224-233`; `src/companion/CompanionPanel.tsx:632-635`
**Issue:** On `{type:"error", id}` the handler calls `settle()` but does not remove `id` from `this.asked`. `settle()` returns early while `asked.size > 0`. Any sentence that fails in `run()` (G2P throw, ORT error, an empty phoneme sequence such as an emoji-only sentence) leaves the state stuck at `"speaking"` after the other audio ends. The panel shows "Stop speaking" in place of Send until the learner presses it. The `libero-reply-audio` mark is also never written. Separately, a zero-length waveform makes `ctx.createBuffer(1, 0, …)` throw inside `play()` (`speaker.ts:194`).
**Fix:**
```ts
} else if (event.data.type === "error") {
  this.asked.delete((event.data as { id: number }).id);
  this.settle();
}
// in play(): if (audio.samples.length === 0) { this.settle(); return; }
```

### WR-06: A router failure turns every "study-ish" message into an error and skips the engine fallback

**File:** `companion/tools/model.ts:243-260`, `companion/tools/agent.ts:164`
**Issue:** `wantsTools` matches broad words: `open`, `start`, `continue`, `go to`, `log` (`agent.ts:34-35`). So football questions like "What is an open goal?" or "When does the second half start?" reach the router. If Ollama answers non-OK, `chooseTools` throws `ModelError` and the chat shows "model isn't answering". The engine is never asked. Examples: a `BUDDY_MODEL` without tool support ("does not support tools" is a 400 without "think"), or a transient 500. The pre-Phase-28 path would have answered with citations.
**Fix:** In `askWithTools`, catch a non-abort `ModelError` from the first `runRound` and fall back to `engine.ask(messages, signal)`. Log `router-failed` (no data).

### WR-07: Mojibake in the `DUE` regex, so the curly apostrophe never matches

**File:** `companion/tools/agent.ts:32`
**Issue:** The class is `['â€™]` (bytes `c3 a2 e2 82 ac e2 84 a2`), a UTF-8/CP1252 double-encoding of `’`. "What’s due?" typed with a typographic apostrophe (macOS, iOS and many keyboards) does not route. It has no "I/my", so `SELF && STUDY` also fails, and it goes to the engine as a football question. The sibling regexes on lines 26 and 35 use `['’]` correctly.
**Fix:** `\bwhat['’]?s due\b`. Add a test case with U+2019.

### WR-08: Two confirmed actions in one reply: the text says both happened, but only the last opens

**File:** `src/companion/CompanionPanel.tsx:346-358`, `companion/tools/agent.ts:81,144-159`
**Issue:** `CALLS_PER_ROUND = 2` lets the router pick `open_lesson` and `start_review` together. Each confirm overwrites `pendingNav.current`, so only the second target opens. Both report `done`, and the service renders "Opening “X”. Opening today's review.", which is not what happened.
**Fix:** Allow at most one navigating action per turn on the service: skip a second of `open_lesson`/`start_review` once one is picked. Or make the page answer `declined` to a second navigation while `pendingNav.current` is set.

### WR-09: Generality without instantiation: `bf_emma` is a required download and a readiness condition but is never used

**File:** `companion/voice/manifest.ts:164-171,188-189`, `companion/voice/route.ts:35-39,54-55`, `src/companion/voice/speaker.ts:117,180`
**Category:** necessity
**Issue:** No code path chooses a voice other than `af_heart`. `CompanionPanel.tsx:252` constructs `Speaker` without `voice`, and `index.json`'s `voices`/`defaultVoice` are never read by `speaker.ts`. Yet `bf_emma.bin` is non-optional, so `voiceIndex` reports `ready: false` ("voices-missing") when it is absent, and voice is refused for a file it never plays.
**Fix:** Mark `bf_emma` `optional: true`, or drop it (and `voices`/`defaultVoice` from the index) until a voice picker exists.

## Info

### IN-01: Voice fetches omit `targetAddressSpace: "loopback"`, which `client.ts` relies on for the https deployment

**File:** `src/companion/voice/speaker.ts:80-81`, `src/companion/voice/tts.worker.ts:70`, `src/companion/voice/headtts/language.mjs:130`
**Issue:** `client.ts:66` adds the hint so Chrome's Local Network Access flow works from the Vercel origin. The voice `index.json` fetch and every worker fetch (model, wasm, dictionary) do not. `32-VERIFICATION.md` shows no voice run from the Vercel origin. Voice on the deployed site is unverified.
**Fix:** Pass the same option in `speaker.ts` and `fetchOk`, and verify once on the protected preview.

### IN-02: `/voice/*` has no token and no rate limit

**File:** `companion/server.ts:370-378`
**Issue:** The route returns before `limiter.take`. Any local process, or any allowed origin, can pull the 326 MB file in a loop. The files are public, so this is local resource use only, but it is the one unlimited route.
**Fix:** Apply the limiter to the large files, or accept it and note it in ADR 0033.

### IN-03: Service validator stricter than the page's zod schema for timestamps

**File:** `companion/tools/results.ts:14` vs `src/progress/schema.ts:39`
**Issue:** `INSTANT` allows at most 3 fractional digits. The store's `z.iso.datetime()` accepts any precision. One imported row with microseconds makes the whole `get_progress`, quiz or notes result null, and the learner sees "couldn't read". Unknown future `lastUnit.kind` values (hard-coded `UNIT_KINDS`) fail the same way.
**Fix:** Allow `\.\d+`, or normalise on the page with `new Date(x).toISOString()`. Consider sharing one result schema.

### IN-04: `SOURCE.md` names a test file that does not exist

**File:** `src/companion/voice/headtts/SOURCE.md:19`
**Issue:** It says `src/companion/voice/headtts.test.ts` fails if a file changes. The hash check is in `src/companion/voice/voice.test.ts:129-135`. ADR 0033 repeats "a test fails" without naming it.
**Fix:** Correct the path.

### IN-05: Kokoro (Apache-2.0) and the CMUdict-derived dictionary are not in any notices or registry entry

**File:** `docs/decisions/0033-companion-voice.md`, `src/companion/voice/headtts/SOURCE.md`
**Issue:** The project requires each licence to be recorded. Only ADR 0033 mentions them. The weights are downloaded, not redistributed, so this is a record-keeping gap only.
**Fix:** Add Kokoro-82M (Apache-2.0, revision) and CMUdict (BSD-style) to the source/licence registry or a THIRD_PARTY notice.

### IN-06: Action card has no group label and focus is not moved to it

**File:** `src/companion/CompanionPanel.tsx:548-579`
**Issue:** The buttons are native and Tab-reachable, and the polite live log announces the question, so it is keyboard accessible. The card is a bare `div` with no `role="group"` or `aria-labelledby`, so "Open it" / "Not now" have no context when reached by Tab.
**Fix:** Add `role="group" aria-labelledby={questionId}` to the card.

### IN-07: Shell headroom is 5.2 KB

**File:** `32-VERIFICATION.md:30,82` (evidence); `src/companion/CompanionPanel.tsx` static imports
**Issue:** The voice is lazy, as required. But the measured shell is 214.8 KB of the 220 KB cap. Any later static import in the shell path will break the budget.
**Fix:** None now. Track it in the next phase plan.

---

_Reviewed: 2026-12-04T12:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
