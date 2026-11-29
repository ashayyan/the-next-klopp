// @vitest-environment node
// The 6 x 4 named grid of tap-pitch (06-UI-SPEC "Grid cells", D-18): names, the round trip from a cell
// to its centre and back, and the mirror for a team that attacks towards minus x.
import { describe, expect, it } from "vitest";
import {
  allCells,
  CELL_COLUMNS,
  CELL_ROWS,
  cellCentre,
  cellName,
  cellOf,
  cellPolygon,
  fromFrame,
  toFrame,
} from "./cells.ts";

describe("cell names", () => {
  it("has 6 columns, 4 rows and 24 distinct names", () => {
    expect(CELL_COLUMNS).toHaveLength(6);
    expect(CELL_ROWS).toHaveLength(4);
    const names = allCells().map(cellName);
    expect(names).toHaveLength(24);
    expect(new Set(names).size).toBe(24);
  });

  it("names a cell as column, comma, row", () => {
    expect(cellName({ col: 4, row: 1 })).toBe("Final third, left of centre");
    expect(cellName({ col: 2, row: 3 })).toBe("Own half, near halfway, right wing");
  });
});

describe("cellOf, attacking plus x", () => {
  it("reads the corners from the own goal line and the left touchline", () => {
    expect(cellName(cellOf({ x: 2, y: 2 }, "plus-x"))).toBe("Own box area, left wing");
    expect(cellName(cellOf({ x: 100, y: 60 }, "plus-x"))).toBe("Opposition box area, right wing");
  });

  it("puts the halfway line in the first cell past it", () => {
    expect(cellOf({ x: 52.5, y: 34 }, "plus-x")).toEqual({ col: 3, row: 2 });
  });

  it("keeps a run-off point in the nearest edge cell", () => {
    expect(cellOf({ x: -2, y: -1 }, "plus-x")).toEqual({ col: 0, row: 0 });
    expect(cellOf({ x: 107, y: 70 }, "plus-x")).toEqual({ col: 5, row: 3 });
  });
});

describe("cellOf, attacking minus x", () => {
  it("mirrors both axes, so the far corner is the own corner", () => {
    expect(cellName(cellOf({ x: 100, y: 60 }, "minus-x"))).toBe("Own box area, left wing");
    expect(cellName(cellOf({ x: 2, y: 2 }, "minus-x"))).toBe("Opposition box area, right wing");
  });

  it("names the same football place for mirrored points", () => {
    for (const p of [
      { x: 10, y: 20 },
      { x: 60, y: 5 },
      { x: 94, y: 34 },
    ]) {
      const mirrored = { x: 105 - p.x, y: 68 - p.y };
      expect(cellName(cellOf(mirrored, "minus-x"))).toBe(cellName(cellOf(p, "plus-x")));
    }
  });
});

describe("centres and polygons", () => {
  for (const attack of ["plus-x", "minus-x"] as const) {
    it(`maps every cell centre back to its own cell (${attack})`, () => {
      for (const cell of allCells()) {
        expect(cellOf(cellCentre(cell, attack), attack)).toEqual(cell);
      }
    });

    it(`draws every cell as a 17.5 by 17 m rectangle inside the pitch (${attack})`, () => {
      for (const cell of allCells()) {
        const corners = cellPolygon(cell, attack);
        const xs = corners.map((p) => p.x);
        const ys = corners.map((p) => p.y);
        expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(17.5, 9);
        expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(17, 9);
        expect(Math.min(...xs)).toBeGreaterThanOrEqual(-1e-9);
        expect(Math.max(...xs)).toBeLessThanOrEqual(105 + 1e-9);
        expect(Math.min(...ys)).toBeGreaterThanOrEqual(-1e-9);
        expect(Math.max(...ys)).toBeLessThanOrEqual(68 + 1e-9);
      }
    });
  }

  it("round-trips the attacking frame", () => {
    for (const attack of ["plus-x", "minus-x"] as const) {
      const p = { x: 31.4, y: 12.7 };
      const f = toFrame(p, attack);
      const back = fromFrame(f.along, f.side, attack);
      expect(back.x).toBeCloseTo(p.x, 9);
      expect(back.y).toBeCloseTo(p.y, 9);
    }
  });
});
