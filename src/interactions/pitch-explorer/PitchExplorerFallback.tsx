// The text version of `pitch-explorer` (08-09, 08-UI-SPEC "Text version"): the same task without the
// pointer. A radio list of the marking names (QuizOption rows, so the ring shows at rest) drives the
// same selected marking as the taps and the slider of the main version. The pitch above stays on
// screen with the selected marking traced, and the readout is the one the main version shows.
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { autoOrientation } from "../../pitch/view.ts";
import { QuizOptionFace, quizOptionClassName } from "../../ui/lesson/QuizOption.tsx";
import { SceneLegend } from "../SceneLegend.tsx";
import type { PitchExplorerProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { MARKING_NAMES, type MarkingId, segments } from "./model.ts";
import {
  ExplorerReadout,
  ExplorerStage,
  explorerAttributes,
  useExplorer,
} from "./PitchExplorer.tsx";

export default function PitchExplorerFallback({
  props,
  onDone,
}: InteractionComponentProps<PitchExplorerProps>) {
  const { order, selected, select, done } = useExplorer(props, onDone);
  const [stageRef, stageWidth] = useStageWidth(720);
  const orientation = autoOrientation(stageWidth);
  const drawn = segments(selected).length > 0;

  return (
    <div
      {...explorerAttributes(selected, done, orientation)}
      data-version="text"
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {props.prompt ? <p className="text-body text-ink">{props.prompt}</p> : null}
      <div ref={stageRef} className="min-w-0">
        <ExplorerStage
          order={order}
          selected={selected}
          select={select}
          orientation={orientation}
          stageWidth={stageWidth}
        />
      </div>
      <SceneLegend scene={null} sizeGlyphs={drawn ? ["dimension"] : undefined} />
      <BaseRadioGroup
        aria-label="Marking"
        value={selected}
        onValueChange={(value) => select(String(value) as MarkingId)}
        className="flex flex-col gap-2"
      >
        {order.map((id) => (
          <BaseRadio.Root
            key={id}
            value={id}
            data-marking-option={id}
            className={quizOptionClassName(selected === id ? "selected" : "idle")}
          >
            <QuizOptionFace
              label={MARKING_NAMES[id]}
              state={selected === id ? "selected" : "idle"}
            />
          </BaseRadio.Root>
        ))}
      </BaseRadioGroup>
      <ExplorerReadout selected={selected} />
    </div>
  );
}
