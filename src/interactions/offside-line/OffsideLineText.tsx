import { useState } from "react";
import { describeEvent, eventsInOrder } from "../scene-playback/SceneEventList.tsx";
import { SceneLoader } from "../scene-playback/ScenePlayback.tsx";
import type { OffsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { OFFENCE_CHOICES, offenceOf, positionVerdict } from "./model.ts";
import { CASE_LABEL, SANCTION_LABEL } from "./OffenceMode.tsx";
import { PositionTextMode } from "./PositionMode.tsx";
import { caseAtEvent } from "./sceneCase.ts";

/**
 * The offence mode in words (08.1-13): the same six choices, each variant's events as text and
 * the written verdict — the model's, read through `caseAtEvent`, never copied. Events are
 * sentences of the SceneEventList builder, so the text version and the pitch tell one story.
 */
function OffenceTextMode({ props }: InteractionComponentProps<OffsideLineProps>) {
  const variants = props.variants ?? [];
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p data-offside-line="error" role="alert" className="text-label">
        The scene didn’t load: the data file is missing or invalid. Run npm run data, then reload
        this page.
      </p>
    );
  }
  return (
    <div data-offside-line-text="" data-mode="offence" className="flex flex-col gap-3">
      <p className="font-semibold text-body text-ink">What does the attacker do next?</p>
      {OFFENCE_CHOICES.map((choice) => {
        const variant = variants.find((v) => v.involvement === choice.involvement);
        if (!variant || !props.attacker) return null;
        return (
          <section key={choice.involvement} data-offence-text-variant={choice.involvement}>
            <h3 className="font-semibold text-body text-ink">{choice.label}</h3>
            <SceneLoader sceneRef={variant.scene} onUnavailable={() => setFailed(true)}>
              {(scene) => {
                const input = caseAtEvent(scene, props.attacker ?? "", variant.ballPlayed);
                if (!input) return null;
                const verdict = offenceOf(positionVerdict(input), variant.involvement);
                const events = eventsInOrder(scene).filter((e) => {
                  const ballPlayed = scene.events.find((x) => x.id === variant.ballPlayed);
                  return ballPlayed ? e.t >= ballPlayed.t : true;
                });
                return (
                  <>
                    <ul className="flex list-disc flex-col gap-1 pl-5 text-body text-ink">
                      {events.map((event) => (
                        <li key={event.id}>{describeEvent(scene, event)}</li>
                      ))}
                    </ul>
                    <p data-offence-text-verdict className="text-body text-ink">
                      {verdict.offence ? "Offside offence" : "No offence"}:{" "}
                      {CASE_LABEL[verdict.reason] ?? CASE_LABEL["position-only"]}
                      {verdict.offence ? ` ${SANCTION_LABEL}` : ""}
                    </p>
                  </>
                );
              }}
            </SceneLoader>
          </section>
        );
      })}
    </div>
  );
}

export default function OffsideLineText(interaction: InteractionComponentProps<OffsideLineProps>) {
  if (interaction.props.mode === "position") return <PositionTextMode {...interaction} />;
  if (interaction.props.mode === "offence") return <OffenceTextMode {...interaction} />;
  return (
    <div data-offside-line-text="" data-mode={interaction.props.mode}>
      <p className="text-body text-ink">The {interaction.props.mode} mode is not built yet.</p>
    </div>
  );
}
