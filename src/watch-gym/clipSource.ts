// One interface for both clip sources of the Watch Gym (ADR 0008, D-30): the reconstruction (the
// scene clock) and the learner's own local file (a native <video>). The playback bar, the reveal and
// the replay talk to a `ClipSource`, never to the source type; only `ClipStage` knows which one it
// draws. Pure: no React and no DOM, so the adapters are tested in node.
import type { StoreApi } from "zustand/vanilla";
import { type PlaybackState, SPEEDS, type Speed } from "../scene/playback/store.ts";

export interface ClipSource {
  /** Seconds into the played part. */
  currentTime(): number;
  /** Move to `t` (clamped into the played part) and stay paused or playing as before. */
  seek(t: number): void;
  play(): void;
  pause(): void;
  /** Length of the played part in seconds; 0 until it is known. */
  duration(): number;
  playing(): boolean;
  /** True once playback reached the end. */
  ended(): boolean;
  speed(): Speed;
  /** 1/4, 1/2 or 1; any other value is ignored. */
  setSpeed(speed: number): void;
  /** Calls `cb` whenever time, play state, speed or duration changes; returns the unsubscribe. */
  subscribe(cb: () => void): () => void;
}

/** The scene clock (the reconstruction) as a clip source: the played part is the mission window. */
export function sceneClipSource(store: StoreApi<PlaybackState>): ClipSource {
  return {
    currentTime: () => store.getState().t,
    seek: (t) => store.getState().seek(t),
    play: () => store.getState().play(),
    pause: () => store.getState().pause(),
    duration: () => store.getState().to,
    playing: () => store.getState().playing,
    ended: () => store.getState().ended,
    speed: () => store.getState().speed,
    setSpeed: (speed) => store.getState().setSpeed(speed),
    subscribe: (cb) => store.subscribe(() => cb()),
  };
}

/** The speed a media rate stands for (1 when it is none of the three). */
export function speedOf(rate: number): Speed {
  return SPEEDS.find((s) => s === rate) ?? 1;
}
