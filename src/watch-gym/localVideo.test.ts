import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createPlaybackStore } from "../scene/playback/store.ts";
import { sceneSchema } from "../scene/schema.ts";
import { type ClipSource, sceneClipSource } from "./clipSource.ts";
import {
  createLocalPlaybackStore,
  createLocalVideoSource,
  FRAME_SECONDS,
  type VideoLike,
} from "./localVideo.ts";

/** A stand-in for a <video>: the same fields, events and calls the adapter uses. */
class FakeVideo extends EventTarget implements VideoLike {
  currentTime = 0;
  duration = Number.NaN;
  paused = true;
  ended = false;
  playbackRate = 1;
  playCalls = 0;
  play() {
    this.playCalls += 1;
    this.paused = false;
    this.ended = false;
    this.fire("play");
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
    this.fire("pause");
  }
  fire(type: string) {
    this.dispatchEvent(new Event(type));
  }
  /** The browser read the file's length. */
  load(seconds: number) {
    this.duration = seconds;
    this.fire("loadedmetadata");
  }
}

function ready(seconds = 10) {
  const video = new FakeVideo();
  const source = createLocalVideoSource(video);
  video.load(seconds);
  return { video, source };
}

describe("local video source", () => {
  it("reports no length until the file is read, then its length", () => {
    const video = new FakeVideo();
    const source = createLocalVideoSource(video);
    expect(source.duration()).toBe(0);
    video.load(12.5);
    expect(source.duration()).toBe(12.5);
  });

  it("plays and pauses the element and reports the play state", () => {
    const { video, source } = ready();
    expect(source.playing()).toBe(false);
    source.play();
    expect(video.playCalls).toBe(1);
    expect(source.playing()).toBe(true);
    source.pause();
    expect(source.playing()).toBe(false);
  });

  it("seeks inside the file and clamps outside it", () => {
    const { video, source } = ready(10);
    source.seek(4.2);
    expect(video.currentTime).toBe(4.2);
    source.seek(-3);
    expect(video.currentTime).toBe(0);
    source.seek(99);
    expect(video.currentTime).toBe(10);
  });

  it("plays again from the start once it has ended", () => {
    const { video, source } = ready(10);
    video.currentTime = 10;
    video.ended = true;
    video.paused = true;
    source.play();
    expect(video.currentTime).toBe(0);
    expect(source.playing()).toBe(true);
  });

  it("maps the three speeds to playbackRate and ignores any other", () => {
    const { video, source } = ready();
    source.setSpeed(0.25);
    expect(video.playbackRate).toBe(0.25);
    expect(source.speed()).toBe(0.25);
    source.setSpeed(0.5);
    expect(video.playbackRate).toBe(0.5);
    source.setSpeed(2);
    expect(video.playbackRate).toBe(0.5);
    source.setSpeed(1);
    expect(source.speed()).toBe(1);
  });

  it("tells subscribers when time or play state changes, and stops after unsubscribe", () => {
    const { video, source } = ready();
    const cb = vi.fn();
    const off = source.subscribe(cb);
    video.currentTime = 1;
    video.fire("timeupdate");
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    video.fire("timeupdate");
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it("goes to the failed state on the media error event and tells its listener once", () => {
    const video = new FakeVideo();
    const source = createLocalVideoSource(video);
    const onError = vi.fn();
    source.onError(onError);
    expect(source.failed()).toBe(false);
    video.fire("error");
    video.fire("error");
    expect(source.failed()).toBe(true);
    expect(onError).toHaveBeenCalledTimes(1);
    source.play();
    expect(video.playCalls).toBe(0);
  });

  it("learns the length of a recording that reports an infinite one, then returns to the start", () => {
    const video = new FakeVideo();
    const source = createLocalVideoSource(video);
    video.duration = Number.POSITIVE_INFINITY;
    video.fire("loadedmetadata");
    expect(video.currentTime).toBe(1e101);
    expect(source.duration()).toBe(0);
    // The browser read to the end and now knows the length.
    video.duration = 2;
    video.fire("durationchange");
    expect(video.currentTime).toBe(0);
    expect(source.duration()).toBe(2);
  });

  it("removes its listeners on dispose", () => {
    const { video, source } = ready();
    const cb = vi.fn();
    source.subscribe(cb);
    source.dispose();
    video.fire("timeupdate");
    expect(cb).not.toHaveBeenCalled();
  });
});

describe("local playback store (what the PlaybackBar reads)", () => {
  it("follows the source: length, readout time, play state and speed", () => {
    const { video, source } = ready(8);
    const { store } = createLocalPlaybackStore(source, null);
    expect(store.getState()).toMatchObject({ from: 0, to: 8, t: 0, playing: false, speed: 1 });
    store.getState().toggle();
    expect(store.getState().playing).toBe(true);
    video.currentTime = 3;
    video.fire("timeupdate");
    expect(store.getState().t).toBe(3);
    store.getState().setSpeed(0.5);
    expect(store.getState().speed).toBe(0.5);
    store.getState().toggle();
    expect(store.getState().playing).toBe(false);
  });

  it("steps one frame and pauses, scrubs, and replays from the start", () => {
    const { video, source } = ready(8);
    const { store } = createLocalPlaybackStore(source, null);
    store.getState().seek(2);
    store.getState().stepNext();
    expect(video.currentTime).toBeCloseTo(2 + FRAME_SECONDS, 9);
    store.getState().stepPrev();
    store.getState().stepPrev();
    expect(video.currentTime).toBeCloseTo(2 - FRAME_SECONDS, 9);
    store.getState().replay();
    expect(video.currentTime).toBe(0);
    expect(store.getState().playing).toBe(true);
  });

  it("asks for animation frames while playing and cancels them on dispose", () => {
    const { source } = ready(8);
    const requested: (() => void)[] = [];
    const cancel = vi.fn();
    const { dispose } = createLocalPlaybackStore(source, {
      request: (cb) => requested.push(cb),
      cancel,
    });
    source.play();
    expect(requested.length).toBe(1);
    requested[0]?.();
    expect(requested.length).toBe(2);
    dispose();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe("one interface for both sources (D-30 invariant)", () => {
  const scene = sceneSchema.parse(
    JSON.parse(
      readFileSync(join(process.cwd(), "src", "scene", "fixtures", "authored.json"), "utf8"),
    ),
  );

  /** The reconstruction (scene clock) and the local file, each as a ClipSource of about 4 s. */
  function sources(): [string, ClipSource][] {
    const store = createPlaybackStore(scene, { motion: "smooth" });
    const { source } = ready(4);
    return [
      ["reconstruction", sceneClipSource(store)],
      ["local file", source],
    ];
  }

  it.each(["reconstruction", "local file"])(
    "%s: play, pause, seek and the three speeds work",
    (name) => {
      const source = sources().find(([n]) => n === name)?.[1] as ClipSource;
      expect(source.duration()).toBeGreaterThan(0);
      source.play();
      expect(source.playing()).toBe(true);
      source.pause();
      expect(source.playing()).toBe(false);
      source.seek(1.5);
      expect(source.currentTime()).toBeCloseTo(1.5, 9);
      for (const speed of [0.25, 0.5, 1] as const) {
        source.setSpeed(speed);
        expect(source.speed()).toBe(speed);
      }
      source.seek(source.duration());
      expect(source.currentTime()).toBeCloseTo(source.duration(), 9);
    },
  );
});
