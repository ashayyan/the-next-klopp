import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { makeStressScene } from "../fixtures/stress.ts";
import { type Scene, sceneSchema } from "../schema.ts";
import { parseScene } from "../validate.ts";
import { createSampler } from "./sample.ts";
import { createPlaybackStore, defaultMotion } from "./store.ts";

function fixture(name: string): Scene {
  const path = join(process.cwd(), "src", "scene", "fixtures", `${name}.json`);
  return sceneSchema.parse(JSON.parse(readFileSync(path, "utf8")));
}

const authored = fixture("authored"); // frames at t 0, 2 and 4 s
const reconstruction = fixture("reconstruction");

/** Call tick with 100 ms steps until `ms` of wall time has passed. */
function run(store: ReturnType<typeof createPlaybackStore>, ms: number): void {
  for (let spent = 0; spent < ms - 1e-9; spent += 100) store.getState().tick(100);
}

describe("playback store: the tracer path", () => {
  it("opens paused at t 0 and does not advance before play()", () => {
    const store = createPlaybackStore(authored, { motion: "smooth" });
    run(store, 2000);
    const s = store.getState();
    expect(s.t).toBe(0);
    expect(s.playing).toBe(false);
    expect(s.duration).toBe(4);
    expect(s.speed).toBe(1);
  });

  it("is at t 3.2 after 3200 ms of ticks and samples the expected defender position", () => {
    const store = createPlaybackStore(authored, { motion: "smooth" });
    store.getState().play();
    run(store, 3200);
    const s = store.getState();
    expect(s.t).toBeCloseTo(3.2, 9);
    const defender = createSampler(authored)(s.t, s.motion).entities.find((e) => e.id === "home-4");
    expect(defender?.x).toBeCloseTo(23.6, 9);
    expect(defender?.y).toBeCloseTo(24.0, 9);
  });

  it("stops at the end: t is the duration, playing false, ended true", () => {
    const store = createPlaybackStore(authored, { motion: "smooth" });
    store.getState().play();
    run(store, 9000);
    const s = store.getState();
    expect(s.t).toBe(4);
    expect(s.playing).toBe(false);
    expect(s.ended).toBe(true);
  });

  it("restarts from 0 when play() is pressed after the end", () => {
    const store = createPlaybackStore(authored, { motion: "smooth" });
    store.getState().play();
    run(store, 9000);
    store.getState().play();
    const s = store.getState();
    expect(s.t).toBe(0);
    expect(s.playing).toBe(true);
    expect(s.ended).toBe(false);
  });

  it("plays the real reconstruction to its last frame in about 19 s", () => {
    const store = createPlaybackStore(reconstruction, { motion: "smooth" });
    store.getState().play();
    run(store, 10000);
    expect(store.getState().t).toBeCloseTo(10, 6);
    run(store, 10000);
    const s = store.getState();
    expect(s.ended).toBe(true);
    expect(s.t).toBe(s.duration);
    expect(s.duration).toBeGreaterThan(18.5);
  });

  it("load() resets to paused at 0 for a new scene", () => {
    const store = createPlaybackStore(authored, { motion: "smooth" });
    store.getState().play();
    run(store, 1000);
    store.getState().load(reconstruction);
    const s = store.getState();
    expect([s.t, s.playing, s.ended]).toEqual([0, false, false]);
    expect(s.duration).toBe(reconstruction.frames[reconstruction.frames.length - 1]?.t);
  });
});

function fresh(motion: "smooth" | "stepped" = "smooth") {
  return createPlaybackStore(authored, { motion }); // keyframes at 0, 2 and 4 s
}

describe("playback store: transport", () => {
  it("stepNext moves to the next keyframe and pauses", () => {
    const store = fresh();
    store.getState().play();
    store.getState().stepNext();
    expect(store.getState().t).toBe(2);
    expect(store.getState().playing).toBe(false);
    store.getState().stepNext();
    store.getState().stepNext(); // already at the last keyframe: stays there
    expect(store.getState().t).toBe(4);
    store.getState().stepPrev();
    expect(store.getState().t).toBe(2);
    store.getState().seek(1.3);
    store.getState().stepPrev();
    expect(store.getState().t).toBe(0);
    store.getState().stepPrev(); // already at the first keyframe: stays there
    expect(store.getState().t).toBe(0);
  });

  it("stepNext from between keyframes goes to the next later keyframe", () => {
    const store = fresh();
    store.getState().seek(2.5);
    store.getState().stepNext();
    expect(store.getState().t).toBe(4);
  });

  it("first and last go to 0 and the duration and pause; last marks the sequence ended", () => {
    const store = fresh();
    store.getState().play();
    store.getState().last();
    expect(store.getState().t).toBe(4);
    expect(store.getState().playing).toBe(false);
    expect(store.getState().ended).toBe(true);
    store.getState().first();
    expect(store.getState().t).toBe(0);
    expect(store.getState().ended).toBe(false);
  });

  it("jumpBy moves one second and clamps to 0..duration", () => {
    const store = fresh();
    store.getState().jumpBy(1);
    expect(store.getState().t).toBe(1);
    store.getState().jumpBy(-1);
    store.getState().jumpBy(-1);
    expect(store.getState().t).toBe(0);
    store.getState().seek(3.5);
    store.getState().jumpBy(1);
    expect(store.getState().t).toBe(4);
  });

  it("seek pauses, clamps and clears the ended flag when moved back", () => {
    const store = fresh();
    store.getState().play();
    store.getState().seek(99);
    expect(store.getState().t).toBe(4);
    expect(store.getState().playing).toBe(false);
    store.getState().seek(-5);
    expect(store.getState().t).toBe(0);
    expect(store.getState().ended).toBe(false);
  });

  it("setSpeed accepts only 0.25, 0.5 and 1", () => {
    const store = fresh();
    store.getState().setSpeed(0.5);
    expect(store.getState().speed).toBe(0.5);
    store.getState().setSpeed(2);
    store.getState().setSpeed(0.3);
    expect(store.getState().speed).toBe(0.5);
    store.getState().setSpeed(0.25);
    expect(store.getState().speed).toBe(0.25);
    store.getState().setSpeed(1);
    expect(store.getState().speed).toBe(1);
  });

  it("smooth playback at 0.5 speed advances half as fast", () => {
    const store = fresh();
    store.getState().setSpeed(0.5);
    store.getState().play();
    run(store, 2000);
    expect(store.getState().t).toBeCloseTo(1, 9);
  });
});

describe("playback store: stepped motion", () => {
  it("holds each keyframe for 500 ms at speed 1, then jumps to the next keyframe", () => {
    const store = fresh("stepped");
    store.getState().play();
    store.getState().tick(499);
    expect(store.getState().t).toBe(0);
    store.getState().tick(1);
    expect(store.getState().t).toBe(2);
    store.getState().tick(499);
    expect(store.getState().t).toBe(2);
    store.getState().tick(1);
    expect(store.getState().t).toBe(4);
  });

  it("needs 1000 ms per keyframe at speed 0.5 and ends on the last keyframe", () => {
    const store = fresh("stepped");
    store.getState().setSpeed(0.5);
    store.getState().play();
    store.getState().tick(999);
    expect(store.getState().t).toBe(0);
    store.getState().tick(1);
    expect(store.getState().t).toBe(2);
    store.getState().tick(1000);
    const s = store.getState();
    expect([s.t, s.playing, s.ended]).toEqual([4, false, true]);
  });

  it("never advances before play() in either mode", () => {
    for (const motion of ["smooth", "stepped"] as const) {
      const store = fresh(motion);
      run(store, 5000);
      expect(store.getState().t).toBe(0);
    }
  });

  it("a large tick crosses more than one keyframe in stepped mode", () => {
    const store = fresh("stepped");
    store.getState().play();
    store.getState().tick(1000);
    expect(store.getState().t).toBe(4);
    expect(store.getState().ended).toBe(true);
  });

  it("switching motion mode keeps t and resets the hold", () => {
    const store = fresh("smooth");
    store.getState().seek(1);
    store.getState().setMotion("stepped");
    expect(store.getState().motion).toBe("stepped");
    expect(store.getState().t).toBe(1);
    expect(store.getState().holdMs).toBe(0);
  });
});

describe("playback store: window", () => {
  // authored has frames at 0, 2 and 4 s; reconstruction has frames at 0, 1.33, 3.69, 5.28, 7.66, ...
  const windowed = (motion: "smooth" | "stepped" = "smooth") =>
    createPlaybackStore(reconstruction, { motion, window: { from: 6, to: 12 } });

  it("starts paused at from, with from and to as the played part", () => {
    const s = windowed().getState();
    expect([s.t, s.from, s.to, s.playing, s.ended]).toEqual([6, 6, 12, false, false]);
    expect(s.duration).toBeGreaterThan(18.5);
  });

  it("keeps only the keyframes inside the window plus both ends", () => {
    expect(windowed().getState().keyframes).toEqual([6, 7.66, 9.74, 11.48, 12]);
  });

  it("does not advance before play()", () => {
    const store = windowed();
    run(store, 5000);
    expect(store.getState().t).toBe(6);
  });

  it("play stops at to: t is to, playing false, ended true", () => {
    const store = windowed();
    store.getState().play();
    run(store, 3000);
    expect(store.getState().t).toBeCloseTo(9, 6);
    run(store, 6000);
    const s = store.getState();
    expect([s.t, s.playing, s.ended]).toEqual([12, false, true]);
  });

  it("replay and play-after-end return to from", () => {
    const store = windowed();
    store.getState().play();
    run(store, 9000);
    store.getState().replay();
    expect(store.getState().t).toBe(6);
    expect(store.getState().playing).toBe(true);
    expect(store.getState().ended).toBe(false);
    run(store, 9000);
    store.getState().play();
    expect(store.getState().t).toBe(6);
    expect(store.getState().playing).toBe(true);
  });

  it("step never leaves the window", () => {
    const store = windowed();
    store.getState().stepPrev(); // already at from
    expect(store.getState().t).toBe(6);
    store.getState().stepNext();
    expect(store.getState().t).toBe(7.66);
    for (let i = 0; i < 10; i += 1) store.getState().stepNext();
    expect(store.getState().t).toBe(12);
    expect(store.getState().ended).toBe(true);
    for (let i = 0; i < 10; i += 1) store.getState().stepPrev();
    expect(store.getState().t).toBe(6);
  });

  it("seek, jumpBy, first and last clamp to the window", () => {
    const store = windowed();
    store.getState().seek(0);
    expect(store.getState().t).toBe(6);
    store.getState().seek(99);
    expect(store.getState().t).toBe(12);
    expect(store.getState().ended).toBe(true);
    store.getState().jumpBy(-100);
    expect(store.getState().t).toBe(6);
    store.getState().last();
    expect(store.getState().t).toBe(12);
    store.getState().first();
    expect([store.getState().t, store.getState().ended]).toEqual([6, false]);
  });

  it("reduced-motion stepped mode holds only window keyframes and plays nothing before Play", () => {
    const store = windowed("stepped");
    run(store, 5000);
    expect(store.getState().t).toBe(6);
    store.getState().play();
    store.getState().tick(500);
    expect(store.getState().t).toBe(7.66);
    store.getState().tick(500);
    expect(store.getState().t).toBe(9.74);
    store.getState().tick(500);
    expect(store.getState().t).toBe(11.48);
    store.getState().tick(500);
    const s = store.getState();
    expect([s.t, s.playing, s.ended]).toEqual([12, false, true]);
  });

  it("clamps a window to the scene and ignores one that is empty after clamping", () => {
    const past = createPlaybackStore(authored, { motion: "smooth", window: { from: 1, to: 99 } });
    expect([past.getState().from, past.getState().to]).toEqual([1, 4]);
    const empty = createPlaybackStore(authored, { motion: "smooth", window: { from: 7, to: 9 } });
    expect([empty.getState().from, empty.getState().to, empty.getState().t]).toEqual([0, 4, 0]);
  });

  it("load() returns a windowed store to the window start for a new scene", () => {
    const store = windowed();
    store.getState().seek(11);
    store.getState().load(reconstruction);
    expect([store.getState().t, store.getState().from, store.getState().to]).toEqual([6, 6, 12]);
  });

  it("without a window the whole scene plays as before", () => {
    const s = createPlaybackStore(reconstruction, { motion: "smooth" }).getState();
    expect([s.t, s.from, s.to]).toEqual([0, 0, s.duration]);
    expect(s.keyframes).toEqual(reconstruction.frames.map((f) => f.t));
  });
});

describe("default motion", () => {
  it("is stepped for reduced motion and smooth otherwise", () => {
    expect(defaultMotion(true)).toBe("stepped");
    expect(defaultMotion(false)).toBe("smooth");
  });
});

describe("stress scene", () => {
  const stress = makeStressScene();

  it("passes parseScene with 22 players, a ball and 300 keyframes", () => {
    const parsed = parseScene(stress);
    expect(parsed.ok, JSON.stringify(parsed.ok ? [] : parsed.issues.slice(0, 3))).toBe(true);
    expect(stress.entities.filter((e) => e.type !== "ball")).toHaveLength(22);
    expect(stress.entities.filter((e) => e.type === "goalkeeper")).toHaveLength(2);
    expect(stress.frames).toHaveLength(300);
    expect(stress.events).toHaveLength(0);
  });

  it("is deterministic", () => {
    expect(JSON.stringify(makeStressScene())).toBe(JSON.stringify(stress));
  });

  it("samples 1000 random times in well under 200 ms", () => {
    const sample = createSampler(stress);
    let seed = 12345;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const start = performance.now();
    let visible = 0;
    for (let i = 0; i < 1000; i += 1) {
      visible += sample(random() * 29.9, i % 2 === 0 ? "smooth" : "stepped").entities.length;
    }
    expect(visible).toBe(23_000);
    expect(performance.now() - start).toBeLessThan(200);
  });
});
