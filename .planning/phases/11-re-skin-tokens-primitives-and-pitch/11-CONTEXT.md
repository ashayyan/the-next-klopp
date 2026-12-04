# Phase 11: Re-skin: tokens, primitives and pitch - Context

**Gathered:** 2026-12-04
**Status:** Executing (unattended overnight run; decisions taken by Claude and logged here with evidence)
**Requirements:** RB-06, RB-07, RB-08 (`docs/coverage/requirements.json`)

## Phase boundary

Swap the live tokens to the Chalk Section set (ADR 0032), add the token slots Section needs, retarget
team B to a chalk ring with a gate amendment, add the motion tokens and a duration guard, add Geist
Pixel to the system fonts, re-skin every primitive in `src/ui/` and the chrome of every registered
interaction, and re-skin the Pitch Standard (`src/pitch/`) with its legend meanings unchanged.

Out of scope (later phases, REBRAND.md §8): redrawing home as the building and tracks as Section B–B
(Phase 12), motion sequences on the D-07 tokens beyond the primitives (Phase 12), the phone tab bar,
portrait pitch, thumb zone and safe areas (Phase 13).

## Binding documents

`docs/REBRAND.md` §2 (what must survive), `docs/BRAND.md` §2, §4, §6, `docs/DESIGN.md` §1, §3.1–§3.7b,
§4, §5 "How the primitives look in Section", `docs/STYLE.md` §3, §4, §5, §7, ADR 0032 and
`.claude/CLAUDE.md` "Design rules (binding)". The Section screens in `src/routes/dev-directions/`
are the visual reference.

## Decisions

### D-01 The parsed tokens block is the Section set, verbatim from section.tokens.json

**Decision.** DESIGN.md §3.7 now holds the Section set, verbatim from
`src/routes/dev-directions/tokens/section.tokens.json`; the non-parsed §3.7b JSON copy and its second
palette table are removed and §3.7b becomes the swap record (added slots, team-B gate amendment).
**Why.** Keeping two identical blocks invites drift; the existing test "is the picked direction's set,
verbatim, while the direction file exists" already expresses the one-source rule, now pointed at ADR
0032 instead of ADR 0010. **Evidence.** `scripts/design/design-md.test.ts` (3.7b describe block),
`npm run tokens:check` → `tokens ok: 4 file(s)`.

### D-02 New slots are required schema keys in every token set

**Decision.** `hairline` (alias `{pitch.label-border}`), `info`, `success`, `warning`, `well` are
required colour keys; `display-xl` (Geist Pixel 96 px, `{font.pixel}`) a required text key; `press`
(80), `panel` (280), `scene` (1000 ms) required durations. Blueprint and Dither get the same values so
they stay valid dev sets. **Why.** DESIGN.md §3.7b table; optional keys would let a set silently miss
a role the primitives now read. **Evidence.** `scripts/design/tokens-schema.ts`, gate rows
`info / page|panel|raised`, `success / page`, `warning / page`, `ink / well` all ≥ 4.5:1 in both
themes (DESIGN.md §3.7 table).

### D-03 Team B: `--team-b = {color.ink}` and an explicit `meta.teamB: "ring"`

**Decision.** The token document declares how team B is drawn (`disc` default, `ring` for Section).
For a ring the gate keeps every team A check, the `team B / surface` 3:1 row and the team A↔B
distances at the unchanged thresholds (CVD 8, normal 15), drops only team B's lightness-band and
chroma checks (a chalk ring has no hue), and adds `team-b-ring-unfilled` (fill equals the pitch
surface) and `team-b-ring-fill-step` (team A disc against the ring's inside ≥ 3:1).
**Why.** An explicit flag, not colour detection: a disc team B that fails chroma cannot silently fall
through to the ring rules. **Evidence.** Section dark: ring/surface 13.8:1, A vs B 30.1 protan /
33.8 normal ΔE, fill step 5.1:1; light 14.7:1, 30.5 deutan / 31.1, 5.6:1; answer key vs teams 10.9
protan (dark) and 21.0 deutan (light). Amendment recorded in ADR 0032 ("Amendment: Phase 11").

### D-04 Motion: seven duration tokens, Tailwind defaults on tokens, a guard, a JS reader

**Decision.** `--duration-press|ui|panel|draw|morph|scene` and `--stagger-line`; `--ease-ui`
(ease-out) and `--ease-morph` (snap) keep their names (DESIGN.md §3.6). Tailwind's
`--default-transition-duration` and `--default-transition-timing-function` point at the tokens, so a
bare `transition-*` utility never uses 150 ms. `src/ui/motion.ts` reads a token as a number for code
that animates through the Web Animations API (dnd-kit's reorder slide, which had `160` and a literal
`cubic-bezier`). `src/styles/motion.test.ts` fails on a non-zero ms/s literal in a CSS
`transition`/`animation`, a Tailwind duration/delay/arbitrary animation, a motion `duration`/`delay`
option or a literal `cubic-bezier(` anywhere in `src/` outside the generated token files and the
deliberate anti-pattern fixture. Timers that are not motion (announcement debounce, autosave) are out
of scope and stated as such in the guard.

### D-05 Geist Pixel joins the system fonts with no new file

**Decision.** The `pixel` font key moves into the system block; the WOFF2 file, the copy route and
the licence entry already exist from Phase 10 (`@fontsource-variable/geist-pixel@5.3.1`, OFL-1.1,
`public/fonts/geist-pixel/geist-pixel-latin-elsh-normal.woff2`, 26,440 B). It is not preloaded
(`font-display: swap`, used for numerals only). **Evidence.** Package read: `metadata.json` license
OFL-1.1, one axis `ELSH` 0–100, weight 400; `npm run fonts -- --check` clean; fonts total 147,692 B
under the 200 KB budget.

### D-06 `banned-eyebrow` passes mono annotation inside a drawing

**Decision.** The probe marks an uppercase tracked element as annotation when its font is Geist Mono
and it sits inside `svg`, `figure` or `[data-title-block]`; the check skips those. ADR 0032
consequence; DESIGN.md §1 row updated. Unit test in `scripts/review/review.test.ts`.

### D-07 Type steps the token block cannot express live in `src/index.css`

**Decision.** Display 40 px below 768 px (DESIGN.md §3.2), the `.numeral` class (48/72/96 px from
`--text-display-xl`), the Geist Pixel Grid variant on `.font-pixel`, and `.coord` for mono capitals.

### D-08 The design-taste-frontend skill's house rules yield to DESIGN.md

The user-level skill bans mono labels and hairlines; DESIGN.md §1/§3.4 and STYLE.md §3/§7 make both
part of the Section drawing language. Per CLAUDE.md the binding documents win; the skill is used for
its look-and-fix loop on screenshots (app-screen rules), not for its house style.

### D-09 No orange in the primitive kit except the focus ring

**Decision.** Primary button: chalk fill, page-coloured text, 2 px chalk border, inverting to a chalk
outline on hover; secondary a 2 px control-border outline. Segmented, switch, checkbox, radio, menu
check, quiz marker, slider fill and thumb, step rail, progress ring and the playback button use chalk
fill or outline. **Why.** DESIGN.md §3.1 "Never orange" lists buttons, selected segments, playback
controls and progress rings; the orange is reserved for the one live thing (the ball, the learner's
position), which Phase 12 draws. The walker's "one primary" oracles count `data-variant="primary"`,
so they hold unchanged. Tests that asserted `bg-accent` / `stroke-accent` now assert the chalk class
and the absence of `accent` (a stronger assertion, not a weaker one).

### D-10 Mono where DESIGN.md names the Label role; sans for buttons and tabs

Field, select and slider labels, the step rail, badges, stat labels, chip, dimension and callout text
and the coordinate read-out are Geist Mono. Buttons, tabs and segmented options stay Mona Sans
semibold, as in the Section reference screens (`section-lesson-1440.png`: "Back", "Next step").
Sequence-badge numbers stay in the sans glyph text because "10" in mono overflows the 16 px circle.

### D-11 Numbers as glyphs where a primitive shows a number

Stat-card figures and the progress days count are Geist Pixel at the display step (40/64 px); the
progress ring keeps its mono percent (a ring is replaced by squares when Phase 12 redraws home and
tracks, REBRAND.md §8).

### D-12 Every registered interaction in the gallery through the real lesson slot

13 gallery entries `interaction-<id>`, each drawn by `InteractionSlot` with the settings, quiz and
steps of the first lesson that uses it (lesson and fixture JSON imported by the dev-only gallery).
The single state is the interaction id, so one component serves all 13 (Biome forbids components
defined inside a factory). A test fails when a registered interaction has no gallery entry or no
sample. The `@visual` baselines for the 13 new entries come from the `update-snapshots` workflow.

### D-13 Pitch: dot grid on by default, measure mode opt-in

**Decision.** The 5 m dot grid is drawn on every pitch (bottom layer, `--label-border`, `grid={false}`
hides it). Measure mode (`measure`) is opt-in: it widens the run-off to 8 m and draws the length and
width dimension lines with mono labels reading along their lines and ticks at 16.5 m, halfway and
L − 16.5 m. **Why.** DESIGN.md §4 makes the grid part of every plan ("a lesson may hide it, never
recolour it") and the dimension lines a lesson choice ("a lesson that is about a distance draws that
distance"); turning measure on for every shipped lesson would change every stage's aspect ratio and
is Phase 12's redraw. Dimension lines are pitch markings (`data-marking`), not notation glyphs, so the
legend (generated from scene glyph ids) is unchanged.

### D-14 Coordinate read-out as a raised panel, never on the pitch

`PitchReadout` (name, from, moved, mono, `aria-live="polite"`) sits beside or under the pitch
(DESIGN.md §4, the Blueprint collision defect in REBRAND.md §5). Used in the gallery drag demo; the
drag-player interaction keeps its existing sentence read-out (its oracle text), now set in mono.

### D-15 Legend: drawing words change, labels and meanings do not (RB-08)

`player-b` "White disc with a coloured ring" became "Unfilled chalk ring with {disc-text}.", the ball
"Small white circle with a dark ring." became "Small orange circle with a dark ring: the only orange
on the pitch." (the old words were already wrong after the token swap). Every id and label is
unchanged; `src/pitch/section.test.tsx` asserts it.

### D-16 Wordmark size and the 768 px bar

Geist Pixel capitals at 24 px (16 px cap height, BRAND.md §4 minimum) to 1023 px, 28 px from 1024 px;
two lines below 768 px. The review screenshot at 768 showed the dev-only "Drafts visible" badge
colliding with the nav, so the badge shows from 1280 px; the study build never shows it.

### D-17 Branch hygiene

`origin/main` (3e56d54, Phase 10 merged with two small follow-up commits) was merged into the phase
branch before the final gates; the merge was clean.
