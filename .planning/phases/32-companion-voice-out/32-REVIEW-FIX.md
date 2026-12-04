---
phase: 32-companion-voice-out
fixed_at: 2026-12-04T15:00:00Z
review_path: .planning/phases/32-companion-voice-out/32-REVIEW.md
iteration: 1
findings_in_scope: 16
fixed: 15
skipped: 1
status: partial
---

# Phase 32: Code Review Fix Report

**Fixed at:** 2026-12-04
**Source review:** `.planning/phases/32-companion-voice-out/32-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 16 (9 warnings, 7 info; all warnings plus the trivial info items)
- Fixed: 15 (IN-07 needs no change; IN-02 accepted and recorded in the ADR; IN-01 partly)
- Skipped: 1 (the vendored `language.mjs` part of IN-01)

**Where verification ran:** the `p28` worktree on branch `gsd/phase-32-companion-voice-out` (no nested worktree). `npx tsc --noEmit` clean. `npx vitest run`: 252 files, 4274 passed (one known load timeout in a scripts test passed on rerun). `npm run build:vercel` ok. `node scripts/coverage/check.ts --level ship` ok. Walker `tests/walker/companion.spec.ts` 9/9 on a private config copy with `reuseExistingServer: false`. Port 4176 was already in use by another process, so the walker ran on 4175 (also in `DEFAULT_ORIGINS`); the copy was deleted afterwards.

## Fixed Issues

### WR-01: `immutable` cache on unversioned voice URLs
**Files modified:** `companion/voice/route.ts`, `companion/voice/voice.test.ts`, `docs/decisions/0033-companion-voice.md`
**Commit:** 70a8301 (ADR text in 655cea0)
**Applied fix:** `Cache-Control: no-cache` plus an ETag (size and mtime); `If-None-Match` gets a 304. Test checks the header, the ETag and the 304.

### WR-02: Unhandled read-stream error on `/voice/*`
**Files modified:** `companion/voice/route.ts`, `companion/voice/voice.test.ts`
**Commit:** 70a8301
**Applied fix:** `isFile` check, an `error` listener (404 before headers, destroy after), headers sent on `open`, stream destroyed on close. The test puts a folder where a file should be: before the fix it raised an uncaught EISDIR; now it is a 404 and the service keeps serving.

### WR-03: 16 KB tool-result cap
**Files modified:** `companion/server.ts`, `companion/tools/results.ts`, `companion/tools/server-tools.test.ts`, `src/companion/tools.ts`, `src/companion/tools.test.ts`
**Commits:** 70a8301, 00f6204, 655cea0
**Applied fix:** the service cap is now the 64 KB chat limit. The page trims by UTF-8 bytes to 56 KB (`fitAnswer` drops the oldest lessons or notes) and sets `truncated: true`. The validators accept it and the reply says older lessons or notes were left out. Tests: ten 1,000-character Arabic notes pass through the service; the 413 test now uses 70 KB; the page-side fit and marker.
**Status:** fixed: requires human verification (size and limit logic).

### WR-04: Voice loading failure locks the chat in "streaming"
**Files modified:** `src/companion/CompanionPanel.tsx`, `src/companion/voice/prefs.ts`, `src/companion/voice/speaker.test.ts`
**Commit:** 655cea0
**Applied fix:** `tryWake` never throws. On failure the panel shows the "voice couldn't start, text still shows" line and carries on text-only. `send()` and `toggleVoice` both use it. Send now always shows, with "Stop speaking" beside it while speaking.
**Status:** fixed: requires human verification (the walker covers the normal path; the failure path is unit-tested at `tryWake`).

### WR-05: Worker synthesis error leaves "speaking"
**Files modified:** `src/companion/voice/speaker.ts`, `src/companion/voice/speaker.test.ts`
**Commit:** 655cea0
**Applied fix:** an `error` message removes its id from `asked` before settling. An empty waveform settles without calling `createBuffer`. A worker `onerror` after ready clears pending ids and settles. The new fake-worker tests failed first (stuck "speaking", uncaught NotSupportedError).

### WR-06: Router failure becomes an error
**Files modified:** `companion/tools/agent.ts`, `companion/tools/server-tools.test.ts`
**Commit:** 00f6204
**Applied fix:** a `ModelError` from the first round goes to `engine.ask`. From the second round, the first round's results are kept. Test with the mock model answering 500.

### WR-07: Mojibake in `DUE` regex
**Files modified:** `companion/tools/agent.ts`, `companion/tools/tools.test.ts`
**Commit:** 00f6204
**Applied fix:** the class is now `['’]`. Test cases for "What's due?" with both apostrophes.

### WR-08: Two navigating actions in one reply
**Files modified:** `companion/tools/agent.ts`, `companion/tools/server-tools.test.ts`
**Commit:** 00f6204
**Applied fix:** at most one of `open_lesson` / `start_review` per reply, across both rounds. Test sees only one `tool_call`.
**Status:** fixed: requires human verification (logic).

### WR-09 (necessity): `bf_emma` required but never used
**Files modified:** `companion/voice/manifest.ts`, `companion/voice/voice.test.ts`
**Commit:** 70a8301
**Applied fix:** `bf_emma.bin` is `optional: true` (not downloaded by default, not needed for "ready").
**Status:** fixed: requires human verification (removes a required download).

### IN-01 (partly): `targetAddressSpace: "loopback"` on voice fetches
**Files modified:** `src/companion/voice/speaker.ts`, `src/companion/voice/tts.worker.ts`
**Commit:** 655cea0
**Applied fix:** the index fetch and the worker's file fetches carry the hint. Not verified on the Vercel origin.

### IN-02: `/voice/*` has no token or rate limit
**Files modified:** `docs/decisions/0033-companion-voice.md`
**Commit:** 655cea0
**Applied fix:** accepted and recorded in the ADR.

### IN-03: Validator stricter than the page schema
**Files modified:** `companion/tools/results.ts`
**Commit:** 00f6204
**Applied fix:** timestamps may have any number of fractional digits. The hard-coded `UNIT_KINDS` list is not shared; left as is.

### IN-04: `SOURCE.md` names a missing test
**Files modified:** `src/companion/voice/headtts/SOURCE.md`, `docs/decisions/0033-companion-voice.md`
**Commit:** 655cea0
**Applied fix:** both now name `src/companion/voice/voice.test.ts`.

### IN-05: Licences not recorded
**Files modified:** `docs/decisions/0033-companion-voice.md`
**Commit:** 655cea0
**Applied fix:** Kokoro-82M (Apache-2.0, pinned revision), the CMUdict-derived dictionary and HeadTTS (MIT) are listed in the ADR. No separate source-registry entry was added.

### IN-06: Action card without a group label
**Files modified:** `src/companion/CompanionPanel.tsx`
**Commit:** 655cea0
**Applied fix:** the card is a `<fieldset aria-labelledby>` (Biome rejects `role="group"` on a div), named by its question.

### IN-07: Shell headroom 5.2 KB
No change. The only addition to the shell path is `tryWake` (about 10 lines in `prefs.ts`); `npm run build:vercel` passed its budget check.

## Skipped Issues

### IN-01 (vendored part): dictionary fetch in `language.mjs`
**File:** `src/companion/voice/headtts/language.mjs:130`
**Reason:** the file is vendored unmodified and its sha256 is checked by `voice.test.ts`; editing it would break that guard.
**Original issue:** voice fetches omit `targetAddressSpace: "loopback"` on the deployed https origin.

---

_Fixed: 2026-12-04_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
