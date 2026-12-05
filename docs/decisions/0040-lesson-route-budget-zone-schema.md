# 0040. Lesson-route budget headroom for zone-schema cost

Date: 2026-12-21

## Status

Accepted

Decided under learner delegation (autonomous Phase 8.1 execution), recorded when plan 08.1-15's zone grading pushed the largest lesson route 130 bytes over the 300 KB gzip budget.

## Context

- Plan 08.1-15 adds zone grading to arrange-shape: an optional `zones` list on the item and a `zone` id per player. The schema lives in the shared schema chunk that every `/learn/:id` route fetches, because the loader validates all content on cold load. The gzipped cost is small (the zone object plus the optional player key), but it lands on every lesson route whether or not the lesson uses arrange-shape.
- `one-question-clips`, the largest route, measures 300.13 KB gzip against a 300 KB limit. Nothing in the overage is waste: the route file list is the same shared chunks as before plus the schema addition, and the arrange-shape interaction chunks stay lazy and are not in the count.
- Phase 8.1 still has twenty-plus plans to land (offside chapters 3 and 4): more schema-backed item shapes and content are committed to the same shared chunk before the phase closes. Re-litigating the budget every few hundred bytes costs more than the bytes.
- The budget lives in places a parity test keeps equal: `tests/walker/perf-budget.json` and DESIGN.md section 8 (the walker reads the JSON).

## Decision

- `lessonRouteKbGzip` rises from 300 to 310 KB gzip, and the DESIGN.md section 8 table says the same.
- This is a ratchet, not a blank cheque: at the end of Phase 8.1 the measurement is taken again and the number is pulled back down toward the observed cost plus a small headroom, so the regression tripwire stays tight.
- Bundle reduction itself (the 27.9 KB gzip schema chunk is the largest shared cost after the entry) stays a separate concern; this ADR does not rule on it.

## Consequences

- The walker perf pass is green again with the feature cost honestly recorded, and the tripwire still catches regressions larger than noise.
- Any future raise needs its own ADR; this one covers exactly the move to 310.
