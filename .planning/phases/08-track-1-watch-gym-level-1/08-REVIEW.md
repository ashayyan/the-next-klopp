---
phase: 08-track-1-watch-gym-level-1
reviewed: 2026-12-04T00:00:00Z
depth: standard
files_reviewed: 38
files_reviewed_list:
  - src/progress/schema.ts
  - src/progress/session.ts
  - src/progress/studyDays.ts
  - src/progress/homeSnapshot.ts
  - src/progress/chapterEnds.ts
  - src/progress/walker-hooks.ts
  - src/watch-gym/WatchGymPlayer.tsx
  - src/watch-gym/ClipStage.tsx
  - src/watch-gym/PitchPanel.tsx
  - src/watch-gym/TextAnswer.tsx
  - src/watch-gym/LocalClipPicker.tsx
  - src/watch-gym/localVideo.ts
  - src/watch-gym/clipSource.ts
  - src/watch-gym/clipScene.ts
  - src/watch-gym/answers.ts
  - src/watch-gym/attempt.ts
  - src/watch-gym/record.ts
  - src/watch-gym/played.ts
  - src/watch-gym/select.ts
  - src/watch-gym/missions.ts
  - src/watch-gym/frozenFrame.ts
  - src/watch-gym/questionBank.ts
  - src/watch-gym/list.ts
  - src/routes/watch-gym/WatchGymPage.tsx
  - src/routes/watch-gym/MissionPage.tsx
  - src/routes/watch-gym/OwnClipPage.tsx
  - src/routes/session/SessionPage.tsx
  - src/routes/session/EnoughLink.tsx
  - src/routes/tracks/WrapPage.tsx
  - src/routes/tracks/wrapNotes.ts
  - src/routes/tracks/ChapterPage.tsx
  - src/routes/tracks/ChapterSection.tsx
  - src/interactions/watch-gym-clip/WatchGymClip.tsx
  - src/interactions/pitch-explorer/PitchExplorer.tsx
  - src/scene/playback/store.ts
  - src/scene/authored.ts
  - src/pitch/view.ts
  - scripts/check-bundle.ts
  - scripts/check-frozen.ts
  - scripts/content/freeze.ts
  - scripts/content/verify-content.ts
  - scripts/lib/bundle.ts
findings:
  critical: 0
  warning: 6
  info: 7
  total: 13
  necessity: 0
status: issues_found
---

# Phase 8: Code Review Report

**Reviewed:** 2026-12-04
**Depth:** standard
**Files Reviewed:** 38 (src/ and scripts/ changed since 83a6101; content JSON, tests and .planning skipped)
**Status:** issues_found

## Summary

Phase 8 code is generally careful: attempt rows are zod-parsed before write, the attempt row and study unit share one Dexie transaction (record.ts), URL ids are only compared against build lists, clip files are hash-checked, `safeDataPath` blocks traversal, kind arguments to `verify-content` are regex-gated before building paths, and the own-clip file is never read or stored. No security vulnerability or data-loss defect reachable by the learner was found, so there are no criticals.

The defects are concentrated in React effect identity (focus stealing, remount replay), a missing `key` on the wrap-up page that can write one chapter's text into another chapter's note, a non-atomic and non-reentrant Finish, and one regression where the new Watch Gym read widens the failure blast radius of Home.

## Warnings

### WR-01: Wrap-up page has no `key` per chapter; stale `textRef` can overwrite another chapter's notes

**File:** `src/routes/tracks/WrapPage.tsx:209` (state at 270-282, saves at 286-297)
**Issue:** `WrapPageView` renders `<WrapView .../>` without `key={chapter.id}`. React Router reuses the component when only `:chapterEndId` changes (history jump between two wrap-ups). `text`, `textRef`, `done`, `revealed`, `spoken` and the autosave schedulers are `useState`/`useRef` initialised from the first chapter's `data.notes`. After the param change, `saveWrapNote(chapter.id, ...)` runs with the new `chapter.id` and the old chapter's `textRef.current`, writing chapter A's words into chapter B's `notes` row. The learner's saved reflection is silently replaced (data loss). `WatchGymPlayer` is keyed by mission, this page is not.
**Fix:**
```tsx
<WrapView key={target.chapter.id} track={track} part={part} ... />
```

### WR-02: `WatchGymPlayer` re-focuses the reveal panel whenever the host re-renders (focus theft)

**File:** `src/watch-gym/WatchGymPlayer.tsx:215-221`
**Issue:** The effect depends on `[checked, onRevealed]` and calls `revealRef.current?.focus()` on every run. In the lesson step host, `LessonFrame.tsx:570` passes `onDone={() => markStepDone(step.id)}`, a new function each render, so `WatchGymClip.onRevealed` (useCallback on `onDone`) changes identity on every frame re-render. After the reveal, any frame state change (focus mode, captions, settle tick) pulls keyboard and screen-reader focus back to the reveal panel, away from "Watch it again" or the Continue button. Only the `onRevealed()` call is guarded by `revealed.current`; the focus call is not. This is an accessibility regression for keyboard users.
**Fix:** Focus only on the transition, and read the callback through a ref.
```tsx
const onRevealedRef = useRef(onRevealed);
onRevealedRef.current = onRevealed;
useEffect(() => {
  if (!checked) return;
  revealRef.current?.focus();
  if (!revealed.current) { revealed.current = true; onRevealedRef.current?.(); }
}, [checked]);
```

### WR-03: "Finish the wrap-up" is re-entrant; double click double-counts the unit and the two writes are not atomic

**File:** `src/routes/tracks/WrapPage.tsx:306-317`, `src/progress/chapterEnds.ts:40-54`
**Issue:** `finish` has no in-flight guard and the button stays enabled until `setDone(true)` after two awaits. A double click runs `markChapterEnd` twice (read-modify-write outside any transaction, so the later `put` replaces the "first instant" the docstring promises) and `recordStudyUnitNow("chapter-end")` twice (`units` and `minutes` inflated). Separately, if the mark succeeds and the unit write fails (swallowed in `recordStudyUnitNow`), the chapter is shown finished but the day is not counted, contradicting the comment "nothing is counted" on failure.
**Fix:** Add `const busy = useRef(false)` and return early while true; do both writes in one `store.transaction` (read `chapterEnds`, put it, and call `recordStudyUnit(kind, ms, tx)`), and show `FINISH_SAVE_ERROR` if the transaction rejects.

### WR-04: `ClipReady` replays (autoplays) on remount after "Watch it again"

**File:** `src/watch-gym/ClipStage.tsx:151-155`
**Issue:** The replay effect fires when `replay !== 0`. After the learner presses "Watch it again" (`replay` = 1), opens their own file (`LocalStage` takes over), then chooses "Use the reconstruction instead", `ClipReady` mounts fresh with `replay` still 1, so the effect runs `store.replay()` immediately: the clip starts playing and the reveal trace is cleared with no press. This breaks the "nothing moves before Play" rule. `LocalStage` already guards this with `baseReplay` (line 291); `ClipReady` does not.
**Fix:** Mirror the guard: `const base = useRef(replay); useEffect(() => { if (replay === base.current) return; base.current = replay; ... }, [store, replay]);`

### WR-05: One failed `attempts` read now blanks Home's due count and short-session offer

**File:** `src/progress/homeSnapshot.ts:208-218`
**Issue:** `store.attempts.toArray()` was added inside the same `try` that computes `due`. If it rejects (quota, blocked upgrade), the catch leaves `due = 0` and `session = null` although cards are readable, so a learner with reviews due sees "nothing due" on Home. The comment says a failed read is "nothing due", but before this change only the cards read could cause that. It also reads the entire attempts table (every lesson attempt) on every Home load just to find the latest clip times.
**Fix:** Isolate the clip read: `let clip = null; try { clip = order.length ? nextClip(order, lastPlayedOf(await store.attempts.where("kind").equals("watch-gym").toArray())) : null; } catch {}` (add the index or filter), then compute `session` and `due` unconditionally from `cards`.

### WR-06: Session clip pick ignores cards that are due but unscored

**File:** `src/routes/session/SessionPage.tsx:103-109`
**Issue:** `lastPlayed` is read only when `due.length === 0`, but `sessionContent` receives `scored(due)`, which drops cards whose `retrievability` threw. When all due cards are unscorable, `scored(due)` is empty, `lastPlayed` is `{}`, `nextClip` returns the first mission every time, and the session falls to a clip that never rotates. Home (`homeSnapshot`) offers "due" in the same state, so Home and `/session` disagree.
**Fix:** Read `lastPlayed` whenever `clipIds.length > 0` (or when `scored(due).length === 0`), not when `due.length === 0`.

## Info

### IN-01: Scrubber and readout show absolute scene time for a windowed clip

**File:** `src/scene/playback/PlaybackBar.tsx:99-108`, `src/watch-gym/frozenFrame.ts:17`
**Issue:** With a window `[from, to]` the bar reads `{t} s / {to} s` and `aria-valuetext` "{t} seconds of {to}", so a 12 s clip starting at 41 s reads "41.0 s / 53.0 s". For screen-reader users this is "seconds of 53" for a clip they were told is about 12 s. `Frozen at {t} s` has the same absolute basis.
**Fix:** Show `t - from` and `to - from` in the readout and `aria-valuetext`, keep the slider values absolute.

### IN-02: `CellSelects` and the pitch pick can disagree after toggling Text version

**File:** `src/watch-gym/TextAnswer.tsx:70-98`, `src/watch-gym/PitchPanel.tsx:431-445`
**Issue:** `CellSelects` keeps `col`/`row` in local state and the Selects are uncontrolled. Toggling "Text version" off and on remounts them empty while `pick` in the panel still holds the earlier cell, so "Check answer" is visible with blank-looking Selects. A tap on the pitch is also never reflected in the Selects.
**Fix:** Derive `col`/`row` from `pick` (a `cell` pick) and pass them as controlled `value`.

### IN-03: Local video with a stuck infinite duration gets no state updates

**File:** `src/watch-gym/localVideo.ts:63-71`
**Issue:** While `duration === Infinity` the handler returns before `notify()`. If a browser does not resolve the real duration after the `1e101` seek probe, `finite()` stays 0, `play()` refuses, and the bar shows nothing, with no error line (the file did not "fail").
**Fix:** After the probe seek completes (`seeked`) and the duration is still infinite, call `onFail()` so the learner gets `LOCAL_ERROR` and the reconstruction.

### IN-04: A short-session clip counts two `short-session` units

**File:** `src/watch-gym/WatchGymPlayer.tsx:229-233`, `src/routes/session/SessionEnd.tsx:30`
**Issue:** In session mode the check records a `short-session` unit, and "Finish the session" lands on `?end=1`, where `SessionEnd` records another. `units` and `minutes` grow twice for one clip. Harmless for the day count (no streak), but `units` is inflated.
**Fix:** Count the clip as `watch-gym` inside a session and let `SessionEnd` own the `short-session` unit, or skip the end-view unit when a clip already counted today.

### IN-05: `withoutConceptRefs` blanks every `concept:"x"` literal in all chunks

**File:** `scripts/lib/bundle.ts:169-175, 264`
**Issue:** The content-leak id check now ignores any quoted `concept:` value in a chunk, in every file, not only in "Where this leads" rows. A real leak that happens to be a `concept:"<unshipped-id>"` property (for example, an unshipped lesson's spec) is no longer reported by the id rule (its title still is). The scope of the exemption is wider than the documented case.
**Fix:** Restrict the strip to chunks of shipped lesson MDX (by file), or require the `ConnectRow` component name before the `concept` prop in the pattern.

### IN-06: `outcomeOf` stores only the first cell of a zone answer

**File:** `src/watch-gym/answers.ts:222-226`
**Issue:** A named-row pick ("Left wing", six cells) is stored as `choiceId` = first cell id, and an empty `cells` yields `""`, which `attemptRowSchema` (`min(1)`) refuses, so the save fails with the generic save error. The attempt cannot tell which zone was picked.
**Fix:** Store the option id for Text-version picks (`optionId` is already on the pick) and guard the empty case before building the outcome.

### IN-07: Mission-load failure is cached for the whole page life

**File:** `src/watch-gym/clipScene.ts:57-68`
**Issue:** `cache` keeps the `{ status: "error" }` result of a transient fetch failure, so "Next clip" to the same scene or a retry never refetches until a full reload. The copy says to reload, so behaviour is consistent, but a one-off dev-server hiccup poisons every later clip that shares the scene.
**Fix:** Delete the cache entry when the result is `error`.

---

_Reviewed: 2026-12-04_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
