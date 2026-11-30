// The Watch Gym clip stage (08-08, UI-SPEC "Watch Gym player" item 3, E11, Inkworks V6): the mission's
// reconstruction on the Pitch Standard with the Phase 3 playback bar, captions, the data credit and
// the clip's own legend. Only the mission window [from, to] plays and the scrubber spans only it
// (08-06); nothing moves before Play (rule 2). The stage keeps its aspect box and says "Loading…"
// until the file is read; a missing or hash-mismatched file shows the clip data error panel.
import { useEffect, useRef } from "react";
import { useStore } from "zustand";
import type { StoreApi } from "zustand/vanilla";
import { useStageWidth } from "../content/mdx/SceneStill.tsx";
import { useLessonFrame } from "../content/runtime/context.ts";
import { SceneLegend } from "../interactions/SceneLegend.tsx";
import { useSceneClock } from "../interactions/scene-playback/ScenePlayback.tsx";
import { SceneLayer } from "../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../pitch/legend/glyphIds.ts";
import { Pitch } from "../pitch/Pitch.tsx";
import { autoOrientation, type Orientation } from "../pitch/view.ts";
import { getFeedbackContext, setFeedbackContext } from "../progress/feedbackContext.ts";
import { PlaybackBar } from "../scene/playback/PlaybackBar.tsx";
import { SceneCaption } from "../scene/playback/SceneCaption.tsx";
import type { PlaybackState } from "../scene/playback/store.ts";
import type { Scene } from "../scene/schema.ts";
import { Link } from "../ui/Link.tsx";
import { StatusPanel } from "../ui/shell/StatusPanel.tsx";
import { useClipScene } from "./clipScene.ts";
import type { MissionClip } from "./missions.ts";

export const CLIP_LOADING = "Loading…";
export const CLIP_ERROR_HEADING = "The clip data didn’t load";
export const CLIP_ERROR_BODY =
  "Run npm run data, then reload this page. If it happens again, run npm run validate and read its message.";

/** The pitch box of each orientation (the Pitch Standard with its run-off), reserved before load. */
const ASPECT: Record<Orientation, string> = {
  horizontal: "aspect-[111/74]",
  vertical: "aspect-[74/111]",
};

/** True once the learner has moved the clock: Play pressed, a step, or the scrubber moved. */
export function clipStarted(state: Pick<PlaybackState, "playing" | "t" | "from">): boolean {
  return state.playing || Math.abs(state.t - state.from) > 1e-6;
}

export interface ClipStageProps {
  /** Null when the mission's scene is not in this build's catalog. */
  clip: MissionClip | null;
  /** Called once, the first time the clip is played, stepped or scrubbed (the panel wakes up). */
  onStart: () => void;
}

function ClipError() {
  return (
    <div data-clip-stage="error">
      <StatusPanel tone="danger" heading={CLIP_ERROR_HEADING} body={CLIP_ERROR_BODY} />
    </div>
  );
}

/** Draws the scene at the clock's time; subscribes to `t` and `motion` only. */
function ClockLayer({ scene, store }: { scene: Scene; store: StoreApi<PlaybackState> }) {
  const t = useStore(store, (s) => s.t);
  const motion = useStore(store, (s) => s.motion);
  return <SceneLayer scene={scene} t={t} mode={motion} />;
}

function ClipReady({
  scene,
  clip,
  orientation,
  onStart,
}: {
  scene: Scene;
  clip: MissionClip;
  orientation: Orientation;
  onStart: () => void;
}) {
  const store = useSceneClock(scene, undefined, clip.window);
  const motion = useStore(store, (s) => s.motion);
  const captions = useLessonFrame()?.captions ?? true;
  // A confusion note saved while the clip is on screen records the clip time (D-22).
  useEffect(() => {
    const getSceneT = () => store.getState().t;
    setFeedbackContext({ getSceneT });
    return () => {
      if (getFeedbackContext().getSceneT === getSceneT) setFeedbackContext({ getSceneT: null });
    };
  }, [store]);
  const started = useRef(false);
  useEffect(() => {
    const check = (state: PlaybackState) => {
      if (started.current || !clipStarted(state)) return;
      started.current = true;
      onStart();
    };
    check(store.getState());
    return store.subscribe(check);
  }, [store, onStart]);
  const credit = clip.credit.endsWith(`${clip.licence}.`)
    ? clip.credit.slice(0, clip.credit.length - clip.licence.length - 1)
    : null;
  return (
    <div data-clip-stage="ready" data-motion={motion} className="flex min-w-0 flex-col gap-2">
      <Pitch
        title={scene.label}
        desc={describeScene(scene)}
        orientation={orientation}
        length={scene.pitch.length}
        width={scene.pitch.width}
      >
        <ClockLayer scene={scene} store={store} />
      </Pitch>
      <PlaybackBar store={store} />
      {captions ? <SceneCaption store={store} scene={scene} /> : null}
      <p data-clip-credit="" className="text-label text-ink-muted">
        {credit !== null && clip.licenceUrl ? (
          <>
            {credit}
            <Link href={clip.licenceUrl} target="_blank" rel="noopener noreferrer">
              {clip.licence}
            </Link>
            .
          </>
        ) : (
          clip.credit
        )}
      </p>
      <SceneLegend scene={scene} />
    </div>
  );
}

function ClipFile({ clip, onStart }: { clip: MissionClip; onStart: () => void }) {
  const [stageRef, width] = useStageWidth(720);
  const orientation = autoOrientation(width);
  const state = useClipScene(clip.path, clip.sha256);
  return (
    <div ref={stageRef} className="min-w-0">
      {state.status === "loading" ? (
        <div
          data-clip-stage="loading"
          aria-busy="true"
          className={`${ASPECT[orientation]} flex w-full items-center justify-center bg-surface-panel`}
        >
          <p role="status" className="text-label text-ink-muted">
            {CLIP_LOADING}
          </p>
        </div>
      ) : state.status === "error" ? (
        <ClipError />
      ) : (
        <ClipReady scene={state.scene} clip={clip} orientation={orientation} onStart={onStart} />
      )}
    </div>
  );
}

export function ClipStage({ clip, onStart }: ClipStageProps) {
  return clip ? <ClipFile clip={clip} onStart={onStart} /> : <ClipError />;
}
