// @vitest-environment node
// Grading and gap wording of tap-pitch (06-UI-SPEC "tap-pitch" items 6 and 7, D-18, D-20): the words
// that describe a miss, in both attack directions, and the three ways a text version answers.
import { describe, expect, it } from "vitest";
import type { TapPitchItem } from "../../schemas/lesson.ts";
import { allCells, cellCentre, cellOf } from "./cells.ts";
import {
  answerCentre,
  cellShareInside,
  describeGap,
  gradeCell,
  gradeTap,
  gradeZone,
  insidePolygon,
  polygonCentroid,
} from "./grade.ts";

const POINT = { kind: "point", x: 94, y: 34, tolerance: 3 } as const;
const BOX: [number, number][] = [
  [88.5, 13.84],
  [105, 13.84],
  [105, 54.16],
  [88.5, 54.16],
];

function item(over: Partial<TapPitchItem> = {}): TapPitchItem {
  return {
    id: "q-spot",
    type: "tap-pitch",
    question: "Tap the spot.",
    answer: POINT,
    explanation: "It sits there.",
    ...over,
  };
}

/** The same question for a team attacking minus x: the answer and every tap are mirrored. */
const mirror = (p: { x: number; y: number }) => ({ x: 105 - p.x, y: 68 - p.y });
function mirrored(over: Partial<TapPitchItem> = {}): TapPitchItem {
  const base = item(over);
  if (base.answer.kind !== "point") throw new Error("mirrored() takes a point item");
  return { ...base, attack: "minus-x", answer: { ...base.answer, ...mirror(base.answer) } };
}

const words = (it: TapPitchItem, tap: { x: number; y: number }) =>
  describeGap(gradeTap(it, tap), it);

const CASES: [string, { x: number; y: number }, string][] = [
  ["inside the tolerance", { x: 93, y: 35 }, "Within 3 m of the spot."],
  ["short", { x: 86, y: 34 }, "About 8 m short of the spot."],
  ["beyond", { x: 100, y: 34 }, "About 6 m beyond the spot."],
  ["towards the left touchline", { x: 94, y: 20 }, "About 14 m towards the left touchline."],
  ["towards the right touchline", { x: 94, y: 50 }, "About 16 m towards the right touchline."],
  ["diagonal", { x: 88, y: 28 }, "About 8 m from the spot."],
];

describe("gap words for a point answer", () => {
  for (const [name, tap, expected] of CASES) {
    it(`${name}, attacking plus x`, () => {
      expect(words(item(), tap)).toBe(expected);
    });
    it(`${name}, attacking minus x (answer and tap mirrored)`, () => {
      expect(words(mirrored(), mirror(tap))).toBe(expected);
    });
  }

  it("rounds to whole metres with About: 7.4 m reads About 7 m", () => {
    expect(words(item(), { x: 94 - 7.4, y: 34 })).toBe("About 7 m short of the spot.");
    expect(words(item(), { x: 94 - 7.6, y: 34 })).toBe("About 8 m short of the spot.");
  });

  it("uses the default tolerance of 5 m when the item names none", () => {
    const plain = item({ answer: { kind: "point", x: 94, y: 34 } });
    expect(gradeTap(plain, { x: 90, y: 34 }).correct).toBe(true);
    expect(words(plain, { x: 90, y: 34 })).toBe("Within 5 m of the spot.");
    expect(gradeTap(plain, { x: 88, y: 34 }).correct).toBe(false);
  });

  it("measures along and across in the attacking team frame", () => {
    const plus = gradeTap(item(), { x: 100, y: 50 });
    const minus = gradeTap(mirrored(), mirror({ x: 100, y: 50 }));
    expect(plus.along).toBeCloseTo(6, 9);
    expect(plus.across).toBeCloseTo(16, 9);
    expect(minus.along).toBeCloseTo(6, 9);
    expect(minus.across).toBeCloseTo(16, 9);
    expect(plus.errorM).toBeCloseTo(Math.hypot(6, 16), 9);
  });

  it("treats a tap exactly on the tolerance as correct", () => {
    expect(gradeTap(item(), { x: 91, y: 34 }).correct).toBe(true);
  });
});

describe("zone answers", () => {
  const zone = item({ answer: { kind: "zone", polygon: BOX } });
  const zoneMinus = item({
    attack: "minus-x",
    answer: { kind: "zone", polygon: BOX.map(([x, y]) => [105 - x, 68 - y] as [number, number]) },
  });

  it("says Inside the zone for a tap inside, and counts the edge as inside", () => {
    expect(words(zone, { x: 96, y: 30 })).toBe("Inside the zone.");
    expect(gradeTap(zone, { x: 88.5, y: 30 }).correct).toBe(true);
    expect(words(zoneMinus, { x: 9, y: 38 })).toBe("Inside the zone.");
  });

  it("measures a tap in front of the edge to the nearest edge", () => {
    expect(words(zone, { x: 83.5, y: 30 })).toBe("About 5 m outside the zone.");
    expect(words(zoneMinus, { x: 105 - 83.5, y: 68 - 30 })).toBe("About 5 m outside the zone.");
    const r = gradeTap(zone, { x: 83.5, y: 30 });
    expect(r.correct).toBe(false);
    expect(r.nearest).toEqual({ x: 88.5, y: 30 });
  });

  it("measures a corner gap to the corner", () => {
    expect(gradeTap(zone, { x: 85.5, y: 10.84 }).errorM).toBeCloseTo(Math.hypot(3, 3), 9);
  });
});

describe("the polygon helpers", () => {
  const box = BOX.map(([x, y]) => ({ x, y }));

  it("finds the centroid of a rectangle at its middle", () => {
    const c = polygonCentroid(box);
    expect(c.x).toBeCloseTo(96.75, 9);
    expect(c.y).toBeCloseTo(34, 9);
  });

  it("tells inside, edge and outside", () => {
    expect(insidePolygon({ x: 96, y: 30 }, box)).toBe(true);
    expect(insidePolygon({ x: 105, y: 30 }, box)).toBe(true);
    expect(insidePolygon({ x: 80, y: 30 }, box)).toBe(false);
  });

  it("samples a cell on a 10 by 10 grid", () => {
    expect(cellShareInside({ col: 5, row: 1 }, "plus-x", box)).toBeCloseTo(0.9, 9);
    expect(cellShareInside({ col: 0, row: 0 }, "plus-x", box)).toBe(0);
    const share = cellShareInside({ col: 5, row: 0 }, "plus-x", box);
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(0.5);
  });
});

describe("gap wording near the tolerance edge (WR-B06)", () => {
  it("does not read a miss as a distance inside the tolerance", () => {
    // 3 m tolerance, tap 3.3 m short of the spot: rounds to 3 m but is graded as a miss.
    const it3 = item();
    const r = gradeTap(it3, { x: 90.7, y: 34 });
    expect(r.correct).toBe(false);
    expect(describeGap(r, it3)).toBe("Just over 3 m short of the spot.");
  });

  it("says a part-filled cell is only part of the zone, not 0 m outside", () => {
    const zone = item({
      answer: {
        kind: "zone",
        polygon: [
          [88.5, 13.84],
          [105, 13.84],
          [105, 54.16],
          [88.5, 54.16],
        ],
      },
    });
    const r = gradeCell(zone, { col: 4, row: 1 });
    expect(describeGap({ ...r, correct: false, errorM: 0 }, zone)).toBe(
      "Only part of that area is in the zone.",
    );
    expect(describeGap({ ...r, correct: false, errorM: 0.3 }, zone)).toBe("Just outside the zone.");
    expect(describeGap({ ...r, correct: false, errorM: 6.2 }, zone)).toBe(
      "About 6 m outside the zone.",
    );
  });
});

describe("gradeCell (text version)", () => {
  it("is correct for the cell that holds the spot, even when its centre is far away", () => {
    const home = cellOf({ x: 94, y: 34 }, "plus-x");
    const r = gradeCell(item(), home);
    expect(r.correct).toBe(true);
    expect(r.via).toBe("cell");
    expect(describeGap(r, item())).toBe("That area holds the spot.");
  });

  it("is correct for a neighbouring cell whose centre is within the tolerance", () => {
    const near = item({ answer: { kind: "point", x: 87.6, y: 25.5, tolerance: 12 } });
    expect(gradeCell(near, { col: 4, row: 1 }).correct).toBe(true);
    expect(gradeCell(near, { col: 0, row: 3 }).correct).toBe(false);
  });

  it("measures a wrong cell from its centre and names the gap in words", () => {
    const r = gradeCell(item(), { col: 3, row: 2 });
    expect(r.correct).toBe(false);
    expect(r.at).toEqual(cellCentre({ col: 3, row: 2 }, "plus-x"));
    expect(describeGap(r, item())).toMatch(/^About \d+ m short of the spot\.$/);
  });

  it("grades a zone cell correct when at least half of it is inside the zone", () => {
    const zone = item({ answer: { kind: "zone", polygon: BOX } });
    expect(gradeCell(zone, { col: 5, row: 1 }).correct).toBe(true);
    expect(gradeCell(zone, { col: 5, row: 2 }).correct).toBe(true);
    expect(gradeCell(zone, { col: 5, row: 0 }).correct).toBe(false);
    expect(gradeCell(zone, { col: 4, row: 1 }).correct).toBe(false);
    expect(describeGap(gradeCell(zone, { col: 5, row: 1 }), zone)).toBe("Inside the zone.");
  });

  it("finds at least one correct cell for any answer (the oracle relies on it)", () => {
    const zone = item({ answer: { kind: "zone", polygon: BOX } });
    for (const it of [item(), zone, mirrored()]) {
      expect(allCells().some((cell) => gradeCell(it, cell).correct)).toBe(true);
    }
  });
});

describe("gradeZone (named zones of the text version)", () => {
  const zones = [
    { id: "right-box", label: "Right box", polygon: BOX },
    {
      id: "centre",
      label: "Centre",
      polygon: [
        [43, 25],
        [62, 25],
        [62, 43],
        [43, 43],
      ] as [number, number][],
    },
  ];
  const named = item({ answer: { kind: "zone", polygon: BOX }, zones });

  it("is correct when the chosen zone centre lies inside the answer zone", () => {
    expect(gradeZone(named, "right-box")?.correct).toBe(true);
    expect(gradeZone(named, "centre")?.correct).toBe(false);
  });

  it("returns null for an unknown zone id", () => {
    expect(gradeZone(named, "nope")).toBeNull();
  });

  it("grades a point answer by the zone that holds the spot", () => {
    const pointNamed = item({ zones });
    const right = gradeZone(pointNamed, "right-box");
    expect(right?.correct).toBe(true);
    expect(gradeZone(pointNamed, "centre")?.correct).toBe(false);
    expect(right && describeGap(right, pointNamed)).toBe("That zone holds the spot.");
  });

  it("aims the oracle at the spot or the zone centre", () => {
    expect(answerCentre(item())).toEqual({ x: 94, y: 34 });
    expect(answerCentre(named).x).toBeCloseTo(96.75, 9);
  });
});
