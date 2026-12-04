// The Watch Gym clip stage (08-08, UI-SPEC "Watch Gym player" item 3, E11, Inkworks V6): the mission's
// reconstruction on the Pitch Standard with the Phase 3 playback bar, captions, the data credit and
// the clip's own legend. Only the mission window [from, to] plays and the scrubber spans only it
// (08-06); nothing moves before Play (rule 2). The stage keeps its aspect box and says "Loading…"
// until the file is read; a missing or hash-mismatched file shows the clip data error panel.
// At the reveal (08-11, item 6) the clock pauses at the question moment and `InkTrace` (ADR 0021,
// its own lazy chunk) draws in over the key event's line; under reduced motion the draw is instant.
// "Watch it again" replays the window from its start, only on press, and lifts the trace.
// The second clip source (08-18, ADR 0008, D-30) is the learner's own file: a native <video> with no
// browser controls under the same PlaybackBar, through the same `ClipSource` interface. The stage is
// the only place that knows which of the two it draws; at the reveal the video pauses where it is.
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import type { StoreApi } from "zustand/vanilla";
import { useStageWidth } from "../content/mdx/SceneStill.tsx";
import { useLessonFrame } from "../content/runtime/context.ts";
import { SceneLegend } from "../interactions/SceneLegend.tsx";
import { useSceneClock } from "../interactions/scene-playback/ScenePlayback.tsx";
import { unitsPerPx } from "../pitch/glyphs/glyphSize.ts";
import { SceneLayer } from "../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../pitch/legend/glyphIds.ts";
import { Pitch, usePitch } from "../pitch/Pitch.tsx";
import { autoOrientation, type Orientation } from "../pitch/view.ts";
import { getFeedbackContext, setFeedbackContext } from "../progress/feedbackContext.ts";
import { sceneInWindow } from "../scene/playback/caption.ts";
import { PlaybackBar } from "../scene/playback/PlaybackBar.tsx";
import { SceneCaption } from "../scene/playback/SceneCaption.tsx";
import type { PlaybackState } from "../scene/playback/store.ts";
import type { Scene, SceneEvent } from "../scene/schema.ts";
import { Link } from "../ui/Link.tsx";
import { StatusPanel } from "../ui/shell/StatusPanel.tsx";
import { useClipScene } from "./clipScene.ts";
import type { ClipSource } from "./clipSource.ts";
import type { RevealMoment } from "./frozenFrame.ts";
import type { LocalClip } from "./LocalClipPicker.tsx";
import { createLocalPlaybackStore, createLocalVideoSource } from "./localVideo.ts";
import type { MissionClip } from "./missions.ts";

export type { ClipSource };

export const CLIP_LOADING = "Loading…";
export const CLIP_ERROR_HEADING = "The clip data didn’t load";
export const CLIP_ERROR_BODY =
  "Run npm run data, then reload this page. If it happens again, run npm run validate and read its message.";

// The Inkworks layer is its own chunk, loaded only when a reveal traces a key event.
const InkTrace = lazy(() => import("../inkworks/InkTrace.tsx"));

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
  /** Set at the reveal: the clock pauses at `t` and the key event is traced. */
  reveal?: RevealMoment | null;
  /** Bumped by "Watch it again": each new value replays the window from its start. */
  replay?: number;
  /** The learner's own file; when set it plays instead of the reconstruction (`clip` may be null). */
  local?: LocalClip | null;
  /** The browser could not play `local`: the host goes back to the reconstruction. */
  onLocalError?: () => void;
  /** The answer was checked: the learner's own file pauses where it is (no scene, so no key event). */
  revealed?: boolean;
  /** Hide the numeric scene-time readout while keeping the scrubber (session mode). */
  hideReadout?: boolean;
}

function ClipError() {
  return (
    <div data-clip-stage="error">
      <StatusPanel tone="danger" heading={CLIP_ERROR_HEADING} body={CLIP_ERROR_BODY} />
    </div>
  );
}

/** The key event's line, traced in ink (ADR 0021): from where it starts to where it ends. */
function RevealTrace({ event }: { event: SceneEvent }) {
  const { view } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  const d = `M${event.start.x} ${event.start.y}L${event.end.x} ${event.end.y}`;
  return (
    <g data-reveal-trace={event.id}>
      <Suspense fallback={null}>
        <InkTrace d={d} phase={event.id} u={u} />
      </Suspense>
    </g>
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
  reveal,
  replay,
  hideReadout = false,
}: {
  scene: Scene;
  clip: MissionClip;
  orientation: Orientation;
  onStart: () => void;
  reveal: RevealMoment | null;
  replay: number;
  hideReadout?: boolean;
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
  // The reveal: pause at the question moment and trace the key event, once per reveal.
  const [traced, setTraced] = useState<SceneEvent | null>(null);
  useEffect(() => {
    if (!reveal) return;
    store.getState().pause();
    store.getState().seek(reveal.t);
    setTraced(reveal.event);
  }, [store, reveal]);
  // "Watch it again": only a press made while this stage is on screen replays. A stage that mounts
  // after an earlier press (the learner opened their own file and came back) starts from that count,
  // so nothing plays before Play (WR-04).
  const baseReplay = useRef(replay);
  useEffect(() => {
    if (replay === baseReplay.current) return;
    baseReplay.current = replay;
    setTraced(null);
    store.getState().replay();
  }, [store, replay]);
  const credit = clip.credit.endsWith(`${clip.licence}.`)
    ? clip.credit.slice(0, clip.credit.length - clip.licence.length - 1)
    : null;
  return (
    <div data-clip-stage="ready" data-motion={motion} className="flex min-w-0 flex-col gap-2">
      <Pitch
        title={scene.label}
        desc={describeScene(sceneInWindow(scene, clip.window))}
        orientation={orientation}
        length={scene.pitch.length}
        width={scene.pitch.width}
      >
        <ClockLayer scene={scene} store={store} />
        {traced ? <RevealTrace event={traced} /> : null}
      </Pitch>
      <PlaybackBar store={store} hideReadout={hideReadout} />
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

function ClipFile({
  clip,
  onStart,
  reveal,
  replay,
  hideReadout = false,
}: {
  clip: MissionClip;
  onStart: () => void;
  reveal: RevealMoment | null;
  replay: number;
  hideReadout?: boolean;
}) {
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
        <ClipReady
          scene={state.scene}
          clip={clip}
          orientation={orientation}
          onStart={onStart}
          reveal={reveal}
          replay={replay}
          hideReadout={hideReadout}
        />
      )}
    </div>
  );
}

/**
 * The learner's own file in a native <video> at 16:9 with no browser controls, and the playback bar
 * over it. Nothing is read into JS memory: the browser decodes the object URL. The first press of
 * Play, a step or a scrub wakes the panel; the reveal pauses where the clip is (the learner scrubs
 * back to the moment); "Watch it again" plays from the start.
 */
function LocalStage({
  local,
  onStart,
  reveal,
  replay,
  revealed,
  hideReadout = false,
  onError,
}: {
  local: LocalClip;
  onStart: () => void;
  reveal: RevealMoment | null;
  replay: number;
  revealed: boolean;
  hideReadout?: boolean;
  onError: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [bridge, setBridge] = useState<{
    store: StoreApi<PlaybackState>;
    source: ClipSource;
  } | null>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  // Created before paint, so the bar is there with the video.
  // biome-ignore lint/correctness/useExhaustiveDependencies: one source per file (its object URL).
  useLayoutEffect(() => {
    const element = video.current;
    if (!element) return;
    const source = createLocalVideoSource(element);
    const { store, dispose } = createLocalPlaybackStore(source);
    const off = source.onError(() => onErrorRef.current());
    if (element.error) onErrorRef.current();
    setBridge({ store, source });
    return () => {
      off();
      dispose();
      source.dispose();
      setBridge(null);
    };
  }, [local.url]);
  const started = useRef(false);
  useEffect(() => {
    if (!bridge) return;
    const check = (state: PlaybackState) => {
      if (started.current || !clipStarted(state)) return;
      started.current = true;
      onStart();
    };
    check(bridge.store.getState());
    return bridge.store.subscribe(check);
  }, [bridge, onStart]);
  useEffect(() => {
    if ((reveal || revealed) && bridge) bridge.source.pause();
  }, [reveal, revealed, bridge]);
  // Only a press made while this file is on screen replays it.
  const baseReplay = useRef(replay);
  useEffect(() => {
    if (replay === baseReplay.current || !bridge) return;
    baseReplay.current = replay;
    bridge.store.getState().replay();
  }, [replay, bridge]);
  return (
    <div data-clip-stage="local" className="flex min-w-0 flex-col gap-2">
      {/* biome-ignore lint/a11y/useMediaCaption: the learner's own file; there are no captions to give. */}
      <video
        ref={video}
        src={local.url}
        playsInline
        preload="metadata"
        aria-label="Your own clip"
        className="aspect-video w-full bg-surface-panel"
      />
      {bridge ? <PlaybackBar store={bridge.store} hideReadout={hideReadout} /> : null}
    </div>
  );
}

export function ClipStage({
  clip,
  onStart,
  reveal = null,
  replay = 0,
  local = null,
  onLocalError,
  revealed = false,
  hideReadout = false,
}: ClipStageProps) {
  if (local) {
    return (
      <LocalStage
        key={local.url}
        local={local}
        onStart={onStart}
        reveal={reveal}
        replay={replay}
        revealed={revealed}
        hideReadout={hideReadout}
        onError={onLocalError ?? (() => {})}
      />
    );
  }
  return clip ? (
    <ClipFile
      clip={clip}
      onStart={onStart}
      reveal={reveal}
      replay={replay}
      hideReadout={hideReadout}
    />
  ) : (
    <ClipError />
  );
}
