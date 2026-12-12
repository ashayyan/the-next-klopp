// @vitest-environment node
// drag-player (05-UI-SPEC "Registered interactions"). No DOM test environment here, so the rules are
// pure functions and the table and the board are checked through their static HTML. The real drag,
// the arrow keys and the announcements are driven in a browser by the walker through
// tests/oracles/drag-player.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { nudgePosition } from "../../pitch/drag.ts";
import { makeView } from "../../pitch/view.ts";
import { sceneSchema } from "../../scene/schema.ts";
import { dragPlayerProps } from "../schemas.ts";
import {
  BoardStage,
  boardScene,
  initialsOf,
  insideZone,
  moveAnnouncement,
  startPositions,
} from "./DragPlayer.tsx";
import { clampTyped, DragTableView, TABLE_BOUNDS } from "./DragTable.tsx";

const props = dragPlayerProps.parse({
  players: [
    { id: "striker", label: "Striker", team: "a", x: 60, y: 34 },
    { id: "right-back", label: "Right back", team: "a", x: 40, y: 10 },
    { id: "centre-back", label: "Centre back", team: "b", x: 80, y: 34 },
  ],
  target: { player: "striker", zone: [88.5, 13.84, 105, 54.16], label: "Penalty area" },
});

const text = (html: string) => html.replace(/<[^>]+>/g, "");

describe("the zone", () => {
  it("holds a point inside it, edges included, and not one outside", () => {
    expect(insideZone({ x: 95, y: 34 }, props.target.zone)).toBe(true);
    expect(insideZone({ x: 88.5, y: 13.84 }, props.target.zone)).toBe(true);
    expect(insideZone({ x: 105, y: 54.16 }, props.target.zone)).toBe(true);
    expect(insideZone({ x: 88.4, y: 34 }, props.target.zone)).toBe(false);
    expect(insideZone({ x: 95, y: 60 }, props.target.zone)).toBe(false);
  });

  it("starts with the target player outside it", () => {
    const start = startPositions(props);
    expect(insideZone(start.striker ?? { x: 0, y: 0 }, props.target.zone)).toBe(false);
  });
});

describe("the board scene", () => {
  const scene = boardScene(props);

  it("is a valid Scene v1 of kind board", () => {
    expect(sceneSchema.safeParse(scene).success).toBe(true);
    expect(scene.kind).toBe("board");
  });

  it("holds one player entity per prop and one team per side used", () => {
    expect(scene.entities.map((e) => e.id)).toEqual(["striker", "right-back", "centre-back"]);
    expect(scene.teams.map((t) => t.side)).toEqual(["a", "b"]);
  });

  it("draws the target zone with its label", () => {
    const zone = scene.annotations[0];
    expect(zone?.type).toBe("zone");
    expect(zone && "label" in zone ? zone.label : "").toBe("Penalty area");
    expect(zone && "points" in zone ? zone.points : []).toHaveLength(4);
  });

  it("names the discs by the first letters of the label", () => {
    expect(initialsOf("Right back")).toBe("RB");
    expect(initialsOf("Striker")).toBe("S");
    expect(initialsOf("  centre   back  half ")).toBe("CB");
  });
});

describe("arrow keys", () => {
  const view = makeView({
    length: 105,
    width: 68,
    runoff: 3,
    orientation: "horizontal",
    cssWidth: 700,
  });
  const options = { pitch: { length: 105, width: 68 } };

  it("nudge 1 m, and 5 m with Shift", () => {
    expect(nudgePosition({ x: 60, y: 34 }, view, "ArrowRight", false, options)).toEqual({
      x: 61,
      y: 34,
    });
    expect(nudgePosition({ x: 60, y: 34 }, view, "ArrowRight", true, options)).toEqual({
      x: 65,
      y: 34,
    });
  });
});

describe("announcements", () => {
  it("says where a player moved to, with one decimal", () => {
    expect(moveAnnouncement(props, "right-back", { x: 41, y: 10 }, {})).toBe(
      "Right back moved to x 41.0 m, y 10.0 m.",
    );
  });

  it("adds that the target player is in the zone once it is", () => {
    const at = { x: 95, y: 34 };
    expect(moveAnnouncement(props, "striker", at, { striker: at })).toBe(
      "Striker moved to x 95.0 m, y 34.0 m. Striker is in Penalty area.",
    );
  });

  it("does not add it for another player, or for the target player outside the zone", () => {
    const outside = { x: 70, y: 34 };
    expect(moveAnnouncement(props, "striker", outside, { striker: outside })).not.toContain(
      "is in",
    );
    expect(
      moveAnnouncement(props, "right-back", { x: 95, y: 34 }, { striker: { x: 95, y: 34 } }),
    ).not.toContain("is in");
  });
});

describe("the text version table", () => {
  const html = renderToStaticMarkup(
    <DragTableView players={props.players} positions={startPositions(props)} onChange={() => {}} />,
  );

  it("lists every movable player with an x and a y input in metres", () => {
    expect(html.split("data-drag-row=").length - 1).toBe(3);
    expect(html.split('aria-roledescription="Number field"').length - 1).toBe(6);
    expect(text(html)).toContain("x (metres)");
    expect(text(html)).toContain("y (metres)");
    expect(html).toContain("Striker, x in metres");
    expect(html).toContain("Right back, y in metres");
  });

  it("holds the current positions as the input values", () => {
    expect(html).toContain('value="60"');
    expect(html).toContain('value="34"');
  });

  it("keeps typed values on the pitch and ignores cleared text", () => {
    expect(clampTyped(null, "x")).toBeNull();
    expect(clampTyped(Number.NaN, "y")).toBeNull();
    expect(clampTyped(200, "x")).toBe(TABLE_BOUNDS.x.max);
    expect(clampTyped(-5, "y")).toBe(TABLE_BOUNDS.y.min);
    expect(clampTyped(94.26, "x")).toBe(94.3);
  });
});

describe("the board stage", () => {
  it("draws the pitch with a focusable handle per player in the main version only", () => {
    const scene = boardScene(props);
    const positions = startPositions(props);
    const main = renderToStaticMarkup(<BoardStage scene={scene} positions={positions} draggable />);
    const still = renderToStaticMarkup(
      <BoardStage scene={scene} positions={positions} draggable={false} />,
    );
    expect(main.split("data-draggable").length - 1).toBe(3);
    expect(still).not.toContain("data-draggable");
  });
});

describe("the fixed ball", () => {
  const withBall = dragPlayerProps.parse({
    players: [{ id: "defender", label: "Defender", team: "b", x: 90, y: 34 }],
    ball: { x: 84, y: 34 },
    target: { player: "defender", zone: [93.5, 25, 100, 43], label: "At least 9.15 m" },
  });

  it("rejects a player id colliding with the fixed ball and a ball off the pitch", () => {
    expect(
      dragPlayerProps.safeParse({
        ...withBall,
        players: [...withBall.players, { id: "ball", label: "Ball", team: "a", x: 10, y: 10 }],
      }).success,
    ).toBe(false);
    expect(dragPlayerProps.safeParse({ ...withBall, ball: { x: 120, y: 34 } }).success).toBe(false);
  });

  it("puts the ball in the start positions and on the board scene", () => {
    expect(startPositions(withBall).ball).toEqual({ x: 84, y: 34 });
    const scene = boardScene(withBall);
    expect(sceneSchema.safeParse(scene).success).toBe(true);
    expect(scene.entities.find((e) => e.type === "ball")?.id).toBe("ball");
    expect(scene.frames[0]?.positions.ball).toEqual({ x: 84, y: 34 });
  });

  it("shows the ball in the legend and gives it no drag handle on the main or the text version", () => {
    const scene = boardScene(withBall);
    const positions = startPositions(withBall);
    const main = renderToStaticMarkup(<BoardStage scene={scene} positions={positions} draggable />);
    const still = renderToStaticMarkup(
      <BoardStage scene={scene} positions={positions} draggable={false} />,
    );
    expect(main.split("data-draggable").length - 1).toBe(1);
    expect(main).toContain('data-legend-entry="ball"');
    expect(main).toContain("Ball at x 84 m, y 34 m.");
    expect(still).not.toContain("data-draggable");
    const table = renderToStaticMarkup(
      <DragTableView players={withBall.players} positions={positions} onChange={() => {}} />,
    );
    expect(table.split("data-drag-row=").length - 1).toBe(1);
  });
});

describe("props schema", () => {
  const base = {
    players: [{ id: "striker", label: "Striker", team: "a", x: 60, y: 34 }],
    target: { player: "striker", zone: [88.5, 13.84, 105, 54.16], label: "Penalty area" },
  };

  it("takes players and a target", () => {
    expect(dragPlayerProps.safeParse(base).success).toBe(true);
  });

  it("rejects a target player that is not one of the players", () => {
    expect(
      dragPlayerProps.safeParse({ ...base, target: { ...base.target, player: "nobody" } }).success,
    ).toBe(false);
  });

  it("rejects a target player that starts inside the zone", () => {
    expect(
      dragPlayerProps.safeParse({
        ...base,
        players: [{ id: "striker", label: "Striker", team: "a", x: 95, y: 34 }],
      }).success,
    ).toBe(false);
  });

  it("rejects a back-to-front zone and duplicate ids", () => {
    expect(
      dragPlayerProps.safeParse({ ...base, target: { ...base.target, zone: [90, 10, 80, 50] } })
        .success,
    ).toBe(false);
    expect(
      dragPlayerProps.safeParse({ ...base, players: [...base.players, ...base.players] }).success,
    ).toBe(false);
  });
});
