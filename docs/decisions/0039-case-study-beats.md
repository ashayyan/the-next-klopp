# 0039. Case study beats

## Status

Accepted

## Context

DESIGN.md §6 Case study and STYLE.md §5 "Scroll-scrubbed pinned figures" describe a real match
story told in short text steps that scroll under one pinned figure, the figure scrubbed by scroll
position. The lesson frame, though, renders one lesson step per screen: the stage flow, the step
rail and the frozen step ids all assume a step is a screen. A case study needs several text steps
beside one figure without breaking that assumption.

## Decision

A case-study step holds up to four `<Beat t="…" label="…">` blocks inside one `<Step>`, each Beat
one figure state of the step's authored scene. The step's `<Visual>` is the one pinned figure.
Scroll position only seeks the scene clock: progress over the step's text region maps linearly
through `beatTimeAt` onto the beat times, exactly reversible, never eased, sprung or revealed
(ADR 0009: `state = f(t)`). Every Beat renders a quiet "Show this on the pitch" button that sets
the same figure state, so nothing depends on scrolling; under reduced motion the time snaps to
the beat in view instead of interpolating. The 60-word screen limit still holds per step. The
scroll listener lives only in the lazy `BeatScrub`, so motion stays off lesson routes without
Beats (08.1-01, RESEARCH R1).

## Consequences

- `<Beat>` becomes part of frozen lesson text once a case study ships: its contract (`t`, `label`,
  at most four per step, directly inside a `<Step>`) is validated, so a malformed beat fails the
  content gate rather than teaching a story without its states.
- The template gate treats case-study as built; review and capstone stay unbuilt.
- The pinned figure is sticky at at most 45 % of the viewport height below 768 px and 50 % from
  it, in the centre column at 1440 (DESIGN.md §6).

Reversibility: costly — once a case-study lesson ships, the Beat blocks are frozen lesson text
and changing the contract means migrating content.

## Alternatives

- Render several lesson steps on one screen: rejected — it breaks the stage flow, the step rail
  and the frozen step ids the progress store names.
- A new registered interaction: rejected — a pinned figure is not an exercise; it grades nothing
  and answers nothing.
