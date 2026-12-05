// The interaction registry (CONT-03, 05-UI-SPEC "Registered interactions"): one entry per id with
// its Zod props schema (from the pure schemas.ts), a lazy component, a fallback for the "Text
// version" switch ("same" when the main component is already keyboard and screen-reader complete,
// so no switch is shown) and the path of its walker oracle. registry.test.ts fails when an entry
// lacks any of them. Lesson files name an interaction by id and never import it.
import { type ComponentType, type LazyExoticComponent, lazy } from "react";
import type { z } from "zod";
import {
  appReplicaProps,
  arrangeShapeProps,
  converterProbeProps,
  dragPlayerProps,
  loopStepsProps,
  offsideLineProps,
  orderSequenceProps,
  pitchExplorerProps,
  pitchSizeProps,
  predictThenRevealProps,
  quizChoiceProps,
  scenePlaybackProps,
  tapPitchProps,
  watchGymClipProps,
} from "./schemas.ts";
import type { InteractionComponentProps } from "./types.ts";

/** A lazily loaded interaction; its props are checked by the entry's schema before it renders. */
export type LazyInteraction = LazyExoticComponent<ComponentType<InteractionComponentProps<never>>>;

export interface InteractionEntry {
  id: string;
  props: z.ZodType;
  component: LazyInteraction;
  /** The text version, or "same" when the main component needs none. */
  fallback: LazyInteraction | "same";
  /** Repo-relative path of the oracle module, which exports `complete` and `assertDone`. */
  oracle: string;
}

function lazyInteraction<P>(
  load: () => Promise<{ default: ComponentType<InteractionComponentProps<P>> }>,
): LazyInteraction {
  return lazy(load) as unknown as LazyInteraction;
}

export const INTERACTIONS: readonly InteractionEntry[] = [
  {
    id: "quiz-choice",
    props: quizChoiceProps,
    component: lazyInteraction(() => import("./quiz-choice/QuizChoice.tsx")),
    fallback: "same",
    oracle: "tests/oracles/quiz-choice.ts",
  },
  {
    id: "predict-then-reveal",
    props: predictThenRevealProps,
    component: lazyInteraction(() => import("./predict-then-reveal/PredictThenReveal.tsx")),
    fallback: lazyInteraction(() => import("./predict-then-reveal/PredictFallback.tsx")),
    oracle: "tests/oracles/predict-then-reveal.ts",
  },
  {
    id: "order-sequence",
    props: orderSequenceProps,
    component: lazyInteraction(() => import("./order-sequence/OrderSequence.tsx")),
    fallback: lazyInteraction(() => import("./order-sequence/OrderFallback.tsx")),
    oracle: "tests/oracles/order-sequence.ts",
  },
  {
    id: "scene-playback",
    props: scenePlaybackProps,
    component: lazyInteraction(() => import("./scene-playback/ScenePlayback.tsx")),
    fallback: lazyInteraction(() => import("./scene-playback/SceneEventList.tsx")),
    oracle: "tests/oracles/scene-playback.ts",
  },
  {
    id: "drag-player",
    props: dragPlayerProps,
    component: lazyInteraction(() => import("./drag-player/DragPlayer.tsx")),
    fallback: lazyInteraction(() => import("./drag-player/DragTable.tsx")),
    oracle: "tests/oracles/drag-player.ts",
  },
  {
    id: "converter-probe",
    props: converterProbeProps,
    component: lazyInteraction(() => import("./converter-probe/ConverterProbeInteraction.tsx")),
    // Already inputs: the main component is its own text version.
    fallback: "same",
    oracle: "tests/oracles/converter-probe.ts",
  },
  {
    id: "tap-pitch",
    props: tapPitchProps,
    component: lazyInteraction(() => import("./tap-pitch/TapPitch.tsx")),
    fallback: lazyInteraction(() => import("./tap-pitch/TapPitchFallback.tsx")),
    oracle: "tests/oracles/tap-pitch.ts",
  },
  {
    id: "arrange-shape",
    props: arrangeShapeProps,
    component: lazyInteraction(() => import("./arrange-shape/ArrangeShape.tsx")),
    fallback: lazyInteraction(() => import("./arrange-shape/ArrangeShapeFallback.tsx")),
    oracle: "tests/oracles/arrange-shape.ts",
  },
  {
    id: "pitch-size",
    props: pitchSizeProps,
    component: lazyInteraction(() => import("./pitch-size/PitchSize.tsx")),
    // The two steppers are always on screen, so the main component is its own text version.
    fallback: "same",
    oracle: "tests/oracles/pitch-size.ts",
  },
  {
    id: "pitch-explorer",
    props: pitchExplorerProps,
    component: lazyInteraction(() => import("./pitch-explorer/PitchExplorer.tsx")),
    // The radio list of marking names, driving the same value as the slider and the taps.
    fallback: lazyInteraction(() => import("./pitch-explorer/PitchExplorerFallback.tsx")),
    oracle: "tests/oracles/pitch-explorer.ts",
  },
  {
    id: "offside-line",
    props: offsideLineProps,
    component: lazyInteraction(() => import("./offside-line/OffsideLine.tsx")),
    // The position-mode stepper is its text path; offence and judge need the written fallback.
    fallback: lazyInteraction(() => import("./offside-line/OffsideLineText.tsx")),
    oracle: "tests/oracles/offside-line.ts",
  },
  {
    id: "app-replica",
    props: appReplicaProps,
    component: lazyInteraction(() => import("./app-replica/AppReplica.tsx")),
    // One live control and a text line per callout: the main component is its own text version.
    fallback: "same",
    oracle: "tests/oracles/app-replica.ts",
  },
  {
    id: "loop-steps",
    props: loopStepsProps,
    component: lazyInteraction(() => import("./loop-steps/LoopSteps.tsx")),
    // Every control is a button or the slider, and the stage card is text: its own text version.
    fallback: "same",
    oracle: "tests/oracles/loop-steps.ts",
  },
  {
    id: "watch-gym-clip",
    props: watchGymClipProps,
    component: lazyInteraction(() => import("./watch-gym-clip/WatchGymClip.tsx")),
    // The embedded player carries its own "Text version" switch and lists: its own text version.
    fallback: "same",
    oracle: "tests/oracles/watch-gym-clip.ts",
  },
];

export function findInteraction(id: string): InteractionEntry | undefined {
  return INTERACTIONS.find((entry) => entry.id === id);
}
