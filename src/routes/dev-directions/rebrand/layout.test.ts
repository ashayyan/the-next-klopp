import { describe, expect, it } from "vitest";
import { bayer4, squarify, strip } from "./layout.ts";

describe("squarify", () => {
  it("covers the box with areas proportional to the values", () => {
    const items = [6, 6, 4, 3, 2, 2, 1];
    const out = squarify(items, (v) => v, { x: 0, y: 0, w: 600, h: 400 });
    expect(out).toHaveLength(items.length);
    const area = out.reduce((s, r) => s + r.w * r.h, 0);
    expect(area).toBeCloseTo(600 * 400, 3);
    for (const r of out) expect((r.w * r.h) / (600 * 400)).toBeCloseTo(r.item / 24, 5);
    for (const r of out) {
      expect(r.x).toBeGreaterThanOrEqual(-1e-9);
      expect(r.x + r.w).toBeLessThanOrEqual(600 + 1e-6);
      expect(r.y + r.h).toBeLessThanOrEqual(400 + 1e-6);
    }
  });
});

describe("strip", () => {
  it("fills the length with the gaps between segments", () => {
    const out = strip([1, 1, 2], (v) => v, 104, 2);
    expect(out.map((s) => s.size)).toEqual([25, 25, 50]);
    expect(out[2]?.start).toBe(54);
  });
});

describe("bayer4", () => {
  it("uses all sixteen thresholds once per tile", () => {
    const seen = new Set<number>();
    for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) seen.add(bayer4(x, y));
    expect(seen.size).toBe(16);
  });
});
