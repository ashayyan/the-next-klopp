---
phase: 06-learner-experience-progress
reviewed: 2026-11-29T00:00:00Z
depth: standard
files_reviewed: 155
findings:
  critical: 1
  warning: 15
  info: 14
  total: 30
status: issues_found
---

# Phase 6: Code Review Report

Reviewed in three parallel parts (A: src/progress, B: interactions/pitch/scene/content, C: routes, ui, scripts, walker, config). Finding IDs carry the part letter.

# Part A

## Phase 6 (part A): Code Review Report

**Reviewed:** 2026-11-29
**Depth:** standard
**Files Reviewed:** 37 (plus 14 read for context)
**Status:** issues_found

## Summary

Progress layer: Dexie store, FSRS adapter, export/import, day key, queue, recap and the review/progress/session routes. `npx vitest run src/progress` passes (25 files, 215 tests). The core is careful: imports are fully validated and re-serialised, transactions resolve ts-fsrs before opening, no streak keys exist. One real logic bug survives because nothing tests it: a broken regex makes the stored `lastUnit` unreadable, so the review/short-session recap cue never shows. The rest are robustness gaps around the learner's only recovery path (export/import) and a circular import.

## Critical Issues

### CR-A01: `lastUnitOf` date regex is missing backslashes, so `lastUnit` is always null

**File:** `src/progress/homeSnapshot.ts:83`
**Issue:** The pattern is `/^d{4}-d{2}-d{2}$/`, which matches the literal text "dddd-dd-dd", not a date. Every real value (`2026-11-29`) fails, so `lastUnitOf` returns `null` for every stored row. Consequences: the recap cue "Last time: you reviewed N cards" (recap.ts `cueOf`, review and short-session branch) and the "you finished X" lesson-screen branch can never fire. `cueOf` always falls through to the saved-places fallback, so a learner whose last day was reviews only (no unfinished lesson) gets either a wrong cue or no recap at all (`recap()` returns null when `cue === null`). D-38/PROG-05 is silently degraded. No test covers `lastUnitOf` (grep finds only the definition and one call site), which is why 215 tests pass.
**Fix:**
```ts
if (typeof v.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.day)) return null;
```
Add a unit test that writes a `lastUnit` row via `recordStudyUnit` and asserts `homeSnapshot().lastUnit` equals it, plus a recap test fed from `homeSnapshot` rather than a hand-built `LastUnit`.

## Warnings

### WR-A01: Circular import between `queue.ts` and `dayStart.ts`

**File:** `src/progress/queue.ts:17` and `src/progress/dayStart.ts:14`
**Issue:** `queue.ts` imports `runDayStart` from `dayStart.ts`; `dayStart.ts` imports `MAX_QUEUE`, `spreadOverflow`, `dueToday`, `inBuild` and `BuildLesson` from `queue.ts`. It works today only because every cross-use is inside a function body, never at module evaluation. Any top-level use of `MAX_QUEUE` (a default parameter, a const derived from it) would hit a TDZ error depending on which module loads first. The comment in `dueCards.ts` shows the team already split a module to avoid this kind of weight; the cycle is the same smell.
**Fix:** Move `MAX_QUEUE`, `capOf` and `spreadOverflow` (pure) into `dueCards.ts` or a new `overflow.ts`; have both `queue.ts` and `dayStart.ts` import from there and keep `queue.ts -> dayStart.ts` one-directional.

### WR-A02: Queue snapshot ids are capped at 120 chars but card ids can be 161 (store/export refuse them)

**File:** `src/progress/schema.ts:23,36` (vs `:102`, `src/schemas/lesson.ts:12-14`)
**Issue:** `queueValueSchema.ids` and `.answered` use `id` (max 120). A card id is `<lessonId>/<itemId>`, and both parts are `kebabId` (max 80), so ids reach 161 characters; `cardRowSchema.cardId` allows 240. With a long lesson id and item id, `queueOf()` fails `safeParse`, `readQueue` returns null forever, the day snapshot is never reused (the queue rebuilds on every visit and "Card 4 of 12" can change), and a profile export containing that `queue` row is refused on import as "damaged". Same family: `cardRowSchema.track` is `id` (max 120) while `lessonSchema.track` is unbounded.
**Fix:** In `schema.ts` define `const cardId = z.string().min(3).max(240)` and use it for `queueValueSchema.ids/answered`; bound `lessonSchema.track` (for example `.max(80)`) or widen `cardRow.track`.

### WR-A03: Export is never validated against the importer's schema

**File:** `src/progress/export.ts:70-100`, `src/routes/progress/BackupSection.tsx:73-85`
**Issue:** Rows are written to Dexie without Zod validation; only import validates, strictly (unknown keys refused, caps on lengths). `exportProgress` never runs the file through `progressExportSchema`. Any drift between what writers store and what the strict schema accepts (WR-A02, a `NaN` from `Math.round(report.ms)` failing `z.number().int()`, a future extra field) yields a backup that downloads fine, shows "Progress exported", stamps `lastExportAt`, and then cannot be restored. Export is the learner's only safeguard against cleared browser data (ADR 0003), so a silent unrestorable backup is a data-loss risk.
**Fix:** In `exportNow`, after `exportProgress`, run `progressExportSchema.safeParse(file)` (or `parseImport` on the serialised text). On failure keep `exportFailed` visible and do not call `markExported`. Also clamp `ms` in `attemptOf` with `Number.isFinite(report.ms) ? ... : 0`.

### WR-A04: `chosen()` has no error handling; a failed import chunk or read fails silently

**File:** `src/routes/progress/BackupSection.tsx:87-100`
**Issue:** `chosen` awaits `import("../../progress/export.ts")` and `parseImport(file)` with no `try/catch`, and the caller does `void chosen(file)`. If the lazy chunk cannot load (offline, stale deploy after a rolling release) or `file.text()` rejects outside parseImport's inner try, the learner picked a file, nothing happens, and the rejection is unhandled. `exportNow` and `replace` both handle this; `chosen` is the odd one out.
**Fix:**
```ts
try {
  const { parseImport } = await import("../../progress/export.ts");
  const result = await parseImport(file);
  if (result.ok) { replaced.current = false; setAccepted(result); setOpen(true); }
  else setFailure(result);
} catch {
  setFailure({ ok: false, reason: "not-export" });
}
```

## Info

### IN-A01: Memory-store `transaction` is not atomic and its comment is wrong

**File:** `src/progress/store.ts:260-264`
**Issue:** The comment says "no await gaps between tables: nothing else can interleave", but every memory table method is `async`, so each `await` yields to the microtask queue and two callers can interleave. A read-modify-write such as `saveLessonProgress` (get then put, to keep `finishedAt`) can lose `finishedAt` when a later checkpoint read the row before the finishing write. `applyImport` on the memory store also clears each table then bulk-puts with no rollback, so a mid-way failure leaves partial data. Only the no-IndexedDB fallback is affected.
**Fix:** Correct the comment; serialise memory transactions with a promise-chain mutex, and snapshot-and-restore the maps on failure.

### IN-A02: Import size refusal reports "not an export"

**File:** `src/progress/export.ts:176`
**Issue:** A file over `MAX_IMPORT_BYTES` (20 MB) returns `reason: "not-export"`, which the UI renders as "It isn't a The Next Klopp progress export". A large but genuine backup (a long-time learner's `attempts` and `reviewLogs`, since export has no size cap) gets a misleading message. Also, an imported `persist` setting from another browser overwrites this browser's own answer, so a stale "granted" can hide the "persist refused" line.
**Fix:** Add `{ ok: false, reason: "too-large" }` with its own sentence; drop `persist` (and `lastExportAt`) from the rows restored by `applyImport`, or re-ask `persist()` after import.

### IN-A03: Day start runs twice per home visit and `?limit` slices answered cards (necessity)

**File:** `src/progress/homeReviews.ts:17-22`, `src/progress/queue.ts:235`
**Category:** necessity
**Issue:** `remainingReviews` calls `runDayStart` and then `todayQueue`, which calls `runDayStart` again when no snapshot exists. `runDayStart` is idempotent, so the first call adds a store read and its own try/catch for nothing; `todayQueue` already owns the once-a-day start (queue.ts:203-212). Separately, `kept.slice(0, max)` takes the first `limit` ids of the snapshot including already-answered ones, so `/review?limit=3` opened after two answers shows one fresh card, then "Done". Today the recap only offers the link when no unit exists for the day, so it is not reachable from the UI.
**Fix:** Drop the explicit `runDayStart` in `homeReviews.ts`; in `todayQueue` filter `answered` out before slicing when `limit` is set.

### IN-A04: Revisiting `/session?end=1` records another short-session unit

**File:** `src/routes/session/SessionEnd.tsx:25-33`
**Issue:** The `counted` ref guards only one mount. Reload, or back/forward to the end URL, mounts a new component and writes another `short-session` unit (`units` +1, `lastUnit` overwritten, possibly with no `count`, which then hides the review cue). The day-count outcome is unaffected (a day is a row), but `units` and `lastUnit` drift.
**Fix:** Skip the write when `sessionRunner.getState().startedAt === null` (no session began in this page load) and the day already has a `lowEnergy` row, or store a one-shot marker in `sessionStorage`.

---

_Reviewed: 2026-11-29_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_


# Part B

## Phase 6 (part B): Code Review Report

**Reviewed:** 2026-11-29
**Depth:** standard
**Files Reviewed:** 47
**Status:** issues_found

## Summary

Reviewed tap-pitch, arrange-shape, pitch layer, scene captions, lesson frame, home action and schemas. Grading maths (matching, Kuhn feasibility, bitmask DP, cell frame, gap direction) traced and holds. No blockers. Six warnings, all learner-facing wording or state defects, or content-validator gaps that let an unanswerable or answer-leaking item ship. Tests were read only for reliability. Necessity pass not done: `necessity-review.md` was not loaded for this part.

## Warnings

### WR-B01: tap-pitch text version can be unsolvable, and the validator does not check

**File:** `src/interactions/tap-pitch/grade.ts:191-221`, `scripts/lib/content/rules/interactions.ts:258-302`
**Issue:** `gradeCell` for a zone answer is correct only when at least 50% of a 17.5 x 17 m cell lies inside the zone. A zone smaller than about 150 m2 therefore has no correct cell, so the text version cannot be answered correctly. `gradeZone` has the same hole: an item whose `zones[]` contains no zone that holds the spot (or whose centroid lies within tolerance) has no correct radio. `pitchItemIssues` checks only duplicate zone ids and phase order. The walker oracle would only catch this for fixtures. A keyboard or screen-reader learner would be locked out of a right answer.
**Fix:** Add to `pitchItemIssues` for `tap-pitch`: fail when `allCells().every(c => !gradeCell(item, c).correct)`, and when `item.zones` is set and `item.zones.every(z => !gradeZone(item, z.id)?.correct)`. Message: "No grid cell or zone of the text version can be correct. Enlarge the zone or add a zone that holds the spot."

### WR-B02: Out-of-range `atEvent` shows every event, including the answer, and is not validated

**File:** `src/interactions/tap-pitch/context.ts:23-24`, `scripts/lib/content/rules/interactions.ts:98-118`
**Issue:** `contextFrame` returns the whole scene at the last frame when `atEvent >= events.length`. The decision pass is then drawn before the learner answers. The docstring calls this "never hides the question", but it gives away the answer. `captionIssue` checks only `phases[].fromEvent` against the event count, never `atEvent`. `atEvent` without `scene` is also silently ignored.
**Fix:** Add a validator rule: when `item.atEvent !== undefined`, require `item.scene` and `item.atEvent < sceneEvents.length`. Keep the runtime fallback, but make it hide events (`events: []`) instead of showing all.

### WR-B03: Tapping the pitch after "Check answer" rewrites the readout

**File:** `src/interactions/tap-pitch/TapPitch.tsx:491-494, 513, 370`
**Issue:** `onPick={settle}` is passed to `TapBoard` and on to `Pitch.onPitchClick` whether or not the answer is checked. After checking, `task.place` is a no-op, but `settle` still calls `setSaid("Your answer: <cell>.")`. A click on the pitch then changes the visible `role="status"` line and the screen reader announcement to a cell the learner did not answer with. The crosshair cursor also stays.
**Fix:** `onPick={task.checked ? undefined : settle}` (and drop `[&_svg]:cursor-crosshair` when `onPick` is absent, which `TapBoard` already does). Guard `settle` with `if (task.checked) return;`.

### WR-B04: Pitch clicks are stored unclamped and unrounded

**File:** `src/interactions/tap-pitch/TapPitch.tsx:491-494`, `src/pitch/Pitch.tsx:221-225`
**Issue:** The drag, nudge and handle-tap paths clamp to the field (`runoff: 0`) and round to 0.1 m. The pitch click path does neither. A tap in the 3 m run-off stores `x = -2.37`, outside the field, with float noise. That value goes into `data-tap-pitch`, `AnswerYoursGlyph`, the cell name, and the `attempts` row (`tap`, `errorM`). The comment on `AnswerHandle` says "The answer stays on the field".
**Fix:** In `settle`, normalise: `const q = roundTenth(clampToRunoff(p, { length: 105, width: 68 }, 0)); task.place(q);` (helpers are in `src/pitch/drag.ts`).

### WR-B05: Escape after touching the unplaced handle places an answer

**File:** `src/pitch/useDraggableEntity.ts:117-124`, `src/interactions/tap-pitch/TapPitch.tsx:247-258`
**Issue:** `cancel()` calls `onMove(a.start)`. With no answer yet, the start is `CENTRE_SPOT`. Pressing on the unplaced handle and pressing Escape turns the state from "empty" to "placed" at the centre spot. "Check answer" then grades a spot the learner never chose. For the fixture item "Tap the centre mark" that grades correct.
**Fix:** In `AnswerHandle`, pass `onDragChange` to remember whether the answer existed at drag start, and on cancel restore to empty (add `clear()` to `useTapTask`) instead of placing the start position. Or ignore `onMove` calls equal to `CENTRE_SPOT` while `tap === null`.

### WR-B06: Gap wording contradicts the verdict near the tolerance edge

**File:** `src/interactions/tap-pitch/grade.ts:236-255`, `src/interactions/arrange-shape/grade.ts:151-164`
**Issue:** Distances are rounded to whole metres but graded exactly. A tap 5.3 m from a 5 m tolerance reads "Not quite" with "About 5 m beyond the spot." A disc 4.2 m out with tolerance 4 m is a callout "about 4 m from the spot" under "0 of N within 4 m". The learner sees a miss described as within the tolerance. For zone items graded by cell (`gradeCell`), a cell whose centre is inside the zone but with under 50% overlap is wrong, yet `describeGap` says "About 0 m outside the zone." and `GapLine` draws a zero-length line.
**Fix:** When `Math.round(d) <= tolerance` but `d > tolerance`, use one decimal (`d.toFixed(1)`) or say "just over". For zones with `result.errorM === 0 && !result.correct`, return "Only part of that area is in the zone."

## Info

### IN-B01: Duplicate and unused callout constants

**File:** `src/pitch/glyphs/AnswerGlyphs.tsx:20-22`, `src/pitch/glyphs/placement.ts:152,158`, `src/interactions/arrange-shape/grade.ts:21`
**Issue:** The limit 3 is defined three times (`MAX_CALLOUTS` twice, `CALLOUT_MAX`) and the 20 px balloon twice (`CALLOUT_DIAMETER_PX`, `CALLOUT_SIZE_PX`). `AnswerGlyphs.MAX_CALLOUTS` is never read. A change to one would drift from the others.
**Fix:** Keep `CALLOUT_MAX` and `CALLOUT_SIZE_PX` in `placement.ts`; import them in `grade.ts` and `AnswerGlyphs.tsx`; delete the unused export.

### IN-B02: "Number RB" wording for non-numeric labels

**File:** `src/interactions/arrange-shape/grade.ts:163`, `src/interactions/arrange-shape/ArrangeShape.tsx:58-60,84-85`
**Issue:** `shapeScene` treats labels such as "RB" or "CM" as non-numbers, but callout, selected and placed lines still say "Number RB: about 12 m from the spot." and "Number CM selected."
**Fix:** Say "Number {label}" only when the label matches `/^[1-9]\d?$/`; otherwise "{label}".

### IN-B03: Prototype-named player ids read inherited properties

**File:** `src/interactions/arrange-shape/grade.ts:63-65,118`, `src/interactions/arrange-shape/ArrangeShapeFallback.tsx:59`
**Issue:** `by[p.id] ?? ...` and `cells[p.id] ?? ...` read plain objects. A player id `constructor` passes `kebabId`, so `cells["constructor"]` returns `Object` (not nullish) and `cellCentre` yields NaN. Unlikely, and `lessons.ts` already uses `Object.hasOwn` for the same reason.
**Fix:** Use `Object.hasOwn(by, p.id) ? by[p.id] : ...`, or key by `Map`.

### IN-B04: `nameOf` can show a raw entity id to the learner

**File:** `src/scene/playback/caption.ts:17-21`
**Issue:** When an entity has no `name` or `label`, captions and the event list read "player-12 passes to player-7".
**Fix:** Fall back to `shirt number` or role, and have the content validator require a name on entities named by events.

---

_Reviewed: 2026-11-29_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_


# Part C

## Phase 6 Part C: Code Review Report

**Reviewed:** 2026-11-29
**Depth:** standard
**Status:** issues_found

## Summary

The feedback middleware is sound. `POST /__tnk/feedback` is mounted only in `configureServer` and `configurePreviewServer`, so `vite build` never contains it and the Vercel build has no endpoint. Defences checked and found correct:

- loopback socket address
- Host must equal `localhost:<running port>` or `127.0.0.1:<running port>`, which blocks DNS rebinding
- Origin absent or equal to the Host
- `application/json` only
- body capped at 16 KB, by declared length and by streamed bytes
- strict Zod record with a 1,000-character note
- file name built only from the server clock (`YYYY-MM`) and re-checked to stay inside the folder
- 5 MB file cap
- log lines sanitised

No path traversal, no unbounded read, no injection. The fixtures-only walker hooks are dropped from the study and Vercel builds by the `import.meta.env.VITE_INCLUDE_FIXTURES === "1"` constant. `dist-walker/assets/walker-hooks-*.js` is the only chunk that carries the marker. Nothing in `public/` or `dist` carries learner data or raw data, and the committed walker profiles are synthetic.

The remaining defects are hardening gaps around the walker hooks, the fixture-leak gate, repo hygiene for the export file, one wrong error message and one env edge case. No Critical issues. The necessity pass (#4100) was not run for this part.

## Warnings

### WR-C01: Walker hooks can wipe real learner progress on any origin that serves a fixtures build

**File:** `src/progress/walker-hooks.ts:56-70` (called from `src/main.tsx:18-21`)
**Issue:** `?tnk-profile=<name>` runs `applyImport`, which clears and replaces every Dexie table. The only guard is the build flag. The hooks have no check on the origin, on whether the database already holds data, or on a walker-only marker. `scripts/lib/content/select.ts` documents "a dev server for the walker" as a supported use of `VITE_INCLUDE_FIXTURES=1`. If that flag is ever set on `localhost:5173` or `localhost:4173` (the learner's real databases, per ADR 0005), one link with `?tnk-profile=fresh` silently replaces all their progress. `?tnk-now` also persists a frozen clock in `sessionStorage` for the tab, which would corrupt real day counting.
**Fix:** Refuse to seed unless the origin is a walker origin. Add the constant `WALKER_PORTS = new Set(["4174","4175"])`, then:
```ts
if (!WALKER_PORTS.has(location.port)) {
  console.warn(`${WALKER_HOOKS_MARKER}: hooks are off on this origin`);
  document.documentElement.dataset.walkerReady = "true";
  return;
}
```
The check must run before `applyClock` and `seed`.

### WR-C02: The fixture-leak gate keys on one string inside a `console.warn`

**File:** `scripts/lib/bundle.ts:80-82`, `scripts/lib/bundle.ts:201-211`
**Issue:** The only detection of the walker hooks reaching `dist/` is the substring `tnk walker hooks: fixtures build only`. It survives today only because it appears in `console.warn` calls. A later `esbuild.drop`/minifier `drop_console`, a copy edit, or the const being tree-shaken (it is exported but read only in those warns) silently disarms the gate. `check-bundle.test.ts:215-220` proves only that the marker exists in the source file. The marker is on the first-line comment of that file, so the test passes even if the built chunk no longer contains it. The built chunk name `assets/walker-hooks-<hash>.js` is a second signal that is not checked.
**Fix:** In `checkBundle`, when `!options.allowFixtures`, also flag any `assets/` file whose name matches `/walker-hooks/i`. Add a test that builds (or fakes) a chunk with that name and no marker text and expects `fixture-leak`. Keep the marker as a second, independent signal.

### WR-C03: A progress export (personal data) dropped into the repo is neither ignored nor guarded

**File:** `.gitignore`, `.vercelignore`, `scripts/lib/guard.ts` (no rule); `scripts/feedback-import.ts:2-3`
**Issue:** Export files are named `the-next-klopp-progress-YYYY-MM-DD.json` (`src/progress/backup.ts:65`) and hold every attempt, note and confusion note of the learner. The workflow `npm run feedback:import -- <export.json>` invites the learner or an agent to put the file in the repo working directory. The `.gitignore` comment states the repo is public. Nothing ignores `the-next-klopp-progress-*.json` or `tnk-progress` content, and the guard has no rule for it. A `git add .` publishes the learner's study history. The Vercel CLI deploy also uploads the working directory, since `.vercelignore` does not list it.
**Fix:** Add `the-next-klopp-progress-*.json` to both `.gitignore` and `.vercelignore`. In `scripts/lib/guard.ts`, deny any tracked `.json` whose basename matches `^the-next-klopp-progress-`. Optionally add a content check for `"format":"tnk-progress"`. The `.vercelignore` superset test will then keep the files in sync.

### WR-C04: Empty `TNK_FEEDBACK_DIR` makes the plugin write notes into the project root

**File:** `scripts/lib/feedback/plugin.ts:189`, `vite.config.ts:47`
**Issue:** `vite.config.ts` passes `process.env.TNK_FEEDBACK_DIR` straight to `dir`. The plugin uses `options.dir ?? resolve(root, "feedback")`. `??` does not treat `""` as unset, and a shell that exports the variable empty is common. `resolve("")` is the current directory, so notes land as `<cwd>/2026-12.jsonl` in the repo root. That is a location `.gitignore` does not cover, and it is exactly the folder the walker's isolation (T-06-23) exists to protect.
**Fix:**
```ts
// vite.config.ts
feedbackPlugin({ dir: process.env.TNK_FEEDBACK_DIR || undefined }),
// plugin.ts
const dir = options.dir?.trim() ? options.dir : resolve(server.config.root, "feedback");
```

### WR-C05: A failed import write tells the learner their file is "damaged"

**File:** `src/routes/progress/BackupSection.tsx:109-117`
**Issue:** When `applyImport` throws (quota, blocked database, aborted transaction) the code sets a `damaged` failure with `table: "this browser"` and `issue: "it could not write the file"`. `failureBody` then renders "Part of it is damaged (this browser: it could not write the file). Nothing was changed. Export again from the app that made it." The file is fine. The learner is told to go and re-export, and may conclude their backup is corrupt. The `ImportFailure` type has no "write failed" reason.
**Fix:** Add a reason, for example `{ ok: false, reason: "write-failed" }`, with its own copy ("Your progress could not be saved in this browser, so nothing was changed. Free some space or reload the page, then try this file again."). Do not reuse `damaged`.

## Info

### IN-C01: Walker hook failure leaves a blank page

**File:** `src/main.tsx:18-35`
**Issue:** `await applyWalkerHooks(...)` has no `try/catch`, and `void start()` has no `.catch`. If a profile fails inside `seed` (for example a `?raw` import fails), `start()` rejects, the app never renders and `data-walker-ready` is never set. A walker test then times out on `waitForFunction` with no hint of the cause. This affects the fixtures build only.
**Fix:** Wrap the hooks call in `try/catch`, `console.error` the failure, and always continue to render. Set `walkerReady` in a `finally`.

### IN-C02: Walker server reuse can send test notes to the real `feedback/` folder

**File:** `playwright.walker.config.ts:25-28`
**Issue:** `reuseExistingServer: !ci` accepts any server already on 4174. If one was started by hand without `TNK_FEEDBACK_DIR`, the feedback specs write into the learner's real `feedback/` folder. The `afterEach` listing check then fails, but only after the pollution.
**Fix:** In `feedback.spec.ts`, probe the server first (post one note and look for it in `WALKER_FEEDBACK_DIR`) and `test.skip` or fail before saving anything real. Alternatively set `reuseExistingServer: false` for the feedback project.

### IN-C03: Wide guard exemption for the feedback source folder

**File:** `scripts/lib/guard.ts:126-128`
**Issue:** The `feedback/` denial is skipped for every path under `scripts/lib/feedback/`. A `.jsonl` or `.json` file of notes placed there passes the guard, and `!scripts/lib/feedback/` in `.gitignore` also un-ignores the whole folder.
**Fix:** Exempt only source extensions (`.ts`) in that folder, and keep denying `.jsonl`/`.json` there.

### IN-C04: `feedback:import` de-duplication and newline edge cases

**File:** `scripts/feedback-import.ts:16-18`, `scripts/feedback-import.ts:104-108`
**Issue:**
- (a) The key is `id|createdAt`, and rows repeated inside one export are not de-duplicated against each other. Only rows already in the file are skipped.
- (b) After a fresh profile or an import, Dexie ids restart, so the same note can be appended twice.
- (c) `appendFileSync` assumes the month file ends in `\n`. A half-written last line (crash) glues the next record onto it and corrupts both lines.
**Fix:** Add each fresh row's key to `known` as it is queued. Key on `createdAt|note` instead of the id. Prefix `\n` when the existing file is non-empty and does not end in a newline.

### IN-C05: Brittle or vacuous walker assertions

**File:** `tests/walker/resume.spec.ts:73`, `tests/walker/home.spec.ts` (welcome-back test, `expect(text).not.toContain("8")`), `tests/walker/lesson-runtime.spec.ts:184`
**Issue:**
- (a) `waitForTimeout(300)` in "an explicit ?step= wins" does not wait for the checkpoint. If it never lands, the test still passes, so it proves nothing.
- (b) `not.toContain("8")` on the whole `main` text fails for any lesson title or heading containing the digit 8, and it is a stand-in for "no day count".
- (c) The 1.2 s sleep for "never ticks" is acceptable but slows the suite.
**Fix:**
- (a) Poll `savedRow` for `see-the-pitch` before navigating.
- (b) Assert the absence of `/\b8\b|\bdays?\b/` inside `[data-recap]` only, or compare against the number of days computed from the profile.

### IN-C06: Oracles share the grader code with the component

**File:** `tests/oracles/tap-pitch.ts:20-24`, `tests/oracles/arrange-shape.ts:13-24`
**Issue:** Both oracles answer with `grade.ts`, `cells.ts` and `match.ts` imported from `src/`. This is a documented choice (T-06-26), and the wrong-answer cases are covered in `tap-pitch.spec.ts` and `pitch-answers.spec.ts`. A bug in the shared grader (for example a wrong tolerance or matching error) makes the oracle and the app agree and still pass. Only the hand-picked wrong-answer specs would catch it.
**Fix:** Pin independent expectations in the specs, for example a literal metre tolerance and an exact distance for one known wrong tap, rather than values derived from `grade.ts`.

---

_Reviewed: 2026-11-29_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
