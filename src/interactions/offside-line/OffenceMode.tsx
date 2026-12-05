// `offside-line` offence mode (08.1-13, UI-SPEC "Offence mode"): an authored scene paused at
// "Ball played", the radio list "What does the attacker do next?" loading one authored variant
// per involvement, and the read-out once the clock passes the variant's decisive event. The
// verdict is the model's — `offenceOf(caseAtEvent(...), involvement)` — never copied thresholds
// (T-08.1-17); the copy is the UI-SPEC's verbatim. Standard notation: the ball is the one
// orange, the attacker under judgement carries the chalk `--highlight` ring, the offside line
// freezes at its "Ball played" position and ghost discs at 0.4 hold the frozen frame once the
// clock moves (Inkworks rule 6).
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { useEffect, useId, useMemo, useState } from "react";
import { useStore } from "zustand";
import type { StoreApi } from "zustand/vanilla";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { circlePath, InkTrace } from "../../inkworks/InkTrace.tsx";
import { discDiameter } from "../../pitch/glyphs/glyphSize.ts";
import { LeadingPartGlyph, OffsideLineGlyph } from "../../pitch/glyphs/LawGlyphs.tsx";
import { HighlightGlyph } from "../../pitch/glyphs/MarkGlyphs.tsx";
import { PlayerGlyph } from "../../pitch/glyphs/PlayerGlyph.tsx";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Pitch, usePitch } from "../../pitch/Pitch.tsx";
import { autoOrientation } from "../../pitch/view.ts";
import { startPlaybackLoop } from "../../scene/playback/loop.ts";
import { PlaybackBar } from "../../scene/playback/PlaybackBar.tsx";
import { createSampler } from "../../scene/playback/sample.ts";
import { createPlaybackStore, type PlaybackState } from "../../scene/playback/store.ts";
import type { Scene } from "../../scene/schema.ts";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import { QuizOptionFace, quizOptionClassName } from "../../ui/lesson/QuizOption.tsx";
import { SceneLegend } from "../SceneLegend.tsx";
import { SceneLoader, startingMotion } from "../scene-playback/ScenePlayback.tsx";
import type { OffsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { fromDm, OFFENCE_CHOICES, offenceOf, positionVerdict } from "./model.ts";
import { caseAtEvent } from "./sceneCase.ts";

/** The UI-SPEC Law-case Label of a model reason (08.1-13; copy verbatim, never reworded). */
export const CASE_LABEL: Record<string, string> = {
  "interfering-with-play": "Interfering with play.",
  "interfering-with-opponent": "Interfering with an opponent.",
  "gaining-advantage": "Gaining an advantage.",
  "deliberate-play-resets":
    "A deliberate play by a defender resets it, unless it was a deliberate save.",
  restart: "No offence straight from a throw-in, goal kick or corner.",
  "position-only": "Not involved in play.",
  onside: "Not involved in play.",
};

/** The UI-SPEC sanction Label, shown only when the model says offence. */
export const SANCTION_LABEL =
  "Indirect free kick where the offence happened, even in his own half.";

type Variant = NonNullable<OffsideLineProps["variants"]>[number];

/** The frozen law layer inside the pitch: line, ring and leading-part mark at the live positions. */
function FrozenLawLayer({
  scene,
  store,
  attacker,
  lineDm,
  ballPlayedT,
}: {
  scene: Scene;
  store: StoreApi<PlaybackState>;
  attacker: string;
  lineDm: number;
  ballPlayedT: number;
}) {
  const { view } = usePitch();
  const t = useStore(store, (s) => s.t);
  const motion = useStore(store, (s) => s.motion);
  const sample = useMemo(() => createSampler(scene)(t, motion), [scene, t, motion]);
  const frozen = useMemo(() => createSampler(scene)(ballPlayedT, "stepped"), [scene, ballPlayedT]);
  const now = sample.entities.find((e) => e.id === attacker);
  const moved = t > ballPlayedT;
  const frontX = now ? now.x + discDiameter(view.pxPerMetre) / 2 : 0;
  return (
    <>
      {moved
        ? frozen.entities
            .filter((e) => e.id !== "ball")
            .map((e) => {
              const entity = scene.entities.find((en) => en.id === e.id);
              if (!entity) return null;
              return (
                <PlayerGlyph
                  key={`ghost-${e.id}`}
                  entity={entity}
                  team={scene.teams.find((team) => team.id === entity.team)}
                  x={e.x}
                  y={e.y}
                  decorative
                  ghost
                />
              );
            })
        : null}
      <OffsideLineGlyph x={fromDm(lineDm)} label="Offside line" />
      {now ? (
        <g pointerEvents="none">
          <HighlightGlyph x={now.x} y={now.y} />
          <LeadingPartGlyph x={frontX} y={now.y} />
        </g>
      ) : null}
      {moved ? <InkTrace d={circlePath(fromDm(lineDm), 34, 2.2)} phase="draw" /> : null}
    </>
  );
}

function OffenceScene({
  scene,
  variant,
  attacker,
  onDone,
}: {
  scene: Scene;
  variant: Variant;
  attacker: string;
  onDone: () => void;
}) {
  const [stageRef, width] = useStageWidth(720);
  const ballPlayed = scene.events.find((e) => e.id === variant.ballPlayed);
  const decisive = scene.events.find((e) => e.id === variant.decisive);
  const input = caseAtEvent(scene, attacker, variant.ballPlayed);
  const store = useMemo(() => {
    const clock = createPlaybackStore(scene, { motion: startingMotion() });
    clock.getState().pause();
    if (ballPlayed) clock.getState().seek(ballPlayed.t);
    return clock;
  }, [scene, ballPlayed]);
  useEffect(() => startPlaybackLoop(store), [store]);
  const t = useStore(store, (s) => s.t);
  const showVerdict = decisive !== undefined && t > decisive.t;
  useEffect(() => {
    if (showVerdict) onDone();
  }, [showVerdict, onDone]);

  if (!ballPlayed || !decisive || !input) {
    return (
      <p data-offside-line="error" role="alert" className="text-label">
        The scene didn’t load: the data file is missing or invalid. Run npm run data, then reload
        this page.
      </p>
    );
  }

  const verdict = offenceOf(positionVerdict(input), variant.involvement);

  return (
    <>
      <div ref={stageRef} data-offence-stage className="flex min-w-0 flex-col gap-2">
        <Pitch
          title={scene.label}
          desc={describeScene(scene)}
          orientation={autoOrientation(width)}
          length={scene.pitch.length}
          width={scene.pitch.width}
        >
          <SceneLayer scene={scene} t={t} mode="stepped" notes="chips" />
          <FrozenLawLayer
            scene={scene}
            store={store}
            attacker={attacker}
            lineDm={input.lineDm}
            ballPlayedT={ballPlayed.t}
          />
        </Pitch>
        <PlaybackBar store={store} hideReadout />
      </div>
      <SceneLegend scene={scene} />
      {showVerdict ? (
        <div data-offence-readout className="flex flex-col gap-1">
          <h3 className="flex items-center gap-2 text-heading font-semibold text-ink">
            <span className="pointer-events-none flex" aria-hidden="true">
              {verdict.offence ? <CrossIcon /> : <CheckIcon />}
            </span>
            {verdict.offence ? "Offside offence" : "No offence"}
          </h3>
          <p data-offence-case className="text-label text-ink-muted">
            {CASE_LABEL[verdict.reason] ?? CASE_LABEL["position-only"]}
          </p>
          {verdict.offence ? (
            <p data-offence-sanction className="text-label text-ink-muted">
              {SANCTION_LABEL}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export default function OffenceMode(interaction: InteractionComponentProps<OffsideLineProps>) {
  const { props, onDone } = interaction;
  const variants = props.variants ?? [];
  const [involvement, setInvolvement] = useState<string>(
    OFFENCE_CHOICES[0]?.involvement ?? "stays-out",
  );
  const variant =
    variants.find((v) => v.involvement === involvement) ??
    variants.find((v) => v.involvement === "stays-out") ??
    variants[0];
  const [unavailable, setUnavailable] = useState(false);
  const promptId = useId();

  if (!variant || !props.attacker) {
    return (
      <p data-offside-line="error" role="alert" className="text-label">
        The scene didn’t load: the data file is missing or invalid. Run npm run data, then reload
        this page.
      </p>
    );
  }
  if (unavailable) {
    return (
      <p data-offside-line="error" role="alert" className="text-label">
        The scene didn’t load: the data file is missing or invalid. Run npm run data, then reload
        this page.
      </p>
    );
  }

  return (
    <div
      data-offside-line=""
      data-version="main"
      data-mode="offence"
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {props.prompt ? <p className="text-body text-ink">{props.prompt}</p> : null}
      <BaseRadioGroup
        aria-labelledby={promptId}
        value={involvement}
        onValueChange={(value) => setInvolvement(String(value))}
        className="flex flex-col gap-2"
      >
        <p id={promptId} className="font-semibold text-body text-ink">
          What does the attacker do next?
        </p>
        {OFFENCE_CHOICES.filter((choice) =>
          variants.some((v) => v.involvement === choice.involvement),
        ).map((choice) => (
          <BaseRadio.Root
            key={choice.involvement}
            value={choice.involvement}
            data-offence-choice={choice.involvement}
            className={quizOptionClassName(
              involvement === choice.involvement ? "selected" : "idle",
            )}
          >
            <QuizOptionFace
              label={choice.label}
              state={involvement === choice.involvement ? "selected" : "idle"}
            />
          </BaseRadio.Root>
        ))}
      </BaseRadioGroup>
      <SceneLoader
        key={variant.scene}
        sceneRef={variant.scene}
        onUnavailable={() => setUnavailable(true)}
      >
        {(scene) => (
          <OffenceScene
            scene={scene}
            variant={variant}
            attacker={props.attacker ?? ""}
            onDone={onDone}
          />
        )}
      </SceneLoader>
    </div>
  );
}
