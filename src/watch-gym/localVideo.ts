// The learner's own clip file as a clip source (08-18, ADR 0008, D-30): a native <video> with no
// browser controls, driven through the same `ClipSource` interface as the reconstruction, so the one
// `PlaybackBar` plays either. The file is opened by object URL and decoded by the browser; nothing is
// read into JS memory, uploaded or stored (T-08-42, T-08-43). A file the browser cannot play raises
// the media `error` event, which becomes the failed state the stage turns into the error copy.
//
// `createLocalVideoSource(video)` wraps the element; `createLocalPlaybackStore(source)` shows it to the
// bar as the playback store the bar already reads (time, play state, speed, a 1/25 s frame step).
import { createStore, type StoreApi } from "zustand/vanilla";
import type { PlaybackState } from "../scene/playback/store.ts";
import { type ClipSource, speedOf } from "./clipSource.ts";

/** What this module uses of an HTMLVideoElement, so a plain object can stand in for it in node. */
export interface VideoLike extends EventTarget {
  currentTime: number;
  readonly duration: number;
  readonly paused: boolean;
  readonly ended: boolean;
  playbackRate: number;
  play(): Promise<void> | undefined;
  pause(): void;
}

/** One frame of a 25 fps broadcast clip: the step of "Previous frame" and "Next frame". */
export const FRAME_SECONDS = 0.04;

/** The media events after which time, play state, speed or duration may have changed. */
const CHANGE_EVENTS = [
  "loadedmetadata",
  "durationchange",
  "timeupdate",
  "play",
  "playing",
  "pause",
  "ended",
  "ratechange",
  "seeked",
];

export interface LocalVideoSource extends ClipSource {
  /** True once the browser reported it cannot play the file. */
  failed(): boolean;
  /** Calls `cb` once if the file cannot be played; returns the unsubscribe. */
  onError(cb: () => void): () => void;
  /** Removes every listener this source added to the element. */
  dispose(): void;
}

export function createLocalVideoSource(video: VideoLike): LocalVideoSource {
  const listeners = new Set<() => void>();
  const errorListeners = new Set<() => void>();
  let failed = false;
  // A WebM written by MediaRecorder (or a screen recorder) can report an infinite duration. Seeking
  // far past the end makes the browser read the real one; then the clip goes back to its start.
  let probing = false;

  const notify = () => {
    for (const cb of [...listeners]) cb();
  };

  const finite = () => (Number.isFinite(video.duration) ? Math.max(0, video.duration) : 0);

  const onChange = () => {
    if (video.duration === Number.POSITIVE_INFINITY && !failed) {
      if (!probing) {
        probing = true;
        video.currentTime = 1e101;
      }
      return;
    }
    if (probing) {
      probing = false;
      video.currentTime = 0;
    }
    notify();
  };

  const onFail = () => {
    if (failed) return;
    failed = true;
    for (const cb of [...errorListeners]) cb();
    notify();
  };

  for (const type of CHANGE_EVENTS) video.addEventListener(type, onChange);
  video.addEventListener("error", onFail);

  return {
    currentTime() {
      const end = finite();
      const t = Math.max(0, video.currentTime);
      return end > 0 ? Math.min(end, t) : 0;
    },
    seek(t) {
      const end = finite();
      video.currentTime = Math.min(end, Math.max(0, t));
      notify();
    },
    play() {
      if (failed || finite() <= 0) return;
      if (video.ended) video.currentTime = 0;
      // The browser may refuse a play it did not see a press for; the press is on the bar, so this
      // only rejects for a file that cannot play, which the error event reports.
      video.play()?.catch(() => {});
    },
    pause() {
      video.pause();
    },
    duration: finite,
    playing: () => !video.paused && !video.ended,
    ended: () => video.ended,
    speed: () => speedOf(video.playbackRate),
    setSpeed(speed) {
      if (speedOf(speed) !== speed) return;
      video.playbackRate = speed;
      notify();
    },
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    failed: () => failed,
    onError(cb) {
      errorListeners.add(cb);
      return () => errorListeners.delete(cb);
    },
    dispose() {
      for (const type of CHANGE_EVENTS) video.removeEventListener(type, onChange);
      video.removeEventListener("error", onFail);
      listeners.clear();
      errorListeners.clear();
    },
  };
}

export interface LocalPlaybackStore {
  store: StoreApi<PlaybackState>;
  /** Stops following the source. */
  dispose(): void;
}

/**
 * The source as the playback store the `PlaybackBar` reads. The bar's buttons call the source; the
 * store follows its events, and while the video plays it also follows animation frames so the readout
 * moves smoothly (`timeupdate` alone fires about four times a second).
 */
export function createLocalPlaybackStore(
  source: ClipSource,
  frames: {
    request: (cb: () => void) => number;
    cancel: (id: number) => void;
  } | null = typeof requestAnimationFrame === "function"
    ? {
        request: (cb) => requestAnimationFrame(cb),
        cancel: (id) => cancelAnimationFrame(id),
      }
    : null,
): LocalPlaybackStore {
  const read = () => {
    const to = source.duration();
    return {
      t: source.currentTime(),
      duration: to,
      from: 0,
      to,
      keyframes: [0, to],
      playing: source.playing(),
      ended: source.ended(),
      speed: source.speed(),
      holdMs: 0,
    };
  };

  const store = createStore<PlaybackState>()((set, get) => {
    const step = (delta: number) => {
      source.pause();
      source.seek(source.currentTime() + delta);
    };
    return {
      ...read(),
      motion: "smooth",
      play: () => source.play(),
      pause: () => source.pause(),
      toggle() {
        if (get().playing) source.pause();
        else source.play();
      },
      replay() {
        source.seek(0);
        source.play();
      },
      seek: (t) => source.seek(t),
      stepNext: () => step(FRAME_SECONDS),
      stepPrev: () => step(-FRAME_SECONDS),
      jumpBy: (seconds) => source.seek(source.currentTime() + seconds),
      first: () => source.seek(0),
      last: () => source.seek(source.duration()),
      setSpeed: (speed) => source.setSpeed(speed),
      setMotion: (motion) => set({ motion }),
      // The video keeps its own clock; there is nothing to advance by hand.
      tick: () => {},
      load: () => set(read()),
    };
  });

  let frame: number | null = null;
  const sync = () => store.setState(read());
  const loop = () => {
    frame = null;
    sync();
    if (source.playing() && frames) frame = frames.request(loop);
  };
  const unsubscribe = source.subscribe(() => {
    sync();
    if (frames && frame === null && source.playing()) frame = frames.request(loop);
  });
  sync();

  return {
    store,
    dispose() {
      unsubscribe();
      if (frame !== null && frames) frames.cancel(frame);
      frame = null;
    },
  };
}
