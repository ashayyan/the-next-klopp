// @vitest-environment node
// The authored-scene loader (08-17, D-06, ADR 0024): it turns `authored:<id>` into a parsed Scene, and
// every failure is a result, never a throw.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { authoredSceneId, loadAuthoredRef, loadAuthoredScene } from "./authored.ts";
import { checkSceneIntegrity } from "./validate.ts";

const FILE = join(import.meta.dirname, "..", "..", "content", "scenes", "kick-off-positions.json");
const raw = JSON.parse(readFileSync(FILE, "utf8"));
const loaders = { "kick-off-positions": async () => ({ default: raw }) };

describe("authoredSceneId", () => {
  it("reads authored:<kebab id> and nothing else", () => {
    expect(authoredSceneId("authored:kick-off-positions")).toBe("kick-off-positions");
    expect(authoredSceneId("authored:")).toBeNull();
    expect(authoredSceneId("authored:Bad_Id")).toBeNull();
    expect(authoredSceneId("wyscout/v1-abc/scene.json")).toBeNull();
    expect(authoredSceneId("authored:a/../b")).toBeNull();
  });
});

describe("loadAuthoredScene", () => {
  it("loads and parses a scene the build gives a module", async () => {
    const result = await loadAuthoredRef("authored:kick-off-positions", loaders);
    expect(result.status).toBe("ready");
    if (result.status === "ready") {
      expect(result.value.kind).toBe("authored");
      expect(result.value.source.type).toBe("authored");
    }
  });

  it("answers missing for an id the build has no loader for, without throwing", async () => {
    expect(await loadAuthoredScene("no-such-scene", loaders)).toEqual({ status: "missing" });
    expect(await loadAuthoredScene("constructor", loaders)).toEqual({ status: "missing" });
  });

  it("answers invalid for a scene that breaks the schema, and for a loader that throws", async () => {
    const broken = await loadAuthoredScene("x", { x: async () => ({ default: { id: "x" } }) });
    expect(broken.status).toBe("invalid");
    const failing = await loadAuthoredScene("x", {
      x: async () => {
        throw new Error("chunk failed");
      },
    });
    expect(failing).toEqual({
      status: "invalid",
      message: "Authored scene “x” did not load: chunk failed.",
    });
  });

  it("answers invalid for a ref that is not an authored ref", async () => {
    expect((await loadAuthoredRef("kick-off-positions", loaders)).status).toBe("invalid");
  });
});

describe("kick-off-positions (Law 8)", () => {
  const scene = raw as {
    teams: { id: string }[];
    entities: { id: string; team?: string; type: string }[];
    frames: { positions: Record<string, { x: number; y: number }> }[];
    source: { sourceIds: string[]; shippable: boolean };
  };
  const [first] = scene.frames;
  const half = 105 / 2;
  const ball = first?.positions.ball;

  it("has no integrity issue, cites the kick-off distance excerpt and is shippable", () => {
    expect(checkSceneIntegrity(raw)).toEqual([]);
    expect(scene.source.sourceIds).toEqual(["src-ifab-laws-2026-27#kickoff-distance"]);
    expect(scene.source.shippable).toBe(true);
  });

  it("keeps every player in their own half, the kicking team left of the halfway line", () => {
    for (const e of scene.entities.filter((x) => x.type !== "ball")) {
      const p = first?.positions[e.id];
      expect(p, e.id).toBeDefined();
      if (!p) continue;
      if (e.team === "kicking") expect(p.x, e.id).toBeLessThanOrEqual(half);
      else expect(p.x, e.id).toBeGreaterThanOrEqual(half);
    }
  });

  it("puts the ball on the centre mark and every opponent at least 9.15 m from it", () => {
    expect(ball).toEqual({ x: half, y: 34 });
    for (const e of scene.entities.filter((x) => x.team === "opponents")) {
      const p = first?.positions[e.id];
      if (!p || !ball) continue;
      expect(Math.hypot(p.x - ball.x, p.y - ball.y), e.id).toBeGreaterThanOrEqual(9.15);
    }
  });
});
