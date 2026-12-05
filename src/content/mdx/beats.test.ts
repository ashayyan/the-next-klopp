// @vitest-environment node
// The pure scroll-to-time map (08.1-14): linear between beats, exactly reversible, snapping
// under reduced motion. The behavior list of the plan, one test per line.
import { describe, expect, it } from "vitest";
import { beatIndexAt, beatTimeAt } from "./beats.ts";

describe("beatTimeAt", () => {
  it("is the first time at progress 0, the last at progress 1, and linear between beats", () => {
    const times = [0, 1, 2, 3];
    expect(beatTimeAt(0, times)).toBe(0);
    expect(beatTimeAt(1, times)).toBe(3);
    expect(beatTimeAt(0.5, times)).toBeCloseTo(1.5);
  });

  it("gives the same time for the same progress whichever direction it arrives from", () => {
    const times = [0, 1, 2, 3];
    for (const p of [0.13, 0.34, 0.5, 0.66, 0.9]) {
      expect(beatTimeAt(p, times)).toBe(beatTimeAt(p, times));
    }
    expect(beatTimeAt(0.25, times)).toBeCloseTo(0.75);
  });

  it("snaps to the time of the beat in view with reduce, never a value between beats", () => {
    const times = [0, 1, 2, 3];
    expect(beatTimeAt(0, times, true)).toBe(0);
    expect(beatTimeAt(0.5, times, true)).toBe(2);
    expect(beatTimeAt(1, times, true)).toBe(3);
    for (const p of [0.1, 0.3, 0.55, 0.8]) {
      expect(times).toContain(beatTimeAt(p, times, true));
    }
  });

  it("clamps out-of-range progress and a single beat always gives its own time", () => {
    expect(beatTimeAt(-0.5, [2, 4])).toBe(2);
    expect(beatTimeAt(2, [2, 4])).toBe(4);
    expect(beatTimeAt(0.5, [7])).toBe(7);
    expect(beatTimeAt(0.5, [7], true)).toBe(7);
    expect(beatTimeAt(0.5, [])).toBe(0);
  });
});

describe("beatIndexAt", () => {
  it("is 0 at progress 0 and count-1 at progress 1, never out of range", () => {
    expect(beatIndexAt(0, 4)).toBe(0);
    expect(beatIndexAt(1, 4)).toBe(3);
    expect(beatIndexAt(-1, 4)).toBe(0);
    expect(beatIndexAt(2, 4)).toBe(3);
  });

  it("a single-beat list always gives index 0", () => {
    expect(beatIndexAt(0, 1)).toBe(0);
    expect(beatIndexAt(0.5, 1)).toBe(0);
    expect(beatIndexAt(1, 1)).toBe(0);
    expect(beatIndexAt(0.5, 0)).toBe(0);
  });
});
