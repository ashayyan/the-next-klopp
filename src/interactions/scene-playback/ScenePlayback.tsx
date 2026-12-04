// `scene-playback` (05-UI-SPEC "Registered interactions"): a published scene on the Pitch with the
// Phase 3 playback bar and the Notation legend. The scene loads through loadDataRef and the Scene v1
// schema before anything is drawn (threat T-05-39). One clock per mount; the requestAnimationFrame
// loop runs only while playing. The task is done once the clock has reached the last frame, which
// also holds when the learner drags the scrubber to its right end. The text version is
// SceneEventList.tsx, which uses the same stage and loader.
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "zustand";
import type { StoreApi } from "zustand/vanilla";
import { useDataRef } from "../../content/data.ts";
import { sceneSourceLine, useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { IllustrationLabel, SCENE_UNAVAILABLE } from "../../content/mdx/Visual.tsx";
import { useLessonFrame } from "../../content/runtime/context.ts";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Pitch } from "../../pitch/Pitch.tsx";
import { autoOrientation } from "../../pitch/view.ts";
import { getFeedbackContext, setFeedbackContext } from "../../progress/feedbackContext.ts";
import { startPlaybackLoop } from "../../scene/playback/loop.ts";
import { PlaybackBar } from "../../scene/playback/PlaybackBar.tsx";
import { SceneCaption } from "../../scene/playback/SceneCaption.tsx";
import type { MotionMode } from "../../scene/playback/sample.ts";
import {
  createPlaybackStore,
  defaultMotion,
  type PlaybackState,
  type PlaybackWindow,
} from "../../scene/playback/store.ts";
import type { Scene } from "../../scene/schema.ts";
import { parseScene } from "../../scene/validate.ts";
import type { ScenePhase } from "../../schemas/lesson.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import type { ScenePlaybackProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";

/**
 * The scrubber's own step is 0.04 s, so for a scene whose length is not a multiple of it the right
 * end of the track is just short of the last frame. Within one step of the end counts as the end.
 */
export const END_TOLERANCE_S = 0.05;

/** True once the clock stands on the end of the played part (or within one scrubber step of it). */
export function reachedEnd(state: Pick<PlaybackState, "t" | "from" | "to" | "ended">): boolean {
  return state.to > state.from && (state.ended || state.t >= state.to - END_TOLERANCE_S);
}

/** The motion the clock starts in: Stepped when the system asks for reduced motion. */
export function startingMotion(): MotionMode {
  const reduced =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  return defaultMotion(reduced);
}

/** Draws the scene at the clock's time; subscribes to `t` and `motion` only. */
function ClockLayer({ scene, store }: { scene: Scene; store: StoreApi<PlaybackState> }) {
  const t = useStore(store, (s) => s.t);
  const motion = useStore(store, (s) => s.motion);
  return <SceneLayer scene={scene} t={t} mode={motion} />;
}

export interface PlaybackStageProps {
  scene: Scene;
  store: StoreApi<PlaybackState>;
  children?: ReactNode;
}

/**
 * The pitch with the scene at the clock's time, the source line under it, and the legend in the
 * frame's legend region (or right below, outside a frame). `children` follow the pitch.
 */
export function PlaybackStage({ scene, store, children }: PlaybackStageProps) {
  const [stageRef, width] = useStageWidth(720);
  // An authored scene shows its honest label in place of a data credit (D-06, ADR 0024).
  const illustration = scene.kind === "authored";
  return (
    <>
      <div ref={stageRef} data-scene-playback-stage className="flex min-w-0 flex-col gap-2">
        <Pitch
          title={scene.label}
          desc={describeScene(scene)}
          orientation={autoOrientation(width)}
          length={scene.pitch.length}
          width={scene.pitch.width}
        >
          <ClockLayer scene={scene} store={store} />
        </Pitch>
        {illustration ? null : (
          <p className="text-label text-ink-muted">{sceneSourceLine(scene)}</p>
        )}
        {children}
      </div>
      <SceneLegend scene={scene} lead={illustration ? <IllustrationLabel /> : undefined} />
    </>
  );
}

/** The state of the scene file: loading, a drawable scene, or the fixed unavailable line. */
export function SceneLoader({
  sceneRef,
  onUnavailable,
  children,
}: {
  sceneRef: string;
  /** The scene cannot be drawn: the step must not strand the learner. */
  onUnavailable: () => void;
  children: (scene: Scene) => ReactNode;
}) {
  const state = useDataRef(sceneRef);
  // Parsed once per loaded value: the clock is keyed on the scene object, so it must stay the same one.
  const parsed = useMemo(
    () => (state?.status === "ready" ? parseScene(state.value) : null),
    [state],
  );
  const failed =
    state !== null && state.status !== "loading" && (state.status !== "ready" || !parsed?.ok);
  useEffect(() => {
    if (failed) onUnavailable();
  }, [failed, onUnavailable]);
  if (state === null || state.status === "loading") {
    return (
      <div data-scene-playback="loading" aria-busy="true" className="aspect-[111/74] w-full" />
    );
  }
  if (!parsed?.ok) {
    return (
      <p data-scene-playback="error" role="alert" className="text-label">
        {SCENE_UNAVAILABLE}
      </p>
    );
  }
  return <>{children(parsed.scene)}</>;
}

/**
 * One clock per scene, never autoplaying; its animation loop stops on unmount. `window` is
 * `[from, to]` in scene seconds: only that part plays.
 */
export function useSceneClock(
  scene: Scene,
  motion?: MotionMode,
  window?: readonly [number, number],
): StoreApi<PlaybackState> {
  const from = window?.[0];
  const to = window?.[1];
  const store = useMemo(() => {
    const played: PlaybackWindow | undefined =
      from !== undefined && to !== undefined ? { from, to } : undefined;
    return createPlaybackStore(scene, { motion: motion ?? startingMotion(), window: played });
  }, [scene, motion, from, to]);
  useEffect(() => startPlaybackLoop(store), [store]);
  return store;
}

function PlaybackReady({
  scene,
  phases,
  window,
  onDone,
}: {
  scene: Scene;
  phases?: readonly ScenePhase[];
  window?: readonly [number, number];
  onDone: () => void;
}) {
  const store = useSceneClock(scene, undefined, window);
  // The Captions setting, read by the route loader before the first render; on outside a frame.
  const captions = useLessonFrame()?.captions ?? true;
  const motion = useStore(store, (s) => s.motion);
  // A confusion note saved while this scene is on screen records the clock time (D-22).
  useEffect(() => {
    const getSceneT = () => store.getState().t;
    setFeedbackContext({ getSceneT });
    return () => {
      if (getFeedbackContext().getSceneT === getSceneT) setFeedbackContext({ getSceneT: null });
    };
  }, [store]);
  const [done, setDone] = useState(false);
  const called = useRef(false);
  useEffect(() => {
    const check = (state: PlaybackState) => {
      if (called.current || !reachedEnd(state)) return;
      called.current = true;
      setDone(true);
      onDone();
    };
    check(store.getState());
    return store.subscribe(check);
  }, [store, onDone]);
  return (
    <div
      data-scene-playback="ready"
      data-motion={motion}
      data-done={done ? "true" : undefined}
      className="w-full"
    >
      <PlaybackStage scene={scene} store={store}>
        <PlaybackBar store={store} />
        {captions ? <SceneCaption store={store} scene={scene} phases={phases} /> : null}
      </PlaybackStage>
    </div>
  );
}

export default function ScenePlayback({
  props,
  onDone,
}: InteractionComponentProps<ScenePlaybackProps>) {
  return (
    <SceneLoader sceneRef={props.scene} onUnavailable={onDone}>
      {(scene) => (
        <PlaybackReady scene={scene} phases={props.phases} window={props.window} onDone={onDone} />
      )}
    </SceneLoader>
  );
}
