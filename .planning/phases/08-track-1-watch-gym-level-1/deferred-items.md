# Phase 8 deferred items

## From 08-03 (orchestrator note)
- Moment facts in `pipeline/clips/moments.json` were written from memory of public records, not read from the raw zips. A wrong anchor fails the learner's run with one message listing every unresolved moment; fix at 08-30.
- The moments data version re-ids the City goal (`wyscout-2499754-city-liverpool-sane-goal` vs published `wyscout-2499754-sane-goal`). 08-30 must resolve scenes across versions or re-point missions.
- The recipe and its 17 pytest tests are unexecuted until the CI `pipeline` job at the phase PR (08-29 merge condition).

## From 08-04
- `SceneLegend` does not pass the new `lawGlyphs` / `boardGlyphs` props yet; the first interaction plan that draws ADR 0023 marks must add them.
- REQUIREMENTS: 08-04 marked T1-02 complete early; orchestrator reverted to Pending (08-09, 08-12, 08-26 still deliver it).

## From 08-06
- `SceneEventList` (text alternative) ignores `window` and lists every event; the Watch Gym player (08-08/08-11) must filter it to the clip window so the text matches the clip.
- The windowed oracle branch is only typechecked until the first windowed step runs in the walker.
