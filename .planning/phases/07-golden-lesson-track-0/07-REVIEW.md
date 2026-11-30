---
phase: 07-golden-lesson-track-0
reviewed: 2026-11-30T00:00:00Z
depth: standard
files_reviewed: 149
findings:
  critical: 2
  warning: 17
  info: 14
  total: 33
status: issues_found
---

# Phase 7: Code Review Report

Reviewed in three parallel parts (A: placement, progress, interactions, content/mdx, pitch, schemas; B: routes, ui, roles; C: scripts, content rules, verify-content, schemas, walker specs, oracles). Finding IDs carry the part letter. CR-A-01 and CR-B-01 are the same /goals data-loss bug seen from the model and the page; fix once.

# Part A


# Phase 07 Part A: Code Review

Base 77fe1be, branch gsd/phase-07-golden-lesson-track-0. Placement classify/state/store, progress schema,
interactions (pitch-size, loop-steps, app-replica, tap-pitch placement mode), lesson runtime skip=quick and
schemas were read in full. No secrets, no eval/innerHTML, no learner data in the files. Dexie writes for
placement are transactional and validated; import/export rows are covered by schema + tests. The known
suspect (07-14 goals plan) is a real data-loss bug.

## Critical Issues

### CR-A-01: Goals "when or where" text is not stored until an action is picked, yet the page says "Saved on this computer."

**File:** `src/routes/goals/model.ts:80-82`, `src/progress/schema.ts:112-117` (also `src/routes/goals/IfThenPlan.tsx:67-85`, `GoalsPage.tsx:109-116,239-247`)
**Issue:** Decision: real data-loss bug, small blast radius, but silent and misreported.
`goalsOf` writes `plan` only when `form.action !== ""`, because the schema requires `action`. The "When or
where" field comes first in the plan row and its blur / 600 ms autosave runs `writeGoals`, which succeeds (the
other fields are valid), so `onSaved` fires and the toast "Saved on this computer." shows. The typed `when`
is not in the stored value. Leaving the page, reloading or a crash then loses it. The same happens in
reverse: choosing "Not chosen" in the action Select (offered on purpose, `IfThenPlan.tsx:30`) deletes the
whole stored plan including a `when` the learner typed earlier; the in-memory form still shows it until
reload. The comment in `goalsOf` says this is intended ("the stored plan needs one"), but the UI confirms a
save that did not include the text, and the natural fill order (when, then action) hits it.
**Fix:** Make the stored plan hold either field: in `goalsValueSchema` use
`plan: z.strictObject({ when: z.string().max(60), action: z.enum(GOAL_PLAN_ACTIONS).optional() }).optional()`
(additive, old rows still parse), and in `goalsOf` emit `plan` when `when.trim() !== "" || action !== ""`:
```ts
const when = form.when.trim().slice(0, PLAN_WHEN_MAX);
...(when !== "" || form.action !== ""
  ? { plan: { when, ...(form.action !== "" ? { action: form.action } : {}) } }
  : {}),
```
Update `formOf` (`goals.plan?.action ?? ""` already tolerates absence), the goals tests, and any JSON Schema
mirror of the goals row. `planReady` already waits for both fields, so the preview is unchanged.

## Warnings

### WR-A-01: `?skip=quick` leaves a dead "Finish lesson" button on any screen after the last lock-in screen

**File:** `src/content/runtime/LessonFrame.tsx:380` (with `src/content/runtime/stages.ts:525-528`, `LessonFrame.tsx:575-580`)
**Issue:** `last = index === finishIndex(steps, skipQuick)`. With `skip=quick` and a lesson whose lock-in is
followed by a connect screen, `finishIndex` is the lock-in index. If the learner is on a later screen
(manual `?step=<connect>&skip=quick`, a bookmarked quick link, or any navigation that keeps the param),
`last` is false, `ctaLabel` returns "Finish lesson" because it is the final screen, and `onNext` runs
`goTo(index + 1)`, which returns silently as there is no next step. The button does nothing and the lesson
can never be finished from that screen.
**Fix:** `const last = index >= finishIndex(steps, skipQuick);` and drop the redundant
`last ? "Finish lesson" : ctaLabel(...)` branch or keep it; both then agree with `onNext`.

### WR-A-02: `pitch-size` marks itself done on mount when `start` is clamped or off-grid

**File:** `src/interactions/pitch-size/PitchSize.tsx:333-345`, `src/interactions/schemas.ts` (`pitchSizeProps.start`)
**Issue:** The initial size is `clampSize(start, snap)` but `moved` compares against the raw `start`. Any
schema-valid `start` that clamping or snapping changes (for example `{ length: 90, width: 90 }`, which is
inside both ranges but not Law 1 because touchline must be longer; or `snap: 2` with an odd start) makes
`moved` true on first render, so `onDone` fires at once and the touch task is skipped with no interaction.
The shipped lesson uses 90 x 45, so this is latent, but the schema accepts the bad input without complaint.
**Fix:** Compare against the clamped start and validate it:
```ts
const origin = useMemo(() => clampSize(start, snap), [start.length, start.width, snap]);
const moved = size.length !== origin.length || size.width !== origin.width;
```
and add a `.refine((p) => !p.start || p.start.length > p.start.width, ...)` to `pitchSizeProps`.

### WR-A-03: Placement "Not sure yet" in the text-version tap-pitch keeps the learner's earlier pick and shows it as wrong

**File:** `src/interactions/tap-pitch/TapPitchFallback.tsx:181` (compare `TapPitch.tsx` placement `skip`, which clears first)
**Issue:** The main component's `skip` calls `task.clear()` before `task.show(null)`, so a spot placed before
"Not sure yet" is not taken as an answer. The fallback's `skip` is only `task.show(null)`. `zoneId`, `col`
and `row` are separate local state and stay set, so after "Not sure yet" the zone radio marks the earlier
choice "incorrect" (cross icon, `data-answer="incorrect"`) and the readout still says "Your answer: X." The
stored cell is N, so the screen contradicts the saved answer and the placement popover line, and shows a
"wrong" mark the D-19/D-21 copy rules say must not appear for a not-sure answer.
**Fix:** Clear the local picks first and remount the uncontrolled Selects:
```tsx
skip: () => { setZoneId(null); setCol(null); setRow(null); setPickKey((k) => k + 1); task.show(null); },
```
(give the two `Select`s `key={pickKey}`), or render the reveal state from `task.state.shown` so no pick is
marked when the answer was skipped.

### WR-A-04: A concept is classified Known or New from one answered item, so a half-finished part can raise the quick-check offer

**File:** `src/placement/state.ts:80-92`, `src/placement/classify.ts:28-33`, `src/placement/offer.ts:12-13`
**Issue:** `latestCells` collects only items that have an answer. Each concept has two adjacent items
(`content/placement/placement.json`), so after question 1, 3 or 5 of a part one concept has a single cell. A
single `S` gives `known`, a single `W`/`N` gives `new`. D-20 defines Known as "every item correct and sure".
`quickCheckStepFor` does not check that the part is finished, so a learner who answers three sure answers
and presses "Stop for now" can see "Skip to the quick check" on lessons whose concept is only half checked
(the map is labelled provisional, the lesson offer is not). The offer hides nothing, so impact is moderate.
**Fix:** Pass the expected item count per concept and return `not-checked` (or `shaky` for the offer) while a
concept has fewer answered cells than items:
```ts
export function classifyConcept(cells: readonly Cell[], expected = cells.length): ConceptState {
  if (cells.length === 0) return "not-checked";
  if (cells.length < expected) return cells.every(c => c === "W" || c === "N") ? "new" : "shaky";
  ...
}
```
and have `latestCells`/`conceptStates` supply the item count; at minimum make `quickCheckOffer` require
`views[concept].answered === views[concept].total`.

## Info

### IN-A-01: `pitch-size` drag ignores the `snap` prop

**File:** `src/interactions/pitch-size/PitchSize.tsx:163`
**Issue:** `constrain: (p) => constrainCorner(p)` always uses a 1 m step while the steppers and `clampSize` use `props.snap`. With `snap > 1` a drag or arrow nudge lands on values the steppers cannot produce.
**Fix:** `constrain: (p) => constrainCorner(p, snap)` (pass `snap` into `CornerHandle`).

### IN-A-02: Part size 6 is duplicated as a bare constant in the store

**File:** `src/placement/store.ts:44` (`REBUILD_PART_SIZE = 6`), `src/placement/copy.ts` (`QUESTIONS_PER_PART = 6`)
**Issue:** Two sources for one fact; a part size change would make log rebuild mark parts finished or in progress wrongly. `rebuildPlacement` also marks a part "finished" when six items are answered even if the learner never pressed "Finish this part".
**Fix:** Move the constant to a tiny shared module (for example `placement/sourceIds.ts` style plain file) and import it in both; document the finished-status approximation in the rebuild doc comment.

### IN-A-03: `readPlacement` writes the rebuilt row outside a transaction

**File:** `src/placement/store.ts:157-168`
**Issue:** The read, the rebuild from `attempts` and `writePlacement` are three separate steps. If an answer is recorded between the read and the write (row corrupt at the time), the rebuilt older value overwrites the newer row. The attempt stays in the log, so the next unreadable-row rebuild recovers it, but the row is stale meanwhile. Only reachable when the stored row is already invalid.
**Fix:** Do the repair inside `target.transaction` using `valueIn` and a `settings.put`, as `changeValue` does.

### IN-A-04: `TRACK_ZERO` is defined twice

**File:** `src/content/homeAction.ts:271`, `src/content/browse.ts:155`
**Issue:** The same `"t00-start-here"` literal in two modules that already share imports. A rename updates one and silently breaks the placement offer or the Track 0 rows.
**Fix:** Export one constant (from `browse.ts` or `tracks.ts`) and import it in `homeAction.ts`.

---

_Reviewed: 2026-11-30_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_


# Part B


# Phase 7 Part B: Code Review Report

Scope: files in r7b.txt (routes, goals, start, tracks, roles, ui). Read-only. Part A items (virtual module, content plugin, store internals) only touched where Part B depends on them.

Draft-title leak check: no draft lesson title or id reaches a route chunk. `roleLessons` is filtered to `status === "shipped"` and non-fixture (scripts/lib/content/start.ts:116,133). The footer tour link and `home` tour id come from `appTour` build data, not literals. `LessonPage` "unknown lesson" copy names no title. Clean.

## Critical Issues

### CR-B-01: /goals loses "When or where" typed without an action (suspect confirmed, real)

**File:** `src/routes/goals/model.ts:80-82` (also `src/progress/schema.ts:112-118`, `src/routes/goals/GoalsPage.tsx:239-247`)
**Issue:** `goalsOf` drops `plan` entirely while `action === ""`, because the stored schema requires `action`. A learner who types "After dinner" and blurs (or waits 600 ms) triggers a save that writes no plan. The field keeps the text on screen, the first-save toast "Saved on this computer." fires, and a reload shows an empty field. The same loss happens if the learner later sets the action back to "Not chosen yet": the typed `when` is discarded on the next save. The page promises "Every field saves on change". The unit test (`goals.test.tsx:184`) pins this as intended behaviour, but it is a silent data loss with a false confirmation, on the page whose job is persistence.
**Fix:** Let a plan exist without an action. In `progress/schema.ts` make `action` optional (`action: z.enum(GOAL_PLAN_ACTIONS).optional()`) and mirror it in the JSON schema. Then in `goalsOf`:
```ts
...(form.action !== "" || form.when.trim() !== ""
  ? { plan: { when: form.when.trim().slice(0, PLAN_WHEN_MAX), ...(form.action !== "" ? { action: form.action } : {}) } }
  : {}),
```
and `formOf` already reads `plan?.when` and `plan?.action ?? ""`. Anything that reads `goals.plan.action` (grep `plan.action` in src/progress and home) must tolerate absence. If the schema must stay, at minimum do not show the confirmation toast for a save that dropped text, and say so under the field.

## Warnings

### WR-B-01: Unknown stored role ids are erased by the next save

**File:** `src/routes/goals/model.ts:50-57`, `src/routes/goals/GoalsPage.tsx:118-128`
**Issue:** `formOf` drops `primaryRole` and `secondRole` when the id is not in `ROLES`. `ROLES` is empty whenever the build leaves the role cards out (draft file in study or Vercel build, `roleCardsSelected === false`) and also after a JSON import from a newer build with an added role. The form then holds `primary: ""`. Any later autosave (typing in "why", picking a plan action, ticking a PFSA course) calls `writeGoals(goalsOf(form))`, which overwrites the stored row without the learner's target role. The learner never touched the role Select. Data loss on a build difference.
**Fix:** Keep the raw stored ids in the form state (for example `storedPrimary`, `storedSecond`) and write them back unchanged when the Select was not changed and `ROLES` is empty or lacks the id. Or disable all goals autosave when `ROLES.length === 0`.

### WR-B-02: Pending text save is lost on tab close or reload

**File:** `src/routes/goals/autosave.ts:104-124`
**Issue:** The doc comment says a waiting save "is flushed when the page closes". The only flush is the effect cleanup (`useEffect(() => () => autosave.flush(), ...)`), which runs on route unmount, not on tab close, window close, or hard reload. Text typed in the last 600 ms before closing the tab (no blur) is lost. Typing "why" and pressing Ctrl+W or F5 is a normal path.
**Fix:** In `useAutosave`, also flush on `pagehide` and on `visibilitychange` to `hidden`:
```ts
useEffect(() => {
  const flush = () => autosave.flush();
  const onHide = () => { if (document.visibilityState === "hidden") flush(); };
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", onHide);
  return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onHide); flush(); };
}, [autosave]);
```
IndexedDB writes started at `pagehide` normally finish; state it is best effort.

### WR-B-03: Review loader reports "No reviews today" when a lesson spec chunk fails to load

**File:** `src/routes/review/ReviewPage.tsx:56-67` (same shape at `src/routes/session/SessionPage.tsx:113-120`)
**Issue:** `loadLessons` can reject (network drop, stale chunk after a Vercel deploy). It sits inside the loader `try`, so the `catch` returns `{ cards: [], lessons: [] }`. The learner is told there is nothing due, and the Session loader returns `mode: "empty"`. Due cards exist, and the "done for today" state may also count as study progress. Before 07-19 the page could not fail this way; the new lazy read adds the failure mode but reuses the old silent catch. `loadLesson` also deletes its cache entry on failure, so a retry would work, but nothing offers one.
**Fix:** Let a spec-load failure reach the route `ErrorBoundary` (which already says the chunk failed and offers reload) by moving `loadLessons` out of the `try`, or return a distinct `{ failed: true }` and render the existing "couldn't load" panel with a reload action.

### WR-B-04: PFSA card can save and skip at once

**File:** `src/routes/start/PfsaCard.tsx:61-67,104`
**Issue:** While `save` runs (`busy`), only the primary shows `loading`; the quiet "Skip this question" button stays enabled. Pressing it during the save stores `SKIPPED_ANSWER` over (or before) the answer, and `onDone` runs twice. The learner loses the answer they just gave.
**Fix:** `<Button variant="quiet" disabled={busy} onClick={skip}>` and early-return in `skip`/`save` when `busy`.

### WR-B-05: Goals page can stay disabled forever if the read ever rejects

**File:** `src/routes/goals/GoalsPage.tsx:118-132`
**Issue:** `Promise.all([readGoals(), readPlacement()]).then(...)` has no `.catch` and no `finally`. Both helpers are documented "never throws", so this is latent, but `setLoaded(true)` is the only way out of "Loading…" with every field disabled, and a future change to either helper (or an unexpected throw from `formOf`/`fromAnswer`) leaves the page permanently dead with an unhandled rejection. Roles page has the same one-way gate (`goals === null`).
**Fix:** Add `.catch(() => {})` plus a `finally`-style `setLoaded(true)` with the empty form, so the page degrades to empty fields (the save error line then tells the learner if writes fail).

## Info

### IN-B-01: `planReady` and `PLAN_WHEN_WORD` are unused in production code

**File:** `src/routes/goals/model.ts:138`, `src/routes/goals/copy.ts:25`
**Issue:** `planReady` is only used by a test; `IfThenPlan.tsx:56` re-implements the same rule inline. `PLAN_WHEN_WORD` is unused anywhere. Two copies of one rule can drift.
**Fix:** Use `planReady` in `IfThenPlan` (pass the form or its two fields) and delete `PLAN_WHEN_WORD`.

### IN-B-02: Role announcement does not repeat when the same role is chosen again

**File:** `src/routes/roles/RolesPage.tsx:88-95`
**Issue:** `setAnnounce(showing(title))` sets identical text for the same role, so a live region does not speak it. In list view, re-opening the same row after closing it announces nothing.
**Fix:** Clear before set (`setAnnounce("")` then set in a `requestAnimationFrame`/second state tick), or append a zero-width suffix that alternates.

### IN-B-03: Role Map error body speaks to a developer

**File:** `src/roles/copy.ts:19`
**Issue:** "Run npm run validate to see which line is wrong" is shown to the learner on the page when cards are missing. In the Vercel study build there is no terminal to run it in.
**Fix:** Keep the validate hint for `import.meta.env.DEV`; show "The Role Map is not available in this build." otherwise.

### IN-B-04: Unstable `citations` array rebuilds the source scope every render

**File:** `src/routes/start/PfsaCard.tsx:72`
**Issue:** `citations={[source]}` creates a new array each render, so `StartScope`'s `useMemo` never hits and every chip consumer re-renders with a new context value. `GoalsPage` memoises its own list correctly.
**Fix:** `const citations = useMemo(() => [source], [source]);`

---

_Reviewed: 2026-11-30_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_


# Part C

# Phase 07 part C: Code Review Report

**Reviewed:** 2026-11-30
**Depth:** standard
**Base:** 77fe1be .. HEAD (gsd/phase-07-golden-lesson-track-0)
**Files reviewed:** 42 (scripts, content rules, verify-content, check-frozen, schemas, oracles, walker manifest and profiles)
**Status:** issues_found

## Summary

No script in scope fetches anything over the network. check-frozen spawns git with an argument array and no shell. build-fixtures spawns node by path with no shell. Windows paths with spaces are handled correctly (join of split segments, no string-built commands, the CI smoke job uses "klopp checkout").

The weak spots are in the verification gates. A content record (placement, role cards) is self-attested and structurally checked, not authenticated. Several checks that exist for lesson records were not carried over to content records. The Vercel build does not run the validator. One cited source forbids automated access, and its verification record carries an automated-looking `fetchedAt`.

No Critical items. 8 warnings, 6 info.

## Critical Issues

None.

## Warnings

### WR-C-01: Verification record for a registry source with `automated_access: no` was written with an automated-fetch timestamp; verify-content has no guard for it

**File:** `scripts/content/verify-content.ts:162-176, 228-287`; `content/placement/verification.json` (claim `pfsa/courses`)
**Issue:** `src-pfsa-course-list` has `license.automated_access.value = "no"` (ToS forbid robots and scrapers, "re-check by hand in a browser"). The committed record has `pfsa/courses` with `fetchedAt: 2026-11-29T21:58:09Z`, byte-identical to the 15 other placement claims. The registry commit that read the ToS (835c858) is dated 2026-11-30 01:10 +0300, which is 22:10Z, after the fetch. A batched, identical timestamp points at one automated pass that also hit the forbidden source. `sourceInfo()` exposes only `derivative`, never `automated_access`. `refusals()` never reads it. So the tool can neither warn the verifier nor refuse. The project constraint (CLAUDE.md "respect each dataset's license and ToS") is unenforced here.
**Fix:**
- Add `automatedAccess` to `sourceInfo` and to the worksheet, so the verifier sees it.
- In `refusals`, for a verdict whose registry `license.automated_access.value === "no"`, require an explicit `--manual-check <sourceId>` flag. Otherwise refuse with "this source forbids automated access; read it by hand and pass --manual-check".
- Re-do the `pfsa/courses` verification by hand and re-record it.

### WR-C-02: A content record is self-attested; the validator cannot tell a forged or hand-edited record from a real one

**File:** `scripts/content/verify-content.ts:301-330`; `scripts/lib/content/rules/placement.ts:204-282`; `scripts/lib/content/rules/role-cards.ts:253-333`; `scripts/lib/content/contentHash.ts:21-27`
**Issue:** `--verifier` and `--model` are free strings. The only checks are `sameActor` (role part before "/", trailing `-n` dropped) and `^claude-opus-\d`. Nothing ties the record to a distinct run. The hash recipe is public and exported, so an author can write `verification.json` by hand with `contentFileSha256()`, `verifier: "gsd-verifier/x"` and `claude-opus-5-5`, and `placement-verified` passes. The passage is hashed and never stored, so no one can re-check later. `fetchedAt` and `verifiedAt` are never compared with each other or with now. A `fetchedAt` after `verifiedAt` or in the future passes, and so does a 2020 date. This is the stated "separate verifier" gate, so the answer to "can a lesson ship with a forged record?" is yes.
**Fix:** Add cheap independent evidence in CI, in the same place as the other guards:
- (a) Add a guard that the commit which last changed `verification.json` has a different git author or committer identity than the commit that last changed the content file.
- (b) In the validator, require `fetchedAt <= verifiedAt <= now` and `verifiedAt >=` the content file's last-commit time.
- (c) Document the residual trust in `docs/decisions/`.

### WR-C-03: `excerpt-length` (25-word cap and quote-licence check) is not applied to content records

**File:** `scripts/lib/content/rules/shippable.ts:283-298` (lessons only); `placement.ts:204-282`; `role-cards.ts:253-333`
**Issue:** `excerptLength` reads `ctx.verification`, which is the per-lesson map. `placementVerified` and `roleCardsVerified` never call `excerptProblems`. The limits are enforced only inside `verify-content --record`. A record edited by hand, or written by any other route, can hold a 300-character verbatim quote from a source whose licence says `derivative: no`, and it still validates and ships. Schema max is 300 characters, not 25 words.
**Fix:** In both `*-verified` rules, add `for (const rec of record.claims) for (const m of excerptProblems(rec, ctx)) gate(found.file, at(rec.claimId), m)`. Give them their own rule id (`content-excerpt`), or reuse `excerpt-length`.

### WR-C-04: The verbatim-quote check only fires when the excerpt equals the whole passage, so it cannot catch a quote lifted from a longer passage

**File:** `scripts/lib/content/rules/shippable.ts:275`
**Issue:** `excerptSha256(claim.excerpt) === claim.excerptSha256` is true only if the stored excerpt is the entire hashed passage. A verifier who hashes the full page text and stores a 20-word verbatim sentence from it is never flagged, even for `derivative: no` sources such as the PFSA page. The control name promises more than it does. Placement and role records now rely on it for 79 claims.
**Fix:** Either state the limit in the rule message and docs, or hash the passage at sentence granularity in the worksheet (require the verifier to submit the supporting sentence as `passage`, not the page). Add a test that a quote from a longer passage is rejected.

### WR-C-05: Placement item claim text omits the wrong options, so a second correct answer is never verified

**File:** `scripts/lib/content/contentClaims.ts:38-48`
**Issue:** For a choice item the claim is "Question ... Correct answer: <label>. Shown ...". The two distractors are neither in the claim text nor in the worksheet. A placement item whose "wrong" option is also true, or which is ambiguous, cannot be caught by the Opus verifier, because it never sees the distractors. A tap-pitch polygon is reduced to its bounding box (lines 33-35). An L-shaped or triangular zone is verified as the full rectangle. Both are hard-fact risks for a scale that places the learner.
**Fix:** Add the options to the claim text, as "Options: a) ..., b) ..., c) ...; only <x> is correct". Describe a polygon by its vertices. Both changes alter the claim text only, so the record claim ids stay valid.

### WR-C-06: `build:vercel` does not run the content validator; the shippable and verification gates depend on CI branch protection alone

**File:** `package.json:13`; `vercel.json:5`
**Issue:** Vercel runs `vite build && node scripts/check-bundle.ts`. Neither runs `scripts/validate-content.ts`. So a `shipped` lesson with a stale or missing `verification.json`, or a shipped placement or role-cards file with a stale hash, still builds and deploys. `check-bundle` reads the committed `content/lesson-manifest.json` for its leak titles and ids. Freshness of that file is verified only by the validator. A stale manifest weakens the content-leak gate silently. Everything rests on required checks (ADR 0007) and Vercel's Git integration waiting for them.
**Fix:** `"build:vercel": "node scripts/validate-content.ts && vite build && node scripts/check-bundle.ts"` (all node scripts, so it stays Windows-safe).

### WR-C-07: App-meta exemption from the roles/competencies gate is keyed on emptiness, so an untagged football concept exempts a lesson

**File:** `scripts/lib/content/rules/shippable.ts:123-136`
**Issue:** `needsRoles` returns false when every concept has empty `roles` and `competencies`. In `research/concept-map.json`, `short-sessions-first` (track `t04-watch-gym`) has both lists empty, as do the four t00 app concepts. A lesson on a t04 concept with no tags would ship without roles or competencies. The comment says "app-meta", but the code tests only "empty". An unfinished concept map entry is indistinguishable from a deliberate one.
**Fix:** Require an explicit marker (`"appMeta": true` in the concept entry), or restrict the exemption to `concept.track === "t00-start-here"`.

### WR-C-08: `loop-steps` `source`, `stepId` and `scene` are never validated by `npm run validate`; the interaction comment says the validator checks them

**File:** `scripts/lib/content/rules/interactions.ts:172-174`; `src/interactions/loop-steps/stages.test.ts:34-36`
**Issue:** `loopStepsIssue` checks stage order and word count only. `source` (a lesson id) and `stepId` (a step of that lesson, with a matching `stage`) are checked only by a unit test over the committed lessons. A lesson that sets a dangling `source` or `stepId` passes validate, and the failure reaches the learner at runtime. `unknown-ids` does not cover it.
**Fix:** In `contextIssue`, resolve `props.source` against `ctx.lessons`. Check that every `stepId` exists in that lesson's `steps` with the same `stage`, and that the `scene` data ref is listed.

## Info

### IN-C-01: Role-card claim text depends on role titles from `research/roles.json`, which are outside the content hash

**File:** `scripts/lib/content/contentClaims.ts:99-123`; `scripts/lib/content/contentHash.ts:19-26`
**Issue:** The claim text reads `Role "<title>"`, taken from `roles.json`. Renaming a title changes what the verifier read, but `contentSha256` does not change, so the record is not stale. Registry URL and excerpt changes are caught by `bindingProblems`. Title changes are not.
**Fix:** Include the title map in the hashed material for `role-cards`, or hash the generated claim texts.

### IN-C-02: Frozen placement ids cover part and item ids only, not option ids

**File:** `scripts/check-frozen.ts:100-114`
**Issue:** Stored placement attempts keep `choiceId` (for example "b"). Renaming or reordering option ids in a shipped item silently re-grades stored results. The content-hash gate forces a re-verify but allows the change.
**Fix:** Freeze `itemId/optionId` pairs (additive-only), or document that option ids are immutable once shipped.

### IN-C-03: `verify-content --record` can throw an unformatted ZodError

**File:** `scripts/content/verify-content.ts:301-330`
**Issue:** `verifier` is only trimmed. An empty string or a string over 120 characters passes `refusals`, then `contentVerificationSchema.parse` throws an uncaught stack trace instead of a "refused" line and exit 1/2. `--verdicts` is resolved against cwd while the record is written under `--root`.
**Fix:** Use `safeParse`, print the first issue and return 1. Validate `verifier` and `model` length before `refusals`.

### IN-C-04: `MAX_KEYS_PER_POSITION = 10` makes the answer-position rule nearly unable to fail

**File:** `scripts/lib/content/rules/placement.ts:31, 142-149`
**Issue:** With about 22 choice items over three positions, 10/10/2 passes. The rule exists to keep the key from clustering.
**Fix:** Cap at `ceil(choiceCount / 3) + 1`, about 9, or compare against the spread.

### IN-C-05: The Track 0 activities list ships unconditionally, so a build that leaves placement or role cards out still lists their routes

**File:** `scripts/lib/content/vite-plugin.ts:505-512` (`entries: files.activities.activities`)
**Issue:** `activities.json` has no status and no `selectContent`. If placement or role cards are draft (study build), the Track 0 page lists "/start/placement" or "/roles" with the page missing. check-bundle's content-leak rule covers lesson titles and ids only. Placement and role-card strings are protected by `selectContent` alone, with no bundle gate.
**Fix:** Filter activities by route availability in `buildModuleData`. Extend `check-bundle` to scan for a few distinctive strings or ids of any non-`shipped` placement or role-cards file.

### IN-C-06: Oracles agree with the model they test

**File:** `tests/oracles/pitch-size.ts:129-135`; `tests/oracles/loop-steps.ts:35-39`
**Issue:** `assertDone` for `pitch-size` compares the readout to `sizeLabel(TARGET)` and `k17Line(TARGET)`, imported from the component's own model. A wrong threshold in `model.ts` passes the oracle, as the header comment intends. Both oracles also lean on the component's own `data-done` flag. They would not catch a regression that is self-consistent in `src`. The `?? "Connect it"` fallback in `loop-steps` is the only independent literal.
**Fix:** Pin one independent literal per oracle, for example the K.17 text for 105x68 and the eight stage names. The `model.test.ts` files should hold the same pin.

---

_Reviewed: 2026-11-30_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
