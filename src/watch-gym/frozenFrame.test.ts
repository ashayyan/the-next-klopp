// The frozen frame of a `pick-player` question (08-11, 08-RESEARCH Pitfall 7) and the reveal moment
// of every Level 1 kind, on the published Sané scene the fixture missions cut their windows from.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Scene } from "../scene/schema.ts";
import { parseScene } from "../scene/validate.ts";
import { type Mission, type MissionQuestion, missionSchema } from "../schemas/watchGym.ts";
import {
  FROZEN_LABEL,
  framePositions,
  frozenChipText,
  nearestPosition,
  playerLabel,
  revealMoment,
} from "./frozenFrame.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const parsed = parseScene(
  JSON.parse(
    readFileSync(
      join(
        ROOT,
        "public",
        "data",
        "wyscout",
        "v1-809b8aff1fda",
        "scene-wyscout-2499754-sane-goal.json",
      ),
      "utf8",
    ),
  ),
);
if (!parsed.ok) throw new Error("the published scene does not parse");
const scene: Scene = parsed.scene;

const fixture = (name: string): Mission =>
  missionSchema.parse(
    JSON.parse(
      readFileSync(
        join(ROOT, "content", "_fixtures", "watch-gym", "level-1", name, "mission.json"),
        "utf8",
      ),
    ),
  );
const first = (m: Mission): MissionQuestion => m.questions[0] as MissionQuestion;
const windowOf = (m: Mission): [number, number] =>
  m.media.reconstruction?.window ?? m.fallback.window;

describe("framePositions", () => {
  it("puts each team-A player with an event at or before `at` at its last event start", () => {
    const frame = framePositions(scene, 10);
    const ids = frame.map((p) => p.id);
    expect(ids).toEqual(["mangala", "da-silva", "stones", "walker"]);
    // Mangala's last event before 10 s is his pass at 9.74 s from (38.24, 20.56).
    expect(frame.find((p) => p.id === "mangala")).toEqual({
      id: "mangala",
      x: 38.24,
      y: 20.56,
      t: 9.74,
    });
  });

  it("leaves out players whose first event is after `at`, and the ball", () => {
    const ids = framePositions(scene, 1.5).map((p) => p.id);
    expect(ids).toEqual(["mangala", "da-silva"]);
    expect(ids).not.toContain("ball");
  });

  it("is empty before the first event", () => {
    const shifted: Scene = { ...scene, events: scene.events.map((e) => ({ ...e, t: e.t + 2 })) };
    expect(framePositions(shifted, 1)).toEqual([]);
  });

  it("counts an event exactly at `at`", () => {
    expect(framePositions(scene, 0).map((p) => p.id)).toEqual(["mangala"]);
  });

  it("holds the answer entity of fx-wg-player at its `at`", () => {
    const answer = first(fixture("fx-wg-player")).answer;
    if (answer.kind !== "pick-player") throw new Error("fx-wg-player is a pick-player mission");
    const frame = framePositions(scene, answer.at);
    expect(frame.map((p) => p.id)).toContain(answer.entity);
    // Sané shoots at 18.37 s, after the question moment, so he stands where he passed to Mendy.
    expect(frame.find((p) => p.id === "sane")).toMatchObject({ x: 82.61, y: 19.95 });
  });

  it("only draws side-a teams", () => {
    const twoTeams: Scene = {
      ...scene,
      teams: [
        ...scene.teams,
        { id: "liverpool", name: "Liverpool", side: "b", attack: { "2": "rtl" } },
      ],
      entities: [...scene.entities, { id: "salah", type: "player", team: "liverpool" }],
      events: [
        ...scene.events,
        {
          id: "ev-b",
          type: "pass",
          t: 2,
          team: "liverpool",
          player: "salah",
          start: { x: 60, y: 30 },
          end: { x: 50, y: 30 },
        },
      ],
    };
    expect(framePositions(twoTeams, 5).map((p) => p.id)).not.toContain("salah");
  });
});

describe("nearestPosition", () => {
  const frame = framePositions(scene, 18);
  it("picks the disc within reach and the nearer of two", () => {
    expect(nearestPosition(frame, { x: 95, y: 14 }, 4)).toBe("mendy");
    expect(nearestPosition(frame, { x: 83, y: 20 }, 4)).toBe("sane");
  });
  it("picks nothing outside the reach", () => {
    expect(nearestPosition(frame, { x: 10, y: 60 }, 4)).toBeNull();
  });
});

describe("labels", () => {
  it("names a player by name, then label, then id", () => {
    expect(playerLabel({ id: "mendy", type: "player", label: "BM", name: "Benjamin Mendy" })).toBe(
      "Benjamin Mendy",
    );
    expect(playerLabel({ id: "x", type: "player", label: "BM" })).toBe("BM");
    expect(playerLabel({ id: "x", type: "player" })).toBe("x");
  });
  it("writes the chip and the label of the frozen frame", () => {
    expect(frozenChipText(18)).toBe("Frozen at 18.0 s");
    expect(frozenChipText(6.25)).toBe("Frozen at 6.3 s");
    expect(FROZEN_LABEL).toBe("Positions at their last touch");
  });
});

describe("revealMoment", () => {
  it("pick-player: the question moment and the answer entity's last event before it", () => {
    const m = fixture("fx-wg-player");
    const moment = revealMoment(scene, first(m).answer, windowOf(m));
    expect(moment?.t).toBe(18);
    expect(moment?.event?.id).toBe("ev-185704192");
  });

  it("tap-point: the first event in the window that starts at the answer spot", () => {
    const m = fixture("fx-wg-tap");
    const moment = revealMoment(scene, first(m).answer, windowOf(m));
    // Sané's shot from (99.5, 24.84) at 18.37 s.
    expect(moment?.event?.id).toBe("ev-185704194");
    expect(moment?.t).toBe(18.37);
  });

  it("pick-zone: the first event in the window that starts in an answer cell", () => {
    const m = fixture("fx-wg-zone");
    const moment = revealMoment(scene, first(m).answer, windowOf(m));
    // Walker on the ball right of centre at 7.66 s.
    expect(moment?.event?.id).toBe("ev-185704177");
    expect(moment?.t).toBe(7.66);
  });

  it("is null when no event in the window matches", () => {
    const m = fixture("fx-wg-tap");
    expect(revealMoment(scene, first(m).answer, [0, 5])).toBeNull();
  });

  it("clamps a pick-player moment into the window", () => {
    expect(revealMoment(scene, { kind: "pick-player", entity: "mendy", at: 18 }, [6, 17])?.t).toBe(
      17,
    );
  });
});
