// @vitest-environment node
// The context scene of a tap-pitch item (D-45): paused at the event before the decision, taken from
// the scene's own events, with the decision event hidden so the answer is not already drawn.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { eventState } from "../../scene/playback/sample.ts";
import { parseScene } from "../../scene/validate.ts";
import { contextFrame, revealFrame } from "./context.ts";

const FILE = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "public",
  "data",
  "wyscout",
  "v1-809b8aff1fda",
  "scene-wyscout-2499754-sane-goal.json",
);
const parsed = parseScene(JSON.parse(readFileSync(FILE, "utf8")));
if (!parsed.ok) throw new Error("the published goal scene must parse");
const scene = parsed.scene;

describe("contextFrame", () => {
  it("stops at the time of the decision event, read from the scene's own events", () => {
    const frame = contextFrame(scene, 6);
    expect(frame.t).toBe(scene.events[6]?.t);
    expect(frame.t).toBe(11.48);
  });

  it("hides the decision event and every later one, keeps the earlier ones", () => {
    const frame = contextFrame(scene, 6);
    expect(frame.scene.events.map((e) => e.id)).toEqual(scene.events.slice(0, 6).map((e) => e.id));
    expect(frame.scene.events.some((e) => e.id === scene.events[6]?.id)).toBe(false);
    // The latest kept event is still the one the picture is showing at the paused time.
    const last = frame.scene.events[5];
    expect(last && eventState(frame.scene, last, frame.t)).toBe("active");
  });

  it("does not change the scene it was given", () => {
    contextFrame(scene, 3);
    expect(scene.events).toHaveLength(10);
  });

  it("without atEvent shows the first frame and no events", () => {
    const frame = contextFrame(scene, undefined);
    expect(frame.t).toBe(scene.frames[0]?.t);
    expect(frame.scene.events).toEqual([]);
  });

  it("atEvent 0 hides every event at the first event time", () => {
    const frame = contextFrame(scene, 0);
    expect(frame.t).toBe(0);
    expect(frame.scene.events).toEqual([]);
  });

  it("an atEvent past the end hides every event, so the answer is never drawn (WR-B02)", () => {
    const frame = contextFrame(scene, 99);
    expect(frame.scene.events).toEqual([]);
    expect(frame.t).toBe(scene.frames[0]?.t ?? 0);
  });
});

describe("revealFrame", () => {
  it("draws the decision event, the true pass, and hides every later one", () => {
    const frame = revealFrame(scene, 6);
    expect(frame.t).toBe(scene.events[6]?.t);
    expect(frame.scene.events.map((e) => e.id)).toEqual(scene.events.slice(0, 7).map((e) => e.id));
    const decision = frame.scene.events[6];
    expect(decision && eventState(frame.scene, decision, frame.t)).toBe("active");
  });

  it("without atEvent, or past the last event, is the last frame with every event", () => {
    for (const at of [undefined, 99]) {
      const frame = revealFrame(scene, at);
      expect(frame.scene.events).toHaveLength(scene.events.length);
      expect(frame.t).toBe(scene.frames[scene.frames.length - 1]?.t);
    }
  });
});
