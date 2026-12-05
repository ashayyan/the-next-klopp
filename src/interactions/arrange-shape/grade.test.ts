import { describe, expect, it } from "vitest";
import type { ArrangeShapeItem } from "../../schemas/lesson.ts";
import { type Cell, cellOf } from "../tap-pitch/cells.ts";
import {
  attackOf,
  calloutsOf,
  countLine,
  gradeShape,
  gradeShapeCells,
  gradeZoneCells,
  gradeZones,
  isZoneItem,
  metresText,
  startPositions,
  startsSolved,
  startsSolvedZones,
  TEXT_TOLERANCE_M,
  toleranceOf,
  zoneCentroid,
  zoneCountLine,
} from "./grade.ts";

const targets = [
  { x: 33, y: 11 },
  { x: 33, y: 27 },
  { x: 33, y: 41 },
  { x: 33, y: 57 },
];

function item(starts: [number, number][], extra: Partial<ArrangeShapeItem> = {}): ArrangeShapeItem {
  return {
    id: "q-line",
    type: "arrange-shape",
    question: "Drag the back four into a flat line.",
    players: starts.map(([x, y], i) => ({ id: `p${i + 1}`, label: String(i + 2), x, y })),
    targets,
    explanation: "A flat line keeps every defender level.",
    ...extra,
  };
}

const FAR: [number, number][] = [
  [60, 10],
  [55, 30],
  [62, 50],
  [58, 62],
];

/** The discs placed at their own spot plus an offset, by player id. */
function placed(base: ArrangeShapeItem, offsets: [number, number][]) {
  return Object.fromEntries(
    base.players.map((p, i) => {
      const t = base.targets[i] as { x: number; y: number };
      const [dx, dy] = offsets[i] ?? [0, 0];
      return [p.id, { x: t.x + dx, y: t.y + dy }];
    }),
  );
}

const ON: [number, number] = [0, 0];

describe("gradeShape", () => {
  const base = item(FAR);

  it("is correct when every disc is within the tolerance of its own spot", () => {
    const result = gradeShape(base, placed(base, [[1, 0], [0, 2], [-3, 0], ON]));
    expect(result.correct).toBe(true);
    expect(result.withinCount).toBe(4);
    expect(countLine(result)).toBe("4 of 4 players within 4 m of a spot.");
    expect(result.pairs.every((p) => p.within)).toBe(true);
  });

  it("is correct when the discs stand on the spots in a different order", () => {
    const swapped = Object.fromEntries(
      base.players.map((p, i) => [p.id, targets[3 - i] as { x: number; y: number }]),
    );
    expect(gradeShape(base, swapped).correct).toBe(true);
  });

  it("is not correct when one disc is over the tolerance, and counts the rest", () => {
    const result = gradeShape(base, placed(base, [ON, ON, ON, [0, 9]]));
    expect(result.correct).toBe(false);
    expect(result.withinCount).toBe(3);
    expect(countLine(result)).toBe("3 of 4 players within 4 m of a spot.");
    expect(result.pairs.filter((p) => !p.within).map((p) => p.playerId)).toEqual(["p4"]);
  });

  it("draws a valid shape with every pair inside the tolerance, even when min-sum would not", () => {
    // Two spots close together: min-sum would send one disc 4.47 m, a valid pairing keeps both inside.
    const three = item(
      [
        [8, 4],
        [3, 6],
        [60, 30],
      ],
      {
        targets: [
          { x: 5, y: 2 },
          { x: 6, y: 4 },
          { x: 60, y: 30 },
        ],
      },
    );
    const result = gradeShape(three, startPositions(three));
    expect(result.correct).toBe(true);
    expect(result.withinCount).toBe(3);
    expect(result.pairs.every((p) => p.within)).toBe(true);
  });

  it("uses the item's own tolerance and the 4 m default", () => {
    expect(toleranceOf(base)).toBe(4);
    expect(toleranceOf({ tolerance: 6 })).toBe(6);
    const wide = item(FAR, { tolerance: 6 });
    const result = gradeShape(wide, placed(wide, [[5, 0], ON, ON, ON]));
    expect(result.correct).toBe(true);
    expect(countLine(result)).toBe("4 of 4 players within 6 m of a spot.");
  });

  it("pairs every disc with its own spot when the discs are left at their start", () => {
    const result = gradeShape(base, {});
    expect(result.correct).toBe(false);
    expect(result.pairs).toHaveLength(4);
    expect(new Set(result.pairs.map((p) => `${p.target.x},${p.target.y}`)).size).toBe(4);
  });
});

describe("calloutsOf", () => {
  const base = item(FAR);

  it("draws none when every player is within the tolerance", () => {
    expect(calloutsOf(gradeShape(base, placed(base, [ON, ON, ON, ON])))).toEqual([]);
  });

  it("gives one callout to a single miss, in words", () => {
    const one = calloutsOf(gradeShape(base, placed(base, [ON, ON, ON, [0, 12]])));
    expect(one.map((c) => c.text)).toEqual(["Number 5: about 12 m from the spot."]);
  });

  it("says just over the tolerance when the whole-metre gap would read as inside it (WR-B06)", () => {
    // Tolerance 4 m, disc 4.2 m from its spot: a miss, and 4.2 rounds to 4.
    const one = calloutsOf(gradeShape(base, placed(base, [ON, ON, ON, [0, 4.2]])));
    expect(one.map((c) => c.text)).toEqual(["Number 5: just over 4 m from the spot."]);
  });

  it("gives one callout to each of three misses, the largest gap first", () => {
    const three = calloutsOf(gradeShape(base, placed(base, [[0, 5], [0, 7], ON, [0, 9]])));
    expect(three.map((c) => c.n)).toEqual([1, 2, 3]);
    expect(three.map((c) => c.label)).toEqual(["5", "3", "2"]);
  });

  it("numbers only the three largest gaps when more players are off", () => {
    const result = gradeShape(
      base,
      placed(base, [
        [0, 5],
        [0, 7],
        [0, 9],
        [0, 8],
      ]),
    );
    expect(result.pairs.filter((p) => !p.within)).toHaveLength(4);
    const callouts = calloutsOf(result);
    expect(callouts).toHaveLength(3);
    expect(callouts.map((c) => c.text)).toEqual([
      "Number 4: about 9 m from the spot.",
      "Number 5: about 8 m from the spot.",
      "Number 3: about 7 m from the spot.",
    ]);
  });

  it("keeps each callout to at most 8 words after its number", () => {
    const [first] = calloutsOf(gradeShape(base, {}));
    expect((first?.text ?? "").split(/\s+/).length).toBeLessThanOrEqual(8);
  });
});

describe("text version", () => {
  const base = item(FAR);
  const cellsHolding = (spots: readonly { x: number; y: number }[], attack: "plus-x" | "minus-x") =>
    Object.fromEntries(
      base.players.map((p, i) => [p.id, cellOf(spots[i] as { x: number; y: number }, attack)]),
    ) as Record<string, Cell>;

  it("widens the tolerance to half a grid-cell diagonal, about 12.2 m", () => {
    expect(TEXT_TOLERANCE_M).toBe(12.2);
    expect(metresText(TEXT_TOLERANCE_M)).toBe("12.2");
  });

  it("grades cell centres: the cell holding each spot counts", () => {
    const result = gradeShapeCells(base, cellsHolding(targets, "plus-x"));
    expect(result.correct).toBe(true);
    expect(result.text).toBe(true);
    expect(countLine(result)).toBe("4 of 4 players within 12.2 m of a spot.");
  });

  it("is not correct with the cells of the start positions", () => {
    expect(gradeShapeCells(base, {}).correct).toBe(false);
  });

  it("holds in both attack directions: the cell holding each spot always counts", () => {
    for (const attack of ["plus-x", "minus-x"] as const) {
      const spots =
        attack === "plus-x" ? targets : targets.map((t) => ({ x: 105 - t.x, y: 68 - t.y }));
      const mirrored = item(FAR, { attack, targets: spots });
      expect(attackOf(mirrored)).toBe(attack);
      expect(gradeShapeCells(mirrored, cellsHolding(spots, attack)).correct).toBe(true);
    }
  });
});

describe("startsSolved", () => {
  it("is false for starts that need work, in both versions", () => {
    expect(startsSolved(item(FAR))).toBe(false);
  });

  it("is true when every player starts on a spot", () => {
    expect(startsSolved(item(targets.map((t) => [t.x, t.y] as [number, number])))).toBe(true);
  });

  it("is true when the cells of the start positions already hold the spots (text version)", () => {
    // More than 4 m from the spots on the pitch, but within 12.2 m by cell centre.
    const near = item([
      [44, 15],
      [27, 21],
      [47, 45],
      [38, 63],
    ]);
    expect(gradeShape(near, startPositions(near)).correct).toBe(false);
    expect(startsSolved(near)).toBe(true);
  });
});

// --- Zone grading (08.1-15, UI-SPEC E6): positions are zones, so a zone item grades inside-polygon,
// never by exact spots. The same grade serves the squad-numbers numbering assessment (08.1-27).

const zoneItem = (starts: [number, number][], zoneOf: (i: number) => string): ArrangeShapeItem =>
  item(starts, {
    zones: [
      {
        id: "back-line",
        label: "Back line",
        polygon: [
          [20, 10],
          [35, 10],
          [35, 60],
          [20, 60],
        ],
      },
      {
        id: "mid-block",
        label: "Mid block",
        polygon: [
          [45, 10],
          [60, 10],
          [60, 60],
          [45, 60],
        ],
      },
    ],
    players: starts.map(([x, y], i) => ({
      id: `p${i + 1}`,
      label: String(i + 2),
      x,
      y,
      zone: zoneOf(i),
    })),
  });

describe("gradeZones", () => {
  const starts: [number, number][] = [
    [60, 20],
    [61, 30],
    [62, 40],
    [60, 50],
  ];

  it("is correct when every player stands inside the polygon its zone names", () => {
    const it2 = zoneItem(starts, () => "mid-block");
    // drag everyone into the mid block
    const by = Object.fromEntries(it2.players.map((p, i) => [p.id, { x: 50, y: 20 + i * 10 }]));
    const result = gradeZones(it2, by);
    expect(result.correct).toBe(true);
    expect(result.withinCount).toBe(4);
  });

  it("counts the edge as inside", () => {
    const it2 = zoneItem(starts, () => "mid-block");
    const by = Object.fromEntries(it2.players.map((p) => [p.id, { x: 45, y: 30 }]));
    expect(gradeZones(it2, by).correct).toBe(true);
  });

  it("is incorrect when one player stands outside its zone", () => {
    const it2 = zoneItem(starts, () => "mid-block");
    const by = Object.fromEntries(
      it2.players.map((p, i) => [p.id, i === 2 ? { x: 25, y: 30 } : { x: 50, y: 30 }]),
    );
    const result = gradeZones(it2, by);
    expect(result.correct).toBe(false);
    expect(result.withinCount).toBe(3);
    expect(result.pairs[2]?.inside).toBe(false);
    expect(result.pairs[2]?.zoneLabel).toBe("Mid block");
  });

  it("a player in the wrong zone does not count", () => {
    const it2 = zoneItem(starts, (i) => (i === 0 ? "back-line" : "mid-block"));
    const by = Object.fromEntries(
      it2.players.map((p, i) => [p.id, i === 0 ? { x: 50, y: 30 } : { x: 52, y: 30 }]),
    );
    expect(gradeZones(it2, by).correct).toBe(false);
  });
});

describe("zoneCentroid", () => {
  it("of a rectangle polygon is its centre", () => {
    const c = zoneCentroid([
      { x: 20, y: 10 },
      { x: 35, y: 10 },
      { x: 35, y: 60 },
      { x: 20, y: 60 },
    ]);
    expect(c.x).toBeCloseTo(27.5);
    expect(c.y).toBeCloseTo(35);
  });
});

describe("zone text version grade", () => {
  it("counts a cell whose centre lies inside the zone", () => {
    const starts: [number, number][] = [
      [60, 20],
      [61, 30],
      [62, 40],
    ];
    const it2 = zoneItem(starts, () => "mid-block");
    const by = Object.fromEntries(it2.players.map((p) => [p.id, { x: 52, y: 34 }]));
    expect(gradeZones(it2, by).correct).toBe(true);
    const cells = gradeZoneCells(it2, {});
    expect(cells.text).toBe(true);
  });
});

describe("zone item helpers", () => {
  it("isZoneItem is true for a zone item and false for a target item", () => {
    const starts: [number, number][] = [
      [60, 20],
      [61, 30],
      [62, 40],
    ];
    expect(isZoneItem(zoneItem(starts, () => "mid-block"))).toBe(true);
    expect(isZoneItem(item(starts))).toBe(false);
  });

  it("startsSolvedZones is true when everyone starts inside and false otherwise", () => {
    const insideStarts: [number, number][] = [
      [50, 20],
      [51, 30],
      [52, 40],
    ];
    expect(startsSolvedZones(zoneItem(insideStarts, () => "mid-block"))).toBe(true);
    const outsideStarts: [number, number][] = [
      [70, 20],
      [71, 30],
      [72, 40],
    ];
    expect(startsSolvedZones(zoneItem(outsideStarts, () => "mid-block"))).toBe(false);
  });

  it("zoneCountLine reads players in their zone", () => {
    const starts: [number, number][] = [
      [60, 20],
      [61, 30],
      [62, 40],
    ];
    const it2 = zoneItem(starts, () => "mid-block");
    const result = gradeZones(it2, startPositions(it2));
    expect(zoneCountLine(result)).toMatch(/^\d of 3 players in their zone$/);
  });
});
