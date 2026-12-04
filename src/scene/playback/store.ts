// Playback clock: scene state is f(t), so the store holds only the clock (t, playing, speed, motion)
// and every transition is a pure function of its inputs. There are no timers in here: the single
// requestAnimationFrame loop in loop.ts calls `tick(dtMs)`, and tests call it directly in node.
// The store is a factory, never a module singleton, so each scene and each test gets its own clock.
// An optional window { from, to } lets a lesson or mission play only part of a longer scene: the clock
// starts at `from`, every move is clamped to [from, to], and the sequence ends at `to` (D-31).
import { createStore, type StoreApi } from "zustand/vanilla";
import type { Scene } from "../schema.ts";
import { keyframeTimes, type MotionMode, sceneDuration } from "./sample.ts";

/** A part of a scene to play, in scene seconds. */
export interface PlaybackWindow {
  from: number;
  to: number;
}

export type Speed = 0.25 | 0.5 | 1;
export const SPEEDS: readonly Speed[] = [0.25, 0.5, 1];
/** Stepped mode holds each keyframe for this long at speed 1 (divided by the speed). */
export const STEP_HOLD_MS = 500;
/** Two times closer than this are the same time (float noise from summing small ticks). */
const EPSILON = 1e-9;

export interface PlaybackState {
  /** Playback time in seconds, from..to. */
  t: number;
  /** Length of the whole scene in seconds. */
  duration: number;
  /** First time of the played part: 0, or the window start. */
  from: number;
  /** Last time of the played part: the scene duration, or the window end. */
  to: number;
  /** Sorted unique frame times inside from..to, plus both ends. */
  keyframes: number[];
  playing: boolean;
  /** True once playback reached (or was moved to) the end `to`; Play then restarts at `from`. */
  ended: boolean;
  speed: Speed;
  motion: MotionMode;
  /** Stepped mode: milliseconds spent on the current keyframe. */
  holdMs: number;
  play(): void;
  pause(): void;
  toggle(): void;
  replay(): void;
  seek(t: number): void;
  stepNext(): void;
  stepPrev(): void;
  jumpBy(seconds: number): void;
  first(): void;
  last(): void;
  setSpeed(speed: number): void;
  setMotion(motion: MotionMode): void;
  /** Advance the clock by `dtMs` of wall time. Does nothing while paused. */
  tick(dtMs: number): void;
  /** Reset to a new scene, paused at its start (the window start when the store has a window). */
  load(scene: Scene): void;
}

/** Stepped when the learner asked the system for reduced motion, otherwise smooth. */
export function defaultMotion(prefersReducedMotion: boolean): MotionMode {
  return prefersReducedMotion ? "stepped" : "smooth";
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * The played part of a scene. A window is clamped to the scene (0..duration); one that is empty
 * after clamping is ignored, so a bad value plays the whole scene instead of nothing (T-08-12).
 */
export function resolveWindow(
  duration: number,
  requested: PlaybackWindow | undefined,
): PlaybackWindow {
  if (requested === undefined) return { from: 0, to: duration };
  const from = clamp(requested.from, 0, duration);
  const to = clamp(requested.to, 0, duration);
  return from < to ? { from, to } : { from: 0, to: duration };
}

export function createPlaybackStore(
  scene: Scene,
  options: { motion: MotionMode; window?: PlaybackWindow },
): StoreApi<PlaybackState> {
  const clockFor = (s: Scene) => {
    const duration = sceneDuration(s);
    const { from, to } = resolveWindow(duration, options.window);
    const inside = keyframeTimes(s).filter((k) => k > from && k < to);
    return {
      t: from,
      duration,
      from,
      to,
      keyframes: [from, ...inside, to],
      playing: false,
      ended: false,
      holdMs: 0,
    };
  };

  return createStore<PlaybackState>()((set, get) => {
    /** Move to `t`, paused. */
    const moveTo = (t: number) => {
      const { from, to } = get();
      const next = clamp(t, from, to);
      set({ t: next, playing: false, ended: to > from && next >= to, holdMs: 0 });
    };

    return {
      ...clockFor(scene),
      speed: 1,
      motion: options.motion,

      play() {
        const { from, to, ended, playing } = get();
        if (to <= from || playing) return;
        if (ended) {
          get().replay();
          return;
        }
        set({ playing: true, holdMs: 0 });
      },
      pause() {
        set({ playing: false });
      },
      toggle() {
        if (get().playing) get().pause();
        else get().play();
      },
      replay() {
        const { from, to } = get();
        if (to <= from) return;
        set({ t: from, ended: false, playing: true, holdMs: 0 });
      },
      seek(t) {
        moveTo(t);
      },
      stepNext() {
        const { t, keyframes, to } = get();
        moveTo(keyframes.find((k) => k > t + EPSILON) ?? to);
      },
      stepPrev() {
        const { t, keyframes, from } = get();
        moveTo([...keyframes].reverse().find((k) => k < t - EPSILON) ?? from);
      },
      jumpBy(seconds) {
        moveTo(get().t + seconds);
      },
      first() {
        moveTo(get().from);
      },
      last() {
        moveTo(get().to);
      },
      setSpeed(speed) {
        const allowed = SPEEDS.find((s) => s === speed);
        if (allowed !== undefined) set({ speed: allowed, holdMs: 0 });
      },
      setMotion(motion) {
        set({ motion, holdMs: 0 });
      },

      tick(dtMs) {
        const { playing, t, to, speed, motion, keyframes, holdMs } = get();
        if (!playing || dtMs <= 0) return;
        const finish = () => set({ t: to, playing: false, ended: true, holdMs: 0 });

        if (motion === "stepped") {
          // Hold each keyframe for STEP_HOLD_MS / speed, then jump to the next; no interpolation.
          const hold = STEP_HOLD_MS / speed;
          let spent = holdMs + dtMs;
          let at = t;
          while (spent >= hold) {
            spent -= hold;
            const next = keyframes.find((k) => k > at + EPSILON);
            if (next === undefined || next >= to) return finish();
            at = next;
          }
          set({ t: at, holdMs: spent });
          return;
        }

        const next = Math.min(to, t + (dtMs / 1000) * speed);
        if (next >= to) finish();
        else set({ t: next });
      },

      load(next) {
        set(clockFor(next));
      },
    };
  });
}
