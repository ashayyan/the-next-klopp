# The Next Klopp brand

This document has one job: to say who The Next Klopp is. It covers the name, the concept, the voice, the wordmark and mark, the companion character Libero, the rules for illustration and what the brand never does. How the system implements it (tokens, components, the pitch) is in [`DESIGN.md`](DESIGN.md); how to draw and build each piece is in [`STYLE.md`](STYLE.md); why it changed is in [`REBRAND.md`](REBRAND.md). Cite a section of this file as `BRAND.md §N` in a pull request that touches the identity.

## 1. Name

- **The Next Klopp**, in full, with "The" capitalised. On a cramped phone header the wordmark may drop to **Next Klopp**; in running text always use the full name. Never an acronym in the interface. `tnk` and `the-next-klopp` are code identifiers only (CSS prefixes, the repo slug).
- **What it means.** The app trains one learner from the basics of the game to the work of a sporting director. "The next Klopp" names the ambition, a football person who can read a game, build a team and run a club.
- **No endorsement.** Jürgen Klopp has no part in the app. Never use his image, likeness, voice, signature, quotes as slogans or any club's crest, kit or logo. The name is never set next to a club badge.
- **Product words.** A *track* is a learning path (47 of them), a *chapter* groups lessons in a track, a *micro-lesson* is one short step on the route, a *zone* is one floor of the club (section 2). Use these words the same way everywhere.

## 2. Concept

**The club's architectural drawing set, at night.** Every screen is a sheet from the drawings of one football club: the building in elevation, the pitch in plan, the team cut open in section. The lines are chalk on blue-tinted drawing paper under a lamp: a lifted navy ground, never black.

- **You climb the club.** Home is the club building. Each floor is a zone (the game, the game's world, the bench and training ground, analysis and data, scouting and transfers, the club and the boardroom), each window is a track, and a fire-escape stair runs up the side to the sporting director's office at the top. Finishing a track lights its window.
- **The pitch is drawn, not photographed.** A plan view with true metre dimensions, a section line, and the team stood up in section below it when depth is the lesson.
- **Follow the orange.** On every view exactly one thing is orange, and it is the thing to watch: the ball on the pitch, the next window on the building, the current step, the primary action. Blue is structure and information; chalk is everything else. If two things are orange, one of them is wrong.
- **Numbers are objects.** Counts are marks you can count (one square per micro-lesson) and results are big pixel numerals, never a sentence with a number hidden in it.

## 3. Voice and tone

The voice is a calm senior colleague at the training ground: plain, exact, a little dry, never selling.

- **Plain words, short sentences.** One idea per sentence, about 15 words on average, the active voice, the second person or the imperative ("Drag Stones forward and watch the depth change"). Football words are used and explained the first time.
- **Exact over warm.** "City's depth shrank from 42 m to 31 m" beats "Great job, you nailed it". Feedback names what happened and what to try next.
- **No guilt, no hype, no streaks.** Never "You missed 3 days", "Don't break your streak", "Amazing!", "Crush it". No exclamation marks, no "Oops". A break is met with "Welcome back. Here is one easy step."
- **Honest about knowledge.** Contested topics say "contested" and show both sides. Estimates say "estimate". When the app does not know, it says so and points to the source.
- **Tone by moment.** In a lesson: brief and concrete. On an error: what failed and the next step ("The goal data didn't load. Run npm run data, then reload this page."). On a milestone: one quiet sentence and the next door ("Analysis floor open. Its first room is next on your route.").
- **Typography of copy.** Curly quotes, the ellipsis character, an en dash in scores ("5–0"), the minus sign (U+2212) for negative numbers. Labels inside drawings are mono capitals used as coordinates (`SECTION A–A`, `STONES 52.5, 30.0`); body copy is sentence case. Detailed copy rules are in STYLE.md §8.

## 4. Wordmark and mark

**Wordmark.** "THE NEXT KLOPP" set in Geist Pixel, Grid variant (`font-variation-settings: "ELSH" 40`), weight 400, capitals, tracking 0, in chalk (`--ink`). One line from 768 px; two lines ("THE NEXT" over "KLOPP") on phone. The wordmark is type, not an image file, so it stays crisp and inherits the theme.

- Minimum size: 16 px cap height on screen.
- Clear space: the height of the K on every side. Nothing orange inside the clear space.
- Never outlined, stretched, rotated, set in another face, filled with a gradient, or given a shadow or glow.

**Mark.** The club building in 2:1 isometric, one floor tall: a chalk outline box (1.5 px stroke) with one square window filled orange. It is the home drawing reduced to its first floor, so the mark and the app tell the same story. Sizes: 24, 32 and 48 px in the interface; the favicon at 16 px drops the isometric sides and keeps a chalk square with an orange window. The window is the only orange in the mark and counts as the view's one orange when the mark is on screen; on a screen that already has a live orange thing the mark is drawn chalk-only.

## 5. Libero, the companion

**Who.** Libero is the free player who reads the whole pitch and covers for you. In the app it is the companion you can ask about a lesson, the route or how something works. It is calm, curious and dry. It answers in one to three sentences, asks a question back when that helps you think, and never fills silence.

**Rules of behaviour.**

- **Quiet in lessons.** Inside a lesson step Libero does not speak first. It answers when asked, and its answer never covers the pitch or the step's controls.
- **Captions on.** Everything Libero says is shown as text, always. Voice is an addition, never the only channel.
- **A "Go quiet" control** is always one tap away. Quiet means no speech, no prompts and no movement until the learner wakes it. The choice is remembered.
- **No guilt, no streaks, no points.** Libero never counts missed days, never pushes a session and never praises effort with hype. It may note real progress once ("That's the first floor done").
- **Never invents football.** Until its grounding index exists (Phase 24) it does not answer football facts from model knowledge; it says it will answer once its lesson index is built, and helps with study plans and the app. After grounding, every football claim cites a source or is declined.

**Look.** Libero is drawn in the same language as everything else: chalk line art with pixel details on the drawing paper, never a 3D avatar, a photo or a cartoon mascot.

- **Figure.** A standing player seen in elevation, like the players in a section cut: a circle head (1.5 px chalk stroke), a trapezoid torso and two straight legs, built on a 4 px pixel grid. The torso carries a pixel-numeral "5", the classic libero's shirt. No face detail beyond two square eyes (one 4 px cell each) and the mouth.
- **Colour.** Chalk and blue only. Libero is never orange, because orange belongs to the thing on screen the learner should follow.
- **Sizes.** 96 px tall in the companion panel, 48 px in the shell bar. Below 48 px it becomes the head alone.
- **Code.** One SVG component driven by a state machine; every part is a path or rect with a token colour, so it follows the theme. No raster sprites.

**States.** Libero has six states. A state changes only on an event; nothing loops on its own.

| State | Drawing | Entered on | Leaves on |
|-------|---------|------------|-----------|
| `idle` | Standing, eyes forward, mouth closed. Still. | Start; speech ends; wake | `MIC_OPEN`, `REPLY_PENDING`, `GO_QUIET`, `MILESTONE` |
| `listening` | Head turned 6 degrees toward the input, one chalk ear-mark (a 3-cell pixel arc). | `MIC_OPEN` (push to talk) | `MIC_CLOSE` to `thinking`; `GO_QUIET` |
| `thinking` | Eyes up one cell; a pixel ellipsis beside the head that steps one dot per 420 ms while the reply is pending, at most 3 steps, then holds. | `REPLY_PENDING`, `MIC_CLOSE` | `SPEECH_START` to `speaking`; `REPLY_FAILED` to `idle` with a caption |
| `speaking` | Mouth follows the visemes below; captions show the sentence being spoken. | `SPEECH_START` | `SPEECH_END` to `idle`; `GO_QUIET` stops audio at once |
| `celebrating` | One 640 ms draw: an arm line rises and a chalk tick is drawn beside the figure, then it returns to `idle`. Never confetti, never sound. | `MILESTONE` (a real competence event: a lesson or chapter finished, a mastery check passed) | Its own end |
| `quiet` | Eyes closed (one-cell lines), drawn in `--ink-muted`. No speech, no prompts, no motion. | `GO_QUIET` from any state | `WAKE` only (the learner's tap) |

**Mouth shapes (visemes).** The text-to-speech engine emits the 15 Oculus visemes with timestamps. Libero draws six mouth shapes on the pixel grid, so the mouth reads clearly at 96 px without looking busy:

| Mouth shape | Oculus visemes | Drawing (cells on the 4 px grid) |
|-------------|----------------|----------------------------------|
| Closed | `sil`, `PP` | one 4-cell line |
| Bite | `FF`, `TH` | a 4-cell line with one cell dropped below its middle |
| Narrow | `DD`, `kk`, `nn`, `SS`, `CH` | a 4 by 1 open slot |
| Open | `aa` | a 3 by 2 open rectangle |
| Wide | `E`, `I` | a 5 by 1 open slot |
| Round | `O`, `U`, `RR` | a 2 by 2 open square |

A shape holds for at least 60 ms so the mouth never flickers. Under reduced motion the mouth stays closed and the captions carry the speech; the state changes still happen as instant swaps.

**Voice.** English voice: Kokoro-82M (Apache-2.0), run in the browser through HeadTTS (MIT), voice `af_heart`, rated grade A in Kokoro's own voice list. The British alternative is `bf_emma` (grade B-), closer to a Premier League setting but rougher. The voice is a setting, not an identity: switching it is reversible and changes no other part of the brand. Football names need a pronunciation dictionary ("Klopp", "Guardiola", "Ødegaard"). That `af_heart` ships in the HeadTTS voice folder is unverified until Phase 17 checks it.

## 6. Illustration principles

1. **One drawing system.** Chalk line art in four projections: plan (the pitch from above), elevation (the building, a player standing), section (the team or the club cut open) and the one 2:1 isometric view of the club. How to draw each is STYLE.md §2.
2. **Drawn from data.** A drawing's marks are real units: one square per micro-lesson, one window per track, one figure per player, metre dimensions that are true. Nothing is decorative filler.
3. **Drafting marks carry information.** Dimension lines state true values, hatching means cut ground, a section line names what is cut, a dot grid is the 5 m pitch grid. No mark is there for texture.
4. **Players are discs or figures, never faces.** Team A is a filled blue disc, team B an unfilled chalk ring, the ball the only orange on the pitch. Real players are named in labels and text; their likeness is never drawn.
5. **One dither field at most per view,** drawn on Canvas, only where a lesson is about space (pitch control, threat). Never as a texture.
6. **Pixel for numbers, line for things.** Geist Pixel sets big numerals and the wordmark; everything else is line.

## 7. What the brand never does

- Uses a club crest, kit, sponsor logo, a player photo or a real person's likeness, or implies any endorsement.
- Uses pure black, a gradient, glass, a soft drop shadow, a glow or neon.
- Shows two orange things in one view, or orange text.
- Uses emoji, stock icons, a cartoon mascot or a 3D avatar.
- Celebrates with confetti, sound, streaks, points, badges for logging in or a leaderboard.
- Guilts, nags or hypes: "You missed", "Don't lose your streak", "Awesome!".
- Moves something the learner did not start: no autoplay, loops, marquees, loaders that block the first view, typewriter text or scroll-fired reveals.
- Hides a number in a sentence when it could be a mark.
- Writes a football fact without a source, or a contested claim without both sides.
