// The pitch-explorer model (08-09, T1-02): every figure is LAW1 and nothing else, the order is Law 1
// order, a step never wraps, and a tap on a marking's probe point selects that marking and no other.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LAW1 } from "../../pitch/geometry.ts";
import { pitchExplorerProps } from "../schemas.ts";
import {
  announcement,
  distanceTo,
  HIT_REACH_PX,
  MARKING_IDS,
  MARKING_NAMES,
  type MarkingId,
  markingAtPosition,
  markingPosition,
  measureLine,
  nearestMarking,
  probe,
  readout,
  segments,
  step,
  traceD,
} from "./model.ts";

const lines = (id: MarkingId) => readout(id).measures.map(measureLine);

describe("readout", () => {
  it("lists the penalty area as 16.5 m deep and 40.32 m wide", () => {
    expect(lines("penalty-area")).toEqual(["Depth: 16.5 m", "Width: 40.32 m"]);
  });

  it("lists the circles by their radius and the goal by its width and height", () => {
    expect(lines("centre-circle")).toEqual(["Radius: 9.15 m"]);
    expect(lines("penalty-arc")).toEqual(["Radius: 9.15 m"]);
    expect(lines("corner-arc")).toEqual(["Radius: 1 m"]);
    expect(lines("goal")).toEqual(["Width: 7.32 m", "Height: 2.44 m"]);
  });

  it("lists the goal area, the penalty mark and the halfway line", () => {
    expect(lines("goal-area")).toEqual(["Depth: 5.5 m", "Width: 18.32 m"]);
    expect(lines("penalty-mark")).toEqual(["Distance from the goal line: 11 m"]);
    expect(lines("halfway-line")).toEqual([]);
  });

  it("takes every figure from LAW1, as written", () => {
    const shown = MARKING_IDS.flatMap((id) => readout(id).measures.map((m) => Number(m.value)));
    const law = [
      LAW1.centreCircleRadius,
      LAW1.penaltyAreaDepth,
      LAW1.penaltyAreaWidth,
      LAW1.goalAreaDepth,
      LAW1.goalAreaWidth,
      LAW1.penaltyMarkDistance,
      LAW1.penaltyArcRadius,
      LAW1.cornerArcRadius,
      LAW1.goalWidth,
      LAW1.goalHeight,
    ];
    expect(shown).toEqual(law);
  });

  it("never shows the drawing-only goal depth as a Law figure", () => {
    expect(lines("goal")).not.toContain(`Depth: ${LAW1.goalDrawDepth} m`);
    for (const id of MARKING_IDS) {
      for (const m of readout(id).measures) {
        expect(m.value).not.toBe(String(LAW1.goalDrawDepth));
      }
    }
    const source = readFileSync(join(import.meta.dirname, "model.ts"), "utf8");
    expect(source).not.toContain("goalDrawDepth");
    expect(source).toContain("LAW1");
  });

  it("names the markings as the UI-SPEC copy does, in Law 1 order", () => {
    expect(MARKING_IDS.map((id) => MARKING_NAMES[id])).toEqual([
      "Halfway line",
      "Centre circle",
      "Penalty area",
      "Goal area",
      "Penalty mark",
      "Penalty arc",
      "Corner arc",
      "Goal",
    ]);
  });

  it("speaks the name and each line", () => {
    expect(announcement("penalty-area")).toBe("Penalty area. Depth: 16.5 m. Width: 40.32 m.");
    expect(announcement("halfway-line")).toBe("Halfway line.");
  });
});

describe("step", () => {
  it("stays on the first marking going back and on the last going forward", () => {
    expect(step("halfway-line", -1)).toBe("halfway-line");
    expect(step("goal", 1)).toBe("goal");
  });

  it("moves one marking along the list", () => {
    expect(step("halfway-line", 1)).toBe("centre-circle");
    expect(step("goal", -1)).toBe("corner-arc");
  });

  it("follows the order a lesson sets", () => {
    const order = ["goal-area", "penalty-area"] as const;
    expect(step("goal-area", 1, order)).toBe("penalty-area");
    expect(step("penalty-area", 1, order)).toBe("penalty-area");
  });

  it("maps the slider value back to a marking and reads it as {i} of {n}", () => {
    expect(markingAtPosition(MARKING_IDS, 3)).toBe("penalty-area");
    expect(markingAtPosition(MARKING_IDS, 99)).toBe("goal");
    expect(markingAtPosition(MARKING_IDS, 0)).toBe("halfway-line");
    expect(markingPosition(MARKING_IDS, "penalty-area")).toBe("3 of 8");
  });
});

describe("dimension segments", () => {
  it("draws the same figures the readout lists, and none for the halfway line", () => {
    expect(segments("halfway-line")).toEqual([]);
    for (const id of MARKING_IDS) {
      const drawn = segments(id).map((s) => s.value);
      const listed = readout(id).measures.map((m) => `${m.value} m`);
      // The goal's height cannot be drawn from above: it is listed, not drawn.
      expect(listed).toEqual(expect.arrayContaining(drawn));
    }
    expect(segments("penalty-area").map((s) => s.value)).toEqual(["16.5 m", "40.32 m"]);
  });

  it("keeps every segment on the pitch or its run-off", () => {
    for (const id of MARKING_IDS) {
      for (const s of segments(id)) {
        for (const p of [s.from, s.to, ...(s.chip ? [s.chip] : [])]) {
          expect(p.x).toBeGreaterThanOrEqual(-3);
          expect(p.x).toBeLessThanOrEqual(108);
          expect(p.y).toBeGreaterThanOrEqual(-3);
          expect(p.y).toBeLessThanOrEqual(71);
        }
      }
    }
  });
});

describe("tap hit test", () => {
  const REACH = 2.5;

  it("selects each marking at its probe point", () => {
    for (const id of MARKING_IDS) {
      expect(nearestMarking(probe(id), REACH), id).toBe(id);
    }
  });

  it("keeps every probe clear of every other marking", () => {
    for (const id of MARKING_IDS) {
      for (const other of MARKING_IDS) {
        if (other === id) continue;
        expect(distanceTo(other, probe(id)), `${id} near ${other}`).toBeGreaterThan(REACH);
      }
    }
  });

  it("selects nothing far from every marking", () => {
    expect(nearestMarking({ x: 30, y: 10 }, REACH)).toBeNull();
    expect(nearestMarking({ x: 75, y: 60 }, REACH)).toBeNull();
  });

  it("picks the nearer of two markings, and an earlier one on a tie", () => {
    // 0.5 m inside the right penalty area line, 5.5 m short of the goal area line.
    expect(nearestMarking({ x: 89, y: 20 }, REACH)).toBe("penalty-area");
    // The halfway line crosses the centre circle at (52.5, 24.85): both at distance 0, Law order wins.
    expect(nearestMarking({ x: 52.5, y: 34 - LAW1.centreCircleRadius }, REACH)).toBe(
      "halfway-line",
    );
  });

  it("only considers the markings of the order a lesson sets", () => {
    expect(nearestMarking(probe("goal-area"), REACH, ["penalty-area"])).toBeNull();
    expect(nearestMarking(probe("penalty-area"), REACH, ["penalty-area"])).toBe("penalty-area");
  });

  it("does not treat the goal line side of a box as part of the marking", () => {
    // On the goal line, away from the goal mouth: no box line is drawn there.
    expect(distanceTo("penalty-area", { x: 105, y: 20 })).toBeGreaterThan(5);
    expect(distanceTo("goal-area", { x: 105, y: 27 })).toBeGreaterThan(1.5);
  });

  it("reaches 12 px either side of a marking", () => {
    expect(HIT_REACH_PX * 2).toBe(24);
  });

  it("measures the penalty arc along the arc only, not along its full circle", () => {
    // The circle around the right mark also passes inside the penalty area: no arc is drawn there.
    expect(distanceTo("penalty-arc", { x: 94 + 9.15, y: 34 })).toBeGreaterThan(5);
    expect(distanceTo("penalty-arc", { x: 94 - 9.15, y: 34 })).toBeCloseTo(0, 6);
  });
});

describe("trace outline", () => {
  it("is a drawn path for every marking", () => {
    for (const id of MARKING_IDS) expect(traceD(id)).toMatch(/^M/);
  });

  it("draws a box on its three inner sides and a mark as a ring", () => {
    expect(traceD("penalty-area").match(/M/g)).toHaveLength(2);
    expect(traceD("penalty-area")).not.toContain("Z");
    expect(traceD("penalty-mark", 1).match(/a1 1/g)).toHaveLength(4);
  });
});

describe("props", () => {
  const parse = (value: unknown) => pitchExplorerProps.safeParse(value).success;

  it("accepts no props, a subset in a lesson order and a start inside it", () => {
    expect(parse({})).toBe(true);
    expect(parse({ markings: ["penalty-area", "goal-area"], start: "goal-area" })).toBe(true);
    expect(parse({ prompt: "Tap the penalty area." })).toBe(true);
  });

  it("refuses an unknown marking, a repeat, a start outside the list and an extra key", () => {
    expect(parse({ markings: ["centre-spot"] })).toBe(false);
    expect(parse({ markings: ["goal", "goal"] })).toBe(false);
    expect(parse({ markings: ["goal"], start: "penalty-area" })).toBe(false);
    expect(parse({ markings: [] })).toBe(false);
    expect(parse({ measure: 9.15 })).toBe(false);
  });

  it("names the same markings as the model", () => {
    for (const id of MARKING_IDS) expect(parse({ markings: [id] }), id).toBe(true);
    expect(parse({ markings: [...MARKING_IDS] })).toBe(true);
  });
});
