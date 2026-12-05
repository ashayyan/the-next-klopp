// @vitest-environment node
// `caseAtEvent` (08.1-13): the Law's answer read from an authored scene, never recomputed.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseScene } from "../../scene/validate.ts";
import { positionVerdict } from "./model.ts";
import { caseAtEvent, verdictAtEvent } from "./sceneCase.ts";

const json = JSON.parse(readFileSync("content/scenes/offside-offence-plays-ball.json", "utf8"));
const parsed = parseScene(json);
if (!parsed.ok) throw new Error("the plays-ball scene must parse");
const scene = parsed.scene;

describe("caseAtEvent", () => {
  it("returns the model input at ball-played that positionVerdict calls an offside position", () => {
    const input = caseAtEvent(scene, "attacking-9", "ball-played");
    expect(input).not.toBeNull();
    if (!input) throw new Error("the scene must answer at ball-played");
    expect(positionVerdict(input)).toBe("offside-position");
    // The attacker stands about 2 m nearer the goal line than the line: 20 dm of distance.
    expect(input.attackerDm - input.lineDm).toBe(20);
  });

  it("reads the ball and both defenders plus the goalkeeper as opponents", () => {
    const input = caseAtEvent(scene, "attacking-9", "ball-played");
    if (!input) throw new Error("the scene must answer at ball-played");
    expect(input.opponentsDm).toHaveLength(3);
    expect(input.ballDm).toBe(580);
  });

  it("returns null for an unknown event or attacker, never throws", () => {
    expect(caseAtEvent(scene, "attacking-9", "no-such-event")).toBeNull();
    expect(caseAtEvent(scene, "no-such-player", "ball-played")).toBeNull();
    expect(verdictAtEvent(scene, "no-such-player", "ball-played")).toBeNull();
  });
});
