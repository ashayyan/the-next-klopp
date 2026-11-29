# Phase 7 deferred items

## Flaky full-suite vitest run (seen in 07-03 and again in 07-04)

- **Seen:** one `npx vitest run` of the whole suite (07-04, after Task 2, 23:06 local) reported `2 failed | 2812 passed` in 2 test files. One failure sat at `record(verdicts(), "gsd-verifier/07-09", …)` followed by `expect(r.err).toBe("")`, which appears in `scripts/content/verify-content.test.ts` and `scripts/lib/content/rules/placement.test.ts`. The second failing name was not captured (only the tail of the output was kept).
- **Not reproduced:** the next three full runs (`npx vitest run`, same tree) passed with 166 files and 2814 tests, and the focused runs of `scripts/lib/content` and `scripts/content` pass.
- **Suspected cause:** a test that writes or reads the shared `content/` tree while another worker is also reading it (the suite spawns one worker per file). Not investigated further; out of scope for 07-04, which changes no verification-record code.
- **Action:** if it shows again, run `npx vitest run > file 2>&1` and record the two failing test names here.
