# Phase 8 deferred items

## From 08-03 (orchestrator note)
- Moment facts in `pipeline/clips/moments.json` were written from memory of public records, not read from the raw zips. A wrong anchor fails the learner's run with one message listing every unresolved moment; fix at 08-30.
- The moments data version re-ids the City goal (`wyscout-2499754-city-liverpool-sane-goal` vs published `wyscout-2499754-sane-goal`). 08-30 must resolve scenes across versions or re-point missions.
- The recipe and its 17 pytest tests are unexecuted until the CI `pipeline` job at the phase PR (08-29 merge condition).
