# Phase 7 deferred items

## Flaky full-suite vitest run (seen in 07-03 and again in 07-04)

- **Seen:** one `npx vitest run` of the whole suite (07-04, after Task 2, 23:06 local) reported `2 failed | 2812 passed` in 2 test files. One failure sat at `record(verdicts(), "gsd-verifier/07-09", …)` followed by `expect(r.err).toBe("")`, which appears in `scripts/content/verify-content.test.ts` and `scripts/lib/content/rules/placement.test.ts`. The second failing name was not captured (only the tail of the output was kept).
- **Not reproduced:** the next three full runs (`npx vitest run`, same tree) passed with 166 files and 2814 tests, and the focused runs of `scripts/lib/content` and `scripts/content` pass.
- **Suspected cause:** a test that writes or reads the shared `content/` tree while another worker is also reading it (the suite spawns one worker per file). Not investigated further; out of scope for 07-04, which changes no verification-record code.
- **Action:** if it shows again, run `npx vitest run > file 2>&1` and record the two failing test names here.

## 07-09 placement record not written (needs an Opus run)

- **Why open:** the 07-09 executor ran as Sonnet. `scripts/content/verify-content.ts --record placement` refuses any non-Opus model (placement holds hard facts), and recording `claude-opus-5-5` from a Sonnet run would be a false attestation. So `content/placement/verification.json` is not written and `placement.json` stays `draft`.
- **Done in 07-09 (commit eeaeb05):** every one of the 25 claims was checked against a source page fetched on 2026-11-30. Four claims were not supported by the cited page and were fixed: `formation-first-number` and `formation-adds-to-ten` now cite `src-wikipedia-formation-association-football` (the FourFourTwo page never states the notation rule); `half-space-where` and `half-space-tap` now cite the new JIT source `src-spielverlagerung-half-space` (the two home pages only list "Half-Space" in a menu), and the tap answer line now names its lane edges (Law 1: 16.5 m and 5.5 m from the posts, so y 13.84 to 24.84).
- **Next step:** re-run plan 07-09 Task 2 with an Opus executor (`--model claude-opus-5-5`). The Opus verifier should re-fetch the sources and judge them itself; the Sonnet pass found all 25 claims supported after the fixes.
- **Caveats for the Opus pass:** `post-match-work` and `hot-debrief` rest on a World Rugby page (the claim is about performance analysts in general, the learner text does not say rugby). `tracking-data-offball` cites broadcast tracking (players off camera are extrapolated). `half-space-tap` bounds are the lesson's stated convention, not a source's. PFSA and Spielverlagerung licence fields are still `unknown`.
