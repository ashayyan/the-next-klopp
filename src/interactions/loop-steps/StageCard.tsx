// The stage card of `loop-steps` (07-17, D-15, 07-UI-SPEC "Loop lesson"): the golden lesson's real
// step for the stage on show, live-rendered, never a screenshot, so both themes follow the tokens.
// It shows the step's heading (Body 600, from the open lesson's meta chunk, 08-01), one line of what the
// learner does there (at most 20 words, a validator check) and a static 240 px visual: the
// pitch-size board for See it, Touch it and Reveal, a scene still for Do it, none for the rest.
// A step the build does not know (a lesson left out of the build) shows its line alone (T-07-40).

import { useDataRef } from "../../content/data.ts";
import { headingIn, linkedHeadingIn, useLessonMeta } from "../../content/lessonMeta.ts";
import { SceneStill } from "../../content/mdx/SceneStill.tsx";
import { SCENE_UNAVAILABLE } from "../../content/mdx/Visual.tsx";
import { useLessonFrame } from "../../content/runtime/context.ts";
import { parseScene } from "../../scene/validate.ts";
import type { LessonStage } from "../../schemas/lesson.ts";
import { PitchSizeBoard } from "../pitch-size/Board.tsx";
import { type SizeStillShow, STILL_PRESETS } from "../pitch-size/model.ts";
import type { LoopStepsProps } from "../schemas.ts";

/** The pitch-size preset each stage's thumbnail draws (the same closed presets `<SizeStill>` uses). */
const BOARD_PRESET: Partial<Record<LessonStage, SizeStillShow>> = {
  see: "law1",
  touch: "ranges",
  reveal: "answer",
};

function SceneThumb({ sceneRef }: { sceneRef: string }) {
  const state = useDataRef(sceneRef);
  if (state === null || state.status === "loading") {
    return (
      <p data-stage-visual="loading" aria-busy="true" className="text-label text-ink-muted">
        Loading…
      </p>
    );
  }
  const parsed = state.status === "ready" ? parseScene(state.value) : null;
  if (!parsed?.ok) {
    return (
      <p data-stage-visual="error" role="alert" className="text-label">
        {SCENE_UNAVAILABLE}
      </p>
    );
  }
  return <SceneStill scene={parsed.scene} at="end" compact />;
}

function Thumb({ stage, scene }: { stage: LessonStage; scene: string | undefined }) {
  const show = BOARD_PRESET[stage];
  if (show) {
    const preset = STILL_PRESETS[show];
    return (
      <PitchSizeBoard
        size={preset.field}
        outlines={preset.outlines}
        zones={preset.zones}
        answer={preset.answer}
        title={preset.title}
        orientation="horizontal"
      />
    );
  }
  if (stage === "do" && scene !== undefined) return <SceneThumb sceneRef={scene} />;
  return null;
}

export function StageCard({ props, stage }: { props: LoopStepsProps; stage: number }) {
  // Inside a lesson, the open lesson's meta carries the source lesson's headings (loaded by the route
  // loader, so they are there on first paint); on its own, the card reads the source lesson's meta.
  const frameMeta = useLessonFrame()?.meta;
  const own = useLessonMeta(frameMeta ? undefined : props.source);
  const entry = props.stages[stage];
  if (!entry) return null;
  const heading = frameMeta
    ? linkedHeadingIn(frameMeta, props.source, entry.stepId)
    : headingIn(own, entry.stepId);
  const thumb = <Thumb stage={entry.stage} scene={props.scene} />;
  return (
    <div
      data-stage-card={entry.stage}
      className="flex min-w-0 flex-col gap-2 rounded-md bg-surface-panel p-4"
    >
      {heading ? (
        <p data-stage-card-heading="" className="text-body font-semibold text-ink">
          {heading}
        </p>
      ) : null}
      <p data-stage-card-line="" className="text-label text-ink">
        {entry.line}
      </p>
      {thumb ? (
        <div data-stage-visual={entry.stage} className="w-full max-w-60 min-w-0">
          {thumb}
        </div>
      ) : null}
    </div>
  );
}
